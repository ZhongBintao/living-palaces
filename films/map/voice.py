# 旁白：把文案逐段念出来，并给出每段的起止时间。模型从 GitHub 下载，不用别的网站。
# 用法：python3 voice.py 文案.txt 输出目录 [声音编号=3] [语速=1.2] [段间停顿秒=0.35]
# 文案一段一行。声音编号：3 到 57 是女声，58 到 102 是男声。
import sys, os, json, subprocess, numpy as np, sherpa_onnx, soundfile as sf
src, out = sys.argv[1:3]; sid = int((sys.argv[3:] or [3])[0]); sp = float((sys.argv[4:] or [1.2])[0]); gap = float((sys.argv[5:] or [.35])[0])
N = 'kokoro-multi-lang-v1_1'; root = os.environ.get('TTS_DIR', os.path.expanduser('~/tts')); d = f'{root}/{N}'
if not os.path.exists(f'{d}/model.onnx'):
    os.makedirs(root, exist_ok=True)
    u = f'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{N}.tar.bz2'
    subprocess.run(['curl', '-fL', '--retry', '3', '-o', f'{root}/m.tar.bz2', u], check=True)
    subprocess.run(['tar', 'xjf', f'{root}/m.tar.bz2', '-C', root], check=True)
K = sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt',
    data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict', lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt')
T = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=K, num_threads=os.cpu_count()),
    rule_fsts=f'{d}/date-zh.fst,{d}/number-zh.fst', max_num_sentences=1))
os.makedirs(out, exist_ok=True); t = 0; tl = []; parts = []
for i, s in enumerate(filter(None, map(str.strip, open(src, encoding='utf-8'))), 1):
    a = T.generate(s, sid=sid, speed=sp); x = np.array(a.samples, np.float32); r = a.sample_rate
    on = np.where(abs(x) > .01)[0]; x = x[max(0, on[0] - r // 20):on[-1] + r // 8]   # 去掉头尾空白
    sf.write(f'{out}/{i:02d}.wav', x, r); L = len(x) / r
    tl.append(dict(段=i, 起=round(t, 2), 止=round(t + L, 2), 文=s)); t += L + gap; parts += [x, np.zeros(int(gap * r), np.float32)]
sf.write(f'{out}/旁白.wav', np.concatenate(parts), r); json.dump(tl, open(f'{out}/时间轴.json', 'w'), ensure_ascii=False, indent=1)
print(f'共 {t:.1f} 秒'); [print(x['段'], x['起'], x['止']) for x in tl]
