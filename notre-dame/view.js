/* 镜头、图层缓存与手势。各座景点共用同一份，改一处要同步另一处。
   触控板：双指滑动 = 平移（沿用系统自带的惯性），捏合 = 缩放，两者可以交替进行。鼠标：拖动 = 平移，滚轮 = 缩放。触屏：单指平移，双指缩放。 */
const hands = (() => {
const MARGIN = 1.3, MAXPX = 9e6, now = () => performance.now();
const near = (v, a, b) => v < a ? a : v > b ? b : v;

Object.assign(Sheet.prototype, {
  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return;
    const d = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(MAXPX / (w * h)))); if (this.w === w && this.h === h && this.d === d) return;
    this.w = w; this.h = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.dirty = true; this.job = this.prev = this.spare = null; this.minZ = Math.min(w / 540, h / 425) * .9;
  },

  /* —— 图层：底图（整张、低清）+ 上一张 + 当前一张。滑得再快，边缘也有底图兜着 —— */
  layer(cam, w, h, d, cv) {
    const W = Math.ceil(w), H = Math.ceil(h), pw = Math.ceil(W * d), ph = Math.ceil(H * d); if (!cv || cv.width !== pw || cv.height !== ph) cv = Object.assign(document.createElement('canvas'), { width: pw, height: ph });
    const c = cv.getContext('2d'), p = new Pen(c); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; c.fillRect(0, 0, pw, ph); p.begin({ ...cam }, W, H, d);
    return { cv, p, i: 0, cam: { ...cam }, W, H, d, skin: this.skin || 0 };
  },
  run(j, ms) {
    const end = now() + ms;
    while (j.i < this.items.length) { const it = this.items[j.i++], b = it.b; if (j.p.px >= it.m && j.p.sees(b[0], b[1], b[2], b[3])) { j.p.c.save(); it.fn(j.p); j.p.c.restore(); if (now() > end) return false; } }
    const c = j.p.c, d = j.d; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; const pat = c.createPattern(this.grain, 'repeat'), ox = (j.W / 2 - j.cam.x * j.cam.z) * d, oy = (j.H / 2 + j.cam.y * j.cam.z) * d; pat.setTransform(new DOMMatrix([d, 0, 0, d, ox % (512 * d), oy % (512 * d)])); c.fillStyle = pat; c.fillRect(0, 0, j.cv.width, j.cv.height); c.globalCompositeOperation = 'source-over';
    return true;
  },
  start() { this.job = this.layer(this.aim(), this.w * MARGIN, this.h * MARGIN, this.d, this.spare); this.job.to = this.to; this.spare = null; this.dirty = false; },
  work(ms) { const j = this.job; if (!this.run(j, ms)) return; if (this.prev) this.spare = this.prev.cv; this.prev = this.front; this.front = j; this.job = null; j.born = now(); j.fade = !this.prev || this.calm ? 0 : this.prev.skin !== j.skin ? 1300 : 130; },
  finish() { this.start(); this.work(1e9); this.front.fade = 0; if (!this.base) { const b = this.underlay(); this.run(b, 1e9); this.base = b; this.baseJob = null; } }, // 打开时就把底图备好，一进来就飞也不露白纸
  // 下一张画在哪里：飞行时直接画目的地，滑动时往前多画一点
  aim() { const c = this.cam, T = this.to; if (T) return T.b; const m = (MARGIN - 1) / 2 * .75, v = this.v; return v ? { x: c.x + near(v[0] * .22, -this.w * m, this.w * m) / c.z, y: c.y + near(v[1] * .22, -this.h * m, this.h * m) / c.z, z: c.z } : c; },
  covers(f) { const c = this.cam, e = 1 / c.z; return Math.abs(c.x - f.cam.x) + this.w / 2 / c.z <= f.W / 2 / f.cam.z + e && Math.abs(c.y - f.cam.y) + this.h / 2 / c.z <= f.H / 2 / f.cam.z + e; },
  underlay() { const b = this.box, w = b[2] - b[0] + 240, h = b[3] - b[1] + 160, z = Math.min(2600, Math.max(1300, this.w * 1.7)) / w; return this.layer({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, z }, w * z, h * z, 1); },
  cache(dt) {
    const c = this.cam, f = this.front, t = now(), moving = t - this.moved < 110; let need = this.dirty || !f;
    if (f && !need) {
      if (this.to) need = f.to !== this.to && !(this.job && this.job.to === this.to);
      else {
        const r = c.z / f.cam.z, mx = Math.max(0, (f.W / f.cam.z - this.w / c.z) / 2), my = Math.max(0, (f.H / f.cam.z - this.h / c.z) / 2);
        need = Math.abs(r - 1) > .002 && (!moving || r > 1.6 || r < .74) || Math.abs(c.x - f.cam.x) > mx * .55 + .5 / c.z || Math.abs(c.y - f.cam.y) > my * .55 + .5 / c.z;
        if (need && !moving && Math.abs(r - 1) < .002 && this.covers(f) && Math.abs(c.x - f.cam.x) <= mx * .9 && Math.abs(c.y - f.cam.y) <= my * .9) need = false;
      }
    }
    const j = this.job; if (j && this.to && j.to !== this.to) { this.spare = j.cv; this.job = null; } else if (j && !this.to) { const e = Math.abs(Math.log(j.cam.z / c.z)), off = Math.max(Math.abs(j.cam.x - c.x) * c.z / this.w, Math.abs(j.cam.y - c.y) * c.z / this.h); if (e > .5 || off > .8 || !moving && !this.to && e > .002) { this.spare = j.cv; this.job = null; } }
    const ms = !f ? 60 : moving ? near((this.gap || 16) * .32, 2.5, 6) : 11;
    if (this.job) this.work(ms); else if (need) { this.start(); this.work(ms); }
    else if (!moving && !this.to && (!this.base || this.base.skin !== (this.skin || 0))) { let b = this.baseJob; if (!b || b.skin !== (this.skin || 0)) b = this.baseJob = this.underlay(); if (this.run(b, 7)) { this.base = b; this.baseJob = null; } }
  },
  put(f, a) {
    const c = this.c, d = this.d, k = this.cam.z / f.cam.z, X = this.w / 2 + (f.cam.x - this.cam.x) * this.cam.z - f.W / 2 * k, Y = this.h / 2 - (f.cam.y - this.cam.y) * this.cam.z - f.H / 2 * k, same = Math.abs(k - 1) < 1e-6 && f.d === d;
    c.globalAlpha = a;
    if (same) { c.imageSmoothingEnabled = false; c.drawImage(f.cv, Math.round(X * d), Math.round(Y * d)); }
    else { const s = k / f.d, x0 = Math.max(0, -X / s), y0 = Math.max(0, -Y / s), x1 = Math.min(f.cv.width, (this.w - X) / s), y1 = Math.min(f.cv.height, (this.h - Y) / s); if (x1 - x0 > .01 && y1 - y0 > .01) c.drawImage(f.cv, x0, y0, x1 - x0, y1 - y0, (X + x0 * s) * d, (Y + y0 * s) * d, (x1 - x0) * s * d, (y1 - y0) * s * d); }
    c.imageSmoothingEnabled = true; c.globalAlpha = 1;
  },
  draw() {
    const c = this.c, f = this.front, a = f && f.fade ? near((now() - f.born) / f.fade, 0, 1) : 1; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // 当前一张盖得满就只画它；盖不满才往下垫，能少画一层是一层
    if (!f || a < 1 || !this.covers(f)) {
      const q = this.prev, r = q && q.cam.z / this.cam.z, use = r > .25 && r < 12 && (a < 1 || q.skin === f.skin), full = use && this.covers(q);
      if (!full) { if (!this.base || !this.covers(this.base)) { c.fillStyle = PAPER; c.fillRect(0, 0, this.cv.width, this.cv.height); } if (this.base) this.put(this.base, 1); } if (use) this.put(q, 1);
    }
    if (f) this.put(f, a); this.fading = a < 1;
    this.live.begin(this.cam, this.w, this.h, this.d); this.S.live(this.live, this.t, this);
  },

  /* —— 镜头 —— */
  still() { this.goal = this.vel = null; },
  fly(x, y, w, sec) {
    this.follow = null; this.still(); this.flown = now(); const c = this.cam, z = this.zFor(w), b = { x, y, z }; if (this.calm) sec = 0;
    if (sec === 0) { Object.assign(c, b); this.to = null; this.dirty = true; this.wake(); return; }
    // van Wijk 与 Nuij 的平滑路径：远处先退后再推近，近处直接滑过去
    const R = 1.35, w0 = this.w / c.z, w1 = this.w / z, dx = x - c.x, dy = y - c.y, D = Math.hypot(dx, dy); let S, at;
    if (D < w0 * 1e-4) { S = Math.abs(Math.log(w1 / w0)) / R; const g = w1 < w0 ? -1 : 1; at = s => [s / (S || 1), w0 * Math.exp(g * R * s)]; }
    else { const R2 = R * R, b0 = (w1 * w1 - w0 * w0 + R2 * R2 * D * D) / (2 * w0 * R2 * D), b1 = (w1 * w1 - w0 * w0 - R2 * R2 * D * D) / (2 * w1 * R2 * D), r0 = -Math.asinh(b0), r1 = -Math.asinh(b1); S = (r1 - r0) / R; at = s => { const q = R * s + r0; return [w0 / (R2 * D) * (Math.cosh(r0) * Math.tanh(q) - Math.sinh(r0)), w0 * Math.cosh(r0) / Math.cosh(q)]; }; }
    this.to = { a: { ...c }, b, k: 0, sec: sec || near(.45 + S * .34, .5, 2.6), S, at }; this.wake();
  },
  zFor(w) { return near(Math.min(this.w / w, this.h / (w * .56)), this.minZ, this.maxZ); },
  over() { const c = this.cam, b = this.box; return [c.x - near(c.x, b[0], b[2]), c.y - near(c.y, b[1], b[3])]; },
  // 平移（屏幕像素）。越过图纸边缘时逐渐变沉，松手弹回
  pan(dx, dy) {
    const c = this.cam, b = this.box, soft = (v, d, lo, hi) => { const n = v + d, o = n > hi ? n - hi : n < lo ? lo - n : 0; if (!o || Math.abs(n - near(v, lo, hi)) < Math.abs(v - near(v, lo, hi))) return n; return v + d * .5 * Math.max(0, 1 - o * c.z / 130); };
    this.to = null; c.x = soft(c.x, -dx / c.z, b[0], b[2]); c.y = soft(c.y, dy / c.z, b[1], b[3]); this.touch();
  },
  // 以屏幕上的一点为中心缩放，立即生效
  scale(f, sx = this.w / 2, sy = this.h / 2) {
    const c = this.cam; if (c.z < this.minZ && f < 1) f = Math.pow(f, .3 * Math.max(0, 1 - Math.log(this.minZ / c.z) * 4)); const z = near(c.z * f, this.minZ * .75, this.maxZ); this.to = null; this.pivot = [sx, sy];
    if (this.follow) { c.z = this.fz = Math.max(z, this.minZ); } else { c.x += (sx - this.w / 2) * (1 / c.z - 1 / z); c.y -= (sy - this.h / 2) * (1 / c.z - 1 / z); c.z = z; } this.touch();
  },
  // 带缓动的缩放：按钮、键盘、鼠标滚轮
  zoom(f, sx = this.w / 2, sy = this.h / 2) { const z = near((this.goal ? this.goal.z : this.cam.z) * f, this.minZ, this.maxZ); this.to = this.vel = null; if (this.calm) this.scale(z / this.cam.z, sx, sy); else this.goal = { z, sx, sy }; this.touch(); },
  touch() { this.moved = now(); this.wake(); },
  world(sx, sy) { return [this.cam.x + (sx - this.w / 2) / this.cam.z, this.cam.y - (sy - this.h / 2) / this.cam.z]; },
  wake() { if (this.on && !this.raf) { if (now() - this.last > 200) this.last = now() - 16; this.raf = requestAnimationFrame(t => this.tick(t)); } },
  tick(t) {
    this.raf = 0; const ms = t - this.last, dt = near(ms / 1000 || 0, 0, .05); if (ms > 3 && ms < 40) this.gap = this.gap ? this.gap * .92 + ms * .08 : ms; this.last = t; this.step(dt); this.draw(); if (this.onframe) this.onframe();
    if (this.on && !this.raf && (this.speed || this.to || this.goal || this.vel || this.keys || this.job || this.baseJob || this.dirty || this.fading || t - this.moved < 500)) this.raf = requestAnimationFrame(t => this.tick(t));
  },
  drive(dt) {
    const c = this.cam;
    if (this.to) { const T = this.to; T.k = Math.min(1, T.k + dt / T.sec); const e = ease(T.k), [u, w] = T.at(e * T.S); if (T.k >= 1) { Object.assign(c, T.b); this.to = null; } else { c.x = lerp(T.a.x, T.b.x, u); c.y = lerp(T.a.y, T.b.y, u); c.z = near(this.w / w, this.minZ * .9, this.maxZ); } this.moved = now(); return; }
    if (this.goal) { const g = this.goal, r = Math.log(g.z / c.z), k = Math.abs(r) < .0015 ? 1 : 1 - Math.exp(-dt * 13); this.scale(Math.exp(r * k), g.sx, g.sy); if (k === 1) this.goal = null; }
    if (this.keys) { const K = this.keys, q = 1 - Math.exp(-dt * 11); K.v[0] += (K.x * K.s - K.v[0]) * q; K.v[1] += (K.y * K.s - K.v[1]) * q; if (!K.x && !K.y && Math.hypot(...K.v) < 6) this.keys = null; else this.pan(-K.v[0] * dt, -K.v[1] * dt); }
    if (this.follow) { this.vel = null; const f = this.follow, k = 1 - Math.exp(-dt * 3.2); c.x += (f.x - c.x) * k; c.y += (f.y + 1 - c.y) * k; if (Math.abs(Math.log(this.fz / c.z)) > .004) { c.z = Math.exp(lerp(Math.log(c.z), Math.log(this.fz), k)); this.moved = now(); } return; }
    if (this.vel) { const v = this.vel, q = Math.exp(-dt * 3.4); this.pan(v[0] * (1 - q) / 3.4, v[1] * (1 - q) / 3.4); v[0] *= q; v[1] *= q; const o = this.over(); if (o[0]) v[0] *= .8; if (o[1]) v[1] *= .8; if (Math.hypot(...v) < 14) this.vel = null; }
    // 松手以后弹回边界
    if (!this.held && now() - (this.pushed || 0) > 70) { const o = this.over(), k = 1 - Math.exp(-dt * 11); if (c.z < this.minZ * .999 && !this.goal) { const p = this.pivot || [this.w / 2, this.h / 2], r = Math.log(this.minZ / c.z); this.scale(Math.exp(r < .004 ? r : r * k), ...p); } if (o[0] || o[1]) { c.x -= Math.abs(o[0]) * c.z < .4 ? o[0] : o[0] * k; c.y -= Math.abs(o[1]) * c.z < .4 ? o[1] : o[1] * k; this.moved = now(); } }
  },
  step(dt) {
    const s = dt * this.speed, c = this.cam, x = c.x, y = c.y; this.t += s; if (s) this.S.step(s, this.t, this); this.drive(dt);
    if (dt) { const q = this.v ||= [0, 0], k = Math.min(1, dt * 14); q[0] += ((c.x - x) * c.z / dt - q[0]) * k; q[1] += ((c.y - y) * c.z / dt - q[1]) * k; } this.cache(dt);
  }
});

