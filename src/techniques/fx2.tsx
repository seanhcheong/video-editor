// The other 11 talking-head effects from jasonc00person/claude-video-effects (MIT), rebuilt in Remotion the same way as
// fx.tsx: the repo's layers, layouts and timings (24 fps "f" x 1.25), changed to our rules: no glows, no gradients,
// no overshoot, nothing over the face, our fonts and orange. Each effect sits in its own <Sequence>.

import React, { useMemo } from "react";
import { Img, useCurrentFrame } from "remotion";
import { COLOR, FONTS, STAGE } from "../style";
import { ChokeDefs, Cutout, H, Plate, RoomDim, W, full, headAt, headAvg, inout3, lin, mix, out3, out5, rng, type Shot } from "./fx";
import { slam, vnoise } from "./motion";

const ACCENT = COLOR.accent;
const INK = "#111111";
const PAPER = STAGE.paper;
const CREAM = "#F4F0E6";

/** The lowest the chin goes over the effect (composition px). */
const chinMax = (shot: Shot, frames: number, k = 0.55) => {
  let c = 0;
  for (let f = 0; f <= frames; f += 3) {
    const h = headAt(shot, f);
    c = Math.max(c, h.y + k * h.h);
  }
  return c;
};
const typed = (text: string, f: number, a: number, perChar: number) => text.slice(0, Math.max(0, Math.floor((f - a) / perChar)));
const Mark: React.FC<{ size?: number; color?: string }> = ({ size = 28, color = ACCENT }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flex: "none" }}>
    <path d="M12 1.5 L14.1 9.9 L22.5 12 L14.1 14.1 L12 22.5 L9.9 14.1 L1.5 12 L9.9 9.9 Z" fill={color} />
  </svg>
);
const Check: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// ================================================================ Headline Wall: notes slap onto the wall behind you
export type Note = { kind: "serif" | "hand" | "dark" | "big" | "strip" | "chat" | "tweet" | "torn"; text: string };

export const HeadlineWall: React.FC<{ shot: Shot; notes: Note[]; paper?: string; name?: string; handle?: string; max?: number }> = ({ shot, notes, paper = "THE DAILY FEED", name = "creator", handle = "@creator", max = 8 }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const chin = hd.y + 0.5 * hd.h;
    // where the person hides the wall: the head (an oval), the neck, everything below the chin
    const hidden = (x: number, y: number) => y > chin || ((x - hd.x) / (0.46 * hd.h)) ** 2 + ((y - hd.y) / (0.62 * hd.h)) ** 2 < 1;
    const size = (n: Note) => {
      const fs = { serif: 44, hand: 44, dark: 40, big: 58, strip: 38, chat: 36, tweet: 36, torn: 42 }[n.kind];
      const w = { serif: 400, hand: 330, dark: 380, big: 430, strip: 560, chat: 400, tweet: 450, torn: 390 }[n.kind];
      const cw = n.kind === "big" || n.kind === "dark" ? 0.58 : 0.47;
      const lines = n.kind === "strip" ? 1 : Math.ceil((n.text.length * fs * cw) / (w - 60));
      const extra = { serif: 54, hand: 20, dark: 20, big: 20, strip: 0, chat: 40, tweet: 70, torn: 30 }[n.kind];
      return { w, h: 56 + extra + lines * fs * 1.12, fs };
    };
    const r = rng(11);
    const placed: { x: number; y: number; w: number; h: number; fs: number; rot: number; n: Note; i: number; pin: boolean }[] = [];
    notes.slice(0, max).forEach((n, i) => {
      const s = size(n);
      let best: { x: number; y: number; score: number } | null = null;
      for (let k = 0; k < 90; k++) {
        const x = mix(-s.w * 0.08, W - s.w * 0.92, r());
        const y = mix(40, Math.max(60, chin - s.h * 0.4), r());
        let vis = 0;
        for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) vis += hidden(x + ((a + 0.5) / 5) * s.w, y + ((b + 0.5) / 5) * s.h) ? 0 : 1;
        vis /= 25;
        let ov = 0;
        for (const p of placed) ov += Math.max(0, Math.min(x + s.w, p.x + p.w) - Math.max(x, p.x)) * Math.max(0, Math.min(y + s.h, p.y + p.h) - Math.max(y, p.y));
        ov /= s.w * s.h;
        if (vis < 0.72 || ov > 0.14) continue;
        const near = Math.hypot(x + s.w / 2 - hd.x, y + s.h / 2 - (hd.top - 40)) / 1400;
        const score = vis * 2 - ov * 4 - near;
        if (!best || score > best.score) best = { x, y, score };
      }
      if (best) placed.push({ ...s, x: best.x, y: best.y, rot: (r() - 0.5) * 12, n, i, pin: r() > 0.55 });
    });
    // they slap on outward from just above the head
    const order = [...placed].sort((a, b) => Math.hypot(a.x + a.w / 2 - hd.x, a.y + a.h / 2 - hd.top) - Math.hypot(b.x + b.w / 2 - hd.x, b.y + b.h / 2 - hd.top));
    const step = Math.min(1.19, 20 / Math.max(1, order.length));
    return order.map((p, k) => ({ ...p, at: 1.25 + k * step }));
  }, [shot, notes, max]);

  const body = (p: (typeof g)[number]) => {
    const { n, fs } = p;
    const base: React.CSSProperties = { width: "100%", height: "100%", boxSizing: "border-box", padding: "28px 30px", boxShadow: "0 18px 40px rgba(0,0,0,0.45)" };
    switch (n.kind) {
      case "serif":
        return (
          <div style={{ ...base, background: CREAM }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 16, letterSpacing: "0.2em", color: "#555", borderBottom: "2px solid #222", paddingBottom: 8, marginBottom: 12 }}>{paper}</div>
            <div style={{ fontFamily: FONTS.serif, fontStyle: "italic", fontSize: fs, lineHeight: 1.04, color: INK }}>{n.text}</div>
          </div>
        );
      case "hand":
        return <div style={{ ...base, background: "#FBF3D5", fontFamily: FONTS.serif, fontStyle: "italic", fontSize: fs, lineHeight: 1.1, color: "#1E3A8A" }}>{n.text}</div>;
      case "dark":
        return <div style={{ ...base, background: INK, fontFamily: FONTS.sans, fontWeight: 800, fontSize: fs, lineHeight: 1.05, letterSpacing: "-0.03em", color: "#fff" }}>{n.text}</div>;
      case "big":
        return <div style={{ ...base, background: CREAM, fontFamily: FONTS.sans, fontWeight: 800, fontSize: fs, lineHeight: 0.98, letterSpacing: "-0.04em", textTransform: "uppercase", color: INK }}>{n.text}</div>;
      case "strip":
        return <div style={{ ...base, padding: "22px 26px", background: CREAM, fontFamily: FONTS.serif, fontStyle: "italic", fontSize: fs, whiteSpace: "nowrap", color: INK }}>{n.text}</div>;
      case "chat":
        return (
          <div style={{ ...base, background: "#fff", borderRadius: 30 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 16, letterSpacing: "0.12em", color: "#888", marginBottom: 8 }}>MESSAGE</div>
            <div style={{ fontFamily: FONTS.sans, fontWeight: 600, fontSize: fs, lineHeight: 1.15, letterSpacing: "-0.02em", color: INK }}>{n.text}</div>
          </div>
        );
      case "tweet":
        return (
          <div style={{ ...base, background: "#fff", borderRadius: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: "#ddd" }} />
              <div style={{ fontFamily: FONTS.sans, fontSize: 22, lineHeight: 1.1 }}>
                <div style={{ fontWeight: 700, color: INK }}>{name}</div>
                <div style={{ color: "#888" }}>{handle}</div>
              </div>
            </div>
            <div style={{ fontFamily: FONTS.sans, fontWeight: 500, fontSize: fs, lineHeight: 1.15, letterSpacing: "-0.02em", color: INK }}>{n.text}</div>
          </div>
        );
      default: // torn
        return (
          <div style={{ ...base, background: CREAM, paddingBottom: 46, clipPath: "polygon(0 0,100% 0,100% 88%,94% 93%,87% 89%,79% 95%,70% 90%,61% 96%,52% 91%,43% 97%,34% 90%,25% 95%,16% 89%,8% 94%,0 90%)", fontFamily: FONTS.serif, fontStyle: "italic", fontSize: fs, lineHeight: 1.06, color: INK }}>{n.text}</div>
        );
    }
  };

  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={0.28} dur={6} />
      {g.map((p, k) => {
        const t = out3(lin(f, p.at, p.at + 4));
        if (f < p.at) return null;
        const s = mix(1.35, 1, t) * (1 + 0.01 * lin(f, p.at + 4, 120));
        return (
          <div key={k} style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, transform: `rotate(${(p.rot + 7 * (1 - t)).toFixed(2)}deg) scale(${s.toFixed(4)})`, opacity: Math.min(1, t * 3) }}>
            {body(p)}
            {p.pin ? (
              <div style={{ position: "absolute", left: "50%", top: 10, width: 18, height: 18, marginLeft: -9, borderRadius: 9, background: ACCENT, boxShadow: "0 3px 5px rgba(0,0,0,0.4)" }} />
            ) : (
              <div style={{ position: "absolute", left: "50%", top: -14, width: 120, height: 34, marginLeft: -60, background: "rgba(236,230,214,0.82)", transform: "rotate(-3deg)" }} />
            )}
          </div>
        );
      })}
      <Cutout shot={shot} />
    </div>
  );
};

