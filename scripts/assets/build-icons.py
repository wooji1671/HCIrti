"""Build the app's icons (browser tab, home screen, web manifest) from the logo.

Input: public/icons/app-logo.png, the square logo the owner made (684×684, four shapes on black).
It is in the repo as it was handed over; when the logo changes, replace that file and run this.

Nothing is redrawn: every icon is the logo scaled down. The one exception is the "maskable" icon,
which Android cuts to a circle or a rounded square of its own: there the logo is made smaller on
its own background colour until everything drawn is inside the circle that is always shown
(radius 40 % of the icon, https://www.w3.org/TR/appmanifest/#icon-masks).

  src/app/favicon.ico           16, 32, 48    browser tab (Next file convention)
  src/app/icon.png              96            browser tab on dense screens
  src/app/apple-icon.png        180           iOS home screen (iOS rounds the corners)
  public/icons/icon-192.png     192           web manifest (src/app/manifest.ts)
  public/icons/icon-512.png     512           web manifest
  public/icons/icon-maskable-512.png  512     web manifest, purpose "maskable"

Usage: python3 -I scripts/assets/build-icons.py
"""
import math, os
from PIL import Image

SOURCE = "public/icons/app-logo.png"
LOGO = Image.open(SOURCE).convert("RGB")
W, H = LOGO.size
assert W == H, f"{SOURCE} must be square, it is {W}×{H}"

# The colour around the shapes (the corner pixel): what the maskable icon is filled with.
BACKGROUND = LOGO.getpixel((0, 0))
# Of the maskable icon, the circle no mask cuts into, and a little air inside it.
SAFE_RADIUS = 0.40
AIR = 0.98


def scaled(size):
    return LOGO.resize((size, size), Image.LANCZOS)


def reach():
    """How far from the centre something is drawn, as a fraction of the logo's width."""
    centre = (W - 1) / 2
    far = 0.0
    px = LOGO.load()
    for y in range(H):
        for x in range(W):
            if max(abs(c - k) for c, k in zip(px[x, y], BACKGROUND)) > 24:
                far = max(far, math.hypot(x - centre, y - centre))
    return far / W


def maskable(size):
    inner = round(size * min(1.0, SAFE_RADIUS * AIR / reach()))
    icon = Image.new("RGB", (size, size), BACKGROUND)
    icon.paste(scaled(inner), ((size - inner) // 2, (size - inner) // 2))
    return icon


os.makedirs("public/icons", exist_ok=True)
# Each size of the .ico comes from the logo itself, not from the 48px one. RGBA: Next's build does not read an .ico without alpha.
ico = [scaled(size).convert("RGBA") for size in (48, 32, 16)]
ico[0].save("src/app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[1:])
scaled(96).save("src/app/icon.png", optimize=True)
scaled(180).save("src/app/apple-icon.png", optimize=True)
scaled(192).save("public/icons/icon-192.png", optimize=True)
scaled(512).save("public/icons/icon-512.png", optimize=True)
maskable(512).save("public/icons/icon-maskable-512.png", optimize=True)
print(f"icons built from {SOURCE} ({W}×{H}); drawn up to {reach():.3f} of the width from the centre")
