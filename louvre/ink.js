/* 墨与水彩：一个小型手绘引擎。世界单位为米，y 轴向上。
   静态图层分片绘入缓存，动态图层（人、船、水）每帧绘制。 */
const TAU = Math.PI * 2, INK = '#38271d', PAPER = '#f1e7d0';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const hash = (a, b = 0) => { let n = Math.imul((a | 0) ^ 0x3c6ef372, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca77); n ^= n >>> 15; n = Math.imul(n, 0x2c1b3c6d); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hexc = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixCache = new Map();
const mix = (a, b, t) => { const k = a + b + t; let v = mixCache.get(k); if (!v) { const p = hexc(a), q = hexc(b); v = '#' + p.map((x, i) => Math.round(lerp(x, q[i], t)).toString(16).padStart(2, '0')).join(''); mixCache.set(k, v); } return v; };
const dark = (c, t) => mix(c, '#33211f', t), pale = (c, t) => mix(c, '#fff8e6', t);
const rgba = (c, a) => { const p = hexc(c); return `rgba(${p},${a})`; };

/* ---------- 画笔 ---------- */
class Pen {
  constructor(c) { this.c = c; this.px = 1; this.live = false; }
  begin(cam, w, h, dpr) {
    this.px = cam.z; this.w = w; this.h = h; this.cam = cam; this.dpr = dpr;
    this.c.setTransform(cam.z * dpr, 0, 0, -cam.z * dpr, (w / 2 - cam.x * cam.z) * dpr, (h / 2 + cam.y * cam.z) * dpr);
    this.c.lineCap = this.c.lineJoin = 'round'; this.nib = clamp(Math.pow(cam.z / 18, .32), .42, 1.7);
    this.v = { x0: cam.x - w / 2 / cam.z, x1: cam.x + w / 2 / cam.z, y0: cam.y - h / 2 / cam.z, y1: cam.y + h / 2 / cam.z };
  }
  sees(x0, y0, x1, y1) { const v = this.v; return x1 > v.x0 && x0 < v.x1 && y1 > v.y0 && y0 < v.y1; }
  lw(w) { return w * this.nib / this.px; }
  ink(w = 1, col = INK) { this.c.lineWidth = this.lw(w); this.c.strokeStyle = col; this.c.stroke(); }
  // 手绘线：轻微弓曲与颤动，两端略出头
  seg(x0, y0, x1, y1) {
    const c = this.c, L = Math.hypot(x1 - x0, y1 - y0), px = L * this.px; c.moveTo(x0, y0); if (px < 14 || this.live) { c.lineTo(x1, y1); return; }
    const n = Math.min(26, Math.max(2, Math.round(px / 34))), a = Math.min(1.15, .35 + px / 500) / this.px, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, s = (x0 * 7.3 + y0 * 3.1 + x1 * 1.7 + y1 * 5.9) * 10 | 0;
    for (let i = 1; i <= n; i++) { const u = i / n, d = i === n ? 0 : (hash(s, i) - .5) * 2 * a; c.lineTo(x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d); }
  }
  line(x0, y0, x1, y1, w = 1, col) { this.c.beginPath(); this.seg(x0, y0, x1, y1); this.ink(w, col); }
  lines(a, w = .7, col) { const c = this.c; c.beginPath(); for (const l of a) this.seg(l[0], l[1], l[2], l[3]); this.ink(w, col); }
  trace(p, close = true) { const c = this.c; for (let i = 0; i < p.length - (close ? 0 : 2); i += 2) { const j = (i + 2) % p.length; if (!i) this.seg(p[0], p[1], p[2], p[3]); else { const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) * this.px; if (L < 14 || this.live) c.lineTo(p[j], p[j + 1]); else { const n = Math.min(20, Math.round(L / 34) + 1), a = .8 / this.px; for (let k = 1; k <= n; k++) { const u = k / n, d = k === n ? 0 : (hash(p[i] * 17 + p[j + 1] * 9, k) - .5) * 2 * a; c.lineTo(lerp(p[i], p[j], u) + d, lerp(p[i + 1], p[j + 1], u) + d); } } } } if (close) c.closePath(); }
  // 水彩色块：边缘积色 + 墨线
  fill(col, w = 1, o = {}) { const c = this.c; if (col) { c.fillStyle = col; c.fill(); if (!this.live && o.pool !== 0 && col[0] === '#') { c.save(); c.clip(); c.lineWidth = Math.min(7 / this.px, o.pw || 1); c.strokeStyle = rgba(dark(col, .5), .16); c.stroke(); c.restore(); } } if (w) this.ink(w, o.ink); }
  poly(p, col, w = 1, o) { this.c.beginPath(); this.trace(p); this.fill(col, w, o); }
  pline(p, w = 1, col) { this.c.beginPath(); this.trace(p, false); this.ink(w, col); }
  box(x, y, w, h, col, lw = 1, o) { if (this.live) { const c = this.c; if (col) { c.fillStyle = col; c.fillRect(x, y, w, h); } if (lw) { c.beginPath(); c.rect(x, y, w, h); this.ink(lw); } return; } this.poly([x, y, x + w, y, x + w, y + h, x, y + h], col, lw, o); }
  wash(x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(x, y, w, h); }
  path(fn, col, w = 1, o) { this.c.beginPath(); fn(this.c); this.fill(col, w, o); }
  circ(x, y, r, col, w = 1, o) { this.c.beginPath(); this.c.arc(x, y, r, 0, TAU); this.fill(col, w, o); }
  oval(x, y, a, b, col, w = 1, o) { this.c.beginPath(); this.c.ellipse(x, y, a, b, 0, 0, TAU); this.fill(col, w, o); }
  grad(x, y, w, h, stops, horiz) { const g = horiz ? this.c.createLinearGradient(x, 0, x + w, 0) : this.c.createLinearGradient(0, y, 0, y + h); stops.forEach(([t, c]) => g.addColorStop(t, c)); this.c.fillStyle = g; this.c.fillRect(x, y, w, h); }
  // 排线阴影
  hatch(x, y, w, h, a = .3, gap = 6, dir = 1) { if (this.live || Math.min(w, h) * this.px < 5) return; const c = this.c, g = gap / this.px; let i0 = -h + hash(x * 9, y * 9) * g, i1 = w; if ((w + h) / g > 420) { const T = c.getTransform(), W = c.canvas.width, H = c.canvas.height; if (Math.abs(T.b) > 1e-6 || !T.a || !T.d) return; const X = [-T.e / T.a, (W - T.e) / T.a].sort((a, b) => a - b), Y = [-T.f / T.d, (H - T.f) / T.d].sort((a, b) => a - b), y0 = clamp(Y[0], y, y + h) - y, y1 = clamp(Y[1], y, y + h) - y, lo = dir > 0 ? X[0] - x - y1 : X[0] - x - (h - y0), hi = dir > 0 ? X[1] - x - y0 : X[1] - x - (h - y1); i0 += Math.max(0, Math.floor((lo - i0) / g)) * g; i1 = Math.min(w, hi); if ((i1 - i0) / g > 900) return; } c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.beginPath(); for (let i = i0; i < i1; i += g) { const j = (hash(i * 31, x) - .5) * g * .5; if (dir > 0) { c.moveTo(x + i + j, y); c.lineTo(x + i + h, y + h); } else { c.moveTo(x + i + j, y + h); c.lineTo(x + i + h, y); } } c.globalAlpha *= a; this.ink(.62); c.restore(); }
  hatchPoly(p, a = .3, gap = 6, dir = 1) { const xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys); this.c.save(); this.c.beginPath(); this.trace(p); this.c.clip(); this.hatch(x, y, Math.max(...xs) - x, Math.max(...ys) - y, a, gap, dir); this.c.restore(); }
  // 剖切面：深色涂底、斜排线、粗轮廓
  cut(p, kind = 'stone') {
    if (p.length === 4) { const [x, y, w, h] = p; p = [x, y, x + w, y, x + w, y + h, x, y + h]; }
    const K = { stone: ['#a08d70', 7], conc: ['#99958b', 8], wood: ['#96704a', 5], brick: ['#a86a50', 6], steel: ['#5b6068', 4] }[kind], xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    this.c.beginPath(); this.trace(p); this.c.fillStyle = K[0]; this.c.fill(); this.c.save(); this.c.clip(); this.hatch(x, y, w, h, .62, K[1]);
    if (kind === 'conc' && this.px > 6) { this.c.beginPath(); const n = Math.min(260, w * h * 2.2); for (let i = 0; i < n; i++) { const a = x + hash(i, x * 9) * w, b = y + hash(i + 77, y * 9) * h, r = .03 + hash(i, 5) * .05; this.c.moveTo(a + r, b); this.c.arc(a, b, r, 0, TAU); } this.ink(.6); } this.c.restore();
    this.c.beginPath(); this.trace(p); this.ink(2.1);
  }
  img(name, x, y, w, h, flip) { const i = ART[name]; if (!i || !i.complete || !i.naturalWidth) return; const c = this.c; c.save(); c.translate(x + (flip ? w : 0), y + h); c.scale(flip ? -1 : 1, -1); c.drawImage(i, 0, 0, w, h); c.restore(); }
  // 文字：size 为米；太小不画
  // 百合花徽：字体子集里没有，直接画
  lily(x, y, h, col) { const c = this.c; c.save(); c.translate(x, y); c.scale(h, h); c.beginPath(); c.moveTo(0, .52); c.quadraticCurveTo(.24, .16, 0, -.42); c.quadraticCurveTo(-.24, .16, 0, .52); for (const e of [-1, 1]) { c.moveTo(e * .06, -.12); c.bezierCurveTo(e * .1, .3, e * .5, .42, e * .46, .04); c.bezierCurveTo(e * .34, .16, e * .24, .02, e * .14, -.34); c.closePath(); } c.rect(-.28, -.16, .56, .09); c.fillStyle = col; c.fill(); c.restore(); }
  text(s, x, y, size, o = {}) { if (s === '⚜') return this.lily(x, y, size, o.col || '#c79a45');
    let p = size * this.px; if (p < (o.min || 5)) return; if (o.max && p > o.max) p = o.max; const c = this.c; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(1 / this.px, -1 / this.px);
    c.font = `${p}px ${o.f === 'd' ? F.d : o.f === 'l' ? F.l : F.t}`; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; if (o.halo) { c.lineWidth = p * .28; c.strokeStyle = o.halo === true ? 'rgba(241,231,208,.86)' : o.halo; c.lineJoin = 'round'; c.strokeText(s, 0, 0); } c.fillStyle = o.col || INK; if (o.a) c.globalAlpha *= o.a; c.fillText(s, 0, 0); c.restore();
  }
  // 手写批注：小圆点引线
  note(s, x, y, tx, ty, size = 1.5, o = {}) { if (size * this.px < 6.5) return; const c = this.c, L = s.split('\n'); if (tx != null) { c.beginPath(); c.moveTo(x, y); const mx = (x + tx) / 2 + (ty - y) * .15, my = (y + ty) / 2 - (tx - x) * .15; c.quadraticCurveTo(mx, my, tx, ty); this.ink(.75); this.circ(tx, ty, 2 / this.px, INK, 0); } const up = tx == null ? 0 : y >= ty ? .75 : -.75; L.forEach((l, i) => this.text(l, x, y + size * (up + (L.length - 1) / 2 * (up ? 1 + Math.sign(up) : 1) - i * 1.15 + (up < 0 ? (L.length - 1) * 0 : 0)), size, { halo: true, ...o })); }
}
const F = { t: '"LXGW WenKai","Kaiti SC","KaiTi","STKaiti",serif', d: '"ZCOOL XiaoWei","Songti SC","STSong",serif', l: '"IM Fell English SC","ZCOOL XiaoWei",serif' };
const ART = {};

