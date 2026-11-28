#!/usr/bin/env node
// npm run ui  ->  http://localhost:4321
// Edit Studio: a local page that drives the editor. It runs the editor's own commands (prep, matte, stills,
// finish, yt-dlp) and sends notes to Claude Code headless (`claude -p`) in this folder, streaming every log line
// back to the page. One job at a time. Listens on 127.0.0.1 only and refuses requests from other sites.
import { execFileSync, spawn } from "node:child_process";
import { createReadStream, createWriteStream, existsSync, readdirSync, readFileSync, renameSync, copyFileSync, statSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 4321);
const VIDEOS = path.join(ROOT, "videos");
const SLUG = /^[a-z0-9][a-z0-9-]{2,80}$/;
const NAME = /^[a-z0-9][a-z0-9-]{0,40}$/;
const STYLES = existsSync(path.join(ROOT, "styles")) ? readdirSync(path.join(ROOT, "styles")).filter((f) => f.endsWith(".md") && f !== "TEMPLATE.md").map((f) => f.slice(0, -3)) : [];
const UPLOADS = path.join(ROOT, ".studio-uploads");

// ------------------------------------------------------------------ state
const comps = () => [...readFileSync(path.join(ROOT, "src/Root.tsx"), "utf8").matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
const has = (...p) => existsSync(path.join(...p));
const vnum = (f) => Number(f.match(/^v(\d+)/)?.[1] ?? (f === "final.mp4" ? 999 : -1));

// what files can't show (style, skip, "looks right", approve, send back) lives in videos/<slug>/.studio.json
const studioFile = (slug) => path.join(VIDEOS, slug, ".studio.json");
function readStudio(slug) {
  try {
    return JSON.parse(readFileSync(studioFile(slug), "utf8"));
  } catch {
    return {};
  }
}
const writeStudio = (slug, patch) => writeFileSync(studioFile(slug), JSON.stringify({ ...readStudio(slug), ...patch }, null, 2));

const probes = new Map();
function probe(file) {
  if (!existsSync(file)) return null;
  const m = statSync(file).mtimeMs;
  const c = probes.get(file);
  if (c && c.m === m) return c.v;
  let v = null;
  try {
    const o = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate:format=duration", "-of", "json", file]).toString());
    const [n, d] = o.streams[0].r_frame_rate.split("/");
    v = { duration: Number(o.format.duration), fps: Number(n) / Number(d || 1) };
  } catch {}
  probes.set(file, { m, v });
  return v;
}

// contiguous runs of matte frame numbers -> [[first, last], ...]
function runs(nums) {
  const out = [];
  for (const n of nums) {
    const r = out.at(-1);
    if (r && n === r[1] + 1) r[1] = n;
    else out.push([n, n]);
  }
  return out;
}

// the eight desks: each is done when its checks pass; a desk opens only when every desk before it is done
function desks(v, st) {
  const s = v.steps;
  const latest = v.drafts.filter((d) => /^v\d+/.test(d.name)).at(-1);
  const final = v.drafts.find((d) => d.name === "final.mp4");
  const reopen = st.reopenAt || 0;
  const legacy = !!latest && !st.editOkAt && !reopen; // drafted before Edit Studio tracked it
  const editOk = s.edit && (legacy || (st.editOkAt || 0) > reopen);
  const since = Math.max(st.editOkAt || 0, reopen);
  const stillsAfter = v.stills.filter((x) => x.mtime > since).length;
  const checkOk = legacy || (st.checkOkAt || 0) > since;
  const renderOk = !!latest && (legacy || latest.mtime > Math.max(st.editStartAt || 0, reopen));
  const approved = !!final && !!latest && (reopen ? (st.approvedAt || 0) > reopen && st.approved === latest.name : st.approved === latest.name || final.size === latest.size);
  const list = [
    [{ label: "Footage is in", ok: s.footage, file: "footage/source.mp4" }],
    [{ label: "Transcript written", ok: s.transcript, file: "transcript.json" }, { label: "Silences found", ok: s.cuts, file: "cuts.json" }],
    [{ label: "A style is picked", ok: !!st.style || !!latest, file: st.style || (latest ? "set before Edit Studio" : ".studio.json") }],
    [{ label: st.skipCutout ? "Skipped, this style needs no cutout" : "You are cut out", ok: s.matte > 0 || !!st.skipCutout || !!latest, file: s.matte ? `${s.matte} frames` : "matte/" }],
    [{ label: "Edit code exists", ok: s.edit, file: "edit/*.tsx" }, { label: "Claude finished without errors", ok: editOk, file: "" }],
    [{ label: "Stills rendered after the edit", ok: legacy || stillsAfter > 0, file: stillsAfter ? `${stillsAfter} new` : "" }, { label: "You said it looks right", ok: checkOk, file: "" }],
    [{ label: "New draft rendered", ok: renderOk, file: latest?.name || "drafts/" }],
    [{ label: "Approved as final.mp4", ok: approved, file: "final.mp4" }],
  ];
  return list.map((checks) => ({ checks, done: checks.every((c) => c.ok) }));
}

function video(slug) {
  const dir = path.join(VIDEOS, slug);
  const readme = has(dir, "README.md") ? readFileSync(path.join(dir, "README.md"), "utf8") : "";
  const drafts = has(dir, "drafts")
    ? readdirSync(path.join(dir, "drafts"))
        .filter((f) => f.endsWith(".mp4") && !f.startsWith("_"))
        .map((f) => ({ name: f, size: statSync(path.join(dir, "drafts", f)).size, mtime: statSync(path.join(dir, "drafts", f)).mtimeMs }))
        .sort((a, b) => vnum(a.name) - vnum(b.name))
    : [];
  const stillDir = path.join(dir, "drafts", "stills");
  const stills = existsSync(stillDir)
    ? readdirSync(stillDir).filter((f) => f.endsWith(".png")).map((f) => ({ name: f, mtime: statSync(path.join(stillDir, f)).mtimeMs })).sort((a, b) => b.mtime - a.mtime).slice(0, 12)
    : [];
  const matteFrames = has(dir, "matte")
    ? readdirSync(path.join(dir, "matte")).filter((f) => /^\d+\.(webp|png)$/.test(f)).map((f) => parseInt(f)).sort((a, b) => a - b)
    : [];
  const matte = matteFrames.length;
  const raw = has(dir, "footage/raw") ? readdirSync(path.join(dir, "footage/raw")).find((f) => !f.startsWith(".")) || null : null;
  const studio = readStudio(slug);
  const v = {
    slug,
    title: readme.match(/^#\s+(.+)$/m)?.[1]?.trim() || slug,
    status: readme.match(/^\**Status:?\**:?\s*(.+)$/im)?.[1]?.replace(/\*\*/g, "").trim() || "",
    steps: {
      footage: has(dir, "footage/source.mp4"),
      transcript: has(dir, "audio/transcript.json"),
      cuts: has(dir, "audio/cuts.json"),
      matte,
      edit: has(dir, "edit") && readdirSync(path.join(dir, "edit")).some((f) => f.endsWith(".tsx")),
      drafts: drafts.length,
    },
    comps: comps().filter((c) => c === slug || c.startsWith(slug + "-")),
    drafts,
    stills,
    session: has(dir, ".studio-session") ? readFileSync(path.join(dir, ".studio-session"), "utf8").trim() : null,
    raw,
    info: probe(path.join(dir, "footage/source.mp4")),
    matteRuns: runs(matteFrames),
    studio,
  };
  v.desks = desks(v, studio);
  return v;
}

function state() {
  const slugs = readdirSync(VIDEOS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && SLUG.test(d.name))
    .map((d) => d.name)
    .sort()
    .reverse();
  const styles = STYLES.map((s) => {
    const f = path.join(ROOT, "styles", `${s}.md`);
    const md = existsSync(f) ? readFileSync(f, "utf8") : "";
    return { name: s, line: (md.match(/\*\*In one sentence:\*\*\s*([\s\S]+?)(\n\s*\n|\n\*\*|$)/)?.[1] || "").replace(/\s+/g, " ").trim() };
  });
  return { videos: slugs.map(video), styles, job: job && { id: job.id, kind: job.kind, slug: job.slug, label: job.label, started: job.started } };
}

// ------------------------------------------------------------------ events (SSE)
const clients = new Set();
const history = []; // the last job's lines, replayed to a page that opens mid-job
function emit(ev) {
  if (ev.type !== "state") {
    history.push(ev);
    if (history.length > 2000) history.shift();
  }
  const data = `data: ${JSON.stringify(ev)}\n\n`;
  for (const res of clients) res.write(data);
}

// ------------------------------------------------------------------ jobs
let job = null;
let seq = 0;

function run(kind, slug, label, cmd, args, { onLine, onDone, env } = {}) {
  if (job) throw new Error(`Busy: ${job.label}. Wait for it to finish or stop it.`);
  history.length = 0;
  const id = ++seq;
  const child = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, FORCE_COLOR: "0", ...env }, stdio: ["ignore", "pipe", "pipe"] });
  job = { id, kind, slug, label, child, started: Date.now() };
  emit({ type: "start", id, kind, slug, label, cmd: [cmd, ...args].join(" ") });
  emit({ type: "state", state: state() });
  for (const [stream, src] of [["out", child.stdout], ["err", child.stderr]]) {
    let buf = "";
    src.on("data", (d) => {
      buf += d.toString();
      const parts = buf.split(/\r?\n|\r/);
      buf = parts.pop();
      for (const line of parts) if (line.trim()) (onLine && stream === "out" ? onLine(line) : emit({ type: "log", id, stream, text: line }));
    });
    src.on("end", () => buf.trim() && (onLine && stream === "out" ? onLine(buf) : emit({ type: "log", id, stream, text: buf })));
  }
  child.on("close", (code, signal) => {
    let note = "";
    try {
      note = (code === 0 && onDone?.()) || "";
    } catch (e) {
      note = String(e.message);
    }
    job = null;
    emit({ type: "end", id, code, signal, note });
    emit({ type: "state", state: state() });
  });
  return id;
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function nextDraftName(slug, name) {
  const d = path.join(VIDEOS, slug, "drafts");
  const n = Math.max(0, ...readdirSync(d).map((f) => Number(f.match(/^v(\d+)/)?.[1] ?? 0))) + 1;
  return `v${n}-${name}.mp4`;
}

