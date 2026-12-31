/* 四肢骨架。人体局部坐标：身高 1，x 右、y 上、z 朝观众。手臂和手指按立体骨架算，再投影到画面；腿按侧面算。
   每个关节都有真人的活动范围，超出的姿势会被收回来，并记进 clip（engine/limbs.js 据此报错）。骨头长度永远不变 */
const RIG = (() => {
  const { sin, cos, PI, abs, min, max, hypot, atan2, acos, sqrt } = Math, D = PI / 180;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a, f = [0, -1, 0]) => { const l = len(a); return l < 1e-6 ? f : mul(a, 1 / l); }, perp = (a, n) => add(a, n, -dot(a, n));
  const spin = (v, n, a) => add(add(mul(v, cos(a)), cross(n, v), sin(a)), n, dot(n, v) * (1 - cos(a))), step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, ang = (a, b) => acos(clamp(dot(a, b), -1, 1));

  /* 把 a 转到 b 的那一下转动，也用在 v 上 */
  const carry = (v, a, b) => { const x = cross(a, b), l = len(x); return l < 1e-5 ? v : spin(v, mul(x, 1 / l), atan2(l, dot(a, b))); };

  /* 骨长（身高的几分之几）和关节活动范围（度） */
  const B = { upper: .17, fore: .15, palm: .045, thigh: .222, shin: .222 };
  const LIM = {
    elbow: [0, 140], raise: 170, back: 50, across: 40, /* 上臂：最高抬多少、往后摆多少、往胸前横过多少 */
    swivel: [-55, 85], /* 手和肩不动时，肘绕着连线转：负是夹紧，正是抬起 */
    roll: [-80, 85], /* 前臂翻掌：负是掌心朝下，正是朝上，0 像握手 */
    wrist: [-60, 65], side: [-30, 20], /* 手腕：往手背／手心弯，往小指／拇指偏 */
    knee: [0, 145], hip: [-28, 120], ankle: [-50, 30], /* 踝：负是绷脚尖，正是勾脚 */
    neck: 40 };

  /* 身体朝向：平时脸朝右前方约 45 度，背面时正对画面里。i：0 远手，1 近手 */
  function basis(o = {}) { const a = o.lean || 0, r = v => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a), v[2]], bk = o.back; return { up: r([0, 1, 0]), fw: r(bk ? [0, 0, -1] : [.72, 0, .694]), lat: i => r(bk ? [i ? -1 : 1, 0, 0] : i ? [-.694, 0, .72] : [.694, 0, -.72]), right: i => bk ? !i : !!i }; }
  const shoulder = (o, i) => { const a = o.lean || 0, h = o.hip || [0, .468], u = (i ? -.088 : .082) * (o.sw || 1); return [h[0] + u * cos(a) - .3 * sin(a), h[1] + u * sin(a) + .3 * cos(a), i ? .085 : -.085]; };
  const sgn = (i, b) => (i ? -1 : 1) * (b.fw[2] < 0 ? -1 : 1);
  /* 肘自然往哪边垂：下、外、后 */
  const pole = (b, i) => unit(add(add(mul([0, -1, 0], .8), b.lat(i), .5), b.fw, -.38));
  /* 只给了 x、y 的手，补上深浅：能在身体侧面就在侧面，挡到胸前时放到身体前面，离肩太近时往前伸，不把肘折死 */
  function depth(x, y, i, b) { const L = B.upper + B.fore + B.palm, r = hypot(x, y), room = sqrt(max(0, L * L * .985 - r * r)), side = i ? .02 + .7 * max(0, -x) + .1 * max(0, x) : .03 * step(0, .1, x) + (.11 + .9 * max(0, -x)) * step(.03, -.05, x), z = max(side, sqrt(max(0, .23 * .23 - r * r))); return (b.fw[2] < 0 ? -.25 : 1) * min(z, room * .92); }

  /* 上臂方向收进活动范围 */
  function armLimit(u, b, i, clip) { let v = u; const L = b.lat(i), low = max(0, -dot(v, b.up)), bk = -dot(v, b.fw), mb = sin(LIM.back * D) * (.55 + .45 * low); if (bk > mb + .01) { clip.push(['肩后摆', bk - mb]); v = unit(add(v, b.fw, bk - mb)); } const ac = -dot(v, L), ma = sin(LIM.across * D) + .3 * max(0, dot(v, b.fw)); if (ac > ma + .01) { clip.push(['肩内收', ac - ma]); v = unit(add(v, L, ac - ma)); } return v; }

  /* 手的朝向。palm：up down front back in out cam（朝观众）away，或者 [x,y,z]；也可以直接给 roll（度） */
  function wrist(f, e, h, i, b, straight, clip) {
    const right = b.right(i), T0 = unit(perp(mul(e, -1), f), b.up), N0 = right ? cross(T0, f) : cross(f, T0), extra = 65 * straight, lo = LIM.roll[0] - extra, hi = LIM.roll[1] + extra, frame = q => { const a = q * D; return [add(mul(N0, cos(a)), T0, sin(a)), add(mul(T0, cos(a)), N0, -sin(a))]; };
    if (h.loc) { let d = unit(add(add(mul(f, h.loc.d[0]), T0, h.loc.d[1]), N0, h.loc.d[2])); const fl = (h.bend || 0) * D; let n = unit(perp(add(mul(N0, cos(h.loc.r)), T0, sin(h.loc.r)), d)); const nd = add(mul(d, cos(fl)), n, sin(fl)); n = add(mul(n, cos(fl)), d, -sin(fl)); return { d: nd, n, t: right ? cross(nd, n) : cross(n, nd), T0, N0 }; }
    if (h.t === 'grip' || h.t === 'hook') { const bar = unit([cos(h.a || 0), sin(h.a || 0), h.az || 0]); let q = perp(f, bar); q = len(q) < .05 ? unit(perp(add([0, -1, 0], b.fw, .4), bar)) : unit(q); const th = ang(f, q), k = th < 1e-3 ? 1 : min(1, 42 * D / th), d = unit(add(mul(f, sin((1 - k) * th) / max(1e-4, sin(th)) || (1 - k)), q, sin(k * th) / max(1e-4, sin(th)) || k)); let best;
      for (const s of h.thumb ? [h.thumb] : [1, -1]) { const t = unit(perp(mul(bar, s), d)), n = right ? cross(t, d) : cross(d, t); let r = atan2(dot(n, T0), dot(n, N0)) / D; const over = max(0, lo - r, r - hi), c = abs(r + 5) + over * 4; if (!best || c < best.c) best = { c, t, n, over }; } if (best.over > 25) clip.push(['翻掌', best.over / 90]); return { d, t: best.t, n: best.n, T0, N0 }; }
    const P = { /* 摊手、递东西：掌心朝上，再斜向镜头（近手斜背镜头），五根手指才错得开 */ offer: [0, .42, b.lat(i)[2] < 0 ? .9 : -.9], up: b.up, down: mul(b.up, -1), front: b.fw, back: mul(b.fw, -1), in: mul(b.lat(i), -1), out: b.lat(i), cam: [0, 0, 1], away: [0, 0, -1] }, w = Array.isArray(h.palm) ? h.palm : P[h.palm]; let r = h.roll ?? (h.t === 'point' ? -45 : h.t === 'open' ? 10 : -12); if (w) r = atan2(dot(w, T0), dot(w, N0)) / D; const r1 = clamp(r, lo, hi); if (abs(r - r1) > 25 && !w) clip.push(['翻掌', abs(r - r1) / 90]);
    let [n, t] = frame(r1); const a = clamp(h.bend || 0, ...LIM.wrist) * D, s = clamp(h.side || 0, ...LIM.side) * D; let d = add(mul(f, cos(a)), n, sin(a)); n = add(mul(n, cos(a)), f, -sin(a)); const d1 = add(mul(d, cos(s)), t, sin(s)); t = add(mul(t, cos(s)), d, -sin(s)); return { d: d1, t, n, T0, N0 }; }

  /* 肩胛：抬手时耸，前伸时送 */
  const girdle = (S, v, full, shrug = 0) => { const r = len(v) || 1e-3; return add(add(S, [0, .022 * step(-.35, .9, v[1] / r) * step(.1, .25, r) + shrug * .03, 0]), [v[0] / r, v[1] / r * .4, v[2] / r], .028 * step(.82, 1.05, r / full)); };

  /* 一条胳膊。h = { x, y, z?, el 肘抬起的角度, palm／roll, bend, side, t, a }。返回立体的 S E W H、手的坐标架、miss 差多少够不到、clip */
  const gwOf = h => h.t === 'grip' ? 1 + max(0, (h.r || 0) - .008) / .014 : 0;
  const palmAt = h => B.palm + (h.t === 'grip' ? .02 * step(.012, .026, h.r || 0) : 0); /* 粗的东西握得靠外，卡在虎口，不压在掌根上 */
  function arm(S0, h, i, o = {}) { const b = basis(o), k = o.al || 1, l1 = B.upper * k, l2 = B.fore * k, hl = palmAt(h) * (h.k || 1), gw = h.gw ?? gwOf(h), clip = []; let x = h.x - S0[0], y = h.y - S0[1], z = h.z ?? depth(x / k, y / k, i, b) * k; const r0 = hypot(x, y, z) || 1e-3, full = (l1 + l2 + hl) * .995;
    const S = girdle(S0, [x, y, z], full, h.shrug); let T = [h.x - S[0], h.y - S[1], z]; const need = len(T); let miss = max(0, need - full); if (miss) T = mul(T, full / need); const H = add(S, T);
    const p0 = pole(b, i); let f = unit(T), W, E, e, g; for (let n = 0; n < 12; n++) { W = add(H, f, -hl); if (g) W = add(add(H, g.d, -hl), g.n, -.014 * gw * (h.k || 1)); let w = add(W, S, -1), d = len(w), dir = unit(w); const Dm = clamp(d, sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * cos((180 - LIM.elbow[1]) * D)), (l1 + l2) * .9995); let q = perp(h.elbow ? add(h.elbow, p0, .08) : p0, dir); q = len(q) < .15 ? unit(add(q, perp(b.lat(i), dir), .3)) : unit(q); const el = clamp(h.el || 0, ...LIM.swivel) * D * sgn(i, b); e = spin(q, dir, el); const c = (l1 * l1 - l2 * l2 + Dm * Dm) / (2 * Dm), m = sqrt(max(0, l1 * l1 - c * c)); E = add(add(S, dir, c), e, m); const cl = []; const u = armLimit(unit(add(E, S, -1)), b, i, cl); E = add(S, u, l1); const fw = unit(add(W, E, -1)); if (n === 11) { clip.push(...cl); const gap = abs(len(add(W, E, -1)) - l2); if (gap > .012) { miss = max(miss, gap); } } f = unit(add(mul(f, .4), fw, .6)); g = wrist(f, e, h, i, b, step(50, 15, ang(u, f) / D), n === 11 ? clip : []); }
    f = unit(add(W, E, -1)); W = add(E, f, l2); const H1 = add(add(W, g.d, hl), g.n, .014 * gw * (h.k || 1)); const loc = { d: [dot(g.d, f), dot(g.d, g.T0), dot(g.d, g.N0)], r: atan2(dot(g.n, g.T0), dot(g.n, g.N0)) }; return { S, E, W, H: H1, f, ...g, loc, miss, clip, flex: ang(unit(add(E, S, -1)), f) / D }; }

  /* 按关节摆：raise 上臂从垂下往上抬多少度（负数往后摆），out 朝哪边抬（0 正前，90 正侧，负数往胸前），bend 肘弯多少度，turn 前臂绕上臂往外（正）或往里（负）转 */
  function joints(i, raise, out, bend, o = {}) { const { body = {}, turn = 0, ...h } = o, b = basis(body), k = body.al || 1, S0 = shoulder(body, i); if (raise < 0) { raise = max(raise, -LIM.back); out = clamp(out, -10, 60); } raise = min(raise, LIM.raise); out = clamp(out, -LIM.across, 110); bend = clamp(bend, ...LIM.elbow);
    const az = add(mul(b.fw, cos(out * D)), b.lat(i), sin(out * D)), u = add(mul(b.up, -cos(raise * D)), az, sin(raise * D)); /* 前臂的零位：胳膊垂着时往正前弯，抬起来以后往上、往里弯。这样取，任何角度都不会失稳 */ const w0 = step(20, 80, raise); let g = unit(add(mul(perp(b.fw, u), 1 - w0), add(mul(az, cos(raise * D)), b.up, sin(raise * D)), w0)); g = spin(g, u, clamp(turn, -75, 85) * D * -sgn(i, b)); const f = add(mul(u, cos(bend * D)), g, sin(bend * D)), V = add(mul(u, B.upper * k), f, B.fore * k + B.palm * (h.k || 1)); let S = S0; for (let n = 0; n < 3; n++) S = girdle(S0, add(add(S, V), S0, -1), (B.upper + B.fore) * k + B.palm * (h.k || 1), h.shrug); const H = add(S, V); /* 连同上臂的方向一起交给 arm，肘就不会在别处另找位置 */ return { x: H[0], y: H[1], z: H[2] - S0[2], elbow: u, ...h }; }

  /* 一条腿：膝只往前弯，脚踝只在活动范围里转。返回 A K F pitch miss clip */
  function leg(A, F, pitch = 0, lean = 0) { const l1 = B.thigh, l2 = B.shin, clip = []; let dx = F[0] - A[0], dy = F[1] - A[1], d = hypot(dx, dy) || 1e-3; const lo = sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * cos((180 - LIM.knee[1]) * D)), hi = (l1 + l2) * .9995; let miss = 0; if (d > hi) miss = d - hi; if (d < lo) { miss = lo - d; clip.push(['膝弯过头', miss]); } const q = clamp(d, lo, hi); dx /= d; dy /= d; if (miss) F = [A[0] + dx * q, A[1] + dy * q]; const c = (l1 * l1 - l2 * l2 + q * q) / (2 * q), m = sqrt(max(0, l1 * l1 - c * c)), K = [A[0] + dx * c - dy * m, A[1] + dy * c + dx * m];
    const th = (atan2(K[0] - A[0], A[1] - K[1]) - lean) / D; if (th > LIM.hip[1] + 4) clip.push(['髋弯过头', (th - LIM.hip[1]) / 90]); if (th < LIM.hip[0] - 8) clip.push(['腿后摆过头', (LIM.hip[0] - th) / 90]); const sh = atan2(F[1] - K[1], F[0] - K[0]) + PI / 2; let p = pitch - sh; p = atan2(sin(p), cos(p)) / D; const p1 = clamp(p, ...LIM.ankle); if (abs(p - p1) > 12) clip.push(['脚踝', abs(p - p1) / 90]); return { A, K, F, pitch: sh + p1 * D, miss, clip, flex: 180 - ang([(A[0] - K[0]) / l1, (A[1] - K[1]) / l1, 0], [(F[0] - K[0]) / l2, (F[1] - K[1]) / l2, 0]) / D }; }

  /* 身体帮忙：腿够不到地先沉胯；手够不到先前倾、移重心。每样都有上限，还差的由检查工具报出来 */
  function assist(o) { const p0 = o.hip || [0, .468], a0 = o.lean || 0, hip = [...p0]; let a = a0; const feet = o.feet || [[.06, .032], [-.06, .032]], R = (u, v) => [hip[0] + u * cos(a) - v * sin(a), hip[1] + u * sin(a) + v * cos(a)]; if (o.assist === 0) return { hip, lean: a }; const sink = () => { for (let n = 0; n < 4; n++) [[.04, 0], [-.045, 0]].forEach((q, j) => { const A = R(...q), dx = feet[j][0] - A[0], m = (B.thigh + B.shin) * .998, d = hypot(dx, feet[j][1] - A[1]); if (d > m && abs(dx) < m) hip[1] = max(p0[1] - .08, hip[1] - (A[1] - feet[j][1] - sqrt(m * m - dx * dx))); }); }; sink();
    if (o.hands) for (let n = 0; n < 6; n++) { let v = 0; for (const j of [0, 1]) { const q = { ...o, hip, lean: a }, S = shoulder(q, j), g = o.hands[j]; if (g.t !== 'grip' && !g.need) continue; const x = g.x - S[0], y = g.y - S[1], z = min(.06, abs(g.z || 0)), r = hypot(x, y, z), miss = r - (B.upper + B.fore + B.palm) * (o.al || 1) * .995 - .028; if (miss > 0 && abs(x / r * miss) > abs(v)) v = x / r * miss; } if (abs(v) < 5e-4) break; hip[0] = clamp(hip[0] + v * .35, p0[0] - .07, p0[0] + .07); a = clamp(a - v * 1.9, a0 - .3, a0 + .3); } sink(); return { hip, lean: a }; }

  /* 手指：每根 [掌指, 近节, 远节] 弯多少度，加张开角；拇指两节的端点（手的局部坐标：沿指 d、朝拇指 t、朝手心 n）。任意两种之间可以逐关节过渡 */
  const F0 = { base: [[.068, .0215], [.071, .007], [.068, -.0075], [.061, -.021]], len: [.044, .05, .046, .036], w: [.0165, .0168, .016, .0145] }, F3 = { base: [[.068, .0195], [.071, 0], [.066, -.019]], len: [.045, .05, .042], w: [.0208, .021, .0195] }, thumb0 = [.02, .019, .004];
  const SHAPE = {
    rest: { f: [[18, 24, 12], [24, 30, 16], [30, 34, 18], [34, 36, 20]], s: [2, 0, -1, -3], th: [[.045, .028, .014], [.066, .025, .02]] },
    open: { f: [[3, 7, 4], [0, 6, 4], [3, 7, 4], [7, 10, 5]], s: [14, 4, -6, -18], th: [[.04, .043, .006], [.056, .058, .009]] },
    flat: { f: [[6, 10, 5], [7, 10, 6], [7, 9, 5], [6, 8, 4]], s: [9, 2, -6, -16], th: [[.043, .034, .009], [.064, .038, .013]] },
    point: { f: [[4, 4, 2], [72, 92, 45], [76, 94, 45], [78, 92, 45]], s: [0, 0, 0, 0], th: [[.044, .024, .02], [.057, .006, .03]] },
    fist: { f: [[78, 94, 45], [80, 96, 45], [80, 96, 45], [80, 94, 45]], s: [0, 0, 0, 0], th: [[.044, .026, .022], [.052, .006, .034]] },
    grip: { f: [[62, 78, 42], [64, 80, 42], [66, 80, 42], [68, 78, 42]], s: [1, 0, 0, -1], th: [[.042, .027, .02], [.05, .012, .037]] },
    hook: { f: [[25, 85, 50], [28, 88, 50], [30, 88, 50], [32, 86, 50]], s: [0, 0, 0, 0], th: [[.045, .027, .012], [.066, .024, .016]] },
    wrap: { f: [[30, 46, 30], [32, 48, 30], [34, 48, 30], [36, 46, 28]], s: [3, 0, -1, -3], th: [[.046, .034, .022], [.066, .026, .044]] },
    pinch: { f: [[48, 48, 20], [42, 50, 26], [36, 46, 26], [30, 42, 24]], s: [0, 0, -1, -2], th: [[.044, .024, .024], [.062, .014, .038]] } };
  const lerpN = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => lerpN(v, b[i], k));
  const mixS = (A, B, k) => ({ f: lerpN(A.f, B.f, k), s: lerpN(A.s, B.s, k), th: lerpN(A.th, B.th, k) });
  const shape = h => { const g = n => typeof n === 'object' ? n : SHAPE[n] || SHAPE.rest, A = h.t === 'grip' && h.r ? mixS(SHAPE.grip, SHAPE.wrap, step(.008, .034, h.r)) : g(h.t); if (!h.from || !(h.mk < 1)) return A; const Q = g(h.from); return { f: lerpN(Q.f, A.f, h.mk), s: lerpN(Q.s, A.s, h.mk), th: lerpN(Q.th, A.th, h.mk) }; };
  /* 手的立体点：palm 掌缘的圆 [点, 半径]，fingers 每根四点，thumb 三点 */
  function handPts(g, h, three) { const k = h.k || 1, M0 = shape(h), md = (a, b) => a.map((v, i) => (v + b[i]) / 2), M = three ? { ...M0, f: [M0.f[0], md(M0.f[1], M0.f[2]), M0.f[3]], s: [M0.s[0], (M0.s[1] + M0.s[2]) / 2, M0.s[3]] } : M0, F = three ? F3 : F0, at = (d, t, n) => add(add(add(g.W, g.d, d * k), g.t, t * k), g.n, n * k), fingers = F.base.map(([d, t], i) => { const s = clamp(M.s[i], -18, 14) * D, a = add(mul(g.d, cos(s)), g.t, sin(s)); let p = at(d, t, 0), q = 0; const P = [p]; [.45, .3, .25].forEach((v, j) => { q += clamp(M.f[i][j], 0, [90, 105, 70][j]) * D; p = add(p, add(mul(a, cos(q)), g.n, sin(q)), v * F.len[i] * k); P.push(p); }); return P; });
    let thumb = [at(...thumb0), at(...M.th[0]), at(...M.th[1])], wrapZ = null;
    /* 握粗的东西（杯子、瓶子）：指头贴着圆柱绕，四指从一边，拇指从另一边。wrapZ 记下每个点在圆柱的朝镜头一面（正）还是背面（负） */
    if (h.t === 'grip' && h.r > .014 && !(h.mk < 1)) { const Cd = palmAt(h), Cn = h.r + .006, wz = []; const ring = (d, t0, t1, L, sg) => { let a = Math.atan2(d - Cd, Cn); const R0 = hypot(d - Cd, Cn), R = h.r + .0075, P = [], z = [], N = 12, span = L / R; for (let j = 0; j <= N; j++) { const u = j / N, q = a + sg * span * u, rr = lerpN(R0, R, min(1, u * 3)); P.push(at(Cd + rr * sin(q), t0 + (t1 - t0) * u, Cn - rr * cos(q))); z.push(add(mul(g.d, sin(q)), g.n, -cos(q))[2]); } wz.push(z); return P; };
      F.base.forEach(([d, t], i) => { fingers[i] = ring(d, t, t, F.len[i] * 1.4, 1); }); thumb = ring(thumb0[0], thumb0[1], .013, .074, -1); wrapZ = wz; }
    return { palm: [[at(.004, .005, 0), .0195 * k], [at(.004, -.005, 0), .0195 * k], [at(.03, .013, .002), .0195 * k], [at(.034, -.0115, 0), .0195 * k], ...F.base.map(([d, t]) => [at(d - .004, t * .96, 0), .0098 * k])], fingers, thumb, wrapZ, w: F.w.map(v => v * k), tw: (three ? .0205 : .0185) * k, s: M.s }; }
  /* 每根手指（食指到小指，再加拇指）在画面里露出几成。画的次序和 fig.js 的 hand 一样：远的先画，手掌在中间，近的后画 */
  function seen(g, h) { const M = handPts(g, h, h.fingers === 4), c = M.palm.map(q => q[0]), z0 = c.reduce((a, q) => a + q[2], 0) / c.length, ps = [...M.fingers.map((P, i) => ({ P, w: M.w[i], z: (P[2][2] + P[3][2]) / 2 })), { P: M.thumb, w: M.tw, z: (M.thumb[1][2] + M.thumb[2][2]) / 2 + .002 }], sd = (x, y, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], k = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(A[0] + dx * k - x, A[1] + dy * k - y); };
    return ps.map((q, i) => { const n = q.P.length - 1; let ok = 0, all = 0; for (let s = 0; s <= 10; s++) { const v = n * (.4 + .6 * s / 10), j = min(n - 1, Math.floor(v)), A = q.P[j], B = q.P[j + 1], u = v - j, dx = B[0] - A[0], dy = B[1] - A[1], l = hypot(dx, dy) || 1; for (const e of [-.35, 0, .35]) { all++; const x = A[0] + dx * u - dy / l * q.w * e, y = A[1] + dy * u + dx / l * q.w * e; if (ps.some((o, m) => m !== i && o.z > q.z && o.P.some((A, t) => t && sd(x, y, o.P[t - 1], A) < o.w / 2)) || q.z <= z0 + .006 && M.palm.some((A, m) => M.palm.some((B, t) => t > m && sd(x, y, A[0], B[0]) < min(A[1], B[1])))) continue; ok++; } } return ok / all; }); }
  return { gwOf, seen, spin, perp, carry, girdle, LIM, B, SHAPE, basis, shoulder, arm, joints, leg, assist, handPts, unit, step };
})();
