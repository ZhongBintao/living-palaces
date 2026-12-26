"""客观检查：信噪差、响度曲线、手机频段、起音误差、静默、削波、等长"""
from common import *; from dsp import *; import pyloudnorm as pyln
B={k:sf.read(f'{A}/mix/{k}.wav')[0] for k in('dialog','music','sfx','final')}; me=pyln.Meter(SR); N=len(B['final'])
kw=lambda x:shelf(hp(x,60),1700,4); K={k:kw(v) for k,v in B.items()}; P={k:lp(hp(v,400,4),6000) for k,v in B.items()}
r=lambda x:10*np.log10((x**2).sum(1).mean()+1e-12)-.69
BG=K['music']+K['sfx']; PB=P['music']+P['sfx']; bad=0
print('字幕段   旁白 背景  差 | 手机频段差 | 最差 0.4 秒窗的差 | 300–4000Hz 占比')
for l in T['lines']:
    for s in l['subs']:
        a,b=int(s['start']*SR),int(s['end']*SR); d,o=r(K['dialog'][a:b]),r(BG[a:b]); pd,po=r(P['dialog'][a:b]),r(PB[a:b])
        w=int(.4*SR); mn=min(r(P['dialog'][i:i+w])-r(PB[i:i+w]) for i in range(a,max(a+1,b-w),w//4) if r(P['dialog'][i:i+w])>pd-8)
        z=np.abs(np.fft.rfft(B['dialog'][a:b].mean(1)))**2; f=np.fft.rfftfreq(b-a,1/SR); pr=z[(f>300)&(f<4000)].sum()/z.sum()
        fl='' if d-o>=12 else ' ←'; print(l['id'],f"{d:6.1f}{o:6.1f}{d-o:6.1f} | {pd-po:5.1f} | {mn:5.1f} | {pr*100:3.0f}%",s['text'].replace('\n','')[:14],fl)
print('镜   总  音乐  音效  峰值')
for s in T['shots']: a,b=int(s['start']*SR),int(s['end']*SR); print(f"{s['id']:<4}",*[f"{r(K[k][a:b]):6.1f}" for k in('final','music','sfx')],f"{20*np.log10(np.abs(B['final'][a:b]).max()+1e-9):6.1f}")
tp=20*np.log10(np.abs(ss.resample_poly(B['final'],4,1,axis=0)).max()); cl=int((np.abs(B['final'])>=.999).sum())
print('等长',{k:len(v) for k,v in B.items()},'帧',N/SR*FPS,'目标',TOT*FPS,'| LUFS',round(me.integrated_loudness(B['final']),2),'TP',round(tp,2),'削波样点',cl,'分轨之和误差',float(np.abs(B['dialog']+B['music']+B['sfx']-B['final']).max()))
print('末尾 0.2 秒峰',round(20*np.log10(np.abs(B['final'][-int(.2*SR):]).max()+1e-9)),'dB；末样点',B['final'][-1])
O=json.load(open(A+'/sfx/used.json'))['onsets'] if os.path.exists(A+'/sfx/used.json') else []; print('起音误差(ms，单独渲染实测):',' '.join(f"{n}{e:+.0f}" for n,t,e in O)); print('超过 1 帧的:',[(n,e) for n,t,e in O if abs(e)>33.4],'共查',len(O))
