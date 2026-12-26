"""路径都在这里定，别的脚本只 from paths import *
FILM        影片文件夹（有 film.json），环境变量，必填。台词、选条、配乐、音效这些“这条片子自己的东西”在 FILM/audio/
AUDIO_WORK  这条片子的中间文件和成品（候选录音、分轨、混音），默认 FILM/_audio
AUDIO_LIB   下载来的模型、乐器采样、音效素材，很大，多条片子共用，默认 films/audio/_lib"""
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__)); FILM=os.environ.get('FILM'); assert FILM,'先设 FILM=影片文件夹'; FILM=os.path.abspath(FILM); sys.path.insert(1,FILM+'/audio')
A=os.path.abspath(os.environ.get('AUDIO_WORK') or FILM+'/_audio'); LIB=os.path.abspath(os.environ.get('AUDIO_LIB') or HERE+'/_lib')
TLF=FILM+'/'+json.load(open(FILM+'/film.json'))['timeline']
for d in('work','cand','dialog','mix/work','music','sfx'): os.makedirs(f'{A}/{d}',exist_ok=True)
os.makedirs(LIB+'/dl',exist_ok=True)