// ================================================================ Checklist: a dark card beside you ticks off the steps
export const Checklist: React.FC<{ shot: Shot; label: string; rows: string[]; ticks?: number[]; accent?: string }> = ({ shot, label, rows, ticks, accent = ACCENT }) => {
  const f = useCurrentFrame();
  const n = rows.length;
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const chin = chinMax(shot, 100) + 24;
    const cw = W * 0.8;
    const need = 40 + 34 + 18 + 8 + 22 + n * 66 + 30;
    const below = H * 0.8 - chin;
    const above = hd.minTop - 60;
    const useBelow = below >= above;
    const room = useBelow ? below : above;
    const s = Math.min(1, room / need);
    const top = useBelow ? chin : Math.max(40, hd.minTop - 30 - need * s);
    return { cw, s, top, left: (W - cw) / 2 };
  }, [shot, n]);
  const step = 22.5 / n;
  const tickAt = (i: number) => (ticks ? ticks[i] * 30 : 6.25 + i * step);
  const done = rows.filter((_, i) => f >= tickAt(i) + 1).length;
  const cardIn = out3(lin(f, 0, 3.75));
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <div style={{ position: "absolute", left: g.left, top: g.top, width: g.cw, transformOrigin: "50% 0", transform: `translateY(${((1 - cardIn) * 24).toFixed(1)}px) scale(${g.s.toFixed(4)})`, opacity: mix(0.5, 1, cardIn) }}>
        <div style={{ boxSizing: "border-box", width: "100%", padding: "40px 40px 30px", borderRadius: 30, background: "rgba(20,20,22,0.8)", backdropFilter: "blur(22px)", WebkitBackdropFilter: "blur(22px)", border: "1.5px solid rgba(255,255,255,0.16)", boxShadow: "0 28px 60px rgba(0,0,0,0.45)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONTS.mono, fontSize: 24, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)" }}>
            <span>{label}</span>
            <span style={{ color: "#fff" }}>
              {done} of {n}
            </span>
          </div>
          <div style={{ marginTop: 18, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${(rows.reduce((a, _, i) => a + out3(lin(f, tickAt(i), tickAt(i) + 5)), 0) / n) * 100}%`, background: accent }} />
          </div>
          <div style={{ marginTop: 22 }}>
            {rows.map((r, i) => {
              const at = tickAt(i);
              const type = lin(f, at - 3.75, at);
              const tk = out3(lin(f, at, at + 5));
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, height: 66, padding: "0 14px", margin: "0 -14px", borderRadius: 14, background: `rgba(255,255,255,${(0.06 * tk).toFixed(3)})` }}>
                  <div style={{ position: "relative", width: 38, height: 38, flex: "none", borderRadius: 19, border: "2.5px solid rgba(255,255,255,0.3)" }}>
                    <div style={{ position: "absolute", inset: -2.5, borderRadius: 19, background: accent, display: "flex", alignItems: "center", justifyContent: "center", opacity: tk, transform: `scale(${mix(0.5, 1, tk).toFixed(3)})` }}>
                      <Check size={22} />
                    </div>
                  </div>
                  <div style={{ position: "relative", flex: 1, height: 44, display: "flex", alignItems: "center" }}>
                    {type < 1 && <div style={{ position: "absolute", left: 0, height: 14, borderRadius: 7, width: `${Math.min(90, 10 + r.length * 2.4)}%`, background: "rgba(255,255,255,0.14)", opacity: 1 - type }} />}
                    <span style={{ position: "relative", fontFamily: FONTS.sans, fontWeight: 600, fontSize: 40, letterSpacing: "-0.02em", color: tk > 0.5 ? "#fff" : "rgba(255,255,255,0.75)", whiteSpace: "nowrap" }}>{r.slice(0, Math.round(type * r.length))}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ================================================================ Phone Mockup: a phone rises beside you, an approval lands in one tap
export type PhoneItem = { label: string; from: number; to: number; img?: string };

export const PhoneMockup: React.FC<{ shot: Shot; app?: string; message: string; recommendation: string; items: PhoneItem[]; button?: string; accent?: string }> = ({ shot, app = "Assistant", message, recommendation, items, button = "Approve", accent = ACCENT }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const faceL = hd.x - 0.42 * hd.h;
    const faceR = hd.x + 0.42 * hd.h;
    const left = faceL > W - faceR; // the phone goes on the roomier side
    // the shot pushes in 1.1x from the phone's edge (so they slide away from it); the phone shrinks to clear the face
    const edge = left ? 0 : W;
    const scaled = (x: number) => edge + (x - edge) * 1.1;
    const space = left ? scaled(faceL) - 44 - 40 : W - 44 - 40 - scaled(faceR);
    const pw = Math.max(300, Math.min(440, space));
    const ph = pw * 2.02;
    const px = left ? 44 : W - 44 - pw;
    const top = H * 0.9 - ph;
    const tx = 0;
    return { left, pw, ph, px, top, edge, tx, cy: hd.y };
  }, [shot]);
  const p = out3(lin(f, 0, 11.25));
  const push = out3(lin(f, 0, 12));
  const lean = mix(6, 2, p) * (g.left ? -1 : 1);
  const tap = lin(f, 17.5, 21.9);
  const pressed = tap > 0 && tap < 1 ? Math.sin(tap * Math.PI) : 0;
  const approved = f >= 20;
  const bars = out3(lin(f, 21.25, 32.5));
  const touchIn = out3(lin(f, 13, 17.5));
  const sharp = lin(f, 6.9, 13.75);
  return (
    <div style={{ ...full, overflow: "hidden", background: "#000" }}>
      <Plate shot={shot} style={{ transformOrigin: `${g.edge}px ${g.cy}px`, transform: `translateX(${(g.tx * push).toFixed(1)}px) scale(${mix(1, 1.1, push).toFixed(4)})` }} />
      <div style={{ position: "absolute", left: g.px, top: g.top, width: g.pw, height: g.ph, transformOrigin: "50% 100%", transform: `translateY(${((1 - p) * 0.5 * g.ph + 0).toFixed(1)}px) rotate(${lean.toFixed(2)}deg)` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 66, background: "#2a2a2d", boxShadow: "0 40px 80px rgba(0,0,0,0.55)", padding: 9, boxSizing: "border-box" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 58, background: "#000", padding: 12, boxSizing: "border-box" }}>
            <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 48, overflow: "hidden", background: PAPER }}>
              <div style={{ position: "absolute", left: "50%", top: 14, width: 120, height: 34, marginLeft: -60, borderRadius: 17, background: "#000" }} />
              <div style={{ display: "flex", justifyContent: "space-between", padding: "20px 34px 0", fontFamily: FONTS.sans, fontWeight: 700, fontSize: 20, color: INK }}>
                <span>9:41</span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 16 }}>5G</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "34px 28px 16px", borderBottom: `1px solid ${STAGE.line}` }}>
                <div style={{ width: 40, height: 40, borderRadius: 20, background: CREAM, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Mark size={22} color={accent} />
                </div>
                <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 24, color: INK }}>{app}</span>
              </div>
              <div style={{ padding: "18px 22px" }}>
                <div style={{ marginLeft: "auto", maxWidth: "80%", width: "fit-content", padding: "12px 16px", borderRadius: "20px 20px 6px 20px", background: INK, color: "#fff", fontFamily: FONTS.sans, fontSize: 20, lineHeight: 1.25, opacity: lin(f, 5, 8), transform: `translateY(${((1 - out3(lin(f, 5, 9))) * 10).toFixed(1)}px)` }}>{message}</div>
                <div style={{ marginTop: 16, padding: "18px 18px 16px", borderRadius: 22, background: "#fff", boxShadow: "0 6px 20px rgba(0,0,0,0.08)", opacity: lin(f, 6.9, 10), transform: `translateY(${((1 - out3(lin(f, 6.9, 11))) * 12).toFixed(1)}px)` }}>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 13, letterSpacing: "0.16em", color: "#888" }}>RECOMMENDATION</div>
                  <div style={{ marginTop: 8, fontFamily: FONTS.sans, fontWeight: 800, fontSize: 25, lineHeight: 1.12, letterSpacing: "-0.03em", color: INK, filter: `blur(${((1 - sharp) * 4).toFixed(2)}px)` }}>{recommendation}</div>
                  {items.slice(0, 3).map((it, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14 }}>
                      <div style={{ position: "relative", width: 48, height: 62, borderRadius: 8, overflow: "hidden", flex: "none", background: ["#D9D4C7", "#C9CED6", "#E4D2C3"][i] }}>
                        {it.img && <Img src={it.img} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                        {i === 2 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.6 * bars }} />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: FONTS.sans, fontWeight: 600, fontSize: 17, color: INK }}>{it.label}</div>
                        <div style={{ marginTop: 6, height: 8, borderRadius: 4, background: "#ECEAE4" }}>
                          <div style={{ height: "100%", borderRadius: 4, width: `${mix(it.from, it.to, bars) * 100}%`, background: i === 2 ? "#BDBBB5" : accent }} />
                        </div>
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 18, height: 54, borderRadius: 27, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: approved ? accent : INK, color: "#fff", fontFamily: FONTS.sans, fontWeight: 700, fontSize: 21, transform: `scale(${(1 - 0.04 * pressed).toFixed(4)})` }}>
                    {approved && <Check size={18} />}
                    {approved ? "Approved" : button}
                  </div>
                </div>
              </div>
              {/* the touch */}
              <div style={{ position: "absolute", left: "50%", bottom: 60, width: 74, height: 74, marginLeft: -37, borderRadius: 37, background: "rgba(40,40,40,0.28)", border: "2px solid rgba(255,255,255,0.7)", opacity: touchIn * (1 - lin(f, 24, 28)), transform: `translate(${((1 - touchIn) * 120).toFixed(1)}px, ${((1 - touchIn) * 160).toFixed(1)}px) scale(${(1 - 0.16 * pressed).toFixed(3)})` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ================================================================ Pullback Reveal: the camera pulls back, your shot is a video in an editing app
export const PullbackReveal: React.FC<{ shot: Shot; steps: string[]; file?: string; title?: string; accent?: string }> = ({ shot, steps, file = "talking-head_final.mp4", title = "Assistant", accent = ACCENT }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const VW = W * 0.62;
    const VH = (VW * 16) / 9;
    const VX = (W - VW) / 2;
    const VT = 360;
    const chin = VT + (chinMax(shot, 60) * VW) / W;
    return { VW, VH, VX, VT, chin };
  }, [shot]);
  const p = out3(lin(f, 1.25, 16.9));
  const r = { x: mix(0, g.VX, p), y: mix(0, g.VT, p), w: mix(W, g.VW, p), h: mix(H, g.VH, p) };
  const drift = 1 + 0.025 * lin(f, 16.9, 110);
  const FILL0 = 6.25;
  const FILL1 = 23.1;
  const fill = inout3(lin(f, FILL0, FILL1));
  const isDone = f >= FILL1;
  const doneP = out3(lin(f, FILL1, FILL1 + 2.5));
  const pop = slam(f, Math.ceil(FILL1));
  const pct = Math.round(fill * 100);
  const chrome = lin(p, 0.25, 0.7);
  return (
    <div style={{ ...full, overflow: "hidden", background: CREAM }}>
      <div style={{ ...full, transformOrigin: "50% 50%", transform: `scale(${drift.toFixed(4)})` }}>
        {/* window */}
        <div style={{ position: "absolute", left: g.VX - 16, top: g.VT - 62, width: g.VW + 32, height: g.VH + 78, borderRadius: 26, background: "#fff", boxShadow: "0 30px 70px rgba(0,0,0,0.18)", opacity: chrome }}>
          <div style={{ display: "flex", alignItems: "center", height: 62, padding: "0 22px" }}>
            {["#E2E0DA", "#E2E0DA", "#E2E0DA"].map((c, i) => <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: c, marginRight: 9 }} />)}
            <span style={{ flex: 1, textAlign: "center", marginRight: 69, fontFamily: FONTS.mono, fontSize: 20, color: "#777" }}>{file}</span>
          </div>
        </div>
        {/* the shot */}
        <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden", borderRadius: mix(0, 10, p) }}>
          <div style={{ width: W, height: H, transformOrigin: "0 0", transform: `scale(${(r.w / W).toFixed(5)})`, position: "relative" }}>
            <Plate shot={shot} />
          </div>
        </div>
        {/* render bar */}
        <div style={{ position: "absolute", left: g.VX, top: g.VT + g.VH + 52, width: g.VW, opacity: lin(f, 5, 9) }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONTS.mono, fontSize: 20, letterSpacing: "0.14em", color: "#666", marginBottom: 12 }}>
            <span>{isDone ? "DONE" : "RENDERING"}</span>
            <span>{pct}%</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 3, height: 54 }}>
            {Array.from({ length: 64 }, (_, i) => {
              const h = 0.25 + 0.75 * vnoise(i * 0.55 + 3);
              const on = i / 64 < fill;
              return <div key={i} style={{ flex: 1, height: `${h * 100}%`, borderRadius: 2, background: on ? (doneP > 0 ? ACCENT : INK) : "#DCD8CE" }} />;
            })}
          </div>
        </div>
        {/* counter */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", opacity: out3(lin(f, 4, 10)), transform: `translateY(${((1 - out3(lin(f, 4, 10))) * 30).toFixed(1)}px)` }}>
          <span style={{ display: "inline-block", fontFamily: FONTS.serif, fontStyle: "italic", fontSize: 190, lineHeight: 1, letterSpacing: "-0.03em", color: isDone ? accent : INK, transform: `scale(${pop.on ? pop.scale : 1})` }}>{pct}%</span>
        </div>
        {/* assistant panel, just under the chin */}
        <div style={{ position: "absolute", left: 40, top: g.chin + 24, width: 540, padding: "26px 28px", boxSizing: "border-box", borderRadius: 26, background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.2)", opacity: lin(f, 6.25, 10), transform: `translateX(${((1 - out3(lin(f, 6.25, 13.75))) * -60).toFixed(1)}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <Mark size={24} color={accent} />
            <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 26, color: INK }}>{title}</span>
          </div>
          {steps.map((s, i) => {
            const at = 11.25 + i * 3.75;
            const start = at - 3.75;
            const tk = out3(lin(f, at, at + 3));
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, height: 50, opacity: lin(f, start - 1, start + 1) }}>
                <div style={{ position: "relative", width: 30, height: 30, flex: "none" }}>
                  {tk < 1 && (
                    <svg width={30} height={30} viewBox="0 0 30 30" style={{ position: "absolute", transform: `rotate(${(f * 30) % 360}deg)`, opacity: 1 - tk }}>
                      <circle cx={15} cy={15} r={11} fill="none" stroke="#CFCBC1" strokeWidth={3} />
                      <circle cx={15} cy={15} r={11} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="18 60" strokeLinecap="round" />
                    </svg>
                  )}
                  <div style={{ position: "absolute", inset: 0, borderRadius: 15, background: accent, display: "flex", alignItems: "center", justifyContent: "center", opacity: tk, transform: `scale(${mix(0.5, 1, tk)})` }}>
                    <Check size={17} />
                  </div>
                </div>
                <span style={{ fontFamily: FONTS.sans, fontWeight: 500, fontSize: 27, color: tk > 0.5 ? INK : "#888", whiteSpace: "nowrap" }}>{s}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ================================================================ Glass Type: a big glass word swings in on the wall behind you
// The room shows through the letters (a blurred, brighter copy of the shot clipped to the word), with a thick edge.
// Kept: the swing, the edge, the see-through face, a thin white outline. Dropped: the rim light, gloss and light
// sweeps (glows and gradients).
export const GlassType: React.FC<{ shot: Shot; word: string; id?: string }> = ({ shot, word, id = "gt" }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const n = word.length;
    const ww0 = W * 0.86;
    let fs = Math.min(ww0 / (0.66 * n), H * 0.25 / 0.72, ((hd.minTop - 40) * 1.5) / 0.72);
    const ww = Math.min(ww0, fs * 0.66 * n);
    fs = Math.max(120, fs);
    const capH = fs * 0.72;
    const base = hd.minTop + capH / 3; // the lower third of the letters sits behind the top of the head
    const cx = Math.max(ww / 2 + 20, Math.min(W - ww / 2 - 20, hd.x));
    return { fs, ww, bh: fs * 1.25, left: cx - ww / 2, top: base - fs, base };
  }, [shot, word]);
  const p = out3(lin(f, 1.25, 12.5));
  const op = lin(f, 0.75, 5);
  const sh = lin(f, 5, 15);
  const text = (props: React.SVGProps<SVGTextElement>, k?: number) => (
    <text key={k} x={0} y={g.fs} textLength={g.ww} lengthAdjust="spacingAndGlyphs" fontFamily={FONTS.sans} fontWeight={800} fontSize={g.fs} {...props}>
      {word}
    </text>
  );
  const box: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: g.ww, height: g.bh, overflow: "visible" };
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={0.18} dur={8} />
      <div style={{ position: "absolute", left: g.left, top: g.top, width: g.ww, height: g.bh, perspective: 1600, opacity: op }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 70%", transform: `rotateY(${(62 * (1 - p)).toFixed(2)}deg) rotateX(${(28 * (1 - p)).toFixed(2)}deg)` }}>
          <svg style={{ ...box, filter: "blur(16px)", opacity: 0.45 * sh, transform: "translate(18px, 26px)" }}>{text({ fill: "#000" })}</svg>
          <svg style={box}>{Array.from({ length: 12 }, (_, k) => text({ fill: `rgb(${70 + k * 9},${72 + k * 9},${78 + k * 9})`, transform: `translate(${((12 - k) * 1.1).toFixed(1)}, ${((12 - k) * 1.5).toFixed(1)})`, opacity: 0.9 }, k))}</svg>
          <svg width={0} height={0} style={{ position: "absolute" }}>
            <defs>
              <clipPath id={`${id}-clip`}>{text({})}</clipPath>
            </defs>
          </svg>
          <div style={{ ...box, clipPath: `url(#${id}-clip)`, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: -g.left, top: -g.top, width: W, height: H }}>
              <Plate shot={shot} style={{ transform: "scale(1.16)", filter: "blur(10px) brightness(1.35) saturate(0.9)" }} />
            </div>
            <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.14)" }} />
          </div>
          <svg style={box}>{text({ fill: "none", stroke: "rgba(255,255,255,0.85)", strokeWidth: 2.5 })}</svg>
        </div>
      </div>
      <Cutout shot={shot} />
    </div>
  );
};

