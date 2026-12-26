# 短片工具箱

**先看这里：讨论选题、写分镜的时候，不要读这个目录。分镜确定以后，再来这里找工具。**

这些是工具，不是样板。选题、结构、人物、构图、配色、节奏、配乐，每条片子都重新设计。工具不合适就改，或者不用。

| 文件夹 | 是什么 |
| --- | --- |
| [`经验.md`](经验.md) | 踩过的坑、质检清单、额度中断后怎么续做。开工前读一遍 |
| [`engine/`](engine/README.md) | 画笔、镜头、立体场景、转场、字幕、分段渲染、抽帧检查；`demo/` 是最小示例 |
| [`figures/`](figures/README.md) | 人和动物的骨架、手、走路；人的长相和衣着全是参数，没有现成角色 |
| [`style/`](style/) | 一张画风色卡：纸、墨线、排线、水彩、光影。画风可以沿用，也可以换 |
| [`audio/`](audio/README.md) | 配音、配乐、音效、混音脚本，下载办法和授权。需要声音时再看 |

## 从零做一条新片
需要 Node、Playwright（带 Chromium）和 ffmpeg。先 `export NODE_PATH=$(npm root -g)`，以下都在 `films/` 里运行。

1. 分镜定稿：每个镜头的编号、秒数、画面、台词。
2. 建影片文件夹（可以放在仓库外），照 `engine/demo/` 写三个文件：`film.json`、`timeline.json`、`shots.js`。
3. 需要旁白就先录旁白，用实际句长定时间轴，**锁定后**再画。
4. 逐个镜头写，边写边抽帧看：

```bash
FILM=影片文件夹 node engine/still.js 看.jpg 4 400 1A@0 1A@50% 1A@end
```

5. 检查，再出片：

```bash
FILM=影片文件夹 node engine/check.js
```

```bash
FILM=影片文件夹 SND=混音.wav P=2 node engine/render.js 成片.mp4
```

6. 照 `经验.md` 的清单质检，请没参与的人看，改完再出最终版。

成片、模型、原始音效、中间文件都不要提交。

旧作存档在分支 `archive/manhattan`，只有作者要求修改那条片子时才看。
