#!/usr/bin/env node
// npm run desk -- <slug> [title]
// -> videos/<slug>/desk.json: the video's entry for the Edit Desk page (claude.ai artifact):
// title, status line from the README, and the transcript as short lines timed in DRAFT time
// (footage time mapped through the keep ranges in audio/cuts.json), so a click on a line seeks
// the draft to the right moment. Claude sends this file to the Desk's database as-is.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [slug, title] = process.argv.slice(2);
const dir = path.join("videos", slug || "");
if (!slug || !existsSync(dir)) {
  console.error("usage: npm run desk -- <slug> [title]");
  process.exit(1);
}
const t = JSON.parse(readFileSync(path.join(dir, "audio/transcript.json"), "utf8"));
const cutsFile = path.join(dir, "audio/cuts.json");
const keep = existsSync(cutsFile) ? JSON.parse(readFileSync(cutsFile, "utf8")).keep : [[0, t.duration]];

// footage seconds -> draft seconds
const toDraft = (s) => {
  let out = 0;
  for (const [a, b] of keep) {
    if (s < a) return out; // inside a removed pause: snap to the next kept moment
    if (s <= b) return out + (s - a);
    out += b - a;
  }
  return out;
};

// short lines: break at punctuation or every ~7 words
const lines = [];
let cur = [];
const flush = () => {
  if (!cur.length) return;
  lines.push({ t: +toDraft(cur[0].start).toFixed(2), text: cur.map((w) => w.word).join(" ") });
  cur = [];
};
for (const w of t.words) {
  cur.push(w);
  if (/[.!?,;:]$/.test(w.word) || cur.length >= 7) flush();
}
flush();

const readme = existsSync(path.join(dir, "README.md")) ? readFileSync(path.join(dir, "README.md"), "utf8") : "";
const head = readme.match(/^#\s+(.+)$/m)?.[1]?.trim();
const status = readme.match(/^\**Status:?\**:?\s*(.+)$/im)?.[1]?.replace(/\*\*/g, "").trim() || "";
const out = {
  slug,
  title: title || head || slug,
  status,
  length: +keep.reduce((s, [a, b]) => s + b - a, 0).toFixed(2),
  lines,
  updated: Date.now(),
};
writeFileSync(path.join(dir, "desk.json"), JSON.stringify(out));
console.log(`wrote ${dir}/desk.json (${lines.length} lines, ${out.length.toFixed(1)} s in the draft)`);
