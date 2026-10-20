#!/usr/bin/env python3
"""
Motion report for a scroll recording. Run it on the Cursor reference and on the Warg recording
and compare the two outputs.

Usage: python3 tools/motion-report.py <video> [--header-px 52]
Needs: ffmpeg on PATH, numpy.

Prints:
  1. a 100ms timeline: pixel change, estimated scroll speed, state (scrolling / component-anim / still)
  2. header stability: how many 100ms steps changed the top header rows (should be 0 after the first scroll)
  3. component animation bursts while not scrolling, with their duration (reveals should be 0.3 to 0.4s)
"""
import argparse
import subprocess

import numpy as np


def frames(video: str, fps: int, w: int, h: int) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", video, "-vf", f"fps={fps},scale={w}:{h},format=gray", "-f", "rawvideo", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--header-px", type=int, default=52, help="header height in the recording's pixels")
    ap.add_argument("--src-height", type=int, default=1000)
    args = ap.parse_args()

    w, h = 400, 250
    f = frames(args.video, 10, w, h)
    header_rows = max(1, int(args.header_px * h / args.src_height) - 1)

    print("time_s,change,scroll_px,state")
    states = []
    header_changes_after_first_scroll = 0
    seen_scroll = False
    for i in range(1, len(f)):
        d = float(np.abs(f[i] - f[i - 1]).mean())
        band = slice(int(h * 0.3), int(h * 0.7))
        shift = min(range(-60, 61), key=lambda s: float(np.abs(np.roll(f[i - 1], -s, 0)[band] - f[i][band]).mean()))
        state = "scrolling" if shift > 0 else ("component-anim" if d > 0.05 else "still")
        states.append((i / 10, state))
        if shift > 0:
            seen_scroll = True
        hd = float(np.abs(f[i][:header_rows] - f[i - 1][:header_rows]).mean())
        if seen_scroll and hd > 0.5 and state != "scrolling":
            header_changes_after_first_scroll += 1
        print(f"{i / 10:.1f},{d:.2f},{shift},{state}")

    print()
    print(f"header_changes_while_still_after_first_scroll,{header_changes_after_first_scroll}")

    print()
    print("component_bursts_while_still (start_s,duration_s)")
    start = None
    for t, s in states:
        if s == "component-anim" and start is None:
            start = t
        elif s != "component-anim" and start is not None:
            print(f"{start:.1f},{t - start:.1f}")
            start = None


if __name__ == "__main__":
    main()
