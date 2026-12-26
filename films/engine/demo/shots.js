/* 最小示例：只为演示接口（LAYER、CAM、人物、p.seed），不是构图或风格的样板 */
(() => {
const walker = LOOK({ top: '#8a8f94', bottom: '#5f5f63', pants: 1 });
SHOT('1A', { draw(p, t, d) {
  const C = CAM({ x: lerp(-.5, .5, S01(t / d)), h: 1.6, hz: 9 });                                        // 三维机位，慢慢横移
  LAYER('sky', q => q.wash(-9.2, -8.2, 18.4, 32.4, '#e9e4d8')).draw(p);                                  // 不动的只画一次
  C.poly(p, [[-30, 1, 0], [30, 1, 0], [30, 80, 0], [-30, 80, 0]], '#d2cbb9', 0);
  p.seed(1, () => C.box(p, { x: .6, d: 9, w: 1.6, dp: 1.6, ht: 1.6 }, { col: '#bdb7aa' }));              // 方块；坐标在变的东西包 p.seed，线不闪
  C.at(p, -2, 10, 0, () => p.seed(2, () => V.tree(p, 0, 0, 3.4, 1)));                                    // 立牌：树
  const X = lerp(-1.6, 1.4, t / d); C.person(p, X, 6.5, walker, MOVE.walkX((X + 1.6) / 1.7), { t });     // 走路：位移和步子绑在一起，脚不打滑
} });
})();
