"""Generate src/fonts/winonweb-icons.woff2: the icons where Windows' own icon fonts are missing.

WinUI draws icons with Segoe Fluent Icons, which only Windows has and which may not be shipped.
This font has the ones that the controls and the gallery use, at the same code points, with the
shapes of Microsoft's Fluent UI System Icons (MIT). It comes after the Segoe fonts in
--win-font-family-icons, so Windows never loads it.

Each icon gets the size and the place that Segoe's has in its square. Fluent UI System Icons come
in several sizes with lines of different weight: the one whose lines are closest is taken. Only
these measures are read from the Segoe font.

usage: python scripts/make-icon-font.py <folder of @fluentui/svg-icons>/icons
       (on Windows 11; needs fontTools, brotli and skia-pathops. Made with @fluentui/svg-icons 1.1.348.)

To add an icon, put its code and name in ICONS and run this again.
"""
import re
import sys
from pathlib import Path

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.perimeterPen import PerimeterPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

SEGOE = "C:/Windows/Fonts/SegoeIcons.ttf"
OUT = Path(__file__).resolve().parent.parent / "src" / "fonts" / "winonweb-icons.woff2"
UPM = 2048

# Segoe's code point: the name in Fluent UI System Icons, "regular" unless it says "filled".
ICONS = {
    # In the controls
    0xE70D: "chevron_down", 0xE70E: "chevron_up", 0xE710: "add", 0xE711: "dismiss",
    0xE712: "more_horizontal", 0xE76C: "chevron_right", 0xE96D: "chevron_up", 0xE96E: "chevron_down", 0xE721: "search", 0xE73E: "checkmark", 0xE894: "dismiss",
    0xE8C9: "important", 0xE8FB: "checkmark", 0xE915: "circle filled", 0xE973: "chevron_left",
    0xE974: "chevron_right", 0xEA38: "text_asterisk", 0xEC8F: "chevron_up_down",
    0xEDD9: "caret_left filled", 0xEDDA: "caret_right filled", 0xEDDB: "caret_up filled",
    0xEDDC: "caret_down filled", 0xF136: "circle filled",
    0xF13D: "dismiss filled", 0xF13E: "checkmark filled", 0xF78D: "eye",
    # In examples, and in the gallery itself
    0xE700: "navigation", 0xE706: "weather_sunny", 0xE708: "weather_moon", 0xE70F: "edit", 0xE713: "settings",
    0xE715: "mail", 0xE71B: "link", 0xE72C: "arrow_clockwise", 0xE72D: "share",
    0xE72E: "lock_closed", 0xE737: "window", 0xE8E5: "document_arrow_right", 0xE734: "star", 0xE735: "star filled", 0xE73A: "checkbox_checked", 0xE74C: "apps",
    0xE74D: "delete", 0xE74E: "save", 0xE768: "play", 0xE769: "pause", 0xE771: "paint_brush", 0xE774: "globe", 0xE77B: "person", 0xE77F: "clipboard_paste",
    0xE787: "calendar_ltr", 0xE790: "color", 0xE7B8: "archive", 0xE7C4: "square_multiple",
    0xE80A: "table", 0xE80F: "home", 0xE823: "clock", 0xE82F: "lightbulb",
    0xE895: "arrow_sync", 0xE89F: "panel_right_contract", 0xE8A1: "content_view", 0xE8A5: "document",
    0xE8A9: "grid", 0xE8AB: "arrow_swap", 0xE8B0: "cursor", 0xE8B7: "folder",
    0xE8BD: "chat", 0xE8BF: "calendar_day", 0xE8C4: "text_bullet_list_tree",
    0xE8C6: "cut", 0xE8C8: "copy", 0xE8D2: "text_font", 0xE8DB: "text_italic", 0xE8DC: "text_underline",
    0xE8DD: "text_bold", 0xE8EF: "calculator", 0xE8F2: "chat_multiple",
    0xE8FD: "text_bullet_list", 0xE90A: "comment", 0xE91B: "image", 0xE946: "info",
    0xE9D2: "data_area", 0xE9D9: "pulse_square", 0xE9E9: "options", 0xEA37: "text_align_left",
    0xEA80: "lightbulb", 0xEC12: "rectangle_landscape", 0xEC42: "comment", 0xEC92: "calendar_clock",
    0xECCB: "radio_button filled", 0xF0E2: "grid", 0xF16A: "spinner_ios",
}

