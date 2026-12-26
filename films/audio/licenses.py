"""由实际用到的音效自动生成授权清单（配乐的授权自己补上）"""
from common import *
C=json.load(open(LIB+'/cc0.json')); U=json.load(open(A+'/sfx/used.json'))['use']
L=['# 音效授权清单','','均取自 FSD50K（https://zenodo.org/records/4060432 ）里逐条标为 CC0 1.0 的 Freesound 录音，做过剪辑和处理。','','| 编号 | 标题 | 作者 | 链接 | 用在哪 |','|---|---|---|---|---|']
for i in sorted((i for i in U if i in C),key=int): c=C[i]; L.append(f"| {i} | {c['title'].replace('|','/')} | {c['user']} | https://freesound.org/s/{i}/ | {'；'.join(U[i])} |")
open(A+'/LICENSES_sfx.md','w').write('\n'.join(L)+'\n'); print('授权清单',len(L)-6,'条')
