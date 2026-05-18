"""Strip outer solid backdrop via flood-fill from edges (keeps interior whites)."""

from __future__ import annotations

import argparse
from collections import deque

from PIL import Image


def near_white(
    r: int,
    g: int,
    b: int,
    rgb_low: int = 232,
    rgb_gap_max: int = 35,
) -> bool:
    if min(r, g, b) < rgb_low:
        return False
    mx = max(r, g, b)
    mn = min(r, g, b)
    return (mx - mn) <= rgb_gap_max


def edge_connected_white_indices(
    rgb_pixels: list[list[tuple[int, int, int]]],
) -> set[tuple[int, int]]:
    h = len(rgb_pixels)
    w = len(rgb_pixels[0])
    visited = [[False] * w for _ in range(h)]
    bg: set[tuple[int, int]] = set()
    q: deque[tuple[int, int]] = deque()

    def try_seed(y: int, x: int) -> None:
        if not (0 <= y < h and 0 <= x < w) or visited[y][x]:
            return
        r, g, b = rgb_pixels[y][x]
        if not near_white(r, g, b):
            visited[y][x] = True
            return
        visited[y][x] = True
        bg.add((y, x))
        q.append((y, x))

    for x in range(w):
        try_seed(0, x)
        try_seed(h - 1, x)
    for y in range(h):
        try_seed(y, 0)
        try_seed(y, w - 1)

    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            try_seed(ny, nx)

    return bg


def strip_outer_white_background(im: Image.Image) -> Image.Image:
    """Return RGBA copy of `im` with edge-connected near-white pixels alpha-zeroed."""
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    rgb_pixels = [[px[x, y][:3] for x in range(w)] for y in range(h)]
    bg = edge_connected_white_indices(rgb_pixels)

    out = rgba.copy()
    op = out.load()
    for y in range(h):
        for x in range(w):
            if (y, x) in bg:
                r, g, b, _ = op[x, y]
                op[x, y] = (r, g, b, 0)
    return out


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("input_png")
    parser.add_argument("output_png")
    args = parser.parse_args(argv)

    im = Image.open(args.input_png).convert("RGBA")
    out = strip_outer_white_background(im)
    out.save(args.output_png, optimize=True)


if __name__ == "__main__":  # pragma: no cover
    main()
