/* 画风色卡：FILM=style node engine/still.js style/card.jpg 1 1080 CARD@0 （时间轴见 card.json）*/
SHOT('CARD', { draw(p) {
  p.wash(-9.2, -8.2, 18.4, 32.4, '#efe6d0'); const lab = (s, x, y) => { const c = p.c; c.save(); c.translate(x, y); c.scale(1 / 60, -1 / 60); c.font = '900 34px Sub'; c.fillStyle = '#4a382c'; c.fillText(s, 0, 0); c.restore(); };
  lab('墨线：粗细', -8, 22); [.6, 1, 1.6, 2.4].forEach((w, i) => p.pline([-8, 21 - i * .7, -5, 21.25 - i * .7, -2, 21 - i * .7], w));
  lab('排线：疏密', 1, 22); [9, 5, 3].forEach((g, i) => { const P = [1 + i * 2.5, 18.6, 3.1 + i * 2.5, 18.6, 3.1 + i * 2.5, 21.2, 1 + i * 2.5, 21.2]; p.poly(P, '#e6dcc2', 1); p.hatchPoly(P, .4, g, 1); });
  lab('水彩：平涂与晕染', -8, 17); ['#b9c4bd', '#c9b48f', '#a9b591', '#b98f7c'].forEach((c, i) => p.blob([-8 + i * 2, 14.6, -7.9 + i * 2, 16.2, -7 + i * 2, 16.5, -6.3 + i * 2, 16, -6.4 + i * 2, 14.5, -7.2 + i * 2, 14.2], c, 0)); p.grad(1, 14.3, 7.4, 2.2, [[0, '#c9b48f'], [1, '#a9c0c4']]);
  lab('光影：一个光源，暗面冷色加排线', -8, 12.6);
  const C = CAM({ x: 0, h: 2.4, hz: 13.5 }); p.poly([-5.6, 7.3, -1.8, 7.3, -.2, 8.3, -3.4, 8.5], SH(.28), 0); C.box(p, { x: -1.7, d: 9, w: 1.2, dp: 1.2, ht: 1.2 }, { col: '#d9ccb0' });
  p.c.save(); p.poly([3.2, 7.3, 7.4, 7.3, 8.3, 8, 4.2, 8], SH(.28), 0); p.circ(4.6, 9, 1.7, '#d9ccb0', 1.4); p.c.beginPath(); p.c.arc(4.6, 9, 1.7, 0, 7); p.c.clip(); const M = [5, 7, 6.6, 7, 6.6, 11, 5.6, 11, 5.4, 9]; p.poly(M, SH(.3), 0); p.hatchPoly(M, .35, 5, 1); p.c.restore();
  lab('树', -7, 5.2); lab('房子', -1.6, 5.2); lab('人物', 5, 5.2); p.pline([-8.4, -4, 8.4, -4], 1);
  V.tree(p, -5.6, -4, 8, 3);
  p.poly([1.8, -4, 4, -4, 5, -3.6, 2.2, -3.4], SH(.28), 0); p.poly([-2.4, -4, 1.8, -4, 1.8, .6, -2.4, .6], '#e2d6ba', 1.4); p.poly([-2.9, .5, 2.3, .5, 1.3, 3.4, -1.9, 3.4], '#9a6f5c', 1.4); p.hatchPoly([-2.9, .5, 2.3, .5, 1.3, 3.4, -1.9, 3.4], .25, 6, 1); p.box(-1.7, -2, 1.1, 1.5, '#a9bdbd', 1); p.box(.1, -4, 1.1, 2.4, '#7a5a42', 1);
  person(p, 6.2, -4, 7.4, LOOK({ top: '#7f8f86', bottom: '#6b6258', pants: 1, hair: 'short' }), MOVE.stand(1, 1));
} });
