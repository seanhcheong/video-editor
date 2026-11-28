#!/usr/bin/env node
// npm run finish -- <slug> [composition id] [--props '<json>']
// Render -> master -> drafts/final.mp4, the file to upload.
// Mastering uses lemo-opuscar's core/render/mux.sh (two-pass loudnorm to -14 LUFS plus a true-peak limiter,
// BT.709, no grain): it keeps a phone voice clean where plain loudnorm has to compress the mix.
// Falls back to scripts/master.mjs + a CRF 20 re-encode if tools/lemo-opuscar isn't installed.
import { spawnSync } from "node:child_process";
import { existsSync, rmSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const pi = args.indexOf("--props");
const props = pi >= 0 ? args.splice(pi, 2)[1] : null;
const [slug, id = slug] = args;
if (!slug || !existsSync(path.join("videos", slug))) {
  console.error("usage: npm run finish -- <slug> [composition id] [--props '<json>']");
  process.exit(1);
}
const drafts = path.join("videos", slug, "drafts");
const render = path.resolve(drafts, "_render.mp4");
const mix = path.resolve(drafts, "_mix.wav");
const final = path.resolve(drafts, "final.mp4");
const run = (cmd, a, opts = {}) => {
  const r = spawnSync(cmd, a, { stdio: "inherit", ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const mb = (f) => `${(statSync(f).size / 1e6).toFixed(1)} MB`;

console.log("— render");
run("npx", ["remotion", "render", "src/index.ts", id, render, "--log=error", ...(props ? ["--props", props] : [])]);

const LIB = path.resolve("tools/lemo-opuscar");
if (existsSync(path.join(LIB, "core/render/mux.sh"))) {
  console.log("— master (opuscar mux.sh)");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", render, "-vn", "-c:a", "pcm_s24le", "-ar", "48000", mix]);
  run("sh", ["core/render/mux.sh", render, mix, final, "30", "0"], { cwd: LIB, env: { ...process.env, LIB, LEMO_COLOR: "bt709" } });
  rmSync(mix);
} else {
  console.log("— master (fallback: scripts/master.mjs)");
  run("node", ["scripts/master.mjs", slug, render]);
  const tmp = path.resolve(drafts, "_final.mp4");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", final, "-c:v", "libx264", "-crf", "20", "-preset", "slow",
    "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart", tmp]);
  rmSync(final);
  spawnSync("mv", [tmp, final]);
}
rmSync(render);
console.log(`\ndone: ${final} (${mb(final)}) ← upload this one`);
