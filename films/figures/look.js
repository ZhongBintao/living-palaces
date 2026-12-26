/* 造一个人：LOOK({参数}) → 交给 person(p, x, y, 身高, 这个人, 动作)。这里没有现成角色，每条片子按题材自己定参数；不够用就改 fig.js 或另写。
   体型：height 米  build 肩宽倍数  head 头的倍数  child:1 小孩比例
   脸型：skin 0–5 或色值  jaw 下颌宽 .75–1.3  chin 下巴长 -.15–.35  cheek 0–.1  nose long|bulb|button|hook|broad|roman  brow [斜, 高, 粗]  mouth smile|flat|laugh|o|smug|grit  beard  tash  glasses
   头发：hair short|long|bun|knot|bald…  hairCol 色值  hat 见 fig.js 里 F.hat 的各种写法  hatCol
   衣着：style jacket|over|coat|vest|smock|gown  top 上衣色  bottom 裤色  pants 1 长裤（不写是及膝）  shoe  scarf 色值  apron  belt  bag  backpack  hood
   更细的开关直接写在 L（衣服）、F（脸）里，会盖过上面的 */
const LOOK = (o = {}) => { const k = o.child, s = typeof o.skin === 'string' ? o.skin : SKIN[o.skin ?? 0], L = { skin: s, coat: o.top || '#8b9a8a', leg: o.bottom || '#6a6258', style: o.style || 'jacket', shoe: o.shoe || '#4a3a30' };
  for (const q of ['pants', 'scarf', 'apron', 'belt', 'bag', 'backpack', 'hood', 'vest', 'stock', 'len', 'sleeveCol']) if (o[q] != null) L[q] = o[q]; if (o.pants == null && L.style !== 'gown') L.pants = 1;
  const F = { hair: o.hairCol || '#4a3528', hs: o.hair || 'short', shape: [o.jaw ?? 1, o.chin ?? (k ? -.12 : .05), o.cheek ?? (k ? .08 : 0)], nose: o.nose || (k ? 'button' : 'long'), brow: o.brow || [0, .44, 1.3], mouth: o.mouth || 'smile' };
  if (o.hat) { F.hat = o.hat; F.hatc = o.hatCol || '#7a6a58'; } for (const q of ['beard', 'tash', 'glasses', 'eyes']) if (o[q] != null) F[q] = o[q];
  return { h: o.height || (k ? 1.15 : 1.7), sw: o.build ?? 1, hs: o.head ?? (k ? 1.4 : 1), L: { ...L, ...o.L }, F: { ...F, ...o.F } }; };
/* 想用名字叫人，就在自己的影片里登记：CASTING.名字 = LOOK({...}) */
const CASTING = {};
