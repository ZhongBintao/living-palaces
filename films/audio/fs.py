"""检索 CC0 条目：fs.py 标签正则[::标题/描述/标签正则] …"""
from paths import *
import json,sys,os,re
C=json.load(open(LIB+'/cc0.json'))
for q in sys.argv[1:]:
    a,_,b=q.partition('::'); n=0; print('##',q)
    for i,v in C.items():
        if (not a or re.search(a,v['labels'],re.I)) and (not b or re.search(b,v['title']+' '+' '.join(v['tags'])+' '+v['desc'],re.I)):
            n+=1
            if n<=22: print(i,'|',v['title'][:45],'|',v['labels'][:50],'|',re.sub(r'\s+',' ',v['desc'])[:90])
    print(n)
