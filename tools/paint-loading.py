#!/usr/bin/env python3
"""The loading pictures, step 2 of 2: paints the shots in the style of the first one, public/art/hood.webp (the owner's choice, 2027-01-02):
deep blue sky falling to pink and gold, golden snow in the sun, blue snow in the shade, navy trees, flat dabs of colour and fine dark outlines.

  node tools/loading-shots.mjs DIR clear & node tools/loading-shots.mjs DIR sunset; python3 tools/paint-loading.py DIR     (numpy, pillow)
  the lifts: loading-shots.mjs DIR clear mthood-day,star-day,... (and sunset, night), then paint-loading.py DIR lifts"""
import json, numpy as np, os, sys; from PIL import Image, ImageFilter
from concurrent.futures import ProcessPoolExecutor
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/art'); ld=lambda f:np.asarray(Image.open(os.path.join(sys.argv[1],f)).convert('RGB')).astype(np.float32)/255; W3=np.array([.3,.6,.1],np.float32); ss=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def strokes(a,r):
    """each pixel takes the average of the calmest of its four corners: flat dabs of colour with crisp edges"""
    n=r+1; p=np.pad(np.dstack([a,(a@W3)[...,None]**2]),((r,r),(r,r),(0,0)),mode='edge').astype(np.float64); c=np.pad(p.cumsum(0).cumsum(1),((1,0),(1,0),(0,0))); H,W,_=a.shape
    box=(c[n:,n:]-c[:-n,n:]-c[n:,:-n]+c[:-n,:-n])/(n*n); best=None
    for dy in (0,r):
        for dx in (0,r):
            m=box[dy:dy+H,dx:dx+W]; v=m[...,3]-(m[...,:3]@W3)**2
            if best is None: best,out=v.copy(),m[...,:3].copy()
            else: k=v<best; best[k]=v[k]; out[k]=m[...,:3][k]
    return out.astype(np.float32)
