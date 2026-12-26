"""声音小工具：读写、滤波、压缩、混响（算出来的房间，不用别人录的脉冲响应）"""
from paths import *
import numpy as np,soundfile as sf,scipy.signal as ss,os,json,functools
SR=48000
def load(f,a=0,b=None,mono=True):
    x,sr=sf.read(f,dtype='float64',always_2d=True)
    x=x[int(a*sr):(None if b is None else int(b*sr))]
    if mono: x=x.mean(1,keepdims=True)
    if sr!=SR: g=np.gcd(sr,SR); x=ss.resample_poly(x,SR//g,sr//g,axis=0)
    return x[:,0] if mono else x
def fsd(i,a=0,b=None): return load(f"{LIB}/dl/fsd/{i}.wav",a,b)
def db(v): return 10**(v/20)
def norm(x,p=0.): m=np.abs(x).max(); return x/m*db(p) if m>0 else x
def fade(x,i=.003,o=.01):
    x=x.copy(); n=int(i*SR); m=int(o*SR); s=(slice(None),)+(None,)*(x.ndim-1)
    if n: x[:n]*=(0.5-0.5*np.cos(np.pi*np.arange(n)/n))[s]
    if m: x[-m:]*=(0.5+0.5*np.cos(np.pi*np.arange(m)/m))[s]
    return x
def filt(x,kind,f,o=2):
    return ss.sosfilt(ss.butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
def lp(x,f,o=2): return filt(x,'low',f,o)
def hp(x,f,o=2): return filt(x,'high',f,o)
def peq(x,f,g,q):
    a=10**(g/40); w=2*np.pi*f/SR; al=np.sin(w)/2/q; c=np.cos(w)
    b=[1+al*a,-2*c,1-al*a]; d=[1+al/a,-2*c,1-al/a]
    return ss.lfilter(np.array(b)/d[0],np.array(d)/d[0],x,axis=0)
def shelf(x,f,g,hi=True):
    a=10**(g/40); w=2*np.pi*f/SR; c=np.cos(w); al=np.sin(w)/2*np.sqrt(2); s=2*np.sqrt(a)*al; k=1 if hi else -1
    b=[a*((a+1)+k*(a-1)*c+s),-2*k*a*((a-1)+k*(a+1)*c),a*((a+1)+k*(a-1)*c-s)]
    d=[(a+1)-k*(a-1)*c+s,2*k*((a-1)-k*(a+1)*c),(a+1)-k*(a-1)*c-s]
    return ss.lfilter(np.array(b)/d[0],np.array(d)/d[0],x,axis=0)
def pitch(x,semi): # 变速变调
    r=2**(semi/12); n=int(len(x)/r); 
    y=ss.resample_poly(x,1000,int(round(1000*r)),axis=0) if abs(semi)>1e-3 else x
    return y
def pan(x,p): # 等功率 -1..1
    t=(p+1)*np.pi/4; return np.stack([x*np.cos(t),x*np.sin(t)],1)*np.sqrt(2)*.7071*1.4142/1.4142
def comp(x,thr=-18,ratio=3,att=.005,rel=.08,gain=0):
    m=np.abs(x) if x.ndim==1 else np.abs(x).max(1)
    e=np.zeros_like(m); aa,ar=np.exp(-1/(att*SR)),np.exp(-1/(rel*SR))
    # 分块包络
    h=48; mm=m[:len(m)//h*h].reshape(-1,h).max(1); a2,r2=aa**h,ar**h; v=0; o=np.empty(len(mm))
    for i,q in enumerate(mm): k=a2 if q>v else r2; v=k*v+(1-k)*q; o[i]=v
    e=np.interp(np.arange(len(m)),np.arange(len(mm))*h+h/2,o) if len(mm) else m
    d=20*np.log10(e+1e-9); g=np.where(d>thr,(thr-d)*(1-1/ratio),0)+gain
    return x*(10**(g/20) if x.ndim==1 else (10**(g/20))[:,None])
ROOMS={ # 尺寸, 吸声, 声源, 听点(双耳间距), 散射
 'bed':([7.2,6.0,4.2],.38,[2.4,3.2,1.5],[4.2,2.0,1.6]),
 'wall':([2.4,1.5,9.0],.14,[1.2,.8,4.5],[1.6,.5,5.0]),
 'corr':([5.0,9.0,4.2],.13,[2.8,3.5,1.1],[2.2,1.4,1.6]),
 'hall':([16,11,7],.24,[7,7,1.4],[8,3,2.0]),
 'big':([26,18,14],.16,[13,14,3],[13,4,6]),
}
@functools.lru_cache(None)
def ir(name):
    f=f"{LIB}/ir_{name}.npy"
    if os.path.exists(f): return np.load(f)
    import pyroomacoustics as pra
    np.random.seed(0)
    dim,ab,src,mic=ROOMS[name]
    mat=pra.Material({'coeffs':list(np.clip(ab*np.array([.7,.8,1,1.15,1.4,1.8]),0,.95)),'center_freqs':[125,250,500,1000,2000,4000]},.25)
    r=pra.ShoeBox(dim,fs=SR,materials=mat,max_order=6,ray_tracing=True,air_absorption=True); r.set_ray_tracing(n_rays=40000,receiver_radius=.25)
    r.add_source(src); r.add_microphone_array(np.array([[mic[0]-.14,mic[1],mic[2]],[mic[0]+.14,mic[1],mic[2]]]).T)
    r.compute_rir(); L=max(len(r.rir[k][0]) for k in(0,1)); h=np.zeros((L,2))
    for k in(0,1): h[:len(r.rir[k][0]),k]=r.rir[k][0]
    on=np.argmax(np.abs(h).max(1)>np.abs(h).max()*.3); h=h[max(0,on-8):]
    d=int(.0025*SR); h[:d]*=0  # 去直达声, 只留房间
    h=fade(h,0,.05); h=hp(h,90); h/=np.sqrt((h**2).sum(0).mean()); np.save(f,h)
    e=np.cumsum((h[::-1]**2).sum(1))[::-1]; e=10*np.log10(e/e[0]); print(name,'RT60~',round(2*(np.argmax(e<-35)-np.argmax(e<-5))/SR,2))
    return h
def rev(x,name,wet,dry=1.,tail=True):
    """x 单声道或立体声 -> 立体声, 长度含尾"""
    s=x if x.ndim==2 else np.stack([x,x],1)
    h=ir(name); w=np.stack([ss.fftconvolve(s.mean(1)*.5+s[:,k]*.5,h[:,k]) for k in(0,1)],1)
    o=w*wet; o[:len(s)]+=s*dry; return o
def add(buf,x,t,g=0.):
    """循环写入: 超出总长的尾巴绕回开头"""
    if x.ndim==1: x=np.stack([x,x],1)
    n=len(buf); i=int(round(t*SR)); idx=(np.arange(len(x))+i)%n; np.add.at(buf,idx,x*db(g))