// ================================================================ Chart Grow: a line chart draws itself on the wall behind you
export const ChartGrow: React.FC<{ shot: Shot; labels: string[]; values: number[]; pill: string; color?: string; start?: number }> = ({ shot, labels, values, pill, color = ACCENT, start = 0.5 }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const floor = H * start;
    const top = Math.max(250, hd.minTop - 70);
    const x0 = 80;
    const x1 = W - 80;
    const mx = Math.max(...values);
    const mn = Math.min(...values);
    const pts = values.map((v, i) => [x0 + ((x1 - x0) * i) / (values.length - 1), floor - ((v - mn) / Math.max(1e-6, mx - mn)) * (floor - top)] as [number, number]);
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const len = seg.reduce((a, b) => a + b, 0);
    const cum = [0];
    seg.forEach((s) => cum.push(cum[cum.length - 1] + s));
    return { pts, len, cum, floor, top, x0, x1 };
  }, [shot, values, start]);
  const draw = inout3(lin(f, 1.25, 17.5));
  const at = draw * g.len;
  let lead = g.pts[0];
  for (let i = 1; i < g.pts.length; i++) {
    if (at <= g.cum[i]) {
      const t = (at - g.cum[i - 1]) / Math.max(1e-6, g.cum[i] - g.cum[i - 1]);
      lead = [mix(g.pts[i - 1][0], g.pts[i][0], t), mix(g.pts[i - 1][1], g.pts[i][1], t)];
      break;
    }
    lead = g.pts[i];
  }
  const d = g.pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const peak = g.pts[g.pts.length - 1];
  const pp = out3(lin(f, 12.5, 18.75));
  const ring = f > 17.5 ? ((f - 17.5) % 30) / 30 : -1;
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <Plate shot={shot} />
      <RoomDim amount={0.32} dur={6} />
      <svg style={{ ...full }} width={W} height={H}>
        {[0, 1, 2, 3].map((k) => {
          const y = mix(g.top, g.floor, k / 3);
          return <line key={k} x1={g.x0} x2={g.x1} y1={y} y2={y} stroke="rgba(255,255,255,0.18)" strokeWidth={2} opacity={lin(f, 0, 5)} />;
        })}
        <path d={d} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={g.len} strokeDashoffset={g.len - at} />
        {g.pts.map((p, i) => {
          const s = out3(lin(at, g.cum[i] - 1, g.cum[i] + 40));
          return <circle key={i} cx={p[0]} cy={p[1]} r={11 * s} fill="#fff" stroke={color} strokeWidth={5 * s} />;
        })}
        {draw > 0 && draw < 1 && <circle cx={lead[0]} cy={lead[1]} r={10} fill="#fff" />}
        {ring >= 0 && <circle cx={peak[0]} cy={peak[1]} r={14 + ring * 60} fill="none" stroke={color} strokeWidth={4} opacity={0.8 * (1 - ring)} />}
      </svg>
      {labels.map((l, i) => {
        const t = out3(lin(f, 0.4 + i * 0.9, 0.4 + i * 0.9 + 6));
        return (
          <div key={i} style={{ position: "absolute", left: g.pts[i][0] - 60, width: 120, top: 120, textAlign: "center", fontFamily: FONTS.mono, fontSize: 24, letterSpacing: "0.12em", color: "rgba(255,255,255,0.85)", opacity: t, transform: `translateY(${((1 - t) * 16).toFixed(1)}px)` }}>{l}</div>
        );
      })}
      <div style={{ position: "absolute", right: W - peak[0] + 26, top: peak[1] - 120, opacity: pp, transformOrigin: "100% 100%", transform: `scale(${mix(0.6, 1, pp).toFixed(3)}) rotate(${mix(-9, -3, pp).toFixed(2)}deg)` }}>
        <span style={{ display: "inline-block", padding: "14px 26px 12px", borderRadius: 40, background: color, color: "#fff", fontFamily: FONTS.sans, fontWeight: 800, fontSize: 56, letterSpacing: "-0.03em", boxShadow: "0 14px 30px rgba(0,0,0,0.35)" }}>{pill}</span>
      </div>
      <Cutout shot={shot} />
    </div>
  );
};

