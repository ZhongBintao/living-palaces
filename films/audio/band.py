"""乐队：把“拍、时值、音高”交给真实乐器采样去演奏。片子自己的谱子写在 FILM/audio/music.py：
  from band import *
  ck=Clock(起秒,止秒,拍数); play('gtr',[(拍,时值,MIDI音高),…],ck,力度); hit('bd',拍,ck,力度); sec('段名',起,止,ck); …; finish([各段响度])"""
from common import *; from dsp import *; from sampler import note,drum,USED
import numpy as np,json
N=int(round(TOT*SR)); rng=np.random.default_rng(1609)
BUS={k:np.zeros((N+8*SR,2)) for k in('lute','drum','wood','brass','strings','bass','keys')}
PAN=dict(gtr=-.12,harp=.25,lutestop=.3,hpsi=.35,rec=-.15,brec=.1,sop=-.1,pic=-.2,tpt=.15,tbn=.4,tba=-.1,hrn=-.4,cl=-.35,bn=.3,cb=0,vns=-.4,vas=.2,vcs=.35,vapz=.3,vcpz=.2,vib=.35,pno=-.25,glk=.4,timp=.1)
BS=dict(gtr='lute',harp='lute',lutestop='lute',hpsi='keys',rec='wood',brec='wood',sop='wood',pic='wood',cl='wood',bn='wood',tpt='brass',tbn='brass',tba='brass',hrn='brass',cb='bass',vns='strings',vas='strings',vcs='strings',vapz='strings',vcpz='bass',vib='keys',pno='keys',glk='keys',timp='drum')
def put(bus,x,t,p=0,stop=None):
    if stop is not None:
        k=int((stop-t)*SR)
        if k<700: return
        if k<len(x): x=fade(x[:k],0,.012)
    i=int(round(max(0,t)*SR)); y=pan(x,p) if x.ndim==1 else x; b=BUS[bus]; n=min(len(y),len(b)-i); 
    if n>0: b[i:i+n]+=y[:n]
class Clock:
    """拍 → 秒。给定速度曲线 bpm(拍) 与首尾秒数，自动缩放；带缓慢漂移，像人而不是节拍器"""
    def __init__(s,t0,t1,beats,shape=lambda u:1.,drift=.008,bus_seed=0):
        u=np.linspace(0,1,400); d=1/np.array([shape(v) for v in u]); c=np.r_[0,np.cumsum((d[1:]+d[:-1])/2)]; s.u=u*beats; s.t=t0+c/c[-1]*(t1-t0); s.t0=t0; s.t1=t1; s.b=beats
        r=np.random.default_rng(bus_seed+7); w=np.convolve(r.normal(size=beats*4+20),np.hanning(9)/3,'same')[:beats*4+4]; w[0]=0; s.w=w*drift
    def __call__(s,b):
        if b>s.b: k=(s.t[-1]-s.t[-2])/(s.u[-1]-s.u[-2]); return s.t[-1]+(b-s.b)*k
        q=np.interp(b,s.u,s.t) if b>=0 else s.t[0]+b*(s.t[1]-s.t[0])/(s.u[1]-s.u[0])
        return q+np.interp(max(b,0)*4,np.arange(len(s.w)),s.w)*min(1,max(0,b)/2)*min(1,max(0,s.b-b)/1)
def play(inst,ev,ck,v=.5,arc=None,jit=.006,art=None,stop=None,acc=True,legato=1.,lead=0.):
    """ev: (拍, 时值, 音高[, 力度倍率]); arc: 拍 → 倍率"""
    for e in ev:
        b,d,m=e[:3]; k=e[3] if len(e)>3 else 1.; k*=arc(b) if arc else 1.
        if acc: k*=1.06 if b%4<.01 else 1.0 if b%1<.01 else .9
        for j,q in enumerate(m if isinstance(m,(list,tuple)) else [m]):
            t=ck(b); du_=(ck(b+d)-t)*legato; vv=float(np.clip(v*k*rng.normal(1,.055),.12,1)); x,a=note(inst,q,du_,vv,art)
            put(BS[inst.split('_')[0]],x,t-a+rng.normal(0,jit)+lead+j*rng.uniform(.010,.018)*(inst.split('_')[0] in('gtr','harp','lutestop','hpsi')),PAN[inst.split('_')[0]],stop)
