# 15 秒小样《里海》：地图镜头、动态模糊、发光轮廓、染色、数字、字幕，都在这一个文件里。
import numpy as np, cv2, json, sys, math, subprocess, os
from PIL import Image, ImageDraw, ImageFont
W,H,FPS=1080,1920,30; DUR=15.0; F=1900.0
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
def font(s): return ImageFont.truetype(FONT,s,index=2)
rad=math.pi/180
my=lambda lat: np.degrees(np.arctanh(np.sin(np.asarray(lat,float)*rad)))
lat_=lambda y: np.degrees(np.arcsin(np.tanh(y*rad)))
# ---------- 底图 ----------
def pyr(a):
    L=[a]
    while min(L[-1].shape[:2])>500: L.append(cv2.pyrDown(L[-1]))
    return L
world=pyr(np.load('data/world.npy')); reg=pyr(np.load('data/reg.npy')); RW,RE,RS,RN=json.load(open('data/reg.json'))
def sample(lon,lat,den):
    def pick(P,base): 
        k=max(0,min(len(P)-1,int(math.floor(math.log2(max(base/den,1)))))); return P[k],base/2**k
    T,d=pick(world,30)
    o=cv2.remap(T,((lon+180)%360*d).astype(np.float32),((90-lat)*d).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    if den>8:
        T,d=pick(reg,120); u=((lon-RW)*d).astype(np.float32); v=((RN-lat)*d).astype(np.float32)
        r=cv2.remap(T,u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        e=np.minimum.reduce([lon-RW,RE-lon,lat-RS,RN-lat]); m=np.clip(e/2,0,1)[...,None]*min(1,(den-8)/8)
        o=(o*(1-m)+r*m)
    return o.astype(np.float32)
sx,sy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
CY=H*0.40
class Cam:
    def __init__(s,lon,lat,span,tilt=0,rot=0):
        s.X,s.Y,s.th,s.r=lon,float(my(lat)),tilt*rad,rot*rad; s.D=F*span/W; s.den=W/span
    def inv(s):
        u=(sx-W/2)/F; v=(CY-sy)/F
        Y=v*s.D/(np.cos(s.th)-v*np.sin(s.th)); z=s.D+Y*np.sin(s.th); X=u*z
        c,q=math.cos(s.r),math.sin(s.r); return s.X+c*X-q*Y, s.Y+q*X+c*Y
    def fwd(s,P):  # P: lon, merc y
        dx,dy=P[:,0]-s.X,P[:,1]-s.Y; c,q=math.cos(s.r),math.sin(s.r)
        X,Y=c*dx+q*dy,-q*dx+c*dy; z=np.maximum(s.D+Y*np.sin(s.th),s.D*.05)
        return np.stack([W/2+F*X/z, CY-F*Y*np.cos(s.th)/z],1)
def base(cam):
    lon,Y=cam.inv(); return sample(lon,lat_(np.clip(Y,-170,170)),cam.den)
# ---------- 矢量 ----------
def rings(g):
    ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    return [np.array(p[0],float)[:,:2] for p in ps]
def dens(r,s=.15):
    o=[]
    for a,b in zip(r,np.roll(r,-1,0)):
        n=max(1,int(np.hypot(*(b-a))/s)); o.append(a+(b-a)*np.linspace(0,1,n,endpoint=False)[:,None])
    return np.concatenate(o)
def merc(r): r=dens(r); return np.stack([r[:,0],my(np.clip(r[:,1],-85,85))],1)
cas=[f for f in json.load(open('data/marine.geojson'))['features'] if 'aspian' in str(f['properties'].get('name_en') or f['properties'].get('name'))]
CASP=[merc(max(rings(cas[0]['geometry']),key=len))]
CT={}
JP=None
for f in json.load(open('data/ne_50m_admin_0_countries.geojson'))['features']:
    n=f['properties']['ADMIN']
    R=rings(f['geometry'])
    if n in('Russia','Kazakhstan','Turkmenistan','Iran','Azerbaijan'):
        CT[n]=[merc(r) for r in R if not(32<r[:,0].mean()<37 and 44<r[:,1].mean()<46.6)]
    if n=='Japan': JP=[r for r in R if len(r)>12 and r[:,1].mean()>30]
def move_shape(R,lon,lat,ang=0):  # 按真实大小搬到别处
    c0,l0=137.5,37.5; o=[]
    for r in R:
        r=dens(r,.1); x=(r[:,0]-c0)*np.cos(r[:,1]*rad); y=r[:,1]-l0
        a=ang*rad; x,y=x*np.cos(a)-y*np.sin(a), x*np.sin(a)+y*np.cos(a)
        la=lat+y; o.append(np.stack([lon+x/np.cos(la*rad),my(la)],1))
    return o
def mask(cam,R):
    m=np.zeros((H,W),np.uint8)
    for r in R:
        p=np.clip(cam.fwd(r),-20000,20000); cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return m.astype(np.float32)/255
def stroke(cam,R,w,part=1.0):
    m=np.zeros((H,W),np.uint8)
    for r in R:
        p=np.clip(cam.fwd(r),-20000,20000); k=max(2,int(len(p)*part)); 
        cv2.polylines(m,[np.round(p[:k]*16).astype(np.int32)],part>=1,255,w,cv2.LINE_AA,4)
    return m.astype(np.float32)/255
def tint(im,m,c,a): m=(m*a)[...,None]; return im*(1-m)+np.array(c,np.float32)*m
def blur(m,s): 
    q=cv2.resize(m,(W//4,H//4),interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(q,(0,0),s/4),(W,H))
def glow(im,m,c,s,a): return im+(blur(m,s)*a)[...,None]*np.array(c,np.float32)
# ---------- 文字 ----------
cl=lambda x:min(1,max(0,x)); 
def ease(x): x=cl(x); return x*x*x*(x*(6*x-15)+10)
def pop(x):
    x=cl(x); return 1+2.2*(x-1)**3+1.2*(x-1)**2 if x>0 else 0
def label(im,s,x,y,size,col,sc=1,ang=0,a=1,glowc=None):
    if sc<=.02 or a<=0: return im
    size=max(6,int(size*sc)); f=font(size); w=int(f.getlength(s))+120; h=int(size*1.5)+120
    t=Image.new('L',(w,h),0); ImageDraw.Draw(t).text((w/2,h/2),s,font=f,fill=255,anchor='mm')
    if ang: t=t.rotate(ang,Image.BICUBIC,expand=True)
    t=np.asarray(t,np.float32)/255; h,w=t.shape; x0,y0=int(x-w/2),int(y-h/2)
    X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w),min(H,y0+h)
    if X1<=X0 or Y1<=Y0: return im
    sh=np.roll(cv2.GaussianBlur(t,(0,0),size*.07),int(size*.05),0)
    sl=(slice(Y0-y0,Y1-y0),slice(X0-x0,X1-x0)); R=im[Y0:Y1,X0:X1]
    R=R*(1-np.clip(sh[sl]*1.3,0,1)[...,None]*.75*a)
    if glowc: R=R+cv2.GaussianBlur(t,(0,0),size*.16)[sl][...,None]*np.array(glowc,np.float32)*.8*a
    m=(t[sl]*a)[...,None]; im[Y0:Y1,X0:X1]=R*(1-m)+np.array(col,np.float32)*m; return im
def sub(im,s):
    f=font(58); w=f.getlength(s)+56; h=104; y=1385
    t=Image.fromarray(np.clip(im,0,255).astype(np.uint8)); d=ImageDraw.Draw(t)
    d.rounded_rectangle([W/2-w/2,y-h/2,W/2+w/2,y+h/2],16,fill=(236,236,232)); d.text((W/2,y-3),s,font=f,fill=(12,12,12),anchor='mm')
    return np.asarray(t,np.float32)
vig=(1-.38*np.clip(((sx-W/2)/(W*.95))**2+((sy-H*.45)/(H*.72))**2,0,1))[...,None]
# ---------- 镜头 ----------
K=[(0,-60,25,150,0,0),(.35,-55,25,140,0,0),(2.5,51,41.5,27,14,0),(4.7,51,41.8,23,18,-4),(5.5,52,43,46,16,0),(7.6,52,43,42,16,3),(8.3,51,43.0,23,20,4),(10.4,51,43.0,21.5,22,0),(11.2,56,43.9,31,0,0),(15,56,43.8,30,0,0)]
def cam(t):
    for a,b in zip(K,K[1:]):
        if t<=b[0]:
            e=ease((t-a[0])/(b[0]-a[0])); g=lambda i:a[i]+(b[i]-a[i])*e
            return Cam(g(1),g(2),a[3]*(b[3]/a[3])**e,g(4),g(5))
    return Cam(*K[-1][1:])
CO=[('Russia','俄罗斯',(205,40,45),47.5,50.5),('Kazakhstan','哈萨克斯坦',(60,170,235),60,48.6),('Turkmenistan','土库曼斯坦',(70,200,80),59.5,39.6),('Iran','伊朗',(240,165,40),53.5,34.0),('Azerbaijan','阿塞拜疆',(175,90,225),44.6,40.3)]
SUB=[(.15,2.45,'世界上最大的湖'),(2.6,4.6,'名字却叫海'),(4.8,7.6,'它被五个国家围在中间'),(7.8,10.5,'面积约37万平方千米'),(10.8,14.9,'和整个日本差不多大')]
BL,CY_=(30,125,255),(40,220,255)
def frame(t):
    c=cam(t); c2=cam(t+.016); v=abs(math.log(c.D/c2.D))+math.hypot(c.X-c2.X,c.Y-c2.Y)*c.den/W
    n=1 if v<.004 else (6 if v<.02 else 12)
    im=sum(base(cam(t+k*.02/n)) for k in range(n))/n
    im=255*(np.clip(im,0,255)/255)**.84; im=im+(1-np.clip(im.max(2,keepdims=True)/60,0,1))*np.array((6,24,44),np.float32)
    if 4.7<t<8.2:
        fo=1-cl((t-7.6)/.5)
        for i,(k,zh,col,lo,la) in enumerate(CO):
            u=cl((t-4.85-i*.28)/.35)
            if u<=0: continue
            m=mask(c,CT[k]); g=im.mean(2,keepdims=True)
            im=tint(im,m,col,.50*u*fo); s=stroke(c,CT[k],4); im=glow(im,s,col,10,.7*u*fo); im=tint(im,s,(255,255,255),.8*u*fo)
    if t>1.7:
        m=mask(c,CASP); a=ease((t-2.5)/.5); p=cl((t-1.7)/1.1)
        fl=.9 if t<8 else .55
        im=tint(im,m,BL,a*fl)
        if t>8:   # 水位漫上来
            q=ease((t-8.2)/1.7); ys=np.where(m.max(1)>0)[0]; y=ys[-1]-(ys[-1]-ys[0])*q
            wv=y+9*np.sin(sx/38+t*7); im=tint(im,m*(sy>wv),(35,190,190),.72)
        s=stroke(c,CASP,6,p); im=glow(im,s,CY_,16,1.5); im=tint(im,s,(150,245,255),1)
        # 沿岸跑的黄光
        P=np.clip(c.fwd(CASP[0]),-9e3,9e3); L=len(P); h=int((t*.45%1)*L); idx=np.arange(h,h+int(L*.12))%L
        if p>=1:
            q=np.zeros((H,W),np.uint8); cv2.polylines(q,[np.round(P[idx]*16).astype(np.int32)],False,255,8,cv2.LINE_AA,4); q=q/np.float32(255); im=glow(im,q,(255,240,60),12,1.4); im=tint(im,q,(255,245,90),1)
    if t>10.9:
        e=ease((t-10.9)/.8); e2=ease((t-12.2)/1.2)
        R=move_shape(JP,62.2+(1-e)*30-e2*.6,41.6,34*e2)
        m=mask(c,R); im=im*(1-(blur(np.roll(m,(16,10),(0,1)),14)*.45)[...,None])
        im=tint(im,m,(250,250,246),.93-0*e2); s=stroke(c,R,4); im=tint(im,s,(220,30,45),1); im=glow(im,s,(255,60,70),9,.6)
    im=im*vig
    cx=c.fwd(np.array([[50.8,float(my(41.8))]]))[0]
    if 2.7<t<4.75: im=label(im,'里海',cx[0]+300,cx[1]-60,170,(120,250,255),pop((t-2.7)/.4),0,1-cl((t-4.5)/.25),(0,120,170))
    if 4.7<t<8:
        for i,(k,zh,col,lo,la) in enumerate(CO):
            q=c.fwd(np.array([[lo,float(my(la))]]))[0]; im=label(im,zh,q[0],q[1],58,(255,255,255),pop((t-4.95-i*.28)/.35),0,1-cl((t-7.5)/.3))
    if 8.2<t<10.95:
        n=int(371000*ease((t-8.2)/1.6)); z=1+.9*(1-ease((t-8.2)/.6))
        im=label(im,f'{n:,} km²',W/2,320,128,(255,235,40),z,4*(1-ease((t-8.2)/1.2)),cl((t-8.2)/.2)*(1-cl((t-10.7)/.25)),(120,90,0))
    if t>11.4: 
        a=cl((t-11.4)/.2)
        im=label(im,'日本',W*.73,235,104,(255,255,255),pop((t-11.4)/.35),0,a,(150,10,20))
        im=label(im,'378,000 km²',W*.73,335,60,(255,205,205),pop((t-11.6)/.35),0,a)
        im=label(im,'里海',W*.27,235,104,(120,250,255),pop((t-11.5)/.35),0,a,(0,110,160)); im=label(im,'371,000 km²',W*.27,335,60,(190,245,255),pop((t-11.7)/.35),0,a)
    for a,b,s in SUB:
        if a<=t<b: im=sub(im,s)
    return np.clip(im,0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='s':
        fs=[frame(float(x)) for x in sys.argv[2:]]; Image.fromarray(np.hstack([cv2.resize(f,(450,800),interpolation=cv2.INTER_AREA) for f in fs])).save('still.png')
    else:
        i,n=int(sys.argv[2]),int(sys.argv[3]); N=int(DUR*FPS); a,b=N*i//n,N*(i+1)//n
        p=subprocess.Popen(f'ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p part{i}.mp4',shell=True,stdin=subprocess.PIPE)
        for k in range(a,b): p.stdin.write(frame(k/FPS).tobytes())
        p.stdin.close(); p.wait()
