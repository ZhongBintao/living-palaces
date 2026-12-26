"""封面：python3 cover.py 底图.png 输出.jpg v|h   底图用 shoot.js still 抽 1@0.1"""
import sys; from PIL import Image,ImageDraw,ImageFont
src,out,o=sys.argv[1:]; im=Image.open(src).convert('RGB'); im=im.crop((0,0)+((1080,1920) if o=='v' else (1920,1080))); d=ImageDraw.Draw(im); F='fonts/ZCOOLXiaoWei-Regular.ttf'
def t(s,x,y,z,col='#fff8e6'): d.text((x,y),s,font=ImageFont.truetype(F,z),fill=col,anchor='mm',stroke_width=z//9,stroke_fill='#2b1c14')
if o=='v': t('三只兔子',540,250,200); t('几只耳朵？',540,1530,190,'#ffd76a'); t('活剖面　莫高窟',540,1700,70)
else: t('三只',250,400,210); t('兔子',250,640,210); t('几只',1690,400,190,'#ffd76a'); t('耳朵',1690,640,190,'#ffd76a'); t('活剖面　莫高窟',960,1010,64)
x,y=(540,1700) if o=='v' else (960,1010); d.ellipse([x-13,y-13,x+13,y+13],fill='#2b1c14'); d.ellipse([x-6,y-6,x+6,y+6],fill='#fff8e6')   # 站酷小薇没有间隔点
im.save(out,quality=93)
