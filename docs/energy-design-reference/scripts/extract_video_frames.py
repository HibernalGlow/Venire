#!/usr/bin/env python3
"""
Extract key frames and tiled contact sheets from the archived Google Design
MP4 videos using Homebrew ffmpeg, for 1:1 visual & motion parity analysis.
"""
import os
import subprocess

FFMPEG = "/opt/homebrew/bin/ffmpeg"
FFPROBE = "/opt/homebrew/bin/ffprobe"
BASE = "/Users/glow/Base/Code/Freya/Venire/docs/energy-design-reference"
OUT_ROOT = os.path.join(BASE, "frames")
os.makedirs(OUT_ROOT, exist_ok=True)

TARGETS = [
    ("gemini", "gemini-ai-visual-design/assets/videos/02_HisotryOfFluidity_16x9_FadeOnOff_x2_v08.mp4", 6, "3x2"),
    ("gemini", "gemini-ai-visual-design/assets/videos/03_PressHold_SideSwipe_Carousel_FadeOnOff_x2_v11.mp4", 6, "3x2"),
    ("gemini", "gemini-ai-visual-design/assets/videos/04_SpectrumShift_16x9_02_x2_v08.mp4", 6, "3x2"),
    ("gemini", "gemini-ai-visual-design/assets/videos/05_6c_GPIThinking_C2.mp4", 8, "4x2"),
    ("gemini", "gemini-ai-visual-design/assets/videos/06_Write_In_Less_Time_2.mp4", 6, "3x2"),
    ("ai-era", "google-ai-era-visual-identity/assets/videos/01_Google_in_the_AI_Era_Sizzle_00_Full_1920x1080_v32_min.mp4", 12, "4x3"),
    ("ai-era", "google-ai-era-visual-identity/assets/videos/02_Borealis_-_Overview_-_Energy.mp4", 6, "3x2"),
    ("ai-era", "google-ai-era-visual-identity/assets/videos/03_Google_in_AI_Era_02.mp4", 6, "3x2"),
    ("ai-era", "google-ai-era-visual-identity/assets/videos/04_00_IconsBento_003.mp4", 6, "3x2"),
]


def get_duration(path: str) -> float:
    out = subprocess.check_output(
        [FFPROBE, "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path],
        text=True,
    ).strip()
    return float(out)


def main():
    for group, rel_path, count, tile in TARGETS:
        src = os.path.join(BASE, rel_path)
        stem = os.path.splitext(os.path.basename(src))[0]
        dur = get_duration(src)
        fps_rate = count / max(dur, 0.5)

        frame_dir = os.path.join(OUT_ROOT, f"{group}_{stem}")
        os.makedirs(frame_dir, exist_ok=True)

        # 1. Extract individual frames
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", src,
             "-vf", f"fps={fps_rate:.4f},scale=960:-2",
             "-frames:v", str(count), "-q:v", "2",
             os.path.join(frame_dir, "frame_%02d.jpg")],
            check=True,
        )

        # 2. Build contact sheet directly with ffmpeg tile filter
        sheet_path = os.path.join(OUT_ROOT, f"sheet_{group}_{stem}.jpg")
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", src,
             "-vf", f"fps={fps_rate:.4f},scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:black,tile={tile}",
             "-frames:v", "1", "-q:v", "2", sheet_path],
            check=True,
        )
        print(f"OK [{group}] {stem}: dur={dur:.1f}s -> {count} frames + {os.path.basename(sheet_path)}")


if __name__ == "__main__":
    main()
