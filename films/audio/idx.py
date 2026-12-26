"""乐器采样索引：文件名音名 + 实测音高，记录真实音高偏差（分）供演奏时校准"""
from paths import *
import glob,re,os,json,sys,numpy as np,soundfile as sf
import parselmouth
V=LIB+'/dl/git/vsco/'; C=LIB+'/dl/git/vcsl/'; F=LIB+'/dl/freepats/SpanishClassicalGuitar-SFZ-20190618/samples/'
ae=C+'Aerophones/Edge-blown Aerophones/'; ch=C+'Chordophones/'
S={'gtr':F+'*.wav','harp':ch+'Composite Chordophones/Folk Harp/*.wav','lutestop':ch+'Zithers/Harpsichord, English/Sustains/Lute/*.wav','hpsi':ch+'Zithers/Harpsichord, English/Sustains/Normal/*.wav',
'rec_s':ae+'Baroque Alto Recorder/Staccato/*.wav','rec_l':ae+'Baroque Alto Recorder/SusVib/*.wav','rec_n':ae+'Baroque Alto Recorder/Sustain/*.wav','sop_s':ae+'Baroque Soprano Recorder/Staccato/*.wav','sop_l':ae+'Baroque Soprano Recorder/Sustain/*.wav','brec_l':ae+'Baroque Bass Recorder/SusVib/*.wav','brec_s':ae+'Baroque Bass Recorder/Staccato/*.wav',
'pic_s':V+'Woodwinds/Piccolo/Stac/*.wav','pic_l':V+'Woodwinds/Piccolo/Sus/*.wav',
'tpt_s':V+'Brass/Trumpet/stac/*.wav','tpt_l':V+'Brass/Trumpet/sus/*.wav','tbn_s':V+'Brass/Tenor Trombone/stac/*.wav','tbn_l':V+'Brass/Tenor Trombone/sus/*.wav','tba_s':V+'Brass/Tuba/stac/*.wav','tba_l':V+'Brass/Tuba/sus/*.wav','hrn_s':V+'Brass/F Horn/stac/*.wav','hrn_l':V+'Brass/F Horn/sus/*.wav',
'cl_s':V+'Woodwinds/Clarinet/stac/*.wav','cl_l':V+'Woodwinds/Clarinet/susLong/*.wav','bn_s':V+'Woodwinds/Bassoon/stac/*.wav','bn_l':V+'Woodwinds/Bassoon/vib/*.wav',
'cb':V+'Strings/Solo Contrabass/Pizz/*.wav','vns_l':V+'Strings/Violin Section/susVib/*.wav','vas_l':V+'Strings/Viola Section/susvib/*.wav','vcs_l':V+'Strings/Cello Section/susvib/*.wav','vapz':V+'Strings/Viola Section/pizz/*.wav','vcpz':V+'Strings/Cello Section/pizzT/*.wav',
'vib':C+'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*.wav','pno':ch+'Zithers/Grand Piano, Kawai/Sustains/*.wav','glk':C+'Idiophones/Struck Idiophones/Glockenspiel/*.wav','timp':C+'Membranophones/Struck Membranophones/Timpani 1/Hit/*.wav','timproll':C+'Membranophones/Struck Membranophones/Timpani 1/Roll/*.wav'}
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; out={}
for k,g in S.items():
    L=[]; fs=sorted(glob.glob(g.replace('[','[[]')))
    for f in fs:
        b=os.path.basename(f); m=re.search(r'(?:^|_)([A-G])(#?)(-?\d)(?=[_.])',b)
        nm=12*(int(m[3])+1)+N[m[1]]+(1 if m[2] else 0) if m else None
        x,sr=sf.read(f); x=x if x.ndim==1 else x.mean(1); e=np.abs(x); on=int(np.argmax(e>e.max()*0.08))
        seg=x[on+int(.03*sr):on+int(sr*1.3)]; lo=30 if k[:2] in('cb','tb','bn','vc','pn','gt','ha','ti','hr','br') else 60
        d=None
        if len(seg)>sr*.12:
            p=parselmouth.Sound(seg,sr).to_pitch(0.01,lo,4500 if k[:3] in('pic','glk','sop') else 1800).selected_array['frequency']; p=p[p>0]
            if len(p)>5: d=69+12*np.log2(np.median(p)/440)
        v=re.search(r'_(v|vl)(\d+)',b); L.append(dict(f=f,name=nm,meas=d,vel=int(v[2]) if v else 0,peak=float(e.max()),dur=len(x)/sr))
    # 八度约定：取 (实测-标称) 的中位整数八度
    ds=[l['meas']-l['name'] for l in L if l['meas'] and l['name'] is not None]
    o=12*round(np.median(ds)/12) if ds else 0
    for l in L:
        if l['name'] is None: l['midi']=l['meas']; continue
        l['midi']=l['name']+o; dv=(l['meas']-l['midi']) if l['meas'] else 0
        l['cents']=dv if abs(dv)<.6 else 0
        l['midi']+=l['cents']
    L=[l for l in L if l['midi']]
    out[k]=L; bad=[(os.path.basename(l['f'])[-22:],round(l['meas']-l['name']-o,1)) for l in L if l['name'] is not None and l['meas'] and abs(l['meas']-l['name']-o)>.6]
    print(k,len(L),'范围',round(min(l['midi'] for l in L)),round(max(l['midi'] for l in L)),'八度',o,'力度',sorted(set(l['vel'] for l in L)),'音准偏差中位',round(np.median(np.abs([l.get('cents',0) for l in L]))*100),'分 异常',bad[:4],flush=True)
json.dump(out,open(LIB+'/idx.json','w'))
