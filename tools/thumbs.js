// 生成缩略图：<作品>/thumbs/0.jpg（1200×760）、1.jpg…（640×400），以及首页卡片 assets/<作品>.jpg（1200×800）。
// 用法：先在仓库根目录 python3 -m http.server 8000，再 node tools/thumbs.js notre-dame [起始编号] [结束编号]
// 需要 Playwright。首页卡片的取景写在 CARD 里，没有写的作品不生成卡片。
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const CARD = { mogao: [104, 25, 176], 'notre-dame': [-4, 36, 232], versailles: null, louvre: null }; // 中心 x、中心 y、画面宽（米）
const [work, from = 0, to = 99] = process.argv.slice(2), base = process.env.BASE || 'http://localhost:8000', root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(path.join(root, work, 'thumbs'), { recursive: true });
  const page = async (w, h) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(`${base}/${work}/#plate-0`); await p.waitForFunction(() => (window.palace || window.louvre) && document.getElementById('ld').hidden, null, { timeout: 60000 });
    await p.addStyleTag({ content: '#viewer>:not(canvas){display:none!important}' });
    await p.evaluate(() => { const W = window.palace || window.louvre, L = document.getElementById('bL'); W.sheet.on = false; if (L && L.getAttribute('aria-pressed') === 'true') L.click(); for (let k = 0; k < 100; k++) W.life.step(.05, k * .05); });
    return p;
  };
  const shoot = async (p, v, file) => { await p.evaluate(v => { const s = (window.palace || window.louvre).sheet; s.fly(v[0], v[1], v[2], 0); s.finish(); s.draw(); }, v); await p.screenshot({ path: path.join(root, file), type: 'jpeg', quality: 82 }); console.log(file); };
  const p = await page(640, 400), views = await p.evaluate(() => PLATES.map(q => [q[2], q[3], q[4]]));
  for (let i = Math.max(1, +from); i < views.length && i <= +to; i++) await shoot(p, [views[i][0], views[i][1], views[i][2] * .9], `${work}/thumbs/${i}.jpg`);
  if (+from === 0) { const q = await page(1200, 760); await shoot(q, views[0], `${work}/thumbs/0.jpg`); if (CARD[work]) { const c = await page(1200, 800); await shoot(c, CARD[work], `assets/${work}.jpg`); } }
  await b.close();
})();
