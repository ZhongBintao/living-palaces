"""配乐：原创八小节短旋律贯穿全片，每个年代换乐器和节奏。所有位置从 timeline.json 推出。
主题（以 D 为主音，四分音符为 1 拍）——特征是第 1 小节末尾的 A–G#–A 半音回头看一眼："""
from band import *
TH=[(0,.6,69),(1,.5,74),(1.5,.5,72),(2,.9,69),(3,.5,68),(3.5,.5,69), (4,.9,65),(5,.5,67),(5.5,.5,69),(6,1.5,62),
 (8,.6,65),(9,.5,67),(9.5,.5,69),(10,.9,72),(11,.5,71),(11.5,.5,72), (12,.9,69),(13,.5,67),(13.5,.5,65),(14,1.6,64),
 (16,.6,69),(17,.5,74),(17.5,.5,72),(18,.9,69),(19,.5,68),(19.5,.5,69), (20,.9,65),(21,.5,67),(21.5,.5,69),(22,.9,70),(23,.5,69),(23.5,.5,67),
 (24,.5,65),(24.5,.5,64),(25,.5,62),(25.5,.5,65),(26,.5,64),(26.5,.5,61),(27,.9,64), (28,1.5,62)]
def maj(m): return {65:66,72:73,70:71}.get(m,m)
def cut(a,b,shift=0,tr=0,mj=False): return [(t-a+shift,d,(maj(m) if mj else m)+tr) for t,d,m in TH if a<=t<b]

# ---- 2 买岛：尼龙弦吉他代鲁特琴，轻轻进来，一句问、一句答 ----
a,b=st('2A'),st('3A'); ck=Clock(a+.12,b,16,lambda u:1-.10*max(0,u-.9)/.1+.03*np.sin(6*u),bus_seed=2)
dyn=lambda x:.72+.28*min(1,x/6)
play('gtr',cut(0,16),ck,.55,dyn); play('gtr',[(0,3.8,38,.6),(4,3.5,41,.8),(6,1.8,45,.7),(8,1.9,41,.8),(10,1.9,48,.8),(12,1.9,45,.8),(14,1.9,40,.8)],ck,.46,dyn)
play('gtr',[(2,.9,(53,57),.7),(5,.4,(48,53),.6),(7,.8,(53,57),.65),(9,.4,(53,57),.6),(11,.5,(55,60),.6),(13,.5,(52,57),.6),(15,.9,(50,56),.7)],ck,.4,dyn,acc=False)
sec('2 吉他（鲁特琴）',a,b,ck)

