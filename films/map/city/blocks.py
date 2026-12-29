# 同一份街道和楼高数据的几种画法：夜景、插画、老地图；最后一张是古城示意。在 city/ 里运行。
import json,numpy as np,cv2,math
from PIL import Image,ImageDraw,ImageFont
W,H,S=1080,1920,2; F=2000.
B=json.load(open('../data/buildings.json')); R=json.load(open('../data/roads.json'))['features']
allp=np.concatenate([np.array(b['polygon'])[:,:2] for b in B]); lo0,la0=np.median(allp,0); print(lo0,la0,np.percentile(allp,[2,98],0))
def loc(p): p=np.array(p,float)[:,:2]; return np.stack([(p[:,0]-lo0)*111320*math.cos(la0*math.pi/180),(p[:,1]-la0)*110950],1)
def cen(x0,y0,span,tilt,rot,cy=.55):
    th,r=math.radians(tilt),math.radians(rot); D=F*span/W
    def f(P,Z=0):
        P=np.atleast_2d(np.asarray(P,float)); dx,dy=P[:,0]-x0,P[:,1]-y0; X=math.cos(r)*dx+math.sin(r)*dy; Y=-math.sin(r)*dx+math.cos(r)*dy
        z=D+Y*math.sin(th)-Z*math.cos(th); y=Y*math.cos(th)+Z*math.sin(th); ok=z>D*.15; z=np.where(ok,z,D*.15)
        return np.stack([W/2+F*X/z,H*cy-F*y/z],1)*S, z, ok
    return f
q=lambda p:np.round(p*16).astype(np.int32)
def poly(im,p,c): cv2.fillPoly(im,[q(p)],c,cv2.LINE_AA,4)
def line(im,p,c,w,cl=False): cv2.polylines(im,[q(p)],cl,c,max(1,int(w)),cv2.LINE_AA,4)
CL={'motorway':5,'trunk':5,'primary':4.5,'secondary':3.6,'tertiary':2.8,'residential':2.1}
roads=[(CL.get(f['properties']['fclass'],1.0),loc(f['geometry']['coordinates'])) for f in R if f['geometry']['type']=='LineString']; roads.sort(key=lambda r:r[0])
blds=[]
for b in B:
    p=loc(b['polygon']); 
    if (p[0]==p[-1]).all(): p=p[:-1]
    if len(p)<3: continue
    a=np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1)); blds.append((float(b['height']),p if a>0 else p[::-1]))
def city(f,bg,road,wall,roof,edge,post,rw=1,jit=0):
    im=np.full((H*S,W*S,3),bg,np.uint8)
    D=f([[0,0]])[1][0]
    for w,p in roads:
        s,z,ok=f(p)
        if not ok.all(): continue
        if s[:,0].max()<-200 or s[:,0].min()>W*S+200 or s[:,1].max()<-200 or s[:,1].min()>H*S+200: continue
        k=min(2.2,D/z.mean()); road(im,s,w*k*rw*S,w)
    im=post(im,'road')
    for h,p in sorted(blds,key=lambda b:-f(b[1])[1].mean()):
        g,z,ok=f(p); t,_,_=f(p,h)
        if not ok.all(): continue
        for i in range(len(p)):
            j=(i+1)%len(p); Q=np.array([g[i],g[j],t[j],t[i]]); a=np.sum(Q[:,0]*np.roll(Q[:,1],-1)-Q[:,1]*np.roll(Q[:,0],-1))
            if a>=0: continue
            d=p[j]-p[i]; n=np.array([d[1],-d[0]])/(np.hypot(*d)+1e-6); wall(im,Q,n,h)
        roof(im,t,h); edge(im,t,h)
    return post(im,'end')
def done(im): return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)
# A 夜景发光
def A():
    f=cen(-60,150,1150,57,-28,.66)
    def road(im,s,w,c): line(im,s,(255,196,90) if c>3 else (70,120,190) if c>2 else (32,56,96),w*.75)
    def wall(im,Q,n,h):
        k=.45+.55*max(0,n@np.array([-.6,-.8])); c=np.array([26,52,98])*k+np.array([6,12,26]); poly(im,Q,tuple(map(float,c)))
        v=int(h/9); 
        for r in range(1,v):
            a,b=Q[0]+(Q[3]-Q[0])*r/v,Q[1]+(Q[2]-Q[1])*r/v
            rng=np.random.default_rng(int(abs(Q[0][0]*7+r*13))); m=max(1,int(np.hypot(*(b-a))/16))
            for u in range(m):
                if rng.random()<.33: x=a+(b-a)*(u+.25)/m; y=a+(b-a)*(u+.65)/m; line(im,np.array([x,y]),(255,214,130),3)
    def roof(im,t,h): poly(im,t,(30+min(60,h*.2),70+min(90,h*.3),130+min(100,h*.4)))
    def edge(im,t,h): line(im,t,(90,215,255),3,True)
    def post(im,w):
        g=cv2.GaussianBlur(im,(0,0),16 if w=='road' else 12); return cv2.addWeighted(im,1,g,.85 if w=='road' else .45,0)
    return done(city(f,(7,12,26),road,wall,roof,edge,post))
