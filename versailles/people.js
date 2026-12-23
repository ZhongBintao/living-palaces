/* 会动的部分：人群、有故事的人、船、喷泉、电梯、天气与昼夜，以及“场面”。 */
const SKIN = ['#efcfae', '#e2b58e', '#c98f66', '#9a6545', '#6f4632', '#f2d8bd'], HAIR = ['#2d2220', '#4a3226', '#7a5534', '#b58a4e', '#a9a29a', '#7d3a22'], COAT = ['#a4492f', '#56687f', '#7c8a63', '#c79a45', '#8a4a58', '#3e4c5c', '#d9c9a4', '#6d5a78', '#b9684a', '#4f7672', '#e4dcc8', '#8d7558', '#39434a'], LEG = ['#3a4150', '#574a40', '#2f2f36', '#7a6a55', '#4c5a6c', '#8a7a62'];
const OLD = ['#8d7558', '#a4694a', '#6f7a5a', '#b39a6a', '#7d5a48'], WORK = ['#d98a2b', '#c9b23a', '#56687f', '#8a7a62'], pick = (a, h) => a[Math.floor(h * a.length) % a.length];

function human(p, x, y, o) {
  const c = p.c, h = o.h || 1.7, X = p.px, H = h * X, L = o.look, f = o.f || 1; if (H < 2.2) return;
  if (H < 11) { c.fillStyle = L.leg; c.fillRect(x - h * .09, y, h * .18, h * .45); c.fillStyle = L.coat; c.fillRect(x - h * .13, y + h * .42, h * .26, h * .4); c.fillStyle = o.back ? L.hair : L.skin; c.beginPath(); c.arc(x, y + h * .91, h * .085, 0, TAU); c.fill(); return; }
  const w = o.walk ? Math.sin(o.ph) : 0, bob = o.walk ? Math.abs(Math.cos(o.ph)) * .018 * h : 0, big = H > 34, lw = big ? 1 : .8, sit = o.pose === 'sit' || !!o.sit; c.save(); c.translate(x, y + bob); c.scale(f * h, h); p.px = X * h; // 单位身高
  const leg = (a, col) => { c.beginPath(); if (sit) { c.moveTo(-.02, .3); c.lineTo(.2, .29); c.lineTo(.21, .02); } else { c.moveTo(0, .48); const k = Math.max(0, -a) * .06; c.quadraticCurveTo(a * .06 + .02, .26, a * .15, .03 + k); } c.lineCap = 'round'; c.lineWidth = .1; c.strokeStyle = INK; c.stroke(); c.lineWidth = .1 - 1.6 * lw * p.nib / p.px; c.strokeStyle = col; c.stroke(); const e = sit ? .21 : a * .15; c.beginPath(); c.ellipse(e + .035, sit ? .02 : .022 + Math.max(0, -a) * .06, .062, .026, 0, 0, TAU); c.fillStyle = '#33271f'; c.fill(); };
  const dy = sit ? -.2 : 0; leg(-w, dark(L.leg, .2)); c.translate(0, dy);
  const arm = (ax, ay, bx, by, col) => { c.beginPath(); c.moveTo(0, .77); c.quadraticCurveTo(ax, ay, bx, by); c.lineWidth = .075; c.strokeStyle = INK; c.stroke(); c.lineWidth = .075 - 1.6 * lw * p.nib / p.px; c.strokeStyle = col; c.stroke(); if (big) { c.beginPath(); c.arc(bx, by, .026, 0, TAU); c.fillStyle = L.skin; c.fill(); p.ink(.6); } };
  if (!o.pose || o.pose === 'sit') arm(-.1 * w - .03, .6, -.16 * w - .02, .47, dark(L.coat, .2));
  c.translate(0, -dy); leg(w, L.leg); c.translate(0, dy);
  c.beginPath(); if (L.gown) { c.moveTo(-.08, .82); c.lineTo(.08, .82); c.quadraticCurveTo(.06, .62, .07, .56); c.quadraticCurveTo(.26, .44, .28, .02); c.lineTo(-.28, .02); c.quadraticCurveTo(-.26, .44, -.07, .56); c.quadraticCurveTo(-.06, .62, -.08, .82); } else if (L.dress) { c.moveTo(-.09, .82); c.lineTo(.09, .82); c.quadraticCurveTo(.1, .6, .17, .26); c.lineTo(-.17, .26); c.quadraticCurveTo(-.1, .6, -.09, .82); } else { c.moveTo(-.09, .83); c.quadraticCurveTo(.12, .85, .11, .72); c.lineTo(.115, .43); c.lineTo(-.115, .43); c.lineTo(-.12, .72); c.quadraticCurveTo(-.12, .82, -.09, .83); } c.closePath(); c.fillStyle = L.coat; c.fill(); if (big) { c.save(); c.clip(); c.fillStyle = 'rgba(50,30,34,.2)'; c.fillRect(-.2, .2, .14, .7); c.restore(); } p.ink(lw);
  if (L.vest) { c.fillStyle = L.vest; c.fillRect(-.09, .5, .18, .06); }
  if (L.bag && big) { c.beginPath(); c.roundRect ? c.roundRect(-.2, .52, .12, .24, .03) : c.rect(-.2, .52, .12, .24); c.fillStyle = L.bag; c.fill(); p.ink(.8); }
  // 头
  c.beginPath(); c.arc(.012, .915, .078, 0, TAU); c.fillStyle = o.back ? L.hair : L.skin; c.fill(); p.ink(lw); if (!o.back) { c.beginPath(); c.arc(0, .925, .082, .5, Math.PI + .7); c.quadraticCurveTo(-.03, .94, .02, .965); c.closePath(); c.fillStyle = L.hair; c.fill(); if (L.long) { c.fillRect(-.085, .8, .05, .13); } if (H > 60) { c.fillStyle = INK; c.beginPath(); c.arc(.052, .92, .009, 0, TAU); c.fill(); c.beginPath(); c.moveTo(.045, .88); c.lineTo(.07, .884); p.ink(.6); } } else if (L.long) { c.fillStyle = L.hair; c.fillRect(-.06, .79, .13, .1); }
  if (L.hat) { c.fillStyle = L.hat; c.beginPath(); c.arc(.01, .945, .085, 0, Math.PI); c.fill(); p.ink(.8); c.fillRect(-.09, .935, .21, .022); }
  const t = o.ph || 0; switch (o.pose) {
    case 'phone': arm(.12, .8, .12, .97, L.coat); c.fillStyle = '#2b2b30'; c.fillRect(.08, .97, .09, .055); if (big) { c.fillStyle = '#bfe0dc'; c.fillRect(.09, .98, .07, .035); } break;
    case 'point': arm(.14, .78, .28, .88 + Math.sin(t * .4) * .02, L.coat); break;
    case 'carry': arm(.1, .6, .22, .58, L.coat); break;
    case 'paint': arm(.12, .66, .25 + Math.sin(t) * .02, .72 + Math.cos(t * .7) * .04, L.coat); if (big) p.line(.25 + Math.sin(t) * .02, .72 + Math.cos(t * .7) * .04, .34, .77 + Math.cos(t * .7) * .04, 1); break;
    case 'hammer': arm(.1, .8, .2, .6 + Math.max(0, Math.sin(t * 1.4)) * .34, L.coat); p.line(.18, .62 + Math.max(0, Math.sin(t * 1.4)) * .34, .33, .66 + Math.max(0, Math.sin(t * 1.4)) * .34, 2.4, '#6b4a30'); break;
    case 'flag': arm(.08, .85, .12, 1.0, L.coat); p.line(.12, .95, .12, 1.42, 1.2); c.beginPath(); c.moveTo(.12, 1.42); c.lineTo(.36, 1.36 + Math.sin(t) * .02); c.lineTo(.12, 1.28); c.fillStyle = '#c8402f'; c.fill(); p.ink(.8); break;
    case 'torch': arm(.1, .62, .22, .62, L.coat); c.fillStyle = '#333'; c.fillRect(.2, .6, .1, .035); break;
    case 'book': arm(.1, .6, .17, .68, L.coat); c.save(); c.translate(.17, .7); c.rotate(.4); c.fillStyle = '#efe4c9'; c.fillRect(-.02, -.02, .13, .09); c.beginPath(); c.rect(-.02, -.02, .13, .09); p.ink(.7); c.restore(); break;
    case 'broom': arm(.1, .6, .16 + Math.sin(t) * .05, .62, L.coat); p.line(.1 + Math.sin(t) * .05, .85, .24 + Math.sin(t) * .12, .02, 1.8, '#8a6440'); break;
    case 'sketch': arm(.1, .62, .2, .6 + Math.sin(t * 2) * .012, L.coat); c.fillStyle = '#efe4c9'; c.save(); c.translate(.12, .56); c.rotate(-.5); c.fillRect(0, 0, .16, .02); c.beginPath(); c.rect(0, 0, .16, .02); p.ink(.7); c.restore(); p.line(.2, .61, .24, .67, 1); break;
    case 'selfie': arm(.16, .86, .24, .98, L.coat); p.line(.24, .98, .42, 1.12, 1.2, '#555'); c.fillStyle = '#2b2b30'; c.fillRect(.4, 1.08, .035, .09); break;
    case 'camera': arm(.1, .74, .09, .9, L.coat); c.fillStyle = '#33343a'; c.fillRect(.06, .87, .09, .06); c.fillRect(.14, .885, .05, .035); break;
    case 'tray': arm(.12, .74, .2, .8, L.coat); p.line(.1, .82, .34, .82, 1.8, '#8f979c'); c.fillStyle = '#f3efe2'; c.fillRect(.13, .82, .05, .06); c.fillStyle = '#c98a4e'; c.fillRect(.22, .82, .08, .035); break;
    case 'bucket': arm(.08, .6, .12, .44, L.coat); p.line(.12, .44, .12, .34, .8); c.fillStyle = '#8f979c'; c.beginPath(); c.moveTo(.05, .34); c.lineTo(.19, .34); c.lineTo(.17, .2); c.lineTo(.07, .2); c.closePath(); c.fill(); p.ink(.9); break;
    case 'violin': arm(.12, .72, .2, .8, L.coat); c.save(); c.translate(.12, .82); c.rotate(.12); c.fillStyle = '#a4552c'; c.beginPath(); c.ellipse(.03, 0, .075, .038, 0, 0, TAU); c.fill(); p.ink(.8); c.fillRect(.09, -.008, .12, .016); c.restore(); p.line(.06 + Math.sin(t * 3) * .05, .92, .22 + Math.sin(t * 3) * .05, .74, 1); break;
    case 'flute': arm(.1, .8, .14, .9, L.coat); p.line(.06, .885, .26, .9, 1.8, '#d9b86c'); break;
    case 'bow': arm(.1, .62, .2, .5 + Math.sin(t * .8) * .03, L.coat); c.fillStyle = L.hat || '#33302e'; c.beginPath(); c.ellipse(.23, .48 + Math.sin(t * .8) * .03, .08, .03, .3, 0, TAU); c.fill(); p.ink(.7); break;
    case 'dance': arm(.12, .86, .2, 1.02 + Math.sin(t * 2) * .03, L.coat); arm(-.12, .84, -.22, .92 - Math.sin(t * 2) * .03, L.coat); break;
    case 'fan': arm(.1, .68, .13, .8, L.coat); c.beginPath(); c.moveTo(.13, .8); c.arc(.13, .8, .1, .2 + Math.sin(t * 5) * .25, 1.7 + Math.sin(t * 5) * .25); c.closePath(); c.fillStyle = '#efd9b0'; c.fill(); p.ink(.7); break;
    case 'glass': arm(.1, .66, .15, .8 + Math.max(0, Math.sin(t * .7)) * .06, L.coat); c.fillStyle = '#a4392f'; c.fillRect(.14, .82 + Math.max(0, Math.sin(t * .7)) * .06, .035, .045); break;
    case 'pike': arm(.08, .7, .13, .68, L.coat); p.line(.14, .02, .14, 1.4, 1.8, '#6b4a30'); c.beginPath(); c.moveTo(.105, 1.36); c.lineTo(.14, 1.52); c.lineTo(.175, 1.36); c.closePath(); c.fillStyle = '#c9ccc8'; c.fill(); p.ink(.8); break;
    case 'musket': arm(.06, .66, .1, .74, L.coat); p.line(.05, .5, .12, 1.18, 2.6, '#6b4a30'); p.line(.1, 1.0, .125, 1.3, 1.2, '#8f979c'); break;
    case 'drum': arm(.1, .62, .16, .6 + Math.abs(Math.sin(t * 5)) * .06, L.coat); c.fillStyle = '#a4492f'; c.fillRect(.06, .42, .2, .14); c.beginPath(); c.rect(.06, .42, .2, .14); p.ink(.9); break;
    case 'candle': arm(.1, .66, .17, .72, L.coat); c.fillStyle = '#f6efdc'; c.fillRect(.16, .73, .025, .09); c.fillStyle = '#ffcf5e'; c.beginPath(); c.arc(.172, .85 + Math.sin(t * 6) * .004, .02, 0, TAU); c.fill(); break;
    case 'mop': arm(.1, .62, .16, .64, L.coat); p.line(.12, .95, .28 + Math.sin(t) * .07, .05, 1.8, '#8a6440'); p.line(.22 + Math.sin(t) * .07, .03, .36 + Math.sin(t) * .07, .03, 3.4, '#d9d2c2'); break;
    case 'hug': arm(.12, .74, .22, .72, L.coat); break;
    default: arm(.1 * w + .03, .6, .16 * w + .04, .47, L.coat);
  }
  if (o.umb) { p.line(.06, .6, .06, 1.24, 1.1); c.beginPath(); c.moveTo(-.28, 1.12); c.quadraticCurveTo(.06, 1.46, .4, 1.12); c.quadraticCurveTo(.06, 1.17, -.28, 1.12); c.fillStyle = L.umb; c.fill(); p.ink(1); }
  c.restore(); p.px = X;
}
const look = (s, k) => { const r = i => hash(s * 7 + 3, i), o = { skin: pick(SKIN, r(1)), hair: pick(HAIR, r(2)), coat: pick(k === 'old' ? OLD : k === 'work' ? WORK : COAT, r(3)), leg: pick(LEG, r(4)), long: r(5) < .4, dress: k === 'old' ? r(6) < .35 : r(6) < .12, umb: pick(COAT, r(7)), bag: r(8) < .3 && !k ? pick(COAT, r(9)) : null }; if (k === 'work') { o.hat = '#e2b53a'; o.vest = '#f0e4a0'; } if (k === 'old' && r(9) < .5) o.hat = '#7d5a48'; if (k === 'guard') { o.coat = '#2f3a4a'; o.leg = '#2b2f38'; o.vest = '#a4492f'; } if (EPOCH[k]) { const E = EPOCH[k], lady = r(6) < E.lady; o.coat = pick(E.coat, r(3)); o.leg = lady ? o.leg : E.leg; o.dress = lady; o.gown = lady && E.gown; o.bag = null; o.long = lady || E.wig || r(5) < .2; if (E.hair && r(2) < .8) o.hair = E.hair; o.hat = lady ? (r(9) < .4 ? pick(E.hat, r(8)) : null) : r(9) < E.hats ? pick(E.hat, r(8)) : null; } if (k === '1939') { o.coat = '#6e6a5a'; o.hat = '#4a443e'; o.leg = '#4a443e'; } return o; };

