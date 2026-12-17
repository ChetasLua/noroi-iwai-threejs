"""Trim silence around every generated line take; writes the media voice/trim folder and data/trim.json."""
import glob,os,json,numpy as np,soundfile as sf
import sys; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from script import *
G=os.path.join(os.environ.get('NOROI_MEDIA',HERE),'gen')
os.makedirs(f'{G}/voice/trim',exist_ok=True); W={l[0]:(l[2],l[3]) for l in L}; O={}
for f in sorted(glob.glob(f'{G}/voice/lines/*.wav')):
    y,sr=sf.read(f,always_2d=True); y=y.mean(1); h=int(sr*.01); n=len(y)//h
    e=20*np.log10(np.sqrt((y[:n*h].reshape(n,h)**2).mean(1))+1e-9); on=np.where(e>max(e.max()-38,-58))[0]
    if not len(on): print('empty',f); continue
    a=max(0,on[0]*h-int(.03*sr)); b=min(len(y),on[-1]*h+int(.12*sr)); z=y[a:b].copy(); k=int(.01*sr); z[:k]*=np.linspace(0,1,k); k=int(.05*sr); z[-k:]*=np.linspace(1,0,k)
    nm=os.path.basename(f)[:-4]; sf.write(f'{G}/voice/trim/{nm}.wav',z,sr); O[nm]=dict(dur=len(z)/sr,sr=sr,peak=float(abs(z).max()))
json.dump(O,open(f'{HERE}/data/trim.json','w'),indent=1)
for id in W: print(id,f'win {W[id][1]-W[id][0]:.2f}',' '.join(f"{O[f'{id}_{n}']['dur']:.2f}" for n in (1,2,3) if f'{id}_{n}' in O))
