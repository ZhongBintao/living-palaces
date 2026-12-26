"""可闻度：每个重点音效后 80 ms 在 300–6000 Hz 的电平，对比同一时刻音乐+旁白、以及它之前 80 ms 的音效底"""
from common import *; from dsp import *
P={k:lp(hp(sf.read(f'{A}/mix/{k}.wav')[0],300,4),6000,4) for k in('dialog','music','sfx')}
r=lambda k,a,b:10*np.log10((P[k][max(0,int(a*SR)):int(b*SR)]**2).sum(1).mean()+1e-9)
for n,t,_ in json.load(open(A+'/sfx/used.json'))['onsets']:
    s,pre,m,d=r('sfx',t-.004,t+.08),r('sfx',t-.1,t-.015),r('music',t,t+.08),r('dialog',t,t+.08); o=10*np.log10(10**(pre/10)+10**(m/10)+10**(d/10)); print(f"{t:6.2f} {n:<12} 音效{s:6.1f} 前{pre:6.1f} 乐{m:6.1f} 白{d:6.1f} 突出{s-o:6.1f}",'' if s-o>0 else '←')
