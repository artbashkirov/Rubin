#!/usr/bin/env python3
"""
Build scroll sequence from key stills.

File order for reverse:true:
  frame-0001 = exploded (scroll end)
  frame-00NN = girl mid (scroll start)

Also writes hero-v2.mp4 and hero-explode.mp4.
"""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LANDING = ROOT / "assets" / "landing"
RAW = ROOT / "assets" / "hero-seq" / "raw"
WEBP = ROOT / "assets" / "hero-seq" / "webp"
CURSOR_ASSETS = Path(
    "/Users/abashkirov/.cursor/projects/Users-abashkirov-Documents-Projects-RUBIN/assets"
)

SEG = {
    "explode": 16,
    "flat_hold": 6,
    "emerge": 14,
    "laptop": 18,
    "cafe": 24,
}


def load_rgb(path: Path, size=(1920, 1080)) -> Image.Image:
    im = Image.open(path).convert("RGB")
    if im.size != size:
        im = im.resize(size, Image.Resampling.LANCZOS)
    return im


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp_frames(a: Image.Image, b: Image.Image, n: int) -> list[Image.Image]:
    if n <= 1:
        return [a.copy()]
    out = []
    for i in range(n):
        t = ease(i / (n - 1))
        out.append(Image.blend(a, b, t))
    return out


def find_key(name: str, paths: list[Path]) -> Path:
    for p in paths:
        if p.is_file():
            return p
    raise SystemExit(f"Missing {name}: {paths}")


def clear_dir(d: Path, pattern: str) -> None:
    d.mkdir(parents=True, exist_ok=True)
    for old in d.glob(pattern):
        old.unlink()


def frames_to_mp4(frames: list[Image.Image], dest: Path, fps: int = 18) -> None:
    ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
    if not Path(ffmpeg).is_file():
        print("skip mp4, no ffmpeg:", dest.name)
        return
    tmp = dest.parent / f".tmp-{dest.stem}"
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True)
    try:
        for i, fr in enumerate(frames):
            # JPEG staging is much faster than PNG
            fr.save(tmp / f"f-{i:04d}.jpg", quality=92, subsampling=0)
        dest.parent.mkdir(parents=True, exist_ok=True)
        cmd = [
            ffmpeg,
            "-y",
            "-framerate",
            str(fps),
            "-i",
            str(tmp / "f-%04d.jpg"),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "18",
            "-movflags",
            "+faststart",
            str(dest),
        ]
        subprocess.check_call(cmd)
        print(f"Wrote {dest} ({dest.stat().st_size/1024:.0f} KB)")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main() -> None:
    girl = load_rgb(LANDING / "girl-mid.png")
    laptop = load_rgb(
        find_key(
            "laptop",
            [LANDING / "hero-key-laptop-face.jpg", CURSOR_ASSETS / "hero-key-laptop-face.jpg"],
        )
    )
    emerge = load_rgb(
        find_key(
            "emerge",
            [
                LANDING / "hero-key-terminal-emerge.jpg",
                CURSOR_ASSETS / "hero-key-terminal-emerge.jpg",
            ],
        )
    )
    flat = load_rgb(LANDING / "terminal-flat-hero.png")
    exploded = load_rgb(LANDING / "terminal-exploded.png")

    laptop.save(LANDING / "hero-key-laptop-face.jpg", quality=92)
    emerge.save(LANDING / "hero-key-terminal-emerge.jpg", quality=92)

    story: list[Image.Image] = []
    story += lerp_frames(girl, laptop, SEG["cafe"])
    story += lerp_frames(laptop, emerge, SEG["laptop"])
    story += lerp_frames(emerge, flat, SEG["emerge"])
    story += [flat.copy() for _ in range(SEG["flat_hold"])]
    story += lerp_frames(flat, exploded, SEG["explode"])

    files = list(reversed(story))  # 0001=exploded … N=girl
    count = len(files)

    clear_dir(RAW, "*.png")
    clear_dir(RAW, "frame-*.png")
    clear_dir(WEBP, "frame-*.webp")

    print(f"Writing {count} frames…")
    for i, fr in enumerate(files, start=1):
        # player prefers webp; keep slim raw jpeg-as-png name for debug
        webp = WEBP / f"frame-{i:04d}.webp"
        fr_s = fr
        if fr.width > 1728:
            h = round(fr.height * (1728 / fr.width))
            fr_s = fr.resize((1728, h), Image.Resampling.LANCZOS)
        fr_s.save(webp, "WEBP", quality=82, method=4)
        # 2-digit raw for rawPad fallback
        fr_s.save(RAW / f"{i:02d}.png", "PNG", optimize=True)
        if i % 15 == 0 or i == count:
            print(f"  {i}/{count}")

    # Videos (forward narrative)
    transform = (
        lerp_frames(girl, laptop, 20)
        + lerp_frames(laptop, emerge, 14)
        + lerp_frames(emerge, flat, 12)
        + [flat.copy() for _ in range(4)]
    )
    frames_to_mp4(transform, LANDING / "hero-v2.mp4")
    explode = lerp_frames(flat, exploded, 20) + [exploded.copy() for _ in range(3)]
    frames_to_mp4(explode, LANDING / "hero-explode.mp4")

    meta = {
        "count": count,
        "reverse": True,
        "start": "girl-mid",
        "end": "terminal-exploded",
        "segments": SEG,
    }
    (ROOT / "hero-prototype" / "sequence-meta.json").write_text(
        json.dumps(meta, indent=2) + "\n", encoding="utf-8"
    )
    print(f"DONE count={count}")


if __name__ == "__main__":
    main()
