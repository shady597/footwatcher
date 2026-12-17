"""API routes for upload, extraction, stats, and rendering."""

import shutil
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks, Depends
from fastapi.responses import FileResponse

from app.config import settings
from app.jobs import job_store
from app.services.stats_service import StatsService
from app.services.render_service import RenderService
from app.auth import get_current_user
from app.models.schemas import (
    UploadResponse,
    JobResponse,
    ExtractRequest,
    StatsResponse,
    RenderRequest,
    MatchListResponse,
)

router = APIRouter()

_stats_service = None
_render_service = None


def _get_stats_service():
    global _stats_service
    if _stats_service is None:
        _stats_service = StatsService(settings.output_dir)
    return _stats_service


def _get_render_service():
    global _render_service
    if _render_service is None:
        _render_service = RenderService(settings.output_dir)
    return _render_service


def _get_extract_service():
    from app.services.extract_service import ExtractService
    return ExtractService()


def _save_upload(file: UploadFile, user_id: str) -> Path:
    safe_name = Path(file.filename or "upload.mp4").name
    ext = Path(safe_name).suffix.lower()
    if ext not in settings.allowed_extensions:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")
    user_dir = settings.upload_dir / user_id
    user_dir.mkdir(parents=True, exist_ok=True)
    dest = user_dir / safe_name
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return dest


@router.post("/upload", response_model=UploadResponse)
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Upload a match video file. Returns a video_id for subsequent extract."""
    dest = _save_upload(file, current_user["user_id"])
    video_id = dest.stem
    return UploadResponse(
        job_id=video_id,
        filename=file.filename,
        status="uploaded",
        message=f"Video uploaded: {file.filename}",
    )


@router.post("/calibrate/{video_id}", response_model=JobResponse)
async def calibrate_video(
    video_id: str,
    background_tasks: BackgroundTasks,
    every_s: float = Form(4.0),
    current_user: dict = Depends(get_current_user),
):
    """Create a calibration skeleton for a video. User places anchors via UI."""
    user_dir = settings.upload_dir / current_user["user_id"]
    video_path = user_dir / f"{video_id}.mp4"
    if not video_path.exists():
        for ext in settings.allowed_extensions:
            candidate = user_dir / f"{video_id}{ext}"
            if candidate.exists():
                video_path = candidate
                break
        else:
            raise HTTPException(status_code=404, detail="Video not found")

    output_path = settings.processing_dir / f"{video_id}_calibration.json"
    job = job_store.create("calibrate")
    background_tasks.add_task(
        _get_extract_service().calibrate, job, video_path, output_path, every_s
    )
    return job.to_response()


@router.post("/extract/{video_id}", response_model=JobResponse)
async def extract_video(
    video_id: str,
    background_tasks: BackgroundTasks,
    calibration_id: str = Form(None),
    start_s: float = Form(0.0),
    end_s: float = Form(None),
    device: str = Form("auto"),
    model_size: str = Form("nano"),
    resolution: int = Form(768),
    detector: str = Form("rfdetr"),
    home_attacks: str = Form(None),
    current_user: dict = Depends(get_current_user),
):
    """Run the full extraction pipeline on an uploaded video."""
    user_dir = settings.upload_dir / current_user["user_id"]
    video_path = user_dir / f"{video_id}.mp4"
    if not video_path.exists():
        for ext in settings.allowed_extensions:
            candidate = user_dir / f"{video_id}{ext}"
            if candidate.exists():
                video_path = candidate
                break
        else:
            raise HTTPException(status_code=404, detail="Video not found")

    output_dir = settings.output_dir / current_user["user_id"] / video_id
    calibration_path = None
    if calibration_id:
        calibration_path = settings.processing_dir / f"{calibration_id}_calibration.json"

    job = job_store.create("extract")
    background_tasks.add_task(
        _get_extract_service().extract,
        job,
        video_path,
        output_dir,
        calibration_path=calibration_path,
        start_s=start_s,
        end_s=end_s,
        device=device,
        model_size=model_size,
        resolution=resolution,
        detector=detector,
        home_attacks=home_attacks,
    )
    return job.to_response()


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, current_user: dict = Depends(get_current_user)):
    """Get the status of a background job."""
    job = job_store.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job.to_response()


@router.get("/matches", response_model=MatchListResponse)
async def list_matches(current_user: dict = Depends(get_current_user)):
    """List all processed matches for the current user."""
    user_output_dir = settings.output_dir / current_user["user_id"]
    return MatchListResponse(matches=_get_stats_service().list_matches(user_output_dir))


@router.get("/matches/{match_id}/stats", response_model=StatsResponse)
async def get_stats(match_id: str, current_user: dict = Depends(get_current_user)):
    """Get whole-clip stats for a processed match."""
    match_dir = settings.output_dir / current_user["user_id"] / match_id
    if not match_dir.exists():
        raise HTTPException(status_code=404, detail="Match not found")
    result = _get_stats_service().get_stats(match_dir)
    return result


@router.get("/matches/{match_id}/summary")
async def get_match_summary(match_id: str, current_user: dict = Depends(get_current_user)):
    """Get a lightweight match summary."""
    match_dir = settings.output_dir / current_user["user_id"] / match_id
    if not match_dir.exists():
        raise HTTPException(status_code=404, detail="Match not found")
    return _get_stats_service().get_match_summary(match_dir)


@router.post("/render/{match_id}", response_model=JobResponse)
async def render_match(
    match_id: str,
    background_tasks: BackgroundTasks,
    output_name: str = Form("replay.mp4"),
    size: str = Form(None),
    side_by_side: bool = Form(False),
    video_path: str = Form(None),
    start_s: float = Form(0.0),
    end_s: float = Form(None),
    trails: bool = Form(False),
    shape: bool = Form(False),
    heatmap: str = Form(None),
    no_hud: bool = Form(False),
    labels: str = Form("id"),
    control: bool = Form(False),
    lines: bool = Form(False),
    current_user: dict = Depends(get_current_user),
):
    """Render an MP4 replay from a processed match clip."""
    match_dir = settings.output_dir / current_user["user_id"] / match_id
    if not match_dir.exists():
        raise HTTPException(status_code=404, detail="Match not found")

    job = job_store.create("render")
    user_render_service = RenderService(settings.output_dir / current_user["user_id"])
    background_tasks.add_task(
        user_render_service.render,
        match_id,
        output_name,
        size=size,
        side_by_side=side_by_side,
        video_path=video_path,
        start_s=start_s,
        end_s=end_s,
        trails=trails,
        shape=shape,
        heatmap=heatmap if heatmap else None,
        no_hud=no_hud,
        labels=labels,
        control=control,
        lines=lines,
    )
    return job.to_response()


@router.get("/matches/{match_id}/video/{filename}")
async def get_video(match_id: str, filename: str, current_user: dict = Depends(get_current_user)):
    """Serve a rendered video file."""
    file_path = settings.output_dir / current_user["user_id"] / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(path=file_path, media_type="video/mp4")


@router.get("/matches/{match_id}/frames")
async def get_frames(match_id: str, current_user: dict = Depends(get_current_user)):
    """Serve frames.parquet as JSON for mobile consumption."""
    match_dir = settings.output_dir / current_user["user_id"] / match_id
    frames_path = match_dir / "frames.parquet"
    if not frames_path.exists():
        raise HTTPException(status_code=404, detail="Frames not found")
    import pandas as pd
    df = pd.read_parquet(frames_path)
    return {
        "match_id": match_id,
        "n_rows": len(df),
        "columns": list(df.columns),
        "data": df.to_dict(orient="records"),
    }
