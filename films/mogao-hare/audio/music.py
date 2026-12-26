"""配乐：全部用代码合成，原创。拨弦（Karplus-Strong）、长音、铃、低鼓。动机只有三个音，对应三只兔子、三只耳朵。
第 6 镜抽空，只留风声。位置都从时间轴推出；和 shots.js 的动画对拍的点写在各镜开头"""
from common import *; from dsp import *; import numpy as np
N=int(round(TOT*SR)); D=np.zeros((N+8*SR,2)); W=np.zeros((N+8*SR,2)); rng=np.random.default_rng(5)
subs=[q for l in T['lines'] for q in l['subs']]; sub=lambda k:next(q for q in subs if k in q['text'].replace('\n',''))
NAME=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11); hz=lambda n:440*2**((NAME[n[0]]+(1 if '#' in n else 0)+12*(int(n[-1])+1)-69)/12)
def put(t,x,g,p=0,wet=.35):
    if t<0: return
    y=pan(x,p)*db(g); i=int(t*SR); y=y[:len(D)-i]; D[i:i+len(y)]+=y; W[i:i+len(y)]+=y*wet
def pluck(n,dur=3.,br=.55,bend=0):
    f=hz(n); P=SR/f; M=int(P-.5); x=np.zeros(int(dur*SR)+4000); e=rng.uniform(-1,1,M); e=lp(np.r_[e,e],min(9000,f*(4+14*br)),1)[M:]; k=max(1,int(M*.13)); e=e-np.roll(e,k)*.85; x[:M]=e  # 拨弦点靠近琴码
    g=10**(-3*P/SR/(dur*.9)); a=np.zeros(M+2); a[0]=1; a[M]=-g*.5; a[M+1]=-g*.5; y=ss.lfilter([1],a,x); r=(M+.5)/P  # 先算整数周期，再拉到准确音高
    q=np.arange(int(dur*SR))*r
    if bend: t=np.arange(len(q))/SR; c=2**(bend*(1-np.exp(-np.maximum(0,t-.08)/.07))/12); q=np.cumsum(c)*r
    y=np.interp(q,np.arange(len(y)),y,right=0); y=peq(hp(y,70),260,3,.8); return fade(norm(y),.001,.25)
def pad(ns,dur,at=1.5,rl=2.):
    t=np.arange(int(dur*SR))/SR; o=np.zeros((len(t),2))
    for i,n in enumerate(ns):
        for c,(dt,p) in enumerate([(-.0018,-.5),(.0016,.5),(0,0)]):
            f=hz(n)*(1+dt); v=np.sin(2*np.pi*4.6*t+i)*.0016*np.minimum(1,t/2); ph=2*np.pi*np.cumsum(f*(1+v))/SR; x=sum(np.sin(ph*h+h*i)/h**1.9 for h in(1,2,3,4,5)); o+=pan(x,p)
    o*=np.minimum(1,t/at)[:,None]**1.5*np.minimum(1,(dur-t)/rl)[:,None]**1.3; return o/np.abs(o).max()
def putpad(t,o,g): i=int(t*SR); o=o[:len(D)-i]*db(g); D[i:i+len(o)]+=o; W[i:i+len(o)]+=o*.5
def bell(f,dur=5.): t=np.arange(int(dur*SR))/SR; return fade(norm(sum(a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*d/dur*5) for r,a,d in((1,1,1),(2.01,.45,1.5),(2.76,.5,1.9),(5.4,.22,3.2),(8.9,.1,5)))),.002,.4)
def drum(dur=1.2,f=62): t=np.arange(int(dur*SR))/SR; return fade(np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t/.03)))/SR)*np.exp(-t/.28)+lp(rng.normal(0,1,len(t)),700)*np.exp(-t/.02)*.5,.001,.1)
# 1 谜题：稀，三声对上三只兔子各自的两只耳朵，再三声数耳朵
s=st('1'); put(s+.05,pluck('D4',4,.4),-9,-.2); put(s+.05,pluck('D3',4,.3),-12,.1); B=sub('两只耳朵'); w=(B['end']-B['start']+.25)/3
for i,n in enumerate(['A4','D5','E5']): put(B['start']+i*w,pluck(n,2.4),-12,(-.4,0,.4)[i])
C=sub('只有三只'); q=C['start']+.1; w=max(.3,(C['end']-C['start']-.3)/3)
for i,n in enumerate(['A5','D5','A4']): put(q+i*w,pluck(n,3,.7),-9,(-.3,0,.3)[i])
# 2 拉远：越拉越开
a,b=st('2'),en('2'); putpad(a,pad(['D3','A3','D4','E4'],b-a+1.5,3,2),-19)
R=['D4','A4','D5','E5','A4','D5','G5','E5','D5','A5','G5','E5','D5','A4','E5','D5']; n=16; u=np.linspace(0,1,n)
for i in range(n): put(a+.15+(b-a-1.0)*u[i],pluck(R[i],2.6,.5),-14+3*u[i],np.sin(i*1.7)*.5)
put(b-1.0,pluck('D3',4,.5),-8); put(b-1.0,pluck('D5',4,.6),-10,.2); put(b-.88,pluck('A5',4,.6),-12,-.2)
# 3 狗：短促、闷一点；“显然”之前全停
a,b=st('3'),en('3'); z=sub('显然')['start']; i=0; t=a+.25; L=['D3','A3','G3','A3','E3','B3','A3','G3']
while t<z-.75: put(t,pluck(L[i%8],.55,.3),-10-(i%2)*2,(-.2,.25)[i%2],.15); t+=.46 if i%4!=3 else .69; i+=1
put(z+.35,pluck('D3',1.6,.4,bend=-2),-8,.1); put(sub('显然')['end']+.25,pluck('A4',1.2,.6),-11,-.1); put(sub('显然')['end']+.42,pluck('D5',2.5,.6),-11,.2)
# 4 学生：一句完整的旋律，回头看时慢下来
a,b=st('4'),en('4'); m=sub('几十年后')['start']; putpad(a+.2,pad(['G2','D3','B3'],m-a+.8,1.5,1.5),-21); ph=[('B4',0),('D5',.5),('E5',1),('G5',1.5),('E5',2.25),('D5',2.75),('B4',3.25),('A4',4),('B4',4.5),('D5',5),('A4',5.75)]
k=min(1.,(m-a-.5)/6.2)
for n_,t_ in ph: put(a+.2+t_*k,pluck(n_,2.4,.5),-13,np.sin(t_*2)*.35)
G=['A3','B3','D4','E4','G4','A4','B4','D5','E5','G5','A5','B5']                               # 飞过去：一串刮奏
for i,n_ in enumerate(G): put(m+.5+i*.075,pluck(n_,2.,.4),-20+i*.35,-.6+i*.1)
putpad(m+1.2,pad(['E3','B3','G4'],b-m-.6,1.5,1.8),-20); X=sub('羞煞人')
for j in(0,1): put(X['start']+j*(X['end']-X['start'])/2,pluck(('B4','E5')[j],2.6,.6,bend=(-1,-2)[j]),-12,(-.2,.2)[j])
# 5 点灯：从一个音开始，越来越密；大佛亮起时敞开
a,b=st('5'),en('5'); e=b-4.6; big=e+1.5; putpad(a,pad(['D2','A2','D3'],big-a+1.2,4,1.2),-15); putpad(a+(big-a)*.4,pad(['A3','D4','E4','A4'],(big-a)*.6+.8,3.5,.9),-19); t=a+.3; i=0; S5=['D4','A4','E5','D5','G4','D5','A5','G5','E4','B4','G5','E5','A4','E5','B5','A5']
while t<big-.12: v=(t-a)/(big-a); put(t,pluck(S5[i%16],2.2,.35+.35*v),-20+9*v,np.sin(i*2.3)*.7); t+=.62-.42*v; i+=1
for h in range(12):
    t=a+(big-a)*(.35+.65*(h/12)**.85)
    if t<big-.2: put(t,drum(),-20+h*.9)