const EPOCH = { // 各年代的衣装
  ren: { coat: ['#7d4a3a', '#8d7558', '#5d6b50', '#6a4a5a', '#a4694a'], leg: '#6a5444', hat: ['#4a3a34', '#7d2a30'], hats: .7, lady: .15, gown: 1 }, sun: { coat: ['#8c2f34', '#3f5570', '#c79a45', '#6d7a4c', '#5a3f5c', '#b9684a'], leg: '#e4dcc8', hair: '#5c3d28', wig: 1, hat: ['#33302e', '#7d2a30'], hats: .35, lady: .42, gown: 1 },
  anc: { coat: ['#8d7558', '#6f7a8a', '#a4694a', '#7c8a63', '#b9a47a'], leg: '#5d5040', hair: '#d9d2c2', hat: ['#33302e'], hats: .5, lady: .32, gown: 1 }, emp: { coat: ['#2f3f5f', '#7d2a30', '#f1e8d2', '#4f6a50', '#c79a45', '#d9b7a2'], leg: '#efe8d6', hat: ['#2b2b30', '#c79a45'], hats: .4, lady: .5, gown: 0 },
  rev: { coat: ['#46608a', '#a4392f', '#8d7558', '#d9caa4', '#5d6b50'], leg: '#d9caa4', hat: ['#a4392f', '#33302e'], hats: .65, lady: .34, gown: 1 }, com: { coat: ['#2f3a4a', '#4a443e', '#5a4a48'], leg: '#8c3a30', hat: ['#8c3a30', '#2b2b30', '#c79a45'], hats: .85, lady: .12, gown: 1 }
};
