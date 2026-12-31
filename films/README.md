# 短片工具箱

**讨论选题、写分镜的时候不要读这个目录，分镜确定以后再来找工具。** 选题、结构、人物、构图、配色、节奏、配乐，每条片子都重新设计；工具不合适就改，或者不用。

- [`经验.md`](经验.md)：踩过的坑和质检清单，开工前读
- [`engine/`](engine/README.md)：画面、字幕、渲染、检查，附最小示例 `demo/`
- `figures/`：人和动物的画法，用法写在 `engine/README.md`。**画人之前必读** `经验.md` 的“人的四肢和手”，并打开对错对照图 [`style/limbs.jpg`](style/limbs.jpg)；手里拿东西，再看“手和器具”和 [`style/tools.jpg`](style/tools.jpg)
- [`style/`](style/README.md)：画风参考图，画之前打开看：人物近景 [`people.jpg`](style/people.jpg)、四种光线 [`light.jpg`](style/light.jpg)、笔法放大 [`strokes.jpg`](style/strokes.jpg)、远中近景别 [`shots.jpg`](style/shots.jpg)、连续动作和推镜头 [`motion.jpg`](style/motion.jpg)，线多粗、暗部多深看“笔法数值”表。只学画法，不学长相、构图、配色
- [`map/`](map/README.md)：地图科普短片：卫星底图、城市街道、找实景、中文旁白
- [`audio/`](audio/README.md)：配音和混音，需要声音时再看

## 做一条新片
需要 Node、Playwright、ffmpeg。先 `export NODE_PATH=$(npm root -g)`，在 `films/` 里运行。

1. 照 `engine/demo/` 建影片文件夹。有旁白就先录，按实际句长锁定时间轴，再画。
2. 逐个镜头写，边写边抽帧。人的动作优先用 `MOVE`，要自己摆就按关节角度写，不要猜手的坐标：

```bash
FILM=影片文件夹 node engine/still.js 看.jpg 3 400 1A@0 1A@50% 1A@end
```

3. 查时间轴和四肢。`limbs.js` 报出的每一处都改掉，再出片。出片时会自动再查一遍四肢，不过就不出片：

```bash
FILM=影片文件夹 node engine/check.js
```

```bash
FILM=影片文件夹 node engine/limbs.js
```

```bash
FILM=影片文件夹 SND=混音.wav P=2 node engine/render.js 成片.mp4
```

4. 照 `经验.md` 质检。成片、模型、音效、中间文件都不提交。

旧作存档在分支 `archive/manhattan`，只有作者要求修改那条片子时才看。