/* —— 手势 —— */
function hands(cv, root, sheet, on) {
  const P = new Map(); let path = 0, trail = [], taps = null, mute = false;
  const pair = () => { const [a, b] = [...P.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]; };
  const nudge = (dx, dy) => { on.grab(); if (sheet.follow) return; sheet.goal = null; sheet.pan(dx, dy); };
  const drop = id => { P.delete(id); if (!P.size) { sheet.held = false; cv.classList.remove('drag'); } };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && (e.button > 1 || e.button === 0 && e.ctrlKey)) return; if (e.pointerType === 'mouse') P.clear(); if (e.button === 1) e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch { }
    const gliding = sheet.vel && Math.hypot(...sheet.vel) > 60; if (!P.size) { path = 0; mute = !!gliding || e.button === 1; } else mute = true;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); sheet.held = true; sheet.still(); trail = []; on.any();
  });
  cv.addEventListener('pointermove', e => {
    const q = P.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse' && !e.buttons) on.hover(e.clientX, e.clientY); return; } if (e.pointerType === 'mouse' && !e.buttons) { drop(e.pointerId); return; }
    if (P.size === 1) {
      const slop = e.pointerType === 'mouse' ? 4 : 8; if (!path && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < slop) return; if (!path && e.pointerType !== 'mouse') { const k = slop / Math.hypot(e.clientX - q.x0, e.clientY - q.y0); q.x += (e.clientX - q.x0) * k; q.y += (e.clientY - q.y0) * k; } const dx = e.clientX - q.x, dy = e.clientY - q.y; path = 1; q.x = e.clientX; q.y = e.clientY; cv.classList.add('drag'); on.pan(); nudge(dx, dy); trail.push([e.timeStamp, e.clientX, e.clientY]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift(); return;
    }
    path = 1; const a = pair(); q.x = e.clientX; q.y = e.clientY; const b = pair(); trail = []; if (!sheet.follow) sheet.pan(b[0] - a[0], b[1] - a[1]); if (a[2] > 12 && b[2] > 12) { on.grab(); sheet.goal = null; sheet.scale(b[2] / a[2], b[0], b[1]); }
  });
  const up = e => {
    const had = P.has(e.pointerId); drop(e.pointerId); if (!had) return; if (P.size) { trail = []; return; } if (e.type !== 'pointerup') { sheet.touch(); return; }
    if (path) { const a = trail[0], b = trail[trail.length - 1]; if (a && b && b[0] - a[0] > 12 && e.timeStamp - b[0] < Math.max(45, (b[0] - a[0]) / (trail.length - 1) * 1.6) && !sheet.calm) { const T = (b[0] - a[0]) / 1000, v = [(b[1] - a[1]) / T, (b[2] - a[2]) / T], n = Math.hypot(...v), m = Math.min(1, 4200 / n); if (n > 90 && !sheet.follow) sheet.vel = [v[0] * m, v[1] * m]; } sheet.touch(); return; }
    if (mute) return; const x = e.clientX, y = e.clientY, two = taps && e.timeStamp - taps[0] < 340 && Math.hypot(x - taps[1], y - taps[2]) < 26; taps = null; if (two) { sheet.zoom(2.2, x, y); return; } if (!on.tap(x, y)) taps = [e.timeStamp, x, y];
  };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, up); cv.addEventListener('pointerleave', () => on.hover(null)); cv.addEventListener('auxclick', e => e.preventDefault());

  // 滚轮事件来自哪种设备：触控板细碎连续，鼠标一格一格。整段手势只判断一次，除非后面出现更硬的证据
  const NOTCH = 4.000244140625, W = { t: -1e9, from: 0, seen: 0, kind: '', guess: false, size: 0, lock: false, away: 0 }, notch = v => v && !Number.isInteger(v) && Math.abs(v / NOTCH - Math.round(v / NOTCH)) < 1e-4; let pad = false, ctrl = false, squeeze = null;
  const device = (e, ax, ay, w, fresh) => {
    if (fresh) W.guess = false; if (e.deltaMode || notch(ay) && !ax) return 'mouse'; if (w && w % 120 === 0 && ay >= 50 && Math.abs(w - 3 * ay) > 1) return 'mouse'; if (ax && ay) { pad = true; return 'pad'; }
    if (fresh) return (W.guess = ay >= 60 && !pad && !(w && Math.abs(w - 3 * ay) <= 1)) ? 'mouse' : 'pad'; return W.guess && ay < 40 ? 'pad' : W.kind;
  };
  root.addEventListener('wheel', e => {
    const m = e.deltaMode, dx0 = e.deltaX * (m === 1 ? 33 : m === 2 ? sheet.h : 1), dy0 = e.deltaY * (m === 1 ? 33 : m === 2 ? sheet.h : 1), ax = Math.abs(dx0), ay = Math.abs(dy0), w = Math.abs(e.wheelDeltaY || 0), pinch = e.ctrlKey || e.metaKey, t = e.timeStamp, fresh = t - W.t > 180, size = Math.hypot(dx0, dy0);
    // 面板自己能滚就让它滚；捏合一律归图纸，免得把整个网页放大
    if (!pinch) { const box = e.target.closest('.sheet'); if (box && !box.hidden && box.scrollHeight > box.clientHeight + 1) return; }
    e.preventDefault(); if (squeeze) return; const kind = W.kind = device(e, ax, ay, w, fresh); if (kind === 'pad' && e.ctrlKey && !ctrl) pad = true;
    // 镜头刚被按钮带走时，触控板残余的惯性不该把它拽回来
    if (fresh) { W.lock = false; W.away = 0; W.from = now(); } else if (sheet.flown > W.from && sheet.flown !== W.seen) { W.seen = sheet.flown; W.lock = true; } else if (W.lock && size > W.size * 1.6 + 6) W.lock = false;
    const fading = size < W.size; W.t = t; W.size = size; if (W.lock) return;
    on.any(); if (!size) return;
    if (pinch || kind === 'mouse' && !ax && !e.shiftKey) {
      on.grab(true); if (kind === 'mouse') { sheet.zoom(Math.exp(-Math.sign(dy0) * (!m && notch(ay) ? Math.min(.4, .07 + ay / NOTCH * .012) : Math.min(.5, ay * .0024))), e.clientX, e.clientY); }
      else { sheet.goal = sheet.vel = null; sheet.pushed = now(); sheet.scale(Math.exp(-near(dy0, -60, 60) / (e.metaKey || ctrl ? 320 : 100)), e.clientX, e.clientY); } // 按着键滑动时一次的量比捏合大得多，放慢
      return;
    }
    let dx = -dx0, dy = -dy0; if (e.shiftKey && !ax) { dx = -dy0; dy = 0; } if (sheet.follow) { W.away += size; if (W.away < 28) return; } on.pan(); sheet.vel = null; const o = sheet.over(); if (fading && (o[0] || o[1])) { if (o[0] * -dx > 0) dx = 0; if (o[1] * dy > 0) dy = 0; } else sheet.pushed = now(); if (dx || dy) sheet.pan(dx, dy);
  }, { passive: false });
  // Safari 的捏合走另一套事件
  const g = f => e => { e.preventDefault(); if (P.size) return; f(e); };
  root.addEventListener('gesturestart', g(e => { squeeze = e.scale || 1; sheet.still(); on.any(); on.grab(true); }), { passive: false });
  root.addEventListener('gesturechange', g(e => { if (!squeeze || !e.scale) return; sheet.pushed = now(); sheet.scale(e.scale / squeeze, e.clientX, e.clientY); squeeze = e.scale; }), { passive: false });
  root.addEventListener('gestureend', e => { e.preventDefault(); squeeze = null; }, { passive: false });

  // 方向键：按住匀速滑动，松开缓停
  const K = new Set(), DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, steer = fast => { let x = 0, y = 0; for (const k of K) { x += DIR[k][0]; y += DIR[k][1]; } if (!sheet.keys && !x && !y) return; const o = sheet.keys ||= { v: [0, 0] }; o.x = x; o.y = y; o.s = fast ? 1700 : 760; sheet.touch(); };
  addEventListener('keydown', e => { if (e.key === 'Control') ctrl = true; }); addEventListener('keyup', e => { if (e.key === 'Control') ctrl = false; if (K.delete(e.key)) steer(e.shiftKey); });
  const idle = () => { ctrl = false; squeeze = null; K.clear(); steer(); for (const id of [...P.keys()]) drop(id); }; addEventListener('blur', idle); document.addEventListener('visibilitychange', () => { if (document.hidden) idle(); });
  return { arrow(e) { if (!DIR[e.key]) return false; on.pan(); if (sheet.calm) { const [x, y] = DIR[e.key]; sheet.pan(-x * 90, -y * 90); return true; } if (!e.repeat) { K.add(e.key); sheet.goal = null; } steer(e.shiftKey); return true; }, idle };
}
return hands;
})();
