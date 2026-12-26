"""音效摆放工具。at() 放一声，自动把真正的起音对齐到画面点；bed() 铺环境底；finish() 统一校准重点音效的电平并写出。
片子自己的音效表写在 FILM/audio/sfx.py。电平单位：成品前 dBFS（峰值或均方根）"""
from common import *; from dsp import *; import numpy as np,json
N=int(round(TOT*SR)); X=np.zeros((N+6*SR,2)); B=np.zeros((N+6*SR,2)); rng=np.random.default_rng(1776); USE={}; ONS=[]; EV=[]
def reg(i,w): USE.setdefault(str(i),[]).append(w) if w not in USE.get(str(i),[]) else None
WHERE=['']
def onset(x,th=.18):
    e=np.abs(x); w=int(.001*SR); e=np.convolve(e,np.ones(w)/w,'same'); return int(np.argmax(e>e.max()*th))
def eon(x):                                                    # 听感起音：4 毫秒能量到峰值四分之一
    w=int(.004*SR); e=np.convolve(x**2,np.ones(w)/w,'same'); return int(np.argmax(e>e.max()*.25))
def put(buf,y,t):
    i=int(round(t*SR)); j=max(0,-i); i=max(0,i); n=min(len(y)-j,len(buf)-i)
    if n>0: buf[i:i+n]+=y[j:j+n]
def raw(i,a=0,b=None):
    if isinstance(i,str) and '/' in i: reg('VCSL:'+i.split('/')[-1],WHERE[0]); return load(f'{LIB}/dl/git/vcsl/{i}',a,b)
    reg(i,WHERE[0]); return fsd(i,a,b)
def at(i,a,b,t,g,p=0,f=None,semi=0,room=None,wet=.25,al='on',fi=.002,fo=.04,cap=None,name=None,th=.18,dry=1.):
    """al: on=起音对齐 t；pk=峰值对齐 t；st=切片开头对齐 t"""
    x=raw(i,a,b); x=pitch(x,semi) if semi else x
    if f: x=f(x)
    x=norm(x); o={'on':eon(x),'pk':int(np.argmax(np.abs(x))),'st':0}[al]
    if al=='on': o0=max(0,min(o,onset(x,th))-int(.004*SR)); x=x[o0:]; o-=o0
    if cap is not None:                                       # 到某时刻必须收住
        k=int((cap-t)*SR)+o
        if k<600: return
        x=x[:k]; fo=min(fo,.012)
    x=fade(x,min(fi,len(x)/SR/3),min(fo,len(x)/SR/2)); y=pan(x,p)*db(g)
    if room: 
        y=rev(y,room,wet,dry)
        if cap is not None: y=y[:int((cap-t)*SR)+o]; y=fade(y,0,.012)
    EV.append(dict(t=t,s=t-o/SR,y=y,n=name,al=al))
    if name:                                                  # 单独渲染时的实际起音（5 毫秒能量到半高）相对画面点的误差
        w=int(.004*SR); e=np.convolve(x**2,np.ones(w)/w,'same'); ONS.append((name,round(t,4),round((int(np.argmax(e>e.max()*.25))-o)/SR*1000,1)))
def bed(i,a,t0,t1,g,fi=.15,fo=.15,p=0,f=None,semi=0,pts=None,stereo=True,buf=None):
    """环境底：均方根定到 g dB；pts=[(秒,dB)…] 音量包络（相对）；不够长就交叉循环"""
    n=int((t1-t0)*SR); 
    if n<=0: return
    reg(i,WHERE[0]); x=load(f'{LIB}/dl/fsd/{i}.wav',a,None,False); x=x if x.shape[1]==2 else np.repeat(x,2,1)
    if semi: x=pitch(x,semi)
    if f: x=f(x)
    x=x[:n+SR]; x=hp(x,60); c=int(.4*SR)
    while len(x)<n: h=x.copy(); r=np.linspace(0,1,c)[:,None]; x=np.r_[x[:-c],x[-c:]*np.sqrt(1-r)+h[:c]*np.sqrt(r),h[c:]]
    x=x[:n]; q=np.sqrt((x**2).mean()+1e-12); x=np.clip(x/q,-7,7)*db(g)
    if p: x=x*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])*np.sqrt(2)
    if pts: tt=np.arange(n)/SR+t0; x=x*db(np.interp(tt,[u for u,_ in pts],[v for _,v in pts]))[:,None]
    put(B if buf is None else buf,fade(x,min(fi,(t1-t0)/2),min(fo,(t1-t0)/2)),t0)
