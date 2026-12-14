// Record a real website scroll (and a sharp first-screen still) with Remotion's bundled Chrome, driven over the
// Chrome DevTools Protocol. No iframe: the site runs at its real viewport, so full-screen heroes are not stretched,
// and the scroll is sent as mouse-wheel events (works with smooth-scroll libraries).
//   npx tsx scripts/siterec.ts <url> <name> [--phone] [--secs 8] [--to 2600] [--wait 8000] [--fps 30] [--click [--after 5000]] [--out <dir>]
// Output: ~/.claude/instagram/images/sites/<name>_<desktop|phone>_0.jpg + <name>_<desktop|phone>_scroll.mp4 (silent)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FFMPEG, ROOT } from "../server/paths";
import { run } from "../server/run";

const [url, name] = process.argv.slice(2);
if (!url || !name) { console.error("usage: npx tsx scripts/siterec.ts <url> <name> [--phone] [--secs 8] [--to 2600] [--wait 8000]"); process.exit(1); }
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const phone = process.argv.includes("--phone");
const dev = phone ? { w: 390, h: 844, dpr: 2, tag: "phone" } : { w: 1440, h: 900, dpr: 1.5, tag: "desktop" };
const secs = Number(arg("secs", "8")), fps = Number(arg("fps", "30")), waitMs = Number(arg("wait", "8000"));
const outDir = arg("out", "") || path.join(os.homedir(), ".claude", "instagram", "images", "sites");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "siterec-"));
fs.mkdirSync(outDir, { recursive: true });

const exe = path.join(ROOT, "node_modules", ".remotion", "chrome-headless-shell", "win64", "chrome-headless-shell-win64", "chrome-headless-shell.exe");
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(exe, [`--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, "profile")}`, "--hide-scrollbars", "--mute-audio",
  "--no-first-run", "--disable-notifications", `--window-size=${dev.w},${dev.h}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let wsUrl = "";
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json() as { type: string; webSocketDebuggerUrl: string }[];
    wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl ?? ""; } catch { /* not up yet */ }
  if (!wsUrl) await sleep(200);
}
if (!wsUrl) { chrome.kill(); throw new Error("Chrome did not start"); }

const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0;
const pending = new Map<number, (v: { result?: Record<string, unknown>; error?: unknown }) => void>();
ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); if (m.id && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); } };
const send = (method: string, params: Record<string, unknown> = {}) => new Promise<Record<string, unknown>>((res, rej) => {
  const n = ++id;
  // a heavy page (WebGL) on a PC with no free RAM can stop answering: fail after 60 s instead of hanging forever
  const timer = setTimeout(() => { pending.delete(n); rej(new Error(`${method}: no answer from Chrome in 60 s (low memory?)`)); }, 60000);
  pending.set(n, (m) => { clearTimeout(timer); (m.error ? rej(new Error(`${method}: ${JSON.stringify(m.error)}`)) : res(m.result ?? {})); });
  ws.send(JSON.stringify({ id: n, method, params }));
});

try {
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: dev.w, height: dev.h, deviceScaleFactor: dev.dpr, mobile: phone });
  if (phone) {
    await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  }
  await send("Page.navigate", { url });
  await sleep(waitMs);
  // hide the usual cookie / chat / "made with" overlays (cosmetic only, nothing is accepted)
  await send("Runtime.evaluate", { expression: `(() => { const s = document.createElement('style'); s.textContent = '[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="made-with" i],[id*="intercom" i],[class*="crisp" i],[id*="lovable" i],[class*="lovable" i],a[href*="lovable.dev"],a[href*="lovable.app/?"]{display:none!important}'; document.head.appendChild(s); })()` });
  await sleep(500);
  // --click: sites with a "click to start" intro (one click in the middle of the screen, then let the intro play)
  if (process.argv.includes("--click")) {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: dev.w / 2, y: dev.h / 2, button: "left", clickCount: 1 });
    }
    await sleep(Number(arg("after", "5000")));
  }

  const shot = async (file: string, quality = 88) => {
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality });
    fs.writeFileSync(file, Buffer.from(String(r.data), "base64"));
  };
  const still = path.join(outDir, `${name}_${dev.tag}_0.jpg`);
  await shot(still, 92);
  console.log(still);

  if (secs > 0) {
    const pageH = Number(((await send("Runtime.evaluate", { expression: "document.documentElement.scrollHeight - innerHeight", returnByValue: true })).result as { value: number }).value) || 3000;
    const to = Math.min(Number(arg("to", "0")) || pageH, pageH > 200 ? pageH : 3000);
    const n = Math.round(secs * fps);
    const ease = (t: number) => t * t * (3 - 2 * t);
    let done = 0;
    for (let i = 0; i < n; i++) {
      // hold the first 0.6 s on the hero, then scroll with an ease-in-out curve
      const t = Math.max(0, (i / (n - 1) - 0.08) / 0.92);
      const target = to * ease(t), delta = target - done;
      if (delta > 0.5) {
        await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: dev.w / 2, y: dev.h / 2, deltaX: 0, deltaY: delta });
        done = target;
      }
      await sleep(40);
      await shot(path.join(tmp, `f_${String(i).padStart(4, "0")}.jpg`), 85);
    }
    const mp4 = path.join(outDir, `${name}_${dev.tag}_scroll.mp4`);
    const W = Math.round(dev.w * dev.dpr / 2) * 2, H = Math.round(dev.h * dev.dpr / 2) * 2;
    await run(FFMPEG, ["-y", "-v", "error", "-framerate", String(fps), "-i", path.join(tmp, "f_%04d.jpg"), "-vf", `scale=${W}:${H}`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-an", mp4]);
    console.log(mp4);
  }
} finally {
  ws.close(); chrome.kill();
  await sleep(500);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Chrome still closing: temp folder is cleaned by Windows later */ }
}
