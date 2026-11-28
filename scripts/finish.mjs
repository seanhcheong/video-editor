#!/usr/bin/env node
// npm run finish -- <slug> [composition id] [--props '<json>']
// Render -> master (-14 LUFS, -1 dBTP) -> videos/<slug>/drafts/final.mp4, the file to upload.
import { spawnSync } from "node:child_process";
import { existsSync, renameSync, rmSync, statSync } from "node:fs";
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
const final = path.resolve(drafts, "final.mp4");
const tmp = path.resolve(drafts, "_final.mp4");
const run = (cmd, a) => {
  const r = spawnSync(cmd, a, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

console.log("— render");
run("npx", ["remotion", "render", "src/index.ts", id, render, "--log=error", ...(props ? ["--props", props] : [])]);

console.log("— master");
run("node", ["scripts/master.mjs", slug, render]);
run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", final, "-c:v", "libx264", "-crf", "20", "-preset", "slow",
  "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart", tmp]);
renameSync(tmp, final);
rmSync(render);
console.log(`\ndone: ${final} (${(statSync(final).size / 1e6).toFixed(1)} MB) ← upload this one`);
