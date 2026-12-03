"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackArrow, PixelButton } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { cardRefFromLink, cardRefPath, type CardRef } from "@/content/card";
import { BUTTON_H, MYCARD, PAGE_END, SCAN } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { collect, isOwnCard } from "@/lib/collect";
import { useGame, useHydrated } from "@/store/game";

const CREAM = "#fffdfa";

type Decoder = (source: HTMLVideoElement | HTMLImageElement, w: number, h: number) => Promise<string | null>;

/** BarcodeDetector where the browser has it (Android Chrome), jsQR on a canvas everywhere else (iPhone). */
async function makeDecoder(): Promise<Decoder> {
  const jsQR = (await import("jsqr")).default;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const viaJsQR: Decoder = async (source, w, h) => {
    if (!ctx || !w || !h) return null;
    const k = Math.min(1, 640 / Math.max(w, h));
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
  };
  const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
  if (!BD) return viaJsQR;
  let det: { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> } | null = null;
  try {
    det = new BD({ formats: ["qr_code"] });
  } catch {
    return viaJsQR;
  }
  // The built-in detector where it works; jsQR for good once it errors (some desktops ship the API without a backend).
  return async (source, w, h) => {
    if (det) {
      try {
        return (await det.detect(source))[0]?.rawValue ?? null;
      } catch {
        det = null;
      }
    }
    return viaJsQR(source, w, h);
  };
}

/** Scan another player's card QR with the camera (or from a photo) and collect their card. */
export default function ScanPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const deep = type?.accent.deep ?? "#785ce2";
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  const lastBad = useRef("");
  const [status, setStatus] = useState("Starting the camera...");

  useEffect(() => {
    if (hydrated && !g.name) router.replace("/");
  }, [hydrated, g.name, router]);

  /** A decoded QR: open and collect the card if it is an HCIrti card, else say what it is. */
  const handle = useCallback(
    async (text: string) => {
      if (done.current) return;
      const ref: CardRef | null = cardRefFromLink(text);
      if (!ref) {
        if (lastBad.current !== text) setStatus("That QR isn't an HCIrti card. Try another one!");
        lastBad.current = text;
        return;
      }
      if (isOwnCard(ref)) {
        if (lastBad.current !== text) setStatus("That's your own card! Scan a friend's.");
        lastBad.current = text;
        return;
      }
      done.current = true;
      setStatus("Found a card!");
      const card = await collect(ref);
      if (!card) {
        done.current = false;
        setStatus("That card doesn't exist anymore.");
        return;
      }
      // The scanner is my card's: from the scanned card the collection's "<<" goes back to my card.
      useGame.getState().setCollectionFrom("card");
      const path = cardRefPath(ref);
      router.push(path.includes("#") ? path.replace("/c#", "/c?from=scan#") : `${path}&from=scan`);
    },
    [router],
  );

  // Camera: rear camera, decoded a few times a second until a card is found.
  useEffect(() => {
    if (!hydrated) return;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let alive = true;
    // This page's state survives being hidden (Next 16 / React Activity): start each visit fresh.
    done.current = false;
    lastBad.current = "";
    void (async () => {
      const decode = await makeDecoder();
      if (!alive) return;
      setStatus("Starting the camera...");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
      } catch {
        if (alive) setStatus("No camera access. Allow the camera, or choose a photo of the QR.");
        return;
      }
      if (!alive || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      setStatus("Point the camera at a friend's card QR");
      const tick = async () => {
        if (!alive || done.current) return;
        const v = video.current;
        if (v && v.readyState >= 2) {
          const text = await decode(v, v.videoWidth, v.videoHeight).catch(() => null);
          if (text) await handle(text);
        }
        timer = window.setTimeout(tick, 200);
      };
      void tick();
    })();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [hydrated, handle]);

  async function fromPhoto(f: File) {
    setStatus("Reading the photo...");
    const img = new Image();
    img.src = URL.createObjectURL(f);
    try {
      await img.decode();
      const decode = await makeDecoder();
      const text = await decode(img, img.naturalWidth, img.naturalHeight);
      if (text) await handle(text);
      else setStatus("No QR found in that photo. Try a closer one.");
    } catch {
      setStatus("Couldn't read that photo.");
    } finally {
      URL.revokeObjectURL(img.src);
    }
  }

  if (!hydrated) return null;
  const V = SCAN.view;
  /** The collection's "<<" goes back to my card, like the scanner's own. */
  const openCollection = () => {
    g.setCollectionFrom("card");
    router.push("/cards");
  };
  return (
    <Stage fit="page" height={SCAN.buttons.ys[1] + BUTTON_H + PAGE_END} background={type?.accent.pale ?? CREAM}>
      <BackArrow label="Back to my card" onClick={() => router.push(g.cardLink ? "/card/mine" : "/card")} />
      <At {...MYCARD.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        scan a friend&apos;s qr
      </At>
      <At {...MYCARD.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        Their card goes into your collection
      </At>
      {/* How to scan without seeing the camera picture. What the camera finds is said by the status line below (aria-live). */}
      <p className="sr-only" data-exchange-how>
        Ask your friend to open “my card” in their game. Hold this phone about 15 centimetres, 6 inches, above their screen and move it slowly: you hear “Found a card!” when the QR code is read, and their
        card opens. If that is hard, ask them for a picture of their card and use “choose a photo”.
      </p>

      {/* viewfinder: pixel frame in my colour, with corner marks */}
      <At x={V.x} y={V.y} w={V.size} h={V.size} style={{ background: deep, clipPath: "polygon(8px 0, calc(100% - 8px) 0, calc(100% - 8px) 4px, calc(100% - 4px) 4px, calc(100% - 4px) 8px, 100% 8px, 100% calc(100% - 8px), calc(100% - 4px) calc(100% - 8px), calc(100% - 4px) calc(100% - 4px), calc(100% - 8px) calc(100% - 4px), calc(100% - 8px) 100%, 8px 100%, 8px calc(100% - 4px), 4px calc(100% - 4px), 4px calc(100% - 8px), 0 calc(100% - 8px), 0 8px, 4px 8px, 4px 4px, 8px 4px)" }} />
      <At x={V.x + 6} y={V.y + 6} w={V.size - 12} h={V.size - 12} className="overflow-hidden bg-[#2a2238]">
        <video ref={video} playsInline muted className="h-full w-full object-cover" />
        {[
          "left-[24px] top-[24px] border-l-[6px] border-t-[6px]",
          "right-[24px] top-[24px] border-r-[6px] border-t-[6px]",
          "left-[24px] bottom-[24px] border-l-[6px] border-b-[6px]",
          "right-[24px] bottom-[24px] border-r-[6px] border-b-[6px]",
        ].map((c) => (
          <div key={c} className={`absolute h-[40px] w-[40px] border-white/90 ${c}`} />
        ))}
      </At>
      <At {...SCAN.status} className="font-jersey25 text-ink-soft px-[24px] text-center text-[18px] leading-[1.4] tracking-[-0.2px]" aria-live="polite">
        {status}
      </At>

      <input
        ref={file}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="QR photo"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void fromPhoto(f);
        }}
      />
      <PixelButton x={SCAN.buttons.x} y={SCAN.buttons.ys[0]} color={deep} label="choose a photo" onClick={() => file.current?.click()} />
      <PixelButton x={SCAN.buttons.x} y={SCAN.buttons.ys[1]} color={deep} label="my card collection" onClick={() => openCollection()} />
    </Stage>
  );
}
