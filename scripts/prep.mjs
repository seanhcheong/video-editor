#!/usr/bin/env node
// npm run prep -- <phone file> <slug>
// One command from a phone file to a folder that's ready to edit:
//   1. makes videos/<slug>/ with its folders and a README
//   2. copies the phone file into footage/raw/ (never changed)
//   3. ingest  -> footage/source.mp4
//   4. transcribe -> audio/transcript.json
//   5. audio/transcript.txt: the transcript as short timed lines (cheap to read)
//   6. audio/cuts.json: silences of 400 ms or more, and the ranges to keep (120 ms padding)
// Safe to re-run: steps whose output exists are skipped.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [file, slug] = process.argv.slice(2);
if (!file || !slug) {
  console.error("usage: npm run prep -- <phone file> <slug>   (slug: 2026-11-25-my-reel)");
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

const dir = path.join("videos", slug);
for (const d of ["script", "audio/sfx", "footage/raw", "assets", "edit", "drafts"]) mkdirSync(path.join(dir, d), { recursive: true });

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const step = (label) => console.log(`\n— ${label}`);

// 1–2: raw copy
const raw = path.join(dir, "footage/raw", path.basename(file));
if (!existsSync(raw)) {
  step("copy phone file");
  copyFileSync(file, raw);
}

// 3: ingest
const src = path.join(dir, "footage/source.mp4");
if (!existsSync(src)) {
  step("ingest");
  run("node", ["scripts/ingest.mjs", raw, slug]);
}

// 4: transcribe (never overwrites: it may have been corrected)
const tj = path.join(dir, "audio/transcript.json");
if (!existsSync(tj)) {
  step("transcribe");
  run("tools/whisper-venv/bin/python", ["scripts/transcribe.py", slug]);
}

// 5: compact transcript, one segment per line with word times inline every few words
const t = JSON.parse(readFileSync(tj, "utf8"));
const lines = t.segments.map((s) => {
  const words = s.words.map((w, i) => (i % 4 === 0 ? `[${w.start.toFixed(2)}] ${w.word}` : w.word)).join(" ");
  return words;
});
writeFileSync(path.join(dir, "audio/transcript.txt"), `# ${slug} · ${t.duration.toFixed(2)} s · ${t.words.length} words\n${lines.join("\n")}\n`);

// 6: silences and keep ranges
step("silences");
const det = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", "-i", src, "-map", "0:a:0", "-af", "silencedetect=noise=-30dB:d=0.4", "-f", "null", "-"], {
  encoding: "utf8",
});
const sil = [];
let start = null;
for (const line of det.stderr.split("\n")) {
  const a = line.match(/silence_start: ([\d.]+)/);
  const b = line.match(/silence_end: ([\d.]+)/);
  if (a) start = Number(a[1]);
  if (b && start !== null) {
    sil.push([+start.toFixed(2), +Number(b[1]).toFixed(2)]);
    start = null;
  }
}
const dur = Number(
  execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", src]).toString().trim(),
);
if (start !== null) sil.push([+start.toFixed(2), +dur.toFixed(2)]);
// merge silences that touch (ffmpeg sometimes splits one long pause in two)
for (let i = sil.length - 1; i > 0; i--) if (sil[i][0] - sil[i - 1][1] < 0.15) sil.splice(i - 1, 2, [sil[i - 1][0], sil[i][1]]);
const PAD = 0.12;
const keep = [];
let from = sil.length && sil[0][0] < 0.1 ? sil[0][1] - PAD : 0;
for (const [a, b] of sil) {
  if (a < 0.1) continue;
  const to = Math.min(dur, a + PAD);
  if (to - from > 0.05) keep.push([+Math.max(0, from).toFixed(2), +to.toFixed(2)]);
  from = b - PAD;
}
if (dur - from > 0.05 && !(sil.length && sil[sil.length - 1][1] >= dur - 0.05)) keep.push([+from.toFixed(2), +dur.toFixed(2)]);
const kept = keep.reduce((s, [a, b]) => s + (b - a), 0);
writeFileSync(path.join(dir, "audio/cuts.json"), JSON.stringify({ duration: +dur.toFixed(2), pad: PAD, silences: sil, keep }, null, 1));

// README stub
const readme = path.join(dir, "README.md");
if (!existsSync(readme))
  writeFileSync(readme, `# ${slug}\n\nStatus: prepped, not edited yet.\n\n## Drafts\n\n## Known\n`);

console.log(
  `\nready: ${dir}\n  footage ${dur.toFixed(1)} s, ${t.words.length} words, ${sil.length} silences, ${keep.length} keep ranges (${kept.toFixed(1)} s after cuts)\n  read: audio/transcript.txt, audio/cuts.json`,
);
