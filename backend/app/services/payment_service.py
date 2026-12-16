"""Daraja M-Pesa STK Push payment service for Safaricom (Kenya)."""

import base64
import hashlib
import json
import time
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any

import httpx

from app.config import settings
from app.database import SessionLocal
from app.models.payment import Payment, PaymentStatus


class DarajaConfig:
    def __init__(self):
        # These should be set via environment variables or .env
        self.consumer_key = settings.daraja_consumer_key or ""
        self.consumer_secret = settings.daraja_consumer_secret or ""
        self.shortcode = settings.daraja_shortcode or ""
        self.passkey = settings.daraja_passkey or ""
        self.environment = settings.daraja_environment or "sandbox"  # sandbox or production
        self.callback_url = settings.daraja_callback_url or ""

    @property
    def base_url(self) -> str:
        if self.environment == "production":
            return "https://api.safaricom.co.ke"
        return "https://sandbox.safaricom.co.ke"

    @property
    def auth_url(self) -> str:
        return f"{self.base_url}/oauth/v1/generate?grant_type=client_credentials"

    @property
    def stk_push_url(self) -> str:
        return f"{self.base_url}/mpesa/stkpush/v1/processrequest"


class DarajaService:
    def __init__(self, config: Optional[DarajaConfig] = None):
        self.config = config or DarajaConfig()
        self._token: Optional[str] = None
        self._token_expiry: float = 0

    async def get_access_token(self) -> str:
        """Get OAuth access token from Daraja."""
        now = time.time()
        if self._token and now < self._token_expiry:
            return self._token

        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(
                self.config.auth_url,
                auth=(self.config.consumer_key, self.config.consumer_secret),
            )
            resp.raise_for_status()
            data = resp.json()
            self._token = data["access_token"]
            # Tokens typically valid for 1 hour; refresh 5 min early
            self._token_expiry = now + 3300
            return self._token

    def _generate_password(self) -> str:
        """Generate Base64-encoded password: ShortCode + Passkey + Timestamp."""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        data = f"{self.config.shortcode}{self.config.passkey}{timestamp}"
        return base64.b64encode(data.encode()).decode(), timestamp

    async def initiate_stk_push(
        self,
        user_id: str,
        phone_number: str,
        amount: float,
        match_id: Optional[str] = None,
        account_reference: str = "FootWatcher",
        transaction_desc: str = "Match replay export",
    ) -> Dict[str, Any]:
        """Initiate M-Pesa STK Push payment."""
        if not self.config.consumer_key or not self.config.consumer_secret:
            raise ValueError("Daraja consumer key and secret not configured")
        if not self.config.shortcode or not self.config.passkey:
            raise ValueError("Daraja shortcode and passkey not configured")

        token = await self.get_access_token()
        password, timestamp = self._generate_password()

        # Format phone number: remove leading 0 or +254, ensure 254XXXXXXXXX
        phone = phone_number.strip()
        if phone.startswith("0"):
            phone = "254" + phone[1:]
        elif phone.startswith("+254"):
            phone = phone[1:]
        elif phone.startswith("254"):
            pass
        else:
            phone = "254" + phone

        payload = {
            "BusinessShortCode": self.config.shortcode,
            "Password": password,
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": int(amount),
            "PartyA": phone,
            "PartyB": self.config.shortcode,
            "PhoneNumber": phone,
            "CallBackURL": self.config.callback_url,
            "AccountReference": account_reference,
            "TransactionDesc": transaction_desc,
        }

        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                self.config.stk_push_url,
                json=payload,
                headers={"Authorization": f"Bearer {token}"},
            )
            resp.raise_for_status()
            data = resp.json()

        # Save pending payment record
        db = SessionLocal()
        try:
            payment = Payment(
                user_id=user_id,
                match_id=match_id,
                phone_number=phone,
                amount=amount,
                status=PaymentStatus.pending,
                checkout_request_id=data.get("CheckoutRequestID"),
                merchant_request_id=data.get("MerchantRequestID"),
                result_code=None,
                result_desc="STK Push initiated",
                callback_data=json.dumps(data),
            )
            db.add(payment)
            db.commit()
            db.refresh(payment)
            return {
                "id": payment.id,
                "checkout_request_id": data.get("CheckoutRequestID"),
                "merchant_request_id": data.get("MerchantRequestID"),
                "response_code": data.get("ResponseCode"),
                "response_desc": data.get("ResponseDesc"),
                "customer_message": data.get("CustomerMessage"),
                "status": payment.status,
            }
        finally:
            db.close()

    def handle_callback(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process Daraja STK Push callback."""
        stk_callback = callback_data.get("Body", {}).get("stkCallback", {})
        checkout_request_id = stk_callback.get("CheckoutRequestID")
        result_code = stk_callback.get("ResultCode")
        result_desc = stk_callback.get("ResultDesc")

        db = SessionLocal()
        try:
            payment = (
                db.query(Payment)
                .filter(Payment.checkout_request_id == checkout_request_id)
                .first()
            )
            if not payment:
                return {"error": "Payment not found"}

            payment.result_code = str(result_code)
            payment.result_desc = result_desc
            payment.callback_data = json.dumps(callback_data)

            if result_code == 0:
                payment.status = PaymentStatus.completed
                # Extract M-Pesa receipt from callback metadata
                callback_metadata = stk_callback.get("CallbackMetadata", {})
                for item in callback_metadata.get("Item", []):
                    if item.get("Name") == "MpesaReceiptNumber":
                        payment.mpesa_receipt_number = item.get("Value")
            else:
                payment.status = PaymentStatus.failed

            db.commit()
            db.refresh(payment)

            return {
                "id": payment.id,
                "status": payment.status,
                "result_code": payment.result_code,
                "result_desc": payment.result_desc,
                "mpesa_receipt_number": payment.mpesa_receipt_number,
            }
        finally:
            db.close()

    def get_payment_status(self, checkout_request_id: str) -> Optional[Dict[str, Any]]:
        """Get payment status by checkout request ID."""
        db = SessionLocal()
        try:
            payment = (
                db.query(Payment)
                .filter(Payment.checkout_request_id == checkout_request_id)
                .first()
            )
            if not payment:
                return None
            return {
                "id": payment.id,
                "status": payment.status,
                "amount": payment.amount,
                "phone_number": payment.phone_number,
                "mpesa_receipt_number": payment.mpesa_receipt_number,
                "result_code": payment.result_code,
                "result_desc": payment.result_desc,
                "created_at": payment.created_at.isoformat() if payment.created_at else None,
            }
        finally:
            db.close()


daraja_service = DarajaService()
