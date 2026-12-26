/* 拍网站画面。先在仓库根目录 python3 -m http.server 8123
   抽帧：node shoot.js still v|h 输出.jpg 列数 缩略宽 镜@秒…（秒可写 50% end）
   出片：node shoot.js render v|h 输出.mkv [镜…]   环境变量 P 并行数  SEG 分段目录  KEEP=1 续渲  SC=0.5 小样  SND 音轨 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const D = __dirname, BASE = process.env.BASE || 'http://localhost:8123', [mode, ori, out, ...A] = process.argv.slice(2), FPS = 30, V = ori === 'v', SC = +(process.env.SC || 1);
const TL = JSON.parse(fs.readFileSync(process.env.TL_FROZEN || D + '/timeline.json')), shot = id => TL.shots.find(s => s.id === id), nf = s => Math.round((s.end - s.start) * FPS);
async function open() {
  const b = await chromium.launch(), p = await b.newPage({ viewport: V ? { width: 540, height: 960 } : { width: 960, height: 540 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('页面报错', e.message));
  await p.addInitScript(() => { let s = 7; window.RESEED = () => { s = 7; }; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { localStorage.clear(); } catch { } });
  await p.addInitScript({ path: D + '/hares.js' });
  const patch = (f, L) => p.route('**/mogao/' + f, async r => { const a = await r.fetch(); let t = await a.text(); for (const [x, y] of L) { if (!x.test(t)) throw new Error('网站代码变了，替换不上：' + f + ' ' + x); t = t.replace(x, y); } r.fulfill({ response: a, body: t }); });
  await patch('life.js', [[/^const hares = .*$/m, "const hares = (p, x, y, r, a = 0, col = '#6b4a3a', ear) => HARES(p, x, y, r, a, col, ear);"]]);
  await patch('mural.js', [[/^const rabbits = .*$/m, "const rabbits = (p, K, x, y, r, a0 = 0, col = '#efe6d6') => HARES(p, x, y, r, a0, col);"], [/r < 1024/, 'r < 4096'], [/innerWidth < 700 \? 9e6 : 22e6/, '12e7']]); // 贴图放清楚一点
  await patch('revels.js', [[/a: 1, age: u - 38, big: 1/, 'a: .5 + .5 * clamp((u - 38) / 2, 0, 1), age: 9, big: 1'], [/if \(u > 40\) (L\.push\(\{[^}]*)a: 1, age: u - 40/, 'if (u > 38) $1a: .5 + .5 * clamp((u - 38) / 2, 0, 1), age: 9']]); // 大佛整身一起亮，渐亮由 shots.js 盖一层暗色来做
  await patch('micro.js', [[/if \(!n\) \{ hares/, 'if (1) { hares']]);
  await p.goto(BASE + '/mogao/#plate-0'); await p.waitForFunction(() => window.palace && document.getElementById('ld').hidden, null, { timeout: 60000 });
  await p.addStyleTag({ content: [['Sub', 'Sub.woff2'], ['Wen', 'LXGWWenKai-Regular.sub.ttf'], ['Xiao', 'ZCOOLXiaoWei-Regular.sub.ttf']].map(([n, f]) => `@font-face{font-family:${n};src:url(/films/mogao-hare/fonts/${f})}`).join('') + '#hint{display:none!important}#film{position:fixed;inset:0;width:100%;height:100%;z-index:99999;pointer-events:none}body.clean #viewer>:not(canvas){display:none!important}' });
  await p.addScriptTag({ path: D + '/shots.js' }); await p.evaluate(([tl, v]) => FILM.init(tl, v), [TL, V]); return { p, close: () => b.close() };
}
const grab = (p, q) => p.screenshot(q ? { type: 'jpeg', quality: q } : { type: 'png' });
async function frames(id, a, b, cb) { const { p, close } = await open(); try { await p.evaluate(i => FILM.enter(i), id); await p.evaluate(n => FILM.skip(n), a); for (let i = a; i < b; i++) { await p.evaluate(i => FILM.frame(i), i); await cb(p, i); } } finally { await close(); } }
(async () => {
  if (mode === 'still') {
    const [cols, w, ...T] = A, J = {}, dir = fs.mkdtempSync(path.join(process.env.TMP_DIR || D + '/out', '_t')); T.forEach((x, k) => { const [id, v] = x.split('@'), n = nf(shot(id)); const f = Math.min(n - 1, Math.max(0, v === 'end' ? n - 1 : v.endsWith('%') ? Math.round(n * parseFloat(v) / 100) : Math.round(v * FPS))); (J[id] ||= []).push([f, k]); });
    await Promise.all(Object.entries(J).map(async ([id, L]) => { L.sort((a, b) => a[0] - b[0]); const { p, close } = await open(); await p.evaluate(i => FILM.enter(i), id); let at = 0; for (const [f, k] of L) { await p.evaluate(n => FILM.skip(n), f - at); await p.evaluate(i => FILM.frame(i), f); at = f + 1; fs.writeFileSync(`${dir}/${String(k).padStart(4, '0')}.jpg`, await grab(p, 95)); } await close(); }));
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/%04d.jpg`, '-vf', `scale=${w}:-2:flags=area,tile=${Math.min(cols, T.length)}x${Math.ceil(T.length / cols)}:padding=6`, '-frames:v', '1', '-q:v', '2', out], { stdio: 'inherit' }); fs.rmSync(dir, { recursive: true }); return;
  }
  const W = process.env.SEG || out + '.seg';
  if (mode === '_w') { const [id, a, b, f] = A, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-vf', `scale=${(V ? 1080 : 1920) * SC}:-2:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-qp', '8', '-threads', '1', f + '.tmp.mkv'], { stdio: ['pipe', 'inherit', 'inherit'] }); await frames(id, +a, +b, async p => { if (!ff.stdin.write(await grab(p, 98))) await new Promise(r => ff.stdin.once('drain', r)); }); ff.stdin.end(); const c = await new Promise(r => ff.on('close', r)); if (c) process.exit(1); fs.renameSync(f + '.tmp.mkv', f); return; }
  if (!process.env.KEEP) fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W, { recursive: true }); const ids = A.length ? A : TL.shots.map(s => s.id), N = 60, jobs = []; for (const id of ids) for (let i = 0, n = nf(shot(id)); i < n; i += N) jobs.push([id, i, Math.min(n, i + N), `${W}/${id}_${String(i).padStart(4, '0')}.mkv`]);
  const q = jobs.filter(j => !fs.existsSync(j[3])), t0 = Date.now(); let bad = 0; await Promise.all(Array.from({ length: +(process.env.P || 3) }, async () => { while (q.length) { const j = q.shift(); let c = 1; for (let k = 0; k < 2 && c; k++) c = await new Promise(r => spawn('node', [__filename, '_w', ori, out, ...j], { stdio: 'inherit' }).on('close', r)); if (c) { bad++; console.log('段失败', j); } } })); if (bad) process.exit(1);
  fs.writeFileSync(W + '/l.txt', jobs.map(j => `file '${path.resolve(j[3])}'`).join('\n')); const snd = process.env.SND, n = jobs.reduce((s, j) => s + j[2] - j[1], 0);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', W + '/l.txt', ...(snd ? ['-i', snd, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : []), '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', process.env.CRF || '18', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-r', FPS, '-frames:v', n, out], { stdio: 'inherit' });
  console.log(r.status ? '合成失败' : '完成', out, n, '帧', ((Date.now() - t0) / 1000 | 0) + 's'); process.exit(r.status || 0);
})().catch(e => { console.error(e); process.exit(1); });
