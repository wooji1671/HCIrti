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
 * Render a DOM node (the card) to a 3× PNG and hand it to the phone's share
 * sheet (so it can go to Photos / messages), or download it elsewhere.
 */
export async function saveCardImage(node: HTMLElement, filename: string): Promise<"shared" | "downloaded" | "failed"> {
  try {
    const { toBlob } = await import("html-to-image");
    await document.fonts?.ready;
    const blob = await toBlob(node, { pixelRatio: 3, cacheBust: true });
    if (!blob) return "failed";
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My HCIrti card" });
        return "shared";
      } catch {
        // dismissed or not allowed: fall back to a download
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return "downloaded";
  } catch (e) {
    console.warn("[card] image export failed", e);
    return "failed";
  }
}
