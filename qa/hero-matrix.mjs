#!/usr/bin/env node
/**
 * hero-matrix.mjs — landing-page hero layout audit (organ film position/size + copy overlap).
 *
 * Usage (with the preview server running, e.g. on :3005):
 *   BASE=http://localhost:3005 LABEL=after node qa/hero-matrix.mjs
 *   BASE=http://localhost:3005 ONLY=1440x900 LABEL=quick node qa/hero-matrix.mjs
 *
 * Env:
 *   BASE    site origin (default http://localhost:3005)
 *   LABEL   run label used in screenshot + results filenames (default "run")
 *   ONLY    optional substring filter on context name, e.g. ONLY=1440x900 (debugging)
 *   CHROME_PATH optional Chrome executable override
 *
 * Output:
 *   stdout: one line per context  ->  DATA ${w}x${h} ${json}   (reduced-motion line carries "reduced":true)
 *           final line            ->  SUMMARY ${LABEL} ${json counts}
 *   stderr: progress / warnings (so stdout stays machine-parseable)
 *   files : <script dir>/hero-${LABEL}-${w}x${h}.jpg
 *           <script dir>/hero-${LABEL}-1440x900-reduced.jpg
 *           <script dir>/hero-${LABEL}-matrix.jsonl   (one JSON object per DATA line)
 *           <script dir>/hero-${LABEL}-summary.json
 *
 * Conventions inside the DATA json:
 *   - named rects: {x, y, w, h, right, bottom} in page coordinates, 1 decimal
 *   - glyph rects: [x, y, w, h] tight text-line boxes from Range.getClientRects() over text nodes
 *   - visual.paintedCore is an ESTIMATE of the fully-opaque (mask alpha = 1) region of the
 *     clipped .hero-visual container, derived from the computed CSS mask. The faded mask edges
 *     still paint faint pixels out to the full container rect, so copyGapToVisual is conservative.
 *   - missing elements produce null rects (never a crash).
 */
import { chromium } from "playwright-core";
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.BASE || 'http://localhost:3005').replace(/\/+$/, '');
const LABEL = process.env.LABEL || 'run';
const ONLY = process.env.ONLY || '';
const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const AUDIT_DIR = path.dirname(fileURLToPath(import.meta.url));

const MATRIX = [
  // desktop
  { group: 'desktop', name: 'desktop-2560x1440', w: 2560, h: 1440 },
  { group: 'desktop', name: 'desktop-1920x1080', w: 1920, h: 1080 },
  { group: 'desktop', name: 'desktop-1440x900', w: 1440, h: 900 },
  { group: 'desktop', name: 'desktop-1366x768', w: 1366, h: 768 },
  { group: 'desktop', name: 'desktop-1280x720', w: 1280, h: 720 },
  { group: 'desktop', name: 'desktop-1024x768', w: 1024, h: 768 },
  // tablet
  { group: 'tablet', name: 'tablet-900x1200', w: 900, h: 1200 },
  { group: 'tablet', name: 'tablet-820x1180', w: 820, h: 1180 },
  { group: 'tablet', name: 'tablet-768x1024', w: 768, h: 1024 },
  // mobile
  { group: 'mobile', name: 'mobile-430x932', w: 430, h: 932 },
  { group: 'mobile', name: 'mobile-390x844', w: 390, h: 844 },
  { group: 'mobile', name: 'mobile-375x667', w: 375, h: 667 },
  { group: 'mobile', name: 'mobile-360x640', w: 360, h: 640 },
  { group: 'mobile', name: 'mobile-320x568', w: 320, h: 568 },
  // reduced motion
  { group: 'desktop', name: 'desktop-1440x900-reduced', w: 1440, h: 900, reduced: true },
].filter((s) => !ONLY || s.name.includes(ONLY));

