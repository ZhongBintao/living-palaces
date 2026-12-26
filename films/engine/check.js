/* 时间轴检查：FILM=影片文件夹 node engine/check.js
   查镜头首尾相接、对齐整帧、有没有注册画面、字幕行数字数、字幕停留够不够读、说话有没有超出总长。只报问题，不改文件 */
const fs = require('fs'), path = require('path'), { film, timeline, FILM } = require('./open.js');
const f = film(), raw = JSON.parse(fs.readFileSync(process.env.TL || path.join(FILM, f.timeline))), t = timeline(), out = [], say = s => out.push(s), max = (f.sub || {}).max || 14;
raw.shots.forEach((s, i) => { for (const k of ['start', 'end']) if (Math.abs(s[k] * t.fps - Math.round(s[k] * t.fps)) > .02) say(`${s.id} 的 ${k}=${s[k]} 不在整帧上`); const n = raw.shots[i + 1]; if (n && Math.abs(n.start - s.end) > 1e-3) say(`${s.id} 到 ${n.id} 之间差 ${(n.start - s.end).toFixed(3)} 秒`); if (s.end - s.start < .5) say(`${s.id} 只有 ${(s.end - s.start).toFixed(2)} 秒`); });
if (raw.total != null && Math.abs(raw.total - t.total) > .02) say(`total 写的是 ${raw.total}，镜头加起来是 ${t.total}`);
const src = f.scripts.map(s => fs.readFileSync(path.join(FILM, s), 'utf8')).join('\n'); for (const s of t.shots) if (!new RegExp(`SHOT\\(\\s*['"\`]${s.id}['"\`]`).test(src)) say(`${s.id} 没找到 SHOT('${s.id}', …)，会显示占位图`);
let last = -1; for (const l of t.lines) for (const q of l.subs) { const R = q.text.split('\n'), n = q.text.replace(/[\s，。！？；：、“”]/g, '').length, d = q.end - q.start, name = `${l.id}“${q.text.replace(/\n/g, '')}”`;
  if (R.length > 2) say(`${name} 超过两行`); if (R.length > 1 ? R.some(r => r.length > max) : q.text.length > max * 2) say(`${name} 一行超过 ${max} 字`); if (d <= 0) say(`${name} 时长不对`); else if (n / d > 7.5) say(`${name} 每秒 ${(n / d).toFixed(1)} 字，读不过来`); if (q.start < last - 1e-3) say(`${name} 和上一条字幕重叠`); if (q.end > t.total) say(`${name} 超出片长`); last = q.end; }
console.log(`${f.title || ''}  ${t.shots.length} 个镜头  ${t.total} 秒  ${Math.round(t.total * t.fps)} 帧`); console.log(out.length ? out.join('\n') : '时间轴没有问题'); process.exit(out.length ? 1 : 0);