/* ---------- 纸纹与水渍 ---------- */
function grainTile() {
  const T = 512, cv = document.createElement('canvas'); cv.width = cv.height = T; const c = cv.getContext('2d'), r = rng(11);
  const w = (x, y, f) => { for (let a = -T; a <= T; a += T) for (let b = -T; b <= T; b += T) f(x + a, y + b); };
  c.fillStyle = '#fff'; c.fillRect(0, 0, T, T);
  for (let i = 0; i < 90; i++) { const x = r() * T, y = r() * T, q = 24 + r() * 80, d = r() < .6; w(x, y, (X, Y) => { const g = c.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, d ? 'rgba(150,118,84,.036)' : 'rgba(255,255,255,.2)'); g.addColorStop(.8, d ? 'rgba(150,118,84,.022)' : 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(X - q, Y - q, q * 2, q * 2); }); }
  const im = c.getImageData(0, 0, T, T), D = im.data; for (let i = 0; i < D.length; i += 4) { const n = (r() - .5) * 17 + (r() < .012 ? -26 : 0); D[i] += n; D[i + 1] += n; D[i + 2] += n * 1.1; } c.putImageData(im, 0, 0); return cv;
}

/* ---------- 图纸：缓存、相机、绘制循环 ---------- */
class Sheet {
  constructor(cv, scene) {
    this.cv = cv; this.c = cv.getContext('2d'); this.S = scene; this.items = []; this.cam = { x: 0, y: 0, z: 3 }; this.to = null; this.t = 0; this.speed = 1; this.pen = new Pen(this.c); this.live = new Pen(this.c); this.live.live = true;
    this.front = null; this.job = null; this.grain = grainTile(); this.dirty = true; this.stamp = 0; this.last = 0; this.on = false; this.night = 0; this.follow = null; this.moved = 0; this.maxZ = 6000;
  }
  add(x0, y0, x1, y1, minPx, fn) { this.items.push({ b: [x0, y0, x1, y1], m: minPx, fn }); }
  resize() { const d = Math.min(devicePixelRatio || 1, 2), w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; if (this.w === w && this.h === h && this.d === d) return; this.w = w; this.h = h; this.d = d; this.cv.width = w * d; this.cv.height = h * d; this.dirty = true; this.minZ = Math.min(w / 540, h / 425) * .9; }
  // 静态图层：在离屏画布上按时间片绘制，完成后一次替换
  start() { const m = 1.24, W = Math.ceil(this.w * m), H = Math.ceil(this.h * m), cv = this.spare && this.spare.width === W * this.d && this.spare.height === H * this.d ? this.spare : Object.assign(document.createElement('canvas'), { width: W * this.d, height: H * this.d }); this.spare = null; const c = cv.getContext('2d'), p = new Pen(c); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; c.fillRect(0, 0, cv.width, cv.height); const tgt = this.aim(); p.begin({ ...tgt }, W, H, this.d); this.job = { cv, p, i: 0, cam: { ...tgt }, W, H }; this.dirty = false; }
  aim() { return this.cam; }
  work(ms) {
    const j = this.job, end = performance.now() + ms; while (j.i < this.items.length) { const it = this.items[j.i++], b = it.b; if (j.p.px >= it.m && j.p.sees(b[0], b[1], b[2], b[3])) { j.p.c.save(); it.fn(j.p); j.p.c.restore(); if (performance.now() > end) return; } }
    const c = j.p.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; const pat = c.createPattern(this.grain, 'repeat'), ox = (j.W / 2 - j.cam.x * j.cam.z) * this.d, oy = (j.H / 2 + j.cam.y * j.cam.z) * this.d; pat.setTransform(new DOMMatrix([this.d, 0, 0, this.d, ox % (512 * this.d), oy % (512 * this.d)])); c.fillStyle = pat; c.fillRect(0, 0, j.cv.width, j.cv.height); c.globalCompositeOperation = 'source-over';
    this.spare = this.front && this.front.cv; this.front = j; this.job = null;
  }
  finish() { this.start(); this.work(1e9); }
  fly(x, y, w, sec = 1.5) { this.follow = null; const z = this.zFor(w); if (this.calm) sec = 0; if (!sec) { Object.assign(this.cam, { x, y, z }); this.to = null; this.dirty = true; } else this.to = { a: { ...this.cam }, b: { x, y, z }, k: 0, sec }; this.wake(); }
  zFor(w) { return clamp(Math.min(this.w / w, this.h / (w * .56)), this.minZ, this.maxZ); }
  zoom(f, sx = this.w / 2, sy = this.h / 2) { const c = this.cam, z = clamp(c.z * f, this.minZ, this.maxZ), wx = c.x + (sx - this.w / 2) / c.z, wy = c.y - (sy - this.h / 2) / c.z; this.to = null; if (this.follow) { c.z = z; this.fz = z; } else { c.x = wx - (sx - this.w / 2) / z; c.y = wy + (sy - this.h / 2) / z; c.z = z; this.bound(); } this.touch(); }
  bound() { const c = this.cam; c.x = clamp(c.x, -320, 212); c.y = clamp(c.y, -346, 66); }
  touch() { this.moved = performance.now(); this.wake(); }
  world(sx, sy) { return [this.cam.x + (sx - this.w / 2) / this.cam.z, this.cam.y - (sy - this.h / 2) / this.cam.z]; }
  wake() { if (this.on && !this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); }
  tick(now) {
    this.raf = 0; const dt = Math.min(.05, (now - this.last) / 1000 || 0); this.last = now; this.step(dt); this.draw(); if (this.onframe) this.onframe();
    if (this.on && (this.speed || this.to || this.job || this.dirty || now - this.moved < 400)) this.raf = requestAnimationFrame(t => this.tick(t));
  }
  step(dt) {
    const s = dt * this.speed; this.t += s; if (s) this.S.step(s, this.t, this); const c = this.cam;
    if (this.to) { const T = this.to; T.k = Math.min(1, T.k + dt / T.sec); const e = ease(T.k), za = Math.log(T.a.z), zb = Math.log(T.b.z), d = Math.hypot(T.a.x - T.b.x, T.a.y - T.b.y) * Math.sqrt(T.a.z * T.b.z) / this.w, dip = Math.min(1.5, Math.max(0, d - .8) * .5) * Math.sin(Math.PI * e); c.z = Math.max(this.minZ, Math.exp(lerp(za, zb, e) - dip)); c.x = lerp(T.a.x, T.b.x, e); c.y = lerp(T.a.y, T.b.y, e); this.moved = performance.now(); if (T.k >= 1) this.to = null; }
    else if (this.follow) { const f = this.follow, k = 1 - Math.exp(-dt * 3.2); c.x += (f.x - c.x) * k; c.y += (f.y + 1 - c.y) * k; if (Math.abs(Math.log(this.fz / c.z)) > .01) { c.z = Math.exp(lerp(Math.log(c.z), Math.log(this.fz), k)); this.moved = performance.now(); } }
    // 缓存是否过期
    const f = this.front, still = performance.now() - this.moved > 110; let need = this.dirty || !f; if (f) { const mx = (f.W - this.w) / 2 / c.z, my = (f.H - this.h) / 2 / c.z, same = Math.abs(f.cam.z / c.z - 1) < .002; if (!same && (still || c.z / f.cam.z > 1.7 || c.z / f.cam.z < .72)) need = true; if (Math.abs(c.x - f.cam.x) > mx * .8 || Math.abs(c.y - f.cam.y) > my * .8) need = true; }
    if (this.job) { const j = this.job; if (Math.abs(Math.log(j.cam.z / c.z)) > .5) this.job = null; else this.work(this.front ? 12 : 60); } if (need && !this.job) { this.start(); this.work(this.front ? 9 : 60); }
  }
  draw() {
    const c = this.c, d = this.d, f = this.front; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, this.cv.width, this.cv.height);
    if (f) { const k = this.cam.z / f.cam.z, x = (this.w / 2 + (f.cam.x - this.cam.x) * this.cam.z - f.W / 2 * k) * d, y = (this.h / 2 - (f.cam.y - this.cam.y) * this.cam.z - f.H / 2 * k) * d; c.imageSmoothingEnabled = Math.abs(k - 1) > .0005; c.drawImage(f.cv, k === 1 ? Math.round(x) : x, k === 1 ? Math.round(y) : y, f.cv.width * k, f.cv.height * k); c.imageSmoothingEnabled = true; }
    this.live.begin(this.cam, this.w, this.h, d); this.S.live(this.live, this.t, this);
  }
}