const LAUNCH_ARGS = ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'];
const HERO_MEDIA_RE = /\/(hero-loop\.mp4|hero-poster\.jpg)(?:[?#]|$)/;

/* ------------------------------------------------------------------ *
 * In-page audit. Must be fully self-contained (serialized by Playwright).
 * ------------------------------------------------------------------ */
function collectPageAudit() {
  const EPS = 0.5;
  const R = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10 || 0);
  const R3 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 1000) / 1000 || 0);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sx = window.scrollX;
  const sy = window.scrollY;

  const q = (sel, root = document) => {
    try { return root.querySelector(sel); } catch { return null; }
  };
  const qa = (sel, root = document) => {
    try { return Array.from(root.querySelectorAll(sel)); } catch { return []; }
  };

  // ---- geometry helpers (page coordinates) ----
  const rawRect = (el) => {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    let r;
    try { r = el.getBoundingClientRect(); } catch { return null; }
    if (!(r.width > EPS && r.height > EPS)) return null;
    const left = r.left + sx, top = r.top + sy;
    return { left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height };
  };
  const fmtRect = (r) =>
    r ? { x: R(r.left), y: R(r.top), w: R(r.width), h: R(r.height), right: R(r.right), bottom: R(r.bottom) } : null;
  const fmtGlyph = (r) => [R(r.left), R(r.top), R(r.width), R(r.height)];
  const union = (rects) => {
    const rs = (rects || []).filter(Boolean);
    if (!rs.length) return null;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const r of rs) {
      if (r.left < left) left = r.left;
      if (r.top < top) top = r.top;
      if (r.right > right) right = r.right;
      if (r.bottom > bottom) bottom = r.bottom;
    }
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };
  const intersects = (a, b) =>
    !!(a && b && a.left < b.right - EPS && a.right > b.left + EPS && a.top < b.bottom - EPS && a.bottom > b.top + EPS);
  const anyIntersects = (rects, b) => (rects || []).some((r) => intersects(r, b));
  const intersectRect = (a, b) => {
    if (!a || !b) return a || b || null;
    const left = Math.max(a.left, b.left), top = Math.max(a.top, b.top);
    const right = Math.min(a.right, b.right), bottom = Math.min(a.bottom, b.bottom);
    if (!(right > left && bottom > top)) return null;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };

  // ---- tight text glyph rects via Range.getClientRects over text nodes ----
  const readingOrder = (a, b) => (Math.abs(a.top - b.top) > 2 ? a.top - b.top : a.left - b.left);
  const textGlyphRects = (root) => {
    const out = [];
    if (!root) return out;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const el = node.parentElement;
        if (!el) return NodeFilter.FILTER_REJECT;
        const tag = el.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') return NodeFilter.FILTER_REJECT;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || Number(cs.opacity) === 0) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      try {
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        for (const r of rects) {
          if (r.width > EPS && r.height > EPS) {
            const left = r.left + sx, top = r.top + sy;
            out.push({ left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height });
          }
        }
      } catch { /* ignore detached / unmeasurable node */ }
    }
    out.sort(readingOrder);
    return out;
  };

  // ---- CSS mask parsing: estimate the fully-opaque core of a masked box ----
  const splitTop = (str, sep = ',') => {
    const out = [];
    let depth = 0, cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === sep && depth === 0) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const parseAlpha = (colorTok) => {
    const c = String(colorTok).trim().toLowerCase();
    if (c === 'transparent') return 0;
    if (c === 'none') return 0;
    let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean);
      if (parts.length >= 4) {
        const a = parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
        return Number.isFinite(a) ? a : 1;
      }
      return 1;
    }
    m = c.match(/^hsla?\(([^)]+)\)$/);
    if (m) {
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean);
      if (parts.length >= 4) {
        const a = parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
        return Number.isFinite(a) ? a : 1;
      }
      return 1;
    }
    m = c.match(/^#([0-9a-f]{3,8})$/);
    if (m) {
      const h = m[1];
      if (h.length === 4) return parseInt(h[3] + h[3], 16) / 255;
      if (h.length === 8) return parseInt(h.slice(6, 8), 16) / 255;
      return 1;
    }
    if (/^[a-z]+$/.test(c)) return 1; // named colour
    return null; // unknown colour function (oklab/color()/color-mix...) -> cannot estimate
  };
  const parseLinearLayer = (layerRaw) => {
    const layer = layerRaw.trim();
    const m = layer.match(/^(repeating-)?linear-gradient\((.*)\)$/i);
    if (!m) return null;
    const args = splitTop(m[2], ',');
    if (!args.length) return null;
    let axis = 'v', reversed = false;
    const first = args[0].trim().toLowerCase();
    const angMatch = first.match(/^(-?[\d.]+)(deg|rad|grad|turn)$/);
    if (angMatch) {
      args.shift();
      const v = parseFloat(angMatch[1]);
      const u = angMatch[2];
      let deg = u === 'deg' ? v : u === 'rad' ? (v * 180) / Math.PI : u === 'grad' ? v * 0.9 : v * 360;
      deg = ((deg % 360) + 360) % 360;
      if (Math.abs(deg - 90) < 0.5) axis = 'h';
      else if (Math.abs(deg - 180) < 0.5) axis = 'v';
      else if (Math.abs(deg - 270) < 1) { axis = 'h'; reversed = true; }
      else if (deg < 1 || deg > 359) { axis = 'v'; reversed = true; }
      else return null; // diagonal gradient: no axis-aligned opaque span
    } else if (first.startsWith('to ')) {
      args.shift();
      const dir = first.replace(/\s+/g, ' ');
      if (dir === 'to right') axis = 'h';
      else if (dir === 'to left') { axis = 'h'; reversed = true; }
      else if (dir === 'to bottom') axis = 'v';
      else if (dir === 'to top') { axis = 'v'; reversed = true; }
      else return null;
    }
    const stops = [];
    for (const raw of args) {
      const s = raw.trim();
      const cm = s.match(/^([a-z-]+\([^)]*\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+)\s*(.*)$/);
      if (!cm) return null;
      const alpha = parseAlpha(cm[1]);
      if (alpha == null) return null;
      const posStr = cm[2].trim();
      if (!posStr) {
        stops.push({ alpha, pos: null });
      } else {
        for (const p of posStr.split(/\s+/)) {
          let pos;
          if (p.endsWith('%')) pos = parseFloat(p) / 100;
          else if (p === '0' || p === '0px' || p === '0em') pos = 0;
          else return null; // length stops: cannot reduce to fractions safely
          if (!Number.isFinite(pos)) return null;
          stops.push({ alpha, pos });
        }
      }
    }
    if (!stops.length) return null;
    if (stops[0].pos == null) stops[0].pos = 0;
    if (stops[stops.length - 1].pos == null) stops[stops.length - 1].pos = 1;
    for (let i = 1; i < stops.length - 1; i++) if (stops[i].pos == null) stops[i].pos = stops[i - 1].pos;
    let lo = null, hi = null;
    for (const st of stops) {
      if (st.alpha >= 0.999) {
        if (lo == null) lo = st.pos;
        hi = st.pos;
      }
    }
    if (lo == null) return { axis, span: [0, 0] };
    let span = [Math.max(0, lo), Math.min(1, hi)];
    if (reversed) span = [1 - span[1], 1 - span[0]];
    return { axis, span };
  };
  const clipRectOfAncestors = (el) => {
    let clip = null;
    let a = el ? el.parentElement : null;
    while (a && a !== document.documentElement) {
      const cs = getComputedStyle(a);
      const ov = (v) => v === 'hidden' || v === 'clip' || v === 'scroll' || v === 'auto';
      if (ov(cs.overflowX) || ov(cs.overflowY)) {
        const r = rawRect(a);
        if (r) clip = clip ? intersectRect(clip, r) : r;
      }
      a = a.parentElement;
    }
    return clip;
  };
  const visualPaintInfo = (el) => {
    const base = rawRect(el);
    if (!base) return null;
    const cs = getComputedStyle(el);
    const mask = cs.maskImage && cs.maskImage !== 'none'
      ? cs.maskImage
      : (cs.webkitMaskImage && cs.webkitMaskImage !== 'none' ? cs.webkitMaskImage : 'none');
    const filter = cs.filter && cs.filter !== 'none' ? cs.filter : null;
    const clip = clipRectOfAncestors(el);
    const clipped = clip ? intersectRect(base, clip) : base;
    let h = [0, 1], v = [0, 1], parsed = true, reason = '';
    if (mask !== 'none') {
      const layers = splitTop(mask, ',');
      const comps = String(cs.maskComposite || 'intersect').split(',').map((s) => s.trim().toLowerCase());
      const sizes = String(cs.maskSize || 'auto').split(',').map((s) => s.trim().toLowerCase());
      const positions = splitTop(String(cs.maskPosition || '0% 0%'), ',');
      if (layers.length > 1) {
        for (let i = 0; i < layers.length; i++) {
          const c = comps[i % comps.length];
          if (!(c === 'intersect' || c === 'source-in')) { parsed = false; reason = 'mask-composite=' + c; break; }
        }
      }
      if (parsed) {
        for (let i = 0; i < layers.length; i++) {
          const size = sizes[i % sizes.length];
          if (size && size !== 'auto') { parsed = false; reason = 'mask-size=' + size; break; }
          const pos = (positions[i % positions.length] || '0% 0%').toLowerCase().replace(/\s+/g, ' ').trim();
          if (!/^(0(?:%|px)? 0(?:%|px)?|left top|top left)$/.test(pos)) { parsed = false; reason = 'mask-position=' + pos; break; }
          const layer = parseLinearLayer(layers[i]);
          if (!layer) { parsed = false; reason = 'unparsed-mask-layer'; break; }
          if (layer.axis === 'h') { h = [Math.max(h[0], layer.span[0]), Math.min(h[1], layer.span[1])]; }
          else if (layer.axis === 'v') { v = [Math.max(v[0], layer.span[0]), Math.min(v[1], layer.span[1])]; }
        }
      }
    }
    if (h[1] < h[0]) h = [h[0], h[0]];
    if (v[1] < v[0]) v = [v[0], v[0]];
    const box = clipped || base;
    const core = parsed
      ? {
          left: box.left + h[0] * box.width,
          top: box.top + v[0] * box.height,
          right: box.left + h[1] * box.width,
          bottom: box.top + v[1] * box.height,
        }
      : box;
    const coreRect = {
      left: core.left,
      top: core.top,
      right: Math.max(core.left, core.right),
      bottom: Math.max(core.top, core.bottom),
      width: Math.max(0, core.right - core.left),
      height: Math.max(0, core.bottom - core.top),
    };
    return {
      container: fmtRect(base),
      clipped: clipped ? fmtRect(clipped) : null,
      hasMask: mask !== 'none',
      mask: mask === 'none' ? null : mask,
      hasFilter: !!filter,
      filter,
      overflow: { x: cs.overflowX, y: cs.overflowY },
      paintedCore: {
        rect: fmtRect(coreRect),
        estimated: true,
        maskParsed: parsed,
        note: parsed
          ? 'ESTIMATE: fully-opaque mask core (alpha=1) of clipped container; faded mask edges still paint out to container rect'
          : 'ESTIMATE UNAVAILABLE (' + reason + '): clipped container rect only',
        maskOpaqueSpan: parsed ? { h: h.map(R3), v: v.map(R3) } : null,
      },
      srcHints: {
        cameraHint: cs.getPropertyValue('--hero-camera') || null,
        objectPosition: cs.objectPosition || null,
      },
    };
  };

  // ---- locate elements (all optional / fallback-safe) ----
  const stage = q('.hero-stage');
  const stageMain = q('.hero-stage-main');
  const visual = q('.hero-visual');
  const copy = q('.hero-copy');
  const fadeUp = q('.hero-copy .animate-fade-up') || q('.hero-copy > div');
  const h1 = q('.hero-copy h1') || q('h1');
  const para = q('.hero-copy p');
  const primary = q('.hero-copy a.btn-primary') || q('.hero-copy a[href="/book"]');
  const ctaRow = primary ? primary.parentElement : null;
  const ctaAnchors = ctaRow ? qa('a, button', ctaRow).filter((a) => a !== primary) : [];
  const secondary = q('.hero-copy a.btn-ghost') || ctaAnchors[0] || null;
  const tertiary = ctaAnchors.filter((a) => a !== secondary);
  let chipsRow = null;
  if (fadeUp && fadeUp.lastElementChild && fadeUp.lastElementChild !== ctaRow && fadeUp.lastElementChild !== primary) {
    chipsRow = fadeUp.lastElementChild;
  } else if (!fadeUp && ctaRow) {
    chipsRow = ctaRow.nextElementSibling || null;
  }
  const badge = fadeUp && fadeUp.firstElementChild && fadeUp.firstElementChild !== h1 && fadeUp.firstElementChild !== ctaRow
    ? fadeUp.firstElementChild
    : null;
  const marquee = q('.marquee-mask');
  const ticker = marquee ? marquee.parentElement : null;
  const nextHeading = q('main > section:nth-of-type(2) h2');

  const raw = {
    heroStage: rawRect(stage),
    heroStageMain: rawRect(stageMain),
    heroVisual: rawRect(visual),
    heroCopy: rawRect(copy),
    heroCopyInner: rawRect(fadeUp),
    h1: rawRect(h1),
    para: rawRect(para),
    primaryCta: rawRect(primary),
    secondaryCta: rawRect(secondary),
    tertiaryCta: rawRect(tertiary[0] || null),
    ctaRow: rawRect(ctaRow),
    chipsRow: rawRect(chipsRow),
    ticker: rawRect(ticker),
    nextHeading: rawRect(nextHeading),
  };

  // ---- glyph rects ----
  const g = {
    badge: textGlyphRects(badge),
    h1: textGlyphRects(h1),
    para: textGlyphRects(para),
    ctaPrimary: textGlyphRects(primary),
    ctaSecondary: textGlyphRects(secondary),
    ctaTertiary: tertiary.flatMap((t) => textGlyphRects(t)).sort(readingOrder),
    ctaRow: textGlyphRects(ctaRow),
    chips: textGlyphRects(chipsRow),
    nav: qa('header a, header button').flatMap((el) => textGlyphRects(el)).sort(readingOrder),
  };
  const copyGlyphRects = [...g.badge, ...g.h1, ...g.para, ...g.ctaRow, ...g.chips];
  const bounds = {
    badge: union(g.badge),
    h1: union(g.h1),
    para: union(g.para),
    ctaPrimary: union(g.ctaPrimary),
    ctaSecondary: union(g.ctaSecondary),
    ctaTertiary: union(g.ctaTertiary),
    ctaRow: union(g.ctaRow),
    chips: union(g.chips),
    nav: union(g.nav),
    copyAll: union(copyGlyphRects),
  };

  // ---- media ----
  const videoEl = q('.hero-visual video') || q('video');
  let video = null;
  if (videoEl) {
    const vcs = getComputedStyle(videoEl);
    video = {
      present: true,
      paused: !!videoEl.paused,
      muted: !!videoEl.muted,
      loop: !!videoEl.loop,
      playsInline: !!videoEl.playsInline,
      readyState: videoEl.readyState,
      currentTime: R3(videoEl.currentTime),
      videoWidth: videoEl.videoWidth,
      videoHeight: videoEl.videoHeight,
      duration: Number.isFinite(videoEl.duration) ? R3(videoEl.duration) : null,
      autoplay: !!videoEl.autoplay,
      ended: !!videoEl.ended,
      opacity: Number(vcs.opacity),
      display: vcs.display,
      visibility: vcs.visibility,
      objectFit: vcs.objectFit,
      objectPosition: vcs.objectPosition,
      srcAttr: videoEl.getAttribute('src'),
      currentSrcPath: videoEl.currentSrc ? new URL(videoEl.currentSrc, location.href).pathname : '',
      hasMask: (vcs.maskImage && vcs.maskImage !== 'none') || (vcs.webkitMaskImage && vcs.webkitMaskImage !== 'none') || false,
      filter: vcs.filter && vcs.filter !== 'none' ? vcs.filter : null,
      rect: fmtRect(rawRect(videoEl)),
      inVisual: !!(visual && visual.contains(videoEl)),
    };
  }
  const posterEl = q('.hero-visual img[src*="hero-poster"]') || q('img[src*="hero-poster"]');
  let poster = null;
  if (posterEl) {
    const pcs = getComputedStyle(posterEl);
    poster = {
      present: true,
      srcAttr: posterEl.getAttribute('src'),
      currentSrcPath: posterEl.currentSrc ? new URL(posterEl.currentSrc, location.href).pathname : '',
      complete: !!posterEl.complete,
      naturalWidth: posterEl.naturalWidth,
      naturalHeight: posterEl.naturalHeight,
      opacity: Number(pcs.opacity),
      display: pcs.display,
      visibility: pcs.visibility,
      objectFit: pcs.objectFit,
      objectPosition: pcs.objectPosition,
      rect: fmtRect(rawRect(posterEl)),
      inVisual: !!(visual && visual.contains(posterEl)),
    };
  }
  const visualMedia = visual
    ? qa('video, img', visual).map((el) => {
        const cs = getComputedStyle(el);
        return {
          tag: el.tagName.toLowerCase(),
          src: el.getAttribute('src'),
          rect: fmtRect(rawRect(el)),
          opacity: Number(cs.opacity),
          display: cs.display,
          visibility: cs.visibility,
          hasMask: (cs.maskImage && cs.maskImage !== 'none') || (cs.webkitMaskImage && cs.webkitMaskImage !== 'none') || false,
          filter: cs.filter && cs.filter !== 'none' ? cs.filter : null,
        };
      })
    : [];

  // ---- metrics ----
  const vR = raw.heroVisual;
  const cR = raw.heroCopy;
  const copyGlyphRight = bounds.copyAll ? bounds.copyAll.right : null;
  const ctaBottomRaw = union([raw.ctaRow, bounds.ctaRow])
    ? union([raw.ctaRow, bounds.ctaRow]).bottom
    : (raw.primaryCta ? raw.primaryCta.bottom : null);
  const ctaTopRaw = union([raw.ctaRow, bounds.ctaRow])
    ? union([raw.ctaRow, bounds.ctaRow]).top
    : (raw.primaryCta ? raw.primaryCta.top : null);

  const metrics = {
    // visual (organ film container)
    visualLeft: vR ? R(vR.left) : null,
    visualTop: vR ? R(vR.top) : null,
    visualBottom: vR ? R(vR.bottom) : null,
    visualWidth: vR ? R(vR.width) : null,
    visualHeight: vR ? R(vR.height) : null,
    visualRightEdge: vR ? R(vR.right) : null,
    visualBleedToRightEdge: vR ? Math.abs(vR.right - vw) <= 1 : null,
    visualBelowFoldTop: vR ? vR.top >= vh : null,
    visualAreaPct: vR ? R3((vR.width * vR.height) / (vw * vh)) : null,
    // copy
    copyTop: cR ? R(cR.top) : null,
    copyBottom: cR ? R(cR.bottom) : null,
    copyRightEdge: cR ? R(cR.right) : null,
    copyGlyphLeft: bounds.copyAll ? R(bounds.copyAll.left) : null,
    copyGlyphRightEdge: copyGlyphRight == null ? null : R(copyGlyphRight),
    copyGlyphBottom: bounds.copyAll ? R(bounds.copyAll.bottom) : null,
    copyGapToVisual: vR && copyGlyphRight != null ? R(vR.left - copyGlyphRight) : null,
    copyOverlapsVisualRect: !!(cR && vR && intersects(cR, vR)),
    copyGlyphOverlapsVisualRect: !!(vR && anyIntersects(copyGlyphRects, vR)),
    h1OverlapsVisualRect: !!(vR && anyIntersects(g.h1, vR)),
    paraOverlapsVisualRect: !!(vR && anyIntersects(g.para, vR)),
    // CTA
    ctaRowTop: ctaTopRaw == null ? null : R(ctaTopRaw),
    ctaRowBottom: ctaBottomRaw == null ? null : R(ctaBottomRaw),
    ctaAboveFold: ctaBottomRaw == null ? null : ctaBottomRaw <= vh + 0.01,
    primaryCtaBottom: raw.primaryCta ? R(raw.primaryCta.bottom) : null,
    primaryCtaAboveFold: raw.primaryCta ? raw.primaryCta.bottom <= vh + 0.01 : null,
    // ticker / fold
    tickerTop: raw.ticker ? R(raw.ticker.top) : null,
    tickerBottom: raw.ticker ? R(raw.ticker.bottom) : null,
    foldRatioOfCopy: cR ? R3(cR.bottom / vh) : null,
    foldRatioVisualBottom: vR ? R3(vR.bottom / vh) : null,
    foldRatioCtaBottom: ctaBottomRaw == null ? null : R3(ctaBottomRaw / vh),
    foldRatioTickerTop: raw.ticker ? R3(raw.ticker.top / vh) : null,
  };

  const flags = {
    ctaAboveFold: metrics.ctaAboveFold,
    primaryCtaAboveFold: metrics.primaryCtaAboveFold,
    copyOverlapsVisualRect: metrics.copyOverlapsVisualRect,
    copyGlyphOverlapsVisualRect: metrics.copyGlyphOverlapsVisualRect,
    hasHorizontalOverflow: document.documentElement.scrollWidth > vw + 1,
    missing: {
      heroStage: !raw.heroStage,
      heroVisual: !raw.heroVisual,
      heroCopy: !raw.heroCopy,
      h1: !raw.h1,
      para: !raw.para,
      primaryCta: !raw.primaryCta,
      secondaryCta: !raw.secondaryCta,
      chipsRow: !raw.chipsRow,
      ticker: !raw.ticker,
      nextHeading: !raw.nextHeading,
      video: !video,
      poster: !poster,
    },
  };

  return {
    viewport: { w: vw, h: vh },
    devicePixelRatio: window.devicePixelRatio,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body ? document.body.scrollWidth : null,
    scrollHeight: document.documentElement.scrollHeight,
    fontsStatus: document.fonts ? document.fonts.status : null,
    rects: {
      heroStage: fmtRect(raw.heroStage),
      heroStageMain: fmtRect(raw.heroStageMain),
      heroVisual: fmtRect(raw.heroVisual),
      heroCopy: fmtRect(raw.heroCopy),
      heroCopyInner: fmtRect(raw.heroCopyInner),
      h1: fmtRect(raw.h1),
      para: fmtRect(raw.para),
      primaryCta: fmtRect(raw.primaryCta),
      secondaryCta: fmtRect(raw.secondaryCta),
      tertiaryCta: fmtRect(raw.tertiaryCta),
      ctaRow: fmtRect(raw.ctaRow),
      chipsRow: fmtRect(raw.chipsRow),
      ticker: fmtRect(raw.ticker),
      nextHeading: fmtRect(raw.nextHeading),
    },
    glyphBounds: {
      badge: fmtRect(bounds.badge),
      h1: fmtRect(bounds.h1),
      para: fmtRect(bounds.para),
      ctaPrimary: fmtRect(bounds.ctaPrimary),
      ctaSecondary: fmtRect(bounds.ctaSecondary),
      ctaTertiary: fmtRect(bounds.ctaTertiary),
      ctaRow: fmtRect(bounds.ctaRow),
      chips: fmtRect(bounds.chips),
      nav: fmtRect(bounds.nav),
      copyAll: fmtRect(bounds.copyAll),
    },
    glyphs: {
      badge: g.badge.map(fmtGlyph),
      h1: g.h1.map(fmtGlyph),
      para: g.para.map(fmtGlyph),
      ctaPrimary: g.ctaPrimary.map(fmtGlyph),
      ctaSecondary: g.ctaSecondary.map(fmtGlyph),
      ctaTertiary: g.ctaTertiary.map(fmtGlyph),
      ctaRow: g.ctaRow.map(fmtGlyph),
      chips: g.chips.map(fmtGlyph),
      nav: g.nav.map(fmtGlyph),
    },
    visual: visualPaintInfo(visual),
    visualMedia,
    video,
    poster,
    metrics,
    flags,
  };
}

