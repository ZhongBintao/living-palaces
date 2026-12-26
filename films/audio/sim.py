"""几条录音是不是同一个人：谐噪比、抖动、共振峰，最后打印声线相似度矩阵。每段定稿后拿全部段落比一次"""
from paths import *
import sys,os; 
import qa,soundfile as sf,librosa,numpy as np,parselmouth
E=[];n=[]
for f in sys.argv[1:]:
    x,sr=sf.read(f,dtype='float32'); y=librosa.resample(x,orig_sr=sr,target_sr=16000); E.append(qa.emb(y)); n.append(os.path.basename(f)[:-4])
    s=parselmouth.Sound(x.astype(float),sr); h=s.to_harmonicity(); v=h.values[h.values>-100]; p=parselmouth.praat.call(s,"To PointProcess (periodic, cc)",60,400); j=parselmouth.praat.call(p,"Get jitter (local)",0,0,.0001,.02,1.3)
    fm=s.to_formant_burg(maximum_formant=5000); F=[np.nanmedian([fm.get_value_at_time(k,t) for t in np.arange(.1,s.duration-.1,.02)]) for k in(1,2,3,4)]
    print(n[-1],'HNR',round(float(np.mean(v)),1),'jit',round(j*100,2),'F',[int(q) for q in F])
E=np.array(E); print(np.round(E@E.T,2))
