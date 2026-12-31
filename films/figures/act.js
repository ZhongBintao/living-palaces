/* 动作与人物库。动作函数返回 fig() 的姿势参数（局部单位：身高 1，脚底 y=0，面朝 +x），用 MOVE.mix 过渡。全部只由 t / k 决定 */
const MOVE = (() => {
const { sin, cos, PI, floor, abs, min, max } = Math;
const seg = (t, a, b) => clamp((t - a) / (b - a || 1e-6), 0, 1), S01 = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), eOut = k => 1 - (1 - clamp(k, 0, 1)) ** 3, eIn = k => clamp(k, 0, 1) ** 3;
const back = k => { k = clamp(k, 0, 1) - 1; return 1 + k * k * (2.7 * k + 1.7); }; // 冲过头再回来
/* 关键帧：keys(t, [[0, 0], [.5, 1], [1, .8]])，段内用 S01；值可以是数组 */
const keys = (t, K, e = S01) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixv(K[i - 1][1], K[i][1], e(seg(t, K[i - 1][0], K[i][0]))); return K[K.length - 1][1]; };
const mixv = (a, b, k) => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mixv(v, b[i] ?? v, k)) : k < .5 ? a : b;
const DEF = { hip: [0, .473], lean: 0, tilt: 0, nk: 0, feet: [[.055, .032], [-.055, .032]], pitch: [0, 0], hands: [{ x: .118, y: .415 }, { x: -.05, y: .412 }] };
/* J(手, 抬, 朝外, 肘弯, {…})：按关节摆一只胳膊，角度单位是度。手 0 远 1 近；抬：0 垂下 90 平举 170 举过头，负数往后摆；朝外：0 正前 90 正侧，负数横到胸前；肘弯：0 直 140 弯到底。
   {} 里可写 turn 前臂往外（正）往里（负）转，t 手形（rest open flat point fist grip hook pinch），palm 掌心朝向（up down front back in out cam away），bend 手腕往手心弯，side 往拇指偏，body 当时的 hip／lean／back */
const J = (i, raise, out, bend, o) => RIG.joints(i, raise, out, bend, o);
/* 垂在身边的手默认放松，其余没写手形的也按放松处理；要张开、要摊平就写 t */
const norm = o => { const r = { ...DEF, ...o }; r.hands = [0, 1].map(i => ({ t: 'rest', k: 1, a: 0, ...DEF.hands[i], ...(o.hands || [])[i] })); return r; };
/* 两个姿势之间过渡。手绕着肩在立体空间里走弧线，从身前或身侧经过；幅度大时先屈肘；手形逐个指节变；手腕在途中拖后一点。
   via:'side'|'front' 指定从哪边走；不写时，终点或起点的手在身侧就走身侧 */
