// Caption templates (like CapCut / Submagic presets). One per project (project.captionTemplate), applied live.
// Sizes are px at 1080 wide; y is the share of the height (keep it above Instagram's bottom 18 %).

export interface CaptionTemplate {
  label: string;
  hint: string;
  size: number;
  y: number;
  weight: number;
  color: string;
  active: "color" | "box" | "none";     // how the word being said is shown
  activeColor: string;                   // text colour (color) or box colour (box)
  activeText?: string;                   // text colour inside the box
  stroke: number;                        // px outline
  shadow: string;
  box?: string;                          // background pill behind the whole caption
  upper?: boolean;
  oneWord?: boolean;                     // show only the word being said (POV style)
  highlightKey?: string;                 // static box on the most important word of each caption (v3 style)
  emoji?: boolean;                       // emoji above the caption when a known word is said
  pop: number;                           // start scale of the pop-in (1 = none)
  latinFont?: string;
}

export const TEMPLATES: Record<string, CaptionTemplate> = {
  latin: {
    label: "Bold yellow", hint: "Bold white, yellow word, big Latin keywords (default)",
    size: 90, y: 0.62, weight: 900, color: "#FFFFFF", active: "color", activeColor: "#FFD600", stroke: 6,
    shadow: "0 6px 18px rgba(0,0,0,0.65)", pop: 0.8,
  },
  v3: {
    label: "v3 Clean", hint: "Your v3 edit: clean white, blue box on the key word",
    size: 72, y: 0.62, weight: 800, color: "#FFFFFF", active: "none", activeColor: "#FFFFFF", stroke: 0,
    shadow: "0 3px 14px rgba(0,0,0,0.55)", highlightKey: "#2F6BFF", pop: 0.92,
  },
  hormozi: {
    label: "Hormozi", hint: "Huge uppercase, yellow/green word, thick outline",
    size: 112, y: 0.6, weight: 900, color: "#FFFFFF", active: "color", activeColor: "#39FF6A", stroke: 10,
    shadow: "0 8px 0 rgba(0,0,0,0.9)", upper: true, pop: 0.7, latinFont: "Montserrat",
  },
  karaoke: {
    label: "Karaoke box", hint: "The word being said gets a yellow box",
    size: 86, y: 0.62, weight: 900, color: "#FFFFFF", active: "box", activeColor: "#FFD600", activeText: "#111111", stroke: 5,
    shadow: "0 6px 18px rgba(0,0,0,0.6)", pop: 0.85,
  },
  emoji: {
    label: "Emoji pop", hint: "Bold captions + a big emoji on the key words",
    size: 90, y: 0.62, weight: 900, color: "#FFFFFF", active: "color", activeColor: "#FFD600", stroke: 6,
    shadow: "0 6px 18px rgba(0,0,0,0.65)", emoji: true, pop: 0.75,
  },
  pov: {
    label: "POV one word", hint: "One word at a time in the centre (screen-demo reels)",
    size: 76, y: 0.5, weight: 800, color: "#FFFFFF", active: "none", activeColor: "#FFFFFF", stroke: 0,
    shadow: "0 2px 10px rgba(0,0,0,0.8)", oneWord: true, pop: 1,
  },
  subtitle: {
    label: "Subtitle", hint: "Small, calm, on a dark band (long explanations)",
    size: 60, y: 0.63, weight: 700, color: "#FFFFFF", active: "color", activeColor: "#FFD600", stroke: 0,
    shadow: "none", box: "rgba(0,0,0,0.62)", pop: 1,
  },
};

export const DEFAULT_TEMPLATE = "latin";

// Emoji for the "Emoji pop" template: darija / French / English stems -> emoji
const EMOJI: [RegExp, string][] = [
  [/فلوس|دراهم|argent|money|prix|سوم/i, "💰"], [/كليون|حرفاء|client/i, "👥"], [/سيت|سايت|موقع|site|web/i, "🌐"],
  [/انستا|إنستا|instagram|insta/i, "📸"], [/قوقل|غوغل|google/i, "🔍"], [/ماب|maps?|خريطة|ادراس|أدراس|adresse/i, "📍"],
  [/qr|كود/i, "🔳"], [/منيو|menu/i, "🍽️"], [/ريستو|resto|مطعم/i, "🍝"], [/كافي|قهوة|caf[eé]/i, "☕"],
  [/48|ساعة|ساعات|سريع|vite/i, "⚡"], [/ai|ذكاء/i, "🤖"], [/تونس|tunisie/i, "🇹🇳"], [/مشروع|بيزنس|business|projet/i, "🚀"],
  [/فوتو|صور|photo/i, "📷"], [/فيديو|vid[eé]o/i, "🎬"], [/تليفون|phone|هاتف/i, "📱"], [/فولو|follow/i, "➕"],
  [/كومنت|comment/i, "💬"], [/مجاني|بلاش|gratuit|free/i, "🎁"], [/مشكل|problème|problem/i, "⚠️"], [/étudiant|طالب|etudiant/i, "🎓"],
];
export const emojiFor = (word: string) => EMOJI.find(([re]) => re.test(word))?.[1] ?? null;

/** The word to box in the v3 template: an explicit index, else the longest word (usually the noun that matters). */
export function keyWordIndex(words: { text: string }[], explicit?: number): number {
  if (explicit !== undefined && explicit >= 0 && explicit < words.length) return explicit;
  let best = 0;
  words.forEach((w, i) => { if (w.text.replace(/[^\p{L}\d]/gu, "").length > words[best].text.replace(/[^\p{L}\d]/gu, "").length) best = i; });
  return best;
}