/* ------------------------------------------------------------------ *
 * Node side
 * ------------------------------------------------------------------ */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errMsg = (e) => (e && e.message ? String(e.message).split('\n')[0] : String(e));

async function getVideoTime(page) {
  try {
    return await page.evaluate(() => {
      const v = document.querySelector('.hero-visual video') || document.querySelector('video');
      return v && v.isConnected ? v.currentTime : null;
    });
  } catch {
    return null;
  }
}

async function auditOne(browser, spec) {
  const shotName = spec.reduced ? `hero-${LABEL}-1440x900-reduced.jpg` : `hero-${LABEL}-${spec.w}x${spec.h}.jpg`;
  const started = Date.now();
  const context = await browser.newContext({
    viewport: { width: spec.w, height: spec.h },
    deviceScaleFactor: 1,
    reducedMotion: spec.reduced ? 'reduce' : 'no-preference',
    locale: 'en-US',
    colorScheme: 'light',
  });
  const requested = [];
  const status = {};
  try {
    const page = await context.newPage();
    page.on('request', (req) => {
      const m = req.url().match(HERO_MEDIA_RE);
      if (m) requested.push(m[1]);
    });
    page.on('response', (res) => {
      const m = res.url().match(HERO_MEDIA_RE);
      if (m) status[m[1]] = res.status();
    });
    page.on('requestfailed', (req) => {
      const m = req.url().match(HERO_MEDIA_RE);
      if (m) status[m[1]] = 'failed:' + ((req.failure() && req.failure().errorText) || 'unknown');
    });

    let navFallback = false;
    try {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 45000 });
    } catch (e) {
      navFallback = true;
      process.stderr.write(`[${spec.name}] networkidle failed (${errMsg(e)}); falling back to domcontentloaded\n`);
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    }

    await page.waitForTimeout(spec.reduced ? 600 : 1200);
    await page
      .evaluate(() =>
        Promise.race([
          document.fonts ? document.fonts.ready : Promise.resolve(),
          new Promise((r) => setTimeout(r, 2000)),
        ])
      )
      .catch(() => {});

    // Video: allow a short grace period for client mount (non-reduced only), then poll currentTime > 0.2 up to 4s.
    // NB: the page may legitimately decide not to render a <video> at all (e.g. narrow viewports or
    // prefers-reduced-motion). That is recorded as video:null + videoWait.videoAbsentAfterPoll, NOT as a timeout.
    let videoPresent = (await getVideoTime(page)) != null;
    const videoWait = {
      presentAfterMs: videoPresent ? 0 : null,
      presencePollMs: 0,
      videoAbsentAfterPoll: false,
      reached02: null,
      waitedMs: 0,
      timedOut: false,
    };
    if (!videoPresent && !spec.reduced) {
      const t0 = Date.now();
      while (Date.now() - t0 < 900) {
        await page.waitForTimeout(100);
        if ((await getVideoTime(page)) != null) {
          videoPresent = true;
          videoWait.presentAfterMs = Date.now() - t0;
          break;
        }
      }
      videoWait.presencePollMs = Date.now() - t0;
      if (!videoPresent) videoWait.videoAbsentAfterPoll = true;
    }
    if (videoPresent) {
      const t0 = Date.now();
      let ct = await getVideoTime(page);
      while (!(ct != null && ct > 0.2) && Date.now() - t0 < 4000) {
        await page.waitForTimeout(120);
        ct = await getVideoTime(page);
      }
      videoWait.reached02 = ct != null && ct > 0.2;
      videoWait.timedOut = !videoWait.reached02;
      videoWait.waitedMs = Date.now() - t0;
    }

    const pageData = await page.evaluate(collectPageAudit);

    const shotPath = path.join(AUDIT_DIR, shotName);
    let screenshotOk = false;
    try {
      await page.screenshot({ path: shotPath, type: 'jpeg', quality: 80, fullPage: false, timeout: 30000 });
      screenshotOk = true;
    } catch (e) {
      process.stderr.write(`[${spec.name}] screenshot failed: ${errMsg(e)}\n`);
    }

    const data = {
      label: LABEL,
      name: spec.name,
      group: spec.group,
      reduced: !!spec.reduced,
      url: `${BASE}/`,
      viewport: { w: spec.w, h: spec.h },
      mediaLoaded: [...new Set(requested)],
      mediaStatus: status,
      navFallback,
      videoWait,
      screenshot: screenshotOk ? shotName : null,
      elapsedMs: Date.now() - started,
      ...pageData,
      // top-level convenience copies of the most-used flags
      hasHorizontalOverflow: pageData.flags.hasHorizontalOverflow,
      copyOverlapsVisualRect: pageData.flags.copyOverlapsVisualRect,
    };
    return data;
  } catch (e) {
    return {
      label: LABEL,
      name: spec.name,
      group: spec.group,
      reduced: !!spec.reduced,
      viewport: { w: spec.w, h: spec.h },
      mediaLoaded: [...new Set(requested)],
      mediaStatus: status,
      screenshot: null,
      error: errMsg(e),
      elapsedMs: Date.now() - started,
    };
  } finally {
    await context.close().catch(() => {});
  }
}