// what Claude may do without asking; anything else is refused in headless mode
const CLAUDE_TOOLS = [
  "Read", "Edit", "Write", "Glob", "Grep", "Skill", "TodoWrite",
  "Bash(npm run *)", "Bash(npx remotion *)", "Bash(npx tsc *)", "Bash(ffmpeg *)", "Bash(ffprobe *)",
  "Bash(tools/matte-venv/bin/python *)", "Bash(tools/lemo-opuscar/.venv/bin/python *)", "Bash(python3 *)",
  "Bash(ls *)", "Bash(cat *)", "Bash(head *)", "Bash(sed -n *)", "Bash(grep *)", "Bash(wc *)", "Bash(mkdir *)",
  "Bash(mv videos/*)", "Bash(cp videos/*)", "Bash(cmp *)", "Bash(rm -rf /private/tmp/*)",
];

const JOBS = {
  prep({ file, slug }) {
    if (!SLUG.test(slug || "")) throw new Error("Name the video like 2026-11-28-my-reel (lowercase, digits, hyphens).");
    const f = path.resolve(ROOT, String(file || "").trim().replace(/^~(?=\/)/, process.env.HOME));
    if (!existsSync(f)) throw new Error(`No file at ${f}`);
    const upload = f.startsWith(UPLOADS + path.sep);
    return run("prep", slug, `Prep ${slug}`, npm, ["run", "prep", "--", f, slug], { onDone: () => (upload && unlinkSync(f), "Footage, transcript and silences are ready") });
  },
  matte({ slug, start, end }) {
    const a = Number(start), b = Number(end);
    if (!(b > a && a >= 0)) throw new Error("Give a start and end in seconds, end after start.");
    return run("matte", slug, `Matte ${a}–${b} s`, path.join(ROOT, "tools/matte-venv/bin/python"), ["tools/matte/matte.py", `videos/${slug}/footage/source.mp4`, String(a), String(b), `videos/${slug}/matte`, "webp"]);
  },
  still({ slug, comp, frame, frames }) {
    const list = String(frames ?? [frame]).split(/[\s,]+/).filter(Boolean).map(Number);
    if (!list.length || list.length > 12 || list.some((f) => !Number.isInteger(f) || f < 0)) throw new Error("Give whole frame numbers, up to 12, like 30, 240, 900.");
    if (!comps().includes(comp)) throw new Error(`Unknown composition ${comp}`);
    const dir = path.join("videos", slug, "drafts", "stills");
    mkdirSync(path.join(ROOT, dir), { recursive: true });
    const pfx = comp.replace(slug, "").replace(/^-/, "") || "main";
    const script = 'for f in "$@"; do npx remotion still src/index.ts "$COMP" "$DIR/$PFX-f$f.png" --frame=$f --log=error || exit 1; echo "Saved $DIR/$PFX-f$f.png"; done';
    const label = list.length > 1 ? `Stills at ${list.length} frames` : `Still at frame ${list[0]}`;
    return run("still", slug, label, "/bin/sh", ["-c", script, "sh", ...list.map(String)], { env: { COMP: comp, DIR: dir, PFX: pfx }, onDone: () => `Saved ${list.length} still${list.length > 1 ? "s" : ""}` });
  },
  finish({ slug, comp, name }) {
    if (!comps().includes(comp)) throw new Error(`Unknown composition ${comp}`);
    if (!NAME.test(name || "")) throw new Error("Give the draft a short name, like faster-hook.");
    const d = path.join(VIDEOS, slug, "drafts");
    const final = path.join(d, "final.mp4");
    const keep = path.join(d, "_final-keep.mp4");
    if (existsSync(final)) copyFileSync(final, keep); // final.mp4 stays the approved cut
    const restore = () => existsSync(keep) && (copyFileSync(keep, final), unlinkSync(keep));
    const id = run("finish", slug, `Render ${name}`, npm, ["run", "finish", "--", slug, comp], {
      onDone: () => {
        const out = nextDraftName(slug, name);
        renameSync(final, path.join(d, out));
        restore();
        return `New draft: ${out}`;
      },
    });
    job.child.on("close", (c) => c !== 0 && restore()); // failed or stopped: put the approved cut back
    return id;
  },
  reference({ url }) {
    if (!/^https:\/\/(www\.)?(instagram\.com|tiktok\.com|youtube\.com|youtu\.be|x\.com)\//.test(url || "")) throw new Error("Paste an Instagram, TikTok, YouTube or X link.");
    const dir = path.join("references", new Date().toISOString().slice(0, 10) + "-" + Date.now().toString(36));
    mkdirSync(path.join(ROOT, dir), { recursive: true });
    return run("reference", null, "Download reference", "yt-dlp", ["--no-playlist", "--write-info-json", "-o", `${dir}/ref.%(ext)s`, url], { onDone: () => `Saved to ${dir}` });
  },
  claude({ slug, note, style, draft, fresh }) {
    if (!String(note || "").trim()) throw new Error("Write a note first.");
    if (style && !STYLES.includes(style)) throw new Error(`Unknown style ${style}`);
    const sessFile = path.join(VIDEOS, slug || "", ".studio-session");
    const resume = !fresh && slug && existsSync(sessFile) ? readFileSync(sessFile, "utf8").trim() : null;
    const ctx = slug
      ? `Video: videos/${slug}.${style ? ` Style: ${style}${style === "opuscar" ? " (the default)" : ""}.` : ""}${draft ? ` I'm looking at drafts/${draft}.` : ""}`
      : "";
    const prompt = `${ctx}\n\n${note.trim()}`.trim();
    const sys = [
      "You are running headless from Edit Studio, a local page; the user can't answer questions mid-task, so make sensible choices and say what you chose.",
      "Follow AGENTS.md, STYLE.md and the style card. When the change needs a new draft, render it with `npm run finish -- <slug> <composition>`, then",
      "move drafts/final.mp4 to the next drafts/vN-<short-name>.mp4 and put the approved cut back as final.mp4 (copy the vN it came from, check with cmp).",
      "End with three short lines: what changed, the new draft's file name, anything to look at.",
    ].join(" ");
    const args = ["-p", prompt, "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits", "--append-system-prompt", sys, "--allowedTools", ...CLAUDE_TOOLS];
    if (resume) args.push("--resume", resume);
    let failed = true;
    const id = run("claude", slug, `Claude: ${note.trim().slice(0, 48)}`, "claude", args, {
      onLine: (line) => {
        let m;
        try {
          m = JSON.parse(line);
        } catch {
          return emit({ type: "log", id: seq, stream: "out", text: line });
        }
        if (m.session_id && slug) writeFileSync(sessFile, m.session_id);
        if (m.type === "assistant")
          for (const c of m.message?.content || []) {
            if (c.type === "text" && c.text.trim()) emit({ type: "claude", id: seq, kind: "text", text: c.text });
            if (c.type === "tool_use") emit({ type: "claude", id: seq, kind: "tool", name: c.name, text: c.input?.command || c.input?.file_path || c.input?.pattern || c.input?.skill || c.input?.description || "" });
          }
        if (m.type === "user")
          for (const c of m.message?.content || [])
            if (c.type === "tool_result" && c.is_error) emit({ type: "claude", id: seq, kind: "error", text: (typeof c.content === "string" ? c.content : JSON.stringify(c.content)).slice(0, 400) });
        if (m.type === "result") failed = !!m.is_error;
        if (m.type === "result") emit({ type: "claude", id: seq, kind: "result", text: m.result || "", cost: m.total_cost_usd, turns: m.num_turns, error: m.is_error });
      },
      onDone: () => {
        if (failed || !slug) return "";
        writeStudio(slug, { editOkAt: Date.now() });
        return "Edit finished";
      },
    });
    if (slug) writeStudio(slug, { editStartAt: Date.now() });
    return id;
  },
};

// ------------------------------------------------------------------ http
const MIME = { ".txt": "text/plain; charset=utf-8", ".html": "text/html; charset=utf-8", ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".js": "text/javascript" };

function serveFile(req, res, file) {
  if (!existsSync(file)) return send(res, 404, { error: "Not found" });
  const size = statSync(file).size;
  const type = MIME[path.extname(file)] || "application/octet-stream";
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1, "Cache-Control": "no-cache" });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
  createReadStream(file).pipe(res);
}

