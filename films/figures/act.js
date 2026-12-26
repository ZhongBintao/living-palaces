/* 动作与人物库。动作函数返回 fig() 的姿势参数（局部单位：身高 1，脚底 y=0，面朝 +x），用 MOVE.mix 过渡。全部只由 t / k 决定 */
const MOVE = (() => {
const { sin, cos, PI, floor, abs, min, max } = Math;
const seg = (t, a, b) => clamp((t - a) / (b - a || 1e-6), 0, 1), S01 = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), eOut = k => 1 - (1 - clamp(k, 0, 1)) ** 3, eIn = k => clamp(k, 0, 1) ** 3;
const back = k => { k = clamp(k, 0, 1) - 1; return 1 + k * k * (2.7 * k + 1.7); }; // 冲过头再回来
/* 关键帧：keys(t, [[0, 0], [.5, 1], [1, .8]])，段内用 S01；值可以是数组 */
const keys = (t, K, e = S01) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixv(K[i - 1][1], K[i][1], e(seg(t, K[i - 1][0], K[i][0]))); return K[K.length - 1][1]; };
const mixv = (a, b, k) => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mixv(v, b[i] ?? v, k)) : k < .5 ? a : b;
const DEF = { hip: [0, .468], lean: 0, tilt: 0, nk: 0, feet: [[.055, .032], [-.055, .032]], pitch: [0, 0], kn: [1, 1], hands: [{ x: .13, y: .44 }, { x: -.1, y: .43 }] };
const norm = o => { const r = { ...DEF, ...o }; r.hands = [0, 1].map(i => ({ t: 'open', b: -1, k: 1, sp: .22, th: 1, a: 0, ...DEF.hands[i], ...(o.hands || [])[i] })); return r; };
/* 两个姿势之间插值；手型在中点切换 */
const mixP = (A, B, k) => { if (k <= 0) return norm(A); if (k >= 1) return norm(B); const a = norm(A), b = norm(B), r = { ...(k < .5 ? a : b) }; for (const q of ['hip', 'lean', 'tilt', 'nk', 'feet', 'pitch']) r[q] = mixv(a[q], b[q], k); r.hands = [0, 1].map(i => { const u = a.hands[i], v = b.hands[i], o = { ...(k < .5 ? u : v) }; for (const q of ['x', 'y', 'k', 'sp', 'a']) o[q] = mixv(u[q], v[q], k); return o; }); return r; };
/* 站：呼吸、重心轻移 */
const stand = (t, s = 0, o = {}) => { const b = sin(t * 1.9 + s * 2.1), w = sin(t * .7 + s * 1.3); return norm({ hip: [w * .006, .468 + b * .0015], lean: .01 * w, tilt: .015 * sin(t * .9 + s), feet: [[.06, .032], [-.055, .032]], hands: [{ x: .125 + b * .003, y: .435 + b * .004 }, { x: -.1 + b * .003, y: .43 + b * .004 }], ...o }); };
/* 走：ph 以“圈”计（1 圈两步）。脚不打滑：人每前进 STRIDE 个身高走一圈。用 walkX(已走距离/身高) */
const STRIDE = .72, ST = .6;
const foot = (u, a, lift) => { u = ((u % 1) + 1) % 1; if (u < ST) { const k = u / ST; return [a * (1 - 2 * k), .032 + (k > .72 ? (k - .72) * .11 : 0), k < .12 ? .25 * (1 - k / .12) : k > .72 ? -(k - .72) * 1.9 : 0]; } const k = (u - ST) / (1 - ST); return [a * (-1 + 2 * S01(k)), .063 * (1 - k) * (k < .3 ? 1 : 1) + .032 * k + lift * sin(k * PI), lerp(-.53, .25, S01(k))]; };
const walk = (ph, o = {}) => { const a = (o.stride || STRIDE) * ST / 2, A = foot(ph, a, .045), B = foot(ph + .5, a, .045), sw = sin(ph * TAU + .5), am = o.arm ?? .13, y = .449 - .01 * cos(ph * 2 * TAU + .3); return norm({ hip: [.008, y], lean: o.lean ?? .05, tilt: .012 * sin(ph * 2 * TAU), feet: [[A[0], A[1]], [B[0], B[1]]], pitch: [A[2], B[2]], hands: [{ x: .02 - am * sw, y: .455 + .02 * abs(sw) }, { x: .0 + am * sw, y: .45 + .02 * abs(sw) }], ...o.o }); };
const walkX = (dist, o = {}) => walk(dist / (o.stride || STRIDE), o);
/* 跑 */
const run = (ph, o = {}) => { const f = u => { u = ((u % 1) + 1) % 1; if (u < .35) { const k = u / .35; return [.2 - .42 * k, .032 + (k > .6 ? (k - .6) * .15 : 0), -k * .6]; } const k = (u - .35) / .65; return [-.22 + .42 * S01(k), .09 + .14 * sin(k * PI) * (1 - k * .3) - .058 * k, -.6 - .5 * sin(k * PI) + .8 * k]; }, A = f(ph), B = f(ph + .5), s = sin(ph * TAU + .6); return norm({ hip: [0, .45 + .02 * abs(sin(ph * TAU))], lean: .2, feet: [A.slice(0, 2), B.slice(0, 2)], pitch: [A[2], B[2]], hands: [{ x: .12 - .13 * s, y: .62 + .05 * s, t: 'grip', a: 1.4 }, { x: .05 + .15 * s, y: .6 - .05 * s, t: 'grip', a: 1.4 }], ...o.o }); };
/* 鞠躬 / 弯腰，k 0–1 */
const bow = (k, o = {}) => norm({ hip: [-.05 * k, .466 - .01 * k], lean: -.02 - .95 * k * (o.deep || 1), tilt: -.25 * k, hands: [{ x: lerp(.12, .2, k), y: lerp(.44, .5, k) }, { x: lerp(-.1, .16, k), y: lerp(.43, .44, k) }], ...o.o }, 0);
/* 蹲：脚跟抬起，手可另给 */
const crouch = (k, o = {}) => norm({ hip: [-.06 * k, lerp(.468, .2, k)], lean: -.42 * k, tilt: .22 * k, feet: [[.09, .032], [lerp(-.055, -.07, k), lerp(.032, .06, k)]], pitch: [0, -.5 * k], hands: [{ x: lerp(.13, .24, k), y: lerp(.44, .3, k) }, { x: lerp(-.1, .14, k), y: lerp(.43, .27, k) }], ...o.o });
const kneel = (k, o = {}) => norm({ hip: [-.02 * k, lerp(.468, .25, k)], lean: -.12 * k, feet: [[lerp(.055, .19, k), .032], [lerp(-.055, -.25, k), lerp(.032, .055, k)]], pitch: [0, -1.25 * k], kn: [1, 1], hands: [{ x: lerp(.13, .24, k), y: lerp(.44, .42, k) }, { x: lerp(-.1, .16, k), y: lerp(.43, .38, k) }], ...o.o });
/* 欢呼：双手举高；wave：单手挥 */
const cheer = (t, s = 0, k = 1) => { const b = abs(sin(t * 5 + s * 2)); return mixP(stand(t, s), norm({ hip: [0, .455 + .012 * b * k], lean: .06, feet: [[.07, .032], [-.07, .032]], hands: [{ x: .17 + .02 * sin(t * 5 + s), y: .98 + .06 * b, b: -1, sp: .5, k: 1.05 }, { x: -.2 + .02 * sin(t * 5 + s + 1), y: .96 + .06 * b, b: 1, sp: .5, th: -1, k: 1.05 }] }), k); };
const wave = (t, s = 0, k = 1) => mixP(stand(t, s), norm({ lean: .02, hands: [{ x: .27 + .05 * sin(t * 8 + s), y: .98 + .012 * cos(t * 8 + s), sp: .5, b: -1, k: 1.08 }, { x: -.1, y: .43 }] }), k);
/* 指、递、捧：手到 (x,y) */
const reach = (x, y, k = 1, o = {}) => mixP(stand(0, o.s || 0), norm({ lean: o.lean ?? -.08, hands: [{ x, y, t: o.t || 'open', sp: .25, a: o.a || 0, k: 1.05 }, o.two ? { x: x - .03, y: y - .03, t: o.t || 'open', a: o.a || 0, k: 1.05 } : { x: -.08, y: .44 }] }), k);
const point = (k, o = {}) => reach(o.x ?? .36, o.y ?? .74, k, { t: 'point', lean: -.04, ...o });
/* 双手握一根杆（铲子、旗杆、扫帚）：杆过 (x,y)，角 a，两手相距 gap */
const hold = (x, y, a, o = {}) => { const g = o.gap ?? .2; return norm({ lean: o.lean ?? 0, hip: o.hip || [0, .44], feet: o.feet || [[.1, .032], [-.09, .032]], tilt: o.tilt || 0, hands: [{ x: x - cos(a) * g / 2, y: y - sin(a) * g / 2, t: 'grip', a, b: -1, k: 1.08 }, { x: x + cos(a) * g / 2, y: y + sin(a) * g / 2, t: 'grip', a, b: -1, k: 1.08 }], ...o.o }); };
/* 拉绳：往后仰，k 是用力（0 松 1 满）。绳方向 a（弧度，指向远端） */
const pull = (k, a = .35, o = {}) => { const d = .055, x = .3 - .05 * k, y = .69 - .02 * k; return norm({ hip: [-.05 - .05 * k, .4 - .035 * k], lean: .16 + .2 * k, tilt: .05, feet: [[.24, .035], [.05, .035]], pitch: [.12 * k, .02], al: 1.12, hands: [{ x: x + cos(a) * d, y: y + sin(a) * d, t: 'grip', a, b: -1, k: 1.12 }, { x: x - cos(a) * d, y: y - sin(a) * d, t: 'grip', a, b: -1, k: 1.12 }], ...o.o }); };
/* 擦汗：前臂抹过额头 */
const wipe = (t, k = 1) => mixP(stand(t), norm({ tilt: .12, lean: .05, hands: [{ x: .13, y: .45 }, { x: .1 + .035 * sin(t * 6), y: .905, t: 'open', b: -1, sp: .1, k: 1.05 }] }), k);
const shrug = k => mixP(stand(0), norm({ tilt: .12, nk: -.02 * k, hands: [{ x: .26, y: .58, sp: .45, b: -1 }, { x: -.2, y: .57, sp: .45, b: 1, th: -1 }] }), k);
const hips = (t, s = 0) => stand(t, s, { hands: [{ x: .1, y: .49, b: 1, sp: .1 }, { x: -.06, y: .49, b: -1.0, sp: .1 }] });
/* 眨眼：每 2.4–4.6 秒一次，约 0.13 秒；说话：张合的嘴 */
const blink = (t, s = 0) => { const P = 2.4 + hash(s, 71) * 2.2, u = (t + hash(s, 72) * P) % P; return u < .13; };
const talk = (t, s = 0, a = 'o', b = 'smile') => hash(floor(t * 8), s + 5) < .55 ? a : b;
/* 转头：T 从 1（朝右前）经 0（正面）到 -1（朝左前）。返回要并进 F / fig 的参数 */
const turn = T => ({ yaw: min(1, abs(T)), flipHead: T < 0 });
return { seg, S01, eOut, eIn, back, keys, mix: mixP, mixv, norm, stand, walk, walkX, run, bow, crouch, kneel, cheer, wave, reach, point, hold, pull, wipe, shrug, hips, blink, talk, turn, STRIDE, DEF };
})();

