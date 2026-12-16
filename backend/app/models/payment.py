"""Payment model for Daraja M-Pesa transactions."""

import enum
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from app.database import Base


class PaymentStatus(str, enum.Enum):
    pending = "pending"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=False)
    match_id = Column(String, nullable=True)
    phone_number = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="KES")
    status = Column(String, default=PaymentStatus.pending)
    checkout_request_id = Column(String, nullable=True, index=True)
    merchant_request_id = Column(String, nullable=True)
    mpesa_receipt_number = Column(String, nullable=True)
    result_code = Column(String, nullable=True)
    result_desc = Column(Text, nullable=True)
    callback_data = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
