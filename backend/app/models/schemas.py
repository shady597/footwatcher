from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum


class JobStatus(str, Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    failed = "failed"


class UploadResponse(BaseModel):
    job_id: str
    filename: str
    status: JobStatus
    message: str


class JobResponse(BaseModel):
    job_id: str
    status: JobStatus
    progress: Optional[float] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExtractRequest(BaseModel):
    video_id: str
    calibration_id: Optional[str] = None
    start_s: float = 0.0
    end_s: Optional[float] = None
    device: str = "auto"
    model_size: str = "nano"
    resolution: int = 768
    home_attacks: Optional[str] = None


class StatsResponse(BaseModel):
    match_id: str
    possession_share: Dict[str, float]
    pass_count: Dict[str, int]
    tracks: Dict[str, Any]
    teams: Dict[str, Any]
    attack_directions: Dict[str, Any]


class RenderRequest(BaseModel):
    match_id: str
    output_name: str = "replay.mp4"
    size: Optional[str] = None
    side_by_side: bool = False
    video_path: Optional[str] = None
    start_s: float = 0.0
    end_s: Optional[float] = None
    trails: bool = False
    shape: bool = False
    heatmap: Optional[str] = None
    no_hud: bool = False
    labels: str = "id"
    control: bool = False
    lines: bool = False


class CalibrationRequest(BaseModel):
    video_id: str
    every_s: float = 4.0


class MatchSummary(BaseModel):
    match_id: str
    filename: str
    duration_s: float
    fps: float
    n_frames: int
    created_at: datetime
    usable_frames: Optional[int] = None
    people_tracks: Optional[int] = None
    ball_frames: Optional[int] = None
    mean_calibration_error_m: Optional[float] = None


class MatchListResponse(BaseModel):
    matches: List[MatchSummary]


class PaymentInitiate(BaseModel):
    match_id: Optional[str] = None
    phone_number: str
    amount: float


class PaymentResponse(BaseModel):
    id: int
    user_id: str
    phone_number: str
    amount: float
    currency: str
    status: str
    checkout_request_id: Optional[str] = None
    merchant_request_id: Optional[str] = None
    mpesa_receipt_number: Optional[str] = None
    result_code: Optional[str] = None
    result_desc: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PaymentCallback(BaseModel):
    Body: dict
