/* 会动的部分：人群、有故事的人、船、喷泉、电梯、天气与昼夜，以及“场面”。 */
const SKIN = ['#efcfae', '#e2b58e', '#c98f66', '#9a6545', '#6f4632', '#f2d8bd'], HAIR = ['#2d2220', '#4a3226', '#7a5534', '#b58a4e', '#a9a29a', '#7d3a22'], COAT = ['#a4492f', '#56687f', '#7c8a63', '#c79a45', '#8a4a58', '#3e4c5c', '#d9c9a4', '#6d5a78', '#b9684a', '#4f7672', '#e4dcc8', '#8d7558', '#39434a'], LEG = ['#3a4150', '#574a40', '#2f2f36', '#7a6a55', '#4c5a6c', '#8a7a62'];
const OLD = ['#8d7558', '#a4694a', '#6f7a5a', '#b39a6a', '#7d5a48'], WORK = ['#d98a2b', '#c9b23a', '#56687f', '#8a7a62'], pick = (a, h) => a[Math.floor(h * a.length) % a.length];

const KN = new Set(['kneel', 'pray', 'kowtow', 'grind', 'lampin', 'copy', 'unroll', 'dig', 'snap', 'brushoff']), SIT = new Set(['sit', 'sleep', 'zen', 'tea', 'pipa']);
function human(p, x, y, o) {
  const c = p.c, h = o.h || 1.7, X = p.px, H = h * X, L = o.look, f = o.f || 1; if (H < 2.2) return;
  if (H < 11) { c.fillStyle = L.leg; c.fillRect(x - h * .09, y, h * .18, h * .45); c.fillStyle = L.coat; c.fillRect(x - h * .13, y + h * .42, h * .26, h * .4); c.fillStyle = o.back ? L.hair : L.skin; c.beginPath(); c.arc(x, y + h * .91, h * .085, 0, TAU); c.fill(); return; }
  const w = o.walk ? Math.sin(o.ph) : 0, bob = o.walk ? Math.abs(Math.cos(o.ph)) * .018 * h : 0, big = H > 34, lw = big ? 1 : .8, kn = KN.has(o.pose), sit = SIT.has(o.pose) || !!o.sit; c.save(); c.translate(x, y + bob); c.scale(f * h, h); p.px = X * h; // 单位身高
  const zen = o.pose === 'zen'; if (zen) { c.beginPath(); c.ellipse(.02, .09, .2, .085, 0, 0, TAU); c.fillStyle = L.gown ? L.coat : L.leg; c.fill(); p.ink(lw); } const leg = (a, col) => { if (zen) return; c.beginPath(); if (kn) { c.moveTo(-.02, .3); c.lineTo(.1, .05); c.lineTo(-.18, .03); } else if (sit) { c.moveTo(-.02, .3); c.lineTo(.2, .29); c.lineTo(.21, .02); } else { c.moveTo(0, .48); const k = Math.max(0, -a) * .06; c.quadraticCurveTo(a * .06 + .02, .26, a * .15, .03 + k); } c.lineCap = 'round'; c.lineWidth = .1; c.strokeStyle = INK; c.stroke(); c.lineWidth = .1 - 1.6 * lw * p.nib / p.px; c.strokeStyle = col; c.stroke(); const e = sit ? .21 : a * .15; c.beginPath(); c.ellipse(e + .035, sit ? .02 : .022 + Math.max(0, -a) * .06, .062, .026, 0, 0, TAU); c.fillStyle = '#33271f'; c.fill(); };
  const dy = zen ? -.36 : kn ? -.24 : sit ? -.2 : 0; leg(-w, dark(L.leg, .2)); c.translate(0, dy);
  const arm = (ax, ay, bx, by, col) => { c.beginPath(); c.moveTo(0, .77); c.quadraticCurveTo(ax, ay, bx, by); c.lineWidth = .075; c.strokeStyle = INK; c.stroke(); c.lineWidth = .075 - 1.6 * lw * p.nib / p.px; c.strokeStyle = col; c.stroke(); if (big) { c.beginPath(); c.arc(bx, by, .026, 0, TAU); c.fillStyle = L.skin; c.fill(); p.ink(.6); } };
  if (!o.pose || o.pose === 'sit') arm(-.1 * w - .03, .6, -.16 * w - .02, .47, dark(L.coat, .2));
  c.translate(0, -dy); leg(w, L.leg); c.translate(0, dy); if (o.pose === 'kowtow') { c.translate(-.02, .5); c.rotate(-1.0 - Math.sin((o.ph || 0) * .9) * .22); c.translate(0, -.5); }
  c.beginPath(); if (L.gown && !(zen || kn || sit)) { const d = L.dress, e = d ? .15 : .125; c.moveTo(-.085, .83); c.quadraticCurveTo(.12, .85, .1, .72); c.quadraticCurveTo(.09, .6, .1, .52); c.quadraticCurveTo(e, .28, e + .02, .04); c.quadraticCurveTo(0, 0, -e - .02, .04); c.quadraticCurveTo(-e, .3, -.105, .52); c.quadraticCurveTo(-.1, .62, -.115, .72); c.quadraticCurveTo(-.12, .82, -.085, .83); } else if (L.dress && !zen && !kn) { c.moveTo(-.09, .82); c.lineTo(.09, .82); c.quadraticCurveTo(.1, .6, .17, .26); c.lineTo(-.17, .26); c.quadraticCurveTo(-.1, .6, -.09, .82); } else { c.moveTo(-.09, .83); c.quadraticCurveTo(.12, .85, .11, .72); c.lineTo(.115, .43); c.lineTo(-.115, .43); c.lineTo(-.12, .72); c.quadraticCurveTo(-.12, .82, -.09, .83); } c.closePath(); c.fillStyle = L.coat; c.fill(); if (big) { c.save(); c.clip(); c.fillStyle = 'rgba(50,30,34,.2)'; c.fillRect(-.2, .2, .14, .7); c.restore(); } p.ink(lw);
  if (L.gown && big) { if (L.dress) { c.beginPath(); c.moveTo(-.112, .68); c.lineTo(.1, .68); c.lineTo(.1, .73); c.quadraticCurveTo(.1, .85, -.085, .83); c.quadraticCurveTo(-.12, .82, -.114, .72); c.closePath(); c.fillStyle = L.top || '#f1e4cc'; c.fill(); p.ink(.6); c.fillStyle = '#c79a45'; c.fillRect(-.11, .655, .21, .03); c.beginPath(); c.moveTo(-.03, .64); c.lineTo(-.05, .1); c.moveTo(.04, .64); c.lineTo(.07, .1); p.ink(.5); } else if (L.bald) { c.beginPath(); c.moveTo(.09, .8); c.quadraticCurveTo(-.02, .66, -.11, .56); p.ink(.9); c.beginPath(); c.moveTo(.06, .82); c.quadraticCurveTo(0, .5, .1, .3); p.ink(.6); } else { c.fillStyle = '#3a2a24'; c.fillRect(-.1, .53, .2, .035); c.beginPath(); c.moveTo(.04, .52); c.lineTo(.06, .06); p.ink(.5); } }
  if (L.vest) { c.fillStyle = L.vest; c.fillRect(-.09, .5, .18, .06); }
  if (L.bag && big) { c.beginPath(); c.roundRect ? c.roundRect(-.2, .52, .12, .24, .03) : c.rect(-.2, .52, .12, .24); c.fillStyle = L.bag; c.fill(); p.ink(.8); }
  // 头
  c.beginPath(); c.arc(.012, .915, .078, 0, TAU); c.fillStyle = o.back ? L.hair : L.skin; c.fill(); p.ink(lw); if (!o.back) { if (!L.bald) { c.beginPath(); c.arc(0, .925, .082, .5, Math.PI + .7); c.quadraticCurveTo(-.03, .94, .02, .965); c.closePath(); c.fillStyle = L.hair; c.fill(); } if (L.long) { c.fillStyle = L.hair; c.fillRect(-.085, .8, .05, .13); } if (H > 60) { c.fillStyle = INK; c.beginPath(); c.arc(.052, .92, .009, 0, TAU); c.fill(); c.beginPath(); c.moveTo(.045, .88); c.lineTo(.07, .884); p.ink(.6); } } else if (L.long) { c.fillStyle = L.hair; c.fillRect(-.06, .79, .13, .1); }
  if (L.hk && big !== undefined) { const Z = L.hc || '#2b2421'; c.fillStyle = Z; c.beginPath(); if (L.hk === 'fu') { c.arc(.01, .945, .085, -.1, Math.PI + .1); c.closePath(); c.moveTo(-.05, 1.01); c.ellipse(-.02, 1.02, .05, .04, 0, 0, TAU); c.moveTo(-.07, .95); c.lineTo(-.17, .9); c.lineTo(-.16, .93); c.lineTo(-.07, .98); } else if (L.hk === 'felt') { c.moveTo(-.1, .93); c.quadraticCurveTo(-.05, 1.05, .05, 1.12); c.quadraticCurveTo(.04, 1.0, .11, .94); c.closePath(); } else if (L.hk === 'straw') { c.moveTo(-.19, .945); c.quadraticCurveTo(-.03, .99, .01, 1.05); c.quadraticCurveTo(.05, .99, .21, .945); c.closePath(); } else if (L.hk === 'bun') { c.arc(.01, .945, .085, -.1, Math.PI + .1); c.closePath(); c.moveTo(.02, 1.04); c.ellipse(-.015, 1.045, .036, .045, 0, 0, TAU); } else if (L.hk === 'gao') { c.arc(.01, .945, .086, -.1, Math.PI + .1); c.closePath(); c.moveTo(.05, 1.0); c.quadraticCurveTo(.06, 1.14, -.02, 1.13); c.quadraticCurveTo(-.09, 1.1, -.06, .99); c.closePath(); } else if (L.hk === 'fur') { c.arc(.01, .945, .098, 0, Math.PI); c.closePath(); c.rect(-.1, .84, .045, .12); c.rect(-.1, .93, .22, .035); } else if (L.hk === 'xia') { c.arc(.0, .93, .083, 1.9, Math.PI + .5); c.closePath(); } else { c.arc(.01, .945, .085, 0, Math.PI); c.closePath(); } c.fill(); p.ink(.8); if (L.hk === 'gao' && big) { c.fillStyle = '#c79a45'; c.beginPath(); c.arc(.03, 1.03, .016, 0, TAU); c.fill(); } }
  if (L.beard && !o.back) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(.0, .87); c.quadraticCurveTo(.04, .78, .075, .87); c.closePath(); c.fill(); }
  if (L.queue) p.sweep([-.07, .93, -.11, .8, -.09, .58], 2.2, L.hair);
  if (L.hat) { c.fillStyle = L.hat; c.beginPath(); c.arc(.01, .945, .085, 0, Math.PI); c.fill(); p.ink(.8); c.fillRect(-.09, .935, .21, .022); }
  const t = o.ph || 0, H2 = (ax, ay, bx, by) => { arm(ax - .02, ay - .02, bx - .02, by - .02, dark(L.coat, .2)); arm(ax, ay, bx, by, L.coat); }, S1 = Math.sin(t * 1.4), st = (x0, y0, x1, y1, w = 1.8, k = '#6b4a30') => p.line(x0, y0, x1, y1, w, k); switch (o.pose) {
    case 'kneel': arm(.08, .64, .12, .52, L.coat); break;
    case 'pray': H2(.12, .64, .13, .8); break;
    case 'pull': H2(.14, .84 + S1 * .06, .2, .92 + S1 * .1); st(.2, 1.9, .2, .5 + S1 * .1, 1.6, '#a98a5a'); break;
    case 'haul': H2(.16, .7, .26, .66); st(.26, .66, .8, .7, 1.8, '#a98a5a'); break;
    case 'push': H2(.18, .74, .3, .7); break;
    case 'chisel': arm(.12, .66, .24, .62, L.coat); st(.24, .66, .32, .5, 2, '#8f979c'); arm(.12, .84, .2, .74 + Math.abs(S1) * .16, L.coat); st(.18, .74 + Math.abs(S1) * .16, .27, .76 + Math.abs(S1) * .16, 3.2, '#8a6440'); break;
    case 'axe': H2(.14, .8, .24, .62 + Math.max(0, S1) * .4); st(.16, .6 + Math.max(0, S1) * .4, .46, .56 + Math.max(0, S1) * .46, 2.2, '#8a6440'); c.beginPath(); { const y = .56 + Math.max(0, S1) * .46; c.moveTo(.42, y + .03); c.lineTo(.54, y + .05); c.lineTo(.54, y - .1); c.lineTo(.42, y - .03); } c.closePath(); c.fillStyle = '#aeb6bb'; c.fill(); p.ink(.8); break;
    case 'saw': arm(.14, .66, .24 + S1 * .06, .56, L.coat); c.beginPath(); c.moveTo(.24 + S1 * .06, .58); c.lineTo(.56 + S1 * .06, .5); c.lineTo(.56 + S1 * .06, .47); c.lineTo(.24 + S1 * .06, .5); c.closePath(); c.fillStyle = '#aeb6bb'; c.fill(); p.ink(.8); break;
    case 'trowel': arm(.12, .66, .24, .66 + S1 * .04, L.coat); c.beginPath(); c.moveTo(.24, .66 + S1 * .04); c.lineTo(.36, .7 + S1 * .04); c.lineTo(.36, .62 + S1 * .04); c.closePath(); c.fillStyle = '#aeb6bb'; c.fill(); p.ink(.8); break;
    case 'yawn': arm(.1, .8, .06, .9, L.coat); arm(-.14, .9, -.2, 1.06, L.coat); break;
    case 'shiver': c.translate(Math.sin(t * 22) * .008, 0); arm(.14, .66, -.02, .64, L.coat); arm(-.14, .66, .04, .6, L.coat); break;
    case 'cheer': arm(.12, .92, .16, 1.1 + S1 * .03, L.coat); arm(-.12, .92, -.16, 1.1 - S1 * .03, L.coat); break;
    case 'map': H2(.12, .68, .2, .72); c.fillStyle = '#f3e6c4'; c.beginPath(); c.moveTo(.08, .84); c.lineTo(.2, .8); c.lineTo(.32, .84); c.lineTo(.32, .66); c.lineTo(.2, .62); c.lineTo(.08, .66); c.closePath(); c.fill(); p.ink(.8); st(.2, .8, .2, .62, .6, INK); break;
    case 'sing': arm(.1, .64, .14, .74, L.coat); c.fillStyle = '#f6eed9'; c.fillRect(.1, .74, .14, .1); c.beginPath(); c.rect(.1, .74, .14, .1); p.ink(.7); if (big) { c.beginPath(); c.arc(.075, .885, .014 + Math.abs(S1) * .01, 0, TAU); c.fillStyle = '#7a2f2a'; c.fill(); } break;
    case 'conduct': arm(.14, .84, .22 + S1 * .05, .94 + Math.cos(t * 2.8) * .05, L.coat); st(.22 + S1 * .05, .94 + Math.cos(t * 2.8) * .05, .34 + S1 * .07, 1.02 + Math.cos(t * 2.8) * .07, 1, '#f3efe2'); arm(-.12, .82, -.2, .9 - S1 * .05, L.coat); break;
    case 'ring': arm(.12, .8, .18, .92 + Math.sin(t * 5) * .02, L.coat); c.beginPath(); c.arc(.18, .88 + Math.sin(t * 5) * .02, .045, 0, Math.PI, true); c.closePath(); c.fillStyle = '#c79a45'; c.fill(); p.ink(.8); break;
    case 'feed': arm(.14, .7, .26, .66, L.coat); if (big) for (let i = 0; i < 4; i++) { const q = (t * .4 + i / 4) % 1; c.fillStyle = '#d9b06a'; c.fillRect(.26 + i * .02 + q * .08, .64 - q * .6, .018, .018); } break;
    case 'lantern': arm(.12, .72, .2, .7, L.coat); st(.2, .7, .2, .62, .9, INK); c.fillStyle = '#ffd98a'; c.fillRect(.165, .5, .07, .11); c.beginPath(); c.rect(.165, .5, .07, .11); p.ink(.9); break;
    case 'wave': arm(.12, .9, .2 + Math.sin(t * 3) * .05, 1.06, L.coat); break;
    case 'think': arm(.14, .62, .08, .84, L.coat); arm(.1, .6, .16, .6, L.coat); break;
    case 'salute': arm(.16, .84, .1, .96, L.coat); break;
    case 'hose': H2(.14, .68, .24, .7); st(.2, .69, .36, .74, 3.4, '#c9b23a'); break;
    case 'climb': arm(.1, .9, .16, 1.04 + S1 * .06, L.coat); arm(.1, .84, .16, .96 - S1 * .06, L.coat); break;
    case 'eat': arm(.12, .7, .1, .86 + S1 * .02, L.coat); st(.06, .88 + S1 * .02, .22, .92 + S1 * .02, 3.4, '#c98a4e'); break;
    case 'baby': H2(.12, .66, .16, .7); c.beginPath(); c.ellipse(.15, .74, .1, .055, .4, 0, TAU); c.fillStyle = '#f3efe2'; c.fill(); p.ink(.8); c.beginPath(); c.arc(.2, .79, .035, 0, TAU); c.fillStyle = L.skin; c.fill(); p.ink(.7); break;
    case 'listen': arm(.14, .82, .06, .95, L.coat); break;
    case 'juggle': arm(.12, .66, .16, .72, L.coat); arm(-.12, .66, -.14, .72, L.coat); for (let i = 0; i < 4; i++) { const q = (t * .35 + i / 4) % 1; c.beginPath(); c.arc(.16 - q * .32, .76 + Math.sin(q * Math.PI) * .5, .035, 0, TAU); c.fillStyle = ['#a4392f', '#e2b53a', '#46608a', '#7fb06a'][i]; c.fill(); p.ink(.7); } break;
    case 'measure': arm(.12, .7, .22, .74, L.coat); arm(-.12, .7, -.2, .74, L.coat); st(-.22, .74, .26, .74, 1.8, '#e2b53a'); break;
    case 'write': H2(.12, .66, .18, .68); c.fillStyle = '#efe4c9'; c.fillRect(.1, .64, .14, .02); st(.18, .67, .22, .74 + S1 * .01, 1, INK); break;
    case 'scrub': arm(.14, .84, .22 + S1 * .06, .9, L.coat); c.fillStyle = '#e6c46c'; c.fillRect(.2 + S1 * .06, .87, .07, .05); c.beginPath(); c.rect(.2 + S1 * .06, .87, .07, .05); p.ink(.7); break;
    case 'telescope': H2(.14, .8, .16, .92); st(.08, .92, .42, .98, 3.6, '#4f7672'); st(.36, .97, .46, .99, 4.6, '#c79a45'); break;
    case 'sleep': H2(.12, .66, .1, .62); if (big) for (let i = 0; i < 3; i++) { const q = (t * .16 + i / 3) % 1; p.text('z', .16 + q * .2, 1 + q * .5, .1 + q * .08, { col: '#46608a' }); } break;
    case 'crozier': arm(.1, .72, .16, .76, L.coat); st(.17, .02, .17, 1.16, 2, '#c79a45'); c.beginPath(); c.arc(.21, 1.16, .045, Math.PI, -Math.PI * .4, true); p.ink(2, '#c79a45'); break;
    case 'phone': arm(.12, .8, .12, .97, L.coat); c.fillStyle = '#2b2b30'; c.fillRect(.08, .97, .09, .055); if (big) { c.fillStyle = '#bfe0dc'; c.fillRect(.09, .98, .07, .035); } break;
    case 'point': arm(.14, .78, .28, .88 + Math.sin(t * .4) * .02, L.coat); break;
    case 'carry': arm(.1, .6, .22, .58, L.coat); break;
    case 'paint': arm(.12, .66, .25 + Math.sin(t) * .02, .72 + Math.cos(t * .7) * .04, L.coat); if (big) p.line(.25 + Math.sin(t) * .02, .72 + Math.cos(t * .7) * .04, .34, .77 + Math.cos(t * .7) * .04, 1); break;
    case 'hammer': arm(.1, .8, .2, .6 + Math.max(0, Math.sin(t * 1.4)) * .34, L.coat); { const y = Math.max(0, Math.sin(t * 1.4)) * .34; p.line(.18, .6 + y, .31, .69 + y, 2, '#8a6440'); c.beginPath(); c.moveTo(.25, .74 + y); c.lineTo(.3, .77 + y); c.lineTo(.37, .64 + y); c.lineTo(.32, .61 + y); c.closePath(); c.fillStyle = '#7d868e'; c.fill(); p.ink(.8); } break;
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
    // —— 莫高窟的活计 ——
    case 'mud': H2(.16, .82 + S1 * .06, .27, .86 + S1 * .1); c.fillStyle = '#a9814f'; c.beginPath(); c.moveTo(.26, .82 + S1 * .1); c.lineTo(.3, .82 + S1 * .1); c.lineTo(.3, .96 + S1 * .1); c.lineTo(.26, .96 + S1 * .1); c.closePath(); c.fill(); p.ink(.7); break;
    case 'snap': H2(.1, .6, .2, .5); st(.2, .5, .7, .5 + Math.sin(t * 9) * .012, 1, '#b9382a'); break;
    case 'pounce': arm(.14, .8, .25, .88 + Math.abs(S1) * .03, L.coat); c.fillStyle = '#f3ead6'; c.beginPath(); c.arc(.27, .89 + Math.abs(S1) * .03, .035, 0, TAU); c.fill(); p.ink(.7); if (big) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(.29 + hash(i, 1) * .06, .82 + hash(i, 2) * .16, .008, 0, TAU); c.fillStyle = '#b9382a'; c.fill(); } break;
    case 'ceil': arm(.08, .94, .16, 1.12 + S1 * .02, L.coat); st(.16, 1.12 + S1 * .02, .2, 1.22 + S1 * .02, 1.1, '#6b4a30'); arm(-.1, .8, -.1, .62, L.coat); break;
    case 'gild': arm(.14, .78, .24, .86, L.coat); arm(.12, .7, .2, .74, L.coat); c.fillStyle = '#e6c04a'; c.fillRect(.24, .84, .07, .07); c.beginPath(); c.rect(.24, .84, .07, .07); p.ink(.6); break;
    case 'lampin': H2(.12, .68, .24, .6); c.fillStyle = '#8a5a3a'; c.beginPath(); c.ellipse(.27, .59, .05, .02, 0, 0, TAU); c.fill(); p.ink(.6); c.beginPath(); c.ellipse(.29, .64 + Math.sin(t * 7) * .004, .014, .035, 0, 0, TAU); c.fillStyle = '#ffc24a'; c.fill(); break;
    case 'oil': arm(.12, .66, .24, .66, L.coat); c.fillStyle = '#7a5a3a'; c.beginPath(); c.moveTo(.2, .66); c.lineTo(.3, .7); c.lineTo(.36, .64); c.lineTo(.24, .56); c.closePath(); c.fill(); p.ink(.8); st(.35, .64, .37, .5, 1, '#d9b04a'); break;
    case 'lead': arm(.12, .66, .2, .62, L.coat); p.sweep([-.02, .6, -.3, .52, -.62, .9], 1.1, '#6b4a30'); st(.2, .62, .24, .96, 1.6); break;
    case 'shovel': H2(.12, .62, .24, .48 + Math.max(0, S1) * .14); st(.02, .8, .36, .22 + Math.max(0, S1) * .2, 2, '#8a6440'); c.beginPath(); { const y = .18 + Math.max(0, S1) * .2; c.moveTo(.32, y + .08); c.lineTo(.42, y + .06); c.lineTo(.46, y - .06); c.lineTo(.36, y - .04); } c.closePath(); c.fillStyle = '#8f979c'; c.fill(); p.ink(.8); break;
    case 'dig': arm(.12, .62, .24, .4 + Math.abs(S1) * .05, L.coat); st(.2, .5, .3, .3 + Math.abs(S1) * .05, 1.6, '#8a6440'); arm(.02, .6, .08, .4, L.coat); break;
    case 'brushoff': arm(.12, .62, .26 + S1 * .05, .42, L.coat); st(.26 + S1 * .05, .42, .33 + S1 * .06, .33, 3, '#c9a26c'); break;
    case 'pole': arm(.02, .84, .04, .84, L.coat); st(-.46, .82 + S1 * .01, .46, .82 - S1 * .01, 2, '#8a6440'); for (const e of [-1, 1]) { st(e * .42, .82, e * .42, .42, .8); c.fillStyle = '#a57a4c'; c.beginPath(); c.moveTo(e * .42 - .09, .42); c.lineTo(e * .42 + .09, .42); c.lineTo(e * .42 + .07, .22); c.lineTo(e * .42 - .07, .22); c.closePath(); c.fill(); p.ink(.8); } break;
    case 'copy': H2(.12, .62, .22, .56); st(.22, .56, .26, .66 + S1 * .01, 1.1, '#6b4a30'); c.fillStyle = '#fbf6e8'; c.fillRect(.14, .5, .22, .016); break;
    case 'unroll': H2(.14, .7, .26, .7); c.fillStyle = '#efe0b4'; c.fillRect(.08, .58, .26, .14); c.beginPath(); c.rect(.08, .58, .26, .14); p.ink(.7); for (const a of [.06, .32]) { c.fillStyle = '#a57a4c'; c.fillRect(a, .56, .03, .18); } break;
    case 'grind': H2(.1, .6, .2 + S1 * .02, .48); c.fillStyle = '#8f979c'; c.beginPath(); c.ellipse(.22, .42, .1, .03, 0, 0, TAU); c.fill(); p.ink(.7); c.fillStyle = L.pig || '#2E6E9E'; c.beginPath(); c.ellipse(.22, .428, .06, .016, 0, 0, TAU); c.fill(); st(.2 + S1 * .02, .48, .22 + S1 * .03, .44, 3, '#5a5a56'); break;
    case 'kowtow': H2(.16, .5, .28, .34); break;
    case 'heshi': H2(.13, .66, .1, .79); break;
    case 'zen': H2(.1, .58, .08, .5); break;
    case 'tea': arm(.12, .66, .12, .82 + Math.max(0, S1) * .03, L.coat); c.fillStyle = '#e6d6ba'; c.beginPath(); c.arc(.14, .85 + Math.max(0, S1) * .03, .035, Math.PI, TAU); c.fill(); p.ink(.7); break;
    case 'pipa': arm(.1, .64, .18, .66 + Math.sin(t * 6) * .02, L.coat); arm(.12, .8, .2, .92, L.coat); c.save(); c.translate(.13, .66); c.rotate(1.0); c.beginPath(); c.ellipse(0, 0, .1, .066, 0, 0, TAU); c.fillStyle = '#b9784a'; c.fill(); p.ink(.8); c.fillStyle = '#6b4a30'; c.fillRect(.08, -.014, .2, .028); c.restore(); break;
    case 'whirl': arm(.14, .86, .28, .94 + S1 * .05, L.coat); arm(-.14, .86, -.28, .94 - S1 * .05, L.coat); p.sweep([-.28, .94 - S1 * .05, -.4, 1.1, -.5 - S1 * .06, .9, -.62, 1.0], 2, '#c8462f'); p.sweep([.28, .94 + S1 * .05, .42, 1.1, .5 + S1 * .06, .86, .64, .96], 2, '#c8462f'); break;
    case 'count': arm(.1, .64, .16, .74, L.coat); arm(.13, .68, .2, .76 + Math.abs(S1) * .02, L.coat); break;
    case 'kite': arm(.12, .84, .2, .96 + S1 * .02, L.coat); p.line(.2, .96, 1.1, 2.6, .7, '#8a7a68'); break;
    case 'tablet': arm(.12, .66, .18, .7, L.coat); c.save(); c.translate(.16, .7); c.rotate(.5); c.fillStyle = '#33343a'; c.fillRect(0, -.02, .15, .11); c.fillStyle = '#bfe0dc'; c.fillRect(.012, -.008, .126, .086); c.restore(); break;
    case 'beam': arm(.14, .76, .24, .82, L.coat); c.fillStyle = '#33343a'; c.fillRect(.22, .8, .08, .035); c.save(); c.globalAlpha *= .34; c.beginPath(); c.moveTo(.3, .82); c.lineTo(1.4, 1.2); c.lineTo(1.4, .74); c.closePath(); c.fillStyle = '#fff0b4'; c.fill(); c.restore(); break;
    case 'clean': arm(.14, .84, .24, .92, L.coat); st(.24, .92, .3, .97, 2.4, '#efe6d0'); arm(.12, .66, .18, .66, L.coat); c.fillStyle = '#efe6d6'; c.fillRect(.14, .64, .09, .02); break;
    case 'inject': arm(.14, .82, .22, .9, L.coat); st(.22, .9, .34, .93, 1.8, '#cfe0dc'); break;
    case 'hold': H2(.12, .68, .2, .74); if (L.hold) { c.fillStyle = L.hold; c.fillRect(.14, .74, .14, .12); c.beginPath(); c.rect(.14, .74, .14, .12); p.ink(.8); } break;
    case 'incense': H2(.12, .7, .16, .82); st(.16, .82, .18, 1.0, .9, '#a4492f'); if (big) { c.save(); c.globalAlpha *= .5; p.sweep([.18, 1.0, .22 + S1 * .02, 1.1, .16, 1.22], 1, '#8a8478'); c.restore(); } break;
    case 'argue': arm(.14, .8, .28, .84 + Math.sin(t * 3) * .06, L.coat); arm(-.12, .7, -.06, .56, L.coat); break;
    case 'drink': arm(.12, .74, .13, .86 + Math.max(0, S1) * .04, L.coat); c.fillStyle = '#8a5a3a'; c.beginPath(); c.arc(.15, .9 + Math.max(0, S1) * .04, .035, 0, TAU); c.fill(); p.ink(.7); break;
    case 'fish': arm(.12, .68, .24, .7, L.coat); st(.2, .66, .66, 1.0, 1.3, '#8a6440'); st(.66, 1.0, .68, .1 + S1 * .02, .6, '#555'); break;
    case 'umbrella': arm(.08, .7, .08, .82, L.coat); o.umb = 1; break;
    case 'laugh': c.translate(0, Math.abs(Math.sin(t * 5)) * .012); arm(.1, .62, .04, .56, L.coat); arm(-.1, .62, 0, .58, L.coat); break;
    default: arm(.1 * w + .03, .6, .16 * w + .04, .47, L.coat);
  }
  if (o.umb) { p.line(.06, .6, .06, 1.24, 1.1); c.beginPath(); c.moveTo(-.28, 1.12); c.quadraticCurveTo(.06, 1.46, .4, 1.12); c.quadraticCurveTo(.06, 1.17, -.28, 1.12); c.fillStyle = L.umb; c.fill(); p.ink(1); }
  c.restore(); p.px = X;
}
const look = (s, k) => { const r = i => hash(s * 7 + 3, i), o = { skin: pick(SKIN, r(1)), hair: pick(HAIR, r(2)), coat: pick(k === 'old' ? OLD : k === 'work' ? WORK : COAT, r(3)), leg: pick(LEG, r(4)), long: r(5) < .4, dress: k === 'old' ? r(6) < .35 : r(6) < .12, umb: pick(COAT, r(7)), bag: r(8) < .3 && !k ? pick(COAT, r(9)) : null }; if (k === 'work') { o.hat = '#e2b53a'; o.vest = '#f0e4a0'; } if (k === 'old' && r(9) < .5) o.hat = '#7d5a48'; if (k === 'pomp') o.vest = '#e2c93a'; if (k === 'guard') { o.coat = '#2f3a4a'; o.leg = '#2b2f38'; o.vest = '#a4492f'; } if (EPOCH[k]) { const E = EPOCH[k], lady = r(6) < E.lady; o.skin = pick(E.skin || EAST, r(1)); o.hair = r(2) < .12 ? '#9a938c' : '#2b2220'; o.coat = pick(E.coat, r(3)); o.leg = E.leg; o.dress = lady; o.gown = lady && E.gown || !lady && E.robe && r(7) < E.robe; o.bag = null; o.long = lady && r(5) < .5; o.hat = E.hat && !lady && r(9) < E.hats ? pick(E.hat, r(8)) : null; o.hk = lady ? E.lh : r(9) < (E.hp ?? .8) ? pick(E.hk || [null], r(8)) : null; o.hc = E.hc && pick(E.hc, r(10)); o.bald = !!E.bald; o.queue = !!E.queue; o.beard = !lady && r(11) < (E.beard || .12); o.vest = E.vest || null; o.top = pick(['#f1e4cc', '#d9b0a0', '#9db8a8', '#e6c98a'], r(13)); o.pig = pick(['#2E6E9E', '#5FA184', '#C8462F', '#D4AE57'], r(12)); } return o; };

