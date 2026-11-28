// The 17 talking-head effects (licence: ./LICENSE). Ported to Remotion from jasonc00person/claude-video-effects (MIT,
// https://github.com/jasonc00person/claude-video-effects). Timings are the original 24 fps values x 1.25 for 30 fps.
// Each effect sits in its own <Sequence>: frame 0 is the effect's first frame.
//
// A Shot is a stretch of footage: the video, the source frame the Sequence starts on, and (for effects that go
// BEHIND the person) the cutout frames + head positions from scripts/cutout/matte.py.
// Effects behind the person dim the room under the cutout, so the person stays lit.

import React, { useMemo } from "react";
import { Video as Footage } from "@remotion/media";
import { Img, useCurrentFrame } from "remotion";
import { COLOR, FONT as FONTS } from "../style";

export const W = 1080;
export const H = 1920;

export type HeadRow = [number, number, number, number] | null;
export type Head = { x: number; y: number; top: number; h: number };
export type Shot = {
  src: string; // staticFile(...) of the footage
  from: number; // source frame shown at the Sequence's frame 0
  matte?: (srcFrame: number) => string; // cutout frame (RGBA), by source frame
  heads?: Record<string, HeadRow>; // matte/heads.json
  scale?: number; // composition px per source px (1080 / source width)
};

// ---------------------------------------------------------------- timing (the repo's helpers)
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const lin = (f: number, a: number, b: number) => clamp01((f - a) / Math.max(1e-6, b - a));
export const out3 = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const out5 = (t: number) => 1 - Math.pow(1 - clamp01(t), 5);
export const in3 = (t: number) => Math.pow(clamp01(t), 3);
export const inout3 = (t: number) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- where the person is
const GUESS: Head = { x: W / 2, y: H * 0.36, top: H * 0.16, h: H * 0.3 };
export const headAt = (shot: Shot, f: number): Head => {
  const row = shot.heads?.[String(shot.from + Math.round(f))];
  if (!row) return GUESS;
  const k = shot.scale ?? 1;
  return { x: row[0] * k, y: row[1] * k, top: row[2] * k, h: row[3] * k };
};
/** The head's average place over the effect, plus the highest the hair goes. */
export const headAvg = (shot: Shot, frames = 100): Head & { minTop: number } => {
  const hs: Head[] = [];
  for (let f = 0; f <= frames; f += 6) hs.push(headAt(shot, f));
  const avg = (k: keyof Head) => hs.reduce((a, h) => a + h[k], 0) / hs.length;
  return { x: avg("x"), y: avg("y"), top: avg("top"), h: avg("h"), minTop: Math.min(...hs.map((h) => h.top)) };
};

// ---------------------------------------------------------------- layers
export const full: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H };

/** The footage, full frame. Copies of it (for smears) are just more Plates. */
export const Plate: React.FC<{ shot: Shot; style?: React.CSSProperties }> = ({ shot, style }) => (
  <Footage src={shot.src} trimBefore={shot.from} muted style={{ ...full, objectFit: "cover", ...style }} />
);