function buildSummary(results) {
  const count = (fn) => results.filter(fn).length;
  const m = (r) => (r && r.metrics) || {};
  const errs = results.filter((r) => r.error);
  return {
    runs: results.length,
    errors: errs.length,
    errorNames: errs.map((r) => r.name + ': ' + r.error),
    byGroup: {
      desktop: count((r) => r.group === 'desktop' && !r.reduced),
      tablet: count((r) => r.group === 'tablet'),
      mobile: count((r) => r.group === 'mobile'),
      reducedMotion: count((r) => r.reduced),
    },
    horizontalOverflow: count((r) => r.hasHorizontalOverflow === true),
    horizontalOverflowNames: results.filter((r) => r.hasHorizontalOverflow === true).map((r) => r.name),
    copyOverlapsVisualRect: count((r) => r.flags && r.flags.copyOverlapsVisualRect === true),
    copyGlyphOverlapsVisualRect: count((r) => r.flags && r.flags.copyGlyphOverlapsVisualRect === true),
    copyGlyphOverlapNames: results.filter((r) => r.flags && r.flags.copyGlyphOverlapsVisualRect === true).map((r) => r.name),
    ctaBelowFold: count((r) => m(r).ctaAboveFold === false),
    ctaBelowFoldNames: results.filter((r) => m(r).ctaAboveFold === false).map((r) => r.name),
    primaryCtaBelowFold: count((r) => m(r).primaryCtaAboveFold === false),
    videosPresent: count((r) => r.video && r.video.present),
    videosPlayingOver02: count((r) => r.video && r.video.present && !r.video.paused && r.video.currentTime > 0.2),
    videoPresentButStalled: count((r) => r.video && r.video.present && !(r.video.currentTime > 0.2)),
    // video element was present but currentTime never passed 0.2 within 4s (a real playback problem)
    videoWaitTimeouts: count((r) => r.videoWait && r.videoWait.timedOut === true),
    videoWaitTimeoutNames: results.filter((r) => r.videoWait && r.videoWait.timedOut === true).map((r) => r.name),
    // no <video> element rendered at all (e.g. narrow viewports or reduced motion) -> poster-only
    videoAbsent: count((r) => !r.error && r.video == null),
    videoAbsentNames: results.filter((r) => !r.error && r.video == null).map((r) => r.name),
    videoAbsentAfterPresencePoll: count((r) => r.videoWait && r.videoWait.videoAbsentAfterPoll === true),
    posterRequested: count((r) => (r.mediaLoaded || []).includes('hero-poster.jpg')),
    videoRequested: count((r) => (r.mediaLoaded || []).includes('hero-loop.mp4')),
    reducedMotionRuns: count((r) => r.reduced),
    reducedMotionVideoAbsent: count((r) => r.reduced && !r.video),
    missingVisual: count((r) => r.rects && !r.rects.heroVisual),
    missingCopy: count((r) => r.rects && !r.rects.heroCopy),
    missingH1: count((r) => r.rects && !r.rects.h1),
    missingTicker: count((r) => r.rects && !r.rects.ticker),
    missingNextHeading: count((r) => r.rects && !r.rects.nextHeading),
    networkFallbacks: count((r) => r.navFallback === true),
  };
}

