/* 打开一部片子。FILM=影片文件夹（里面要有 film.json），不写就用 engine/demo。
   film.json：{ title, timeline, scripts:[…], sub:{x,y,size,max,col,halo} }。TL=某文件 可临时换一条时间轴 */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), FILM = path.resolve(process.env.FILM || path.join(__dirname, 'demo'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const film = () => JSON.parse(fs.readFileSync(path.join(process.env.SNAP ? path.join(process.env.SNAP, 'film') : FILM, 'film.json')));
/* 镜头边界一律对齐到整帧 */
function timeline() {
  const frozen = process.env.TL_FROZEN; if (frozen) return JSON.parse(fs.readFileSync(frozen));
  const t = JSON.parse(fs.readFileSync(process.env.TL || path.join(FILM, film().timeline))); t.fps ||= 30; const r = v => Math.round(v * t.fps) / t.fps;
  t.shots.forEach(s => { s.start = r(s.start); s.end = r(s.end); }); t.total = t.shots[t.shots.length - 1].end; t.lines ||= []; t.lines.forEach(l => { l.subs ||= [{ text: l.text, start: l.start, end: l.end }]; }); return t;
}
/* 网址 /film/… 指影片文件夹，其余指 films/；渲染时两边都换成开头拍的快照 */
const serve = () => new Promise(ok => { const s = http.createServer((q, a) => {
  const u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])), base = process.env.SNAP, f = u.startsWith('/film/') ? path.join(base ? path.join(base, 'film') : FILM, u.slice(6)) : path.join(base || ROOT, u);
  fs.readFile(f, (e, b) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); a.end(b); }); }).listen(0, '127.0.0.1', () => ok(s)); });
async function open(o = {}) {
  const s = await serve(), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 540, height: 960 } }); page.setDefaultTimeout(180000);
  page.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))); page.on('console', m => /readback|willRead/.test(m.text()) || console.log('LOG', m.text()));
  await page.goto(`http://127.0.0.1:${s.address().port}/engine/index.html`); const cfg = await page.evaluate(() => READY), tl = timeline();
  await page.evaluate(([t, o]) => ENG.init(t, o), [tl, { ss: +(process.env.SS || o.ss || 1), sub: cfg.sub }]); await page.evaluate(() => Promise.all([document.fonts.load('900 60px Sub', '开门'), document.fonts.ready]));
  return { page, tl, film: cfg, close: async () => { await b.close(); s.close(); } };
}
module.exports = { open, timeline, film, ROOT, FILM };