# B 清爽插画
def Bb():
    f=cen(-60,150,1150,48,-28,.6)
    def road(im,s,w,c): line(im,s,(255,255,255) if c<=3 else (255,205,95),w*1.7)
    def wall(im,Q,n,h): k=max(0,n@np.array([-.7,-.7])); poly(im,Q,(150+70*k,140+66*k,150+50*k))
    def roof(im,t,h): poly(im,t,(250,240,225) if h<90 else (255,150,110) if h>190 else (252,214,170))
    def edge(im,t,h): line(im,t,(120,100,110),2,True)
    return done(city(f,(214,226,208),road,wall,roof,edge,lambda i,w:i))
rng=np.random.default_rng(3)
def paper():
    n=sum(cv2.resize(rng.normal(size=(H*S//k+1,W*S//k+1)).astype(np.float32),(W*S,H*S),interpolation=cv2.INTER_CUBIC)*a for k,a in((400,7),(120,5),(30,2.5),(4,3)))
    y,x=np.mgrid[0:H*S,0:W*S]; e=np.minimum.reduce([x,y,W*S-x,H*S-y])/(W*S); v=np.clip(1-e/.16,0,1)**2*46
    return np.clip(np.array([228,206,162])+n[...,None]-v[...,None]*np.array([.8,1,1.25]),0,255).astype(np.uint8)
PAP=paper(); INK=(74,48,30)
def wob(p,a=2.2):
    o=[]
    for i in range(len(p)-1):
        n=max(1,int(np.hypot(*(p[i+1]-p[i]))/26)); o.append(p[i]+(p[i+1]-p[i])*np.linspace(0,1,n,endpoint=False)[:,None])
    o=np.concatenate(o+[p[-1:]]); return o+rng.normal(0,a,o.shape)
# C 老地图
def Cc():
    f=cen(-60,120,1150,38,-28,.56); im0=[None]
    def road(im,s,w,c):
        if c<2: line(im,wob(s),(168,132,92),2); return
        line(im,wob(s,1.2),INK,w*1.5+6); line(im,s,(236,216,176),w*1.5)
    def wall(im,Q,n,h):
        poly(im,Q,(205,176,130) if n@np.array([-.7,-.7])>0 else (150,112,78)); c=np.vstack([Q,Q[:1]]); line(im,wob(c,1),INK,2)
        if n@np.array([-.7,-.7])<=0:
            m=int(np.hypot(*(Q[1]-Q[0]))/9)
            for u in range(1,m): line(im,np.array([Q[0]+(Q[1]-Q[0])*u/m,Q[3]+(Q[2]-Q[3])*u/m]),(96,66,44),1)
    def roof(im,t,h): poly(im,t,(196,104,72) if h<110 else (222,196,148))
    def edge(im,t,h): line(im,wob(np.vstack([t,t[:1]]),1),INK,3)
    import types
    g=dict(globals()); im=PAP.copy()
    base=np.full
    def full(*a): return im
    np.full=full; r=city(f,0,road,wall,roof,edge,lambda i,w:i); np.full=base
    return done(r)
# D 唐长安示意
def Dd():
    f=cen(-500,300,4300,50,-16,.60); im=PAP.copy(); bx=9721/2; by=8651/2
    def rect(x0,y0,x1,y1): return np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],float)
    def box(r,h,rf,wl,lw=3):
        g=f(r)[0]; t=f(r,h)[0]
        poly(im,np.array([g[0],g[1],t[1],t[0]]),wl); line(im,wob(np.array([g[0],g[1],t[1],t[0],g[0]]),1),INK,2)
        for i,j in((1,2),(3,0)):
            Q=np.array([g[i],g[j],t[j],t[i]]); a=np.sum(Q[:,0]*np.roll(Q[:,1],-1)-Q[:,1]*np.roll(Q[:,0],-1))
            if a<0: poly(im,Q,tuple(int(c*.8) for c in wl))
        poly(im,t,rf); line(im,wob(np.vstack([t,t[:1]]),1),INK,lw)
    def house(x,y,w,d,h,rc):
        a,b,c,e=[f([[x+i*w/2,y+j*d/2]],h*.45)[0][0] for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; g0,g1=f([[x-w/2,y-d/2]])[0][0],f([[x+w/2,y-d/2]])[0][0]
        r0,r1=f([[x-w*.42,y]],h)[0][0],f([[x+w*.42,y]],h)[0][0]
        poly(im,np.array([g0,g1,b,a]),(222,196,150)); poly(im,np.array([a,b,r1,r0]),rc); line(im,np.array([a,b,r1,r0,a]),INK,2)
    # 列：西3 + 中4 + 东3；行：13
    cw=[1020,1020,960,640,560,560,640,960,1020,1020]; gap=(9721-sum(cw))/11.; xs=[]; x=-bx+gap
    for w in cw: xs.append((x,x+w)); x+=w+gap
    rh=8651/13.; ys=[(by-(i+1)*rh+75,by-i*rh-25) for i in range(13)]
    gs=f(rect(-bx,-by,bx,by))[0]; poly(im,gs,(232,212,170))
    items=[]
    for r in range(13):
        for c in range(10):
            if 3<=c<=6 and r<4: continue
            if (c in(2,7)) and r in(4,5): continue
            if c==9 and r>=11: continue
            items.append((ys[r],xs[c],'w'))
    items.append(((ys[3][0],by-60),(xs[3][0]-40,xs[6][1]+40),'p'))
    for c in(2,7): items.append(((ys[5][0],ys[4][1]),xs[c],'m'))
    items.append(((by+60,by+1500),(900,2500),'d'))
    W_=(188,150,108)
    n=rect(-bx,by-60,bx,by); box(n,120,(176,136,96),W_)
    for (y0,y1),(x0,x1),k in sorted(items,key=lambda i:-i[0][0]):
        r=rect(x0,y0,x1,y1)
        if k=='w':
            box(r,14,(226,204,158),W_,2); nx=max(3,int((x1-x0)/150))
            for yy in np.linspace(y1-110,y0+80,4):
                for xx in np.linspace(x0+80,x1-80,nx):
                    if rng.random()<.86: house(xx+rng.normal(0,14),yy,105,80,75,(120,112,104) if rng.random()<.75 else (140,120,96))
        elif k=='m':
            box(r,20,(238,196,110),(196,130,60),4)
            for yy in np.linspace(y1-120,y0+110,7):
                for xx in np.linspace(x0+100,x1-100,7): house(xx,yy,100,75,85,(206,96,58))
        else:
            box(r,60,(236,214,172),(186,92,64),4); cx=(x0+x1)/2; ww=x1-x0
            for i,yy in enumerate(np.linspace(y1-260,y0+260,6 if k=='p' else 4)):
                for u in((-.36,.6),(.36,.6),(-.2,.7),(.2,.7),(0,1.7)): house(cx+u[0]*ww,yy,360*u[1],210*min(1.3,u[1]),230*u[1]**.8,(196,82,54) if u[0]==0 else (150,98,74))
    qx=np.array([[xs[9][0]+80+rng.normal(0,30)+440*(1+math.cos(a)),(ys[12][0]+ys[11][1])/2+420*math.sin(a)*(1+.25*math.sin(3*a))] for a in np.linspace(0,6.283,60)]); g=f(qx)[0]; poly(im,g,(126,168,172)); line(im,np.vstack([g,g[:1]]),INK,3)
    s=f([[0,-by],[0,ys[3][0]]])[0]
    box(rect(bx-60,-by,bx,by),120,(176,136,96),W_); box(rect(-bx,-by,-bx+60,by),120,(176,136,96),W_); box(rect(-bx,-by,-90,-by+60),120,(176,136,96),W_); box(rect(90,-by,bx,-by+60),120,(176,136,96),W_)
    house(0,-by+20,420,160,380,(196,82,54))
    return done(im)
font=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',s,index=2)
P=[(A(),'夜景发光'),(Bb(),'清爽插画'),(Cc(),'手绘老地图'),(Dd(),'古城：唐长安（示意）')]
for i,(a,_) in enumerate(P): Image.fromarray(a).save(f'p{i}.png')
o=Image.new('RGB',(4*720+5*24,1280+48+110),(246,244,238)); d=ImageDraw.Draw(o)
for i,(a,n) in enumerate(P): x=24+i*744; o.paste(Image.fromarray(a).resize((720,1280),Image.LANCZOS),(x,24)); d.text((x+360,1280+24+60),n,font=font(48),fill=(30,28,26),anchor='mm')
o.save('图层试验.png')