async function main() {
  if (!MATRIX.length) {
    process.stderr.write(`No contexts matched ONLY=${ONLY}\n`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: LAUNCH_ARGS });
  const results = [];
  try {
    for (const spec of MATRIX) {
      process.stderr.write(`[hero-matrix] ${LABEL} :: ${spec.name} ... `);
      const data = await auditOne(browser, spec);
      results.push(data);
      const v = data.rects && data.rects.heroVisual;
      const mm = data.metrics || {};
      process.stderr.write(
        data.error
          ? `ERROR ${data.error}\n`
          : `ok visual=${v ? `${v.x},${v.y} ${v.w}x${v.h}` : 'null'} video=${data.video ? `${data.video.paused ? 'paused' : 'playing'} t=${data.video.currentTime}` : 'none'} overflow=${data.hasHorizontalOverflow} (${data.elapsedMs}ms)\n`
      );
      // stdout: strictly the DATA line
      process.stdout.write(`DATA ${spec.w}x${spec.h} ${JSON.stringify(data)}\n`);
    }
  } finally {
    await browser.close().catch(() => {});
  }
  const summary = buildSummary(results);
  process.stdout.write(`SUMMARY ${LABEL} ${JSON.stringify(summary)}\n`);

  const jsonlPath = path.join(AUDIT_DIR, `hero-${LABEL}-matrix.jsonl`);
  const summaryPath = path.join(AUDIT_DIR, `hero-${LABEL}-summary.json`);
  fs.writeFileSync(jsonlPath, results.map((r) => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(summaryPath, JSON.stringify({ label: LABEL, base: BASE, generatedAt: new Date().toISOString(), summary, results: results.map((r) => ({ name: r.name, group: r.group, reduced: r.reduced, viewport: r.viewport })) }, null, 2) + '\n');
  process.stderr.write(`[hero-matrix] wrote ${jsonlPath}\n[hero-matrix] wrote ${summaryPath}\n`);
}

main().catch((e) => {
  process.stderr.write(`[hero-matrix] fatal: ${e && e.stack ? e.stack : e}\n`);
  process.exit(1);
});
