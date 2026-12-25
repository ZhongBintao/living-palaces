/* 共用的 bloom.js 不改，这里只做两处取舍：洞窟的光从窟门来，由 life.js 自己画，不用默认的室内斜光；两场夜戏自己画天空和月亮。 */
{ const after = BLOOM.after; BLOOM.after = (L, p, t) => { if ((L.act.years || L.act.laba) && p.v.y1 > -24) return; const R = ROOMS.splice(0); try { after(L, p, t); } finally { ROOMS.push(...R); } }; }
