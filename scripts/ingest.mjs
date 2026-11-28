#!/usr/bin/env node
// npm run ingest -- <file> <slug> [<name>]
// Phone file -> videos/<slug>/footage/<name>.mp4: H.264 CRF 16, 1 s GOP,
// constant 30 fps, SDR BT.709, AAC 48 kHz, +faststart, full resolution.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const [file, slug, name = "source"] = process.argv.slice(2);
if (!file || !slug) {
  console.error("usage: npm run ingest -- <file> <slug> [<name>]");
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error(`slug must be lowercase letters, digits and hyphens: ${slug}`);
  process.exit(1);
}
if (!existsSync(file)) {
  console.error(`no such file: ${file}`);
  process.exit(1);
}

// Always read ffprobe's JSON: its CSV leaves a trailing comma on phone files.
const probe = JSON.parse(
  execFileSync("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=color_transfer,color_primaries,color_space,width,height,codec_name,pix_fmt",
    "-of", "json",
    file,
  ]).toString(),
);
const v = probe.streams?.[0];
if (!v) {
  console.error("no video stream found");
  process.exit(1);
}
const transfer = (v.color_transfer || "").trim();

const filters = ["fps=30"];
let kind = "SDR";
if (transfer === "arib-std-b67") {
  // HLG: move colours only. Never tone-map HLG (turns skin orange).
  kind = "HLG";
  filters.push("zscale=tin=bt709:pin=bt2020:min=bt2020nc:t=bt709:p=bt709:m=bt709:r=tv");
} else if (transfer === "smpte2084") {
  kind = "PQ";
  filters.push(
    "zscale=tin=smpte2084:pin=bt2020:min=bt2020nc:t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv",
  );
}
// ffmpeg takes output colour tags from the frames, so set them here.
filters.push("setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,format=yuv420p");

const outDir = path.join("videos", slug, "footage");
mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${name}.mp4`);

console.log(`${file}: ${v.codec_name} ${v.width}x${v.height} ${v.pix_fmt}, transfer=${transfer || "unset"} -> ${kind}`);

const args = [
  "-hide_banner", "-y",
  "-i", file,
  "-map", "0:v:0", "-map", "0:a:0?",
  "-vf", filters.join(","),
  "-c:v", "libx264", "-crf", "16", "-preset", "medium",
  "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
  "-fps_mode", "cfr", "-r", "30",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
  "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
  "-movflags", "+faststart",
  "-map_metadata", "-1",
  out,
];
const r = spawnSync("ffmpeg", args, { stdio: ["ignore", "inherit", "inherit"] });
if (r.status !== 0) {
  console.error("ffmpeg failed");
  process.exit(r.status ?? 1);
}
console.log(`wrote ${out}`);