// ================================================================ Vertigo: a dolly zoom; you stay the same size while the room lunges in
// `room` is the empty room from the same camera spot: a real photo is best; tools/matte/cleanplate.py makes one from
// the footage. The repo's dark vignette is replaced by a solid room dim (no gradients).
export const Vertigo: React.FC<{ shot: Shot; room: string }> = ({ shot, room }) => {
  const f = useCurrentFrame();
  const c = useMemo(() => headAvg(shot, 30), [shot]);
  const s = (fr: number) => mix(1, 1.62, out3(lin(fr, 0, 22.5))) + 0.1 * lin(fr, 22.5, 110);
  const v = Math.abs(s(f) - s(f - 0.8));
  const on = v > 0.004 ? Math.min(1, v * 25) : 0;
  const blur = Math.min(6, v * 70);
  const layer = (fr: number, op: number, k: number) => (
    <Img key={k} src={room} style={{ ...full, objectFit: "cover", transformOrigin: `${c.x}px ${c.y}px`, transform: `scale(${s(fr).toFixed(4)})`, filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined, opacity: op }} />
  );
  return (
    <div style={{ ...full, overflow: "hidden", background: "#000" }}>
      <Plate shot={shot} />
      {layer(f, 1, 0)}
      {on > 0 && layer(f - 0.4, 0.3 * on, 1)}
      {on > 0 && layer(f - 0.8, 0.16 * on, 2)}
      <RoomDim amount={0.3} dur={17.5} />
      <Cutout shot={shot} />
    </div>
  );
};

