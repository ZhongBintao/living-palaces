"""把 make.js 出的原始画面拼成五张参考图：python3 style/compose.py 原始画面前缀 中文字体文件。在 films/ 里跑"""
import sys
from PIL import Image, ImageDraw, ImageFont
pre, font = sys.argv[1:3]; PAPER = '#f1e7d0'; INK = '#38271d'
im = {k: Image.open(pre + k + '.png').convert('RGB') for k in 'PEOPLE DAY DUSK NIGHT RAIN WIDE ROOM MID CLOSE ACT@0 ACT@.35 ACT@.8 ACT@1.05 ACT@1.65 TRAIL PUSH@0 PUSH@1 PUSH@2 MARK'.split()}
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
def cap(o, x, y, a, b, s1, s2):  # 说明写在画面外面，不挡头和脚
    d = ImageDraw.Draw(o); d.text((x + 6, y), a, font=ImageFont.truetype(font, s1), fill=INK); d.text((x + 6, y + s1 * 1.32), b, font=ImageFont.truetype(font, s2), fill='#7a5a40')
# 同一件事的四种景别
W, H, T = 900, 1600, 126; o = Image.new('RGB', (W * 4 + G * 3, H + T), PAPER)
for i, (k, a, b) in enumerate([('WIDE', '远景：在哪里', '人很小，只看得出姿势'), ('ROOM', '全景：在做什么', '全身、工具、整间屋子都露出来'), ('MID', '中景：谁和谁', '背景变淡，脸和手清楚'), ('CLOSE', '特写：怎么做', '只留手和东西，细节最多')]):
    X = i * (W + G); o.paste(im[k].resize((W, H), Image.LANCZOS), (X, T)); cap(o, X, 12, a, b, 50, 34)
o.save('style/shots.jpg', quality=90)
# 一个动作的六帧，加一次推镜头
W, H, T, R = 880, 800, 104, 3 * 880 + 2 * G; C = H + T + G; w4 = (R - 3 * G) // 4; h4 = w4 * 16 // 9; o = Image.new('RGB', (R, 2 * C + T + h4), PAPER)
for i, (k, a, b) in enumerate([('ACT@0', '1　0 秒　站稳', '重心在两脚中间'), ('ACT@.35', '2　0.35 秒　预备', '先往反方向退一点，再往前'), ('ACT@.8', '3　0.8 秒　送进去', '前脚跨出，后脚跟抬起，身子一起往前'), ('ACT@1.05', '4　1.05 秒　停一下', '停 0.25 秒，铲起面包'), ('ACT@1.65', '5　1.65 秒　拉出来', '身子后坐，稍微拉过头'), ('TRAIL', '6　2.2 秒　稳住', '人停了，热气还在飘。蓝点送进，红点拉出，点密就是慢')]):
    X, Y = i % 3 * (W + G), i // 3 * C; cap(o, X, Y + 8, a, b, 40, 30); o.paste(crop(k, 0, 1640, 1720, W, H), (X, Y + T))
for i, (k, a, b) in enumerate([('PUSH@0', '推镜头　0 秒', '全部 1 倍'), ('PUSH@1', '1 秒', '墙 1.05　人 1.1　桌子 1.23'), ('PUSH@2', '2 秒', '墙 1.1　人 1.2　桌子 1.46'), ('MARK', '哪些在动', '压暗的不许自己动，只跟镜头走')]):
    X, Y = i * (w4 + G), 2 * C; cap(o, X, Y + 8, a, b, 40, 30); o.paste(im[k].resize((w4, h4), Image.LANCZOS), (X, Y + T))
o.save('style/motion.jpg', quality=90)
