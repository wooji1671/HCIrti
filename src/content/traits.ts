/**
 * Trait words the player picks on the card screen.
 * Source: Figma text nodes 24:224 (self) and 24:225 (collaboration).
 */
export interface TraitWord {
  id: string;
  en: string;
  ko: string;
}

const w = (en: string, ko: string): TraitWord => ({
  id: en.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  en,
  ko,
});

/** "나는 어떤 HCI 연구자인가?" — What kind of HCI researcher am I? */
export const SELF_TRAITS: readonly TraitWord[] = [
  w("Dreamy", "꿈꾸는"), w("Curious", "호기심 가득한"), w("Playful", "장난기 있는"),
  w("Quirky", "엉뚱한"), w("Gentle", "다정한"), w("Warm", "따뜻한"),
  w("Thoughtful", "사려 깊은"), w("Romantic", "낭만적인"), w("Free-spirited", "자유로운"),
  w("Adventurous", "모험을 즐기는"), w("Easygoing", "느긋한"), w("Calm", "차분한"),
  w("Quiet", "조용한"), w("Lively", "활기찬"), w("Cheerful", "명랑한"),
  w("Shy", "수줍은"), w("Bold", "대담한"), w("Cautious", "신중한"),
  w("Spontaneous", "즉흥적인"), w("Persistent", "끈기 있는"), w("Steady", "묵묵한"),
  w("Sensitive", "섬세한"), w("Unassuming", "소박한"), w("Understated", "담백한"),
  w("Candid", "솔직한"), w("Open-minded", "마음이 열린"), w("Hopeful", "희망을 품은"),
  w("Idealistic", "이상을 좇는"), w("Grounded", "땅에 발을 붙인"), w("Contemplative", "깊이 생각하는"),
  w("Companionable", "함께하기 좋아하는"), w("Distinctive", "자기 색이 뚜렷한"),
  w("Good-humoured", "유쾌한"), w("Witty", "재치 있는"), w("Colourful", "다채로운"),
  w("Eccentric", "조금 별난"),
];

/** "다른 사람들과 협업할 때 나는 어떤 연구자인가?" — What am I like when collaborating? */
export const COLLAB_TRAITS: readonly TraitWord[] = [
  w("Quietly attentive", "조용히 귀 기울이는"),
  w("Quick to notice the little things", "작은 변화도 잘 알아채는"),
  w("Good at making room for others", "다른 목소리에 자리를 내어주는"),
  w("First to cheer others on", "동료의 시도를 가장 먼저 응원하는"),
  w("Always curious to hear more", "늘 하나 더 묻고 싶은"),
  w("Delighted by wild ideas", "엉뚱한 가능성에 눈이 반짝이는"),
  w("Quick to riff on an idea", "남의 아이디어에 한 수 보태는"),
  w("Good at connecting unlikely dots", "뜻밖의 연결을 잘 찾아내는"),
  w("Warm but frank", "다정하면서도 할 말은 하는"),
  w("Quick to question assumptions", "쉽게 지나친 전제를 콕 짚는"),
  w("Good at finding common ground", "생각이 달라도 접점을 찾는"),
  w("Slow to settle on an answer", "결론을 내리기 전에 한 번 더 곱씹는"),
  w("Ready to roll up my sleeves", "일단 소매부터 걷어붙이는"),
  w("Big-picture minded", "큰 그림부터 보는"),
  w("Happily lost in the details", "디테일에 푹 빠지는"),
  w("Unflappable when plans go sideways", "일이 꼬여도 느긋한"),
];

export const MAX_TRAITS_PER_GROUP = 3;
