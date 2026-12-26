# 画面怎么写：引擎、人物、动物

`film.json` 写片名、时间轴文件、要加载的脚本，可选 `sub`（字幕位置、字号、颜色）。先看 `demo/`，一共一个镜头。

| 脚本 | 用途 |
| --- | --- |
| `still.js 输出.jpg 列数 宽 镜头@时间…` | 抽帧拼图。时间可写秒、`50%`、`end`、`0:2:0.25`、`f10:18`；环境变量 `NOSUB=1` `SS=2` `CROP=x,y,w,h` |
| `render.js 输出.mp4 [镜头…]` | 出片。`P` 并行数，`SND` 音轨，`CRF`，`KEEP=1` 续渲，`SEG` 分段目录 |
| `join.sh 输出.mp4 分段目录…` | 拼接分段 |
| `check.js` / `jumps.js` | 查时间轴 / 查闪帧和突跳 |

用浏览器看：在 `films/` 起静态服务器，打开 `engine/index.html?film=demo&t=2.5`，加 `&play=1` 播放。`film` 是相对 `engine/` 的路径。


## 坐标
- 画面单位：1 = 60 像素；x∈[-9,9]，y∈[-8,24]，**y 向上**；屏幕中心 (0,8)。
- 像素换算：`PXX(px)`、`PXY(px)`。字幕区 px 1420–1580 = y 0.33…-2.33；底部 330 px = y < -2.5；右侧 130 px = x > 6.8。
- `HZ FO CH` 是全局的一点透视参数（pr/at/fence/sideWall 等 space.js 函数用），每次进 draw 前复位成 7/26/3，自己在 draw 开头设。

## 注册镜头
`SHOT('3A', { draw(p, t, d) {…} })`。每个文件整体包一层 `(() => { … })();`，避免全局重名。
- `p`：画笔（ink.js 的 Pen）：`poly([x,y…],色,线宽) pline line lines box wash circ oval path(fn) blob grad hatch hatchPoly`，`p.c` 是原生 2D 上下文。线宽约 1=细线、1.5–2=近景主线。色可为 null（只描线）。
- `t` 镜头内秒，`d` 镜头时长。只能由 t 决定；随机用 `hash(i, seed)`。
- 时间工具（全局）：`seg(t,a,b)` 0–1，`S01 eOut eIn eBack` 缓动，`keys(t,[[0,值],[.5,值]…])` 关键帧（值可为数组）。

## 线条不闪的规矩（重要）
Pen 的抖动默认由坐标决定：**东西一动，坐标一变，线就每帧乱闪**。所以：
1. 不动的背景放进 `LAYER`；2. 会动的东西用平移/缩放变换（`p.c.translate`）画，局部坐标不变；3. 坐标本身在变的（三维投影、形变），包一层 `p.seed(编号, () => {…})`，抖动就锁定在编号上。人物 `person()` 已自带，每秒抖 6 次。要让某物也按 6 次/秒抖：`p.seed(编号*100 + p.bo % 4, …)`。

## 缓存
`const L = LAYER('唯一名', q => {…画一次…}, {x0,y0,x1,y1,s})`，然后 `L.draw(p, {x,y,k,cx,cy,r,a,op})`（平移、绕点缩放、旋转、透明度、混合）。默认范围 [-9.2,9.2]×[-8.2,24.2]；要横移就把范围放宽；要推近 k 倍就给 s:k（清晰度）。多层各自移动不同距离 = 视差。
`GROUP(p, q => {…}, alpha, 'multiply')`：把一组东西合成后整体半透明。

## 三维
`const C = CAM({ x, h, d, fo:26, hz:7, yaw, pitch })`，单位米，X 右、D 向前、H 高。
- `C.pr(X,D,H)` → 屏幕坐标；`C.poly` `C.line` 自动裁剪；`C.at(p, X, D, H, (p,s) => {…})` 以米为单位画立牌；`C.person(p, X, D, 人, 动作, {…})`。
- `C.box(p, {x,d,h,w,dp,ht}, {col, side, lside, roof, front:f=>…, right, left, top})`；`f.rects([[u0,v0,u1,v1]…], 色, 线宽)` 在面上画窗。
- `camMix(a, b, k)` 机位过渡；`PAINTER([[D, fn]…])` 远的先画。俯看优先抬 `hz`。动镜时把立体物包在 `p.seed` 里。

## 转场
`TR.leaves` `sheet` `dust` `smoke` `snow` `full(p, 色, 透明度)`：k 从 0 到 1 盖满，下一个镜头用 `1-k` 退开。

## 人物和动物（`../figures/`）
没有现成角色。人用 `LOOK({…})` 造，参数写在 `look.js` 开头。`person(p, x, y, 身高, 人, 动作, 选项)`，(x, y) 是脚底；选项有 `f` 朝向、`t` 自动眨眼、`T` 转头、`back:1`、`face:{eyes, mouth, brow}`、`shadow:false`。
- 动作在 `MOVE`：`stand walk walkX run bow crouch kneel cheer wave reach point hold pull wipe shrug hips talk`，参数看 `act.js`；`MOVE.mix(A,B,k)` 过渡。走路用 `walkX(位移/身高)`，脚才不打滑。
- 手脚由目标点驱动：自己写动作就返回 `{hands:[远手,近手], feet, hip, lean}`，手是 `{x, y, t:'grip|open|point'}`，局部坐标 = ((X-x)/h*f, (Y-y)/h)。
- 动物在 `ANIMAL`，别的动物用同一套骨架自己写。
- 看设定图：`node figures/sheet.js 输出.jpg looks|acts|walk|animals`。
