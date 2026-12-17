"""Stats service wrapping pitch_replay.stats.summary and tracking.load_clip."""

import sys
import json
from pathlib import Path
from typing import Dict, Any, Optional, Union

SRC_PATH = Path(__file__).resolve().parents[3] / "src"
if str(SRC_PATH) not in sys.path:
    sys.path.insert(0, str(SRC_PATH))

from pitch_replay.tracking import load_clip  # noqa: E402
from pitch_replay.stats import summary  # noqa: E402


class StatsService:
    def __init__(self, output_dir: Path):
        self.output_dir = output_dir

    def _resolve_match_dir(self, match_id_or_dir: Union[str, Path]) -> Path:
        if isinstance(match_id_or_dir, Path):
            return match_id_or_dir
        return self.output_dir / match_id_or_dir

    def get_stats(self, match_id_or_dir: Union[str, Path]) -> Dict[str, Any]:
        """Return whole-clip stats JSON for a processed match."""
        match_dir = self._resolve_match_dir(match_id_or_dir)
        clip = load_clip(match_dir)
        result = summary(clip)
        result["match_id"] = match_dir.name
        return result

    def get_match_summary(self, match_id_or_dir: Union[str, Path]) -> Dict[str, Any]:
        """Return a lightweight summary for match listings."""
        match_dir = self._resolve_match_dir(match_id_or_dir)
        match_id = match_dir.name
        match_json = match_dir / "match.json"
        report_path = match_dir / ".cache" / "report.json"

        meta = {}
        if match_json.exists():
            meta = json.loads(match_json.read_text())

        report = {}
        if report_path.exists():
            report = json.loads(report_path.read_text())

        return {
            "match_id": match_id,
            "filename": meta.get("source_video", match_id),
            "duration_s": meta.get("n_frames", 0) / meta.get("fps", 1),
            "fps": meta.get("fps"),
            "n_frames": meta.get("n_frames"),
            "created_at": meta.get("created_at"),
            "usable_frames": report.get("usable_frames"),
            "people_tracks": report.get("people_tracks"),
            "ball_frames": report.get("ball_frames"),
            "mean_calibration_error_m": report.get("mean_calibration_error_m"),
        }

    def list_matches(self, output_dir: Optional[Path] = None) -> list[Dict[str, Any]]:
        """List all processed matches."""
        target_dir = output_dir or self.output_dir
        if not target_dir.exists():
            return []
        matches = []
        for child in sorted(target_dir.iterdir()):
            if child.is_dir() and (child / "match.json").exists():
                matches.append(self.get_match_summary(child))
        return matches
