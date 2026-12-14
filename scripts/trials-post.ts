// Post texts of the trial reels (Karim 2026-11-02): per video the comment keyword, the caption
// ("comment KEYWORD 👇", dots, Arabic caption, English caption, hashtags), the comment replies and the DM.
// The same texts go in the 4 version folders (Trial Reels share one caption).
//   npx tsx scripts/trials-post.ts            rewrites title.txt, caption.txt and reply_dm.txt in the 16 folders
// Karim 2026-11-02: the comment reply is always "✅" and the DM is in English.
// DM rules: no WhatsApp / phone number, no deadline promise, no guaranteed results; Karim sends every DM by hand.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface Post { keyword: string; ar: string; en: string; hashtags: string; replies: string[]; dm: string }

export const POSTS: Record<string, Post> = {
  C0080: {
    keyword: "SITE",
    ar: `مليون، زوز ولا حتى 3 ملايين… تنجم تدخلهم كان تجيبلنا des clients 👀

1️⃣ تعرف café، resto، gym ولا أي business يستحق SITE؟
2️⃣ خليهم يكنتكتينا.
3️⃣ تاخو حتى 30% من سوم الخدمة على كل client تجيبو.

💰 الربح على حساب قداش من client تجيب.
نعملو des sites web professionnels بالـ AI.

👉 كان تحب تبدا من اليوم: اعمل FOLLOW واكتب SITE في commentaire`,
    en: `1,000, 2,000 or even 3,000 DT… you can earn it just by bringing us clients 👀

1️⃣ Know a café, restaurant, gym or any business that deserves a website?
2️⃣ Have them contact us.
3️⃣ Get up to 30% of the service price for every client you bring.

💰 What you earn depends on how many clients you bring.
We build professional websites with AI.

👉 Want to start today? FOLLOW and comment SITE`,
    hashtags: "#siteweb #sousse #tunisie #businesstunisie #newwebai",
    replies: ["✅"],
    dm: `Hey {name} 👋 thanks for your comment!

Here's how the program works:
1️⃣ You introduce us to a business (café, restaurant, gym…) that deserves a website.
2️⃣ They contact us and we build their website.
3️⃣ You get up to 30% of the service price for every client who signs with us.

See our work here: newwebai.app

Know a business that needs a website? Send me its name and Instagram here in DM and we'll go over the details 🤝`,
  },

  karimchy: {
    keyword: "GOOGLE",
    ar: `هاذم 3 حاجات علاش لازمك SITE للprojet متاعك 👀

1️⃣ في 2026 les clients يدخلو لـ Google قبل ما يمشيو لأي بلاصة… كان ما عندكش SITE، يمشيو لغيرك.
2️⃣ Instagram وحدو ما عادش يكفي: le menu، الوقت و l'adresse لازم يكونو فرد بلاصة.
3️⃣ الـ SITE يخلي الكليون يربح برشة وقت: يلقى فيه كل شي، خير ما يبقى يدور في Google Maps.

👉 كان تحب تدخل أكثر كليونات: اعمل FOLLOW واكتب GOOGLE في commentaire`,
    en: `Here are 3 reasons your business needs a WEBSITE 👀

1️⃣ In 2026, clients check Google before they go anywhere… no website, and they go to someone else.
2️⃣ Instagram alone isn't enough anymore: your menu, opening hours and address need to be in one place.
3️⃣ A website saves your clients time: they find everything there instead of searching Google Maps.

👉 Want more clients? FOLLOW and comment GOOGLE`,
    hashtags: "#siteweb #sousse #tunisie #businesstunisie #newwebai",
    replies: ["✅"],
    dm: `Hey {name} 👋 thanks for your comment!

Here's the checklist to make your business show up more on Google:
✅ Create a Google Business Profile (Google Maps) and fill it in completely: opening hours, address, photos.
✅ Get a website with your menu or services, your address and your opening hours.
✅ Add your website link to Google Maps and to your Instagram bio.
✅ Ask your happy clients to leave you a Google review.

The more complete your profile and the clearer your website, the better your chances of being found 🙌 (no one can guarantee you a ranking on Google.)

Want a free demo of your website? Send me your business name and its Instagram.
Our work: newwebai.app`,
  },

  min8ir: {
    keyword: "SITE",
    ar: `عندك resto، café ولا أي business وتحب تدخل أكثر argent و clients؟ 👀

نعملولك SITE فيه كل شي:
🍽️ le menu و les produits
📍 l'adresse
📸 les photos و les vidéos

تحط اللينك في Instagram، في Google Maps ولا في QR code… والـ clients يلقاوك بسهولة.

👉 كان تحب تتميز على les concurrents: اعمل FOLLOW واكتب SITE في commentaire ولا ابعثلي DM`,
    en: `Own a restaurant, café or any business and want more income and more clients? 👀

We build you a WEBSITE with everything:
🍽️ your menu and products
📍 your address
📸 your photos and videos

Put the link on Instagram, Google Maps or a QR code… and clients find you easily.

👉 Want to stand out from your competitors? FOLLOW and comment SITE, or send me a DM`,
    hashtags: "#siteweb #sousse #tunisie #businesstunisie #newwebai",
    replies: ["✅"],
    dm: `Hey {name} 👋 thanks for your comment!

We build professional websites with AI for restaurants, cafés and any business: your menu, products, address, photos and videos, with a QR code and a link you can add to Instagram and Google Maps.

See our work: newwebai.app

We'll make you a free demo before you decide 🎁 Just send me:
1️⃣ Your business name
2️⃣ Its Instagram
3️⃣ The most important thing you want on your website`,
  },

  story1: {
    keyword: "AGENCE",
    ar: `الفيديو هذا للي ما يعرفنيش 👋

أنا كريم، étudiant ومغروم بالـ AI.
في الفترة الأخيرة أسّست newwebai: agence تعمل des sites web بالـ AI 🌐

وكي نقول SITE، مش page Facebook ولا template ممل… نقصد SITE professionnel يبيع.

👉 كان تحب تعرف كيفاش بنيت الـ agence وكيفاش لانسيتها: اعمل FOLLOW، اكتب AGENCE في commentaire، واستنى الفيديو الجاي`,
    en: `This video is for those who don't know me 👋

I'm Karim, a student who loves AI.
I recently founded newwebai: an agency that builds websites with AI 🌐

And when I say WEBSITE, I don't mean a Facebook page or a boring template… I mean a professional website that sells.

👉 Want to know how I built the agency and how I launched it? FOLLOW, comment AGENCE and wait for the next video`,
    hashtags: "#siteweb #ia #tunisie #étudiant #newwebai",
    replies: ["✅"],
    dm: `Hey {name} 👋 thanks for your comment!

In my next video I'll show how I built newwebai and how I launched it, step by step. I'll send it to you here as soon as it's out 🙌

And you, are you a student or do you have a business? Tell me so I know what interests you most 👀`,
  },
};

