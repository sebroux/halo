#!/usr/bin/env python3
"""Builds the Halo documentation PDFs (EN + FR) from the Markdown files in halo/docs."""
import os, re, sys
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, PageBreak, PageTemplate, Paragraph, Preformatted,
                                Spacer, Table, TableStyle, KeepTogether)
from reportlab.platypus.tableofcontents import TableOfContents

ROOT = "/home/claude/halo"
OUT = "/mnt/user-data/outputs"
VERSION = "0.3.0"
AUTHOR = "Sébastien Roux"

# ── Fonts (DejaVu covers arrows, circled digits, check marks, box drawing) ─────────
FD = "/usr/share/fonts/truetype/dejavu/"
for name, file in [("Sans", "DejaVuSans.ttf"), ("Sans-Bold", "DejaVuSans-Bold.ttf"),
                   ("Sans-Italic", "DejaVuSans-Oblique.ttf"), ("Sans-BoldItalic", "DejaVuSans-BoldOblique.ttf"),
                   ("Mono", "DejaVuSansMono.ttf"), ("Mono-Bold", "DejaVuSansMono-Bold.ttf")]:
    pdfmetrics.registerFont(TTFont(name, FD + file))
pdfmetrics.registerFontFamily("Sans", normal="Sans", bold="Sans-Bold", italic="Sans-Italic", boldItalic="Sans-BoldItalic")
pdfmetrics.registerFontFamily("Mono", normal="Mono", bold="Mono-Bold", italic="Mono", boldItalic="Mono-Bold")

INK = colors.HexColor("#1d1b19")
AMBER = colors.HexColor("#e0a100")
AMBER_SOFT = colors.HexColor("#fff3d6")
GREY = colors.HexColor("#6b655c")
LINE = colors.HexColor("#d9d3c7")
CODE_BG = colors.HexColor("#f4f1ea")

S = {
    "body": ParagraphStyle("body", fontName="Sans", fontSize=9.6, leading=14, textColor=INK, spaceAfter=5),
    "h1": ParagraphStyle("h1", fontName="Sans-Bold", fontSize=22, leading=27, textColor=INK, spaceAfter=12, spaceBefore=0),
    "h2": ParagraphStyle("h2", fontName="Sans-Bold", fontSize=14, leading=18, textColor=INK, spaceBefore=14, spaceAfter=6),
    "h3": ParagraphStyle("h3", fontName="Sans-Bold", fontSize=11, leading=15, textColor=GREY, spaceBefore=10, spaceAfter=4),
    "bullet": ParagraphStyle("bullet", fontName="Sans", fontSize=9.6, leading=14, textColor=INK, leftIndent=16, bulletIndent=4, spaceAfter=2.5),
    "cell": ParagraphStyle("cell", fontName="Sans", fontSize=8.6, leading=11.6, textColor=INK),
    "cellh": ParagraphStyle("cellh", fontName="Sans-Bold", fontSize=8.6, leading=11.6, textColor=INK),
    "quote": ParagraphStyle("quote", fontName="Sans-Italic", fontSize=9.2, leading=13.5, textColor=INK, leftIndent=10, rightIndent=6),
    "code": ParagraphStyle("code", fontName="Mono", fontSize=8, leading=10.6, textColor=INK, leftIndent=8, rightIndent=8,
                           backColor=CODE_BG, borderPadding=(6, 6, 6, 6), spaceBefore=4, spaceAfter=10),
    "toc0": ParagraphStyle("toc0", fontName="Sans-Bold", fontSize=10.5, leading=17, leftIndent=0, spaceBefore=6),
    "toc1": ParagraphStyle("toc1", fontName="Sans", fontSize=9.4, leading=14, leftIndent=16),
}

# ── Inline markdown → ReportLab markup ───────────────────────────────────────────
def inline(s):
    codes = []
    def keep(m):
        codes.append(m.group(1)); return f"\x00{len(codes) - 1}\x00"
    s = re.sub(r"`([^`]+)`", keep, s)
    s = escape(s)
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<link href="\2" color="#0b57d0">\1</link>', s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)            # relative links → plain text
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"(?<![\w*])\*([^*\n]+)\*(?![\w*])", r"<i>\1</i>", s)
    s = re.sub(r"\x00(\d+)\x00", lambda m: f'<font face="Mono" size="8.4" backColor="#efe9dc">&nbsp;{escape(codes[int(m.group(1))])}&nbsp;</font>', s)
    return s

def plain(s):
    return re.sub(r"[`*]|\[([^\]]+)\]\([^)]*\)", lambda m: m.group(1) or "", s)