def lpf(f,o=2): return lambda x:lp(x,f,o)
def hpf(f,o=2): return lambda x:hp(x,f,o)
def bpf(a,b): return lambda x:lp(hp(x,a),b)
def dec(tau,d=.02): return lambda x:x*np.exp(-np.maximum(0,np.arange(len(x))/SR-d)/tau)
def sub(f0,f1,d,t,g):                                          # 低频下坠（合成），只用来给重物垫底
    q=np.arange(int(d*SR))/SR; f=f1+(f0-f1)*np.exp(-q/.06); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-q/(d*.3)); put(X,pan(fade(x,.002,.05),0)*db(g),t)
def finish(TGT,loud=(),duck=(),hush=None):
    """TGT：{名字里的关键词: 目标中频电平 dB}；loud：要压出谐波、小喇叭也有分量的重击；duck：这些秒数前两帧整体一收，重击才显得重；
    hush：(起,止,从哪一秒起保留) 起到止清零，只留第三个秒数之后放的那一层"""
    H=np.zeros_like(X); mk=5.0; W=int(.08*SR); done=set(); ONL=[]
    for e in [e for e in EV if e['n']]:
        if id(e) in done: continue
        G=[z for z in EV if z['al']=='on' and abs(z['t']-e['t'])<=.03 and id(z) not in done]; done|={id(z) for z in G}
        a0=min(z['s'] for z in G); L=int((max(z['s']+len(z['y'])/SR for z in G)-a0+.01)*SR)+2; b=np.zeros((L,2))
        for z in G: put(b,z['y'],z['s']-a0)
        j=int((e['t']-a0)*SR); m=lp(hp(b,300,4),6000,4)[max(0,j-96):j+W]; lv=10*np.log10((m**2).sum(1).mean()+1e-9)+mk
        tg=next((v for k,v in TGT.items() if k in e['n']),None); g=0 if tg is None else float(np.clip(tg-lv,-8,16)); pk=np.abs(b).max()*db(g)
        if e['n'] in loud: b=np.tanh(b/np.abs(b).max()*2.6)*.80   # 压出谐波，小喇叭上也有分量
        elif tg is not None and pk>.55: b=np.tanh(b*db(g)/.55*.9)*.55/np.tanh(.9) if pk<1.1 else b*db(g)*(1.1/pk); g2=0
        else: b=b*db(g)
        put(H,b,a0); ONL.append((e['n'],round(e['t'],4),round(g,1)))
    for z in EV:
        if id(z) not in done: put(X,z['y'],z['s'])
    Y0=np.ones(N)
    for z in duck: u0,u1=int((z-.075)*SR),int((z-.004)*SR); Y0[u0:u1]=np.linspace(1,db(-14),u1-u0); H[:u1]*=1
    Y=(X+B)[:N]*Y0[:,None]; H=H[:N]
    for z in duck: u1=int((z-.004)*SR); H[:u1]*=Y0[:u1,None]
    if hush:
        a,b,keep=hush; i1=int(b*SR); g=np.ones(N); g[int(a*SR):i1]=0; w=int(.05*SR); g=np.convolve(np.r_[g,np.ones(w)],np.ones(w)/w,'same')[:N]; g[i1:]=1
        lf=np.zeros_like(Y); q0=int(keep*SR); lf[q0:i1]=Y[q0:i1]; Y=Y*g[:,None]+lf*(1-g)[:,None]; H=H*g[:,None]
    Y=hp(Y,32); H=hp(H,32); Y=fade(Y,.02,.6); np.save(A+'/mix/work/hi_raw.npy',H.astype(np.float32)); json.dump(ONL,open(A+'/mix/work/hi.json','w'),ensure_ascii=False); print('校准增益',ONL)
    np.save(A+'/mix/work/sfx_raw.npy',Y.astype(np.float32)); json.dump(dict(use=USE,onsets=ONS),open(A+'/sfx/used.json','w'),ensure_ascii=False,indent=1)
    print('音效完成',len(USE),'个素材 峰',round(float(np.abs(Y).max()),2)); [print(s['id'],round(20*np.log10(np.abs((Y+H)[int(s['start']*SR):int(s['end']*SR)]).max()+1e-9),1),end=' | ') for s in T['shots']]; print()
