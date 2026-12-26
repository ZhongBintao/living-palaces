"""选定录音 → 后期 → dialog/L??.wav + dialog.wav + 时间轴（会覆盖 film.json 指的那个文件）
FILM/audio/takes.json: {"L07":{"src":"cand/v1/L07_01.wav","gaps":{"住":1.1},"prelude":0.5}}  gaps: 某字之后的停顿改为多少秒"""
import sys,json; from dsp import *
import pyloudnorm as pyln, warnings; warnings.filterwarnings('ignore')
from script import L,S,SH,AT,han
C=json.load(open(FILM+'/audio/takes.json')); LOCK='--lock' in sys.argv
def env(x,w=.012): n=int(w*SR); r=np.sqrt(ss.fftconvolve(x**2,np.hanning(n)/np.hanning(n).sum(),'same').clip(1e-14)); return 20*np.log10(r/np.percentile(r,99))
def silences(x,thr=-34,mn=.09):
    q=(env(x)<thr).astype(int); d=np.diff(np.r_[0,q,0]); return [(a,b) for a,b in zip(np.where(d==1)[0],np.where(d==-1)[0]) if b-a>mn*SR]
def chars(x,i):
    import takes_score as score; f=A+'/work/_t.wav'; sf.write(f,x,SR); tk=score.times(f); h=han(L[i]); return [(a,t) for a,(_,t) in zip(h,tk)] if len(h)==len(tk) else tk
