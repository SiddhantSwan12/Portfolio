"""Bakes road lettering to src/lib/lettering.ts.

Overpass descends from Highway Gothic, so its heaviest cut is the closest thing to what a road crew
paints. Each word becomes one outline in a tight box. The page then stretches the box, the way
letters on tarmac are stretched so a driver can read them at an angle.

    pip install fonttools
    python scripts/bake-lettering.py path/to/Overpass[wght].ttf
"""
import json
import re
import sys
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WORDS = [
    "SIDDHANT", "SWAN", "SIDD", "HANT",
    "TRAFFIC", "INTELLIGENCE", "SECURE", "WALLET", "QUORUM", "OPEN", "DICTATE",
    "EXPERIENCE", "SKILLS", "HORN", "OK", "PLEASE", "GO",
]
TIGHTEN = 14  # units taken out between letters

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": 900})
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()

out = {}
for word in WORDS:
    x = 0
    placed = []
    for ch in word:
        name = cmap[ord(ch)]
        placed.append((name, x))
        x += glyphs[name].width - TIGHTEN
    bounds = BoundsPen(glyphs)
    for name, dx in placed:
        glyphs[name].draw(TransformPen(bounds, Transform(1, 0, 0, 1, dx, 0)))
    x0, y0, x1, y1 = bounds.bounds
    pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
    for name, dx in placed:
        glyphs[name].draw(TransformPen(pen, Transform(1, 0, 0, -1, dx - x0, y1)))
    out[word] = {"w": round(x1 - x0), "h": round(y1 - y0), "d": re.sub(r"\s+", " ", pen.getCommands())}

body = "\n".join(f"  {json.dumps(k)}: {json.dumps(v)}," for k, v in out.items())
Path(__file__).parent.parent.joinpath("src/lib/lettering.ts").write_text(
    "// Written by scripts/bake-lettering.py from Overpass Black (SIL Open Font License).\n\n"
    f"export const lettering = {{\n{body}\n}} as const;\n\nexport type Word = keyof typeof lettering;\n"
)
print({k: (v["w"], v["h"], len(v["d"])) for k, v in out.items()})