const mixP = (A, B, k) => { if (k <= 0) return norm(A); if (k >= 1) return norm(B); const as = P => ({ ...P, ...RIG.assist(P) }), a = as(norm(A)), b = as(norm(B)), r = { ...(k < .5 ? a : b) }; for (const q of ['hip', 'lean', 'tilt', 'nk', 'feet', 'pitch']) r[q] = mixv(a[q], b[q], k); if (a.al || b.al) r.al = lerp(a.al || 1, b.al || 1, k); const bell = 4 * k * (1 - k);
  r.hands = [0, 1].map(i => { const u = a.hands[i], v = b.hands[i], o = { ...(k < .5 ? u : v) }, ba = RIG.basis(r), pos = (h, P) => { const S = RIG.shoulder({ ...P, back: r.back }, i), g = RIG.arm(S, h, i, { ...P, back: r.back }); return { g, v: [h.x - S[0], h.y - S[1], h.z ?? g.H[2] - S[2]], e: RIG.unit([0, 1, 2].map(e => g.E[e] - g.S[e])), r: RIG.unit([0, 1, 2].map(e => g.W[e] - g.S[e])) }; }, pa = pos(u, a), pb = pos(v, b), p = pa.v, q = pb.v, lp = Math.hypot(...p) || 1e-3, lq = Math.hypot(...q) || 1e-3, up = p.map(e => e / lp), uq = q.map(e => e / lq), sw = Math.acos(clamp(up[0] * uq[0] + up[1] * uq[1] + up[2] * uq[2], -1, 1));
    const L = ba.lat(i), sd = e => e[0] * L[0] + e[2] * L[2], via = v.via || u.via || (max(sd(up), sd(uq)) > .45 ? 'side' : 'front'), W = via === 'side' ? [0, 1, 2].map(e => L[e] * .85 + ba.fw[e] * .35) : [0, 1, 2].map(e => L[e] * .25 + ba.fw[e]), ww = 2 * k * (1 - k) * S01(seg(sw, .7, 2.6)) * 1.1, d0 = [0, 1, 2].map(e => (1 - k) ** 2 * up[e] + k * k * uq[e] + 2 * k * (1 - k) * (up[e] + uq[e]) / 2 + ww * W[e]), dl = Math.hypot(...d0) || 1, d = lerp(lp, lq, k) * (1 - .26 * bell * S01(seg(sw, .5, 2.2))), S = RIG.shoulder(r, i);
    o.x = S[0] + d0[0] / dl * d; o.y = S[1] + d0[1] / dl * d; o.z = d0[2] / dl * d; { /* 肘：两头的肘向跟着手臂一起转过来，再绕着手臂插值 */ const D0 = d0.map(e => e / dl), E = P => RIG.unit(RIG.perp(RIG.carry(RIG.unit(RIG.perp(P.e, P.r)), P.r, D0), D0)), ea = E(pa), eb = E(pb), c = [ea[1] * eb[2] - ea[2] * eb[1], ea[2] * eb[0] - ea[0] * eb[2], ea[0] * eb[1] - ea[1] * eb[0]]; o.elbow = RIG.spin(ea, D0, Math.atan2(c[0] * D0[0] + c[1] * D0[1] + c[2] * D0[2], ea[0] * eb[0] + ea[1] * eb[1] + ea[2] * eb[2]) * k); delete o.el; } for (const e of ['k', 'bend', 'side', 'shrug']) o[e] = lerp(u[e] ?? (e === 'k' ? 1 : 0), v[e] ?? (e === 'k' ? 1 : 0), k); o.bend = clamp(-26 * bell * S01(seg(sw, .4, 1.6)) * (uq[1] > up[1] ? -1 : 1), -60, 65);
    /* 手的朝向：按“相对前臂翻了多少、腕弯了多少”插值，途中始终是腕子转得到的角度；手形逐个指节变 */ o.loc = { d: [0, 1, 2].map(e => lerp(pa.g.loc.d[e], pb.g.loc.d[e], k)), r: lerp(pa.g.loc.r, pb.g.loc.r, k) };
    if (u.t === 'grip' && v.t === 'grip') { let e = v.a - u.a; while (e > PI / 2) e -= PI; while (e < -PI / 2) e += PI; o.a = u.a + e * k; } o.gw = lerp(u.gw ?? (u.t === 'grip' ? 1 : 0), v.gw ?? (v.t === 'grip' ? 1 : 0), k); if (u.t !== v.t) { o.from = u.t; o.t = v.t; o.mk = S01(seg(k, .15, .9)); } o.face = u.face || v.face; return o; }); return r; };
