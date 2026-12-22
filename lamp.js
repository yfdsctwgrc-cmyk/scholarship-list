// The wax. Same shapes, sizes and timing as LampView.swift.
const TAU = Math.PI * 2;
const SLOTS = [[0.54, 164], [0.25, 380], [0.745, 402], [0.43, 522]];
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
const edge = (a, phase, seed) => 0.92 + 0.055 * Math.sin(2 * a + phase + seed) + 0.035 * Math.sin(3 * a - phase * 0.8 + seed * 2.1);

/** A still blob as an SVG path in a 100 by 100 box. */
export function blobPath(phase = 0, seed = 0, n = 32) {
  const p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = edge(a, phase, seed) * 50; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; });
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${mid(p[n - 1], p[0])}` + p.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${mid(q, p[(i + 1) % n])}`).join('') + 'Z';
}
export const radius = (i, amount) => { const f = Math.min(1, Math.max(0, Math.log10(Math.max(amount ?? 0, 1) / 1000) / 2)); return i === 0 ? 146 + 14 * f : 84 + 14 * f; };
export const scale = w => Math.min(w / 390, 1.25);
const center = (i, t, w, k) => { const [x, y] = SLOTS[i], p = i * 1.9; return [x * w + 5 * k * Math.sin(t * 0.35 + p), y * k + 7 * k * Math.sin(t * 0.27 + p * 1.4)]; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };

/** Traces the outline with rays from the middle, so a droplet near the edge joins it with a neck. */
function wax(g, i, t, k, w, r) {
  const [cx, cy] = center(i, t, w, k), melt = 24 * k;
  const drops = [0, 1].map(d => {
    const a = i * 2.2 + d * 2.6 + t * 0.09, out = r * (0.98 + 0.26 * Math.sin(t * 0.31 + d * 3 + i)), q = r * (d ? 0.11 : 0.16);
    return [cx + Math.cos(a) * out, Math.max(4 + q, cy + Math.sin(a) * out), q];
  });
  const n = 240;
  g.beginPath();
  for (let s = 0; s < n; s++) {
    const a = s / n * TAU, c = Math.cos(a), v = Math.sin(a), body = edge(a, t * 0.45, i * 1.7) * r;
    let at = body, was = 0;
    for (let q = body * 0.9; q < r * 1.6; q += 2) {
      const x = cx + c * q, y = cy + v * q;
      let f = q - body;
      for (const d of drops) f = smin(f, Math.hypot(x - d[0], y - d[1]) - d[2], melt);
      if (f > 0) { at = f === was ? q : q - 2 * f / (f - was); break; }
      was = f; at = q;
    }
    s ? g.lineTo(cx + c * at, cy + v * at) : g.moveTo(cx + c * at, cy + v * at);
  }
  g.closePath(); g.fill();
  for (const d of drops) { g.beginPath(); g.arc(d[0], d[1], d[2], 0, TAU); g.fill(); }
}

let frame = 0, stop = null;
/** Runs draw(seconds) about 30 times a second, or once when motion is off. */
function run(draw, speed, live = () => true) {
  let last = 0, off = false;
  const tick = ms => {
    if (off) return;
    if (ms - last > 30 && live() && !document.hidden) { last = ms; draw(speed() ? Date.now() / 1000 % 100000 * speed() : 0, ms); }
    frame = requestAnimationFrame(tick);
  };
  draw(speed() ? Date.now() / 1000 % 100000 * speed() : 0, 0);
  frame = requestAnimationFrame(tick);
  return () => { off = true; cancelAnimationFrame(frame); };
}
export function end() { stop?.(); stop = null; }

export function lamp(box, items, motion) {
  end();
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), labels = [...box.querySelectorAll('.wax')], pad = 40;
  let w = 0, k = 1, grow = 1, spring = 0, dirty = true;
  const speed = () => calm.matches ? 0 : motion;
  const size = () => {
    w = box.clientWidth; k = scale(w);
    const d = Math.min(devicePixelRatio || 1, 3), h = 625 * k;
    box.style.height = h + 'px'; box.style.setProperty('--k', k);
    cv.width = w * d; cv.height = (h + pad) * d; cv.style.height = h + pad + 'px';
    g.setTransform(d, 0, 0, d, 0, 0); dirty = true;
    labels.forEach((el, i) => { el.style.setProperty('--d', radius(i, items[i].amount) * 2 * k + 'px'); el.querySelectorAll('[data-fit]').forEach(shrink); });
  };
  const draw = (t, ms) => {
    if (spring && ms) {
      const s = (ms - spring) / 1000;
      if (s < 0.2) grow = 1 - 0.95 * (s / 0.2) ** 2;
      if (s >= 0.7) { grow = 1; spring = 0; dirty = true; }
    }
    if (rise && ms) {
      if (rise === true) rise = ms;
      const s = (ms - rise) / 1000;
      grow = 1 - 0.95 * Math.exp(-7 * s) * Math.cos(8.6 * s);
      if (s > 0.9) { grow = 1; rise = 0; }
      dirty = true;
    }
    if (!speed() && !dirty && !spring) return;
    dirty = false;
    g.clearRect(0, 0, w, cv.height);
    items.forEach((l, i) => {
      g.fillStyle = getComputedStyle(labels[i]).getPropertyValue('--wax');
      wax(g, i, t, k, w, Math.max(1, radius(i, l.amount) * k * grow));
      const [x, y] = center(i, t, w, k);
      labels[i].style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      labels[i].style.opacity = Math.max(0, Math.min(1, grow * 2 - 1));
    });
  };
  let rise = box.dataset.rise && !calm.matches ? true : 0;
  if (rise) grow = 0.05;
  size();
  document.fonts.ready.then(() => box.isConnected && size());
  const ro = new ResizeObserver(() => { if (box.clientWidth !== w) size(); });
  ro.observe(box);
  const halt = run(draw, speed, () => scrollY < 700 * k);
  stop = () => { halt(); ro.disconnect(); };
  return { shrink: done => { if (calm.matches) return done(); spring = performance.now(); setTimeout(done, 200); } };
}
function shrink(el) {
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize);
  for (let f = 1; f > 0.5 && el.scrollWidth > el.clientWidth + 1; f -= 0.04) el.style.fontSize = base * f + 'px';
}
export const fitText = root => root.querySelectorAll('[data-fit]').forEach(shrink);

/** The uneven lower edge of the sheet on a scholarship's page. */
export function drip(path, motion) {
  end();
  const speed = () => calm.matches ? 0 : motion;
  let first = true;
  stop = run(t => {
    if (!speed() && !first) return;
    first = false;
    const p = t * 0.5; let d = 'M0 0H400';
    for (let i = 40; i >= 0; i--) { const u = i / 40; d += `L${u * 400} ${(26 + 15 * Math.sin(u * 5.2 + p * 0.6) + 8 * Math.sin(u * 9.5 - p * 0.4)).toFixed(1)}`; }
    path.setAttribute('d', d + 'Z');
  }, speed, () => scrollY < 500);
}