def build(i,c):
    x=load(A+'/'+c['src']); x=x[int(c.get('a',0)*SR):int(c['b']*SR) if 'b' in c else None]
    d=env(x); v=np.where(d>-40)[0]; x=x[max(0,v[0]-int(.03*SR)):v[-1]+int(.08*SR)]
    for ch,n in c.get('gaps',{}).items():      # 在静段中央增删, 增补用该静段自身的底噪镜像
        tk=chars(x,i); k=[j for j,(t,_) in enumerate(tk) if ''.join(q for q,_ in tk[max(0,j+1-len(ch)):j+1])==ch][0]
        t0,t1=tk[k][1],tk[k+1][1]+.12; G=[(a,b) for a,b in silences(x) if a/SR<t1 and b/SR>t0]; a,b=max(G,key=lambda g:g[1]-g[0]); D=int(n*SR)-(b-a); m=(a+b)//2; q=int(.03*SR); w=np.linspace(0,1,q)
        if D<0: h=-D//2; l,r=m-h,m+h; x=np.r_[x[:l-q//2],x[l-q//2:l-q//2+q]*(1-w)+x[r-q//2:r-q//2+q]*w,x[r-q//2+q:]]
        elif D>0:
            u=x[a+int(.03*SR):b-int(.03*SR)]; y=np.concatenate([u if z%2 else u[::-1] for z in range(D//len(u)+3)])[:D+q]; x=np.r_[x[:m-q],x[m-q:m]*(1-w)+y[:q]*w,y[q:D],y[D:D+q]*(1-w)+x[m:m+q]*w,x[m+q:]] if len(y)>=D+q else x
        print(i,ch,'停顿',round((b-a)/SR,2),'→',n)
    if c.get('semi'):
        import parselmouth; from parselmouth.praat import call
        m=call(parselmouth.Sound(x,SR),'To Manipulation',.01,60,450); t=call(m,'Extract pitch tier'); call(t,'Shift frequencies',0,99,c['semi'],'semitones'); call([t,m],'Replace pitch tier'); x=call(m,'Get resynthesis (overlap-add)').values[0]
    if c.get('tempo'):
        import subprocess; sf.write(A+'/work/_r.wav',x,SR,subtype='FLOAT'); subprocess.run(['ffmpeg','-v','error','-y','-i',A+'/work/_r.wav','-af',f"rubberband=tempo={c['tempo']}:formant=preserved",'-c:a','pcm_f32le',A+'/work/_r2.wav'],check=True); x=load(A+'/work/_r2.wav')
    x=hp(x,70)
    g=np.clip((env(x,.03)+36)*.8,-14,0); x=x*10**(ss.fftconvolve(g,np.hanning(2400)/np.hanning(2400).sum(),'same')/20)   # 停顿里轻扩展, 最多 -14dB
    x=comp(norm(x,-6),-20,2.,.008,.12); hi=hp(x,6200,2); x=x-hi+comp(hi,-34,2.5,.001,.03)
    for f,gg,q in c.get('eq',[]): x=peq(x,f,gg,q)
    x=fade(x,.008,.05); x=x*db(-20-pyln.Meter(SR,block_size=.4).integrated_loudness(x))
    pk=np.abs(ss.resample_poly(x,4,1)).max()
    if pk>db(-3): x=x*db(-3)/pk if pk<db(-1.5) else np.tanh(x/pk*1.3)/np.tanh(1.3)*db(-3)
    if 'split' in c:      # {"字": 其后一句在本段第几秒开口}: 中间换成纯静音
        for ch,at in c['split'].items():
            tk=chars(x,i); k=[j for j,(t,_) in enumerate(tk) if t==ch][0]; G=[g for g in silences(x,-27) if g[0]/SR<tk[k+1][1]+.05 and g[1]/SR>tk[k][1]+.05]; a,b=G[0][0],G[-1][1]
            l=fade(x[:a+int(.06*SR)],0,.05); r=fade(x[b-int(.04*SR):],.03,0); z=int((at-c.get('at',.5))*SR)-int(.04*SR)-len(l); x=np.r_[l,np.zeros(z),r]
    sf.write(f'{A}/dialog/{i}.wav',x,SR,subtype='PCM_24'); return x
def subs(i,x):
    tk=chars(x,i); G=silences(x,-30); H=han(L[i]); assert len(tk)==len(H),(i,len(tk),''.join(t for t,_ in tk)); e=env(x); v=np.where(e>-34)[0]; out=[]; k=0; P=[]
    for c in S[i].split('|'):
        n=len(han(c)); P.append((c.rstrip('，。').replace('/','\n'),k,k+n)); k+=n
    b=v[0]/SR
    for j,(t,k0,k1) in enumerate(P):
        if k1==len(H): en=v[-1]/SR; nx=None
        else:
            t0,t1=tk[k1-1][1],tk[k1][1]+.12; g=[(a/SR,z/SR) for a,z in G if a/SR<t1 and z/SR>t0+.02]
            if g: en,nx=max(g,key=lambda q:q[1]-q[0])
            else: en=nx=tk[k1][1]-.03; print('  无停顿处断条',i,t.replace('\n','/'))
        out.append([t,b,en]); b=nx
    return out
if __name__=='__main__':
    X={i:build(i,C[i]) for i in L}; sd=dict(SH); sd.update(C.get('shots',{})); f=lambda t:round(t*30)/30; t=0; shots=[]; F=0
    for i,_ in SH: n=round(sd[i]*30); shots.append(dict(id=i,start=round(F/30,4),end=round((F+n)/30,4))); F+=n
    st={s['id']:s['start'] for s in shots}; tot=F/30; en=[st[AT[i]] for i in L][1:]+[tot]
    B=np.zeros(int(round(tot*SR))); LN=[]
    for i in L:
        a=st[AT[i]]+C[i].get('at',.5); sb=subs(i,X[i]); n=int(round(a*SR)); B[n:n+len(X[i])]+=X[i]
        LN.append(dict(id=i,text=L[i],start=round(a+sb[0][1],3),end=round(a+sb[-1][2],3),wav=f'dialog/{i}.wav',wav_at=round(a,4),subs=[dict(text=q,start=round(a+b,3),end=round(a+e,3)) for q,b,e in sb]))
    sf.write(A+'/dialog.wav',B,SR,subtype='PCM_24'); json.dump(dict(fps=30,total=round(tot,4),locked=LOCK,shots=shots,lines=LN),open(TLF,'w'),ensure_ascii=False,indent=1)
    print('总长',tot,'帧',F,'LUFS',round(pyln.Meter(SR).integrated_loudness(B),1),'峰',round(20*np.log10(np.abs(B).max()),1))
    for k,l in enumerate(LN):
        print(l['id'],l['start'],'-',l['end'],f"句长{l['end']-l['start']:.2f} 段尾留白{en[k]-l['end']:.2f}")
        for q in l['subs']: m=[s['id'] for s in shots if s['start']<q['end'] and s['end']>q['start']]; print('    ',q['start'],q['end'],q['text'].replace('\n','/'),m)
