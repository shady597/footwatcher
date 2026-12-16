"""Extraction service wrapping pitch_replay.extract.pipeline."""

import sys
from pathlib import Path
from typing import Optional, Dict, Any

# Ensure pitch_replay is importable
SRC_PATH = Path(__file__).resolve().parents[3] / "src"
if str(SRC_PATH) not in sys.path:
    sys.path.insert(0, str(SRC_PATH))

from pitch_replay.extract.pipeline import run_extract, ExtractConfig  # noqa: E402
from pitch_replay.extract.calibrate_ui import run_calibrate  # noqa: E402
from pitch_replay.extract.video import VideoReader  # noqa: E402
from pitch_replay.extract.calibration import load_calibration, KeyframeFlowMapper  # noqa: E402
from pitch_replay.extract.auto_pitch import KeypointModelMapper  # noqa: E402
from pitch_replay.extract.detect import RFDetrDetector, UltralyticsDetector  # noqa: E402

from app.jobs import job_store, Job
from app.config import settings


class ExtractService:
    def __init__(self):
        self.upload_dir = settings.upload_dir
        self.processing_dir = settings.processing_dir
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.processing_dir.mkdir(parents=True, exist_ok=True)

    async def calibrate(
        self,
        job: Job,
        video_path: Path,
        output_path: Path,
        every_s: float = 4.0,
    ) -> Dict[str, Any]:
        """Run interactive calibration (non-interactive mode: pre-placed anchors only)."""
        job_store.start(job)
        try:
            # For headless/server use, we save a calibration file with empty keyframes
            # that the user can fill in via the mobile/desktop calibration UI.
            # Here we just create the calibration skeleton.
            from pitch_replay.extract.calibration import Calibration, Keyframe, save_calibration

            with VideoReader(video_path) as reader:
                info = reader.info
                calibration = Calibration(
                    video=str(video_path.resolve()),
                    fps=info.fps,
                    pitch_length=105.0,
                    pitch_width=68.0,
                    keyframes=[],
                )
                save_calibration(calibration, output_path)

            result = {
                "calibration_path": str(output_path),
                "fps": info.fps,
                "n_frames": info.n_frames,
                "width": info.width,
                "height": info.height,
                "message": "Calibration skeleton created. Use the calibration UI to place anchors.",
            }
            job_store.complete(job, result)
            return result
        except Exception as exc:
            job_store.fail(job, str(exc))
            raise

    async def extract(
        self,
        job: Job,
        video_path: Path,
        output_dir: Path,
        calibration_path: Optional[Path] = None,
        pitch_weights_path: Optional[Path] = None,
        start_s: float = 0.0,
        end_s: Optional[float] = None,
        device: str = "auto",
        model_size: str = "nano",
        resolution: int = 768,
        detector: str = "rfdetr",
        detector_weights_path: Optional[Path] = None,
        home_attacks: Optional[str] = None,
        no_cache: bool = False,
    ) -> Dict[str, Any]:
        """Run the full extraction pipeline on a video file."""
        job_store.start(job)
        try:
            output_dir.mkdir(parents=True, exist_ok=True)

            # Build mapper
            if calibration_path and calibration_path.exists():
                from pitch_replay.extract.calibration import load_calibration
                calibration = load_calibration(calibration_path)
                mapper = KeyframeFlowMapper(calibration)
            elif pitch_weights_path and pitch_weights_path.exists():
                mapper = KeypointModelMapper(pitch_weights_path, device)
            else:
                raise ValueError("Either calibration_path or pitch_weights_path is required")

            # Validate FPS match for calibration mapper
            if isinstance(mapper, KeyframeFlowMapper):
                with VideoReader(video_path, start_s, end_s) as reader:
                    fps = reader.info.fps
                    import math
                    if not math.isclose(mapper.calibration.fps, fps, rel_tol=0.001):
                        raise ValueError(
                            f"Calibration FPS {mapper.calibration.fps:g} does not match video FPS {fps:g}"
                        )

            # Build detector
            if detector == "ultralytics":
                if not detector_weights_path:
                    raise ValueError("--detector-weights required for ultralytics")
                det = UltralyticsDetector(detector_weights_path, device)
            else:
                det = RFDetrDetector(model_size, resolution, device, weights=detector_weights_path)

            config = ExtractConfig(
                start_s=start_s,
                end_s=end_s,
                device=device,
                detector=det,
                mapper=mapper,
                home_attacks=home_attacks,
            )
            if no_cache:
                import tempfile
                with tempfile.TemporaryDirectory(prefix="pitch-replay-") as temp:
                    config.cache_dir = Path(temp)
                    clip = run_extract(video_path, output_dir, config, self._progress_callback(job))
            else:
                clip = run_extract(video_path, output_dir, config, self._progress_callback(job))

            # Read report
            report_path = output_dir / ".cache" / "report.json"
            report = {}
            if report_path.exists():
                import json
                report = json.loads(report_path.read_text())

            result = {
                "match_id": output_dir.name,
                "output_dir": str(output_dir),
                "match_json": str(output_dir / "match.json"),
                "frames_parquet": str(output_dir / "frames.parquet"),
                "boxes_parquet": str(output_dir / "boxes.parquet"),
                "n_frames": clip.meta.n_frames,
                "fps": clip.meta.fps,
                "duration_s": clip.meta.n_frames / clip.meta.fps,
                "report": report,
                "message": "Extraction complete",
            }
            job_store.complete(job, result)
            return result
        except Exception as exc:
            job_store.fail(job, str(exc))
            raise

    def _progress_callback(self, job: Job):
        def callback(stage: str, i: int, n: int):
            if n > 0:
                job.progress = min(i / n, 1.0)
            job_store.update(job)
        return callback

    def get_match_meta(self, match_dir: Path) -> Dict[str, Any]:
        """Load match metadata from a processed clip directory."""
        import json
        match_json = match_dir / "match.json"
        if not match_json.exists():
            return {}
        return json.loads(match_json.read_text())
