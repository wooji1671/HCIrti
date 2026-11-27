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
  /** Page background: the hue at full saturation and 97.8 percent lightness (lavender's #fef4ff for purple). */
  pale: string;
}

export const ACCENTS: Record<TypeCode, Accent> = {
  TSVN: { soft: "#bed4f7", deep: "#5b8fe1", pale: "#f4f8ff" },
  TSVX: { soft: "#d2c7fb", deep: "#785be1", pale: "#f6f4ff" },
  TSIN: { soft: "#c2cbf5", deep: "#5b73e1", pale: "#f4f6ff" },
  TSIX: { soft: "#bddee1", deep: "#24b5c2", pale: "#f4feff" },
  TQVN: { soft: "#fadabf", deep: "#e1985b", pale: "#fff9f4" },
  TQVX: { soft: "#ddcff4", deep: "#8e5be1", pale: "#f8f4ff" },
  TQIN: { soft: "#e7d9c8", deep: "#e1a55b", pale: "#fffaf4" },
  TQIX: { soft: "#e1d0ef", deep: "#a55be1", pale: "#faf4ff" },
  PSVN: { soft: "#dcdeb7", deep: "#bac224", pale: "#fefff4" },
  PSVX: { soft: "#fddfae", deep: "#e1ae5b", pale: "#fffbf4" },
  PSIN: { soft: "#f1cacb", deep: "#e15b5f", pale: "#fff4f4" },
  PSIX: { soft: "#f9d0be", deep: "#e1845b", pale: "#fff7f4" },
  PQVN: { soft: "#c4d6f6", deep: "#5b8be1", pale: "#f4f8ff" },
  PQVX: { soft: "#ddd0f4", deep: "#8c5be1", pale: "#f8f4ff" },
  PQIN: { soft: "#e9c8eb", deep: "#d95be1", pale: "#fef4ff" },
  PQIX: { soft: "#fdcace", deep: "#e15b66", pale: "#fff4f5" },
};