/** Pulls the cutout's edge in by r px so no halo of the old wall shows round the hair; leaves the frame border alone. */
export const ChokeDefs: React.FC<{ r?: number }> = ({ r = 3 }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={`fx-choke-${r}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feFlood floodColor="#fff" result="all" />
      <feMorphology in="all" operator="erode" radius={r + 2} result="inner" />
      <feComposite in="SourceAlpha" in2="inner" operator="out" result="band" />
      <feMorphology in="SourceAlpha" operator="erode" radius={r} result="e" />
      <feMerge result="m">
        <feMergeNode in="e" />
        <feMergeNode in="band" />
      </feMerge>
      <feGaussianBlur in="m" stdDeviation={(r * 0.45).toFixed(2)} result="b" />
      <feMerge result="b2">
        <feMergeNode in="b" />
        <feMergeNode in="band" />
      </feMerge>
      <feComposite in="SourceGraphic" in2="b2" operator="in" />
    </filter>
  </svg>
);

/** The person, cut out, on top of whatever sits behind them. */
export const Cutout: React.FC<{ shot: Shot; style?: React.CSSProperties; choke?: number }> = ({ shot, style, choke = 3 }) => {
  const f = useCurrentFrame();
  if (!shot.matte) return null;
  return (
    <>
      <ChokeDefs r={choke} />
      <Img src={shot.matte(shot.from + f)} style={{ ...full, filter: `url(#fx-choke-${choke})`, ...style }} />
    </>
  );
};

/** Lighting: the room goes darker under the cutout, so the person stays lit. Solid, never a gradient. */
export const RoomDim: React.FC<{ amount: number; at?: number; dur?: number }> = ({ amount, at = 0, dur = 10 }) => {
  const f = useCurrentFrame();
  return <div style={{ ...full, background: `rgba(0,0,0,${amount})`, opacity: out3(lin(f, at, at + dur)) }} />;
};

// ---------------------------------------------------------------- Digital Zoom: hard punch-ins on the face, smeared only while snapping
const DZ_KEYS: [number, number][] = [[0, 1], [1.25, 1], [5, 1.35], [13.75, 1.37], [17.5, 1.75], [50, 1.8], [53.75, 1], [66.25, 1.02], [70, 1.35], [100, 1.38]];

export const DigitalZoom: React.FC<{ shot: Shot; keys?: [number, number][] }> = ({ shot, keys = DZ_KEYS }) => {
  const f = useCurrentFrame();
  const o = useMemo(() => headAvg(shot), [shot]);
  const snap = (t: number) => 1 - Math.pow(1 - t, 2.2); // a digital punch: fast, nearly straight, no float
  const zoom = (fr: number) => {
    if (fr <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [f1, s1] = keys[i];
      const [f0, s0] = keys[i - 1];
      if (fr <= f1) {
        const t = (fr - f0) / (f1 - f0);
        return s0 + (s1 - s0) * (Math.abs(s1 - s0) > 0.1 ? snap(t) : t);
      }
    }
    return keys[keys.length - 1][1];
  };
  const s = [zoom(f), zoom(f - 0.375), zoom(f - 0.75)];
  const v = Math.abs(s[0] - s[2]);
  const on = v > 0.01 ? Math.min(1, v * 10) : 0;
  const blur = Math.min(2.3, v * 11.4);
  const st = (i: number): React.CSSProperties => ({
    transformOrigin: `${o.x}px ${o.y}px`,
    transform: `scale(${s[i].toFixed(4)})`,
    filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
    opacity: i === 0 ? 1 : (i === 1 ? 0.3 : 0.16) * on,
    zIndex: i === 0 ? 3 : on ? 3 + i : i,
  });
  return (
    <div style={{ ...full, overflow: "hidden", background: "#000", isolation: "isolate" }}>
      <Plate shot={shot} style={st(0)} />
      <Plate shot={shot} style={st(1)} />
      <Plate shot={shot} style={st(2)} />
    </div>
  );
};

// ---------------------------------------------------------------- Card Wall: a wall of your clips builds BEHIND you, outward from your head
export const CardWall: React.FC<{ shot: Shot; images: string[]; dim?: number }> = ({ shot, images, dim = 0.38 }) => {
  const f = useCurrentFrame();
  const tiles = useMemo(() => {
    const head = headAvg(shot);
    const r = rng(7);
    const tw = W * 0.25;
    const th = (tw * 16) / 9;
    const gap = 18;
    const list: { x: number; y: number; rot: number; d: number; img: string; at: number }[] = [];
    let k = 0;
    for (let row = 0, y = H * 0.015; y + th * 0.45 < H * 0.62; row++, y += th + gap) {
      const n = Math.ceil(W / (tw + gap)) + 1;
      const x0 = head.x - (n / 2) * (tw + gap) + (row % 2 ? 0 : (tw + gap) / 2);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (tw + gap) + (r() - 0.5) * 18;
        const yy = y + (r() - 0.5) * 16;
        if (x + tw < -10 || x > W + 10) continue;
        list.push({ x, y: yy, rot: (r() - 0.5) * 7, d: Math.hypot(x + tw / 2 - head.x, (yy + th / 2 - head.y) * 1.6), img: images[k++ % images.length], at: 0 });
      }
    }
    list.sort((a, b) => a.d - b.d).forEach((t, i) => (t.at = 1.25 + i * Math.min(1.06, 16 / list.length)));
    return { list, tw, th };
  }, [shot, images]);
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={dim} />
      {tiles.list.map((t, i) => {
        const p = lin(f, t.at, t.at + 6);
        const s = mix(0.6, 1, out3(p)) * (1 + 0.012 * lin(f, t.at, 100)); // grows in, then a slow creep so it never sits dead
        return (
          <div key={i} style={{ position: "absolute", left: t.x, top: t.y, width: tiles.tw, height: tiles.th, borderRadius: 14, overflow: "hidden", background: "#111", boxShadow: "0 12px 28px rgba(0,0,0,0.5), 0 0 0 3px rgba(255,255,255,0.9)", opacity: p > 0 ? Math.min(1, p * 2.5) : 0, transform: `rotate(${t.rot}deg) scale(${s.toFixed(4)})` }}>
            <Img src={t.img} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        );
      })}
      <Cutout shot={shot} />
    </div>
  );
};

