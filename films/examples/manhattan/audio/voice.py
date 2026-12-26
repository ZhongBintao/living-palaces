"""生成合成任务单，交给 vox_run.py。照本片的做法分三步，换片子时只改 STYLE、LINES 的语气，声线用同一条 voice_ref.flac
  python voice.py ref   从文字描述造新声线（想换声音时才用；本片选中的是 C 的种子 3，就是 voice_ref.flac）
  python voice.py v1    用标准声线录全部台词，每段 8 个种子
  python voice.py v2    挑两条录得低而稳的拼成第二参考，再录一轮（要先有 cand/v1）"""
import sys; from paths import *; from script import L,VOICE
REF_TEXT="这份档案一共三页。第一页写的是日期，第二页写的是人名，第三页是空白的。没有人解释过原因，我们只能照原样保存。"
DESIGN={
'A':"三十五岁左右的女人，音色偏低，声音沉稳干净，语气平淡冷静，语速平稳，像在念一份正经档案，不带感情，普通话标准",
'B':"四十岁左右的成熟女性，中低音，嗓音略带颗粒感，平静克制，面无表情，话少，自然说话不播音，普通话标准",
'C':"三十多岁的女人，低沉柔和的嗓音，冷面，平铺直叙，不紧不慢，近距离说话，没有播音腔，普通话标准"}
STYLE="平静克制，冷面，像平常说话一样陈述事实，语速平稳，不带感情，没有播音腔"; LOW="四十岁左右的女人，嗓音低沉，"
LINES={'L02':"平静克制，冷面，像平常说话一样陈述事实，语速平稳，说到“买”字时略微迟疑"}      # 个别句子单独给语气
w=sys.argv[1] if len(sys.argv)>1 else 'v1'
if w=='ref': J=[dict(name=k,style=v,text=REF_TEXT,seeds=list(range(1,7)),max_len=130) for k,v in DESIGN.items()]
elif w=='v1': J=[dict(name=i,style=(LOW if s%2==0 else '')+LINES.get(i,STYLE),text=t,ref=VOICE,seeds=[s],max_len=90) for s in range(1,9) for i,t in L.items()]
else:
    from dsp import *
    sf.write(A+'/work/ref2.wav',np.concatenate([load(A+'/cand/v1/L03_02.wav'),np.zeros(int(.35*SR)),load(A+'/cand/v1/L04_02.wav')]),SR)
    J=[dict(name=i,style=LOW+LINES.get(i,STYLE),text=t,ref=A+'/work/ref2.wav',seeds=[s],max_len=90) for s in range(11,16) for i,t in L.items()]
json.dump(J,open(f'{A}/work/{w}.json','w'),ensure_ascii=False,indent=1); print(f'{A}/work/{w}.json',len(J),'条')
