/**
 * Trait words the player picks on the card screen.
 * Source: Figma text nodes 24:224 (self) and 24:225 (collaboration).
 */
export interface TraitWord {
  id: string;
  label: string;
}

const w = (label: string): TraitWord => ({
  id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  label,
});

/** "What kind of HCI researcher am I?" */
export const SELF_TRAITS: readonly TraitWord[] = [
  w("Dreamy"), w("Curious"), w("Playful"),
  w("Quirky"), w("Gentle"), w("Warm"),
  w("Thoughtful"), w("Romantic"), w("Free-spirited"),
  w("Adventurous"), w("Easygoing"), w("Calm"),
  w("Quiet"), w("Lively"), w("Cheerful"),
  w("Shy"), w("Bold"), w("Cautious"),
  w("Spontaneous"), w("Persistent"), w("Steady"),
  w("Sensitive"), w("Unassuming"), w("Understated"),
  w("Candid"), w("Open-minded"), w("Hopeful"),
  w("Idealistic"), w("Grounded"), w("Contemplative"),
  w("Companionable"), w("Distinctive"),
  w("Good-humoured"), w("Witty"), w("Colourful"),
  w("Eccentric"),
];

/** "What am I like when collaborating with others?" */
export const COLLAB_TRAITS: readonly TraitWord[] = [
  w("Quietly attentive"),
  w("Quick to notice the little things"),
  w("Good at making room for others"),
  w("First to cheer others on"),
  w("Always curious to hear more"),
  w("Delighted by wild ideas"),
  w("Quick to riff on an idea"),
  w("Good at connecting unlikely dots"),
  w("Warm but frank"),
  w("Quick to question assumptions"),
  w("Good at finding common ground"),
  w("Slow to settle on an answer"),
  w("Ready to roll up my sleeves"),
  w("Big-picture minded"),
  w("Happily lost in the details"),
  w("Unflappable when plans go sideways"),
];

export const MAX_TRAITS_PER_GROUP = 3;
