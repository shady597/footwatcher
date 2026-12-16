"""Render service wrapping pitch_replay.export.render_video."""

import sys
from pathlib import Path
from typing import Optional, Dict, Any

SRC_PATH = Path(__file__).resolve().parents[3] / "src"
if str(SRC_PATH) not in sys.path:
    sys.path.insert(0, str(SRC_PATH))

from pitch_replay.tracking import load_clip  # noqa: E402
from pitch_replay.export import render_video  # noqa: E402
from pitch_replay.renderer import RenderOptions  # noqa: E402


class RenderService:
    def __init__(self, output_dir: Path):
        self.output_dir = output_dir

    def _parse_size(self, size: Optional[str]) -> Optional[tuple[int, int]]:
        if not size:
            return None
        parts = size.split("x")
        if len(parts) != 2:
            return None
        return int(parts[0]), int(parts[1])

    def render(
        self,
        match_id: str,
        output_name: str,
        size: Optional[str] = None,
        side_by_side: bool = False,
        video_path: Optional[str] = None,
        start_s: float = 0.0,
        end_s: Optional[float] = None,
        trails: bool = False,
        shape: bool = False,
        heatmap: Optional[str] = None,
        no_hud: bool = False,
        labels: str = "id",
        control: bool = False,
        lines: bool = False,
    ) -> Dict[str, Any]:
        """Render an MP4 replay from a processed match clip."""
        match_dir = self.output_dir / match_id
        clip = load_clip(match_dir)

        dimensions = self._parse_size(size)
        if side_by_side and not dimensions:
            dimensions = (3840, 1080)
        elif not dimensions:
            dimensions = (1920, 1080)

        opts = RenderOptions(
            width=dimensions[0],
            height=dimensions[1],
            trails=trails,
            shape=shape,
            heatmap=heatmap,
            hud=not no_hud,
            labels=labels,
            control=control,
            lines=lines,
        )

        out_path = self.output_dir / f"{match_id}_{output_name}"
        render_video(
            clip,
            out_path,
            opts,
            start_s,
            end_s,
            side_by_side=side_by_side,
            video=Path(video_path) if video_path else None,
        )

        return {
            "match_id": match_id,
            "output_path": str(out_path),
            "size": dimensions,
            "message": "Render complete",
        }
