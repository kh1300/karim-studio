// Fonts load from Google Fonts in both the live preview and the export render, so they always match.
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadTajawal } from "@remotion/google-fonts/Tajawal";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic", "latin"] });
const tajawal = loadTajawal("normal", { weights: ["800"], subsets: ["arabic"] });
const montserrat = loadMontserrat("normal", { weights: ["800", "900"], subsets: ["latin"] });

// style 3 (voice layout): clean sans text + an italic serif for the boxed keywords
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadInstrument } from "@remotion/google-fonts/InstrumentSerif";
const inter = loadInter("normal", { weights: ["500", "700", "800"], subsets: ["latin"] });
const instrument = loadInstrument("italic", { weights: ["400"], subsets: ["latin"] });
export const FONT_SANS = `${inter.fontFamily}, ${cairo.fontFamily}, sans-serif`;
export const FONT_SERIF = `${instrument.fontFamily}, Georgia, serif`;

export const FONT_AR = `${cairo.fontFamily}, ${tajawal.fontFamily}, sans-serif`;
export const FONT_LAT = `${montserrat.fontFamily}, ${cairo.fontFamily}, sans-serif`;
