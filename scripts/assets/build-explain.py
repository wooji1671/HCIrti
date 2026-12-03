"""Build the four pictures of the result explanation (public/explain) from the Figma original.

Input (not in the repo; download it again from Figma when the art changes): the sheet that the
four pictures of the Flow page's section "결과 설명" (226:185) are crops of, image fill
a6c8d390… (2172×724; download_assets on one of the pictures → rawImages).

Nothing is redrawn. Each picture is the part of the sheet its Figma node shows (the nodes'
crops, below), cut down to what is drawn in it, so that the four share one scale and stand on
one ground line (the sheet's: every picture ends on row 626). They are saved at three times the
size the card draws them at (`EXPLAINERS` in src/content/explain.ts: a sixth of the sheet).

Usage: python3 -I scripts/assets/build-explain.py <the sheet.png>
"""
import os, sys
from PIL import Image

SHEET = Image.open(sys.argv[1]).convert("RGBA")
OUT = "public/explain"
os.makedirs(OUT, exist_ok=True)
W, H = SHEET.size

# Per picture: the node, and its crop of the sheet as Figma has it (imageTransform: width, left, height, top; fractions of the sheet).
NODES = {
    "start": ("226:187", 0.2541966438293457, 0.0011990407947450876, 0.7194244861602783, 0.28057554364204407),
    "aim":   ("226:189", 0.256594717502594, 0.23860910534858704, 0.8776978254318237, 0.12230215966701508),
    "argue": ("226:190", 0.26378896832466125, 0.48800960183143616, 0.8633093237876892, 0.1366906464099884),
    "goal":  ("226:191", 0.2517985701560974, 0.7350119948387146, 0.8129496574401855, 0.18705035746097565),
}
# Sheet pixels per pixel of the saved file (the card draws the file at a third).
DOWN = 2

# The sheet has a faint haze around the drawings (alpha under 16): not part of them.
r, g, b, a = SHEET.split()
SHEET = Image.merge("RGBA", (r, g, b, a.point(lambda v: 0 if v < 16 else v)))

grounds = set()
for name, (node, sx, tx, sy, ty) in NODES.items():
    box = (round(tx * W), round(ty * H), round((tx + sx) * W), round((ty + sy) * H))
    part = SHEET.crop(box)
    # What is drawn: clearly visible pixels (the soft edge around them comes along, the haze does not decide).
    l, t, rr, bb = part.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    grounds.add(box[1] + bb)
    drawn = part.crop((l, t, rr, bb))
    size = (round(drawn.width / DOWN), round(drawn.height / DOWN))
    # Transparent and lossless, like the sprites of the play screens.
    drawn.resize(size, Image.LANCZOS).save(f"{OUT}/{name}.webp", "WEBP", lossless=True, method=6)
    print(f"{OUT}/{name}.webp  {size[0]}×{size[1]}  {os.path.getsize(f'{OUT}/{name}.webp') // 1024} KB  (node {node}, sheet {box[0] + l},{box[1] + t} … {box[0] + rr},{box[1] + bb}; drawn at {round(size[0] / 3)}×{round(size[1] / 3)})")

if len(grounds) != 1:
    sys.exit(f"The pictures no longer end on one ground line ({sorted(grounds)}): check the crops.")
