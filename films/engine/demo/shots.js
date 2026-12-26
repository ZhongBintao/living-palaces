/* 示例片：8 秒，三个镜头。演示图层缓存、三维机位、人物、动物、转场。画面只由 t 决定。故事随便编的，别照着做 */
(() => {
const { sin, cos, max, PI } = Math;
/* 不动的背景放进 LAYER，只画一次。几个镜头共用一张，横着移动就有了行进感 */
const sky = () => LAYER('demo-sky', q => { q.grad(-15, 7, 30, 17.5, [[0, '#f4ead0'], [.4, '#d3dcd4'], [1, '#a9c6cf']]); q.seed(3, () => { for (const [x, y, w] of [[-8, 19, 5], [1, 21, 4], [9, 18, 6]]) V.cloud(q, x, y, w, x); }); }, { x0: -15, x1: 15 });
const hills = () => LAYER('demo-hills', q => { q.blob([-24, 5, -18, 9.4, -9, 8.2, -3, 10.2, 5, 8.6, 12, 10.4, 20, 8, 26, 5, 24, 3, -24, 3], '#a9b591', .8, NP); for (let i = 0; i < 17; i++) V.tree(q, -21 + i * 2.7 + hash(i, 1), 7.2 + hash(i, 2), 1.6 + hash(i, 3), i); }, { x0: -24, x1: 24, y0: 2, y1: 14 });
const meadow = () => LAYER('demo-grass', q => { q.wash(-24, -8.4, 48, 16.2, '#a7b375'); q.grad(-24, -8.4, 48, 16.2, [[0, 'rgba(92,112,80,.45)'], [1, 'rgba(92,112,80,0)']]); const c = q.c; c.beginPath(); for (let i = 0; i < 900; i++) { const u = hash(i, 11), y = 7.4 - 15.5 * u, x = -24 + hash(i, 12) * 48, h = .12 + u * .6; c.moveTo(x, y); c.quadraticCurveTo(x + .05, y + h * .6, x + h * (hash(i, 13) - .4), y + h); } q.ink(.8, '#5c7050'); }, { x0: -24, x1: 24, y1: 8 });
const bg = (p, dx) => { sky().draw(p, { x: dx * .1 }); hills().draw(p, { x: dx * .35 }); meadow().draw(p, { x: dx }); };
/* 风筝：局部坐标以米为单位，线头在 (0,0)。会动的东西用平移旋转，外面包 p.seed，线条就不闪 */
const kite = (p, x, y, s, r, t) => { const c = p.c, X = p.px; c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); p.px = X * s; p.poly([0, -.5, .36, .12, 0, .5, -.36, .12], '#b5523a', 1.4, NP); p.poly([0, -.5, .36, .12, 0, .5], dark('#b5523a', .14), 0); p.lines([[0, -.5, 0, .5], [-.36, .12, .36, .12]], 1);
  const T = []; for (let i = 0; i <= 12; i++) T.push(sin(i * .8 - t * 7) * .05 * i / 6, -.5 - i * .075); p.pline(T, 1.1); for (let i = 3; i <= 12; i += 3) { const a = T[i * 2], b = T[i * 2 + 1]; p.poly([a, b, a - .09, b + .05, a - .09, b - .05], '#e0b04a', .8, NP); p.poly([a, b, a + .09, b + .05, a + .09, b - .05], '#e0b04a', .8, NP); } p.px = X; c.restore(); };
const string = (p, x0, y0, x1, y1, sag) => { const c = p.c; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - sag, x1, y1); p.ink(.8, '#5d4632'); };

/* 1A 举着风筝等风。举高 → 等 → 肩一垮；结尾落叶盖满 */
SHOT('1A', { draw(p, t, d) {
  bg(p, 0); const up = eBack(seg(t, .3, .8)), sigh = S01(seg(t, 1.5, 1.9)), h = 7.6, x = -1.2, y = .9;
  const hx = lerp(.2, .24, up), hy = lerp(.55, .98, up) - sigh * .3, pose = MOVE.mix(MOVE.stand(t, 1), MOVE.reach(hx, hy, 1, { t: 'grip' }), S01(seg(t, .1, .4)));
  person(p, x, y, h, 'kidNow', pose, { t, face: sigh > .5 ? { mouth: 'flat', eyes: 'half' } : { mouth: 'smile' } });
  p.seed(20, () => kite(p, x + hx * h + .9, y + hy * h + 1.3 - sigh * .8, 3.6, -.25 - sigh * .7 + sin(t * 2) * .02, sigh > .5 ? 0 : t * .3));
  if (t > d - .5) TR.leaves(p, S01(seg(t, d - .5, d - 1 / 30)));
} });

/* 1B 跑。位移和步子用同一个数，脚才不打滑；风筝在地上拖 */
SHOT('1B', { draw(p, t, d) {
  const run = 5.2 * max(0, t - .1), h = 6.2, x = 1.6; bg(p, 5 - run); /* 人留在画面中间，背景往后退 */
  const ph = run / h / .9, k = x - 5.3 + sin(t * 9) * .15, ky = 1.0 + Math.abs(sin(t * 11)) * .35;
  string(p, x + .5, 1 + h * .55, k + .6, ky + .5, .5); p.seed(20, () => kite(p, k, ky + .4, 2.8, 1.5 + sin(t * 11) * .22, t));
  person(p, x, 1, h, 'kidNow', MOVE.run(ph), { t, face: { mouth: 'grit', brow: [-.2, .5, 1.2] } });
  for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; p.seed(30 + i, () => p.circ(k - .8 - u * 1.8, 1 + u * .5, .16 + u * .3, `rgba(222,205,170,${.7 * (1 - u)})`, 0)); }
  if (t < .45) TR.leaves(p, 1 - S01(seg(t, 1 / 30, .45)));
} });

/* 1C 狗叼着线跑远，风筝起来了。CAM 是真三维机位：狗从近处跑向右前方 */
SHOT('1C', { draw(p, t, d) {
  const C = CAM({ x: 0, h: 1.5, d: 0, fo: 26, hz: 7.4 }); bg(p, -2 - t * .5);
  const X = lerp(-1.5, 1.5, t / d), D = lerp(6.2, 8.6, t / d), up = S01(seg(t, .1, 1.6)), hop = MOVE.run(t * 2.4);
  const [mx, my, ms] = C.pr(X + .62, D, .72), kx = lerp(-5.4, -3.6, up) + sin(t * 1.7) * .5, ky = lerp(5, 18, up) + sin(t * 2.3) * .4;
  C.person(p, X - 1.5, D + 1.4, 'kidNow', hop, { t, face: { mouth: 'laugh', eyes: 'happy' } });
  string(p, mx, my, kx, ky - 1, 1.4 * (1 - up) + .5); p.seed(20, () => kite(p, kx, ky, 3.4, -.3 + sin(t * 2.1) * .12, t));
  C.at(p, X, D, 0, () => p.seed(40, () => ANIMAL.dogRun(p, t * 2.2, { t, jaw: .35 })));
} });
})();
