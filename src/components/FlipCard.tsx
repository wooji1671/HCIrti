"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_SIZE, CREAM, Fit, INK, MyCard, stepped } from "@/components/MyCard";
import { hasBack, promptText, type PublicCard } from "@/content/card";
import { MYCARD } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { cardImage, stackImages } from "@/lib/share";
import { loadSubmissions, submissionLink } from "@/lib/submissions";

const HINT_GREY = "#8e8e8e";
/** The saved image of a card with a back: the front, this far under it the back (card px). */
const SAVED_GAP = 16;
/** The back's header band (one line), and the space around the text under it. */
const BAND = { h: 40, gap: 12 } as const;

/**
 * The card as an object with two sides: <MyCard> in front, and on its back
 * (<CardBack>) the questions its owner answered and the title of their submission. A card
 * with neither (one made before the questions) has no back and does not turn.
 *
 * Tapping the card (or the line under it) flips it. So that people know there
 * is a back before they try, the front "tries to turn" by itself a few times
 * after it appears (`flip-peek` in globals.css), until the first flip; the line
 * under the card says so too, which is all there is with reduced motion.
 *
 * The turn is one plane rotating edge-on, swapping faces, and rotating back
 * (no preserve-3d or backface-visibility, which phones' browsers disagree on).
 * Both faces stay laid out all the time: `savable` lays a real PNG over them,
 * so a long-press saves the card. That PNG holds both sides, the front above
 * the back (the owner asked for one save to keep both); each face shows its
 * own part of it. A card without a back saves its front.
 *
 * A submission that is in the conference programme is a link on the back: a
 * tap on the title opens it in the ACM Digital Library, in a new tab, and
 * does not turn the card (`useSubmissionLink`, <CardBack>).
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
  /** Says to a screen reader that the card turned. */
  const told = useRef<HTMLDivElement>(null);
  /** The saved images for the card as it is now: the front alone (ready first, and all a card without a back has) and both sides in one. */
  const [images, setImages] = useState<{ for: string; front: string | null; both: string | null }>({ for: "", front: null, both: null });
  /** Where the title on the back leads (it is drawn as a link then, so the saved image is of that). */
  const submission = useSubmissionLink(backed ? card.paper : "");
  const shown = savable ? JSON.stringify([card, link, qr, submission]) : "";
  const deep = (isTypeCode(card.type) ? TYPES[card.type] : TYPES.TSVX).accent.deep;

  // A hidden page keeps its state (Next 16 / React Activity): the next visit starts on the front again.
  useEffect(
    () => () => {
      setSide("front");
      setTurned(false);
    },
    [],
  );

  // The card as a real image on top of the live one, so a long-press saves it. The front first, by itself: it is the
  // one in view. Then both sides in one image, which replaces it.
  useEffect(() => {
    if (!shown) return;
    let alive = true;
    void (async () => {
      const f = front.current ? await cardImage(front.current) : null;
      if (!alive) return;
      setImages({ for: shown, front: f, both: null });
      const b = f && back.current ? await cardImage(back.current) : null;
      const both = f && b ? await stackImages(f, b, SAVED_GAP) : null;
      if (alive && both) setImages({ for: shown, front: f, both });
    })();
    return () => {
      alive = false;
    };
  }, [shown]);

  const flip = () => {
    setTurned(true);
    setSide((s) => (s === "front" ? "back" : "front"));
    // A screen reader is told that the card turned, and what its back says (the face it was reading is gone from under it).
    if (told.current) told.current.textContent = side === "front" ? backTold(card) : "Front of the card.";
  };
  /** The saved image over a face. The one with both sides is twice as tall as the face: `part` is the end of it this face shows. */
  const image = (src: string | null, alt: string, part: "top" | "bottom") =>
    src &&
    images.for === shown && (
      // eslint-disable-next-line @next/next/no-img-element -- a data-URL snapshot, so long-press offers "Save image"
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover select-auto" style={{ objectPosition: part, WebkitTouchCallout: "default" } as React.CSSProperties} draggable />
    );

  return (
    <div className="flip relative" style={{ width: CARD_SIZE.w, height: CARD_SIZE.h }} data-side={side} data-turned={turned ? "" : undefined} data-peek={backed && !turned ? "" : undefined}>
      <div className={`flip-card absolute inset-0 ${backed ? "cursor-pointer" : ""}`} onClick={backed ? flip : undefined}>
        <div className="flip-face flip-front" aria-hidden={side !== "front"} inert={side !== "front"}>
          <MyCard ref={front} card={card} link={link} qr={qr} />
          {image(images.both ?? images.front, `${card.name}'s HCIrti card`, "top")}
        </div>
        {backed && (
          <div className="flip-face flip-back" aria-hidden={side !== "back"} inert={side !== "back"}>
            <CardBack ref={back} card={card} submission={submission} covered={Boolean(images.both) && images.for === shown} />
            {image(images.both, `${card.name}'s HCIrti card, the back`, "bottom")}
          </div>
        )}
      </div>

      <div ref={told} aria-live="polite" data-card-told className="sr-only" />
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
 * Where the submission a card names is to be read: its page in the ACM Digital
 * Library, when the title is one of the conference programme's (the list the
 * card settings search, fetched once). Null until that is known, and for a
 * title that is not in the programme: the title is plain text then.
 */