// ================================================================ Green Screen: your room keys out and you're standing in front of an app
export const GreenScreen: React.FC<{ shot: Shot; headline: string; tasks: string[]; message: string; app?: string; accent?: string }> = ({ shot, headline, tasks, message, app = "Focus", accent = ACCENT }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const appTop = 90;
    const appH = 760;
    const drop = Math.max(0, appTop + appH + 30 - hd.minTop); // they slide down (never shrink) until the hair clears the app
    return { appTop, appH, drop };
  }, [shot]);
  const key = lin(f, 1.4, 2.0); // the key is instant
  const world = lin(f, 1.5, 3);
  const slide = out3(lin(f, 1.9, 10));
  const appIn = out3(lin(f, 1.9, 10));
  const secs = Math.max(0, 25 * 60 - Math.floor(f / 30));
  const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const msg = typed(message, f, 11.25, (42.5 - 11.25) / message.length);
  return (
    <div style={{ ...full, overflow: "hidden", background: PAPER }}>
      <Plate shot={shot} style={{ opacity: 1 - key }} />
      <div style={{ ...full, background: PAPER, opacity: world }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: g.appTop, height: g.appH, borderRadius: 30, background: "#fff", boxShadow: "0 30px 70px rgba(0,0,0,0.12)", padding: "26px 34px", boxSizing: "border-box", opacity: appIn, transform: `translateY(${((1 - appIn) * 40).toFixed(1)}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: "#E2E0DA" }} />)}
            <div style={{ flex: 1 }} />
            <Mark size={24} color={accent} />
            <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 24, color: INK }}>{app}</span>
          </div>
          <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "space-between", height: 70, padding: "0 26px", borderRadius: 18, background: INK, color: "#fff" }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 20, letterSpacing: "0.18em" }}>FOCUS SESSION</span>
            <span style={{ fontFamily: FONTS.mono, fontSize: 34 }}>{clock}</span>
          </div>
          <div style={{ marginTop: 28, fontFamily: FONTS.serif, fontStyle: "italic", fontSize: 76, lineHeight: 1, letterSpacing: "-0.02em", color: INK, opacity: lin(f, 5, 10) }}>{headline}</div>
          <div style={{ marginTop: 24 }}>
            {tasks.slice(0, 3).map((t, i) => {
              const ti = out3(lin(f, 6.25 + i * 1.9, 6.25 + i * 1.9 + 6));
              const cur = i === 0;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, height: 66, padding: "0 20px", marginBottom: 8, borderRadius: 14, background: cur ? "#fff" : "transparent", border: cur ? `2px solid ${INK}` : "2px solid transparent", opacity: ti, transform: `translateX(${((1 - ti) * 30).toFixed(1)}px)` }}>
                  <span style={{ flex: 1, fontFamily: FONTS.sans, fontWeight: cur ? 700 : 500, fontSize: 30, color: cur ? INK : "#AAA" }}>{t}</span>
                  {cur ? (
                    <span style={{ fontFamily: FONTS.mono, fontSize: 18, letterSpacing: "0.14em", color: "#fff", background: accent, padding: "6px 10px 5px" }}>NOW</span>
                  ) : (
                    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#BBB" strokeWidth={2.4}>
                      <rect x={5} y={11} width={14} height={10} rx={2} />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 34, right: 34, bottom: 26, height: 66, borderRadius: 33, border: "2px solid #E2E0DA", display: "flex", alignItems: "center", padding: "0 10px 0 26px", opacity: lin(f, 9, 12) }}>
            <span style={{ flex: 1, fontFamily: FONTS.sans, fontSize: 26, color: INK, whiteSpace: "nowrap", overflow: "hidden" }}>
              {msg}
              <span style={{ opacity: Math.floor(f / 8) % 2 ? 0 : 1 }}>|</span>
            </span>
            <div style={{ width: 48, height: 48, borderRadius: 24, background: accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <Cutout shot={shot} style={{ transform: `translateY(${(g.drop * slide).toFixed(1)}px)` }} />
    </div>
  );
};

// ================================================================ UI World: an AI app drops in, you stand in front of it, your clips fall in
export const UIWorld: React.FC<{ shot: Shot; images: string[]; command: string; name?: string; tag?: string; accent?: string }> = ({ shot, images, command, name = "Assistant", tag = "RAW CLIPS", accent = ACCENT }) => {
  const f = useCurrentFrame();
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const appTop = 80;
    const appH = 600;
    const drop = Math.max(0, appTop + appH + 30 - hd.minTop);
    return { appTop, appH, drop, panel: H * 0.66 };
  }, [shot]);
  const slide = out3(lin(f, 0, 7.5));
  const panelY = mix(-g.panel, 0, slide);
  const clips = images.slice(0, 5);
  const cmd = typed(command, f, 20.6, 0.69);
  const sent = cmd.length >= command.length;
  const tg = out3(lin(f, 16.9, 21.25));
  return (
    <div style={{ ...full, overflow: "hidden", background: PAPER }}>
      <Plate shot={shot} style={{ transform: `translateY(${(g.drop * slide).toFixed(1)}px)` }} />
      <div style={{ position: "absolute", left: 0, top: panelY, width: W, height: g.panel + g.drop * slide, background: PAPER }}>
        <div style={{ position: "absolute", left: 50, right: 50, top: g.appTop, height: g.appH, borderRadius: 30, background: "#fff", boxShadow: "0 30px 70px rgba(0,0,0,0.12)", padding: "26px 30px", boxSizing: "border-box", opacity: lin(f, 0, 5) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Mark size={26} color={accent} />
            <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 26, color: INK }}>{name}</span>
          </div>
          <div style={{ position: "relative", marginTop: 22, height: 360, borderRadius: 20, border: "3px dashed #D8D4CA", opacity: lin(f, 6.25, 10) }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 26, textAlign: "center", fontFamily: FONTS.mono, fontSize: 18, letterSpacing: "0.16em", color: "#AAA", opacity: clips.length ? 1 - lin(f, 4, 8) : 1 }}>DROP CLIPS HERE</div>
          </div>
          {clips.map((src, i) => {
            const at = 3.75 + i * 2;
            const t = out3(lin(f, at, at + 6.25));
            const cw = 150;
            const x = 40 + i * ((W - 100 - 60 - 80 - cw) / 4);
            return (
              <div key={i} style={{ position: "absolute", left: x, top: 118, width: cw, height: (cw * 16) / 9 * 0.95, borderRadius: 14, overflow: "hidden", border: "4px solid #fff", boxShadow: "0 10px 24px rgba(0,0,0,0.22)", opacity: f < at ? 0 : 1, transform: `translateY(${((1 - t) * -700).toFixed(1)}px) rotate(${((i % 2 ? 1 : -1) * (2 + i)).toFixed(1)}deg)` }}>
                <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            );
          })}
          <div style={{ position: "absolute", right: 60, top: 98, opacity: tg, transform: `scale(${mix(0.6, 1, tg).toFixed(3)}) rotate(4deg)` }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 24, letterSpacing: "0.16em", color: "#fff", background: accent, padding: "9px 15px 8px" }}>{tag}</span>
          </div>
          <div style={{ position: "absolute", left: 30, right: 30, bottom: 26, height: 70, borderRadius: 35, border: "2px solid #E2E0DA", display: "flex", alignItems: "center", padding: "0 10px 0 26px" }}>
            <span style={{ flex: 1, fontFamily: FONTS.mono, fontSize: 26, color: INK, whiteSpace: "nowrap", overflow: "hidden" }}>
              {cmd}
              <span style={{ opacity: Math.floor(f / 8) % 2 ? 0 : 1 }}>|</span>
            </span>
            <div style={{ width: 50, height: 50, borderRadius: 25, background: accent, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${sent ? 1 + 0.05 * Math.sin(f * 0.4) : 1})` }}>
              <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <Cutout shot={shot} style={{ transform: `translateY(${(g.drop * slide).toFixed(1)}px)` }} />
    </div>
  );
};

