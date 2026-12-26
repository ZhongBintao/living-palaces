"""听辨模型（MOSS-Audio）当“替身耳朵”：judge.py "问题" 文件…。只做质检，不能代替真人听"""
from paths import *
import sys,os,glob,torch,time
sys.path.insert(0,LIB+'/dl/mossrepo')
if not hasattr(torch.jit,"script"): torch.jit.script=lambda f=None,**k:(f if f is not None else (lambda g:g))
torch.set_num_threads(3)
import librosa,soundfile as sf
def load_audio(f,sample_rate):
    x,sr=sf.read(f,dtype='float32',always_2d=True); return librosa.resample(x.mean(1),orig_sr=sr,target_sr=sample_rate)
from src.modeling_moss_audio import MossAudioModel
from src.processing_moss_audio import MossAudioProcessor
P=LIB+'/models/moss_audio'
m=MossAudioModel.from_pretrained(P,dtype=torch.bfloat16,device_map='cpu',low_cpu_mem_usage=True).eval()
p=MossAudioProcessor.from_pretrained(P,enable_time_marker=False)
def ask(f,q,n=120):
    x=load_audio(f,sample_rate=p.config.mel_sr); i=p(text=q,audios=[x],return_tensors='pt'); i['audio_data']=i['audio_data'].to(torch.bfloat16)
    i['audio_input_mask']=i['input_ids']==p.audio_token_id
    with torch.no_grad(): g=m.generate(**i,max_new_tokens=n,do_sample=False,use_cache=True)
    return p.decode(g[0,i['input_ids'].shape[1]:],skip_special_tokens=True).strip().replace('\n',' ')
if __name__=='__main__':
    q=sys.argv[1]
    for f in sorted(sum([glob.glob(a) for a in sys.argv[2:]],[])):
        t=time.time(); print(os.path.basename(f),'|',ask(f,q),f'[{time.time()-t:.0f}s]',flush=True)
