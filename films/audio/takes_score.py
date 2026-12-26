"""候选打分：takes_score.py glob…，每条一行，结果缓存在 work/score.json。ok2 = 两套识别都读对；mos 自然度；sim 和标准声线像不像"""
import sys,os,glob,json,numpy as np; 
from paths import *; import qa,re,soundfile as sf,librosa,parselmouth
from script import L,han,VOICE
C=A+'/work/score.json'; D=json.load(open(C)) if os.path.exists(C) else {}
def e_of(f):
    x,sr=sf.read(f,dtype='float32'); return qa.emb(librosa.resample(x,orig_sr=sr,target_sr=16000))
REF=e_of(VOICE)
from pypinyin import lazy_pinyin,Style
norm=lambda t:' '.join(lazy_pinyin(han(t),style=Style.TONE3,neutral_tone_with_five=True))  # 按带调拼音比对, 同音字不算错
def times(f):
    x,sr=sf.read(f,dtype='float32'); y=librosa.resample(x,orig_sr=sr,target_sr=16000); r=qa.asr(qa.sv,np.r_[np.zeros(4800,np.float32),y,np.zeros(4800,np.float32)])
    return [(t,round(s-.3,2)) for t,s in zip(r.tokens,r.timestamps) if han(t)]
def pause_chars(t,p,tk):
    """每个停顿前面是哪个字 / 后面有没有标点"""
    T=[c for c in t]; out=[]; H=[(i,c) for i,c in enumerate(T) if han(c)]
    if len(tk)!=len(H): return [('?',round(float(d),2)) for _,d in p]
    for s,d in p:
        k=sum(1 for _,ts in tk if ts<s+d*.6)   # 停顿前字数
        k=max(1,min(k,len(H)-1)); between=''.join(T[H[k-1][0]+1:H[k][0]]); out.append((H[k-1][1]+(between or '~')+H[k][1],round(float(d),2)))
    return out
if __name__=='__main__':
    for f in sorted(sum([glob.glob(a) for a in sys.argv[1:]],[])):
        k=os.path.relpath(f,A)
        if k not in D:
            i=re.search(r'L\d\d',os.path.basename(f)).group(); d,e=qa.analyze(f); d['pauses']=[(float(a),float(b)) for a,b in d['pauses']]
            tk=times(f); d['tk']=tk; d['ok']=int(norm(d['sv'])==norm(L[i]))+int(norm(d['pf'])==norm(L[i])); d['sim']=round(float(e@REF),2); d['pc']=pause_chars(L[i],[(a+d['st'],b) for a,b in d['pauses'] if b>=.12],tk)
            d['cps']=round(len(han(L[i]))/d['speech'],2)
            x,sr=sf.read(f); p=parselmouth.Sound(x,sr).to_pitch(.01,60,450); v=p.selected_array['frequency']; q=v[v>0]; d['tailf']=round(float(np.median(q[-12:])/np.median(q)),2); d['sd']=round(float(np.std(12*np.log2(q/np.median(q)))),1)
            D[k]=d; json.dump(D,open(C,'w'),ensure_ascii=False,default=float)
        d=D[k]; print(k[5:-4],f"ok{d['ok']} {d['speech']}s cps{d['cps']} f0={d['f0']}{d['f0r']} sd{d['sd']} 尾{d['tailf']} mos{d['mos']} sim{d['sim']} n{d['noise']} clip{d['clip']} {d['emo'][2:-2]}",' '.join(a+str(b) for a,b in d['pc']),'' if d['ok']==2 else f"\n    SV {d['sv']}\n    PF {d['pf']}")
