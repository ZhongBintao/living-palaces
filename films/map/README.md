# 地图科普短片

卫星地图带路、穿插实景的竖屏短片用。只是工具箱，题目、文案、分镜每条重新写。先看 `caspian.mp4`：15 秒小样，无声，作者认可的风格。

需要 Python、ffmpeg、Noto Sans CJK 字体，以及 `pip install numpy opencv-python Pillow sherpa-onnx soundfile`。

| 文件 | 用途 |
| --- | --- |
| `film.py` | 小样全部代码：镜头、动态模糊、发光轮廓、染色、数字、字幕 |
| `get.sh`、`prep.py` | 下载并拼好 NASA 底图 |
| `fetch.py` | 城市近景：瑞士官方航拍，全世界的河、桥、街道、房屋 |
| `footage.py` | 在 Wikimedia Commons 搜照片和视频，下载并记来源 |
| `voice.py` | 中文旁白和时间轴，模型从 GitHub 下载 |
| `city/blocks.py` | 街道和立体楼块的几种画法 |

```bash
bash get.sh && python3 prep.py          # 小样底图
python3 film.py s 3.6 9.4               # 抽帧，看 still.png
bash run.sh                             # 渲小样，双核约 5 分钟
REG=0,20,40,55 python3 prep.py          # 换地区：西,东,南,北
python3 voice.py 文案.txt 旁白          # 一段一行；声音 3 到 57 女声，58 到 102 男声
```

- `fetch.py`、`footage.py` 只用本地假数据测过，没有连过真网站，遇到问题直接改。
- NASA 图每度 240 像素，拉到城市会糊，近景用 `fetch.py`。它是冬季版，阿尔卑斯有雪。
- 国界、争议地区发布前要核对。
- `data/`、模型、素材、成片都不提交。
