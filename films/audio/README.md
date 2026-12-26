# audio：配音、配乐、音效、混音

全部可选。旋律、配器、声线每条片子重新定。脚本是从一条做完的片子里拆出来的，**拆成通用版以后没有从头完整跑过**，遇到小问题直接改。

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
`get.sh` 很大，只做配音就只留 VoxCPM2 和识别模型那几行。配乐先跑 `idx.py` 建采样索引，音效先跑 `fsd_index.py` 建 CC0 索引。`judge.py` 需要 transformers 4.57.1，另装一个环境。

## 步骤
把 `template/` 复制成 `影片/audio/`，设 `FILM=影片文件夹`，再设 `PYTHONPATH=audio`。路径见 `paths.py`。

1. **旁白**：`影片/audio/voice.py v1` 出任务单 → `vox_run.py 任务单 _audio/cand/v1` → `takes_score.py` 打分 → 选好写进 `takes.json` → `build.py --lock` 出旁白并**改写时间轴** → `verify_voice.py`、`whole.py` 回读。CPU 合成很慢，设 `NT=3 OMP_WAIT_POLICY=PASSIVE`。
2. **配乐**：自己写 `影片/audio/music.py`，`from band import *`，用 `play` `hit` `roll` `pad` `sec`，最后 `finish([各段响度])`。
3. **音效**：时间点写进 `cues.json`；`fs.py` 检索，`fsd_get.py 编号…` 下载；自己写 `影片/audio/sfx.py`，`from sfxkit import *`，用 `at` `bed` `cue`，最后 `finish({})`。
4. **混音**：`mix.py` → `check.py` → `verify_mix.py` → `licenses.py` 生成本片的授权清单。

## 可选的旁白女声
`voice_ref.flac` 是一段约 12 秒的合成样音，不想用就自己造一条。描述是：“三十多岁的女人，低沉柔和的嗓音，冷面，平铺直叙，不紧不慢，近距离说话，没有播音腔，普通话标准”，VoxCPM2，cfg 2.0，12 步，种子 3。样音原文：“这份档案一共三页。第一页写的是日期，第二页写的是人名，第三页是空白的。没有人解释过原因，我们只能照原样保存。”没有使用或克隆真人录音。

## 授权
| 用途 | 名称 | 许可 |
| --- | --- | --- |
| 配音 | [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | Apache-2.0 |
| 乐器采样 | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE)、[VCSL](https://github.com/sgossner/VCSL)、[FreePats 尼龙弦吉他](http://freepats.zenvoid.org/Guitar/acoustic-guitar.html) | CC0 1.0 |
| 音效 | [FSD50K](https://zenodo.org/records/4060432) | 数据集 CC BY 4.0，逐条许可不同；脚本只取标为 CC0 的 |
| 只做质检，不进成片 | SenseVoice、Paraformer、Whisper（sherpa-onnx 版）、CAM++、UTMOS22、MOSS-Audio | 各自许可 |

许可以数据集元数据为准，正式发布前可再到原网页核对。
