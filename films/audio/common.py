"""时间轴与音效点：一切位置都由时间轴和 FILM/audio/cues.json 推出，改了时间轴重跑就行
cues.json：[{shot, what, 三选一：frac 镜头内比例 / sec 镜头内秒 / from_end 离镜头结尾几秒}]。what 里的字就是查找用的关键词，改字要连 sfx.py 一起改"""
from paths import *
T=json.load(open(TLF)); FPS=T['fps']; TOT=T['total']
SH={s['id']:s for s in T['shots']}; LN={l['id']:l for l in T['lines']}
def st(i): return SH[i]['start']
def en(i): return SH[i]['end']
def du(i): return en(i)-st(i)
CU=[]
for c in json.load(open(FILM+'/audio/cues.json')) if os.path.exists(FILM+'/audio/cues.json') else []:
    d=du(c['shot']); s=d-c['from_end'] if 'from_end' in c else c['frac']*d if 'frac' in c else c['sec']
    CU.append(dict(shot=c['shot'],t=st(c['shot'])+s,rel=s,what=c['what']))
def cue(shot,key,n=0):
    """按镜头 + 说明文字里的关键词取绝对时间（秒）"""
    L=[c['t'] for c in CU if c['shot']==shot and key in c['what']]
    if not L: raise KeyError(f'{shot} 找不到音效点「{key}」')
    return L[n]
def cues(shot,key): return [c['t'] for c in CU if c['shot']==shot and key in c['what']]
