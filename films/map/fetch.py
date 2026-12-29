# 城市近景的底图和矢量数据。范围都是：西 南 东 北（经纬度）。
# python3 fetch.py ortho 图.png 西 南 东 北 级别   瑞士官方航拍（只有瑞士），级别 15 到 20，越大越细
# python3 fetch.py osm 数据.json 西 南 东 北        河、水坝、桥、道路、房屋（全世界）
# 航拍图存成墨卡托投影，旁边的 .json 记着四角范围，可以直接和 film.py 的镜头对上。
import sys, json, math, os, io, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
UA = {'User-Agent': 'living-palaces-films/1.0 (https://github.com/ZhongBintao/living-palaces)'}
def get(u, data=None, n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u, data, UA), timeout=180).read()
        except Exception as e:
            if i == n - 1: raise
            time.sleep(2 ** i)
TILE = os.environ.get('TILE', 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg')
OVER = os.environ.get('OVERPASS', 'https://overpass-api.de/api/interpreter')
def ortho(out, w, s, e, n, z):
    from PIL import Image
    z = int(z); N = 2 ** z
    X = lambda lon: (lon + 180) / 360 * N
    Y = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N
    x0, x1, y0, y1 = int(X(w)), int(X(e)), int(Y(n)), int(Y(s)); T = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    if len(T) > 3000: sys.exit(f'要 {len(T)} 张瓦片，太多了：缩小范围或降低级别')
    im = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
    def one(t): return t, Image.open(io.BytesIO(get(TILE.format(z=z, x=t[0], y=t[1])))).convert('RGB')
    with ThreadPoolExecutor(4) as P:
        for (x, y), a in P.map(one, T): im.paste(a, ((x - x0) * 256, (y - y0) * 256))
    im.save(out)
    lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / N))))
    json.dump(dict(west=x0 / N * 360 - 180, east=(x1 + 1) / N * 360 - 180, north=lat(y0), south=lat(y1 + 1), source='© swisstopo'), open(out + '.json', 'w'))
    print(out, im.size, len(T), '张瓦片')
def osm(out, w, s, e, n):
    b = f'({s},{w},{n},{e})'
    q = f'''[out:json][timeout:170];(way["waterway"]{b};way["natural"="water"]{b};relation["natural"="water"]{b};
      way["bridge"]["name"]{b};way["highway"]{b};way["building"]{b};relation["building"]{b};node["tourism"]{b};);out geom;'''
    d = json.loads(get(OVER, urllib.parse.urlencode({'data': q}).encode())); json.dump(d, open(out, 'w'), ensure_ascii=False)
    print(out, len(d['elements']), '条，来源 © OpenStreetMap contributors')
if __name__ == '__main__':
    if len(sys.argv) < 7: sys.exit(open(__file__, encoding='utf-8').read().split('import')[0])
    {'ortho': ortho, 'osm': osm}[sys.argv[1]](sys.argv[2], *map(float, sys.argv[3:]))
