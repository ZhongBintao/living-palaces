"""用第三套识别（Whisper）把整条旁白再读一遍"""
import sherpa_onnx,json,warnings; warnings.filterwarnings('ignore'); from dsp import *; import librosa; from takes_score import norm
W=LIB+'/models/whisper/turbo-'; r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W+'encoder.int8.onnx',decoder=W+'decoder.int8.onnx',tokens=W+'tokens.txt',language='zh',num_threads=3)
T=json.load(open(TLF)); y=librosa.resample(load(A+'/dialog.wav').astype(np.float32),orig_sr=SR,target_sr=16000)
for l in T['lines']:
    s=r.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4800,np.float32),y[int((l['start']-.1)*16000):int((l['end']+.1)*16000)],np.zeros(8000,np.float32)]); r.decode_stream(s); print(l['id'],'OK' if norm(s.result.text)==norm(l['text']) else '≠',s.result.text,flush=True)
