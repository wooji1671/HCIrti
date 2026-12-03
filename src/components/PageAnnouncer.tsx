"use client";

import { useEffect, useRef } from "react";

/**
 * Says the title of the page that opened to a screen reader. Every page has
 * its own title (the `layout.tsx` beside it), but going from one to another
 * is not a page load, so nothing is said by itself; Next's own announcer
 * reads the title before it has changed and stays silent here.
 *
 * Whenever the title changes it is put in a live region. Not on /play: that
 * page moves the focus to its story, which is then read (<Told>), and the two
 * would talk over each other.
 */
export function PageAnnouncer() {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last = document.title;
    const observer = new MutationObserver(() => {
      if (document.title === last) return;
      last = document.title;
      if (node.current) node.current.textContent = window.location.pathname === "/play" ? "" : last;
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return <div ref={node} aria-live="polite" data-page-told className="sr-only" />;
}
