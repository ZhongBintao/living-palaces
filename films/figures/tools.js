/* 手里的东西。用法：person(p, x, y, h, 人, MOVE.use('hammer', x, y, a), { fig: { tool: TOOL.hammer } })
   画法的坐标跟着手走：原点在拳心，x 轴沿着杆（倒着拿就把角度加 180 度），单位是身高。所以东西不会从手里脱开
   way 怎么拿：grip 握杆，hook 提，pinch 捏，offer 托；r 握的地方的半径，手会按粗细张开；hold 用哪只手（0 远 1 近）；gap 两手相距；along:0 两手平托 */
const TOOL = (() => {
const S = (p, P, col, lw = 1, o = { h: 0 }) => FIG.shp(p, P, col, lw, o), box = (p, x0, y0, x1, y1, col, lw) => S(p, [x0, y0, x0, y0, x1, y0, x1, y0, x1, y1, x1, y1, x0, y1, x0, y1], col, lw), rod = (p, x0, x1, r, col, lw) => box(p, x0, -r, x1, r, col, lw), ln = (p, P, lw) => FIG.ln(p, P, lw);
const W = '#a57a4c', M = '#8d979b';
return {
  stick: { way: 'grip', hold: [0, 1], gap: .2, r: .008, draw: (p, l) => rod(p, -.42, .5, .008, W, l) },
  hammer: { way: 'grip', hold: [0], r: .01, draw: (p, l) => { rod(p, -.05, .2, .01, W, l); S(p, [.18, -.055, .18, -.055, .225, -.055, .225, -.055, .222, .03, .21, .062, .185, .062, .18, .03], M, l); } },
  broom: { way: 'grip', hold: [0, 1], gap: .22, r: .008, draw: (p, l) => { rod(p, -.5, .17, .008, W, l); S(p, [-.48, -.02, -.5, -.03, -.62, -.075, -.62, -.075, -.63, .07, -.63, .07, -.5, .03, -.48, .02], '#d3ab5b', l); for (const e of [-.045, -.015, .015, .045]) ln(p, [-.51, e * .5, -.61, e], l * .6); } },
  umbrella: { way: 'grip', hold: [0], r: .008, draw: (p, l) => { rod(p, -.06, .5, .006, '#5b4a3e', l); S(p, [.36, -.33, .36, -.33, .45, -.27, .53, -.12, .55, 0, .53, .12, .45, .27, .36, .33, .36, .33, .385, .22, .37, .11, .385, 0, .37, -.11, .385, -.22], '#b5523f', l * 1.1, { d: .3 }); ln(p, [.37, -.11, .47, -.08, .55, 0], l * .7); ln(p, [.37, .11, .47, .08, .55, 0], l * .7); } },
  cup: { way: 'grip', hold: [0], r: .028, draw: (p, l) => { S(p, [-.045, -.038, -.045, -.038, .055, -.045, .055, -.045, .055, .017, .055, .017, -.045, .01, -.045, .01], '#e9e2d0', l); S(p, [.055, -.045, .062, -.014, .055, .017, .047, -.014], '#8a5a3a', l * .7); } },
  pen: { way: 'pinch', hold: [0], draw: (p, l) => { S(p, [-.085, 0, -.066, -.006, .075, -.006, .075, -.006, .075, .006, .075, .006, -.066, .006], '#3f5b7a', l * .8); } },
  bucket: { way: 'hook', hold: [1], draw: (p, l) => { const c = p.c; c.beginPath(); c.moveTo(-.075, -.13); c.quadraticCurveTo(-.05, .0, 0, 0); c.quadraticCurveTo(.05, 0, .075, -.13); c.lineWidth = p.lw(l) * 2; c.strokeStyle = INK; c.stroke(); S(p, [-.082, -.13, -.082, -.13, .082, -.13, .082, -.13, .06, -.27, .06, -.27, 0, -.28, -.06, -.27, -.06, -.27], M, l, { d: .3 }); S(p, [-.082, -.13, 0, -.118, .082, -.13, 0, -.144], '#5d676b', l * .8); } },
  tray: { way: 'offer', hold: [0, 1], along: 0, draw: (p, l) => { box(p, -.13, .014, .17, .026, W, l); box(p, -.05, .026, .0, .08, '#e9e2d0', l); S(p, [.04, .026, .04, .026, .12, .026, .12, .026, .135, .06, .135, .06, .025, .06, .025, .06], '#7d95a0', l); } },
  box: { way: 'offer', hold: [0, 1], along: 0, draw: (p, l) => { box(p, -.1, .012, .13, .17, '#c39a63', l); ln(p, [.015, .012, .015, .17], l * .7); } } };
})();
/* 拿着东西：name 见 TOOL，(x, y) 是拳心（两手时是正中），a 是杆的角度。拇指朝哪头，自动挑手腕拧得过去的；动作里来回变时用 thumb:1 或 -1 定死 */
MOVE.use = (name, x, y, a = 0, o = {}) => { const T = typeof name === 'string' ? TOOL[name] : name, H = T.hold || [0], g = (o.gap ?? T.gap ?? 0) / 2, two = H.length > 1, S = o.base || MOVE.stand(o.t || 0, o.s || 0), flat = T.way === 'offer';
  const make = th => { const one = d => ({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, t: flat ? 'flat' : T.way, ...(flat ? { palm: 'offer' } : { a, r: T.r || 0 }), ...(T.way === 'grip' || T.way === 'hook' ? { thumb: th } : {}), need: 1, ...o.hand }), hands = [...S.hands];
    if (two) { hands[0] = flat ? { ...one(0), x: x + .05, y } : one(g); hands[1] = flat ? { ...one(0), x: x - .05, y } : one(-g); } else hands[H[0]] = one(0); return MOVE.norm({ ...S, ...(two && !o.base ? { hip: [0, .455], feet: [[.09, .032], [-.08, .032]] } : {}), hands, ...o.o }); };
  if (o.thumb || flat || T.way === 'pinch') return make(o.thumb); const bad = m => { const P = FIG.pose(m); return H.reduce((s, i) => s + P.arms[i].clip.reduce((q, e) => q + e[1], 0), 0); }, A = make(1), B = make(-1); return bad(A) > bad(B) + .25 ? B : A; };
