"""成品核对: dialog.wav 按 timeline 逐条字幕回读(双ASR, 带调拼音) + 边界能量 + 噪声/削波/爆音"""
import json,sys,warnings; warnings.filterwarnings('ignore'); from build import *; import qa,librosa; from takes_score import norm
T=json.load(open(TLF)); x=load(A+'/dialog.wav'); y=librosa.resample(x.astype(np.float32),orig_sr=SR,target_sr=16000); assert abs(len(x)/SR-T['total'])<1e-3
z=np.zeros(4800,np.float32); ref=np.percentile(np.abs(x[np.abs(x)>1e-3]),99)
def rd(a,b):
    s=np.r_[z,y[max(0,int((a-.04)*16000)):int((b+.05)*16000)],z]; return [qa.asr(r,s).text for r in(qa.sv,qa.pf)]
for l in T['lines']:
    r=rd(l['start'],l['end']); print(l['id'],['OK' if norm(q)==norm(l['text']) else q for q in r],'整段','| 平均响度',round(pyln.Meter(SR,block_size=.4).integrated_loudness(x[int(l['start']*SR):int(l['end']*SR)]),1))
    for s in l['subs']:
        t=s['text']; r=rd(s['start'],s['end']); rm=lambda a,b:20*np.log10(np.sqrt(np.mean(x[max(0,int(a*SR)):int(b*SR)]**2))+1e-6)
        print('   ',['OK' if norm(q)==norm(t) else q for q in r],t.replace('\n','/'),'| 起点前/后 dB',round(rm(s['start']-.06,s['start']-.01)),round(rm(s['start'],s['start']+.06)),'止点前/后',round(rm(s['end']-.06,s['end'])),round(rm(s['end']+.02,s['end']+.08)))
d=np.abs(np.diff(x)); print('最大样点跳变',round(d.max(),3),'削波',int((np.abs(x)>.99).sum()),'真峰',round(20*np.log10(np.abs(ss.resample_poly(x,4,1)).max()),2),'帧对齐',all(abs(q['start']*30-round(q['start']*30))<.01 for q in T['shots']),len(T['shots']),'个镜头')
