"""真实采样单音演奏：就近取样、力度层、轮换、起音补偿、收音"""
import json,glob,numpy as np,functools,os
from dsp import *
IDX=json.load(open(LIB+'/idx.json')); G=LIB+'/dl/git/vcsl/'
for k,L in IDX.items():
    for l in L:
        d=(l['meas'] or l['midi'])-l['midi'] if l.get('name') is not None else 0
        if .6<=abs(d)<=1.6 and k in('cl_l','tba_s','cb'): l['midi']+=d       # 文件名标错半音的，以实测为准
SUST={'rec','sop','brec','pic','tpt','tbn','tba','hrn','cl','bn','vns','vas','vcs'}
LEV=dict(gtr=1,harp=.8,lutestop=.6,hpsi=.55,rec=.8,sop=.7,brec=.9,pic=.62,tpt=.8,tbn=.85,tba=1.15,hrn=.85,cl=.7,bn=.95,cb=1.25,vns=.7,vas=.75,vcs=.85,vapz=.7,vcpz=.85,vib=.75,pno=.9,glk=.35,timp=1.2)
USED=set()
@functools.lru_cache(None)
def smp(f):
    x=load(f); e=np.abs(x); w=int(.002*SR); e=np.convolve(e,np.ones(w)/w,'same'); m=e[:int(1.0*SR)].max(); on=int(np.argmax(e>m*.05)); on=max(0,on-int(.003*SR)); x=x[on:]
    e=e[on:]; att=int(np.argmax(e>m*.45))/SR
    return fade(x[:int(9*SR)],.0015,.05),att
_rr={}
def note(inst,m,dur,vel=.6,art=None):
    """返回 (波形, 起音提前量)。vel 0–1"""
    base=inst.split('_')[0]
    if base in SUST and '_' not in inst:
        key=base+('_s' if (art=='s' or (art is None and dur<.22)) and base+'_s' in IDX else '_l')
    else: key=inst
    L=IDX[key]; dm=min(abs(l['midi']-m) for l in L); c=[l for l in L if abs(l['midi']-m)<=dm+.35]
    vs=sorted(set(l['vel'] for l in c)); v=vs[min(len(vs)-1,int(vel*len(vs)*.999))]; c=[l for l in c if l['vel']==v]
    k=(key,round(m),v); _rr[k]=_rr.get(k,-1)+1; l=c[_rr[k]%len(c)]; USED.add(l['f'])
    x,att=smp(l['f']); x=pitch(x,m-l['midi'])
    q=shelf(hp(x[:int(.45*SR)],110,1),1600,4); n=max(1,int(.05*SR)); r=np.sqrt(np.convolve(q**2,np.ones(n)/n,'valid').max()+1e-12)
    x=x/r*.13*vel**1.5*LEV.get(base,LEV.get(inst,1))
    if vel<.75 and base in('gtr','harp','cb','tpt','tbn','hrn','pno'): x=lp(x,2200+13000*vel**1.6,1)       # 轻奏更暗
    rel=dict(gtr=.12,harp=.5,vib=.35,pno=.15,cb=.09,timp=.5).get(base,.07)
    n=min(len(x),int((dur+rel)*SR)); x=fade(x[:n],0,min(rel,.8*n/SR))
    return x,min(att,.07)*.75
def drumset():
    P=G+'Membranophones/Struck Membranophones/'; I=G+'Idiophones/Struck Idiophones/'
    g=lambda *p:[sorted(glob.glob(glob.escape(P if q[0]=='P' else I)+q[2:])) for q in p]
    return dict(
     rope=g('P:Snare Drum, Rope Tension/Low/*_low_tsn_*vl1*','P:Snare Drum, Rope Tension/Low/*_low_tsn_*vl2*','P:Snare Drum, Rope Tension/Low/*_low_tsn_*vl3*','P:Snare Drum, Rope Tension/Low/*_low_tsn_*vl4*'),
     ropehi=g('P:Snare Drum, Rope Tension/Hi/*vl1*','P:Snare Drum, Rope Tension/Hi/*vl2*','P:Snare Drum, Rope Tension/Hi/*vl3*','P:Snare Drum, Rope Tension/Hi/*vl4*'),
     tenor=g('P:Snare Drum, Rope Tension/Low/*_low_ns_*vl1*','P:Snare Drum, Rope Tension/Low/*_low_ns_*vl2*','P:Snare Drum, Rope Tension/Low/*_low_ns_*vl3*'),
     bd=g('P:Bass Drum 2/bassdrum_hit_pp*','P:Bass Drum 2/bassdrum_hit_mp*','P:Bass Drum 2/bassdrum_hit_mf*','P:Bass Drum 2/bassdrum_hit_f*'),
     kick=g('P:Bass Drum 1/*v3*','P:Bass Drum 1/*v5*','P:Bass Drum 1/*v7*'),
     snare=g('P:Snare Drum, Modern 1/*HitSN_v3*','P:Snare Drum, Modern 1/*HitSN_v5*','P:Snare Drum, Modern 1/*HitSN_v7*','P:Snare Drum, Modern 1/*HitSN_v9*'),
     side=g('P:Snare Drum, Rope Tension/*sidestick*'),
     hh=g('I:Hi-Hat Cymbal/*HitC_v1*','I:Hi-Hat Cymbal/*HitC_v2*','I:Hi-Hat Cymbal/*HitC_v3*'), hho=g('I:Hi-Hat Cymbal/*HitLoose*'),
     cym=g('I:Clash Cymbals 1/*pp*','I:Clash Cymbals 1/*mp*','I:Clash Cymbals 1/*mf*','I:Clash Cymbals 1/*ff*'), cymsh=g('I:Clash Cymbals 1/*short*'),
     swell=g('I:Suspended Cymbal 1/*cresc_1.5s*'), swell2=g('I:Suspended Cymbal 1/*cresc_2s*'),
     frame=g('P:Frame Drum/HDrumL_Hit_v2*','P:Frame Drum/HDrumL_Hit_v3*'), tamb=g('P:Frame Drum/HDrumS_HitMuted_v2*','P:Frame Drum/HDrumS_HitMuted_v3*'), tri=g('I:Triangles/Triangle1_Hit_v1*'),
     shaker=g('I:Shaker, Small/*ShakerHighFaster_Down*'), bdroll=g('P:Bass Drum 2/bassdrum_cresc_med*'))
D=drumset(); assert all(all(q) for q in D.values()),{k:[len(x) for x in q] for k,q in D.items() if not all(q)}
DL=dict(rope=.75,ropehi=.7,tenor=1.,bd=1.5,kick=1.4,snare=.8,side=.6,hh=.28,hho=.3,cym=.55,cymsh=.5,swell=.35,swell2=.35,frame=1.1,tamb=.8,tri=.25,shaker=.25,bdroll=1.2)
def drum(k,vel):
    L=D[k]; q=L[min(len(L)-1,int(vel*len(L)*.999))]; i=_rr[(k,id(q))]=_rr.get((k,id(q)),-1)+1; f=q[i%len(q)]; USED.add(f); x,_=smp(f)
    p=np.abs(x).max() if k not in('swell','swell2','bdroll') else np.abs(x).max()
    x=x/p*.5*vel**1.4*DL[k]
    if k=='bd': t=np.arange(len(x))/SR; x=hp(x*np.exp(-np.maximum(0,t-.05)/.32),42)      # 手捂住鼓皮，低频不拖
    return lp(x,3000+14000*vel,1) if k in('rope','snare','bd') else x
