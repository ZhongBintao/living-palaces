# 把 NASA 贴图拼成底图。REG：要放大看的地区（西、东、南、北），world 用于远景，reg 用于中景。
from PIL import Image; import numpy as np, json, math, os
REG=tuple(map(float,os.environ.get('REG','25,85,15,70').split(',')))
ROW={0:[1011,1012,1013,1014],1:[1001,1002,1003,1004]}
R=Image.new('RGB',(round((REG[1]-REG[0])*120),round((REG[3]-REG[2])*120)))
Image.MAX_IMAGE_PIXELS=None
W=Image.new('RGB',(10800,5400))
for i,n in enumerate([1011,1012,1013,1014,1001,1002,1003,1004]):
    im=Image.open(f'data/a{n}.jpg')
    w,no=(i%4)*90-180,90-i//4*90          # 这块贴图的西、北边界
    x0,x1,y0,y1=max(REG[0],w),min(REG[1],w+90),max(REG[2],no-90),min(REG[3],no)
    if x1>x0 and y1>y0:                    # 和地区有重叠，按每度 120 像素取出来
        c=im.crop([round(v*240) for v in(x0-w,no-y1,x1-w,no-y0)])
        R.paste(c.resize((round((x1-x0)*120),round((y1-y0)*120)),Image.LANCZOS),(round((x0-REG[0])*120),round((REG[3]-y1)*120)))
    else: im.draft('RGB',(2700,2700))
    W.paste(im.resize((2700,2700),Image.LANCZOS),(i%4*2700,i//4*2700)); print(n,flush=True)
np.save('data/reg.npy',np.array(R)); json.dump(REG,open('data/reg.json','w')); np.save('data/world.npy',np.array(W)); W.resize((1600,800)).save('data/ov.jpg')