function send(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

const allowedHost = (h) => h === `localhost:${PORT}` || h === `127.0.0.1:${PORT}`;

http
  .createServer((req, res) => {
    // only this page, on this machine: blocks other websites and DNS-rebinding tricks
    if (!allowedHost(req.headers.host)) return send(res, 403, { error: "Forbidden host" });
    if (req.method !== "GET" && req.headers.origin && !allowedHost(req.headers.origin.replace(/^https?:\/\//, ""))) return send(res, 403, { error: "Forbidden origin" });
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/") return serveFile(req, res, path.join(ROOT, "ui/index.html"));
    if (req.method === "GET" && url.pathname === "/classic") return serveFile(req, res, path.join(ROOT, "ui/classic.html"));
    if (req.method === "GET" && url.pathname === "/api/state") return send(res, 200, state());
    if (req.method === "GET" && url.pathname === "/api/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      res.write(`data: ${JSON.stringify({ type: "hello", history, state: state() })}\n\n`);
      clients.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 20000);
      req.on("close", () => (clients.delete(res), clearInterval(ping)));
      return;
    }
    const media = url.pathname.match(/^\/media\/([a-z0-9-]+)\/(drafts\/(?:stills\/)?[A-Za-z0-9._-]+\.(?:mp4|png)|audio\/transcript\.txt)$/);
    if (req.method === "GET" && media && SLUG.test(media[1])) return serveFile(req, res, path.join(VIDEOS, media[1], media[2]));

    if (req.method === "POST" && url.pathname === "/api/job") {
      let body = "";
      req.on("data", (d) => (body += d).length > 1e5 && req.destroy());
      req.on("end", () => {
        try {
          if (req.headers["content-type"] !== "application/json") throw new Error("JSON only");
          const b = JSON.parse(body || "{}");
          if (!JOBS[b.kind]) throw new Error(`Unknown action ${b.kind}`);
          if (b.kind !== "prep" && b.kind !== "reference" && !(b.kind === "claude" && !b.slug)) {
            if (!SLUG.test(b.slug || "") || !existsSync(path.join(VIDEOS, b.slug))) throw new Error("Pick a video first.");
          }
          send(res, 200, { id: JOBS[b.kind](b) });
        } catch (e) {
          send(res, 400, { error: e.message });
        }
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/upload") {
      // a dropped phone file, streamed to .studio-uploads/ so prep can read it (deleted after prep succeeds)
      if (req.headers["content-type"] !== "application/octet-stream") return send(res, 400, { error: "Send the file as application/octet-stream" });
      const name = (url.searchParams.get("name") || "").replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
      if (!/\.(mov|mp4|m4v)$/i.test(name)) return send(res, 400, { error: "Drop a .mov or .mp4 file." });
      mkdirSync(UPLOADS, { recursive: true });
      const file = path.join(UPLOADS, `${Date.now().toString(36)}-${name}`);
      const out = createWriteStream(file);
      req.pipe(out);
      out.on("finish", () => send(res, 200, { file }));
      out.on("error", (e) => send(res, 500, { error: e.message }));
      req.on("aborted", () => (out.destroy(), existsSync(file) && unlinkSync(file)));
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/desk") {
      let body = "";
      req.on("data", (d) => (body += d).length > 1e5 && req.destroy());
      req.on("end", () => {
        try {
          if (req.headers["content-type"] !== "application/json") throw new Error("JSON only");
          const b = JSON.parse(body || "{}");
          if (!SLUG.test(b.slug || "") || !existsSync(path.join(VIDEOS, b.slug))) throw new Error("Pick a video first.");
          const slug = b.slug;
          if (b.action === "style") {
            if (!STYLES.includes(b.style)) throw new Error(`Unknown style ${b.style}`);
            writeStudio(slug, { style: b.style });
          } else if (b.action === "skipCutout") {
            writeStudio(slug, { skipCutout: !!b.value });
          } else if (b.action === "checkOk") {
            const v = video(slug);
            if (!v.desks[5].checks[0].ok) throw new Error("Render a still after the edit first.");
            writeStudio(slug, { checkOkAt: Date.now() });
          } else if (b.action === "approve") {
            const d = path.join(VIDEOS, slug, "drafts");
            if (!/^v\d+[A-Za-z0-9._-]*\.mp4$/.test(b.draft || "") || !existsSync(path.join(d, b.draft))) throw new Error("Pick a draft to approve.");
            if (job && job.kind === "finish" && job.slug === slug) throw new Error("Wait for the render to finish.");
            copyFileSync(path.join(d, b.draft), path.join(d, "final.mp4"));
            writeStudio(slug, { approved: b.draft, approvedAt: Date.now() });
          } else if (b.action === "sendback") {
            writeStudio(slug, { reopenAt: Date.now(), sendBackNote: String(b.note || "").slice(0, 4000) });
          } else throw new Error(`Unknown desk action ${b.action}`);
          emit({ type: "state", state: state() });
          send(res, 200, { ok: true });
        } catch (e) {
          send(res, 400, { error: e.message });
        }
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/stop") {
      if (job) job.child.kill("SIGTERM");
      return send(res, 200, { ok: true });
    }
    if (req.method === "POST" && url.pathname === "/api/forget") {
      const slug = url.searchParams.get("slug");
      if (SLUG.test(slug || "") && existsSync(path.join(VIDEOS, slug, ".studio-session"))) unlinkSync(path.join(VIDEOS, slug, ".studio-session"));
      emit({ type: "state", state: state() });
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: "Not found" });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Edit Studio: http://localhost:${PORT}`));
