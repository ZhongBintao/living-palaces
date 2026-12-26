# figures：人和动物

没有现成角色。人用 `LOOK({…})` 按题材造，参数写在 `look.js` 开头；衣着、脸型不合适就改 `fig.js`。

`person(p, x, y, 身高, 人, 动作, 选项)`：(x, y) 是脚底。选项：`f` 朝向 ±1，`t` 自动眨眼，`T` 转头，`back:1` 背面，`face:{eyes, mouth, brow, lx, ly}`，`shadow:false`，`fig:{mid, after, behind, onHead}` 插画道具。

动作都在 `MOVE`：`stand(t,seed) walk(圈) walkX(位移/身高) run(圈) bow(k) crouch(k) kneel(k) cheer(t,s,k) wave(t,s,k) reach(x,y,k,{two}) point(k) hold(x,y,角度,{gap}) pull(k,绳角) wipe(t,k) shrug(k) hips(t) talk(t,seed)`；`MOVE.mix(A,B,k)` 过渡。

**手脚由目标点驱动。** 动作对象里 `hands:[远手,近手]`，每只 `{x,y,t:'grip|open|point',a,b,k}`；`feet:[[x,y]…]`、`hip`、`lean`、`tilt`。自己写动作就返回这些。让手抓住东西：局部坐标 = ((X-x)/h*f, (Y-y)/h)。走路用 `walkX`，位移和步子绑在一起，脚才不打滑。

动物在 `ANIMAL`：狗、马、猪、海狸、鸽子、海鸥。要别的动物，用 `sub`、`tube`、`limb`、`loc` 照同样的骨架写。

看设定图：`node figures/sheet.js 输出.jpg looks`（或 `acts`、`walk`、`animals`）。