/* 站：呼吸、重心轻移 */
const stand = (t, s = 0, o = {}) => { const b = sin(t * 1.9 + s * 2.1), w = sin(t * .7 + s * 1.3), bd = { hip: [w * .006, .473 + b * .001], lean: .01 * w }; return norm({ ...bd, tilt: .015 * sin(t * .9 + s), feet: [[.06, .032], [-.055, .032]], hands: [J(0, 6 + b, 25, 16, { body: bd, turn: -18 }), J(1, 3 + b, 25, 18, { body: bd, turn: -18 })], ...o }); };
/* 走：ph 以“圈”计（1 圈两步）。脚不打滑：人每前进 STRIDE 个身高走一圈。用 walkX(已走距离/身高)。胯的高低由脚反推：迈开时低，单脚站直时高 */
const STRIDE = .72, ST = .6;
const foot = (u, a, lift) => { u = ((u % 1) + 1) % 1; if (u < ST) { const k = u / ST; return [a * (1 - 2 * k), .032 + (k > .7 ? (k - .7) ** 2 * .85 : 0), k < .14 ? .25 * (1 - k / .14) : k > .7 ? -(k - .7) * 2.3 : 0]; } const k = (u - ST) / (1 - ST); return [a * (-1 + 2 * S01(k)), .1085 * (1 - k) + .032 * k + lift * sin(k * PI), lerp(-.69, .25, S01(k))]; };
const ride = (F, top, lo) => { let y = top, n = 9; const c = F.map(([x, h], i) => h + Math.sqrt(max(.01, .4425 ** 2 - (x - (i ? -.045 : .04)) ** 2))).concat(top); y = -Math.log(c.reduce((s, v) => s + Math.exp(-v * 160), 0)) / 160; return max(lo, y); };
const walk = (ph, o = {}) => { const a = (o.stride || STRIDE) * ST / 2, A = foot(ph, a, .035), B = foot(ph + .5, a, .035), _ = (A[0] += .04, B[0] -= .045), /* 两脚各在自己的胯下 */ sw = sin(ph * TAU + .5), am = (o.arm ?? .13) / .13, bd = { hip: [.004, ride([A, B], .46, .4)], lean: o.lean ?? -.04 }, /* 远手往后摆时收小、屈肘，免得半截手从衣摆下、两腿之间露出来 */ H = (i, s) => J(i, 2 + (i || s > 0 ? 24 : 8) * am * s, 12, 18 + (s > 0 ? 16 * s : i ? 0 : -42 * s) * am, { body: bd, turn: -10 }); return norm({ ...bd, tilt: .012 * sin(ph * 2 * TAU), feet: [[A[0], A[1]], [B[0], B[1]]], pitch: [A[2], B[2]], hands: [H(0, -sw), H(1, sw)], ...o.o }); };
const walkX = (dist, o = {}) => walk(dist / (o.stride || STRIDE), o);
/* 跑：肘弯约 90 度，前后摆 */
const run = (ph, o = {}) => { const f = u => { u = ((u % 1) + 1) % 1; if (u < .35) { const k = u / .35; return [.17 - .37 * k, .032 + (k > .5 ? (k - .5) ** 2 * .22 : 0), .1 - k * .75]; } const k = (u - .35) / .65; return [-.2 + .37 * S01(k), .087 * (1 - k) + .032 * k + .15 * sin(k * PI) * (1 - k * .25), -.65 - .55 * sin(k * PI) + .75 * k]; }, A = f(ph), B = f(ph + .5), _ = (A[0] += .03, B[0] -= .035), s = sin(ph * TAU + .6), bd = { hip: [0, min(.452, ride([A, B], .462, .38)) + .012 * abs(sin(ph * TAU))], lean: -.16 }; return norm({ ...bd, feet: [A.slice(0, 2), B.slice(0, 2)], pitch: [A[2], B[2]], hands: [J(0, -2 - 38 * s, 8, 88 - 12 * s, { body: bd, turn: 6, t: 'fist' }), J(1, -2 + 38 * s, 8, 88 + 12 * s, { body: bd, turn: 6, t: 'fist' })], ...o.o }); };
/* 鞠躬 / 弯腰，k 0–1 */
const bow = (k, o = {}) => { const bd = { hip: [-.05 * k, .478], lean: -.02 - .95 * k * (o.deep || 1) }; return norm({ ...bd, tilt: -.12 * k, hands: [J(0, 6 + 34 * k, 20, 16, { body: bd }), J(1, 3 + 34 * k, 20, 18, { body: bd })], ...o.o }); };
/* 蹲：脚跟抬起，前臂搭在膝上，手可另给 */
const crouch = (k, o = {}) => { const bd = { hip: [-.07 * k, lerp(.473, .2, k)], lean: -.42 * k }; return norm({ ...bd, tilt: .1 * k, feet: [[.09, .032], [lerp(-.055, -.05, k), lerp(.032, .06, k)]], pitch: [0, -.5 * k], hands: [J(0, lerp(6, 48, k), 15, lerp(16, 40, k), { body: bd }), J(1, lerp(3, 40, k), 10, lerp(18, 48, k), { body: bd })], ...o.o }); };
const kneel = (k, o = {}) => { const bd = { hip: [-.02 * k, lerp(.473, .252, k)], lean: -.08 * k }; return norm({ ...bd, feet: [[lerp(.055, .19, k), .032], [lerp(-.055, -.25, k), lerp(.032, .055, k)]], pitch: [0, -1.25 * k], hands: [J(0, lerp(6, 38, k), 5, lerp(16, 42, k), { body: bd }), J(1, lerp(3, 10, k), 20, lerp(18, 28, k), { body: bd })], ...o.o }); };
/* 欢呼：双手举高；wave：单手挥，上臂基本不动，前臂绕肘摆，手腕慢半拍 */
const cheer = (t, s = 0, k = 1) => { const b = abs(sin(t * 5 + s * 2)), bd = { hip: [0, .455 + .012 * b * k], lean: 0 }, w = 9 * cos(t * 10 + s); return mixP(stand(t, s), norm({ ...bd, feet: [[.07, .032], [-.07, .032]], hands: [J(0, 142 + 8 * b, 78, 42 - 14 * b, { body: bd, t: 'open', palm: 'front', side: w, via: 'side' }), J(1, 142 + 8 * b, 78, 42 - 14 * b, { body: bd, t: 'open', palm: 'front', side: -w, via: 'side' })] }), k); };
const wave = (t, s = 0, k = 1) => { const u = t * 8 + s, bd = { lean: .02 }; return mixP(stand(t, s), norm({ ...bd, hands: [J(0, 98 + 3 * sin(u - .5), 62, 84 + 17 * sin(u), { body: bd, t: 'open', palm: 'cam', side: 13 * cos(u - .3) }), J(1, 3, 25, 18, { body: bd })] }), k); };
/* 指、递、捧：手到 (x,y)。two 两只手一起（默认掌心朝上，托着）；够不着时身体会跟过去 */
const reach = (x, y, k = 1, o = {}) => { const h = { t: o.t || 'flat', palm: o.palm ?? (o.t ? undefined : 'offer'), a: o.a || 0, need: 1 }; return mixP(stand(0, o.s || 0), norm({ lean: o.lean ?? -.05, hands: [{ x, y, ...h }, o.two ? { x: x - .05, y: y - .025, ...h } : { ...J(1, 3, 25, 18) }] }), k); };
const point = (k, o = {}) => reach(o.x ?? .37, o.y ?? .8, k, { t: 'point', lean: -.02, palm: 'down', ...o });
/* 双手握一根杆（铲子、旗杆、扫帚）：杆过 (x,y)，角 a，两手相距 gap（近手在下） */
const hold = (x, y, a, o = {}) => { const g = o.gap ?? .2; return norm({ lean: o.lean ?? 0, hip: o.hip || [0, .455], feet: o.feet || [[.09, .032], [-.08, .032]], tilt: o.tilt || 0, hands: [{ x: x + cos(a) * g / 2, y: y + sin(a) * g / 2, t: 'grip', a, thumb: 1 }, { x: x - cos(a) * g / 2, y: y - sin(a) * g / 2, t: 'grip', a, thumb: 1 }], ...o.o }); };
/* 拉绳：k 是用力（0 松 1 满），满时身体后仰、腿蹬直、胳膊拉直。绳方向 a（弧度，指向远端），过两只拳头 */
const pull = (k, a = .35, o = {}) => { const d = .055, x = .27 - .02 * k, y = .64 - .02 * k; return norm({ hip: [-.05 - .06 * k, .42 - .03 * k], lean: .1 + .2 * k, tilt: -.04, feet: [[.2, .035], [.0, .035]], pitch: [.1 * k, 0], hands: [{ x: x + cos(a) * d, y: y + sin(a) * d, t: 'grip', a, thumb: 1 }, { x: x - cos(a) * d, y: y - sin(a) * d, t: 'grip', a, thumb: 1 }], ...o.o }); };
/* 擦汗：手背抹过额头，肘抬在身侧，不挡脸 */
const wipe = (t, k = 1) => mixP(stand(t), norm({ tilt: .1, lean: .04, hands: [J(0, 6, 25, 16), { x: .012 + .018 * sin(t * 6), y: .972, z: .1, el: 80, t: 'rest', palm: 'away', via: 'side', face: 1 }] }), k);
/* 耸肩：肩耸起，上臂贴着身体，前臂往两边摊开，掌心朝上 */
const shrug = k => mixP(stand(0), norm({ tilt: .12, nk: -.018 * k, hands: [0, 1].map(i => J(i, 14, 55, 80, { turn: i ? 72 : 48, shrug: 1, t: 'flat', palm: 'offer', bend: i ? -25 : 0 })) }), k);
/* 叉腰：手腕搭在胯上，肘朝外 */
const hips = (t, s = 0) => stand(t, s, { hands: [{ x: .118, y: .515, z: .02, el: 60, t: 'rest', palm: 'back', bend: 20 }, { x: -.098, y: .52, z: .05, el: 60, t: 'rest', palm: 'back', bend: 20 }] });
/* 眨眼：每 2.4–4.6 秒一次，约 0.13 秒；说话：张合的嘴 */
const blink = (t, s = 0) => { const P = 2.4 + hash(s, 71) * 2.2, u = (t + hash(s, 72) * P) % P; return u < .13; };
const talk = (t, s = 0, a = 'o', b = 'smile') => hash(floor(t * 8), s + 5) < .55 ? a : b;
/* 转头：T 从 1（朝右前）经 0（正面）到 -1（朝左前）。返回要并进 F / fig 的参数 */
const turn = T => ({ yaw: min(1, abs(T)), flipHead: T < 0 });
return { seg, S01, eOut, eIn, back, keys, mix: mixP, J, mixv, norm, stand, walk, walkX, run, bow, crouch, kneel, cheer, wave, reach, point, hold, pull, wipe, shrug, hips, blink, talk, turn, STRIDE, DEF };
})();

