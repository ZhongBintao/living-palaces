"""素材总览：波形 + 频谱"""
import sys,os; from dsp import *; import librosa,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C=json.load(open(LIB+'/cc0.json')); out=sys.argv[1]; fs=sys.argv[2:]; n=len(fs); c=5; r=(n+c-1)//c
fig,ax=plt.subplots(r*2,c,figsize=(25,r*3.1),gridspec_kw=dict(height_ratios=[1,1.7]*r)); ax=ax.reshape(r*2,c)
for a in ax.flat: a.axis('off')
for i,f in enumerate(fs):
    f,_,o=f.partition('@'); o=float(o or 0); full=sf.info(f'{LIB}/dl/fsd/{f}.wav').duration; x=fsd(f,o,o+9); R,Q=i//c,i%c
    a=ax[R*2,Q]; a.axis('on'); a.plot(o+np.arange(len(x))/SR,x,lw=.4); a.set_xlim(o,o+len(x)/SR); a.set_title(f"{f} {C[f]['title'][:30]} {full:.1f}s",fontsize=9); a.tick_params(labelsize=6)
    S=20*np.log10(np.abs(librosa.stft(x.astype(np.float32),n_fft=1024,hop_length=256))+1e-5); a=ax[R*2+1,Q]; a.axis('on'); a.imshow(S,origin='lower',aspect='auto',extent=[o,o+len(x)/SR,0,SR/2000],vmin=S.max()-75,cmap='magma'); a.set_ylim(0,14); a.tick_params(labelsize=6)
plt.tight_layout(); plt.savefig(out,dpi=62)
