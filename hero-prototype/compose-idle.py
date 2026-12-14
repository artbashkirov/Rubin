#!/usr/bin/env python3
"""Compose idle: girl from base + barista from right region. No glare."""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
LANDING = ROOT / "assets" / "landing"
BASE = LANDING / "idle-part-base.mp4"
BARISTA = LANDING / "idle-part-barista.mp4"
OUT = LANDING / "hero-idle.mp4"
SIZE = (1920, 1080)
FPS = 24


def extract(src: Path, dest_dir: Path, prefix: str) -> int:
    dest_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
    # scale to SIZE, force fps
    pattern = str(dest_dir / f"{prefix}-%04d.png")
    subprocess.check_call(
        [
            ffmpeg,
            "-y",
            "-i",
            str(src),
            "-vf",
            f"fps={FPS},scale={SIZE[0]}:{SIZE[1]}:flags=lanczos",
            pattern,
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return len(sorted(dest_dir.glob(f"{prefix}-*.png")))


def right_mask(size: tuple[int, int]) -> Image.Image:
    """Soft mask: barista zone on the right, protect girl/laptop center-left."""
    w, h = size
    # horizontal ramp starting ~58%
    grad = Image.new("L", (w, 1))
    x0 = int(w * 0.58)
    band = int(w * 0.10)
    pixels = []
    for x in range(w):
        if x < x0:
            pixels.append(0)
        elif x < x0 + band:
            pixels.append(int(255 * (x - x0) / band))
        else:
            pixels.append(255)
    grad.putdata(pixels)
    m = grad.resize(size, Image.Resampling.BILINEAR)
    # fade top a bit less needed; fade bottom slightly weaker near table? keep full
    # protect vertical mullion / girl: cut left of ~62% harder already
    # also reduce mask on lower-left spill — already 0 left of x0
    return m.filter(ImageFilter.GaussianBlur(28))


def main() -> None:
    if not BASE.is_file():
        raise SystemExit(f"Missing {BASE}")
    if not BARISTA.is_file():
        raise SystemExit(f"Missing {BARISTA}")

    tmp = Path(tempfile.mkdtemp(prefix="idle-comp-"))
    try:
        n_base = extract(BASE, tmp / "base", "b")
        n_bar = extract(BARISTA, tmp / "bar", "r")
        n = min(n_base, n_bar)
        if n < 8:
            raise SystemExit(f"Too few frames: base={n_base} barista={n_bar}")

        mask = right_mask(SIZE)
        out_dir = tmp / "out"
        out_dir.mkdir()

        for i in range(1, n + 1):
            base = Image.open(tmp / "base" / f"b-{i:04d}.png").convert("RGB")
            bar = Image.open(tmp / "bar" / f"r-{i:04d}.png").convert("RGB")
            Image.composite(bar, base, mask).save(out_dir / f"f-{i:04d}.png")

        ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
        subprocess.check_call(
            [
                ffmpeg,
                "-y",
                "-framerate",
                str(FPS),
                "-i",
                str(out_dir / "f-%04d.png"),
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "17",
                "-movflags",
                "+faststart",
                str(OUT),
            ]
        )
        print(f"Wrote {OUT} ({OUT.stat().st_size / 1024:.0f} KB) frames={n}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