export const titleOf = (p: Post) => `comment ${p.keyword} 👇`;
export const captionOf = (p: Post) => `${titleOf(p)}\n.\n.\n.\n${p.ar}\n\n${p.en}\n\n${p.hashtags}\n`;
export const replyDmOf = (p: Post) => `COMMENT REPLY (to everyone who comments ${p.keyword}): ${p.replies.join(" ")}
Then send the DM by hand.

DM (replace {name} with their name)
${p.dm}
`;

/** title.txt, caption.txt and reply_dm.txt of one version folder. */
export function writePost(dir: string, key: string) {
  const p = POSTS[key];
  fs.writeFileSync(path.join(dir, "title.txt"), titleOf(p) + "\n", "utf8");
  fs.writeFileSync(path.join(dir, "caption.txt"), captionOf(p), "utf8");
  fs.writeFileSync(path.join(dir, "reply_dm.txt"), replyDmOf(p), "utf8");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const STYLES = "D:\\KarimStudio\\styles";
  for (const key of Object.keys(POSTS)) for (const [s, v] of [[1, "S1A"], [1, "S1B"], [2, "S2"], [3, "S3"]] as const) {
    const dir = path.join(STYLES, `style-${s}`, "Exports", key, v);
    if (fs.existsSync(dir)) { writePost(dir, key); console.log(dir); }
  }
}