# ── Markdown parser (headings, paragraphs, lists, tables, code, quotes) ───────────
def parse(md):
    lines = md.splitlines(); i = 0; blocks = []
    skip = re.compile(r"^\[(English version|Version française)\]")
    while i < len(lines):
        ln = lines[i]
        if not ln.strip() or skip.match(ln) or ln.strip() == "---":
            i += 1; continue
        if ln.startswith("```"):
            i += 1; buf = []
            while i < len(lines) and not lines[i].startswith("```"):
                buf.append(lines[i]); i += 1
            i += 1; blocks.append(("code", "\n".join(buf))); continue
        m = re.match(r"^(#{1,3})\s+(.*)", ln)
        if m:
            blocks.append((f"h{len(m.group(1))}", m.group(2).strip())); i += 1; continue
        if ln.lstrip().startswith("|") and i + 1 < len(lines) and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i + 1]):
            rows = []
            while i < len(lines) and lines[i].lstrip().startswith("|"):
                if not re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i]):
                    rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            blocks.append(("table", rows)); continue
        if ln.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].startswith(">"):
                buf.append(lines[i].lstrip("> ").rstrip()); i += 1
            blocks.append(("quote", " ".join(b for b in buf if b))); continue
        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)", ln)
        if m:
            items = []
            while i < len(lines):
                m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)", lines[i])
                if m: items.append([m.group(2), m.group(3)]); i += 1
                elif lines[i].startswith("   ") and lines[i].strip() and items: items[-1][1] += " " + lines[i].strip(); i += 1
                else: break
            blocks.append(("list", items)); continue
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#|```|>|\||\s*([-*]|\d+\.)\s)", lines[i]) and not skip.match(lines[i]):
            buf.append(lines[i].strip()); i += 1
        blocks.append(("p", " ".join(buf)))
    return blocks

# ── Flowables ────────────────────────────────────────────────────────────────────
class Heading(Paragraph):
    """Paragraph that tells the document about TOC/outline entries."""
    def __init__(self, text, style, level):
        super().__init__(inline(text), style); self.level = level; self.raw = plain(text)

AVAIL = A4[0] - 4.4 * cm

def make_table(rows):
    ncol = max(len(r) for r in rows)
    rows = [r + [""] * (ncol - len(r)) for r in rows]
    data = [[Paragraph(inline(c), S["cellh" if ri == 0 else "cell"]) for c in r] for ri, r in enumerate(rows)]
    # Column widths: never narrower than the longest unbreakable token, rest shared by text length.
    mins, wts = [], []
    for c in range(ncol):
        cells = [plain(r[c]) for r in rows]
        tok = max((len(t) for x in cells for t in x.split()), default=4)
        mins.append(min(tok * 5.0 + 14, AVAIL * 0.6))
        wts.append(max(8, min(60, max(len(x) for x in cells))))
    total_min = sum(mins)
    if total_min >= AVAIL: widths = [m * AVAIL / total_min for m in mins]
    else:
        spare = AVAIL - total_min; tw = sum(wts)
        widths = [m + spare * w / tw for m, w in zip(mins, wts)]
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), AMBER_SOFT),
        ("LINEBELOW", (0, 0), (-1, 0), 0.8, AMBER),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    return [t, Spacer(1, 8)]

def flowables(blocks):
    out = []; first_h1 = True
    for kind, val in blocks:
        if kind == "h1":
            if not first_h1: out.append(PageBreak())
            first_h1 = False; out.append(Heading(val, S["h1"], 0))
        elif kind == "h2": out.append(Heading(val, S["h2"], 1))
        elif kind == "h3": out.append(Paragraph(inline(val), S["h3"]))
        elif kind == "p": out.append(Paragraph(inline(val), S["body"]))
        elif kind == "quote":
            q = Table([[Paragraph(inline(val), S["quote"])]], colWidths=[AVAIL])
            q.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), AMBER_SOFT), ("LINEBEFORE", (0, 0), (0, -1), 3, AMBER),
                                   ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
            out += [q, Spacer(1, 8)]
        elif kind == "list":
            for mark, text in val:
                b = "•" if mark in "-*" else mark
                out.append(Paragraph(inline(text), S["bullet"], bulletText=b))
            out.append(Spacer(1, 4))
        elif kind == "code": out.append(Preformatted(val, S["code"]))
        elif kind == "table": out += make_table(val)
    return out

