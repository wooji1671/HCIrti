/**
 * Per-type accent colours for the result and card screens.
 * `soft` is the label pill colour of each character on the Figma character
 * sheet (Flow → 캐릭터, image 88:18101). `deep` is the same hue, saturated
 * (69 percent) at 62 percent lightness, or 45 percent for yellow/green/cyan
 * hues so they still read on the lavender page; TSVX's deep lands on the
 * brand purple #785ce2.
 */
import type { TypeCode } from "./types";

export interface Accent {
  /** Pastel: chips, stat cards, pill inputs. */
  soft: string;
  /** Saturated: type code, buttons, highlighted words, selected chips. */
  deep: string;
}

export const ACCENTS: Record<TypeCode, Accent> = {
  TSVN: { soft: "#bed4f7", deep: "#5b8fe1" },
  TSVX: { soft: "#d2c7fb", deep: "#785be1" },
  TSIN: { soft: "#c2cbf5", deep: "#5b73e1" },
  TSIX: { soft: "#bddee1", deep: "#24b5c2" },
  TQVN: { soft: "#fadabf", deep: "#e1985b" },
  TQVX: { soft: "#ddcff4", deep: "#8e5be1" },
  TQIN: { soft: "#e7d9c8", deep: "#e1a55b" },
  TQIX: { soft: "#e1d0ef", deep: "#a55be1" },
  PSVN: { soft: "#dcdeb7", deep: "#bac224" },
  PSVX: { soft: "#fddfae", deep: "#e1ae5b" },
  PSIN: { soft: "#f1cacb", deep: "#e15b5f" },
  PSIX: { soft: "#f9d0be", deep: "#e1845b" },
  PQVN: { soft: "#c4d6f6", deep: "#5b8be1" },
  PQVX: { soft: "#ddd0f4", deep: "#8c5be1" },
  PQIN: { soft: "#e9c8eb", deep: "#d95be1" },
  PQIX: { soft: "#fdcace", deep: "#e15b66" },
};
