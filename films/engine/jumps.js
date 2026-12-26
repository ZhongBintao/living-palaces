/* 成片逐帧差扫描：[FILM=影片文件夹] node engine/jumps.js 成片.mp4
   找三种毛病：闪帧（只有一帧不一样，前后又对得上）、突跳（比左右几帧的变化大很多）、停住（连续多帧完全不动）。
   给了 FILM 就把镜头切点标出来，切点上的突跳不算。它只负责指出该看哪几帧，要用 still.js 的 3A@f10:18 亲眼看 */
const { spawnSync } = require('child_process'), v = process.argv[2]; if (!v) { console.log('用法：node engine/jumps.js 成片.mp4'); process.exit(1); }
const W = 108, H = 192, N = W * H, r = spawnSync('ffmpeg', ['-v', 'error', '-i', v, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 31 - 1 }), b = r.stdout, n = Math.floor(b.length / N); if (!n) { console.log(String(r.stderr)); process.exit(1); }
const diff = (i, j) => { let s = 0; for (let k = 0; k < N; k++) s += Math.abs(b[i * N + k] - b[j * N + k]); return s / N; }, D = [0]; for (let i = 1; i < n; i++) D.push(diff(i - 1, i));
let cuts = {}, fps = 30; if (process.env.FILM) { const t = require('./open.js').timeline(); fps = t.fps; t.shots.forEach(s => cuts[Math.round(s.start * fps)] = s.id); }
const med = a => a.sort((x, y) => x - y)[a.length >> 1], at = i => `第 ${i} 帧（${(i / fps).toFixed(2)} 秒）`; let c = 0, run = 0;
for (let i = 1; i < n; i++) {
  if (D[i] < .02) { run++; if (i === n - 1 && run >= 9) { c++; console.log(`停住  ${at(i - run)} 起 ${run} 帧`); } } else { if (run >= 9) { c++; console.log(`停住  ${at(i - 1 - run)} 起 ${run} 帧`); } run = 0; }
  if (cuts[i]) continue; const m = med([-4, -3, -2, 2, 3, 4].map(k => D[i + k] ?? 0));
  if (i + 1 < n && !cuts[i + 1] && D[i] > 2 && D[i + 1] > 2 && diff(i - 1, i + 1) < .35 * Math.min(D[i], D[i + 1])) { c++; console.log(`闪帧  ${at(i)} 变化 ${D[i].toFixed(1)}`); i++; } else if (D[i] > 5 && D[i] > 4 * m + 2) { c++; console.log(`突跳  ${at(i)} 变化 ${D[i].toFixed(1)}，左右约 ${m.toFixed(1)}`); }
}
console.log(`${n} 帧，${c} 处要看`);