/* 画一个人：person(p, x, y, h, 名字或设定, 姿势, 选项)
   选项：f 朝向(1 右 -1 左) t 时间(眨眼) face 覆盖 F 的字段 L 覆盖衣服 T 转头(1…0…-1) back 背面 shadow(false 关/对象给 cast) seed lw */
function person(p, x, y, h, who, pose, o = {}) {
  const C = typeof who === 'string' ? CASTING[who] : who, s = o.seed ?? (typeof who === 'string' ? [...who].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) & 1023 : 1), f = o.f || 1, F = { ...C.F, ...o.face };
  if (o.t != null && !(o.face && o.face.eyes) && F.eyes !== 'half' && MOVE.blink(o.t, s)) F.eyes = 'shut'; if (o.T != null) { const q = MOVE.turn(o.T); F.yaw = q.yaw; F.flipHead = q.flipHead; } const L = { ...C.L, ...o.L }; if (o.back) { F.back = 1; L.back = 1; }
  if (o.shadow !== false) FIG.cast(p, x, y, h, { feet: (pose.feet || MOVE.DEF.feet).map(q => q[0] * f), a: .3, ...o.shadow });
  FIG.fig(p, x, y, h, { hs: C.hs, sw: C.sw, ...pose, seed: s, f, lw: o.lw ?? clamp(.55 + h * .16, .7, 1.9), L, F, ...o.fig });
}