def hit(k,b,ck,v,p=0,jit=.005,stop=None,t=None):
    tt=(ck(b) if t is None else t)+rng.normal(0,jit); put('drum',drum(k,float(np.clip(v*rng.normal(1,.05),.05,1))),tt,p,stop)
def roll(k,t0,t1,v0,v1,p=0,rate=15,stop=None):
    """真滚奏：左右手轮流单击，力度与间隔都不匀"""
    t=t0; i=0
    while t<t1: u=(t-t0)/(t1-t0); hit(k,0,None,(v0+(v1-v0)*u**1.6)*(1. if i%2 else .88),p,.0025,stop,t); t+=rng.normal(1/rate,.004); i+=1
def ruff(k,t,v,p=0,stop=None): hit(k,0,None,v*.45,p,.001,stop,t-.062); hit(k,0,None,v*.5,p,.001,stop,t-.031); hit(k,0,None,v,p,.001,stop,t)
sw=lambda a,b,n:(lambda x:a+(b-a)*min(1,max(0,x/n)))
INFO=[]
def sec(name,a,b,ck=None): INFO.append((name,round(a,2),round(b,2),'' if ck is None else f'{60/(ck(2)-ck(1)):.0f}→{60/(ck(ck.b)-ck(ck.b-1)):.0f} BPM'))
def pad(inst,q,t0,t1,v,p):
    """慢慢起、慢慢收的长音"""
    x,_=note(inst,q,t1-t0,v,'l'); n=len(x); e=np.interp(np.arange(n)/SR,[0,min(1.2,(t1-t0)*.45),(t1-t0)*.7,t1-t0+.07],[0,1,.85,0]); put('strings',x*e,t0,p)
GAIN={'lute':0,'drum':-1.5,'wood':-2.5,'brass':-1.5,'strings':-3,'bass':0,'keys':-2}
ROOM={'lute':('bed',.2),'drum':('hall',.2),'wood':('hall',.24),'brass':('hall',.2),'strings':('big',.3),'bass':('bed',.12),'keys':('hall',.18)}
def finish(AIM,silence=()):
    """AIM：每段（按 sec 登记的次序）的目标响度 LUFS；silence：[(起,止)…] 完全静音的时间"""
    import pyloudnorm as pyln; me=pyln.Meter(SR); out=np.zeros((N,2)); gate=np.ones(N); assert len(AIM)==len(INFO),(len(AIM),len(INFO))
    for a,b in silence: gate[int(a*SR):int(b*SR)]=0
    gate=np.convolve(np.r_[gate,np.ones(400)],np.ones(192)/192,'same')[:N]
    for k,b in BUS.items():
        b=hp(b,38 if k in('bass','drum','brass') else 75)
        if k=='bass': b=peq(b,800,4,.8)                   # 手机小喇叭听得见拨弦
        if k=='drum': b=peq(b,190,2,.9)
        if k=='wood': b=peq(b,3200,-3,.8)
        out+=rev(b*db(GAIN[k]),*ROOM[k])[:N]*gate[:,None]
    gp=np.zeros(N); edges=[]                              # 段落响度按叙事分量定，边界处平滑过渡
    for (n,s,e,t),g in zip(INFO,AIM): edges.append((s,g-me.integrated_loudness(out[int(s*SR):int(e*SR)])))
    for i,(s,g) in enumerate(edges): gp[int(max(0,s-.06)*SR) if i else 0:]=g
    w=int(.12*SR); gp=np.convolve(np.r_[np.full(w,gp[0]),gp,np.full(w,gp[-1])],np.hanning(w)/np.hanning(w).sum(),'same')[w:-w]; out*=db(gp)[:,None]; print('段落增益',[round(g,1) for _,g in edges])
    np.save(A+'/mix/work/music_raw.npy',out.astype(np.float32)); sf.write(A+'/music/music_raw.wav',norm(out,-3),SR,subtype='PCM_24')
    for n,s,e,t in INFO: print(f"{n:<14}{s:>7}–{e:<7}{t:<14}",round(me.integrated_loudness(out[int(s*SR):int(e*SR)]),1),'LUFS 峰',round(float(np.abs(out[int(s*SR):int(e*SR)]).max()),2))
    json.dump(dict(sections=INFO,used=sorted(USED)),open(A+'/music/used.json','w'),ensure_ascii=False,indent=1)
