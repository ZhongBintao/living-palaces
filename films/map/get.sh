#!/bin/bash
# 下载小样要用的地图数据到 data/（约 0.5 GB）。中断后重跑，只补没下完的。
set -e; cd "$(dirname "$0")"; mkdir -p data
g() { [ -s "data/$1" ] || { curl -fL --retry 3 -o "data/$1.part" "$2" && mv "data/$1.part" "data/$1"; }; }
for i in 1001 1002 1003 1004 1011 1012 1013 1014; do
  g a$i.jpg https://media.githubusercontent.com/media/Lighting-and-Thunder/nasa-earth-udim-textures/HEAD/UDIMS/Albedo/Albedo_$i.jpg; done
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
g ne_50m_admin_0_countries.geojson $NE/ne_50m_admin_0_countries.geojson
g marine.geojson $NE/ne_10m_geography_marine_polys.geojson
D=https://raw.githubusercontent.com/visgl/deck.gl-data/master/examples/trips
g buildings.json $D/buildings.json; g roads.json $D/roads.json
echo 好了，接着运行 python3 prep.py