// ================================================================ Paper Cut: you become a paper cut-out on notebook paper, letters stamp in
export const PaperCut: React.FC<{ shot: Shot; word: string; id?: string; accent?: string }> = ({ shot, word, id = "pc", accent = ACCENT }) => {
  const f = useCurrentFrame();
  const two = Math.floor(f / 2); // stop motion: everything changes on 2s
  const g = useMemo(() => {
    const hd = headAvg(shot);
    const chars = [...word];
    const room = hd.minTop - 70;
    const bw = Math.min(200, (W * 0.84) / chars.length, room * 0.85);
    const r = rng(5);
    const styles = chars.map((_, i) => ({ rot: (r() - 0.5) * 12, dy: (r() - 0.5) * 24, kind: i % 4 }));
    return { hd, bw, top: Math.max(40, (room - bw) / 2 + 30), styles, chars };
  }, [shot, word]);
  const jr = rng(two * 7 + 1);
  const jx = (jr() - 0.5) * 6;
  const jy = (jr() - 0.5) * 6;
  const jrot = (jr() - 0.5) * 1.2;
  const step = Math.min(3.1, 14 / g.chars.length);
  const letterStyle = (k: number): React.CSSProperties =>
    [
      { background: INK, color: "#fff", fontFamily: FONTS.sans, fontWeight: 800 },
      { background: accent, color: "#fff", fontFamily: FONTS.serif, fontStyle: "italic" },
      { background: "#fff", color: INK, fontFamily: FONTS.mono, fontWeight: 700 },
      { background: "#E9DCC0", color: INK, fontFamily: FONTS.serif },
    ][k];
  const totalW = g.bw * g.chars.length * 1.04;
  const wl = (W - totalW) / 2;
  const pen = lin(f, 13.75, 23.75);
  const rx = totalW / 2 + 50;
  const ry = g.bw / 2 + 50;
  const cx = W / 2;
  const cy = g.top + g.bw / 2;
  const circle = Array.from({ length: 41 }, (_, i) => {
    const a = -2.6 + (i / 40) * Math.PI * 2.15;
    const wob = 1 + 0.04 * Math.sin(i * 1.7);
    return `${i ? "L" : "M"}${(cx + Math.cos(a) * rx * wob).toFixed(1)} ${(cy + Math.sin(a) * ry * wob).toFixed(1)}`;
  }).join(" ");
  const doodle = two % 3;
  return (
    <div style={{ ...full, overflow: "hidden", background: "#FBFAF5" }}>
      <svg style={full} width={W} height={H}>
        <defs>
          <pattern id={`${id}-grid`} width={48} height={48} patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="rgba(30,60,120,0.12)" strokeWidth={2} />
          </pattern>
          <filter id={`${id}-border`} x="-5%" y="-5%" width="110%" height="110%">
            <feMorphology in="SourceAlpha" operator="dilate" radius={14} result="d" />
            <feTurbulence type="fractalNoise" baseFrequency={0.05} numOctaves={2} seed={two % 4} result="n" />
            <feDisplacementMap in="d" in2="n" scale={9} xChannelSelector="R" yChannelSelector="G" result="dd" />
            <feFlood floodColor="#fff" result="w" />
            <feComposite in="w" in2="dd" operator="in" result="white" />
            <feGaussianBlur in="dd" stdDeviation={5} result="sb" />
            <feOffset in="sb" dx={9} dy={12} result="so" />
            <feFlood floodColor="#000" floodOpacity={0.28} result="k" />
            <feComposite in="k" in2="so" operator="in" result="shadow" />
            <feMerge>
              <feMergeNode in="shadow" />
              <feMergeNode in="white" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}-grid)`} />
        <line x1={110} x2={110} y1={0} y2={H} stroke="rgba(255,90,31,0.35)" strokeWidth={3} />
        {/* collage behind: hatching, a torn orange scrap, a kraft strip, a doodle (on 2s) */}
        <g opacity={0.55} transform={`translate(${W - 330} ${H * 0.36})`}>
          {Array.from({ length: 14 }, (_, i) => <line key={i} x1={i * 20} y1={0} x2={i * 20 - 60} y2={170} stroke={INK} strokeWidth={3} />)}
        </g>
        <polygon points={`40,${H * 0.33} 330,${H * 0.31} 345,${H * 0.47} 300,${H * 0.46} 270,${H * 0.49} 60,${H * 0.48}`} fill={accent} opacity={0.85} transform={`rotate(${-4 + jrot} 200 ${H * 0.4})`} />
        <rect x={W - 420} y={H * 0.28} width={380} height={86} fill="#C9A77C" transform={`rotate(${6 + jrot} ${W - 230} ${H * 0.3})`} />
        <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" transform={`translate(${W - 230} ${H * 0.5})`}>
          {doodle === 0 && <path d="M0 0 C30 -40 60 40 90 0 S150 -30 170 10" />}
          {doodle === 1 && <path d="M2 4 C32 -36 58 44 92 2 S148 -26 168 12" />}
          {doodle === 2 && <path d="M-2 2 C28 -42 62 38 88 -2 S152 -32 172 8" />}
        </g>
      </svg>
      <div style={{ ...full, filter: `url(#${id}-border)`, transform: `translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px) rotate(${jrot.toFixed(2)}deg)` }}>
        <ChokeDefs r={3} />
        {shot.matte && <Img src={shot.matte(shot.from + two * 2)} style={{ ...full, filter: "url(#fx-choke-3)" }} />}
      </div>
      {g.chars.map((ch, i) => {
        const at = 1.25 + i * step;
        if (ch === " " || f < at) return null;
        const t = out5(lin(f, at, at + 3.75));
        const st = g.styles[i];
        return (
          <div key={i} style={{ position: "absolute", left: wl + i * g.bw * 1.04, top: g.top + st.dy, width: g.bw, height: g.bw, display: "flex", alignItems: "center", justifyContent: "center", fontSize: g.bw * 0.78, lineHeight: 1, boxShadow: "0 8px 16px rgba(0,0,0,0.25)", transform: `scale(${mix(2, 1, t).toFixed(3)}) rotate(${(st.rot + 10 * (1 - t)).toFixed(2)}deg)`, ...letterStyle(st.kind) }}>
            {ch}
          </div>
        );
      })}
      <svg style={full} width={W} height={H}>
        <path d={circle} fill="none" stroke={accent} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pen} />
      </svg>
    </div>
  );
};