# ── Document ─────────────────────────────────────────────────────────────────────
class Doc(BaseDocTemplate):
    def __init__(self, path, footer_left, **kw):
        super().__init__(path, pagesize=A4, leftMargin=2.2 * cm, rightMargin=2.2 * cm, topMargin=2.2 * cm, bottomMargin=2.2 * cm, **kw)
        self.footer_left = footer_left
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="f")
        self.addPageTemplates([PageTemplate("cover", [frame], onPage=self.cover_bg, autoNextPageTemplate="body"),
                               PageTemplate("body", [frame], onPage=self.footer)])
        self.n = 0

    def cover_bg(self, c, d):
        c.saveState()
        cx, cy = A4[0] / 2, A4[1] - 8.2 * cm
        for r, a in ((150, 0.10), (110, 0.18), (70, 0.35)):
            c.setFillColor(AMBER); c.setFillAlpha(a); c.circle(cx, cy, r, stroke=0, fill=1)
        c.setFillAlpha(1); c.setFillColor(AMBER); c.circle(cx, cy, 32, stroke=0, fill=1)
        c.restoreState()

    def footer(self, c, d):
        c.saveState(); c.setFont("Sans", 8); c.setFillColor(GREY)
        c.drawString(self.leftMargin, 1.3 * cm, self.footer_left)
        c.drawRightString(A4[0] - self.rightMargin, 1.3 * cm, str(d.page))
        c.setStrokeColor(LINE); c.line(self.leftMargin, 1.75 * cm, A4[0] - self.rightMargin, 1.75 * cm)
        c.restoreState()

    def handle_documentBegin(self):
        self.n = 0                      # keep bookmark keys identical across multiBuild passes
        super().handle_documentBegin()

    def afterFlowable(self, f):
        if isinstance(f, Heading):
            self.n += 1; key = f"h{self.n}"
            self.canv.bookmarkPage(key); self.canv.addOutlineEntry(f.raw, key, f.level, 0)
            self.notify("TOCEntry", (f.level, f.raw, self.page, key))

def build(lang):
    L = {
        "en": dict(files=["USER_GUIDE.md", "BUILD.md"], out="Halo_Documentation_EN.pdf", sub="Documentation",
                   tag="Open-source screen annotation for Windows", toc="Contents", ver="Version",
                   date="26 December 2026", by="Author", lic="MIT License", title="Halo - Documentation",
                   foot=f"Halo {VERSION} · Documentation · {AUTHOR}"),
        "fr": dict(files=["GUIDE_UTILISATEUR.md", "COMPILATION.md"], out="Halo_Documentation_FR.pdf", sub="Documentation",
                   tag="Annotation d'écran open source pour Windows", toc="Sommaire", ver="Version",
                   date="26 décembre 2026", by="Auteur", lic="Licence MIT", title="Halo - Documentation",
                   foot=f"Halo {VERSION} · Documentation · {AUTHOR}"),
    }[lang]
    doc = Doc(os.path.join(OUT, L["out"]), L["foot"], title=L["title"], author=AUTHOR, subject=L["tag"], creator="Halo docs")

    cover = [Spacer(1, 10.2 * cm),
             Paragraph("Halo", ParagraphStyle("t", fontName="Sans-Bold", fontSize=54, leading=60, alignment=1, textColor=INK)),
             Spacer(1, 4),
             Paragraph(L["sub"], ParagraphStyle("s", fontName="Sans", fontSize=20, leading=26, alignment=1, textColor=GREY)),
             Spacer(1, 16),
             Paragraph(L["tag"], ParagraphStyle("g", fontName="Sans", fontSize=12, leading=17, alignment=1, textColor=INK)),
             Spacer(1, 3.2 * cm),
             Paragraph(f'{L["ver"]} {VERSION} · {L["date"]}', ParagraphStyle("m", fontName="Sans", fontSize=10, leading=15, alignment=1, textColor=GREY)),
             Paragraph(f'{L["by"]} : {AUTHOR} · {L["lic"]}' if lang == "fr" else f'{L["by"]}: {AUTHOR} · {L["lic"]}',
                       ParagraphStyle("m2", fontName="Sans", fontSize=10, leading=15, alignment=1, textColor=GREY)),
             PageBreak()]

    toc = TableOfContents(); toc.levelStyles = [S["toc0"], S["toc1"]]
    story = cover + [Paragraph(L["toc"], S["h1"]), toc, PageBreak()]
    for idx, f in enumerate(L["files"]):
        with open(os.path.join(ROOT, "docs", f), encoding="utf-8") as fh:
            story += flowables(parse(fh.read()))
        if idx < len(L["files"]) - 1: story.append(PageBreak())
    doc.multiBuild(story)
    print("built", L["out"])

if __name__ == "__main__":
    for lang in ("en", "fr"): build(lang)
