# 三只兔子（莫高窟网站宣传片，75 秒，竖版和横版）

直接拍网站画面：`shoot.js` 逐帧驱动 `/mogao/`，`shots.js` 写镜头和叠加层，`timeline.json` 由旁白锁定（`audio/build.py --lock` 生成，不要手改）。成片、混音和字体不提交。

```bash
export NODE_PATH=$(npm root -g)
```
```bash
node shoot.js still v out/看.jpg 3 400 1@3 5@50% 7@end
```
```bash
SND=混音.wav P=4 node shoot.js render v out/三只兔子-竖版.mp4
```

- 先在仓库根目录开服务器：`python3 -m http.server 8123`。
- `fonts/` 要放三个文件：`Sub.woff2`（从 `../engine/` 复制），以及 `LXGWWenKai-Regular.sub.ttf`、`ZCOOLXiaoWei-Regular.sub.ttf`（用 `pyftsubset 原字体 --text-file=shots.js` 生成）。
- 声音：按 `../audio/README.md` 装好环境，旁白 7 句都用种子 1；再依次跑 `audio/music.py`、`audio/sfx.py`、`../audio/mix.py`。
- 拍摄时在浏览器内存里改了几处网站代码（不动网站文件）：三只兔子换成 `hares.js` 的画法，贴图加清晰，大佛整身渐亮。网站代码变了、替换不上时会直接报错。
- 封面：先抽底图 `node shoot.js still v 底图.png 1 1080 1@0.1`（横版用 `h`、`1920`），再 `python3 cover.py 底图.png 输出.jpg v`。需要 `fonts/ZCOOLXiaoWei-Regular.ttf` 完整字体。
- 发布用的标题、简介、史实依据和授权在 `发布文案.md`。