// ================================================================ Doodle Boil: a chalk line traces round you and wobbles like hand-drawn animation
const DOODLES: Record<string, string> = {
  heart: "M50 82 C20 60 8 42 18 28 C28 14 46 20 50 34 C54 20 72 14 82 28 C92 42 80 60 50 82 Z",
  star: "M50 8 L61 37 L92 39 L68 58 L76 90 L50 72 L24 90 L32 58 L8 39 L39 37 Z",
  clapper: "M12 42 H88 V88 H12 Z M12 42 L16 20 L86 10 L88 32 Z M30 17 L40 37 M52 14 L62 34 M72 11 L80 30",
  sparkle: "M50 10 L56 44 L90 50 L56 56 L50 90 L44 56 L10 50 L44 44 Z",
};
export const DoodleBoil: React.FC<{ shot: Shot; id?: string; color?: string; doodles?: string[] }> = ({ shot, id = "db", color = "#fff", doodles = ["heart", "clapper", "star"] }) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2); // the boil: a fresh wobble every 2 frames
  const hd = useMemo(() => headAvg(shot), [shot]);
  const sz = Math.min(230, Math.max(150, hd.h * 0.32));
  const spots: [number, number, number][] = [
    [hd.x - hd.h * 0.62 - sz / 2, hd.minTop - sz * 0.35, 0.6], // heart, upper left
    [hd.x + hd.h * 0.5, hd.minTop + hd.h * 0.12, 2.5], // clapper, beside the head
    [hd.x + hd.h * 0.18, hd.minTop - sz * 0.95, 6.25], // star, above
  ].map(([x, y, at]) => [Math.max(20, Math.min(W - sz - 20, x)), Math.max(30, y), at]);
  const sparkles: [number, number, number][] = [
    [hd.x - hd.h * 0.2, hd.minTop - sz * 0.6, 8.75],
    [hd.x - hd.h * 0.75, hd.minTop + hd.h * 0.35, 10],
    [hd.x + hd.h * 0.75, hd.minTop - sz * 0.25, 12.5],
  ];
  // the outline draws on round the head: from bottom left, over the top, down the right
  const pd = lin(f, 0.4, 10);
  const a1 = 135 + 270 * pd;
  const R = 3000;
  const poly = [`${hd.x}px ${hd.y}px`];
  for (let a = 135; a <= a1; a += 6) poly.push(`${(hd.x + Math.cos((a * Math.PI) / 180) * R).toFixed(0)}px ${(hd.y + Math.sin((a * Math.PI) / 180) * R).toFixed(0)}px`);
  poly.push(`${(hd.x + Math.cos((a1 * Math.PI) / 180) * R).toFixed(0)}px ${(hd.y + Math.sin((a1 * Math.PI) / 180) * R).toFixed(0)}px`);
  const doodleSvg = (name: string, x: number, y: number, at: number, k: number, size = sz) => {
    const p = out3(lin(f, at, at + 7.5));
    if (p <= 0) return null;
    return (
      <svg key={k} width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", left: x, top: y, overflow: "visible", filter: `url(#${id}-wob)` }}>
        <path d={DOODLES[name]} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </svg>
    );
  };
  return (
    <div style={{ ...full, overflow: "hidden" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={`${id}-wob`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency={0.04} numOctaves={2} seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={6} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={`${id}-line`} x="-5%" y="-5%" width="110%" height="110%">
          <feMorphology in="SourceAlpha" operator="dilate" radius={24} result="o" />
          <feMorphology in="SourceAlpha" operator="dilate" radius={17} result="i" />
          <feComposite in="o" in2="i" operator="out" result="band" />
          <feMorphology in="SourceAlpha" operator="dilate" radius={36} result="o2" />
          <feMorphology in="SourceAlpha" operator="dilate" radius={33} result="i2" />
          <feComposite in="o2" in2="i2" operator="out" result="band2" />
          <feMerge result="bands">
            <feMergeNode in="band" />
            <feMergeNode in="band2" />
          </feMerge>
          <feTurbulence type="fractalNoise" baseFrequency={0.016} numOctaves={2} seed={seed} result="n" />
          <feDisplacementMap in="bands" in2="n" scale={16} xChannelSelector="R" yChannelSelector="G" result="wob" />
          <feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={1} seed={seed + 50} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.6 1.55" result="chalk" />
          <feComposite in="wob" in2="chalk" operator="in" result="line" />
          <feFlood floodColor={color} result="c" />
          <feComposite in="c" in2="line" operator="in" result="coloured" />
          <feGaussianBlur in="wob" stdDeviation={3} result="sb" />
          <feOffset in="sb" dx={3} dy={5} result="so" />
          <feFlood floodColor="#000" floodOpacity={0.35} result="k" />
          <feComposite in="k" in2="so" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="coloured" />
          </feMerge>
        </filter>
      </svg>
      <Plate shot={shot} />
      {doodles.slice(0, 3).map((d, i) => doodleSvg(d, spots[i][0], spots[i][1], spots[i][2], i))}
      {sparkles.map(([x, y, at], i) => {
        const pulse = [0.85, 1.05, 0.95][(seed + i) % 3];
        return (
          <div key={`s${i}`} style={{ position: "absolute", left: x, top: y, transform: `scale(${pulse})` }}>
            {doodleSvg("sparkle", 0, 0, at, 10 + i, sz * 0.4)}
          </div>
        );
      })}
      <Cutout shot={shot} />
      {shot.matte && (
        <div style={{ ...full, clipPath: pd < 1 ? `polygon(${poly.join(",")})` : undefined }}>
          <Img src={shot.matte(shot.from + f)} style={{ ...full, filter: `url(#${id}-line)` }} />
        </div>
      )}
    </div>
  );
};
