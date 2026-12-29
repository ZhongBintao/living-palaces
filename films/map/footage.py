# 找实景：在 Wikimedia Commons 搜照片和视频，下载并把来源记进表格。不用注册，不用密钥。
# python3 footage.py find video "Bern Aare"                看结果（video 或 image）
# python3 footage.py get 素材目录 6A "File:某某.webm"       下载，并写进 素材目录/素材来源.csv
import sys, os, csv, json, re, html, urllib.request, urllib.parse
UA = {'User-Agent': 'living-palaces-films/1.0 (https://github.com/ZhongBintao/living-palaces)'}
API = os.environ.get('COMMONS', 'https://commons.wikimedia.org/w/api.php')
def api(**k):
    k.update(action='query', format='json', prop='imageinfo', iiprop='url|size|mime|extmetadata')
    r = urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(k), None, UA), timeout=60)
    return sorted(json.load(r).get('query', {}).get('pages', {}).values(), key=lambda p: p.get('index', 0))
def info(p):
    i = p['imageinfo'][0]; m = i.get('extmetadata', {}); g = lambda k: html.unescape(re.sub('<[^>]+>', '', m.get(k, {}).get('value', ''))).strip()
    return dict(文件=p['title'], 宽=i.get('width'), 高=i.get('height'), 秒=round(i.get('duration') or 0, 1), 作者=g('Artist'), 授权=g('LicenseShortName'), 网页=i['descriptionurl'], 下载=i['url'])
def find(kind, words):
    for p in api(generator='search', gsrnamespace=6, gsrlimit=30, gsrsearch=f'filetype:{"bitmap" if kind == "image" else "video"} {words}'):
        if p.get('imageinfo'): d = info(p); print(f"{d['文件']} | {d['宽']}x{d['高']} | {d['秒']}秒 | {d['作者'][:40]} | {d['授权']}")
def fetch(folder, shot, title):
    P = [p for p in api(titles=title) if p.get('imageinfo')]
    if not P: sys.exit('没有这个文件：' + title)
    d = info(P[0]); os.makedirs(folder, exist_ok=True); name = f"{shot}_{os.path.basename(urllib.parse.unquote(urllib.parse.urlsplit(d['下载']).path))}"
    with urllib.request.urlopen(urllib.request.Request(d['下载'], None, UA), timeout=600) as r, open(os.path.join(folder, name), 'wb') as f:
        while (b := r.read(1 << 20)): f.write(b)
    c = os.path.join(folder, '素材来源.csv'); new = not os.path.exists(c)
    with open(c, 'a', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f)
        if new: w.writerow(['镜号', '本地文件', '网页', '作者', '授权', '用在第几秒', '是否已获许可'])
        w.writerow([shot, name, d['网页'], d['作者'], d['授权'], '', '待用户确认'])
    print('已下载', name, d['授权'])
if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 3 and a[0] == 'find': find(a[1], a[2])
    elif len(a) == 4 and a[0] == 'get': fetch(*a[1:])
    else: sys.exit(open(__file__, encoding='utf-8').read().split('import')[0])
