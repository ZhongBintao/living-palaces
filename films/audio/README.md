# 配音和混音

全部可选。脚本改成通用版后**没有完整跑过**，`get.sh` 也没试过，遇到问题直接改。配乐自己做，存成 `影片/audio/music.wav`。

## 准备
```bash
uv venv --python 3.11 venv && . venv/bin/activate && uv pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
```
```bash
uv pip install "voxcpm>=2.0.3" sherpa-onnx praat-parselmouth pyloudnorm pypinyin accelerate librosa pyroomacoustics
```
```bash
bash audio/get.sh
```

## 步骤
把 `template/` 复制成 `影片/audio/`，设好 `FILM=影片文件夹`、`PYTHONPATH=audio`。

1. **旁白**：`影片/audio/voice.py v1` 出任务单 → `vox_run.py` 合成（很慢，设 `NT=3 OMP_WAIT_POLICY=PASSIVE`）→ `takes_score.py` 打分 → 选好写进 `takes.json` → `build.py --lock`，会改写时间轴 → `verify_voice.py` 查错字。
2. **音效**：时间点写进 `cues.json`；先跑 `fsd_index.py`，再用 `fs.py` 检索、`fsd_get.py` 下载；自己写 `sfx.py`，`from sfxkit import *`，用 `at`、`bed`、`cue`，最后 `finish({})`。
3. **混音**：`mix.py` → `check.py` → `licenses.py`。

## 可选的旁白女声
`voice_ref.flac` 是合成样音，没有使用真人录音。描述：“三十多岁的女人，低沉柔和的嗓音，冷面，平铺直叙，不紧不慢，近距离说话，没有播音腔，普通话标准”。VoxCPM2，cfg 2.0，12 步，种子 3。

## 授权
- 配音：[VoxCPM2](https://huggingface.co/openbmb/VoxCPM2)，Apache-2.0。
- 音效：[FSD50K](https://zenodo.org/records/4060432)，只取逐条标为 CC0 的录音，发布前再到原网页核对。
- SenseVoice、Paraformer、CAM++、UTMOS22 只用来质检，不进成片。
