#!/bin/bash
# 重做字体子集：只留页面里真正出现的字。
# 用法：tools/fonts.sh louvre versailles notre-dame .      （. 是首页，写到 assets/fonts/）
# 需要：pip install fonttools brotli；把三款原字体放进 $FONTS（默认 ~/fonts）：
#   LXGWWenKai-Regular.ttf  https://github.com/lxgw/LxgwWenKai
#   ZCOOLXiaoWei-Regular.ttf  https://fonts.google.com/specimen/ZCOOL+XiaoWei
#   IMFeENsc28P.ttf  https://fonts.google.com/specimen/IM+Fell+English+SC
set -e
cd "$(dirname "$0")/.."; FONTS=${FONTS:-$HOME/fonts}; T=$(mktemp); X=$(mktemp --suffix=.ttf)
# 站酷小薇的“回”字轮廓有误，会显示成黑块，这里补正
python3 - "$FONTS/ZCOOLXiaoWei-Regular.ttf" "$X" <<'PY'
import sys
from array import array
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1]); g = f['glyf'][f.getBestCmap()[ord('回')]]
if len(g.endPtsOfContours) == 3:
    hole = [(770, 686), (248, 686), (248, 92), (770, 92)]; inner = [(588, 514), (432, 514), (432, 296), (588, 296)]
    n = g.endPtsOfContours[1] + 1; c = list(g.coordinates)[:n] + hole + inner
    g.coordinates = type(g.coordinates)(c); g.flags = array('B', list(g.flags)[:n] + [1] * 8); g.endPtsOfContours = g.endPtsOfContours[:2] + [n + 3, n + 7]; g.numberOfContours = 4; g.program.fromBytecode(b'')
f.save(sys.argv[2])
PY
for d in "$@"; do
  if [ "$d" = . ]; then out=assets/fonts; src=index.html; else out=$d/fonts; src="$d/*.js $d/index.html $d/style.css"; fi
  mkdir -p "$out"
  cat $src | python3 -c "
import sys
s = set(sys.stdin.read()) | set(map(chr, range(32, 127))) | set('，。、；：？！“”‘’（）《》—…·℃①②③④⑤⑥⑦⑧⑨ⅠⅡⅢⅣⅤⅥÀÂÄÉÈÊËÎÏÔÖÛÜÇàâäéèêëîïôöûüçœŒ')
print(''.join(sorted(c for c in s if c >= ' ')), end='')" > "$T"
  pyftsubset "$FONTS/LXGWWenKai-Regular.ttf" --text-file="$T" --flavor=woff2 --layout-features='*' --output-file="$out/wenkai.woff2"
  pyftsubset "$X" --text-file="$T" --flavor=woff2 --output-file="$out/xiaowei.woff2"
  pyftsubset "$FONTS/IMFeENsc28P.ttf" --text-file="$T" --flavor=woff2 --output-file="$out/fell.woff2"
  ls -la "$out"
done
rm -f "$T" "$X"