put(big,drum(2.2,52),-5); putpad(big-.05,pad(['D2','A2','D3','F#3','A3','D4','E4','A4'],b-big+1.0,.35,2.2),-9); put(big,bell(587.3,7),-15,.1,.6); put(big+.02,bell(293.7,7),-15,-.1,.6)
for i,n_ in enumerate(['D3','A3','D4','F#4','A4','D5','F#5','A5','D6']): put(big+i*.07,pluck(n_,4,.6),-12,-.5+i*.12)
for i,n_ in enumerate(['A5','D5','E5']): put(big+1.7+i*.42,pluck(n_,3.5,.5),-15,(-.3,0,.3)[i])
# 6 关门：只有一个很低的长音
a,b=st('6'),en('6'); putpad(a+1.,pad(['D2','A2'],b-a-.4,3,2.),-20); put(b-1.5,pluck('A3',4,.3),-17); put(b-.75,pluck('D4',4,.3),-17,.2)
# 7 邀请：动机回来，亮一些，最后三声
a,b=st('7'),en('7'); E=b-5.2; putpad(a,pad(['G2','D3','B3','D4'],3.4,1,1.2),-20); putpad(a+2.6,pad(['A2','E3','A3','D4'],E-a-1.6,1,1.2),-20); t=a+.1; i=0; S7=['G4','D5','B4','D5','G5','D5','A5','D5','A4','E5','D5','E5','A5','E5','B5','A5']
while t<E-.35: put(t,pluck(S7[i%16],2.2,.55),-14-(i%2)*2,np.sin(i*1.9)*.55); t+=.36; i+=1
for j,(n_,g) in enumerate([('D2',-9),('A2',-11),('D3',-9),('F#3',-13)]): put(E+j*.02,pluck(n_,5,.4),g,-.2+j*.1)
putpad(E-.1,pad(['D3','A3','D4','F#4','A4'],5.4,.8,3.),-15)
for i,n_ in enumerate(['A4','D5','E5']): put(E+.45+i*.36,pluck(n_,3.5,.6),-9,(-.35,0,.35)[i])
for i,n_ in enumerate(['A5','E5','D5']): put(E+2.1+i*.42,pluck(n_,3.5,.55),-11,(.3,0,-.3)[i])
put(E+3.36,bell(587.3,3),-20,.1,.6)
# 混响：指数衰减的噪声房间
n=int(2.6*SR); q=np.arange(n)/SR; IR=np.stack([hp(lp(rng.normal(0,1,n),5200,1),180,1)*np.exp(-q/.52) for _ in(0,1)],1); IR[:int(.018*SR)]=0; IR/=np.sqrt((IR**2).sum(0))
Y=D+np.stack([ss.fftconvolve(W[:,c],IR[:,c])[:len(D)] for c in(0,1)],1)*.9; Y=Y[:N]; Y=Y/np.abs(Y).max()*db(-3); sf.write(FILM+'/audio/music.wav',Y,SR,subtype='PCM_24'); print('配乐',round(N/SR,2),'秒')
