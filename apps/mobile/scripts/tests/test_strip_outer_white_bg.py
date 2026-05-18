"""Tests for outer backdrop stripping (edge-connected near-white flood fill)."""

from __future__ import annotations

from pathlib import Path

import pytest
from mobile_scripts.strip_outer_white_bg import (
    edge_connected_white_indices,
    main,
    near_white,
    strip_outer_white_background,
)
from PIL import Image


@pytest.mark.parametrize(
    ("rgb", "expected"),
    [
        ((250, 250, 250), True),
        ((240, 235, 238), True),
        ((231, 250, 250), False),
        ((100, 250, 250), False),
        ((255, 200, 255), False),
    ],
)
def test_near_white(rgb: tuple[int, int, int], expected: bool) -> None:
    assert near_white(*rgb) is expected


def test_near_white_custom_thresholds() -> None:
    assert near_white(200, 200, 200, rgb_low=190, rgb_gap_max=10) is True
    assert near_white(180, 200, 200, rgb_low=190, rgb_gap_max=10) is False


def test_edge_connected_all_white_small_grid() -> None:
    grid = [[(250, 250, 250)] * 3 for _ in range(3)]
    bg = edge_connected_white_indices(grid)
    assert bg == {(y, x) for y in range(3) for x in range(3)}


def test_edge_connected_border_only() -> None:
    dark = (80, 80, 80)
    white = (250, 250, 250)
    grid = [
        [white, white, white, white, white],
        [white, dark, dark, dark, white],
        [white, dark, white, dark, white],
        [white, dark, dark, dark, white],
        [white, white, white, white, white],
    ]
    bg = edge_connected_white_indices(grid)
    inner_white = (2, 2)
    assert inner_white not in bg
    assert (0, 0) in bg and (2, 0) in bg


def test_edge_connected_no_white_border() -> None:
    dark = (40, 40, 40)
    grid = [[dark] * 4 for _ in range(4)]
    bg = edge_connected_white_indices(grid)
    assert bg == set()


def test_strip_outer_white_makes_edge_transparent() -> None:
    white = (255, 255, 255, 255)
    inner = (200, 40, 40, 255)
    im = Image.new("RGBA", (5, 5), white)
    px = im.load()
    for y in range(1, 4):
        for x in range(1, 4):
            px[x, y] = inner
    out = strip_outer_white_background(im)
    opx = out.load()
    for x in range(5):
        assert opx[x, 0][3] == 0
        assert opx[x, 4][3] == 0
    assert opx[2, 2][3] == 255


def test_strip_outer_white_preserves_inter_island_white() -> None:
    dark = (60, 60, 60, 255)
    white = (250, 250, 250, 255)
    im = Image.new("RGBA", (7, 7), dark)
    px = im.load()
    for x in range(7):
        px[x, 0] = white
        px[x, 6] = white
    for y in range(7):
        px[0, y] = white
        px[6, y] = white
    px[3, 3] = white
    out = strip_outer_white_background(im)
    assert out.getpixel((3, 3))[3] == 255


def test_main_writes_output(tmp_path: Path) -> None:
    inp = tmp_path / "in.png"
    outp = tmp_path / "out.png"
    Image.new("RGBA", (4, 4), (255, 255, 255, 255)).save(inp)
    main([str(inp), str(outp)])
    assert outp.is_file()
    loaded = Image.open(outp).convert("RGBA")
    assert loaded.getpixel((0, 0))[3] == 0


def test_main_argv_none_uses_sys_argv(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    inp = tmp_path / "a.png"
    out = tmp_path / "b.png"
    Image.new("RGBA", (2, 2), (255, 255, 255, 255)).save(inp)
    monkeypatch.setattr("sys.argv", ["prog", str(inp), str(out)])
    main(None)
    assert out.is_file()
