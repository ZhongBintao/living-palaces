"""独立复核：(1) 成品里主要音效的能量突增点 vs 画面点；(2) 限幅对旁白的影响；(3) 两套识别逐字回读成品"""
from common import *; from dsp import *; import sys,re
F_=sf.read(A+'/mix/final.wav')[0]; X=sf.read(A+'/mix/sfx.wav')[0]; D=sf.read(A+'/mix/dialog.wav')[0]
O=json.load(open(A+'/sfx/used.json'))['onsets']; res=[]
for n,t,_ in O:                                                 # 谱通量法（与对齐时用的能量法不同）
    a=int((t-.09)*SR); x=X[a:a+int(.18*SR)].mean(1); S=np.abs(ss.stft(x,SR,nperseg=256,noverlap=208)[2]); L=np.log(S+S.max()*.01); fl=np.maximum(0,L[:,3:]-L[:,:-3]).sum(0)
    k=np.arange(len(fl))*48/SR-.09; res.append((n,(k[np.argmax(fl)]+.0015)*1000))
print('谱通量起音误差 ms:',' '.join(f'{n}{e:+.0f}' for n,e in res)); print('>1帧:',[(n,round(e)) for n,e in res if abs(e)>33.4],'共',len(res))
import sherpa_onnx,librosa
sv=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=LIB+'/models/sensevoice/model.int8.onnx',tokens=LIB+'/models/sensevoice/tokens.txt',num_threads=2,language='zh',use_itn=False)
pf=sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=LIB+'/models/paraformer/model.int8.onnx',tokens=LIB+'/models/paraformer/tokens.txt',num_threads=2)
def asr(r,x): s=r.create_stream(); s.accept_waveform(16000,x.astype(np.float32)); r.decode_stream(s); return re.sub(r'[^\u4e00-\u9fff]','',s.result.text)
ph=lambda x:lp(hp(x,350,4),4000,4)
for l in T['lines']:
    a,b=int((l['start']-.3)*SR),int((l['end']+.3)*SR); ref=re.sub(r'[^\u4e00-\u9fff]','',''.join(s['text'] for s in l['subs']))
    for tag,x in(('成品',F_),('手机',ph(F_.mean(1)[:,None]))):
        y=librosa.resample(x[max(0,a):b].mean(1),orig_sr=SR,target_sr=16000)
        for m,r in(('SV',sv),('PF',pf)): h=asr(r,y); print(l['id'],tag,m,'✓' if h==ref else '✗ '+h+'  ≠ '+ref)
sp=[x for x in(asr(sv,librosa.resample(X[int(a*SR):int((a+6)*SR)].mean(1),orig_sr=SR,target_sr=16000)) for a in range(0,int(TOT)-5,6))]; print('只听音效轨，识别出的字:',sp)
