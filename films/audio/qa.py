"""一条录音的客观检查：两套语音识别、基频、停顿、自然度打分、声线向量"""
from paths import *
import sys,os,glob,json,numpy as np,soundfile as sf,librosa,sherpa_onnx,parselmouth,re
import torch; torch.set_num_threads(2)
if not hasattr(torch.jit,"script"): torch.jit.script=lambda f=None,**k:(f if f is not None else (lambda g:g))
sv=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=LIB+'/models/sensevoice/model.int8.onnx',tokens=LIB+'/models/sensevoice/tokens.txt',num_threads=2,language='zh',use_itn=False)
pf=sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=LIB+'/models/paraformer/model.int8.onnx',tokens=LIB+'/models/paraformer/tokens.txt',num_threads=2)
ex=sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=LIB+'/models/spk/campplus.onnx',num_threads=2))
_mos=None
def mos(x16):
    global _mos
    if _mos is None:
        from transformers import AutoModel
        _mos=AutoModel.from_pretrained(LIB+'/models/utmos',trust_remote_code=True).eval()
    with torch.inference_mode(): return float(_mos(torch.from_numpy(x16),sampling_rate=16000).scores[0])
def asr(r,x):
    s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); return s.result
def emb(x):
    s=ex.create_stream(); s.accept_waveform(16000,x); s.input_finished(); v=np.array(ex.compute(s)); return v/np.linalg.norm(v)
clean=lambda t: re.sub(r'[^\u4e00-\u9fff]','',t)
def analyze(f,domos=True):
    x,sr=sf.read(f,dtype='float32'); x=x.mean(1) if x.ndim>1 else x
    y=librosa.resample(x,orig_sr=sr,target_sr=16000); pad=np.zeros(6400,np.float32); yp=np.concatenate([pad,y,pad])
    a=asr(sv,yp); b=asr(pf,yp)
    r=librosa.feature.rms(y=y,frame_length=400,hop_length=160)[0]; db=20*np.log10(r+1e-7); thr=max(db.max()-35,-60); v=np.where(db>thr)[0]
    st,en=v[0]*.01,v[-1]*.01+.01
    # 内部停顿
    g=[];last=v[0]
    for i in v[1:]:
        if i-last>8: g.append((round(last*.01-st,2),round((i-last)*.01,2)))
        last=i
    p=parselmouth.Sound(y.astype(float),16000).to_pitch(0.01,60,500).selected_array['frequency']; p=p[p>0]
    return dict(f=os.path.basename(f),sv=a.text,emo=getattr(a,'emotion',''),ev=getattr(a,'event',''),pf=b.text,dur=round(len(x)/sr,2),st=round(st,2),en=round(en,2),speech=round(en-st,2),pauses=g,
      f0=round(float(np.median(p))) if len(p) else 0,f0r=[round(float(np.percentile(p,q))) for q in(5,95)] if len(p) else [],voiced=round(len(p)*.01/(en-st),2),peak=round(float(np.abs(x).max()),2),clip=int((np.abs(x)>.999).sum()),
      tail=round(float(db[-3:].max()-db.max()),1),noise=round(float(np.percentile(db,3)-db.max()),1),mos=round(mos(y),2) if domos else None),emb(y)
if __name__=='__main__':
    fs=sorted(sum([glob.glob(a) for a in sys.argv[1:]],[])); E=[]
    for f in fs:
        d,e=analyze(f); E.append((f,e))
        print(f"{d['f']:22s} {d['speech']:5.2f}s f0={d['f0']}{d['f0r']} v={d['voiced']} mos={d['mos']} n={d['noise']} tail={d['tail']} clip={d['clip']} {d['emo']} p={d['pauses']}\n     SV {d['sv']}\n     PF {d['pf']}",flush=True)