// ---------------------------------------------------------------- Orbit: reels circle your chest, behind you on the far side, in front on the near side
export const Orbit: React.FC<{ shot: Shot; images: string[]; count?: number; lap?: number; tilt?: number; dim?: number }> = ({ shot, images, count = 7, lap = 130, tilt = -8, dim = 0.22 }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const head = headAvg(shot);
    const cw = Math.max(120, Math.min(190, head.h * 0.48));
    const ch = (cw * 16) / 9;
    const RX = Math.min(head.h * 2, W / 2 - cw * 0.7);
    const RY = RX * 0.22;
    const CX = Math.max(RX + cw * 0.7, Math.min(W - RX - cw * 0.7, head.x));
    let chin = 0;
    for (let f = 0; f <= lap; f += 3) {
      const h = headAt(shot, f);
      chin = Math.max(chin, h.y + 0.62 * h.h);
    }
    const lift = RX * Math.abs(Math.sin((tilt * Math.PI) / 180)); // the tilt raises one side of the ring
    // nothing covers the face: a near-side card's top never rises above the lowest chin of the effect
    const CY = chin + (ch * 1.08) / 2 - RY * 0.15 + lift + 28;
    return { cw, ch, RX, RY, CX, CY };
  }, [shot, lap, tilt]);
  const T = (tilt * Math.PI) / 180;
  const cards = Array.from({ length: count }, (_, i) => {
    const th = (i / count) * Math.PI * 2 + 0.35 + (f * Math.PI * 2) / lap;
    const x = g.RX * Math.sin(th);
    const z = Math.cos(th);
    const y = g.RY * z;
    const px = g.CX + x * Math.cos(T) - y * Math.sin(T);
    const py = g.CY + x * Math.sin(T) + y * Math.cos(T);
    const d = (z + 1) / 2;
    const inn = out3(lin(f, i * 0.375, i * 0.375 + 5));
    const s = mix(0.5, 1.08, d) * mix(0.62, 1, inn);
    const el = (
      <div key={i} style={{ position: "absolute", left: px - g.cw / 2, top: py - g.ch / 2, width: g.cw, height: g.ch, borderRadius: 16, overflow: "hidden", background: "#111", boxShadow: "0 0 0 3px rgba(246,242,234,0.96), 0 14px 30px rgba(0,0,0,0.5)", opacity: lin(f, i * 0.375 - 5, i * 0.375 + 0.6), transform: `scale(${s.toFixed(4)}) rotate(${((x / g.RX) * -5).toFixed(2)}deg)` }}>
        <Img src={images[i % images.length]} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "#05060a", opacity: mix(0.55, 0, Math.pow(d, 0.8)) }} />
      </div>
    );
    return { el, z };
  });
  const sorted = [...cards].sort((a, b) => a.z - b.z);
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={dim} />
      {sorted.filter((c) => c.z <= 0).map((c) => c.el)}
      <Cutout shot={shot} />
      {sorted.filter((c) => c.z > 0).map((c) => c.el)}
    </div>
  );
};

