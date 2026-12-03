"use client";

/** Phone: the system share sheet. Elsewhere: copy the link. Never prints anything on the page. */
export async function shareOrCopy({ title, url }: { title: string; url: string }): Promise<"shared" | "copied" | "failed"> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch {
      return "shared"; // dismissed by the user: nothing to report
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}

/** Clipboard API, with the old textarea + execCommand path for browsers that block it. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    el.remove();
    return ok;
  }
}

/** Saved images are drawn at three times the card's size. */
const SAVE_SCALE = 3;

/**
 * Render a DOM node (the card) to a 3× PNG data URL. The my-card page shows
 * this image over the live card, so a long-press offers the phone's own
 * "Save image" / "Add to Photos".
 */
export async function cardImage(node: HTMLElement): Promise<string | null> {
  try {
    const { toPng } = await import("html-to-image");
    await document.fonts?.ready;
    return await toPng(node, { pixelRatio: SAVE_SCALE, cacheBust: true });
  } catch (e) {
    console.warn("[card] image render failed", e);
    return null;
  }
}

/**
 * Two card images (the front and the back, from cardImage) as one PNG: the
 * first above the second, `gap` card px apart, nothing behind them. One
 * long-press on my card saves this, so both sides are kept together.
 */
export async function stackImages(top: string, bottom: string, gap: number): Promise<string | null> {
  try {
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("image did not load"));
        img.src = src;
      });
    const [a, b] = await Promise.all([load(top), load(bottom)]);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(a.naturalWidth, b.naturalWidth);
    canvas.height = a.naturalHeight + gap * SAVE_SCALE + b.naturalHeight;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.drawImage(a, 0, 0);
    g.drawImage(b, 0, a.naturalHeight + gap * SAVE_SCALE);
    return canvas.toDataURL("image/png");
  } catch (e) {
    console.warn("[card] image stack failed", e);
    return null;
  }
}
