#!/bin/bash
# 下载模型（约 17G）、乐器采样和 CC0 音效索引到 AUDIO_LIB（默认 films/audio/_lib）。单条音效用 fsd_get.py 编号… 再取
set -e; L=${AUDIO_LIB:-$(cd "$(dirname "$0")" && pwd)/_lib}; mkdir -p "$L"/{models,dl/git,dl/fsdmeta,dl/freepats}; H=${HF:-hf}
$H download openbmb/VoxCPM2 --local-dir "$L"/models/voxcpm2
$H download csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17 --include "model.int8.onnx" --include "tokens.txt" --local-dir "$L"/models/sensevoice
$H download csukuangfj/sherpa-onnx-paraformer-zh-2024-03-09 --include "model.int8.onnx" --include "tokens.txt" --local-dir "$L"/models/paraformer
$H download csukuangfj/sherpa-onnx-whisper-turbo --include "*int8*" --include "*tokens.txt" --local-dir "$L"/models/whisper
$H download prj-beatrice/utmos22-torch-native --local-dir "$L"/models/utmos
$H download OpenMOSS-Team/MOSS-Audio-4B-Instruct --local-dir "$L"/models/moss_audio
git clone --depth 1 https://github.com/OpenMOSS/MOSS-Audio "$L"/dl/mossrepo
curl -sSL --create-dirs -o "$L"/models/spk/campplus.onnx https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx
cd "$L/dl/fsdmeta"; for f in metadata ground_truth; do curl -sSLO https://zenodo.org/records/4060432/files/FSD50K.$f.zip; unzip -qo FSD50K.$f.zip; done
cd "$L/dl/freepats"; curl -sSLO https://freepats.zenvoid.org/Guitar/SpanishClassicalGuitar/SpanishClassicalGuitar-SFZ-20190618.7z; 7z x -y *.7z >/dev/null
cd "$L/dl/git"; for r in VSCO-2-CE:vsco VCSL:vcsl; do [ -d ${r#*:} ] || git clone --depth 1 --filter=blob:none --sparse https://github.com/sgossner/${r%:*} ${r#*:}; done
git -C vsco sparse-checkout set --no-cone '/README.md' '/LICENSE*' '/Woodwinds/Piccolo/' '/Woodwinds/Flute/susNV/' '/Woodwinds/Flute/stac/' '/Woodwinds/Flute/susvib/' '/Woodwinds/Bassoon/' '/Woodwinds/Clarinet/' '/Brass/Trumpet/stac/' '/Brass/Trumpet/sus/' '/Brass/Trumpet/susvib/' '/Brass/Tenor Trombone/' '/Brass/Tuba/' '/Brass/F Horn/' '/Strings/Solo Contrabass/Pizz/' '/Strings/Solo Contrabass/SusNV/' '/Strings/Cello Section/susvib/' '/Strings/Cello Section/pizzT/' '/Strings/Viola Section/susvib/' '/Strings/Viola Section/pizz/' '/Strings/Violin Section/susVib/' '/Percussion/Glock/'
git -C vcsl sparse-checkout set --no-cone '/README.md' '/LICENSE*' '/Chordophones/Composite Chordophones/' '/Chordophones/Zithers/Harpsichord, English/Sustains/' '/Chordophones/Zithers/Grand Piano, Kawai/Sustains/' '/Aerophones/Edge-blown Aerophones/Baroque*/' '/Membranophones/Struck Membranophones/Bass Drum*/' '/Membranophones/Struck Membranophones/Snare*/' '/Membranophones/Struck Membranophones/Legacy*/' '/Membranophones/Struck Membranophones/Frame Drum/' '/Membranophones/Struck Membranophones/Timpani 1/' '/Membranophones/Struck Membranophones/Cong*/' '/Idiophones/Struck Idiophones/Clash*/' '/Idiophones/Struck Idiophones/Suspended*/' '/Idiophones/Struck Idiophones/Hi-Hat*/' '/Idiophones/Struck Idiophones/Vibraphone/' '/Idiophones/Struck Idiophones/Woodblock/' '/Idiophones/Struck Idiophones/Triangles/' '/Idiophones/Struck Idiophones/Shaker*/' '/Idiophones/Struck Idiophones/Anvil/' '/Idiophones/Struck Idiophones/Gong*/' '/Idiophones/Struck Idiophones/Cowbells/' '/Idiophones/Struck Idiophones/Claps/' '/Idiophones/Struck Idiophones/Glock*/' '/Idiophones/Struck Idiophones/Brake*/'
for r in vsco vcsl; do git -C $r checkout -q; done
echo 完成