// ---------------------------------------------------------------- Frame Break: your shot shrinks into a post card and your head leans out of it
export const FrameBreak: React.FC<{ shot: Shot; caption: string; edge?: number; accent?: string }> = ({ shot, caption, edge = 1.1, accent = COLOR.accent }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const PW = W * 0.56;
    const PL = (W - PW) / 2;
    const PT = H * 0.4;
    const span = edge * hd.h;
    const S = Math.max(0.5, Math.min(1.4, (PT - H * 0.04) / span));
    const TX = W / 2 - S * hd.x;
    const TY = PT - S * (hd.top + span);
    // the post is as tall as the shot inside it reaches (no fade to fill a gap), at most 9:16
    const PH = Math.min((PW * 16) / 9, TY + S * H - PT);
    return { hh: hd.h, PW, PL, PT, PH, S, TX, TY };
  }, [shot, edge]);
  const p = inout3(lin(f, 0.6, 13.75));
  const L = mix(0, g.PL, p);
  const T = mix(0, g.PT, p);
  const ww = mix(W, g.PW, p);
  const wh = mix(H, g.PH, p);
  const r = mix(0, 44, p);
  const s = mix(1, g.S, p);
  const tx = mix(0, g.TX, p);
  const ty = mix(0, g.TY, p);
  const shotT = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  // the break-out mask follows the head every frame: solid over the hair, an oval along the jaw, a band down the neck,
  // cut hard 2 px under the post's top edge so the neck covers the rim
  const hd = headAt(shot, f);
  const X = tx + s * hd.x;
  const Y0 = ty + s * hd.top;
  const h = s * g.hh;
  const F = 0.06 * h;
  const band = (hw: number) => `linear-gradient(to right, transparent ${(X - hw - F).toFixed(1)}px, #000 ${(X - hw).toFixed(1)}px, #000 ${(X + hw).toFixed(1)}px, transparent ${(X + hw + F).toFixed(1)}px)`;
  const Yc = Y0 + 0.5 * h;
  const Yn = Y0 + 0.85 * h;
  const mask = `${band(0.55 * h)}, radial-gradient(${(0.6 * h).toFixed(1)}px ${(0.5 * h).toFixed(1)}px at ${X.toFixed(1)}px ${Yc.toFixed(1)}px, #000 80%, transparent 100%), ${band(0.27 * h)}`;
  const maskSize = `${W}px ${Math.max(0, Yc).toFixed(1)}px, ${W}px ${H}px, ${W}px ${H}px`;
  const maskPos = `0 0, 0 0, 0 ${Yn.toFixed(1)}px`;
  const uiOn = lin(f, 11.25, 17.5);
  const icon = (d: string, i: number) => (
    <svg key={i} width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", marginTop: i ? 26 : 0 }} dangerouslySetInnerHTML={{ __html: d }} />
  );
  return (
    <div style={{ ...full, overflow: "hidden", background: "#0a0a0a" }}>
      <Plate shot={shot} style={{ transform: "scale(1.12)", filter: `blur(${(37 * p).toFixed(1)}px)` }} />
      <div style={{ ...full, background: "rgba(8,8,8,0.84)", opacity: p }} />
      <div style={{ position: "absolute", left: L, top: T, width: ww, height: wh, borderRadius: r, overflow: "hidden", background: "#0a0a0a", boxShadow: p > 0.05 ? "0 40px 100px rgba(0,0,0,0.7)" : "none" }}>
        <div style={{ position: "absolute", left: -L, top: -T, width: W, height: H }}>
          <Plate shot={shot} style={{ transformOrigin: "0 0", transform: shotT }} />
        </div>
        <div style={{ position: "absolute", right: 20, bottom: 150, opacity: uiOn }}>
          {icon('<path d="M12 20s-7-4.4-9-8.6C1.6 8.3 3.6 5 6.8 5c2 0 3.4 1.1 5.2 3 1.8-1.9 3.2-3 5.2-3 3.2 0 5.2 3.3 3.8 6.4C19 15.6 12 20 12 20z"/>', 0)}
          {icon('<path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/>', 1)}
          {icon('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>', 2)}
        </div>
        <div style={{ position: "absolute", left: 22, right: 80, bottom: 40, opacity: uiOn, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 20, border: `3px solid ${accent}`, background: "#2b2b2b", flex: "none" }} />
          <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 26, color: "#fff", letterSpacing: "-0.02em", lineHeight: 1.2 }}>{caption}</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: L - 4, top: T - 4, width: ww + 8, height: wh + 8, borderRadius: r + 4, border: "4px solid rgba(236,236,230,0.75)", opacity: lin(f, 1.25, 6.25), pointerEvents: "none" }} />
      <div style={{ ...full, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: maskSize, maskSize, WebkitMaskPosition: maskPos, maskPosition: maskPos, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", clipPath: `inset(0 0 ${(H - (T + 2)).toFixed(1)}px 0)`, opacity: p > 0.02 ? 1 : 0 }}>
        <Cutout shot={shot} style={{ transformOrigin: "0 0", transform: shotT }} />
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Masthead: a huge serif word rises behind your head, magazine-cover style
export const Masthead: React.FC<{ shot: Shot; word: string; size?: number; issue?: string; tag?: string; headline?: string; accent?: string; dim?: number }> = ({ shot, word, size = 440, issue, tag, headline, accent = COLOR.accent, dim = 0.34 }) => {
  const f = useCurrentFrame();
  const hd = useMemo(() => headAvg(shot), [shot]);
  const capH = size * 0.68;
  const base = Math.max(H * 0.06 + capH + 70, hd.minTop + 0.62 * capH); // the head covers the lower part of the letters
  const letters = [...word];
  const step = Math.min(2, 11.25 / Math.max(1, letters.length - 1));
  const gap = mix(0.12, 0, out3(lin(f, 1.25, 13.75))) * size;
  const ins = (at: number): React.CSSProperties => {
    const p = out3(lin(f, at, at + 7.5));
    return { opacity: p, transform: `translateY(${((1 - p) * 20).toFixed(2)}px)` };
  };
  const ruleY = Math.max(60, base - capH - 0.03 * H - 40);
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={dim} dur={8} />
      <div style={{ position: "absolute", left: 0, right: 0, top: base - size, height: size * 1.2, display: "flex", justifyContent: "center", alignItems: "baseline" }}>
        {letters.map((ch, i) => {
          const p = lin(f, 1.25 + i * step, 1.25 + i * step + 6.25);
          return (
            <span key={i} style={{ display: "inline-block", overflow: "hidden", lineHeight: 1, paddingBottom: size * 0.12, marginRight: i < letters.length - 1 ? gap : 0 }}>
              <span style={{ display: "inline-block", fontFamily: FONTS.serif, fontStyle: "italic", fontSize: size, color: "#fff", letterSpacing: "-0.02em", textShadow: "0 9px 30px rgba(0,0,0,0.3)", transform: `translateY(${((1 - out5(p)) * 115).toFixed(2)}%)` }}>{ch}</span>
            </span>
          );
        })}
      </div>
      <Cutout shot={shot} />
      {issue && (
        <>
          <div style={{ position: "absolute", left: 80, right: 80, top: ruleY - 46, display: "flex", justifyContent: "space-between", fontFamily: FONTS.mono, fontSize: 24, letterSpacing: "0.22em", color: "#fff", ...ins(8.75) }}>
            <span>{issue}</span>
          </div>
          <div style={{ position: "absolute", left: 80, right: 80, top: ruleY, height: 3, background: "rgba(255,255,255,0.9)", transformOrigin: "0 50%", transform: `scaleX(${out3(lin(f, 6.25, 16.25)).toFixed(4)})` }} />
        </>
      )}
      {(tag || headline) && (
        <div style={{ position: "absolute", left: 80, bottom: H * 0.2 + 120, width: 520, ...ins(11.25) }}>
          {tag && <span style={{ display: "inline-block", fontFamily: FONTS.mono, fontSize: 22, letterSpacing: "0.2em", color: "#fff", background: accent, padding: "7px 13px 6px" }}>{tag}</span>}
          {headline && <div style={{ marginTop: 14, whiteSpace: "pre-line", fontFamily: FONTS.serif, fontStyle: "italic", fontSize: 72, lineHeight: 0.98, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.5)" }}>{headline}</div>}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- Zoom Through: the camera rushes into your face and lands, still pushing in, on the next thing
export const ZoomThrough: React.FC<{ shot: Shot; image: string; copies?: number }> = ({ shot, image, copies = 6 }) => {
  const f = useCurrentFrame();
  const face = useMemo(() => headAt(shot, 5), [shot]);
  const base = 0.74;
  const END = 100;
  const sA = (fr: number) => 1 + 6 * in3(lin(fr, 0.625, 10.6));
  const sB = (fr: number) => base * (1 + 0.216 * out5(lin(fr, 9.5, 21.25))) * (1 + 0.05 * lin(fr, 21.25, END));
  const vA = sA(f + 0.5) - sA(f - 0.5);
  const vB = sB(f + 0.5) - sB(f - 0.5);
  const cutT = inout3(lin(f, 9.5, 11.5)); // a short dissolve hidden inside the blur
  // the zoom blur: copies at spreading sizes, copy k at 1/(k+1) strength, plus a real blur that follows the speed
  const stack = (s: number, v: number, op: number, k: number): React.CSSProperties => {
    const spread = Math.min(0.65, (Math.abs(v) / s) * 1.6);
    return {
      transform: `scale(${(s * (1 + (k * spread) / (copies - 1))).toFixed(4)})`,
      filter: `blur(${Math.min(8.6, (Math.abs(v) / s) * 12.9).toFixed(2)}px)`,
      opacity: k === 0 ? op : spread > 0.002 ? op / (k + 1) : 0,
    };
  };
  const ks = Array.from({ length: copies }, (_, k) => k);
  return (
    <div style={{ ...full, overflow: "hidden", background: "#000" }}>
      {f < 12 && ks.map((k) => <Plate key={k} shot={shot} style={{ transformOrigin: `${face.x}px ${face.y}px`, ...stack(sA(f), vA, f < 11.5 ? 1 : 0, k) }} />)}
      {f >= 9.5 && (
        <>
          <Img src={image} style={{ ...full, objectFit: "cover", filter: "blur(40px) brightness(0.5)", transform: `scale(${((1.2 * sB(f)) / base).toFixed(4)})`, opacity: cutT }} />
          {ks.map((k) => (
            <div key={k} style={{ ...full, display: "flex", alignItems: "center", justifyContent: "center", transformOrigin: "50% 50%", ...stack(sB(f), vB, cutT, k) }}>
              <Img src={image} style={{ width: W, height: H, objectFit: "cover", borderRadius: 26, boxShadow: k === 0 ? "0 30px 70px rgba(0,0,0,0.55)" : "none" }} />
            </div>
          ))}
        </>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- motion helpers
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth value noise, 0..1. */
export const vnoise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) + (hash(i + 1) - hash(i)) * u;
};
/** Card slam: lands at 1.08x, 1.02x, then 1.0 on the next two frames, with a 2 px settle. */
export const slam = (f: number, at: number) => {
  const d = f - at;
  if (d < 0) return { scale: 0, x: 0, y: 0, on: false };
  const scale = d < 1 ? 1.08 : d < 2 ? 1.02 : 1;
  const j = d < 2 ? 2 : 0;
  return { scale, x: Math.round((hash(at + Math.floor(d)) - 0.5) * 2 * j), y: Math.round((hash(at + 9 + Math.floor(d)) - 0.5) * 2 * j), on: true };
};
