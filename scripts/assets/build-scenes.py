"""Build the play-screen art (public/scenes, public/sprites) from the Figma originals.

Inputs (not in the repo; download them again from Figma when the art changes):
  RAW/<imageHash>.<ext>      raw images of the image fills (download_assets → rawImages)
  NODE/<node id>.png         1x exports of the five 배경 image nodes (download_assets → export)
  ADJ/<hash>__*.png          Figma's renditions of colour-adjusted images (get_design_context assets)
See docs/FIGMA_MAP.md → "Gameplay art". Nothing is redrawn: images are cropped as
their Figma nodes crop them, composited at the node's opacity, and re-encoded.

Usage: python3 -I scripts/assets/build-scenes.py <scratch dir with raw/, node_export/, figma_adjusted/>
"""
import glob, os, sys
from PIL import Image

SRC = sys.argv[1]
RAW, NODE, ADJ = f"{SRC}/raw", f"{SRC}/node_export", f"{SRC}/figma_adjusted"
OUT_BG, OUT_SP = "public/scenes", "public/sprites"
os.makedirs(OUT_BG, exist_ok=True); os.makedirs(OUT_SP, exist_ok=True)

def raw(h):
    return Image.open(glob.glob(f"{RAW}/{h}*")[0])

def over(img, fill, alpha):
    """img at `alpha` over a flat `fill` (the gameplay frame's fill)."""
    base = Image.new("RGB", img.size, fill)
    return Image.blend(base, img.convert("RGB"), alpha)

def crop_exact(img, box, size):
    """Sub-pixel crop `box` (in source px) resampled to `size`."""
    return img.transform(size, Image.EXTENT, box, Image.BICUBIC)

# --- Backgrounds: opaque, exactly what the frames show (image at its opacity over the frame fill).
WHITE, CH8 = (255, 255, 255), (254, 244, 255)     # frame fills: #ffffff; chapter 8 is #fef4ff
SECTION = (255, 250, 240)                          # 배경 exports are composited on the section colour #fffaf0

# bg1 / bg2: not colour-adjusted → cropped from the raw at its own resolution.
#   node 1240×874, image 100% × 106.41%, top −6.41%  → raw rows 65.4 … 1086
r = raw("f789ab27"); crop_exact(r, (0, 1086 * 56 / 930, 1448, 1086), (1448, round(1448 * 874 / 1240))).save("/tmp/_bg1.png")
#   node 1376×875, image 100% × 117.94%, top −17.94% → raw rows 165.2 … 1086
r = raw("ec843d11"); h = 875 * 1.1794; crop_exact(r, (0, 1086 * (h - 875) / h, 1448, 1086), (1448, round(1448 * 875 / 1376))).save("/tmp/_bg2.png")
for name in ("bg1", "bg2"):
    over(Image.open(f"/tmp/_{name}.png"), WHITE, 0.6).save(f"{OUT_BG}/{name}.webp", "WEBP", quality=95, method=6)

# bg3 / bg4 / bg5: colour-adjusted in Figma → the node exports (crop, adjustment and opacity applied,
# over the section colour); moved onto the gameplay fill: out = export + (fill − section) · (1 − α).
def refill(path, fill, alpha):
    im = Image.open(path).convert("RGB")
    lut = []
    for c in range(3):
        d = (fill[c] - SECTION[c]) * (1 - alpha)
        lut += [max(0, min(255, round(v + d))) for v in range(256)]
    return im.point(lut)
refill(f"{NODE}/147-69615.png", CH8, 0.7).save(f"{OUT_BG}/bg3.webp", "WEBP", quality=95, method=6)
refill(f"{NODE}/147-69619.png", WHITE, 0.6).save(f"{OUT_BG}/bg4.webp", "WEBP", quality=95, method=6)
refill(f"{NODE}/147-69622.png", WHITE, 0.6).save(f"{OUT_BG}/bg5.webp", "WEBP", quality=95, method=6)

# --- Sprites: transparent, lossless. (name, source, crop box in source px or None, max width)
def sprite(name, img, box=None, flip=False, max_w=None):
    img = img.convert("RGBA")
    if box:
        w, h = box[2] - box[0], box[3] - box[1]
        img = crop_exact(img, box, (round(w), round(h)))
    if flip:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    if max_w and img.width > max_w:
        img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
    img.save(f"{OUT_SP}/{name}.webp", "WEBP", lossless=True, method=6)
    print(name, img.size, os.path.getsize(f"{OUT_SP}/{name}.webp") // 1024, "KB")

def adj(h, n=""):
    return Image.open(glob.glob(f"{ADJ}/{h}*stretched{n}__*")[0])

# image 53 (1-x): 3-pose sheet, node shows 291.54% × 122.86% from the top-left
sprite("pair", raw("e8dcfef2"), (0, 0, 2172 / 2.9154, 724 / 1.2286))
# image 54 (2-x)
sprite("juniors", raw("5ee94158"))
# image 110 (3,4,5,7): one pose of a 5-pose sheet per node. Figma gives no crop numbers for these,
# only its own cropped renditions (stretched to the sheet's aspect) → resized to the node box at 3×.
def pose(name, n, w, h):
    sprite(name, adj("64855262", n).resize((w * 3, h * 3), Image.LANCZOS))
pose("desk_happy", "", 285, 304)
pose("desk_thinking", "-2", 285, 304)
pose("desk_frustrated", "-3", 310, 304)
# image 146 (6-1), image 110 (6-2/6-3: 140.31% wide, left −17.85%), image 90 (caller portrait)
sprite("desk_phone", raw("071aeb0f"), max_w=924)
k = 1536 / (306 * 1.4031)
sprite("desk_call", raw("e1aaa3e1"), (0.1785 * 306 * k, 0, (0.1785 * 306 + 306) * k, 1024), max_w=918)
sprite("caller", raw("774338f1"), max_w=306)
# Colour-adjusted in Figma: Figma's own renditions (stretched to the raw aspect; drawn at the node box)
sprite("plane", adj("b2d9a0df"))
sprite("posters", adj("77a9b1e2"))
sprite("posters2", adj("6dfd9d66"), flip=True)     # the node is mirrored
sprite("reception_me", adj("5aef6e1c"))
sprite("dinner", adj("1e90d3d9"))
# image 142 (11-x): 212.8% wide, left −0.07%
k = 1670 / (221 * 2.128)
sprite("reception_group", raw("80160493"), (0.0007 * 221 * k, 0, (0.0007 * 221 + 221) * k, 941), max_w=663)
# Walk cycle (0, 2-1): the GIF as it is
import shutil; shutil.copy(glob.glob(f"{RAW}/b4447b11*")[0], f"{OUT_SP}/walk.gif")
for f in sorted(glob.glob(f"{OUT_BG}/bg*.webp")):
    print(os.path.basename(f), Image.open(f).size, os.path.getsize(f) // 1024, "KB")
