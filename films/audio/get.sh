#!/bin/bash
# 下载配音模型、识别模型和 CC0 音效索引（好几 GB）到 AUDIO_LIB（默认 films/audio/_lib）。单条音效用 fsd_get.py 编号… 再取
set -e; L=${AUDIO_LIB:-$(cd "$(dirname "$0")" && pwd)/_lib}; mkdir -p "$L"/{models,dl/fsdmeta}; H=${HF:-hf}
$H download openbmb/VoxCPM2 --local-dir "$L"/models/voxcpm2
$H download csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17 --include "model.int8.onnx" --include "tokens.txt" --local-dir "$L"/models/sensevoice
$H download csukuangfj/sherpa-onnx-paraformer-zh-2024-03-09 --include "model.int8.onnx" --include "tokens.txt" --local-dir "$L"/models/paraformer
$H download prj-beatrice/utmos22-torch-native --local-dir "$L"/models/utmos
curl -sSL --create-dirs -o "$L"/models/spk/campplus.onnx https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx
cd "$L/dl/fsdmeta"; for f in metadata ground_truth; do curl -sSLO https://zenodo.org/records/4060432/files/FSD50K.$f.zip; unzip -qo FSD50K.$f.zip; done
echo 完成
