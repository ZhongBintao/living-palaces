/* 手里的东西。用法：person(p, x, y, h, 人, MOVE.use('hammer', x, y, a), { fig: { tool: TOOL.hammer } })
   画法的坐标跟着手走：原点在拳心，x 轴沿着杆（倒着拿就把角度加 180 度），单位是身高。所以东西不会从手里脱开
   way 怎么拿：grip 握杆，hook 提，pinch 捏，offer 托；r 握的地方的半径，手会按粗细张开；hold 用哪只手（0 远 1 近）；gap 两手相距；along:0 两手平托，at 是两只手各离正中多远（第三个数写 1：这只手藏在东西后面，不查手指） */
const TOOL = (() => {
const ring = (p, x, y, r, col, l) => S(p, [x - r, y, x - r * .7, y + r * .7, x, y + r, x + r * .7, y + r * .7, x + r, y, x + r * .7, y - r * .7, x, y - r, x - r * .7, y - r * .7], col, l);
const S = (p, P, col, lw = 1, o = { h: 0 }) => FIG.shp(p, P, col, lw, o), box = (p, x0, y0, x1, y1, col, lw) => S(p, [x0, y0, x0, y0, x1, y0, x1, y0, x1, y1, x1, y1, x0, y1, x0, y1], col, lw), rod = (p, x0, x1, r, col, lw) => box(p, x0, -r, x1, r, col, lw), ln = (p, P, lw) => FIG.ln(p, P, lw);
const W = '#a57a4c', M = '#8d979b';
return {
  stick: { way: 'grip', hold: [0, 1], gap: .2, r: .008, draw: (p, l) => rod(p, -.42, .5, .008, W, l) },
  hammer: { way: 'grip', hold: [0], r: .01, draw: (p, l) => { rod(p, -.05, .2, .01, W, l); S(p, [.18, -.055, .18, -.055, .225, -.055, .225, -.055, .222, .03, .21, .062, .185, .062, .18, .03], M, l); } },
  broom: { way: 'grip', hold: [0, 1], gap: .22, r: .008, draw: (p, l) => { rod(p, -.5, .17, .008, W, l); S(p, [-.48, -.02, -.5, -.03, -.62, -.075, -.62, -.075, -.63, .07, -.63, .07, -.5, .03, -.48, .02], '#d3ab5b', l); for (const e of [-.045, -.015, .015, .045]) ln(p, [-.51, e * .5, -.61, e], l * .6); } },
  umbrella: { way: 'grip', hold: [0], r: .008, draw: (p, l) => { rod(p, -.06, .5, .006, '#5b4a3e', l); S(p, [.36, -.33, .36, -.33, .45, -.27, .53, -.12, .55, 0, .53, .12, .45, .27, .36, .33, .36, .33, .385, .22, .37, .11, .385, 0, .37, -.11, .385, -.22], '#b5523f', l * 1.1, { d: .3 }); ln(p, [.37, -.11, .47, -.08, .55, 0], l * .7); ln(p, [.37, .11, .47, .08, .55, 0], l * .7); } },
  cup: { way: 'grip', hold: [0], r: .028, draw: (p, l) => { S(p, [-.05, -.024, -.05, -.024, .055, -.03, .055, -.03, .055, .03, .055, .03, -.05, .024, -.05, .024], '#e9e2d0', l); S(p, [.055, -.03, .062, 0, .055, .03, .048, 0], '#8a5a3a', l * .7); } },
  pen: { way: 'pinch', hold: [0], draw: (p, l) => { S(p, [-.085, 0, -.066, -.006, .075, -.006, .075, -.006, .075, .006, .075, .006, -.066, .006], '#3f5b7a', l * .8); } },
  bucket: { way: 'hook', hold: [1], draw: (p, l) => { const c = p.c; c.beginPath(); c.moveTo(-.075, -.13); c.quadraticCurveTo(-.05, .0, 0, 0); c.quadraticCurveTo(.05, 0, .075, -.13); c.lineWidth = p.lw(l) * 2; c.strokeStyle = INK; c.stroke(); S(p, [-.082, -.13, -.082, -.13, .082, -.13, .082, -.13, .06, -.27, .06, -.27, 0, -.28, -.06, -.27, -.06, -.27], M, l, { d: .3 }); S(p, [-.082, -.13, 0, -.118, .082, -.13, 0, -.144], '#5d676b', l * .8); } },
  tray: { way: 'offer', hold: [0, 1], along: 0, draw: (p, l) => { box(p, -.13, .014, .17, .026, W, l); box(p, -.05, .026, .0, .08, '#e9e2d0', l); S(p, [.04, .026, .04, .026, .12, .026, .12, .026, .135, .06, .135, .06, .025, .06, .025, .06], '#7d95a0', l); } },
  box: { way: 'offer', hold: [0, 1], along: 0, draw: (p, l) => { box(p, -.1, .012, .13, .17, '#c39a63', l); ln(p, [.015, .012, .015, .17], l * .7); } },
  magnifier:{way:'grip',hold:[0],r:.01,draw:(p,l)=>{box(p,-.05,-.01,.07,.01,'#5b4a3e',l);ring(p,.13,0,.062,'#8d979b',l);ring(p,.13,0,.05,'#dfeaea',l);}},
  bottle:{way:'grip',hold:[0],r:.024,draw:(p,l)=>S(p,[-.09,-.026,-.09,-.026,.05,-.026,.09,-.011,.14,-.011,.14,-.011,.14,.011,.14,.011,.09,.011,.05,.026,-.09,.026,-.09,.026],'#5f8a63',l)},
  rod:{way:'grip',hold:[0,1],gap:.13,r:.008,draw:(p,l)=>{box(p,-.16,-.009,.12,.009,'#a57a4c',l);S(p,[.12,-.005,.12,-.005,.4,.006,.75,-.03,.75,-.03,.4,.013,.12,.005,.12,.005],'#5b4a3e',l*.7);}},
  key:{way:'pinch',hold:[0],draw:(p,l)=>{box(p,.0,-.005,.085,.005,'#d8ad58',l);box(p,.065,-.02,.08,-.004,'#d8ad58',l);ring(p,-.015,0,.02,'#d8ad58',l);}},
  suitcase:{way:'hook',hold:[1],draw:(p,l)=>{box(p,-.03,-.03,.03,.004,'#5b4a3e',l);box(p,-.14,-.2,.14,-.026,'#9a5f3c',l);}},
  baby:{way:'offer',hold:[0,1],along:0,at:[[.04,.03,1],[.07,-.03]],draw:(p,l)=>{S(p,[-.17,.03,-.12,-.012,.0,-.03,.06,-.02,.085,.03,.05,.06,-.06,.075,-.13,.09],'#e9dfc8',l,{d:.3});ring(p,-.135,.075,.036,'#efc9a6',l);ln(p,[-.148,.082,-.14,.078,-.133,.082],l*.7);ln(p,[-.125,.082,-.117,.078,-.11,.082],l*.7);S(p,[-.18,.07,-.165,.11,-.13,.122,-.1,.11,-.115,.104,-.14,.106,-.16,.09,-.165,.05],'#e9dfc8',l);}},
  telescope:{way:'grip',hold:[0,1],gap:.12,r:.02,draw:(p,l)=>{box(p,-.13,-.016,.05,.016,'#b98a3a',l);box(p,.05,-.021,.2,.021,'#7a5630',l);}},
  book:{way:'offer',hold:[0,1],along:0,draw:(p,l)=>{S(p,[-.1,.012,-.1,.012,.015,.02,.015,.02,.13,.012,.13,.012,.11,.13,.11,.13,.015,.11,.015,.11,-.08,.13,-.08,.13],'#f4eedd',l);ln(p,[.015,.02,.015,.11],l*.8);}} };
})();
/* 拿着东西：name 见 TOOL，(x, y) 是拳心（两手时是正中），a 是杆的角度。拇指朝哪头，自动挑手腕拧得过去的；动作里来回变时用 thumb:1 或 -1 定死 */
MOVE.use = (name, x, y, a = 0, o = {}) => { const T = typeof name === 'string' ? TOOL[name] : name, H = T.hold || [0], g = (o.gap ?? T.gap ?? 0) / 2, two = H.length > 1, S = o.base || MOVE.stand(o.t || 0, o.s || 0), flat = T.way === 'offer';
  const make = (th, z, el) => { const one = d => ({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, t: flat ? 'flat' : T.way, ...(flat ? { palm: 'offer' } : { a, r: T.r || 0 }), ...(z == null ? {} : { z, el }), ...(T.way === 'grip' || T.way === 'hook' ? { thumb: th } : {}), need: 1, ...o.hand }), hands = [...S.hands];
    if (two) { const at = T.at || [[.05, 0], [-.05, 0]], put = i => ({ ...one(0), x: x + at[i][0], y: y + at[i][1], face: at[i][2] }); hands[0] = flat ? put(0) : one(g); hands[1] = flat ? put(1) : one(-g); } else hands[H[0]] = one(0); return MOVE.norm({ ...S, ...(two && !o.base ? { hip: [0, .455], feet: [[.09, .032], [-.08, .032]] } : {}), hands, ...o.o }); };
  const bad = m => { const P = FIG.pose(m); return H.reduce((s, i) => s + P.arms[i].miss * 5 + P.arms[i].clip.reduce((q, e) => q + e[1], 0), 0); };
  /* 粗的东西：手腕最容易拧过头。试遍手的前后、肘的高低、拇指朝向，挑关节最顺的；一样顺就要拇指朝上、掌心朝镜头 */
  if (T.way === 'grip' && T.r > .014) { let best = null, v = 1e9; for (const th of o.thumb ? [o.thumb] : [1, -1]) for (const z of o.hand && o.hand.z != null ? [o.hand.z] : [0, -.06, .06]) for (const el of [0, 25, -20]) { const m = make(th, z, el), q = bad(m) * 4 + Math.abs(z) + Math.abs(el) / 200 + (th < 0 ? .3 : 0); if (q < v - 1e-6) { v = q; best = m; } } return best; }
  if (o.thumb || flat || T.way === 'pinch') return make(o.thumb); const A = make(1), B = make(-1); return bad(A) > bad(B) + .25 ? B : A; };
