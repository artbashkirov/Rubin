#!/usr/bin/env python3
"""
Local idle from girl-mid — gaze locked, visible motion:
glare drift, hand/trackpad, barista (right side), one blink.
"""
from __future__ import annotations

import math
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
LANDING = ROOT / "assets" / "landing"
OUT = LANDING / "hero-idle.mp4"
FPS = 24
DURATION = 4.0
SIZE = (1920, 1080)


def load(path: Path) -> Image.Image:
    return Image.open(path).convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)


def ease(t: float) -> float:
    return t * t * (3.0 - 2.0 * t)


def pulse(t: float, center: float, width: float, peak: float) -> float:
    if width <= 0:
        return 0.0
    x = abs(t - center) / width
    if x >= 1.0:
        return 0.0
    return peak * (1.0 - ease(x))


def shift_x(im: Image.Image, px: int) -> Image.Image:
    if px == 0:
        return im
    return ImageChops.offset(im, px, 0)


def vertical_mask(y0_frac: float, band: int = 50) -> Image.Image:
    """0 above, 1 below soft edge at y0_frac."""
    grad = Image.new("L", (1, SIZE[1]))
    y0 = int(SIZE[1] * y0_frac)
    pixels = []
    for y in range(SIZE[1]):
        if y < y0 - band:
            pixels.append(0)
        elif y < y0:
            pixels.append(int(255 * (y - (y0 - band)) / band))
        else:
            pixels.append(255)
    grad.putdata(pixels)
    return grad.resize(SIZE, Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(14))


def horizontal_mask(x0_frac: float, band: int = 80) -> Image.Image:
    """0 left, 1 right soft edge at x0_frac — for barista zone."""
    grad = Image.new("L", (SIZE[0], 1))
    x0 = int(SIZE[0] * x0_frac)
    pixels = []
    for x in range(SIZE[0]):
        if x < x0 - band:
            pixels.append(0)
        elif x < x0:
            pixels.append(int(255 * (x - (x0 - band)) / band))
        else:
            pixels.append(255)
    grad.putdata(pixels)
    return grad.resize(SIZE, Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(18))


def face_protect_mask() -> Image.Image:
    """Keep center-left face zone closer to base (reduce identity wobble)."""
    # white = allow motion, black = protect (prefer base)
    m = Image.new("L", SIZE, 255)
    # approximate face box on girl-mid
    # darken protect region
    protect = Image.new("L", SIZE, 0)
    # ellipse-ish via blurred rect
    box = Image.new("L", SIZE, 0)
    # face roughly center-left
    from PIL import ImageDraw

    draw = ImageDraw.Draw(box)
    draw.ellipse((520, 120, 980, 720), fill=255)
    protect = box.filter(ImageFilter.GaussianBlur(40))
    # motion allowed = 255 - 0.75*protect
    return ImageChops.subtract(m, protect.point(lambda p: int(p * 0.75)))


def composite_amount(base: Image.Image, alt: Image.Image, mask: Image.Image, amount: float) -> Image.Image:
    if amount <= 0.01:
        return base
    mixed = Image.blend(base, alt, min(1.0, amount))
    # scale mask by amount
    m = mask.point(lambda p: int(p * min(1.0, amount)))
    return Image.composite(mixed, base, m)


def main() -> None:
    base_p = LANDING / "girl-mid.png"
    if not base_p.is_file():
        raise SystemExit(f"Missing {base_p}")

    base = load(base_p)
    glare = load(LANDING / "girl-mid-idle-glare.png") if (LANDING / "girl-mid-idle-glare.png").is_file() else None
    blink = load(LANDING / "girl-mid-idle-blink.png") if (LANDING / "girl-mid-idle-blink.png").is_file() else None
    hand = load(LANDING / "girl-mid-idle-hand.png") if (LANDING / "girl-mid-idle-hand.png").is_file() else None
    idle_b = load(LANDING / "girl-mid-idle-b.png") if (LANDING / "girl-mid-idle-b.png").is_file() else None

    # Stronger glare plate
    glare_plate = None
    if glare is not None:
        glare_plate = Image.blend(base, glare, 0.72)
        glare_plate = ImageEnhance.Brightness(glare_plate).enhance(1.08)
        glare_plate = ImageEnhance.Contrast(glare_plate).enhance(1.05)

    # Barista / BG plate — prefer idle_b or hand/glare on right
    bg_plate = idle_b or glare or hand
    right_mask = horizontal_mask(0.62, band=120)
    # cut top-left face out of right mask a bit already by x
    lower_mask = vertical_mask(0.50, band=60)
    face_ok = face_protect_mask()

    n = int(FPS * DURATION)
    tmp = Path(tempfile.mkdtemp(prefix="hero-idle-local-"))
    try:
        for i in range(n):
            t = i / max(n - 1, 1)
            frame = base

            # --- glare: clearly visible drift ---
            if glare_plate is not None:
                phase = 2.0 * math.pi * t
                amt = 0.28 + 0.22 * math.sin(phase)  # ~0.06..0.50
                sh = int(round(22.0 * math.sin(phase)))
                plate = shift_x(glare_plate, sh)
                # also slight vertical feel via second phase blend
                frame = Image.blend(frame, plate, max(0.08, min(0.55, amt)))
                # re-protect face a bit so glare doesn't morph eyes too hard
                frame = Image.composite(frame, base, face_ok.point(lambda p: int(40 + p * 0.55)))

            # --- barista / right BG ---
            if bg_plate is not None:
                bamt = 0.25 + 0.30 * math.sin(2.0 * math.pi * t + 1.2)
                bamt = max(0.12, min(0.55, bamt))
                frame = composite_amount(frame, bg_plate, right_mask, bamt)

            # --- hand / trackpad lower ---
            if hand is not None:
                h = (
                    pulse(t, 0.22, 0.14, 0.55)
                    + pulse(t, 0.55, 0.12, 0.45)
                    + pulse(t, 0.82, 0.12, 0.50)
                )
                h = min(0.65, h)
                if h > 0.02:
                    frame = composite_amount(frame, hand, lower_mask, h)

            # --- one blink mid ---
            if blink is not None:
                b = pulse(t, 0.50, 0.055, 0.75)
                if b > 0.02:
                    # blink mostly on face zone (inverse of heavy body)
                    face_blink = ImageChops.invert(face_ok.point(lambda p: int(p * 0.35)))
                    # simpler: full blend for blink is ok — short
                    frame = Image.blend(frame, blink, b)

            if i == 0 or i == n - 1:
                frame = base

            frame.save(tmp / f"f-{i:04d}.png")

        ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
        subprocess.check_call(
            [
                ffmpeg,
                "-y",
                "-framerate",
                str(FPS),
                "-i",
                str(tmp / "f-%04d.png"),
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
        print(f"Wrote {OUT} ({OUT.stat().st_size / 1024:.0f} KB)")
        print(
            f"glare={glare is not None} hand={hand is not None} "
            f"blink={blink is not None} bg={bg_plate is not None}"
        )
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