# ---- 3 猪：同一把琴，越拨越快，墙塌时一把扫弦散掉 ----
a=st('3A'); wall=cue('3D','墙塌'); ck=Clock(a+.02,wall,24,lambda u:1+1.35*u**1.35,drift=.004,bus_seed=3)
mel=cut(16,32)+cut(16,20,16)+cut(24,28,20); dyn=sw(.85,1.35,24)
play('gtr',mel,ck,.58,dyn,jit=.004); play('lutestop',[(x+0.,d*.8,m) for x,d,m in mel if x>=12],ck,.42,dyn,jit=.004)
ch=[(50,57,62),(50,57,65),(46,53,58),(45,52,61),(50,57,62),(50,57,62),(45,52,61)]
for i in range(24):
    c=ch[min(i//4,6)]; play('gtr',[(i,.45,c[0]-(12 if c[0]>47 else 0),1.)],ck,.5,dyn)
    if i>=4: play('gtr',[(i+.5,.35,(c[1],c[2]),.8)],ck,.4,dyn,acc=False)
    if i>=8: hit('tamb',i,ck,.32+.018*(i-8),.3)
    if i>=12: hit('tamb',i+.5,ck,.2+.018*(i-12),.35)
    if i>=16: hit('frame',i,ck,.4+.02*(i-16),-.2)
for j,q in enumerate((38,45,50,57,61,64,69)): x,_=note('gtr',q,.5,.8); put('lute',x,wall+j*.016,-.1)           # 属和弦扫弦
for j,q in enumerate((69,68,65,64,62,61,57,56,53,52,50)): x,_=note('gtr',q,.35,.62-.04*j); put('lute',x,wall+.22+j*.058+rng.normal(0,.006),-.1+.04*j)   # 跟着土墙一起滚下去
sec('3 吉他加速',a,wall,ck)

# ---- 4 换旗：慢鼓，低音竖笛把主题放慢一倍，没人反对 ----
a,b=st('4A')+.35,st('5A'); ck=Clock(a,b-.15,9,lambda u:1.12-.24*u,bus_seed=4)
for i in range(9):
    f=1-.045*i; hit('bd',i,ck,(.62 if i%2==0 else .36)*f,-.05); hit('tenor',i,ck,.5*f if i%4 else .62*f,.15)
    if i%2==1: hit('tenor',i+.5,ck,.36*f,.2); hit('tenor',i+.75,ck,.3*f,.2)
play('brec',[(1,1.05,69-12),(2,.5,74-12),(2.5,.5,72-12),(3,.95,69-12),(4,.5,68-12),(4.5,.5,69-12),(5,1.,65-12),(6,.5,67-12),(6.5,.5,69-12),(7,1.9,62-12+0)],ck,.5,sw(.95,.8,9),legato=1.02)
play('vcs',[(1,4,38),(5,3.8,38,.9)],ck,.3,acc=False); play('vcs',[(1,4,45),(5,2,41),(7,1.8,45)],ck,.24,acc=False)
sec('4 慢鼓+低音竖笛',a,b,ck)

# ---- 5 胡椒：高音竖笛（Alto recorder）+ 羽管键琴，小步舞曲，D 大调，一本正经；盖章正好落在终止和弦 ----
a=st('5A'); stamp=cue('5B','盖章'); end=cue('5C','全黑'); ck=Clock(a+.15,stamp,9,lambda u:1.-.12*max(0,u-.8)/.2,bus_seed=5)
m5=[(0,.95,81),(1,.48,86),(1.5,.48,85),(2,.9,81), (3,.45,80),(3.5,.45,81),(4,.9,78),(5,.45,79),(5.5,.45,81), (6,.45,79),(6.5,.45,78),(7,.16,78),(7.16,.16,76),(7.32,.16,78),(7.48,.5,76),(8,.45,73),(8.5,.45,76)]
play('rec',m5,ck,.5,sw(.85,1.08,8),jit=.004)
play('hpsi',[(0,2.6,50),(3,.9,54),(4,.9,57),(5,.9,54),(6,1.9,55),(8,.9,45)],ck,.42); play('hpsi',[(1,.5,(62,66)),(2,.5,(62,66),.85),(4,.5,(62,66)),(5,.5,(62,66),.85),(7,.5,(59,64)),(8,.5,(61,67),.9)],ck,.34)
t0=stamp; c5=Clock(t0,end,7,lambda u:1+.35*u,drift=.003,bus_seed=55)
for j,q in enumerate((38,50,57,62,66)): x,_=note('hpsi',q,.55,.5); put('keys',x,stamp+.0+j*.014,.3)
x,a_=note('rec',74,.42,.55,'l'); put('wood',x,stamp-a_,-.15)
run=[(2,.4,81),(2.5,.4,83),(3,.4,85),(3.5,.4,86),(4,.4,85),(4.5,.4,81),(5,.4,80),(5.5,.4,81),(6,.4,78),(6.5,.4,81)]
play('rec',run,c5,.52,jit=.004,art='s',stop=end); play('hpsi',[(3,.5,(54,62)),(4,.5,57),(5,.5,(54,62)),(6,.5,45)],c5,.4,stop=end)
sec('5 竖笛小步舞曲',a,end,ck)

# ---- 6 国王：短笛+绳鼓+号，附点，庄重得过头；入夜只剩鼓越滚越紧 ----
a=st('6A'); b6=st('6B'); fire=cue('6B','天色开始变暗'); e6=st('7A'); ck=Clock(a+.55,fire+.05,8,bus_seed=6,drift=.004); trp=0
roll('ropehi',a+.12,ck(0)-.03,.16,.5,.12); play('hrn',[(-.5,.22,57,.7),(-.25,.22,57,.75)],ck,.55)
fan=[(0,.95,62),(1,.7,66),(1.75,.22,66),(2,.95,69),(3,.7,68),(3.75,.22,69),(4,.95,66),(5,.7,67),(5.75,.22,69),(6,1.9,62)]
fife=[(0,.6,81),(1,.7,86),(1.75,.22,85),(2,.95,81),(3,.7,80),(3.75,.22,81),(4,.95,78),(5,.7,79),(5.75,.22,81),(6,.3,86),(6.33,.3,88),(6.66,.3,90),(7,.9,93)]
play('pic',fife,ck,.5,jit=.005); play('rec',[(x,d,m) for x,d,m in fife if x<6],ck,.36); play('hrn',fan,ck,.5); play('tpt',[(x,d,m) for x,d,m in fan if x>=4]+[(7,.9,69)],ck,.36)
play('tba',[(0,.8,38),(2,.8,45),(4,.8,38),(5,.8,43),(6,1.6,38)],ck,.45)
for i in range(8):
    hit('bd',i,ck,.62 if i%2==0 else .4,-.05); ruff('ropehi',ck(i),.55 if i%2==0 else .42,.12)
    if i%2==1: hit('ropehi',i+.5,ck,.34,.12); hit('ropehi',i+.75,ck,.4,.12)
hit('cym',0,ck,.45,.3); hit('cym',4,ck,.4,.3)
play('timp',[(0,1.5,38,1.),(4,1.5,38,.9)],ck,.5)
tor=cues('6B','火把点着')+cues('6B','第一批火把')                                     # 入夜：每批火把一记鼓，滚奏渐强进 7A
for i,t in enumerate(sorted(tor)): hit('tenor',0,None,.34+.05*i,.2*(-1)**i,.004,None,t); hit('bd',0,None,.3+.05*i,0,.004,None,t)
roll('rope',fire+.35,e6-.04,.10,.42,.12); x,_=note('vcs',38,e6-fire,.45,'l'); put('strings',x*np.linspace(.35,1,len(x)),fire+.1,.2); x,_=note('vcs',45,e6-fire,.3,'l'); put('strings',x*np.linspace(.35,1,len(x)),fire+.1,.3)
put('drum',drum('swell',.6),e6-1.55,.2,stop=e6+.25); sec('6 笛鼓',a,e6,ck)

# ---- 7 子弹：每次发力一记重鼓；铅像落地全停；之后越催越紧，枪响收声 ----
land=cue('7B','落地'); pulls=cues('7A','绷到最紧'); heave=cues('7A','次发力')
STOP7=land-.004
for i,(h,p) in enumerate(zip(heave,pulls)):
    g=.78+.11*i; ruff('tenor',h,.5*g,.15,STOP7); hit('bd',0,None,.95*g,-.05,.002,STOP7,p); hit('tenor',0,None,.9*g,.15,.002,STOP7,p); hit('frame',0,None,.9*g,-.25,.002,STOP7,p)
    for inst,q,v in(('timp',38,.8),('tba',38,.55),('tbn',(50,50,51)[i],.42),('bn',(53,56,57)[i],.5),('vcs',38,.45)):
        x,a_=note(inst,q,.52,v*g); put(BS[inst],x,p-a_,PAN[inst],STOP7)
    nx=heave[i+1] if i<2 else st('7B'); 
    for j in(1,2,3): hit('tenor',0,None,(.3+.05*j)*g,.2,.004,STOP7,p+(nx-p)*(j/3.4))
t7=st('7B'); roll('tenor',t7,land,.35,.95,.1,17,STOP7); put('drum',drum('swell',.9),land-1.42,.2,stop=STOP7)
for j,q in enumerate((57,56,55,54,53,52,51)):                                            # 长号半音往下歪，跟着铅像倒
    tq=t7+.12+(land-t7-.12)*(1-(1-j/7)**1.0); x,a_=note('tbn',q,(land-t7)/6,.4+.07*j); put('brass',x,tq-a_,.3,STOP7); x,a_=note('vcs',q-12,(land-t7)/6,.4+.07*j); put('strings',x,tq-a_,.3,STOP7)
gun=cue('7D','枪响'); a=st('7C'); ck=Clock(a+.02,gun,16,lambda u:1+1.3*u,drift=.003,bus_seed=7); G7=gun+.03
seq=[(0,45),(1,45),(2,46),(3,45), (4,50),(5,49),(6,50),(7,45)]
play('vcpz',[(b_,.4,m-12 if m>46 else m) for b_,m in seq],ck,.36,stop=G7); play('cb',[(b_,.5,m-12) for b_,m in((0,38+12),(4,38+12),(8,39+12),(10,40+12),(12,41+12),(14,45))],ck,.42,stop=G7)
cr=[65,64,62,65,64,61,64,62]; ev=[(8+i*.5,.4,cr[i]+(0 if i<8 else 0)-12) for i in range(8)]+[(12+i*.5,.35,[m-12+3 for m in cr][i]) for i in range(8)]
play('vapz',[(b_,d,m+12) for b_,d,m in ev],ck,.42,sw(.6,1.35,16),stop=G7); play('bn',[(b_,d,m) for b_,d,m in ev],ck,.36,sw(.6,1.3,16),stop=G7,art='s')
for i in range(32):
    q=i/2; 
    if q>=4 or i%2==0: hit('rope',q,ck,(.12+.28*(q/16)**1.4)*(1.15 if i%4==0 else .85),.12,.003,G7)
    if q>=8 and i%4==0: hit('bd',q,ck,.3+.03*(q-8),0,.003,G7)
roll('rope',ck(14),gun-.01,.2,.55,.12,19,G7); sec('7 拉绳鼓点',st('7A'),land); sec('7 铸弹渐急',a,gun,ck)

# ---- 8 纸带：铜管乐队进行曲，F 大调。在屋里先听见窗外的，出了窗才全亮 ----
a=st('8A')+.42; out=st('8B'); b=st('9A'); ck=Clock(a,b-.35,18,lambda u:1-.06*max(0,u-.9)/.1,drift=.004,bus_seed=8)
SAVE={k:BUS[k] for k in('brass','drum','wood','keys')}; 
for k in SAVE: BUS[k]=np.zeros_like(SAVE[k])
tm=[(t,d,m) for t,d,m in cut(0,16,0,3,True)]; tm=[(t,d,{76:77,}.get(m,m) if 0 else m) for t,d,m in tm]
dot=[]                                                                                    # 进行曲附点
for t,d,m in tm: dot.append((t+.25 if t%1==.5 else t,.22 if t%1==.5 else (.7 if d==.5 else d),m))
dot+=[(16,.4,77),(16.75,.2,77),(17,1.5,77)]
play('tpt',dot,ck,.62,sw(.95,1.08,16),jit=.006); play('tpt',[(t,d,m-(4 if m%12 in(9,2,4,7) else 3)) for t,d,m in dot],ck,.42,jit=.009); play('cl',[(t,d,m+12) for t,d,m in dot if m<79],ck,.4,jit=.009)
roots=[41,36,41,36, 41,36,38,45, 41,36,41,36, 43,38,36,40, 41,41]; ch=[(57,60,65)]*6+[(57,62,65)]*2+[(57,60,65)]*4+[(58,62,67)]*2+[(58,60,64)]*2+[(57,60,65)]*2
play('tba',[(i,.55,q) for i,q in enumerate(roots[:16])]+[(16,.4,41),(17,1.3,29+12)],ck,.62); play('tbn',[(i,.5,q+12) for i,q in enumerate(roots) if i%2==0 and i<16],ck,.36)
for i in range(16): play('hrn',[(i+.5,.32,q) for q in ch[i][:2]],ck,.40,acc=False); play('tbn',[(i+.5,.32,ch[i][0])],ck,.36,acc=False)
play('tbn',[(9,.3,53),(9.5,.3,55),(10,.6,57),(13,.3,58),(13.5,.3,57),(14,.4,55),(15,.4,52)],ck,.55)                   # 长号对句
play('hrn',[(17,1.3,60),(17,1.3,57)],ck,.5); play('tbn',[(17,1.3,53)],ck,.55)
for i in range(16):
    hit('bd',i,ck,.72 if i%2==0 else .5,-.05); 
    if i%2==0: hit('cymsh',i,ck,.42,.3)
    hit('ropehi',i,ck,.42,.15); hit('ropehi',i+.5,ck,.55,.15); 
    if i%4==3: [hit('ropehi',i+q,ck,v,.15) for q,v in((.25,.35),(.75,.5))]
    elif i%2: hit('ropehi',i+.75,ck,.3,.15)
hit('bd',16,ck,.7); hit('ropehi',16.,ck,.7,.15); hit('ropehi',16.75,ck,.6,.15); hit('bd',17,ck,.95); hit('cym',17,ck,.7,.3); ruff('ropehi',ck(17),.8,.15)
play('glk',[(t,d,m+12) for t,d,m in dot if 8<=t<16 and t%1==0],ck,.4)
i0=int(out*SR); r=int(.10*SR); w=np.zeros(N+8*SR); w[i0:]=1; w=np.convolve(w,np.ones(r)/r,'same')
for k in SAVE: z=BUS[k]; far=lp(z,900,2)*.62+z*.03; BUS[k]=SAVE[k]+far*(1-w)[:,None]+z*w[:,None]                    # 窗内闷、窗外亮
sec('8 铜管乐队',a,b,ck)

# ---- 9 铜牛：低音提琴拨弦，夜里作案；9C 接上现代编曲 ----
a,c9,e9=st('9A'),st('9C'),en('9C'); nb=max(8,2*round((c9-a)*110/60/2)); ck=Clock(a+.05,c9,nb,drift=.004,bus_seed=9); land9=cue('9A','四蹄落地')
bl=[(0,.55,45),(1,.5,50),(1.62,.3,48),(2,.8,45),(3,.5,44),(3.62,.3,45),(4,.9,41),(5,.5,43),(5.62,.3,45),(6,1.4,38), (8,.6,41),(9,.5,43),(9.62,.3,45),(10,.8,48),(11,.5,47),(11.62,.3,48),(12,.6,46),(13,.5,45),(13.62,.3,40),(14,.5,45),(15,.5,49)]
bl=[e for e in bl if e[0]<nb]; quiet=lambda b_:abs(ck(b_)-land9)<.30
play('cb',[e for e in bl if not quiet(e[0])],ck,.74,jit=.007)
for i in range(nb):
    if i%2==1 and not quiet(i): hit('side',i,ck,.42,.2); 
    for q,v in((0,.5),(.62,.32)):
        if not quiet(i+q) and i>=4: hit('hh',i+q,ck,v,.3)
play('vib',[(6.62,.8,(65,69,72),1.),(7.62,.5,(64,68,71),.7)]+([(12.62,.6,(62,65,69),.8)] if nb>12 else []),ck,.4,acc=False)
bt=(ck(nb)-ck(0))/nb; n9=max(3,round((e9-c9)/bt)); c2=Clock(c9,e9,n9,drift=.003,bus_seed=99)
prog=[(38,(60,65,69,76)),(38,(60,65,69,76)),(43,(59,65,69,74)),(43,(59,65,69,74)),(45,(61,67,70,76)),(45,(61,67,70,76))]
hit('cym',0,c2,.35,.25)
for i in range(n9):
    r_,cc=prog[i%6]; hit('kick',i,c2,.75 if i%2==0 else .35); hit('hh',i,c2,.6,.3); hit('hh',i+.5,c2,.42,.3); hit('hh',i+.25,c2,.25,.3); hit('hh',i+.75,c2,.3,.3); hit('shaker',i+.5,c2,.6,-.4)
    if i%2==1: hit('snare',i,c2,.62,.05); hit('kick',i+.62,c2,.6)
    if i%2==0: play('pno',[e for e in((i,.9,cc,1.),(i+1.5,.4,cc,.75)) if e[0]<n9-.4],c2,.42,acc=False); play('vns',[(i,min(2.,n9-i),cc[3]+0)],c2,.3,acc=False)
    play('cb',[(i,.55,r_),(i+.62,.3,r_+(12 if r_<44 else 0),.8)][:2 if i+.62<n9 else 1],c2,.72)
play('gtr',[(t,d,m) for t,d,m in TH if t<min(4,n9)],c2,.62); play('vib',[(t,d,m+12) for t,d,m in TH if t<min(4,n9)],c2,.34)
sec('9 低音提琴',a,c9,ck); sec('9C 现代编曲',c9,e9,c2)

# ---- 10 锯痕：又只剩最初那把琴，慢慢落下；升空时弦乐轻轻铺开又散去，最后一音停在主音 ----
a,up,fin=st('10A'),st('10B'),TOT-2.25; ck=Clock(a+.75,fin,12,lambda u:1.12-.05*u-.5*max(0,u-.8)/.2*.8,drift=.012,bus_seed=10)
play('gtr',[(0,.95,69),(1,.5,74),(1.5,.5,72),(2,.95,69),(3,.5,68),(3.5,.5,69),(4,1.9,65),(6,.5,65),(6.5,.5,67),(7,.9,69),(8,.5,65),(8.5,.5,64),(9,.9,62),(10,.5,64),(10.5,.5,61),(11,.9,64)],ck,.56,lambda x:1-.1*np.cos(x/12*6.28),jit=.009)
play('gtr',[(0,3.6,38,.9),(4,1.9,41,.9),(6,1.9,46,.9),(8,1.9,43,.9),(10,1.9,45,.9)],ck,.44,jit=.009); play('gtr',[(2,.9,(53,57),.8),(5,.8,(53,57),.8),(7,.8,(53,58),.75),(9,.8,(50,58),.7)],ck,.33,acc=False)
for j,(q,v) in enumerate(((38,.55),(45,.42),(50,.42),(54,.40),(62,.60))): x,_=note('gtr',q,2.6,v); put('lute',x,fin+j*.038,-.12)
L10=fin-up; mid=max(0,min(12,np.interp(up,ck.t,ck.u)))
ts=[up+.1,ck(8)-.25,ck(10)-.2,fin+.1]
for i,ch_ in enumerate(((46,53,62,65),(43,50,58,65),(45,52,61,64))):
    for inst,q,p in zip(('vcs','vcs','vas','vns'),ch_,(.35,.2,-.1,-.4)):
        if ts[i+1]-ts[i]>.4: pad(inst,q,ts[i],ts[i+1]+.35,(.34,.36,.28)[i],p)
sec('10 吉他独奏',a,TOT,ck)

finish([-26,-23,-25,-26,-23.5,-21.5,-25.5,-21.5,-24.5,-22,-25.5],[(land,st('7C'))])      # 铅像落地起完全静音
