# 画面怎么写：引擎、人物、动物

`film.json` 写片名、时间轴文件、要加载的脚本，可选 `sub`（字幕位置、字号、颜色）。先看 `demo/`，一共一个镜头。

| 脚本 | 用途 |
| --- | --- |
| `still.js 输出.jpg 列数 宽 镜头@时间…` | 抽帧拼图。时间可写秒、`50%`、`end`、`0:2:0.25`、`f10:18`；环境变量 `NOSUB=1` `SS=2` `CROP=x,y,w,h` |
| `render.js 输出.mp4 [镜头…]` | 出片。`P` 并行数，`SND` 音轨，`CRF`，`KEEP=1` 续渲，`SEG` 分段目录 |
| `join.sh 输出.mp4 分段目录…` | 拼接分段 |
| `check.js` / `jumps.js` | 查时间轴 / 查闪帧和突跳 |
| `limbs.js [镜头,镜头…]` | **出片前必跑。**逐帧查人的四肢：够不着、超出关节范围、单帧突跳、手形瞬换、手掌突然翻面、摊开的手少手指、胳膊挡脸、拿着东西手却没握、两手在杆上打滑。有问题退出码为 1。`render.js` 出片前也会自动跑，不过就停；放大看过、确认是误报，才写 `LIMBS=理由` 放行 |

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

## 现成的笔（`strokes.js`，全局 `ST`）
数值的依据见 [`../style/README.md`](../style/README.md) 的“笔法数值”。颜色只是默认值，每条片子自己定。`s` 是种子，同一处给固定的数。
- 光：`ST.tint(p, 色, 浓度)` 整张换天光；`ST.glow(p, x, y, 半径, 色, 强度, 叠法, 压扁)` 灯、窗、炉火。
- 面：`ST.shade(p, 多边形, 浓度, 排线间距)` 暗部；`ST.stones(p, x0, y0, x1, y1, {w, h, keep, cols, s})` 砖和石，`keep` 是画出来的比例；`ST.planks(p, x0, y0, x1, y1, 条数, {col, s})` 木板。
- 线：`ST.dash(p, x0, y0, x1, y1, s, 线宽, 色)` 断笔；`ST.ripples(p, x0, x1, 近岸y, 远岸y, 条数, s)` 水纹，先剪掉船和人。
- 东西：`ST.foliage(p, x, y, 半径, 团数, s, 色)` 树叶；`ST.bough(p, 中线点, 根粗, 梢粗)` 树枝；`ST.cloud(p, x, y, 宽, 高, s, 色)` 云；`ST.house(p, x, y, 宽, 高, 墙色, 顶色, s, 远近, 雾色, 窗大小)` 房子，返回每扇窗的位置，夜里点灯用；`ST.steam(p, x, y, 高, t, s)` 热气。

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
- **自己摆姿势，按关节角度写**，不要猜手的坐标：`MOVE.J(手, 上臂抬多少度, 朝哪边, 肘弯多少度, {body, turn, t, palm})`。手 0 远 1 近；朝向 0 正前、90 正侧、负数胸前；`turn` 前臂往外转为正；`body` 传同一个 `{hip, lean}`（`lean` 负数是前倾）。例：
  ```js
  const bd = { hip: [0, .473], lean: -.05 };
  const m = MOVE.norm({ ...bd, hands: [MOVE.J(0, 60, 20, 40, { body: bd, t: 'flat', palm: 'offer' }), MOVE.J(1, 5, 20, 18, { body: bd })] });
  ```
- 手要碰到东西时才写坐标 `{x, y, t}`，局部坐标 = ((X-x)/h*f, (Y-y)/h)。肘的位置由骨架算，不用管；要抬肘写 `el: 度数`。旧参数 `b`（肘朝向）已经不起作用。
- 手形 `t`：`rest open flat point fist grip hook pinch`。掌心 `palm`：`up down front back in out cam away offer`。握杆、握绳用 `grip`，再写杆的角度 `a`；两只手握同一根时加 `thumb: 1`。
- 手默认五指全画。极小的人物想省线条，可写 `LOOK({ L: { fingers: 'auto' } })`：并拢的手指合成一块，张开时才分清。
- 盘子托在两只手上面，道具加 `over: 1`，盘子才会盖住手掌。手指在画面上够粗时，会自动画出指甲和指节。东西夹在身体和手之间（案板、面团），画在 `fig: { mid: () => … }` 里，例子见 `../style/film/bakery.js`。
- 摊手、递东西用 `palm: 'offer'`：掌心朝上并斜向镜头，五根手指才错得开。用 `up` 会从侧面看过去，手指叠成一片。
- **手里拿着东西，用 `TOOL` 和 `MOVE.use`**，不要自己在 `person()` 前后另画道具：
  `person(p, x, y, h, 人, MOVE.use('hammer', .3, .66, 1.2), { fig: { tool: TOOL.hammer } })`
  三个数是拳心的位置和杆的角度（身高为 1）。道具跟着手走，手掌、道具、手指自动分层，手按粗细张开。现有 `stick hammer broom umbrella cup pen bucket tray box magnifier bottle rod key suitcase baby telescope book`。粗的东西（`r` 大于 .014），拇指和四指会从两边绕过去，手腕也自动挑最顺的摆法。端杯 `('cup', .27, .66, 1.57)`，喝 `('cup', .155, .795, 2.15)`。
  - 边走边拿：`{ base: MOVE.walk(q) }`。来回挥动：写 `thumb: 1`，免得中途换手势。
  - 新道具照 `figures/tools.js` 写一项：拿法 `way`、哪只手 `hold`、粗细 `r`、画法 `draw`（原点在拳心，x 轴沿着杆）。两手高低不同就写 `at`（参照 `baby`）。画完加进 `sheet.js` 的 `tools2` 放大看。
  - 按、推用 `MOVE.reach`；绳子这类连着别处的东西，仍按 `MOVE.pull` 自己画。
- 骨长固定，关节有活动范围，都在 `figures/rig.js` 的 `B`、`LIM`。够不着时身体会稍微前倾、沉胯，再不够就停在半路，由 `limbs.js` 报错。**不要放宽 `LIM` 或拉长骨头来消除报错**，改站位或换姿势。
- 确实要挡脸的动作（擦汗、捂嘴），在那只手上写 `face: 1`。
- 动物在 `ANIMAL`，腿是另一套算法，`limbs.js` 查不到，要自己放大看。别的动物用同一套骨架自己写。
- 看设定图：`node figures/sheet.js 输出.jpg looks|acts|hands|tools|tools2|moves|walk|animals`。`hands` 看手形和掌心，`moves` 看过渡的中间几步。
