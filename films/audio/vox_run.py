"""用 VoxCPM2 批量合成：vox_run.py 任务单.json 输出目录。已有的文件自动跳过，断了重跑就接着做
任务单 [{name,text,style,ref,ref_text,seeds,cfg,steps,max_len}]，由 FILM/audio/voice.py 生成"""
from paths import *
import sys,time,json,torch,soundfile as sf,os,numpy as np
torch.set_num_threads(int(os.environ.get('NT','4')))
if not hasattr(torch.jit,"script"): torch.jit.script=lambda f=None,**k:(f if f is not None else (lambda g:g))
from voxcpm import VoxCPM
m=VoxCPM.from_pretrained(LIB+"/models/voxcpm2",load_denoiser=False,optimize=False)
jobs=json.load(open(sys.argv[1])); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
for j in jobs:
    for s in j['seeds']:
        f=f"{out}/{j['name']}_{s:02d}.wav"
        if os.path.exists(f): continue
        t=time.time(); torch.manual_seed(s); np.random.seed(s)
        kw={}
        if j.get('ref'):
            kw['reference_wav_path']=j['ref']
            if j.get('ref_text'): kw['prompt_wav_path']=j['ref']; kw['prompt_text']=j['ref_text']
        txt=(f"({j['style']})" if j.get('style') else '')+j['text']
        try:
            w=m.generate(text=txt,cfg_value=j.get('cfg',2.0),inference_timesteps=j.get('steps',12),max_len=j.get('max_len',90),retry_badcase=False,**kw)
        except Exception as e: print('ERR',f,e,flush=True); continue
        sf.write(f,w,48000,subtype='PCM_24'); print('OK',os.path.basename(f),round(len(w)/48000,2),round(time.time()-t,1),flush=True)
