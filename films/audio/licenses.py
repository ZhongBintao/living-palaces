"""由实际用到的素材自动生成授权清单"""
from common import *
C=json.load(open(LIB+'/cc0.json')); U=json.load(open(A+'/sfx/used.json'))['use']; M=json.load(open(A+'/music/used.json'))['used']
def cnt(k,ex=''): return sorted({'/'.join(p.split(k)[1].split('/')[:-1]) for p in M if k in p})
L=['# 配乐与音效授权清单','','全部素材均为 CC0 1.0（公有领域贡献）：可商用、可修改，不要求署名。许可全文：https://creativecommons.org/publicdomain/zero/1.0/','',
'## 一、配乐','','旋律、和声与编配为本片原创，由程序按时间轴演奏；没有使用任何现成曲目、录音或 AI 音乐生成。发声用的是下列真实乐器的单音采样：','',
'| 采样库 | 作者 | 许可 | 链接 | 用在哪 |','|---|---|---|---|---|',
'| VSCO 2 Community Edition | Versilian Studios / Sam Gossner 等 | CC0 1.0 | https://github.com/sgossner/VSCO-2-CE | 看下面目录 |',
'| Versilian Community Sample Library (VCSL) | Versilian Studios 等 | CC0 1.0 | https://github.com/sgossner/VCSL | 看下面目录 |',
'| FreePats Spanish Classical Guitar (2019-06-18) | roberto@zenvoid.org / FreePats project | CC0 1.0 | http://freepats.zenvoid.org/Guitar/acoustic-guitar.html | 尼龙弦吉他 |','',
'各库实际用到的采样目录：','']
for k,n in(('/vsco/','VSCO 2 CE'),('/vcsl/','VCSL')): L+=[f'- **{n}**：'+'；'.join(cnt(k))]
L+=['','## 二、音效','',f'共 {sum(i in C for i in U)} 条 Freesound 录音，经 FSD50K 数据集（Zenodo 4060432，https://zenodo.org/records/4060432 ）取得。FSD50K 整个数据集以 CC BY 4.0 发布，其中每条录音各有自己的许可；本片只取元数据里逐条标为 CC0 1.0 的录音。均做过剪辑、变调、滤波或混响处理。','',
'| 编号 | 标题 | 作者 | 许可 | 链接 | 用在哪 |','|---|---|---|---|---|---|']
for i in sorted((i for i in U if i in C),key=int): c=C[i]; L.append(f"| {i} | {c['title'].replace('|','/')} | {c['user']} | CC0 1.0 | https://freesound.org/s/{i}/ | {'；'.join(U[i])} |")
L+=['',*[f'另用 VCSL `{i[5:]}`，CC0 1.0。' for i in U if i.startswith('VCSL:')],'','另有少量低频垫底（重物落地、枪响）由程序合成，无外部素材。','','## 三、说明','','- 许可以 FSD50K 随附元数据为准，没有逐条打开 Freesound 网页复核作者后来是否改过许可；CC0 一经作出不可撤回。','- CC0 只覆盖上传者自己的权利；录音里远处的环境人声无法逐一核实，发布前用 verify_mix.py 查一遍，最好再请人听。','- 生产过程使用的混响为程序计算的房间模型，不含第三方录制的脉冲响应。']
open(A+'/LICENSES_sfx.md','w').write('\n'.join(L)+'\n'); print('授权清单',len(U),'条音效素材')
