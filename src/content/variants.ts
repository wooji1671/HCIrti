import type { Screen } from "./story";

/**
 * Scene-art variants for the play screens (frames 1 … 13-2), for testing
 * which background style reads better. Everything else — copy, bubbles,
 * pills, timings, transitions — is shared; only the scene image changes.
 *
 *   - "original": Figma Flow → section "시나리오" (public/scenes/*.png)
 *   - "simple":   Figma Flow → section "시나리오_시안2", the same frames with
 *                 simplified backgrounds (public/scenes/simple/*.png)
 *
 * The result screens (15 onwards) are the same in both.
 */
export const SCENE_VARIANTS = ["original", "simple"] as const;
export type SceneVariant = (typeof SCENE_VARIANTS)[number];
export const DEFAULT_SCENE_VARIANT: SceneVariant = "original";

/** Short labels for the switch on the start screen and the `?bg=` URL parameter. */
export const VARIANT_LABEL: Readonly<Record<SceneVariant, string>> = { original: "1", simple: "2" };

/** `?bg=1` / `?bg=2` (also `original` / `simple`) → variant; anything else → null. */
export function parseVariant(value: string | null | undefined): SceneVariant | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  for (const variant of SCENE_VARIANTS) if (v === variant || v === VARIANT_LABEL[variant]) return variant;
  return null;
}

/**
 * 시안2 scene per screen id (file under public/scenes/simple, without .png).
 * Several frames share one simplified background.
 */
export const SIMPLE_SCENES: Readonly<Record<string, string>> = {};

type SceneScreen = Exclude<Screen, { advance: "loading" }>;

/** URL of the scene image a screen shows in the given variant. */
export function sceneUrl(screen: SceneScreen, variant: SceneVariant): string {
  if (variant === "simple") {
    const simple = SIMPLE_SCENES[screen.id];
    if (simple) return `/scenes/simple/${simple}.png`;
  }
  return `/scenes/${screen.background}.png`;
}
