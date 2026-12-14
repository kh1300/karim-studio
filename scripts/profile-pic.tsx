// Profile picture for the Style 3 account (Karim, 27 Nov 2026): his line-art avatar on white, a blue ring (Style 3
// palette: #2F6BFF / #0E1116 / #FAFAFB), sized so Instagram's round crop keeps the ring. Pure vector, no image generator.
//   npx tsx scripts/profile-pic.tsx <out.png> [ringHex]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KarimAvatar } from "../src/remotion/KarimAvatar";
import { ROOT } from "../server/paths";

const out = path.resolve(process.argv[2] ?? "profile.png");
const ring = process.argv[3] ?? "#2F6BFF";
const W = 1080, D = 1000, A = 880;   // canvas, ring circle, avatar size

const svg = renderToStaticMarkup(
  <div style={{ width: W, height: W, background: "#FAFAFB", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ width: D, height: D, borderRadius: "50%", boxSizing: "border-box", border: `24px solid ${ring}`, background: "#FFFFFF",
      overflow: "hidden", position: "relative" }}>
      <div style={{ position: "absolute", left: (D - 48 - A) / 2, bottom: -96 }}><KarimAvatar size={A} /></div>
    </div>
  </div>,
);
const html = path.join(os.tmpdir(), `profile_${Date.now()}.html`);
fs.writeFileSync(html, `<!doctype html><html><body style="margin:0">${svg}</body></html>`);
const chrome = path.join(ROOT, "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe");
execFileSync(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", `--window-size=${W},${W}`, `--screenshot=${out}`, `file:///${html.replace(/\\/g, "/")}`], { stdio: "ignore" });
fs.unlinkSync(html);
console.log(out);
