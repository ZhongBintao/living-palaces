"""建立 FSD50K 逐条 CC0 索引（许可来自官方 metadata，每条单独标注）"""
from paths import *
import json,csv,glob,os
M=LIB+'/dl/fsdmeta/'
lab={}
for s in('dev','eval'):
    for r in csv.DictReader(open(glob.glob(M+f'**/{s}.csv',recursive=True)[0])): lab[r['fname']]=(s,r['labels'])
out={}
for s in('dev','eval'):
    for i,v in json.load(open(glob.glob(M+f'**/{s}_clips_info_FSD50K.json',recursive=True)[0])).items():
        if 'publicdomain/zero' in v['license'] and i in lab:
            out[i]=dict(split=lab[i][0],labels=lab[i][1],title=v['title'],user=v['uploader'],license=v['license'],desc=v['description'],tags=v['tags'])
json.dump(out,open(LIB+'/cc0.json','w'),ensure_ascii=False); print(len(out))
