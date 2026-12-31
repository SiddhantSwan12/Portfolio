"""Bakes src/app/fonts/tarmac.woff2, the live version of the painted lettering.

Letters on tarmac are drawn tall so a driver can read them at an angle. This takes the heaviest cut of
Overpass and stands it up by STRETCH: heights are scaled and widths, spacing and kerning are left as
drawn, so the stems stay even. Overpass is under the SIL Open Font License 1.1, and so is this
version. The licence travels in the font's name table.

    pip install fonttools brotli
    python scripts/bake-font.py path/to/Overpass[wght].ttf
"""
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

STRETCH = 1.45
WEIGHT = 900
TEXT = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?'’\"“”&/+-–−()%₹#@~é"

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": WEIGHT})

options = Options()
options.name_IDs = ["*"]
options.layout_features = ["kern", "mark", "mkmk", "ccmp", "tnum", "lnum"]
options.hinting = False
subset = Subsetter(options)
subset.populate(text=TEXT)
subset.subset(font)

glyf = font["glyf"]
for name in font.getGlyphOrder():
    glyph = glyf[name]
    if glyph.isComposite():
        for part in glyph.components:
            part.y = round(part.y * STRETCH)
    elif glyph.numberOfContours > 0:
        for i, (x, y) in enumerate(glyph.coordinates):
            glyph.coordinates[i] = (x, round(y * STRETCH))
for name in font.getGlyphOrder():
    glyf[name].recalcBounds(glyf)

# A taller em keeps the font size meaning what it did for height, and makes the letters narrower.
font["head"].unitsPerEm = round(font["head"].unitsPerEm * STRETCH)
for table, fields in {
    "hhea": ("ascent", "descent", "lineGap"),
    "OS/2": ("sTypoAscender", "sTypoDescender", "sTypoLineGap", "usWinAscent", "usWinDescent", "sxHeight", "sCapHeight"),
}.items():
    for field in fields:
        setattr(font[table], field, round(getattr(font[table], field) * STRETCH))

for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = "Tarmac"

out = Path(__file__).parent.parent / "src/app/fonts/tarmac.woff2"
out.parent.mkdir(exist_ok=True)
font.flavor = "woff2"
font.save(out)
print(out.name, out.stat().st_size, "bytes,", len(font.getGlyphOrder()), "glyphs")
