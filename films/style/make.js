/* 重新出画风参考图的原始画面：node style/make.js 输出前缀 [镜头,…]，每张 2160×3840。在 films/ 里跑 */
process.env.FILM ||= require('path').join(__dirname, 'film'); const fs = require('fs'), { open } = require('../engine/open.js'), [, , out = 'card_', ids = 'PEOPLE,DAY,DUSK,NIGHT,RAIN'] = process.argv;
(async () => { const { page, close } = await open({ ss: 2 }); for (const id of ids.split(',')) { const u = await page.evaluate(id => { ENG.paint(id, 0, 1); return ENG.c.toDataURL('image/png'); }, id); fs.writeFileSync(out + id + '.png', Buffer.from(u.split(',')[1], 'base64')); console.log(id); } await close(); })();
