"""把 make.js 出的原始画面拼成三张参考图：python3 style/compose.py 原始画面前缀 中文字体文件。在 films/ 里跑"""
import sys
from PIL import Image, ImageDraw, ImageFont
pre, font = sys.argv[1:3]; PAPER = '#f1e7d0'; INK = '#38271d'
im = {k: Image.open(pre + k + '.png').convert('RGB') for k in ('PEOPLE', 'DAY', 'DUSK', 'NIGHT', 'RAIN')}
def tag(o, x, y, s, size=40):
    d = ImageDraw.Draw(o); f = ImageFont.truetype(font, size); a = d.textbbox((0, 0), s, font=f)
    d.rounded_rectangle([x, y, x + a[2] + size * .9, y + size * 1.55], size * .3, fill=PAPER, outline=INK, width=3); d.text((x + size * .45, y + size * .22), s, font=f, fill=INK)
def crop(k, x, y, w, W, H=None): H = H or W; return im[k].crop((x, y, x + w, y + round(w * H / W))).resize((W, H), Image.LANCZOS)
# 人物近景：左边整张，右边三处放大
G = 20; S = 627; o = Image.new('RGB', (1080 + G + S, 1920), PAPER); o.paste(im['PEOPLE'].resize((1080, 1920), Image.LANCZOS), (0, 0))
for i, (x, y, w, s) in enumerate([(620, 1560, 640, '握：四指绕过去'), (1130, 1640, 800, '脸型、年龄拉开'), (790, 2460, 640, '托：手在东西下面')]): o.paste(crop('PEOPLE', x, y, w, S), (1080 + G, i * (S + G) - (i == 2))); tag(o, 1080 + G + 16, i * (S + G) + 16, s, 30)
o.save('style/people.jpg', quality=90)
# 四种光线
W, H = 720, 1280; o = Image.new('RGB', (W * 4 + G * 3, H), PAPER)
for i, (k, s) in enumerate([('DAY', '白天'), ('DUSK', '黄昏'), ('NIGHT', '夜晚'), ('RAIN', '阴雨')]): o.paste(im[k].resize((W, H), Image.LANCZOS), (i * (W + G), 0)); tag(o, i * (W + G) + 18, 18, s)
o.save('style/light.jpg', quality=90)
# 笔法放大
W = 660; L = [('PEOPLE', 300, 1620, 520, '墨线：有粗有细，略微出头'), ('PEOPLE', 1480, 2560, 620, '排线：顺着形体转'), ('DAY', 1180, 1560, 560, '房子：边缘积色，侧面压暗'), ('DAY', 200, 700, 560, '树叶：一团压一团，亮面朝左上'),
     ('DUSK', 880, 2760, 560, '水：断开的短横线'), ('PEOPLE', 30, 3280, 560, '木头：木纹断续，端面加深'), ('DAY', 820, 2060, 620, '石头：只挑一部分画砖缝'), ('DAY', 880, 130, 860, '云：上沿起伏，底下一层冷色')]
o = Image.new('RGB', (W * 4 + G * 3, W * 2 + G), PAPER)
for i, (k, x, y, w, s) in enumerate(L): X, Y = i % 4 * (W + G), i // 4 * (W + G); o.paste(crop(k, x, y, w, W), (X, Y)); tag(o, X + 16, Y + 16, s, 32)
o.save('style/strokes.jpg', quality=90)
