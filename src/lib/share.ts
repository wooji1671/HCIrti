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

/**
 * Render a DOM node (the card) to a 3× PNG data URL. The my-card page shows
 * this image over the live card, so a long-press offers the phone's own
 * "Save image" / "Add to Photos".
 */
export async function cardImage(node: HTMLElement): Promise<string | null> {
  try {
    const { toPng } = await import("html-to-image");
    await document.fonts?.ready;
    return await toPng(node, { pixelRatio: 3, cacheBust: true });
  } catch (e) {
    console.warn("[card] image render failed", e);
    return null;
  }
}
