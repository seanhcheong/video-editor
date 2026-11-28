#!/usr/bin/env node
// npm run master -- <slug> <render.mp4>
// -> videos/<slug>/drafts/final.mp4: picture copied untouched, mix at -14 LUFS
// and -1 dBTP, ending with the picture. Two passes of loudnorm: measure, then
// one linear gain, so the mix keeps its balance.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const I = -14;
const TP = -1;

const [slug, input] = process.argv.slice(2);
if (!slug || !input) {
  console.error("usage: npm run master -- <slug> <render.mp4>");
  process.exit(1);
}
if (!existsSync(input)) {
  console.error(`no such file: ${input}`);
  process.exit(1);
}
const outDir = path.join("videos", slug, "drafts");
if (!existsSync(path.join("videos", slug))) {
  console.error(`no such video: videos/${slug}`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, "final.mp4");

const lastJson = (text) => {
  const end = text.lastIndexOf("}");
  const start = text.lastIndexOf("{", end);
  if (start < 0 || end < 0) throw new Error("no loudnorm JSON in ffmpeg output");
  return JSON.parse(text.slice(start, end + 1));
};

// Pass 1: measure.
const p1 = spawnSync(
  "ffmpeg",
  ["-hide_banner", "-nostdin", "-i", input, "-map", "0:a:0", "-af", `loudnorm=I=${I}:TP=${TP}:LRA=11:print_format=json`, "-f", "null", "-"],
  { encoding: "utf8" },
);
if (p1.status !== 0) {
  console.error(p1.stderr);
  process.exit(1);
}
const m = lastJson(p1.stderr);
const lra = Math.min(50, Math.max(11, Math.ceil(Number(m.input_lra))));
console.log(
  `measured: ${m.input_i} LUFS, ${m.input_tp} dBTP, LRA ${m.input_lra} -> target ${I} LUFS, ${TP} dBTP, LRA ${lra}`,
);

// Pass 2: one gain, linear.
const af = [
  `loudnorm=I=${I}:TP=${TP}:LRA=${lra}`,
  `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}`,
  `measured_thresh=${m.input_thresh}:offset=${m.target_offset}`,
  "linear=true:print_format=json",
].join(":");
const p2 = spawnSync(
  "ffmpeg",
  [
    "-hide_banner", "-nostdin", "-y",
    "-i", input,
    "-map", "0:v:0", "-map", "0:a:0",
    "-c:v", "copy",
    "-af", af,
    "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
    "-shortest",
    "-movflags", "+faststart",
    out,
  ],
  { encoding: "utf8" },
);
if (p2.status !== 0) {
  console.error(p2.stderr);
  process.exit(1);
}
const r = lastJson(p2.stderr);
console.log(`output: ${r.output_i} LUFS, ${r.output_tp} dBTP, LRA ${r.output_lra} (${r.normalization_type})`);
if (r.normalization_type !== "linear") {
  console.warn(
    "WARNING: loudnorm went dynamic: one gain would have pushed the true peak past -1 dBTP, " +
      "so it compressed the mix instead. Tell the user; lowering the loudest effects usually fixes it.",
  );
}
console.log(`wrote ${out}`);
