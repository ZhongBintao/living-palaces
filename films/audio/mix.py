"""混音：旁白优先，音乐/音效自动避让；输出等长四轨，-14 LUFS，真峰值 ≤ -1 dBTP"""
from common import *; from dsp import *; import json; import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d
N=int(round(TOT*SR)); me=pyln.Meter(SR); OUT=A+'/mix/'
fit=lambda x:np.pad(x[:N],((0,max(0,N-len(x))),(0,0)))
D=fit(load(A+'/dialog.wav',mono=False)); D=D if D.shape[1]==2 else np.repeat(D,2,1)
NPY=lambda n:np.load(f'{A}/mix/work/{n}.npy').astype(float) if os.path.exists(f'{A}/mix/work/{n}.npy') else np.zeros((SR,2))      # 没做音效也能混
M=load(FILM+'/audio/music.wav',mono=False) if os.path.exists(FILM+'/audio/music.wav') else np.zeros((SR,2)); X=NPY('sfx_raw'); M,X=fit(M),fit(X); H=fit(NPY('hi_raw'))*db(2.5); H=H-0
# 旁白：去低频、轻压、提一点清晰度（手机小喇叭）
D=hp(D,75); D=peq(D,3000,1.8,.8); D=comp(D,-20,2.2,.006,.09); act=np.abs(D).max(1)>db(-45); D=D*db(-15.2-me.integrated_loudness(D))
Mt=np.interp(np.arange(N)/SR,[TOT-1.3,TOT-.03],[1,0])**1.3; M=M*Mt[:,None]      # 尾音自然收净
# 避让曲线：提前 120 ms 让开，句内不起伏，句间稍抬
q=np.arange(N)/SR; key=np.zeros(N)
for l in T['lines']:
    for s in l['subs']: key[int((s['start']-.12)*SR):int((s['end']+.10)*SR)]=1
def smooth(k,up,dn):                                            # 让开快、回来慢
    h=48; m=k[:N//h*h].reshape(-1,h).max(1); o=np.empty(len(m)); v=m[0]; a,b=np.exp(-h/SR/up),np.exp(-h/SR/dn)
    for i,z in enumerate(m): c=a if z>v else b; v=c*v+(1-c)*z; o[i]=v
    return np.interp(np.arange(N),np.arange(len(m))*h+h/2,o)
dk=smooth(key,.05,.22)
M=M*db(MG:=3.4); M=M*db(-7.5*dk)[:,None]
Mm=hp(lp(M,4200,1),700,1); M=M-Mm*(1-db(-2.5*dk))[:,None]        # 说话时再给中频让一点位置
Xl=X*db(2.5); e=np.abs(Xl).max(1); env=smooth(np.minimum(e,1),.002,.12); tr=np.clip((20*np.log10(env+1e-6)+20)/12,0,1)   # 重点音效（峰 > -8）少让，环境底多让
Xl=Xl*db(-dk*(7.0-2.5*tr))[:,None]
hk=np.zeros(N)                                                  # 重点音效响起时，音乐和环境底让 4 dB，约 0.15 秒
for n_,t,_g in (json.load(open(A+'/mix/work/hi.json')) if os.path.exists(A+'/mix/work/hi.json') else []): hk[int(max(0,t-.03)*SR):int((t+.12)*SR)]=1
hk=smooth(hk,.012,.10); v=db(-4.0*hk)[:,None]; M=M*v; Xl=Xl*v; H=H*db(-5.0*dk)[:,None]
BG=M+Xl
# 逐处校验：背景离旁白不足 13 dB 的地方再多让一点（短促重音最多 5 dB，其余最多 7 dB）
kw=lambda x:shelf(hp(x,60),1700,4)
def lev(x,w): c=np.r_[0,np.cumsum((x**2).sum(1))]; n=int(w*SR)//2; i=np.arange(0,N,480); return i,10*np.log10((c[np.minimum(N,i+n)]-c[np.maximum(0,i-n)])/(2*n)+1e-9)
i,lb=lev(kw(BG),.25); ld=np.full(len(i),0.)
KD=kw(D)
for l in T['lines']:
    for s in l['subs']: a,b=int(s['start']*SR),int(s['end']*SR); m=(i>=a-.12*SR)&(i<=b+.05*SR); ld[m]=10*np.log10((KD[a:b]**2).sum(1).mean()+1e-9)
need=np.clip(13.0-(ld-lb),0,7)*(np.interp(i,np.arange(N),dk)>.3); need=np.minimum(need,7-2*np.interp(i,np.arange(N),tr))
need=np.convolve(np.pad(need,8,'edge'),np.hanning(17)/np.hanning(17).sum(),'valid'); ex=db(-np.interp(np.arange(N),i,need))[:,None]; M*=ex; Xl*=ex; Xl=Xl+H; BG=M+Xl
# 总线：先整体响度，再前瞻限幅；增益对三轨一致，分轨之和 = 成品
def limiter(x,ceil,side):                                       # side：分轨自身也不许过界，否则写文件会削
    u=np.abs(ss.resample_poly(np.r_[np.zeros((480,2)),x,np.zeros((480,2))],4,1,axis=0)).max(1); u=u[:len(u)//4*4].reshape(-1,4).max(1); v=np.abs(side).max(1); u[480:480+len(v)]=np.maximum(u[480:480+len(v)],v); g=np.minimum(1,db(ceil)/np.maximum(u,1e-9))
    n=240; g=minimum_filter1d(g,2*n+1); w=np.hanning(2*n+1); w/=w.sum(); g=np.convolve(np.pad(g,n,'edge'),w,'valid'); return g[480:480+len(x)]
tp=lambda x:20*np.log10(np.abs(ss.resample_poly(x,4,1,axis=0)).max()+1e-9)
raw=D+BG; Gn=-14-me.integrated_loudness(raw)
for _ in range(10):
    y=raw*db(Gn); g=limiter(y,-1.6,Xl*db(Gn)); l=me.integrated_loudness(y*g[:,None])
    if abs(l+14)<.03: break
    Gn+=(-14-l)
S={'dialog':D,'music':M,'sfx':Xl}; k=db(Gn)*g[:,None]
for n,b in S.items(): S[n]=b*k; sf.write(OUT+n+'.wav',S[n],SR,subtype='PCM_24')
F=sum(S.values()); sf.write(OUT+'final.wav',F,SR,subtype='PCM_24')
print(f"长 {N/SR:.4f}s = {N/SR*FPS:.0f} 帧 | {me.integrated_loudness(F):.2f} LUFS | 真峰值 {tp(F):.2f} dBTP | 最大限幅 {20*np.log10(g.min()):.1f} dB | 总增益 {Gn:.1f} dB")