# The "i" and the "!" of an InfoBar are a dot and a line, without the circle that they have in Fluent UI
# System Icons.
DRAWN = {
    0xF13F: "M5 2.6a.6.6 0 1 1 1.2 0a.6.6 0 1 1-1.2 0z M5.1 4.9a.5.5 0 0 1 1 0v3.8a.5.5 0 0 1-1 0z",
    0xF13C: "M5 8.6a.6.6 0 1 1 1.2 0a.6.6 0 1 1-1.2 0z M5.1 2.5a.5.5 0 0 1 1 0v3.8a.5.5 0 0 1-1 0z",
}


def recorded(draw):
    pen = DecomposingRecordingPen({})
    draw(pen)
    # A filled path in an SVG is closed, also where it does not say so.
    pen.value = [("closePath", ()) if op == "endPath" else (op, args) for op, args in pen.value]
    return pen


def bounds(pen):
    b = BoundsPen(None)
    pen.replay(b)
    return b.bounds


def weight(pen):
    """About how thick the lines are: a line's area over half of its outline."""
    path, outline = pathops.Path(), PerimeterPen()
    pen.replay(path.getPen())
    path.simplify(fix_winding=True)
    path.draw(outline)
    return 2 * abs(path.area) / outline.value


def variants(folder, name):
    name, _, style = name.partition(" ")
    for file in sorted(folder.glob(f"{name}_*_{style or 'regular'}.svg")):
        if not re.fullmatch(rf"{name}_\d+_(regular|filled)", file.stem):
            continue
        svg = file.read_text(encoding="utf-8")
        assert "evenodd" not in svg and "transform" not in svg, file
        yield file.stem, " ".join(re.findall(r'<path[^>]* d="([^"]+)"', svg))


def fitted(d, box):
    """The path with the size of the box, in its middle, the right way up."""
    path = recorded(lambda pen: parse_path(d, pen))
    x0, y0, x1, y1 = bounds(path)
    bx0, by0, bx1, by1 = box
    s = (((bx1 - bx0) * (by1 - by0)) / ((x1 - x0) * (y1 - y0))) ** 0.5
    s = min(s, UPM / (x1 - x0), UPM / (y1 - y0))
    move = (s, 0, 0, -s, (bx0 + bx1) / 2 - s * (x0 + x1) / 2, (by0 + by1) / 2 + s * (y0 + y1) / 2)
    return recorded(lambda pen: path.replay(TransformPen(pen, move)))


def main():
    folder = Path(sys.argv[1])
    segoe = TTFont(SEGOE)
    glyphs, cmap = segoe.getGlyphSet(), segoe.getBestCmap()
    assert segoe["head"].unitsPerEm == UPM and segoe["hhea"].ascent == UPM and segoe["hhea"].descent == 0

    out = {".notdef": TTGlyphPen(None).glyph()}
    for code in sorted([*ICONS, *DRAWN]):
        theirs = recorded(glyphs[cmap[code]].draw)
        assert glyphs[cmap[code]].width == UPM, hex(code)
        paths = [("drawn", DRAWN[code])] if code in DRAWN else list(variants(folder, ICONS[code]))
        assert paths, ICONS.get(code)
        box, want = bounds(theirs), weight(theirs)
        name, ours = min(((n, fitted(d, box)) for n, d in paths), key=lambda v: abs(weight(v[1]) - want))
        print(f"{code:04X} {name:36} line {weight(ours):4.0f}, Segoe {want:4.0f}")
        tt = TTGlyphPen(None)
        ours.replay(Cu2QuPen(tt, max_err=1.5, reverse_direction=True))
        out[f"u{code:04X}"] = tt.glyph()

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(list(out))
    fb.setupCharacterMap({int(n[1:], 16): n for n in out if n != ".notdef"})
    fb.setupGlyf(out)
    glyf = fb.font["glyf"]
    fb.setupHorizontalMetrics({n: (UPM, getattr(glyf[n], "xMin", 0)) for n in out})
    # Segoe's: the line is the square.
    fb.setupHorizontalHeader(ascent=UPM, descent=0, lineGap=0)
    fb.setupOS2(sTypoAscender=UPM, sTypoDescender=0, sTypoLineGap=0, usWinAscent=UPM, usWinDescent=0, fsType=0)
    fb.setupNameTable({
        "copyright": "Shapes: Fluent UI System Icons, Copyright (c) 2020 Microsoft Corporation",
        "familyName": "WinOnWeb Icons", "styleName": "Regular",
        "licenseDescription": "MIT License",
    })
    fb.setupPost(keepGlyphNames=False)
    fb.font["head"].created = fb.font["head"].modified = 3860000000  # fixed: the same icons, the same file
    fb.font.recalcTimestamp = False
    fb.font.flavor = "woff2"
    OUT.parent.mkdir(exist_ok=True)
    fb.font.save(OUT)
    print(f"wrote {OUT.name}: {len(out) - 1} icons, {OUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()