# what each view is lit from (share of the sunset light), where darkest and brightest sit, horizon height, which side the sun glows on, how tall the sky's colours are, how misty far land is
VIEW={'cascade':(1,.03,.80,.325,1,.46,.5),'vista':(.8,.05,.86,.345,1,.48,.5),'heather':(.25,.03,.97,.50,0,.62,0),'horizon':(1,.06,.80,.445,1,.56,.55)}
def paint(v):
    share,lo,hi,hz,sun,tall,mist=VIEW[v]; q='sunset' if share>.5 else 'clear'; a=ld(f'{v}-{q}-see.png')
    pink,green=ld(f'{v}-{q}-pink.png'),ld(f'{v}-{q}-green.png'); m=np.clip((pink[...,0]-green[...,0]+green[...,1]-pink[...,1]+pink[...,2]-green[...,2])/3,0,1)[...,None]
    land=np.clip((pink-m*np.array([1,0,1],np.float32))/np.maximum(1-m,.02),0,1)*(m<.98); H,W,_=a.shape; y=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; x=np.linspace(0,1,W,dtype=np.float32)[None,:,None]
    warm=land[...,0:1]-land[...,2:3]; raw=land@W3; R,amt={'vista':(2,.65),'cascade':(3,.75)}.get(v,(4,.8)); land=strokes(land,R)*amt+land*(1-amt); l=np.clip(((land@W3)[...,None]-lo)/(hi-lo),0,1)
    if share>.5: l=np.clip(l+ss((warm-.0)/.12)*.10*(l>.45)-.03,0,1) # sunlit snow is the warm snow
    at=[0,.12,.28,.45,.62,.76,.87,1]; col=np.array([[16,30,44],[28,50,74],[58,86,128],[104,130,176],[158,176,208],[200,202,212],[251,221,180],[255,238,208]],np.float32)/255
    tone=np.dstack([np.interp(l[...,0],at,col[:,i]) for i in range(3)]).astype(np.float32)
    hue=land/np.maximum((land@W3)[...,None],.03)*(tone@W3)[...,None]; out=tone*.8+np.clip(hue,0,1)*.2
    k=np.clip(1-(hz-y)/tall,0,1); stops=[0,.35,.62,.82,1]; sc=np.array([[.13,.22,.42],[.28,.42,.64],[.56,.62,.76],[.90,.72,.66],[1.0,.80,.60]])
    sky=np.stack([np.interp(k[:,0,0],stops,sc[:,i]) for i in range(3)],-1)[:,None,:].astype(np.float32)*np.ones((1,W,1),np.float32); d=(x-sun)**2; sky*=(1.06-.16*abs(x-sun)); glow=np.exp(-(d/.16+(y-hz)**2/.05)); sky+=glow*np.array([.16,.015,.03],np.float32)
    soft=np.asarray(Image.fromarray((np.clip(raw,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)/255
    ink=np.clip((soft-raw-.035)*{'vista':5.5,'cascade':3}.get(v,1.2),0,.8)[...,None]*(y>hz); out=out*(1-ink)+np.array([.13,.20,.33],np.float32)*ink # a fine dark line round whatever stands out
    far=np.exp(-np.clip(y-hz,0,1)/.055)*mist*ss((y-hz+.012)/.014); near=np.clip(1-abs(x-sun),0,1); out=out*(1-far)+(np.array([.66,.62,.76],np.float32)*(1-near*.6)+np.array([.98,.74,.66],np.float32)*near*.6)*far
    haze=np.exp(-((y-hz)/.10)**2)*(.05+.08*near)*(v!='heather'); out=out*(1-haze)+np.array([1.,.80,.66],np.float32)*haze
    out=out*(1-m)+sky*m; out+=np.random.default_rng(1).normal(0,.006,(H,W,1)).astype(np.float32); im=Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)); im.save(f'{ART}/{v}.webp',quality=84,method=6)
    return v
# The lifts (tools/views.mjs, PHOTOS) come by day, at sunset and at night, each with its own colours from darkest to brightest and its own sky from top to horizon.
AT=[0,.12,.28,.45,.62,.76,.87,1]
TONES={'day':[[18,34,46],[30,58,78],[58,94,136],[98,136,188],[146,178,222],[190,210,236],[238,236,234],[255,253,246]],
 'sunset':[[16,30,44],[28,50,74],[58,86,128],[104,130,176],[158,176,208],[200,202,212],[251,221,180],[255,238,208]],
 'night':[[9,15,34],[16,27,56],[33,50,92],[66,80,126],[128,124,148],[206,178,162],[250,220,178],[255,244,218]],
 'moon':[[9,16,36],[17,31,62],[34,56,102],[56,84,138],[84,114,170],[116,146,198],[150,176,220],[190,208,238]]}
SKIES={'day':[[38,92,170],[72,132,202],[124,176,224],[182,212,236],[222,234,240]],'sunset':[[33,56,107],[71,107,163],[143,158,194],[230,184,168],[255,204,153]],
 'night':[[8,14,38],[14,25,62],[26,43,94],[46,66,124],[74,90,146]],'moon':[[8,14,38],[14,25,62],[26,43,94],[46,66,124],[74,90,146]]}
SUN={'day':(-.55,.66),'sunset':(-.84,.53),'night':(-.42,.68)}
def lift(v):
    kind=v.split('-')[1]; q={'day':'clear'}.get(kind,kind); f=f'{v}-{q}'; info=json.load(open(os.path.join(sys.argv[1],f+'.json'))); see,pink,green=[ld(f'{f}-{n}.png') for n in ('see','pink','green')]
    m=np.clip((pink[...,0]-green[...,0]+green[...,1]-pink[...,1]+pink[...,2]-green[...,2])/3,0,1)[...,None]; H,W,_=see.shape; big=H/1440
    glare=np.dstack([green[...,0],pink[...,1],green[...,2]])*m if kind=='night' else 0 # (what lamps add in front of the sky)
    land=np.clip((pink-m*np.array([1,0,1],np.float32))/np.maximum(1-m,.02),0,1)*(m<.98); pal='moon' if kind=='night' and info['shut'] and v!='blue-night' else kind; y=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; x=np.linspace(0,1,W,dtype=np.float32)[None,:,None]
    raw=land@W3; solid=raw[m[...,0]<.05]; lo,hi=np.percentile(solid,[1,99.3]); hi=max(hi,{'day':.8,'sunset':.62,'night':.5,'moon':.2}[pal])*(1.05 if kind=='day' else 1); warm=land[...,0:1]-land[...,2:3]
    dab=strokes(land,max(2,round(3*big))); land=dab*.62+land*.38; l=np.clip(((land@W3)[...,None]-lo)/(hi-lo),0,1)
    fine=np.asarray(Image.fromarray((np.clip(raw,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14*big))).astype(np.float32)/255; l=np.clip(l+((raw-fine)/hi*{'day':1.3,'sunset':.5}.get(kind,.3))[...,None]*ss((l-.55)/.2),0,1) # (ridges and ripples in the snow stay in sight)
    if kind=='sunset': l=np.clip(l+ss(warm/.12)*.10*(l>.45)-.03,0,1)
    if pal=='night': l=l**.86
    tone=np.dstack([np.interp(l[...,0],AT,np.array(TONES[pal],np.float32)[:,i]/255) for i in range(3)]).astype(np.float32); own={'day':.5,'sunset':.32,'night':.38,'moon':.27}[pal]
    hue=np.clip(land/np.maximum((land@W3)[...,None],.03)*(tone@W3)[...,None],0,1); rich=ss((land.max(-1,keepdims=True)-land.min(-1,keepdims=True))/np.maximum(land.max(-1,keepdims=True),.05)/.75-(.18 if kind=='day' else .35)) # painted things (huts, seats, signs) keep more of their own colour than snow and trees do
    own=own+(.8-own)*rich*(l>.1); out=tone*(1-own)+hue*own
    hz=info['hz']; k=np.clip(1-(hz-y)/max(.5,hz*.95),0,1); sc=np.array(SKIES[pal])/255; sky=np.stack([np.interp(k[:,0,0],[0,.35,.62,.82,1],sc[:,i]) for i in range(3)],-1)[:,None,:].astype(np.float32)*np.ones((1,W,1),np.float32)
    side=sum(a*b for a,b in zip(info['right'],SUN[kind])); to=sum(a*b for a,b in zip(info['ahead'],SUN[kind])); sun=.5+np.sign(side)*.5 if to<.75 else .5+side
    if kind=='sunset': sky*=1.06-.16*abs(x-sun); sky+=np.exp(-((x-sun)**2/.16+(y-hz)**2/.05))*np.array([.16,.015,.03],np.float32)
    if kind=='day': sky+=np.exp(-((x-sun)**2/.3+(y-hz)**2/.12))*.07
    if kind=='night': # the game's own stars, a little brighter
        dark=np.asarray(Image.fromarray((see*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7))).astype(np.float32)/255; sky+=np.clip(see-dark-.03,0,1)*2.2*(m>.98)*(np.abs(glare).max(-1,keepdims=True)<.14)
    soft=np.asarray(Image.fromarray((np.clip(raw,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4*big))).astype(np.float32)/255; line={'day':2.6,'sunset':3.4,'night':4,'moon':7}[pal]
    ink=np.clip((soft-raw-.035*hi)*line,0,.75)[...,None]*(m<.5); out=out*(1-ink)+np.array({'day':[.10,.20,.34],'sunset':[.13,.20,.33]}.get(kind,[.04,.07,.16]),np.float32)*ink # a fine dark line round whatever stands out
    out=out*(1-m)+sky*m; out=1-(1-np.clip(out,0,1))*(1-np.clip(glare*1.15,0,1)); out+=np.random.default_rng(1).normal(0,.006,(H,W,1)).astype(np.float32)
    os.makedirs(ART+'/lifts',exist_ok=True); Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(f'{sys.argv[3] if len(sys.argv)>3 else ART+"/lifts"}/{v}.webp',quality=82,method=6); return v
if __name__=='__main__': # DIR alone paints the four old views; DIR lifts [OUT] paints every lift photographed in DIR
    some=sorted({f.rsplit('-',1)[0] for f in os.listdir(sys.argv[1]) if f.endswith('.json')}) if sys.argv[2:3]==['lifts'] else None
    with ProcessPoolExecutor(4) as p: print(*(p.map(lift,some) if some else p.map(paint,VIEW)))