/* 画一个人：person(p, x, y, h, 名字或设定, 姿势, 选项)
   选项：f 朝向(1 右 -1 左) t 时间(眨眼) face 覆盖 F 的字段 L 覆盖衣服 T 转头(1…0…-1) back 背面 shadow(false 关/对象给 cast) seed lw */
function person(p, x, y, h, who, pose, o = {}) {
  const C = typeof who === 'string' ? CASTING[who] : who, s = o.seed ?? (typeof who === 'string' ? [...who].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) & 1023 : 1), f = o.f || 1, F = { ...C.F, ...o.face };
  if (o.t != null && !(o.face && o.face.eyes) && F.eyes !== 'half' && MOVE.blink(o.t, s)) F.eyes = 'shut'; if (o.T != null) { const q = MOVE.turn(o.T); F.yaw = q.yaw; F.flipHead = q.flipHead; } const L = { ...C.L, ...o.L }; if (o.back) { F.back = 1; L.back = 1; }
  if (o.shadow !== false) FIG.cast(p, x, y, h, { feet: (pose.feet || MOVE.DEF.feet).map(q => q[0] * f), a: .3, ...o.shadow });
  FIG.fig(p, x, y, h, { hs: C.hs, sw: C.sw, ...pose, seed: s, f, lw: o.lw ?? clamp(.55 + h * .16, .7, 1.9), L, F, ...o.fig });
}
