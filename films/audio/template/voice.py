"""生成合成任务单，交给 vox_run.py。声线和语气按片子重新写，下面的句子只是格式
  python voice.py ref   用文字描述造几种候选声线，听过再选一条
  python voice.py v1    用选定的声线录全部台词，每段 8 个种子"""
import sys; from paths import *; from script import L,VOICE
REF_TEXT="这里写一段三四十字、和片子无关的话，用来试声音。"
DESIGN={'A':"年龄、性别、音色、语气、语速、说话距离",'B':"另一种声音"}
STYLE="这条片子的语气"; LINES={}      # LINES：个别句子单独给语气 {'L02':'…'}
w=sys.argv[1] if len(sys.argv)>1 else 'v1'
if w=='ref': J=[dict(name=k,style=v,text=REF_TEXT,seeds=list(range(1,7)),max_len=130) for k,v in DESIGN.items()]
else: J=[dict(name=i,style=LINES.get(i,STYLE),text=t,ref=VOICE,seeds=[s],max_len=90) for s in range(1,9) for i,t in L.items()]
json.dump(J,open(f'{A}/work/{w}.json','w'),ensure_ascii=False,indent=1); print(f'{A}/work/{w}.json',len(J),'条')
