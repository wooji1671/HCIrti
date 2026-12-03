"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_SIZE, CREAM, Fit, INK, MyCard, stepped } from "@/components/MyCard";
import { hasBack, promptText, type PublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { cardImage } from "@/lib/share";

const HINT_GREY = "#8e8e8e";
/** The back's header band, and the space between a band and the text. */
const BAND = { h: 56, gap: 9 } as const;
/** The footer band, as tall as the front's. */
const FOOT = { h: 38 } as const;

/**
 * The card as an object with two sides: <MyCard> in front, and on its back
 * (<CardBack>) the owner's "2 truths and a lie" and paper title. A card with
 * neither has no back and does not turn.
 *
 * Tapping the card (or the line under it) flips it. So that people know there
 * is a back before they try, the front "tries to turn" by itself a few times
 * after it appears (`flip-peek` in globals.css), until the first flip; the line
 * under the card says so too, which is all there is with reduced motion.
 *
 * The turn is one plane rotating edge-on, swapping faces, and rotating back
 * (no preserve-3d or backface-visibility, which phones' browsers disagree on).
 * Both faces stay laid out all the time: `savable` shows each as a real PNG
 * over the live one, so a long-press saves the side being looked at.
 *
 * The line under the card sits where `MYCARD.hint` is for a card at `MYCARD.card`.
 */
export function FlipCard({
  card,
  link,
  qr = true,
  savable = false,
}: {
  card: PublicCard;
  link: string | null;
  /** false: a friend's card kept in the collection needs no QR. */
  qr?: boolean;
  /** My own card: long-press saves it as an image. */
  savable?: boolean;
}) {
  const backed = hasBack(card);
  const [facing, setSide] = useState<"front" | "back">("front");
  /** A card that lost its back (edited while it was showing) is on its front. */
  const side = backed ? facing : "front";
  /** Whether it has been flipped on this visit: the peek stops, and the turn animations may run. */
  const [turned, setTurned] = useState(false);
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<{ for: string; front: string | null; back: string | null }>({ for: "", front: null, back: null });
  const shown = savable ? JSON.stringify([card, link, qr]) : "";
  const deep = (isTypeCode(card.type) ? TYPES[card.type] : TYPES.TSVX).accent.deep;

  // A hidden page keeps its state (Next 16 / React Activity): the next visit starts on the front again.
  useEffect(
    () => () => {
      setSide("front");
      setTurned(false);
    },
    [],
  );

  // Each face as a real image on top of the live one, so a long-press saves it. The front first: it is the one in view.
  useEffect(() => {
    if (!shown) return;
    let alive = true;
    void (async () => {
      const f = front.current ? await cardImage(front.current) : null;
      if (!alive) return;
      setImages({ for: shown, front: f, back: null });
      const b = back.current ? await cardImage(back.current) : null;
      if (alive && b) setImages({ for: shown, front: f, back: b });
    })();
    return () => {
      alive = false;
    };
  }, [shown]);

  const flip = () => {
    setTurned(true);
    setSide((s) => (s === "front" ? "back" : "front"));
  };
  const image = (src: string | null, alt: string) =>
    src &&
    images.for === shown && (
      // eslint-disable-next-line @next/next/no-img-element -- a data-URL snapshot, so long-press offers "Save image"
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full select-auto" style={{ WebkitTouchCallout: "default" } as React.CSSProperties} draggable />
    );

  return (
    <div className="flip relative" style={{ width: CARD_SIZE.w, height: CARD_SIZE.h }} data-side={side} data-turned={turned ? "" : undefined} data-peek={backed && !turned ? "" : undefined}>
      <div className={`flip-card absolute inset-0 ${backed ? "cursor-pointer" : ""}`} onClick={backed ? flip : undefined}>
        <div className="flip-face flip-front" aria-hidden={side !== "front"} inert={side !== "front"}>
          <MyCard ref={front} card={card} link={link} qr={qr} />
          {image(images.front, `${card.name}'s HCIrti card`)}
        </div>
        {backed && (
          <div className="flip-face flip-back" aria-hidden={side !== "back"} inert={side !== "back"}>
            <CardBack ref={back} card={card} />
            {image(images.back, `${card.name}'s HCIrti card, the back`)}
          </div>
        )}
      </div>

      {(backed || savable) && (
        <div
          data-card-hint
          className="font-vt323 absolute flex items-center justify-center text-[20px] leading-[1.5] tracking-[-0.2px] whitespace-nowrap"
          style={{ left: MYCARD.hint.x - MYCARD.card.x, top: MYCARD.hint.y - MYCARD.card.y, width: MYCARD.hint.w, height: MYCARD.hint.h, color: HINT_GREY }}
        >
          {backed && (
            <button
              type="button"
              onClick={flip}
              // The words on the button, then what pressing it shows.
              aria-label={`${savable ? "Tap to flip" : "Tap the card to flip it"} (shows the ${side === "front" ? "back" : "front"})`}
              className="flex h-full cursor-pointer items-center gap-[7px] active:translate-y-[1px]"
              style={{ color: deep }}
            >
              <FlipIcon />
              {savable ? "Tap to flip" : "Tap the card to flip it"}
            </button>
          )}
          {savable && <span className="whitespace-pre">{backed ? "  ·  Long-press to save" : "Long-press your card to save it"}</span>}
        </div>
      )}
    </div>
  );
}

/**
 * The back of the card, the same 369×431 pixel frame: a band in the type's
 * colour with what this side is, the three answers under their questions
 * (numbered, in the question list's order: nothing says which one is the lie),
 * the paper title as an invitation, and whose card it is in the footer band.
 * With only a paper title that is all the back shows. Like the front it is
 * also exported as an image, so plain CSS only.
 *
 * The text block is laid out in em and shrinks as a whole until it fits
 * (three two-line answers and a 200-character title still do).
 */
export function CardBack({ card, ref }: { card: PublicCard; ref?: React.Ref<HTMLDivElement> }) {
  const type = isTypeCode(card.type) ? TYPES[card.type] : TYPES.TSVX;
  const { soft, deep } = type.accent;
  const game = card.prompts.length > 0;

  return (
    <div ref={ref} className="relative" style={{ width: CARD_SIZE.w, height: CARD_SIZE.h }}>
      <div className="absolute inset-0" style={{ background: deep, clipPath: stepped(8, 4) }} />
      <div className="absolute inset-[4px]" style={{ background: CREAM, clipPath: stepped(6, 2) }} />

      {/* header band: joins the frame, so the top of this side is one block of the type's colour */}
      <div className="absolute flex flex-col items-center justify-center gap-[5px]" style={{ left: 4, right: 4, top: 4, height: BAND.h, background: deep, color: CREAM }}>
        <span className="font-press text-[14px] leading-none tracking-[-0.01em] uppercase">{game ? "2 truths and a lie" : "my CHI’27 paper"}</span>
        <span className="font-silk text-[12px] leading-none tracking-[-0.1px] uppercase">{game ? "Can you spot the lie?" : "Come to my session!"}</span>
      </div>

      <Fit mode="height" center max={game ? 20 : 26} min={8} className="absolute" style={{ left: 22, top: 4 + BAND.h + BAND.gap, width: 325, height: CARD_SIZE.h - 4 - BAND.h - BAND.gap - FOOT.h - 4 - BAND.gap, color: INK }}>
        {game && (
          <div className="flex flex-col" style={{ gap: "0.7em" }}>
            {card.prompts.map((p, i) => (
              <div key={p.q}>
                <div className="flex items-start" style={{ gap: "0.45em" }}>
                  <span className="font-press flex shrink-0 items-center justify-center" style={{ width: "1.9em", height: "1.9em", fontSize: "0.5em", lineHeight: 1, background: deep, color: CREAM }}>
                    {i + 1}
                  </span>
                  <span className="font-silk text-bubble-text min-w-0 flex-1 font-bold tracking-[-0.1px] uppercase" style={{ fontSize: "0.69em", lineHeight: 1.38 }}>
                    {promptText(p.q)}
                  </span>
                </div>
                <div className="font-jersey25 tracking-[-0.2px] break-words" style={{ marginTop: "0.3em", padding: "0.22em 0.6em 0.26em", fontSize: "1.15em", lineHeight: 1.18, background: soft, clipPath: stepped(4, 2) }}>
                  {p.a}
                </div>
              </div>
            ))}
          </div>
        )}
        {card.paper &&
          (game ? (
            <div style={{ marginTop: "0.8em", paddingTop: "0.65em", borderTop: `2px solid ${soft}` }}>
              <div className="font-silk font-bold tracking-[-0.1px] uppercase" style={{ fontSize: "0.69em", lineHeight: 1.38, color: deep }}>
                my CHI’27 paper: come to my session!
              </div>
              <div className="font-jersey25 tracking-[-0.2px] break-words" style={{ marginTop: "0.2em", fontSize: "1.1em", lineHeight: 1.18 }}>
                {card.paper}
              </div>
            </div>
          ) : (
            <div className="font-jersey25 text-center tracking-[-0.2px] break-words" style={{ lineHeight: 1.2 }}>
              {card.paper}
            </div>
          ))}
      </Fit>

      {/* footer band: whose card this is, as a saved image of this side has no front to say so */}
      <div className="absolute flex items-center justify-center gap-[8px] px-[16px]" style={{ left: 4, right: 4, bottom: 4, height: FOOT.h, background: soft, clipPath: stepped(6, 2, "bottom") }}>
        <Fit mode="width" max={14} min={9} className="font-silk min-w-0 leading-none font-bold tracking-[-0.1px] whitespace-nowrap uppercase" style={{ color: INK, maxWidth: 250 }}>
          {card.name}
        </Fit>
        <span className="shrink-0" style={{ width: 4, height: 4, background: deep }} />
        <span className="font-press shrink-0 text-[12px] leading-none tracking-[-0.01em]" style={{ color: deep }}>
          {type.code}
        </span>
      </div>
    </div>
  );
}

/** A pixel "turn over" sign (9×9 pixels drawn 2:1): an arrow each way. */
function FlipIcon() {
  return (
    <svg aria-hidden width={18} height={18} viewBox="0 0 9 9" shapeRendering="crispEdges" className="shrink-0" fill="currentColor">
      <path d="M0 2h9v1H0zM6 0h1v5H6zM7 1h1v3H7zM0 6h9v1H0zM2 4h1v5H2zM1 5h1v3H1z" />
    </svg>
  );
}
