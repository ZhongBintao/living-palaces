"""素材里有没有可辨认的说话声：SenseVoice 事件标签 + 识别文字"""
import sys,glob,os; from dsp import *; import sherpa_onnx,librosa
M=LIB+'/models/sensevoice/'; r=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=M+'model.int8.onnx',tokens=M+'tokens.txt',num_threads=2,language='auto')
for f in sys.argv[1:] or sorted(glob.glob(LIB+'/dl/fsd/*.wav')):
    x=load(f,0,60).astype(np.float32); y=librosa.resample(x,orig_sr=SR,target_sr=16000); y=y/max(1e-6,np.abs(y).max())*.6; o=[]
    for k in range(0,len(y),16000*15):
        z=y[k:k+16000*15]
        if len(z)<1600: continue
        s=r.create_stream(); s.accept_waveform(16000,z); r.decode_stream(s); q=s.result; o.append(f"{q.event.strip('<|>')}:{q.text}")
    print(os.path.basename(f)[:-4],' | '.join(o),flush=True)
