"""下载 FSD50K 中逐条标 CC0 的片段到 dl/fsd/"""
from paths import *
import json,sys,os,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
d=LIB+'/dl/fsd/'; os.makedirs(d,exist_ok=True); c=json.load(open(LIB+'/cc0.json'))
def g(i):
    if i not in c: return print('not cc0',i)
    f=d+f'{i}.wav'
    for k in range(8):
        if os.path.exists(f): return
        try: urllib.request.urlretrieve(f"https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{c[i]['split']}/{i}.wav",f+'.t'); os.rename(f+'.t',f); return
        except Exception as e: time.sleep(10*(k+1))
    print('fail',i)
with ThreadPoolExecutor(6) as p: list(p.map(g,sys.argv[1:]))
print('done')