function useSubmissionLink(title: string): string | null {
  const [found, setFound] = useState<{ for: string; href: string | null }>({ for: "", href: null });
  useEffect(() => {
    if (!title) return;
    let alive = true;
    void loadSubmissions().then((index) => {
      if (alive) setFound({ for: title, href: submissionLink(index, title) });
    });
    return () => {
      alive = false;
    };
  }, [title]);
  return found.for === title ? found.href : null;
}

/**
 * The back of the card, the same 369×431 pixel frame: a band in the type's
 * colour with what this side is ("get to know me"), then each answer under its
 * question (a research question, then a sentence of "beyond conference" to
 * finish; the order of the settings screen) and the title of the submission
 * (a paper, a poster, a workshop…; `card.paper`) as an invitation, under "come
 * to my session!" and nothing more (the owner took "my CHI’27 submission:" out
 * from before it, 2026-12-03). The rest of the card is theirs: no line under
 * the band's title and no footer with the name and the type (the owner asked
 * for the room, 2026-12-03). With only a title that is all the back shows, and
 * the invitation is the band. Like the front it is also exported as an image,
 * so plain CSS only.
 *
 * With `submission` (the title is in the conference programme) the title is a
 * link to it, underlined in the type's colour: it opens in a new tab, and the
 * tap does not reach the card, which would turn. `covered` says that the saved
 * image lies over this side (my own card): the link is lifted over the image
 * so that it can be tapped, and its text is see-through there, since the image
 * under it already shows the title.
 *
 * The text block is laid out in em and shrinks as a whole until it fits
 * (two three-line questions with 80-character answers and a 200-character
 * title still do).
 */
/** The back in a few sentences, for a screen reader: each question with its answer, then the submission. */
function backTold(card: PublicCard): string {
  const stop = (text: string) => (/[.!?…]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
  const parts = ["Back of the card."];
  for (const p of card.prompts) parts.push(stop(`${promptText(p.q) ?? ""} ${p.a}`));
  if (card.paper) parts.push(stop(`Come to my session: ${card.paper}`));
  return parts.join(" ").replace(/\s+/g, " ");
}

export function CardBack({ card, submission = null, covered = false, ref }: { card: PublicCard; submission?: string | null; covered?: boolean; ref?: React.Ref<HTMLDivElement> }) {
  const type = isTypeCode(card.type) ? TYPES[card.type] : TYPES.TSVX;
  const { soft, deep } = type.accent;
  const answers = card.prompts.length > 0;
  const band = BAND.h;
  const title = submission ? (
    <a
      href={submission}
      target="_blank"
      rel="noopener noreferrer"
      title="Open in ACM DL"
      data-submission-link
      onClick={(e) => e.stopPropagation()}
      className="relative z-[1] cursor-pointer underline"
      style={{ color: covered ? "transparent" : undefined, textDecorationColor: covered ? "transparent" : deep, textDecorationThickness: "0.09em", textUnderlineOffset: "0.14em", textDecorationSkipInk: "none" }}
    >
      {card.paper}
    </a>
  ) : (
    card.paper
  );

  return (
    <div ref={ref} className="relative" style={{ width: CARD_SIZE.w, height: CARD_SIZE.h }}>
      <div className="absolute inset-0" style={{ background: deep, clipPath: stepped(8, 4) }} />
      <div className="absolute inset-[4px]" style={{ background: CREAM, clipPath: stepped(6, 2) }} />

      {/* header band: joins the frame, so the top of this side is one block of the type's colour */}
      <div className="absolute flex flex-col items-center justify-center gap-[5px]" style={{ left: 4, right: 4, top: 4, height: band, background: deep, color: CREAM }}>
        <span className="font-press text-[14px] leading-none tracking-[-0.01em] uppercase">{answers ? "get to know me" : "come to my session!"}</span>
      </div>

      <Fit mode="height" center max={answers ? 20 : 26} min={8} className="absolute" style={{ left: 22, top: 4 + band + BAND.gap, width: 325, height: CARD_SIZE.h - 4 - band - BAND.gap - BAND.gap - 4, color: INK }}>
        {answers && (
          <div className="flex flex-col" style={{ gap: "0.75em" }}>
            {card.prompts.map((p) => (
              <div key={p.q}>
                <div className="font-silk text-bubble-text font-bold tracking-[-0.1px] uppercase" style={{ fontSize: "0.69em", lineHeight: 1.38 }}>
                  {/* Silkscreen draws "…" as a low dash: three full stops read as what they are. */}
                  {promptText(p.q)?.replace(/…/g, "...")}
                </div>
                <div className="font-jersey25 tracking-[-0.2px] break-words" style={{ marginTop: "0.3em", padding: "0.22em 0.6em 0.26em", fontSize: "1.15em", lineHeight: 1.18, background: soft, clipPath: stepped(4, 2) }}>
                  {p.a}
                </div>
              </div>
            ))}
          </div>
        )}
        {card.paper &&
          (answers ? (
            <div style={{ marginTop: "0.8em", paddingTop: "0.65em", borderTop: `2px solid ${soft}` }}>
              <div className="font-silk font-bold tracking-[-0.1px] uppercase" style={{ fontSize: "0.69em", lineHeight: 1.38, color: deep }}>
                come to my session!
              </div>
              <div className="font-jersey25 tracking-[-0.2px] break-words" style={{ marginTop: "0.2em", fontSize: "1.1em", lineHeight: 1.18 }}>
                {title}
              </div>
            </div>
          ) : (
            <div className="font-jersey25 text-center tracking-[-0.2px] break-words" style={{ lineHeight: 1.2 }}>
              {title}
            </div>
          ))}
      </Fit>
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
