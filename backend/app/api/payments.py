"""Daraja M-Pesa payment routes."""

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse

from app.config import settings
from app.auth import get_current_user
from app.services.payment_service import daraja_service
from app.models.schemas import PaymentInitiate, PaymentResponse

router = APIRouter(prefix="/api/payments", tags=["payments"])


@router.post("/initiate", response_model=PaymentResponse)
async def initiate_payment(
    payment: PaymentInitiate,
    current_user: dict = Depends(get_current_user),
):
    """Initiate M-Pesa STK Push payment."""
    try:
        result = await daraja_service.initiate_stk_push(
            user_id=current_user["user_id"],
            phone_number=payment.phone_number,
            amount=payment.amount,
            match_id=payment.match_id,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/callback")
async def payment_callback(request: Request):
    """Daraja STK Push callback endpoint."""
    body = await request.json()
    result = daraja_service.handle_callback(body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return JSONResponse(content={"ResultCode": 0, "ResultDesc": "Success"})


@router.get("/status/{checkout_request_id}")
async def get_payment_status(
    checkout_request_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Check payment status by checkout request ID."""
    result = daraja_service.get_payment_status(checkout_request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result
