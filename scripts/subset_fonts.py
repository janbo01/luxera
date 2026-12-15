#!/usr/bin/env python3
"""
Subset and compress all fonts in src/assets/fonts/ to only the unicode ranges
each font actually needs, then re-export as optimised woff2.
"""

import subprocess
import sys
from pathlib import Path

FONTS_DIR = Path(__file__).parent.parent / "src" / "assets" / "fonts"

# Unicode ranges per font family
# Latin-only fonts: JetBrains Mono & Cormorant Garamond
LATIN_RANGE = (
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,"
    "U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,"
    "U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
)

# Persian fonts: Narengi & IRANSans X. Only what Persian pages type: printable ASCII, the
# Arabic block (letters, Persian digits, ٬ ٫), guillemets, ZWNJ and direction marks, common
# punctuation, and the rial sign. Presentation forms are not listed: shaping reaches the
# joined forms through GSUB, which subsetting keeps.
PERSIAN_RANGE = (
    "U+0020-007E,U+00A0,U+00AB,U+00BB,U+00D7,"
    "U+0600-06FF,"
    "U+200C-200F,U+2010-2027,U+2030,U+2039-203A,U+2212,"
    "U+FB50-FB51,U+FDFC"
)

# OpenType features the site needs: Arabic shaping, ligatures, kerning, mark placement and
# tabular digits (prices use font-feature-settings: 'tnum'). The decorative ones (salt, swsh,
# ss01–ss05, dlig, aalt, …) roughly doubled Narengi's size and nothing turns them on.
PERSIAN_FEATURES = "ccmp,locl,isol,init,medi,fina,rlig,rclt,calt,liga,tnum,kern,mark,mkmk,curs"

FONT_UNICODE_MAP: dict[str, str] = {
    "JetBrainsMono-Regular.woff2":                        LATIN_RANGE,
    "CormorantGaramond-VariableFont_wght.woff2":           LATIN_RANGE,
    "CormorantGaramond-Italic-VariableFont_wght.woff2":    LATIN_RANGE,
    "Narengi-VF.woff2":                                    PERSIAN_RANGE,
    "IRANSansX-VF.woff2":                                  PERSIAN_RANGE,
}

# Variable fonts built from the vendor's file on every run, with the axes the site
# never moves pinned (the dot-style axes), so the output carries only the weight axis.
# The weight axis is cut to 400–700, the range the site uses (lighter or heavier requests
# snap to the nearest end).
VARIABLE_SOURCES: dict[str, tuple[str, dict[str, str]]] = {
    "Narengi-VF.woff2": ("NarengiVF.ttf", {"DOTS": "0", "wght": "400:700"}),
    "IRANSansX-VF.woff2": ("IRANSansXV.woff2", {"dots": "0", "wght": "400:700"}),
}


def human(n: int) -> str:
    return f"{n / 1024:.1f} KB"


def pin_axes(name: str) -> Path | None:
    """Instance the vendor file for `name` with its extra axes pinned; returns a temp TTF."""
    source, pins = VARIABLE_SOURCES[name]
    src = FONTS_DIR / source
    if not src.exists():
        print(f"  SKIP {name} (source {source} not found)")
        return None
    out = FONTS_DIR / f"{Path(name).stem}.pinned.ttf"
    cmd = [
        "fonttools", "varLib.instancer", str(src),
        *(f"{axis}={value}" for axis, value in pins.items()),
        "--output", str(out),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(f"  ERROR: {result.stderr.strip()}")
        return None
    return out


def subset(font_path: Path, unicodes: str, source: Path | None = None, features: str = "*") -> None:
    """Subset `source` (default: the font itself) into `font_path` as woff2."""
    src = source or font_path
    tmp = font_path.with_suffix(".subset.woff2")
    cmd = [
        "pyftsubset",
        str(src),
        f"--unicodes={unicodes}",
        "--flavor=woff2",
        f"--layout-features={features}",
        "--glyph-names",
        "--no-hinting",           # drop TT hinting — saves space, irrelevant on screen
        f"--output-file={tmp}",
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(f"  ERROR: {result.stderr.strip()}")
        if tmp.exists():
            tmp.unlink()
        return

    before = src.stat().st_size
    after  = tmp.stat().st_size
    saved  = before - after
    pct    = saved / before * 100

    if source or after < before:
        tmp.replace(font_path)
        print(f"  {font_path.name}: {human(before)} → {human(after)}  (-{human(saved)}, -{pct:.0f}%)")
    else:
        tmp.unlink()
        print(f"  {font_path.name}: already optimal ({human(before)}), skipped")


# Rebuilt Persian fonts are served under a versioned name: /fonts/*.woff2 is cached for a year
# as immutable, so a changed file must change its URL. After a rebuild, copy each output to
# public/fonts under a new name and update index.css and BaseLayout's preloads.
def main() -> None:
    if not FONTS_DIR.exists():
        sys.exit(f"Fonts directory not found: {FONTS_DIR}")

    print(f"Subsetting fonts in: {FONTS_DIR}\n")
    total_before = total_after = 0

    for name, unicodes in FONT_UNICODE_MAP.items():
        path = FONTS_DIR / name
        if name in VARIABLE_SOURCES:
            pinned = pin_axes(name)
            if not pinned:
                continue
            total_before += (FONTS_DIR / VARIABLE_SOURCES[name][0]).stat().st_size
            subset(path, unicodes, source=pinned, features=PERSIAN_FEATURES)
            pinned.unlink()
            total_after += path.stat().st_size
            continue
        if not path.exists():
            print(f"  SKIP {name} (not found)")
            continue
        before = path.stat().st_size
        total_before += before
        subset(path, unicodes)
        total_after += path.stat().st_size

    saved = total_before - total_after
    print(f"\nTotal: {human(total_before)} → {human(total_after)}  (-{human(saved)}, -{saved/total_before*100:.0f}%)")


if __name__ == "__main__":
    main()