const EAST = ['#efcfae', '#e8c19a', '#dcae86', '#c99a70', '#f2d8bd'], WEST = ['#efcfae', '#e2b58e', '#f2d8bd'];
/* 各年代的人：衣色、裤色、头上戴什么 */
const EPOCH = {
  han: { coat: ['#4a3a34', '#8a3a30', '#6a5a44', '#7d6a54', '#3f4a5a'], leg: '#5a4a3a', lady: .15, gown: 1, hk: ['bun'], hc: ['#2b2421', '#3a2a24'], lh: 'bun', hp: .3, robe: .5 },
  liang: { coat: ['#8a5a3a', '#7d6a54', '#5d6b78', '#a4694a', '#6a5a4a'], leg: '#5a4a3a', lady: .22, gown: 1, hk: ['felt', 'xia', 'bun'], hc: ['#6b4a30', '#4a3a30', '#8a7a62'], lh: 'bun', hp: .9, robe: .1 },
  wei: { coat: ['#a4492f', '#5d7d8a', '#8d7558', '#4a443e', '#7c8a63'], leg: '#e6dcc6', lady: .25, gown: 1, hk: ['fur', 'bun', 'felt'], hc: ['#3a302a', '#5a4030'], lh: 'bun', robe: .15 },
  zhou: { coat: ['#547C92', '#B87447', '#7F9F84', '#5a4a40', '#c9a878'], leg: '#4a4038', lady: .25, gown: 1, hk: ['fur', 'bun', 'felt'], hc: ['#3a302a'], lh: 'bun', robe: .15 },
  sui: { coat: ['#a4492f', '#3f6480', '#4E8A72', '#b99a52', '#8a5a40'], leg: '#4a3a34', lady: .3, gown: 1, hk: ['fu', 'bun'], hc: ['#2b2421'], lh: 'gao', robe: .35 },
  tang: { coat: ['#c8462f', '#2E6E9E', '#5FA184', '#d4ae57', '#efe0cc', '#8a4a58', '#e0a890'], leg: '#4a3a34', lady: .35, gown: 1, hk: ['fu', 'fu', 'bun'], hc: ['#2b2421'], lh: 'gao', robe: .5 },
  late: { coat: ['#8fae90', '#c9a86a', '#a85a44', '#7f9fac', '#e6d8c0', '#6a5a50'], leg: '#4a3a34', lady: .3, gown: 1, hk: ['fu', 'fu', 'felt'], hc: ['#2b2421', '#7a4a34'], lh: 'gao', robe: .5 },
  song: { coat: ['#6E9F80', '#A44B38', '#4a4440', '#C7AB6B', '#e0d6bc'], leg: '#3a322c', lady: .3, gown: 1, hk: ['fu', 'bun'], hc: ['#2b2421'], lh: 'gao', robe: .5 },
  xia: { coat: ['#7FA58A', '#B4794E', '#8a4a34', '#d9cfae'], leg: '#4a4034', lady: .2, gown: 1, hk: ['xia'], hc: ['#2b2421'], lh: 'bun', robe: .4 },
  artisan: { coat: ['#a98a68', '#8d7558', '#7a6a55', '#b98a5a', '#6f7a6a', '#c9b48a'], leg: '#6a5a48', lady: .06, gown: 0, hk: ['bun', 'bun', 'fu'], hc: ['#2b2421'], lh: 'bun', beard: .3 },
  hu: { coat: ['#a4492f', '#2f6480', '#c79a45', '#5d6b50', '#8a4a58'], leg: '#4a3a34', lady: .1, gown: 1, hk: ['felt'], hc: ['#e6dcc6', '#a4492f', '#6b4a30'], lh: 'bun', beard: .85, hp: 1, skin: WEST },
  monk: { coat: ['#a85a3a', '#8a6a44', '#b9864a', '#7a5a48', '#6a6a5a'], leg: '#7a5a40', lady: 0, robe: 1, bald: 1, hk: [null], hp: 0, beard: .05 },
  kid: { coat: ['#c8462f', '#2E6E9E', '#5FA184', '#d4ae57'], leg: '#6a5a48', lady: .4, gown: 1, hk: ['bun'], hc: ['#2b2421'], lh: 'bun', beard: 0 },
  dao: { coat: ['#46506a', '#5a5a56', '#6a5a4a', '#3f4a50', '#7a6a55'], leg: '#33343a', lady: .15, gown: 0, hk: ['cap', null], hc: ['#2b2b30', '#5a4a40'], lh: 'bun', queue: 1, robe: .4 },
  trav: { coat: ['#a08a62', '#7a7a62', '#8a7a5a', '#6a6a5a'], leg: '#5a5040', lady: 0, hat: ['#cdbb8a', '#6a5a44'], hats: .9, hk: [null], hp: 0, skin: WEST, beard: .4 },
  s43: { coat: ['#5d6b78', '#7a6a55', '#4a5560', '#8a7a62', '#6a7a6a'], leg: '#4a443e', lady: .3, gown: 0, hat: ['#6a6a5a'], hats: .2, hk: [null], hp: 0 },
  s65: { coat: ['#4a6080', '#56687f', '#5a6a5a', '#6a7a8a'], leg: '#3e4a5c', lady: .25, gown: 0, hat: ['#d9b84a', '#e6d8a8', '#56687f'], hats: .7, hk: [null], hp: 0 },
  guide: { coat: ['#2f5a78', '#33607f'], leg: '#2b3440', lady: .7, gown: 0, hk: [null], hp: 0, beard: 0, vest: '#c79a45' },
  sci: { coat: ['#f3f1ea', '#e6ebea', '#dfe6e8'], leg: '#4c5a6c', lady: .5, gown: 0, hk: [null], hp: 0, beard: .05 },
  sand: { coat: ['#d98a2b', '#c9b23a', '#5f7a62'], leg: '#56604a', lady: .25, gown: 0, hk: ['straw'], hc: ['#e2c98a'], hp: .8, lh: 'straw' }
};
