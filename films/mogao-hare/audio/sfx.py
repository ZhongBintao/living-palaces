"""音效表：取自 FSD50K 里逐条 CC0 的录音。风、门、火、纸、铃"""
import sys; from sfxkit import *; import sfxkit
subs=[q for l in T['lines'] for q in l['subs']]; sub=lambda k:next(q for q in subs if k in q['text'].replace('\n',''))
W=lambda s: WHERE.__setitem__(0,s)
W('拉远时的风'); bed(361414,2,st('2')+1,en('2')+.4,-31,1.5,.6,f=lpf(1800))
W('狗喘气'); z=sub('显然')['start']; at(429805,.2,1.7,z+.45,-11,.25,f=hpf(250),al='st',fi=.03,fo=.2)
W('写字'); q=sub('顺手')['start']; bed(412155,.3,q-.2,sub('顺手')['end']+.2,-31,.1,.25,p=-.2,f=hpf(500))
W('翻纸'); m=sub('几十年后')['start']; at(426815,.2,1.6,m+1.5,-14,.1,al='st',fi=.05,fo=.4)
W('落笔'); x=sub('羞煞人')
for j in(0,1): at(428338,0,.9,x['start']+j*(x['end']-x['start'])/2+.05,-20,(-.2,.2)[j],semi=-2,fo=.2,name='笔')
W('点灯'); a,b=st('5'),en('5'); big=b-4.6+1.5
for i in range(9): t=a+.6+(big-a-1)*(i/9)**.8; at(398448,0,.8,t,-19+i*.5,np.sin(i*2.1)*.7,semi=(i%4)-3,f=lpf(5000),fo=.35,al='st',fi=.01)
at(398448,0,.8,big,-12,0,semi=-7,fo=.4,al='st',fi=.01); W('灯火'); bed(394754,3,a+1,b+.2,-35,3,.8,f=hpf(300))
W('风沙'); c,d=st('6'),en('6'); bed(344887,1,c+.2,d+.5,-24,.8,.5,f=bpf(90,5200),pts=[(c,-16),(c+2.5,-5),(c+5,0),(d-1.5,0),(d+.5,-14)]); bed(113173,1,c+2,d+.3,-33,1.5,.6,p=.3)
W('关窟门'); t=c+4.72; at(406197,0,2.6,t,-9,-.1,f=lpf(6500),al='pk',fi=.02,fo=.5); at(413272,0,1.4,t-1.3,-24,.6,f=lpf(2500),al='pk',fo=.4); at(413272,0,1.4,t+1.1,-23,-.7,f=lpf(2000),al='pk',fo=.4)
W('檐铃'); e=en('7')-5.2; ar=sub('那三只')['start']+.9; at(398496,0,3.8,ar,-17,.1,f=hpf(500),fo=1.2,name='铃'); at(273883,0,4,ar+.75,-22,-.2,semi=5,f=hpf(400),fo=1.5); at(246258,0,2.6,e+3.0,-27,.2,fo=1.)
finish({'铃':-19,'笔':-26})
