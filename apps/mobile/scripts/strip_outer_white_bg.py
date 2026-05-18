"""Launcher for `mobile_scripts.strip_outer_white_bg` (path stable for docs)."""

from __future__ import annotations

import sys
from pathlib import Path

_scripts_dir = Path(__file__).resolve().parent
if str(_scripts_dir) not in sys.path:
    sys.path.insert(0, str(_scripts_dir))

from mobile_scripts.strip_outer_white_bg import main

if __name__ == "__main__":
    main()
