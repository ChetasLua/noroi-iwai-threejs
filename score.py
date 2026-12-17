#!/usr/bin/env python3
"""NOROI / IWAI · Refrain — また明日
A miniature synth studio: harmonics, envelopes and noise to stereo PCM.
No audio input, sampled instruments, models, network, or external packages.
"""
from array import array
from functools import cache
from math import cos, exp, log10, pi, sin, sqrt, tanh, tau
from pathlib import Path
from random import Random
from time import perf_counter
import sys
import wave

HOME = Path(__file__).resolve().parent
MASTER = HOME / 'build'
FS = 48_000
DURATION = 120
COUNT = DURATION * FS
SIXTEENTH = 60 / 160 / 4


def samples(seconds):
    return int(seconds * FS + .5)


def pitch(midi):
    # Transposing score: written D major / B minor sounds C major / A minor.
    return 440 * 2 ** ((midi - 2 - 69) / 12)


def blank(size):
    return array('f', [0]) * size


def ease(u):
    return 0. if u <= 0 else 1. if u >= 1 else u*u*(3-2*u)


def export(filename, size, channels):
    """Stream signed little-endian interleaved PCM. Flag nonfinite or clipped data."""
    top = power = n = 0
    packet = array('h')
    filename.parent.mkdir(exist_ok=True)
    target = filename.with_suffix('.part')
    with wave.open(str(target), 'wb') as f:
        f.setnchannels(len(channels))
        f.setsampwidth(2)
        f.setframerate(FS)
        for frame in zip(*channels):
            for v in frame:
                if not -1 < v < 1:
                    raise ArithmeticError(f'Out of range at frame {n}: {v}')
                top = max(top, abs(v))
                power += v*v
                packet.append(round(v*32767))
            n += 1
            if not n % 24000 or n == size:
                if sys.byteorder == 'big':
                    packet.byteswap()
                f.writeframesraw(packet)
                packet = array('h')
    if n != size:
        raise ValueError(f'Expected {size} frames, found {n}')
    target.replace(filename)
    print(f'{filename.name}: {n} frames, {n/FS:.3f}s; '
          f'peak {20*log10(top):.2f}, RMS {10*log10(power/(n*len(channels))):.2f} dBFS',
          flush=True)


# ---- Soloist: pressure pulse + five moving resonators, no speech engine ----
# Mouth states are tuples: centre in Hz, effective width and relative strength
# of three bands. The two nasal closures also have separate spectra.
MOUTH = {
    'a': (817,179,1.72, 1406,218,.93, 2850,370,.32),
    'i': (355,132,1.13, 2635,239,.44, 3320,310,.30),
    'u': (392,146,1.22, 1610,212,.57, 2640,286,.26),
    'e': (574,158,1.52, 2260,261,.64, 3090,307,.30),
    'o': (539,151,1.52, 1006,187,1.15, 2780,301,.22),
    'm': (268,108,1.57, 1153,166,.14, 2316,177,.04),
    'n': (307,112,1.52, 1745,181,.31, 2347,241,.11),
    'y': (301,160,1.19, 2485,202,.42, 3220,261,.22),
    'w': (352,128,1.32,  797,188,.47, 2330,234,.14),
    'r': (426,106,1.06, 1500,162,.35, 2470,279,.19),
}
FRAME = 192


# Seconds to release, vowel lock time, residual voiced fraction through closure.
GESTURE = {
    '': (.000,.079,1.), 'm': (.087,.044,.58), 'n': (.094,.053,.62),
    'r': (.024,.019,.118), 'y': (.046,.081,.66), 'w': (.038,.063,.58),
    'k': (.079,.029,0.), 't': (.061,.018,0.), 'ts': (.087,.023,0.),
    'd': (.059,.021,.146), 'g': (.051,.029,.168), 'b': (.046,.025,.142),
    'h': (.071,.043,.017), 's': (.095,.032,0.), 'sh': (.093,.036,.038),
    'ch': (.074,.023,.028), 'z': (.062,.027,.239), 'f': (.064,.041,.018),
}
CLOSURE = {'d':'n','b':'m','g':'n','z':'n','f':'w'}
STOPS = {'k','t','d','g','b','r'}


def consonant(output, where, onset, nucleus, duration, rng):
    """Touch, friction and release. Tongue noise and voicing can overlap."""
    if onset in ('','m','n','w','y'):
        return
    if onset=='k':
        centre={'i':2840,'e':2490,'a':2110,'o':1730,'u':2430}[nucleus]
        gain=.213
    else:
        centre,gain={
            'ch':(3620,.179),'f':(2000,.094),'z':(5220,.133),
            's':(6960,.154),'sh':(4180,.162),'ts':(5600,.134),'h':(1010,.104),
            't':(5140,.212),'g':(1510,.152),'d':(3310,.179),'b':(922,.107),
            'r':(1490,.047),
        }[onset]
    stop=onset in STOPS
    if stop:
        lag={'k':.038,'t':.024,'d':.015,'g':.017,'b':.008,'r':.003}[onset]
        start=duration-lag*rng.uniform(.75,1.22)
        span=lag+.024
    else:
        start=.016 if onset in ('ch','ts') else .001
        span=duration+.021-start
    a=max(0,samples(start))
    n=samples(span)
    centre*=rng.uniform(.946,1.044)
    gain*=rng.uniform(.73,.85)
    f=2*sin(pi*centre/FS)
    loss=.457 if centre>3500 else .64
    f2=2*sin(pi*(1.34*centre if onset in ('k','g') else 4740)/FS)
    f3=2*sin(pi*MOUTH[nucleus][3]/FS)
    f4=2*sin(pi*MOUTH[nucleus][0]/FS)
    m=nose=0.
    low=band=p=q=r=s=last=0.
    tap=onset=='r'
    for i in range(n):
        x=2*rng.random()-1
        low+=f*band
        band+=f*(x-low-loss*band)
        p+=f2*q
        q+=f2*(x-p-.52*q)
        r+=f3*s
        s+=f3*(x-r-.23*s)
        m+=f4*nose
        nose+=f4*(x-m-.16*nose)
        u=i/n
        t=i/FS
        mid=band/sqrt(f)
        if stop:
            mid=.72*mid+.53*s
        trace=.71*mid+.27*q+.17*(x-last)
        if stop:
            edge=ease(t/.0021)*exp(-t*(261 if tap else 137))
            if onset=='k':
                edge+=.4*exp(-abs(t-.007)*534)
            env=sin(pi*u)**.94
            tone=sin(tau*(613*t+6900*t*t))
            v=.785*edge*(trace+.331*tone)+.439*env*(s+.69*mid+.56*nose)
            if onset in ('g','b','d'):
                v=.83*v+.37*env*nose
        elif onset=='h':
            v=(.29*mid+.67*nose+.72*s)*sin(pi*u)**.71
        elif onset=='f':
            v=(.63*mid+.24*q+.51*s)*sin(pi*u)**.82
        else:
            env=ease(19*u)*(1-u)**.69 if onset in ('ts','ch') else sin(pi*u)**.81
            v=trace*env
        output[where+a+i]+=gain*v
        last=x


def solo(line, take=71, size=1., brightness=1., breath=.076, detune=0., drive=.5,
         marks=(), fracture=None):
    """Line: (kana in romaji, sung MIDI note, seconds[, stress]).
    Breaks and accents move inside the line; the first and last samples don't.
    """
    inflect,rubato,catches=marks if marks else ((),(),())
    if marks and (len(inflect)!=len(line) or len(rubato)!=len(line)-1):
        raise ValueError('Incorrect number of performance marks')
    n=samples(sum(m[2] for m in line))
    result=blank(n)
    player=Random(take)
    jet=Random(take*731)
    haze=Random(take*797)
    phase=player.random()
    vibrato=player.uniform(0,tau)
    last_pitch=line[0][1]-player.uniform(.98,2.44)
    last_tone=MOUTH[line[0][0][-1]]
    last_gain=0.
    bite=mid=voice=lip=soft=even=0.
    q=1.
    velocity=gain=tremor=0.
    body=warmth=nasal=nose=top=air=0.
    jitter=flutter=1.
    at=0
    clock=0.
    for number, syllable in enumerate(line):
        kana,note,span=syllable[:3]
        weight=syllable[3] if len(syllable)==4 else 1.
        root,vowel=kana[:-1],kana[-1]
        clock+=span
        next_note=line[number+1] if number+1<len(line) else None
        future=next_note[0][:-1] if next_note else None
        pause=number+1 in catches
        shift=rubato[number]/1000 if rubato and next_note else 0.
        end=samples(clock+shift+player.uniform(-.012,.012)) if next_note else n
        span=(end-at)/FS
        if span<.125:
            raise ValueError(f'Impossible gesture: {syllable}, {span:.3f}s')
        locked,transit,muted=GESTURE[root]
        locked*=player.uniform(.86,1.14)
        middle=MOUTH.get(CLOSURE.get(root,root),last_tone)
        target=MOUTH[vowel]
        slur=number and not root and line[number-1][0][-1]==vowel and number not in catches
        interval=note-last_pitch
        release={'m':.62,'n':.62,'k':.018,'t':.026,'ts':.09,'r':.46,'s':.24,
                 'sh':.21,'ch':.092,'z':.42,'f':.31,'h':.31,'g':.23,'d':.18,'b':.18,None:0.}.get(future,.86)
        tail=player.uniform(.176,.243) if future is None else .037 if future else .063
        gap=0.
        if pause:
            release=0.
            tail=.106
            gap=.037
        energy=weight*{'a':1.,'e':.94,'i':.84,'o':.965,'u':.81}[vowel]
        energy*=inflect[number]*.01 if inflect else 1.
        shape=player.uniform(-1.,1.)
        shimmer=player.uniform(4.61,5.88)
        vib=.067 if slur else player.uniform(.151,.279)
        fall=player.uniform(.67,1.88)
        if next_note:
            following=MOUTH.get(CLOSURE.get(future,future),MOUTH[next_note[0][-1]])
        legato=min(span*.48,.179)*player.uniform(.81,1.196)
        consonant(result,at,root,vowel,locked,jet)
        for i in range(at,end,FRAME):
            length=min(end-i,FRAME)
            t=(i+length-at)/FS
            frac=t/span
            utterance=(i+length)/n
            opening=ease((t-locked)/transit)
            if not root and (not number or number in catches):
                opening=ease(t/.045)
            tip=ease(t/min(.021,locked*.58)) if locked else 1.
            engage=tip*(1-opening)
            old=(1-tip)*(1-opening)
            mouth=tuple(a*old+b*engage+c*opening for a,b,c in zip(last_tone,middle,target))
            if next_note and t>span-.079:
                anticipate=(.26 if future in ('','y','w') else .18)*ease((t-span+.079)/.079)
                mouth=tuple(a+(b-a)*anticipate for a,b in zip(mouth,following))
            vibrato+=tau*shimmer*(1+.072*sin(14*t+.37*number))*length/FS
            wobble=ease((t-vib)/.277)
            tremor=.87*tremor+player.uniform(-.016,.016)
            slide=locked*(.31 if root in ('k','t','h','s','sh','ch') else .57)
            sung=note+(last_pitch-note)*(1-ease((t-slide)/legato))**1.32
            sung+=wobble*(.269+.089*drive+.047*shape)*sin(vibrato)+detune+tremor
            sung+=.218*shape*sin(pi*frac)+.177*sin(11*t+number)-.226*(1-ease(t/.104))
            sung+=.131*interval*exp(-((t-legato)/.062)**2)
            sung+=.069*sin(8.6*utterance+shape)
            if root in ('k','t','s','sh','ch'):
                sung+=.21*exp(-((t-locked-.022)/.041)**2)
            elif root in ('g','b','d','m','n'):
                sung-=.28*exp(-((t-locked-.009)/.048)**2)
            if not next_note:
                sung+=.14*sin(4.87*frac+shape)
            if span>.83:
                sung+=.16*shape*sin(6.3*frac+.51*shape)
            if not number or number in catches:
                sung-=.56*(1-drive)*(1-ease(t/.113))
            if pause or not next_note:
                sung-=fall*ease((t-span+tail+gap)/tail)
            elif next_note:
                sung+=.128*(next_note[1]-note)*ease((t-span+.074)/.074)
            if slur:
                sung+=.076*sin(vibrato)
            ending=1-(1-release)*ease((t-span+tail+gap)/tail)
            level=(last_gain*old+muted*engage+energy*opening)*ending
            if not root:
                level=(last_gain*(1-opening)+energy*opening)*ending
            crest=ease((frac-.12)/.38)
            relax=ease((frac-.53)/.47)
            level*=(.639+.319*sin(pi*utterance)+.168*sin(pi*frac)
                    +.06*shape+.068*wobble*sin(vibrato-.71))
            level*=ease((i+length)/(.045*FS))
            if number in catches:
                level*=ease(t/.068)
            if not next_note:
                # Releasing support and keeping air independent of pitch
                # makes a phrase end on a breath instead of a switch.
                level*=1.+.135*ease((frac-.2)/.35)-.19*ease((frac-.69)/.31)
            if span>.53:
                level*=1.+.18*drive*crest-(.42-.135*drive)*relax
            color=brightness*(.697+.29*sin(pi*utterance)+.082*shape)
            color*=1-(.39-.28*drive)*ease((t-.21)/.57)-.16*(1-ending)
            color*=.83+.129*drive+.088*sin(vibrato+.19)*wobble+.104*level
            if root in ('m','n','d','g','r','b'):
                color*=1-.69*engage
            # Momentary loss of support in selected lines: pressure disappears
            # before the pitch breaks, the open mouth is still passing air.
            catch=0.
            if fracture:
                event,width,loss=fracture
                u=((i+length)/FS-event)/width
                catch=loss*exp(-u*u)
                sung-=.87*catch+.42*loss*exp(-((u-.91)/.82)**2)
                level*=1.-.37*catch
                color*=1.-.54*catch
            hz=pitch(sung)
            jaw=(.869+.139*level+.047*drive+.038*sin(8.7*t+number)+.029*shape)
            tongue=.979+.033*sin(6.8*t+.571*number)+.037*shape
            mouth=tuple(x*(jaw if j==0 else tongue if j==3 else
                           .987+.031*sin(8.13*t+number) if j==6 else 1.)
                        for j,x in enumerate(mouth))
            # A glottal pressure pulse drives five state-variable oral filters.
            # Blend direct pressure and overtone energy; feed aperiodic air
            # through the *same* changing tube.
            dv=(hz/FS-velocity)/length
            dg=(level-gain)/length
            rest=relax if span>.53 else 0.
            onset=1-ease((i+length)/(.188*FS))
            if root in ('m','n','y','w','r'):
                # Shadow an open vowel with the previous tongue colour.
                onset*=.51
            hiss=breath*(1.33+1.47*(1-ending)+.71*(1-opening)+1.96*rest+2.07*onset)
            m1,w1,a1,m2,w2,a2,m3,w3,a3=mouth
            f1=2*sin(pi*m1*size/FS)
            f2=2*sin(pi*m2*size/FS)
            f3=2*sin(pi*m3*size/FS)
            f4=2*sin(pi*3910*size/FS)
            f5=2*sin(pi*4730*size/FS)
            b1=w1*1.14/m1
            b2=w2*.95/m2
            b3=w3/m3
            instability=.011+.013*relax+.015*onset+.009*(1-drive)+.041*catch
            width=4.26+3.25*color
            clear=.26+.53*color
            noise_gain=1.13+.61*(1-drive)
            rough=.041+.49*onset+.19*rest+.5*(1-ending)+.43*catch
            sizzle=.294+.304*color
            core=.30-.094*color
            thin=1-.56*(1-ending)-.41*onset
            thin*=(1.-(.149-.042*drive)*rest)*(1.-.78*catch)
            if number in catches:
                thin*=.64+.36*ease((t-.04)/.113)
            chuff=.51*(1-ending)*ease(frac-.08)
            chuff+=.16*(1-opening)*(root in ('k','h','s','sh','t'))
            haze_gain=hiss*(1.+chuff+1.84*catch)
            growl=.67*max(0.,drive-.67)*max(0.,level-.74)
            flutter_depth=.064+.12*(1.-drive)+.051*rest
            roughness=.763+.192*sin(14.78*t+shape)+.067*sin(33.47*t+number)
            opening_length=.665+.037*sin(7.78*t+shape)-.12*color
            # Balance the two lobes against their own changing area, rather
            # than putting DC into the dry stem or filtering across its rests.
            shut_width=7.18+5.28*color
            area=1.96*clear*(1/1.84+1/8.4)/width+1.32*(1-clear)*sqrt(pi)/shut_width
            for j in range(length):
                velocity+=dv
                phase+=velocity*jitter
                if phase>=1:
                    phase-=1
                    jitter=1+instability*haze.uniform(-1.,1.)
                    flutter=1.+haze.uniform(-1.,1.)*flutter_depth
                    q=haze.uniform(.83,1.17)
                    even=1.-even
                gain+=dg
                noise=haze.random()*2-1
                glottis=sin(tau*phase)
                point=phase-opening_length
                closure=exp(-abs(point)*width*(1.84 if point<0 else 8.4)*q)
                sub=(even-.5)*(rough+growl)*roughness
                shut=exp(-((point+.08)*shut_width)**2)
                pulse=flutter*(.19*glottis+area-1.96*closure*clear-1.32*shut*(1-clear))*(1.+sub)
                air=noise*haze_gain*(.83+.56*glottis)*noise_gain*roughness
                excitation=pulse*thin+air
                body+=f1*warmth
                warmth+=f1*(excitation-body-b1*warmth)
                nasal+=f2*nose
                nose+=f2*(excitation-nasal-b2*nose)
                top+=f3*bite
                bite+=f3*(excitation-top-b3*bite)
                mid+=f4*voice
                voice+=f4*(excitation-mid-.102*voice)
                lip+=f5*soft
                soft+=f5*(excitation-lip-.115*soft)
                raw=(thin*(core*glottis*flutter+.177*pulse)+.443*a1*warmth
                     -.323*a2*nose+sizzle*a3*(bite-.69*voice+.42*soft))
                result[i+j]+=gain*.349*(.79*raw+.34*tanh(raw))
        last_gain=energy*release
        last_tone=target
        last_pitch=.45*sung+.55*note
        at=end
    return result


# Inside each existing cue, only: syllable pressure (%), cumulative offsets
# of the joins in ms, and any syllable numbers (zero-based) that take a new
# breath. The two choruses and the two readings of the promise differ.
MARKS={
      348: ((81,92,108),(-89,-43),()),
     4384: ((117,98,91),(14,26),()),
     6106: ((113,104,82,107,99,89),(36,-36,-93,-34,-92),(3,)),
     8968: ((103,110,85,114,91),(-51,-18,-61,36),(3,)),
    13736: ((87,104),(-44,),()),
    14931: ((121,89,99,96),(-51,-83,39),(2,)),
    17930: ((106,95,78),(23,-72),()),
    20550: ((110,107,93,86,104),(38,7,-66,-106),(2,)),
    24119: ((98,103,83,110,102,93),(-28,-53,7,71,2),(3,)),
    26947: ((112,97,91,112,102,93),(-37,-63,-96,-29,-92),(3,)),
    29936: ((112,106,86,111,97,91,105),(56,-13,-83,-59,-52,-94),(3,)),
    35917: ((98,113,91,109,99,102),(-47,-33,-103,24,-62),(3,)),
    39084: ((114,94,109),(-21,-66),()),
    42061: ((111,97,110),(21,-4),()),
    45297: ((112,88),(43,),()),
    48066: ((114,101,82,114,101,97),(24,-29,-79,44,-31),(3,)),
    51390: ((114,96,86,113,93),(-77,-41,-69,33),(3,)),
    57137: ((113,108,79,97,89),(53,21,-44,16),(3,)),
    60022: ((92,108,109,86,98),(-43,-27,32,-48),()),
    63194: ((104,92,97,89),(37,123,64),()),
    71912: ((110,99,94,87,114,97,94,109),(49,-3,-9,-42,34,-5,-39),(4,)),
    74912: ((99,114,99,83,108,94,105),(-71,-16,24,-49,15,-39),(4,)),
    77912: ((115,101,87,119,94,98,86),(-4,-24,-61,39,-14,-37),(3,)),
    80912: ((112,91,104,96,102,108),(-31,-51,12,-69,-34),(3,)),
    83912: ((108,94,86,99,93,109,101),(44,15,-57,-29,-59,8),(3,)),
    86912: ((104,91,112,99,97),(41,-87,38,-31),(2,)),
    89917: ((114,96,88,82,110,96,91,113),(22,-11,-26,-87,-44,-29,-73),(4,)),
    92917: ((111,110,98,79,113,93,104),(-48,-6,33,-79,-31,-64),(4,)),
    95943: ((111,89,107),(31,-69),()),
    99507: ((93,94),(98,),()),
   102056: ((108,98,83,115,97),(-19,-47,-68,48),(3,)),
   104957: ((102,109,92,113,88),(-41,-29,-77,28),()),
   108047: ((118,106,91,96),(29,-26,-73),()),
   111415: ((94,112,91,101),(-21,-43,37),()),
   113985: ((106,92,84,75,96),(48,-11,57,107),(2,)),
}


# One physical bend (seconds into the line, width, intensity).
BREAKS={
    45297: (1.011,.094,.48), 63194: (2.037,.097,.91),
    86912: (2.271,.061,.24), 95943: (1.643,.079,.38),
    99507: (1.092,.116,.69), 113985: (2.798,.149,.54),
}


def melody(text, notes, counts, unit=SIXTEENTH, accents=None):
    """Notes and phonemes are authored together; no text-to-speech mapping."""
    syllables = text.split()
    if not len(syllables)==len(notes)==len(counts):
        raise ValueError('Mismatch in melody: '+text)
    return tuple((syllable,key,value*unit,(accents or {}).get(k,1.))
                 for k,(syllable,key,value) in enumerate(zip(syllables,notes,counts)))


# Chorus. Each event is (romaji, written concert-relative key, sixteenths).
# A short initial consonant can enter ahead of the first kick.
REFRAIN=(
    melody("no ro i o ho do i te",[71,69,66,69,71,73,74,73],[3,3,2,4,4,3,3,9],
           accents={0:1.14,4:1.08,6:1.09}),
    melody("i wa i ni ka e te",[69,71,74,73,69,66,69],[4,4,3,3,5,4,8],
           accents={2:1.14,6:1.04}),
    melody("ki mi no na ma e o",[67,69,71,74,73,71,69],[3,3,4,6,3,3,8]),
    melody("yo bu yo yo bu yo",[66,69,71,69,71,73],[3,3,7,4,4,10],
           accents={2:1.1,5:1.11}),
    melody("a sa ga ku ru ma de",[74,73,71,69,71,69,66],[5,3,4,3,3,4,8]),
    melody("mo o i chi do",[67,69,71,73,74],[5,3,4,4,14],accents={4:1.18}),
)
PARTS=(
    (67,66,62,66,67,69,71,69),(66,67,71,69,64,62,64),
    (), (62,66,67,66,67,69), (71,69,67,66,67,66,62), (64,66,67,69,71)
)


# ---- Instrument workshop -------------------------------------------------

@cache
def tint(name, key, duration):
    """Two felt strings and a harder, suspended glass bowl."""
    size=samples(duration)
    src=blank(size)
    f=pitch(key)
    glass = name=='prism'
    reed = name=='reed'
    if glass:
        partials=((1.,1.,1.12),(2.683,.35,1.67),(4.09,.14,2.4),
                  (5.75,.091,3.1),(1.002,.42,1.08))
    elif reed:
        partials=((1.,1.,2.28),(2.024,.43,4.43),(3.988,.33,4.99),
                  (6.156,.147,7.05))
    else:
        partials=((1.,.92,1.57),(1.003,.36,1.81),(.9975,.32,1.69),
                  (2.003,.55,2.41),(3.011,.34,2.96),(4.031,.17,5.76),
                  (5.059,.09,7.26),(7.093,.057,9.46))
    for ratio,amp,decay in partials:
        a=tau*f*ratio/FS
        level = .54*amp
        loss = exp(-decay/FS)
        for i in range(size):
            src[i]+=level*sin(a*i)
            level*=loss
    # Felt hammer and dampers share the key, not a pure sinusoidal attack.
    if not glass and not reed:
        h=Random(871*key+size)
        a=b=0.
        for i in range(min(size,samples(.085))):
            z=h.random()*2.-1.
            a+=.315*(z-a)
            b+=.094*(a-b)
            src[i]+=(a-.58*b)*.38*exp(-i/(FS*.0089))
    for i in range(size):
        src[i] *= ease(i/(FS*(.006 if glass else .003))) * ease((size-i)/(.13*FS))
    return src


@cache
def string(key, duration, pick):
    """Pluck a seeded delay loop. A fractional read tunes the pitch;
    the position of the pick creates a moving comb of notches."""
    size=samples(duration)
    seq=blank(size)
    rng=Random(1009*key+439*pick+size)
    travel=FS/pitch(key)
    damping=(.26,.18,.13)[pick]
    period=travel-damping
    whole=int(period)
    frac=period-whole
    loop=[0.]*(whole+2)
    for j in range(len(loop)):
        loop[j]=rng.uniform(-1,1)
    # A struck string has a broad triangular displacement before the noise dies.
    pos=(.34,.195,.116)[pick]
    for j in range(len(loop)):
        x=j/len(loop)
        shape=x/pos if x<pos else (1-x)/(1-pos)
        loop[j]=1.53*(shape-.5)+.36*(loop[j]-loop[j-int(pos*whole)])
    prior=0.
    retain=exp(-(.64 if pick==0 else 1.27)*travel/FS)
    for j in range(size):
        p=j%len(loop)
        value=loop[p-whole]*(1-frac)+frac*loop[p-whole-1]
        loop[p]=retain*(value+damping*(prior-value))
        prior=value
        seq[j]=value*ease(j/144)*ease((size-j)/2840)
    return seq


@cache
def electric(key, duration, side):
    """Sustained fifth, preamp and two-pole cabinet. The two renditions
    are different plucks with slightly different pickup weights."""
    root=string(key,duration,1+side)
    fifth=string(key+7,duration,2-side)
    upper=string(key+12,duration,side)
    seq=blank(len(root))
    cab=lp=dc=0.
    for j,(a,b,c) in enumerate(zip(root,fifth,upper)):
        driven=tanh((3.25+.67*side)*(a+.69*b+.5*c))
        cab+=.49*(driven-cab)
        lp+=.36*(cab-lp)
        dc+=.0081*(lp-dc)
        seq[j]=(lp-dc)*ease((len(root)-j)/1440)
    return seq


@cache
def arco(key, duration, narrow=False):
    """Three moving bow positions. Vary vibrato and harmonic weight."""
    size=samples(duration)
    data=blank(size)
    omega=tau*pitch(key)/FS
    for j in range(size):
        t=j/FS
        w=j*omega
        x=w+.051*sin(29*t+key)
        y=w*.9968+.09*sin(30.71*t+.27*key)
        z=w*1.0047+.102*sin(32.42*t+.71*key)
        env=ease(t/(.16 if narrow else .51))*ease((duration-t)/.416)
        color=(.64 if narrow else .34)+.17*sin(t*5.45+.26*key)
        tone=sin(x)+sin(y+.2)+sin(z-.3)
        edge=.76*sin(2*y)+.57*sin(3*x)+.34*sin(4*z)+.19*sin(5*y)
        data[j]=env*(tone*.31+color*edge*.43)*(.89+.09*sin(7.3*t+key))
    return data


@cache
def bass(key, duration):
    size=samples(duration)
    data=blank(size)
    f=pitch(key)
    sub=0.
    for j in range(size):
        t=j/FS
        w=tau*f*t-.29*exp(-76*t)
        env=ease(t/.011)*ease((duration-t)/.052)*exp(-.41*t)
        growl=tanh(2.05*(sin(w)+.67*sin(2*w+.31)+.29*sin(4*w)))
        sub+=.117*(growl-sub)
        data[j]=env*(.79*sin(w)+.4*sub+.133*sin(3*w))
    return data


@cache
def kit(part, variant):
    size=samples({'kick':.492,'crack':.44,'skin':.92,'rim':.178,
                  'chick':.132,'ride':.531,'splash':1.76,'snap':.215}[part])
    data=blank(size)
    rng=Random(part+'-'+str(variant))
    gain=(.983,1.,1.033)[variant]
    low=lit=0.
    for j in range(size):
        t=j/FS
        x=rng.uniform(-1,1)
        low+=.125*(x-low)
        lit+=.68*(x-lit)
        if part=='kick':
            a=tau*gain*(51*t+1.52*(1-exp(-58*t))+.281*(1-exp(-223*t)))
            v=tanh(1.77*sin(a))*exp(-10.9*t)+.34*x*exp(-475*t)
        elif part=='crack':
            a=tau*gain*(190*t+.436*(1-exp(-79*t)))
            wire=1.27*lit-.51*low
            v=wire*(1.19*exp(-15.4*t)+.33*exp(-32*abs(t-.029)))
            v+=(.945*sin(a)+.32*sin(1.62*a)+.14*sin(2.53*a))*exp(-21.2*t)
        elif part=='skin':
            w=tau*gain*((77+8*variant)*t+.93*(1-exp(-34*t)))
            v=(.74*sin(w)+.369*sin(1.59*w)+.145*sin(2.511*w))*exp(-6.1*t)
            v+=.58*lit*exp(-61*t)
        elif part=='rim':
            w=tau*gain*(510*t+.71*(1-exp(-89*t)))
            v=(sin(w)+.42*sin(2.08*w)+.277*lit)*exp(-48*t)
        elif part=='snap':
            v=(lit-low)*(.93*exp(-26*t)+.74*exp(-148*abs(t-.021)))
            v+=.39*sin(tau*(1240+17*variant)*t)*exp(-88*t)
        else:
            decay={'chick':46.,'ride':9.1,'splash':3.5}[part]
            metal=sin(tau*gain*6732*t+1.6*sin(tau*4217*t))
            splash=1.09*(x-lit)+.65*(lit-low)+.16*metal
            v=splash*exp(-decay*t)*(1+.159*sin(133*t))
        data[j]=v*ease(j/42)*ease((size-j)/1160)
    return data


class Desk:
    """Fixed sample-clock desk with pan, early reflections and a room send."""
    def __init__(self):
        self.left=blank(COUNT)
        self.right=blank(COUNT)
        self.aux=blank(COUNT)

    def lay(self, seconds, clip, level, pan=0., space=.13):
        start=round(seconds*FS)
        theta=(pan+1)*pi/4
        a=level*cos(theta)*sqrt(2)
        b=level*sin(theta)*sqrt(2)
        c=level*space
        left,right,send=self.left,self.right,self.aux
        for j in range(max(0,-start),min(len(clip),COUNT-start)):
            p=start+j
            y=clip[j]
            left[p]+=a*y
            right[p]+=b*y
            send[p]+=c*y

    def tone(self, seconds, name, note, length, level, pan=0., space=.18):
        if name in ('prism','reed','felt'):
            clip=tint(name,note,length)
        elif name in ('bow','soft'):
            clip=arco(note,length,name=='bow')
        elif name=='bass':
            clip=bass(note,length)
        elif name=='pluck':
            clip=string(note,length,0)
        elif name in ('amp1','amp2'):
            clip=electric(note,length,int(name[-1])-1)
        else:
            raise ValueError('Instrument not installed: '+name)
        self.lay(seconds,clip,level,pan,space)

    def drum(self, seconds, part, level, pan=0., space=.064):
        v=round(seconds*1139)%3
        self.lay(seconds,kit(part,v),level,pan,space)

    def hall(self):
        """Decorrelated combs with damped recirculation and an allpass tail."""
        for side, mix in enumerate((self.left,self.right)):
            wash=blank(COUNT)
            for voice,base in enumerate((2147,2963,3643,4357)):
                delay=base+side*(183+voice*36)
                state=blank(delay)
                pointer=0
                prior=0.
                feedback=.673-.024*voice
                weight=(.255,-.229,.201,.181)[voice]
                for i,s in enumerate(self.aux):
                    prior+=.47*(state[pointer]-prior)
                    state[pointer]=s+feedback*prior
                    wash[i]+=prior*weight
                    pointer+=1
                    if pointer==delay:
                        pointer=0
            for size in (431-80*side,761+60*side):
                state=blank(size)
                k=0
                for i,u in enumerate(wash):
                    out=state[k]-.57*u
                    state[k]=u+.57*out
                    wash[i]=out
                    k+=1
                    if k==size:
                        k=0
            for j,v in enumerate(wash):
                mix[j]+=1.16*v


# ---- Written parts: chord roots are separate from close upper voicings ----
CHANGES={
    'Bm': (35,(54,59,62,66,73)), 'G': (31,(55,59,62,66,69)),
    'D':  (38,(54,57,62,64,69)), 'A': (33,(52,57,61,64,71)),
    'A/C#':(37,(52,57,61,64,69)), 'D/F#': (30,(54,57,62,66,69)),
    'Em': (40,(52,55,59,62,66)), 'F#m': (30,(54,57,61,64,69)),
    'F#': (30,(54,58,61,64,70)), 'C': (36,(55,60,64,67,71)),
    'B5': (35,(54,59,66,71,78)), 'G/A':(33,(55,59,62,67,71)),
    'D9': (38,(54,57,61,64,69)), 'Gm': (31,(55,58,62,67,70)),
}


def bed(desk, t, chord, length, strength, patch='soft'):
    for i,key in enumerate(CHANGES[chord][1][:4]):
        desk.tone(t+.012*i,patch,key,length,strength*(1-.057*i),
                  (-.59,.36,-.19,.62)[i],.48)


def luster(desk, start, notes, points, level, name='prism'):
    for i,(n,t) in enumerate(zip(notes,points)):
        desk.tone(start+t,name,n,1.81,level*(1-.047*i),.48*sin(2.27*i+.38),.59)


def prelude(desk):
    # A semitone under a sustained fifth, a negative-space title, then open air.
    for j,ch in enumerate(("B5","C","F#","Bm")):
        t=1.5*j
        r,v=CHANGES[ch]
        bed(desk,t,ch,1.81,.077 if j!=3 else .032,"bow")
        desk.tone(t,"bass",r,1.32,.186 if j!=3 else .068)
        desk.drum(t,"skin",(.25,.174,.318,.088)[j],-.24,.52)
        desk.tone(t+.012,"felt",r+12,2.09,.126,-.23,.46)
    luster(desk,.169,[83,81,78,81],(0,.564,1.329,2.048),.101)
    luster(desk,4.5,[83,85,86,85],(0,.188,.376,.751),.107)
    desk.lay(1.24,kit("splash",2)[::-1],.14,.51,.25)


def memory(desk,start,chart,returning=False):
    # The acoustic pattern leaves a hole between the two short upstrokes.
    for j,ch in enumerate(chart):
        t=start+1.5*j
        r,v=CHANGES[ch]
        exposed=t in (12,13.5,18,109.5,111.)
        # Neither the camera's embrace nor the last reply needs a backbeat.
        strength={102.:.65,103.5:.73,105.:.85,106.5:.97,108.:.87,
                  109.5:.415,111.:.564,112.5:.795,114.:.67}.get(
                      t,.57 if exposed else 1.)
        bed(desk,t,ch,2.027,.053*strength)
        desk.tone(t,"felt",r+12,2.18,.109*strength,-.19,.52)
        desk.tone(t,"bass",r,1.339,.136*strength)
        for i,k in enumerate((0,3,6,8,10,14)):
            note=v[(0,2,3,1,4,2)[i]]
            when=t+k*SIXTEENTH+.008*sin(11.49*j+5.21*i)+(.014 if i in (1,5) else 0.)
            touch=(1.07,.83,.92,.78,1.,.731)[i]*(1.+.077*sin(7*i+4*j))
            # A thumb on the bass, a nail on the answering strings.
            pluck=string(note,.83,0 if i%2==0 or exposed else 1)
            desk.lay(when,pluck,.112*strength*touch,(-.47,.51)[i%2],.341)
            if i in (0,2,4) and not (returning and exposed and i==2):
                desk.tone(when+.024,"felt",note+12,1.41,.05*strength,.17,.45)
        if not exposed and t not in (6.,22.5,102.,114.):
            desk.drum(t,"kick",.191*strength)
            desk.drum(t+.754,"snap",.159*strength,-.21,.243)
            if j%2:
                desk.drum(t+1.219,"kick",.114*strength)
            for k in (2,6,9,10,14):
                desk.drum(t+k*SIXTEENTH,"chick",(.029 if k==9 else .061)*strength,.395)
    if not returning:
        luster(desk,12.452,[81,85,90],(0,.117,.293),.101,"reed")
        luster(desk,13.487,[79,78,74,69],(0,.199,.393,.726),.092,"reed")
        luster(desk,16.692,[78,81,85],(0,.183,.349),.108)
        luster(desk,21.,[83,81,78,81],(0,.5625,1.125,1.5),.061)
    else:
        luster(desk,106.5,[83,81,78,81],(0,.5625,1.125,1.5),.082)
        luster(desk,111.055,[78,81,86],(0,.177,.37),.07)


def omens(desk):
    for j,ch in enumerate(("Bm","G","C","F#","Em","G","B5","F#","G","A")):
        t=24+1.5*j
        r,v=CHANGES[ch]
        level=.58+.041*j
        bed(desk,t,ch,1.887,.079*level,"bow")
        desk.tone(t,"bass",r,1.389,.201*level)
        desk.drum(t,"skin",.287*level,-.14,.391)
        for k in range(1+j//2):
            dt=k*1.5/(1+j//2)
            desk.tone(t+dt,"reed",v[(1,2,3,2,4)[k%5]],.671,.082,.46*cos(k*3),.327)
            if j>3:
                desk.drum(t+dt,"crack" if k%2 else "skin",.134*level,.36*sin(4*k))
        if j>4:
            desk.drum(t+.75,"kick",.266)
    desk.lay(31.24,kit("splash",0)[::-1],.17,-.48,.33)
    desk.lay(37.24,kit("splash",1)[::-1],.15,.31,.29)


def surge(desk, start, progress, full=False):
    """160 BPM, straight sixteenths; the guitars answer, not double, the bass."""
    s=SIXTEENTH
    for j,ch in enumerate(progress):
        t=start+j*16*s
        root,keys=CHANGES[ch]
        guitar=root+12 if root<36 else root
        portrait=t in (45.,96.)
        drive=(.83 if full else .893)*(.47 if portrait else 1.)
        # Leave the final quarter of a bar open for the white-out.
        if t==97.5:
            for k in (0,2,4,5):
                desk.drum(t+k*s,'skin',.177+.034*k)
                desk.tone(t+k*s,'pluck',keys[k%5]+12,.155,.16)
            continue
        cymbals=(.86 if full else 1.)*(.57 if portrait else 1.)
        bed(desk,t,ch,1.884,.058*drive,'bow')
        for tick in ((0,3,7,8,11,14),(0,2,6,9,10,14),(0,5,6,8,11,15),(0,3,6,8,13))[j%4]:
            if t+tick*s in (41.25,91.875) or (portrait and tick>0):
                continue
            desk.drum(t+tick*s,'kick',.444 if tick in (0,8) else .354)
        for tick in (4,12):
            if t+tick*s in (41.25,91.875) or portrait:
                continue
            desk.drum(t+tick*s,'crack',.262*cymbals,.046,.207)
            desk.drum(t+tick*s+.017,'snap',.186*cymbals,-.25,.23)
        if j%4==0 and not portrait:
            desk.drum(t,'splash',.186*cymbals,-.34,.32)
        if j%4==3:
            for k in range(4):
                desk.drum(t+(12+k)*s,'skin' if k%2 else 'crack',
                          (.091+.028*k)*cymbals,.399-.26*k,.187)
        for k in range(0,16,2):
            desk.drum(t+s*k+.004*sin(11*k+7.97*j),'ride' if k==6 else 'chick',
                      (.052 if k%4 else .083)*cymbals,.38,.083)
            if k%4==2:
                desk.tone(t+s*k,'pluck',keys[(4,2,3,1)[k//4]]+12,
                          .45,.061*drive,-.42*cos(k),.291)
        bass_ticks=((0,3,6,8,11,14),(0,2,6,10,13,15))[j%2]
        for k,u in enumerate(bass_ticks):
            stop=bass_ticks[k+1] if k+1<len(bass_ticks) else 16
            note=root+(12 if k==5 and j%3 else 0)
            desk.tone(t+s*u+.004,'bass',note,(stop-u)*s-.005,.159 if portrait else .224)
        pairs=((0,5,8,11,14),(0,3,6,8,13),(0,3,7,10,14),(0,5,8,11))[j%4]
        for k,u in enumerate(pairs):
            if t+s*u in (41.25,91.875) or (portrait and k not in (0,3)):
                continue
            hold=.287 if k==0 or u==8 else .162
            note=guitar+(7 if k==4 and j%2 else 0)
            stroke=drive*(1+.078*cos(4.33*k+2.41*j))
            desk.tone(t+s*u,'amp1',note,hold,.154*stroke,-.83,.116)
            desk.tone(t+s*u+.011+.003*sin(4.61*k+3*j),'amp2',note,hold,.148*stroke,.83,.119)
        if not full:
            # Broken extensions of the currently sounding chord.
            top=tuple(keys[k]+12 for k in ((1,2,3,4,3) if j%2 else (4,2,1,2,0)))
            for u,note in zip((0,3,6,9,12),top):
                desk.tone(t+s*u,'reed',note,.472,.072 if portrait else .12,.164,.268)
                desk.tone(t+s*u+.14,'pluck',note,.28,.043 if portrait else .061,-.45,.32)


def void(desk):
    for j,ch in enumerate(("G","A","B5","C","Gm","F#")):
        t=48+1.5*j
        r,v=CHANGES[ch]
        bed(desk,t,ch,1.92 if j<5 else .781,.074,"bow")
        desk.tone(t,"bass",r,1.33 if j<5 else .667,.163)
        for k in range(6 if j<5 else 3):
            desk.tone(t+k*.231,"prism",v[(0,2,3,4,3,1)[k]]+12,1.311,.061,.57*cos(2.64*k),.724)
        if j in (1,2,4):
            desk.drum(t,"skin",.274,.24,.391)
    desk.lay(49.24,kit("splash",2)[::-1],.153,.371,.31)


def farewell(desk):
    # A single low note survives the cut to rain, then only the after-ring.
    for j,ch in enumerate(("Bm","D/F#","G","A","D9","Gm","Bm","F#m","G")):
        t=57+j*1.5
        r,v=CHANGES[ch]
        desk.tone(t,"felt",r+12,3.068,.103 if j<6 else .075,-.191,.696)
        if j in (1,2,3,4,5):
            bed(desk,t,ch,2.318,.035)
        if j<7:
            for k,delay in enumerate((.173,.563,.947,1.283)):
                # Play a little behind the surf, then let the last arpeggio die.
                when=t+delay+.041*sin(2.56*k+.97*j)+.011*j
                desk.tone(when,"felt",v[(1,3,2,4)[k]],2.119,
                          (.088,.069,.056,.039)[k],.26*cos(k*2.3),.71)
    luster(desk,59.25,[83,81,78,81],(0,.5625,1.125,1.5),.054)


def build_up(desk, start, chart):
    for j,ch in enumerate(chart):
        t=start+1.5*j
        root,keys=CHANGES[ch]
        q=j/(len(chart)-1)
        intensity=.51+.49*q
        last=j==len(chart)-1
        bed(desk,t,ch,1.123 if last else 1.898,.095*intensity,'bow')
        desk.tone(t,'bass',root,1.04 if last else 1.493,.227*intensity)
        if j==0:
            desk.drum(t,'splash',.115,.26,.46)
        ticks=(4,8,12,16)[round(q*3)]
        for k in range(ticks):
            z=k*1.5/ticks
            if last and z>=1.07:
                continue
            desk.drum(t+z,'skin' if j==0 else 'crack',
                      (.137 if k%2 else .195)*intensity,.27*sin(2.16*k),.168)
            desk.tone(t+z,'pluck',keys[(0,1,2,3,4,2)[k%6]]+12,.29,
                      .12*intensity,.64*sin(k),.305)
        for k in range(3 if last else 4):
            desk.drum(t+.375*k,'kick',.308*intensity)
    desk.lay(start+len(chart)*1.5-2.13,kit('splash',2)[::-1],.207,.38,.199)


def band(desk):
    prelude(desk)
    memory(desk,6,("D9","A/C#","Bm","G","Em","A","D/F#","G","Em","F#m","G","A"))
    omens(desk)
    surge(desk,39,("Bm","G","D","A","Em","F#"))
    void(desk)
    farewell(desk)
    build_up(desk,72,("Bm","F#m","G","A"))
    surge(desk,78,("G","A","F#m","Bm","D","D/F#","Em","G/A",
                   "G","A","D/F#","Bm","Em","F#"),full=True)
    bed(desk,99,"B5",3.67,.044)
    desk.tone(99,"felt",47,3.91,.127,-.37,.71)
    luster(desk,99.38,[83,81,78,81],(0,.5625,1.125,1.5),.071)
    memory(desk,102,("G","A","Bm","D/F#","G","Em","A","D9","G"),True)
    bed(desk,115.5,"D9",4.46,.051)
    desk.tone(115.5,"felt",50,4.47,.109,-.18,.61)
    luster(desk,116,[83,81,78,81,74],(0,.5625,1.125,1.5,2.344),.09)


# ---- Vocal session: the lyric is in SONG.md -------------------------------
def inhale(span, seed, closed=False):
    """Close-mic intake, teeth opening before the lower throat does."""
    x=blank(samples(span))
    rng=Random(seed)
    lip=breath=chest=air=0.
    contour=rng.uniform(-.13,.14)
    for i in range(len(x)):
        u=i/len(x)
        z=2*rng.random()-1
        if i%32==0:
            mouth=ease(u*1.24)
            a=2*sin(pi*((282 if closed else 457)+217*mouth)/FS)
            b=2*sin(pi*(2030-732*mouth+541*contour)/FS)
            edge=ease(u/.46)*ease((1-u)/.51)
            edge*=.61+.36*ease((u-.32)/.39)+.11*sin(12.7*u+seed)
        lip+=b*breath
        breath+=b*(z-lip-.261*breath)
        chest+=a*air
        air+=a*(z-chest-.233*air)
        x[i]=edge*(.69*air+.34*breath+.053*z)*ease((1.-u)/.037)
    return x


def voice(desk, at, line, power, *, width=0., under=(), wet=.44, seed=None,
          airy=False, pickup=True, dry=False):
    if seed is None:
        seed=round(at*149)
    entry=round(at*1000)
    marks=MARKS[entry]
    if not dry and pickup and entry not in (13736,17930,26947,42061,51390,92917,104957,111415):
        breath=.161+.139*sin(seed*.361)**2
        air=.085 if entry in (63194,71912,113985) else .048 if airy else .033
        desk.lay(at-breath-.013,inhale(breath,seed,airy),power*air,-.071,.23)
    drive=.17 if airy else 1. if power>.75 else .51
    vowel=solo(line,take=seed,brightness=.79+.315*drive,
               breath=.108-.046*drive,drive=drive,marks=marks,fracture=BREAKS.get(entry))
    for i,x in enumerate(vowel,samples(at)):
        desk.lead[i]+=power*x
    if dry:
        return

    # The exposed solo belongs closer than the full chorus. The dry render
    # above retains the unbalanced take, before faders and room returns.
    power*=.912 if width else .93 if airy else .971
    desk.lay(at,vowel,power,0.,wet)
    # One bounce from each wall, not a second voice. Keep the sung replies
    # near the camera, but throw the two calls farther back in the street.
    close=.46 if entry in (63194,108047,111415,113985) else 1.
    desk.lay(at+.0169,vowel,power*.069*close,-.67,.09)
    desk.lay(at+.0243,vowel,power*.047*close,.73,.09)
    # Two taps at dotted eighths in the fast metre, quieter than the room.
    desk.lay(at+.28125,vowel,power*.077*close,.57,.48)
    desk.lay(at+.5625,vowel,power*.041*close,-.61,.52)
    if width:
        left=solo(line,take=seed+7001,size=.969,brightness=.833,breath=.056,detune=-.069,marks=marks)
        right=solo(line,take=seed+8003,size=1.026,brightness=.936,breath=.061,detune=.047,marks=marks)
        desk.lay(at-.009,left,power*width*.845,-.72,wet+.211)
        desk.lay(at+.018,right,power*width*.845,.72,wet+.199)
    if under:
        if len(under)!=len(line):
            raise ValueError(f'Harmony out of sync at {at}')
        lower=tuple((m[0],n,m[2]) for m,n in zip(line,under))
        harmony=solo(lower,take=seed+271,size=.953,brightness=.794,breath=.054,marks=marks)
        desk.lay(at+.026,harmony,power*(.233 if airy else .327),-.23,wet+.238)


def vocal_book(emit):
    """One schedule for the full song, dry audition, and window checks."""
    def part(t,text,keys,counts,p=.673,**kwargs):
        emit(t,melody(text,keys,counts),p,**kwargs)
    part(.348,"o a a",[59,60,58],[10,10,16],.382,airy=True,wet=.91)
    part(4.384,"no ro i",[71,69,66],[4,3,8],.477,airy=True,wet=.67)
    part(6.106,"ka ze ni yu re ru",[66,69,71,69,64,61],[4,3,4,4,5,9],airy=True)
    part(8.968,"ki mi no ka mi",[62,66,69,71,67],[4,3,6,5,12],pickup=False)
    part(13.736,"a a",[64,61],[4,7],.397,airy=True)
    part(14.931,"te o fu ru",[66,69,71,74],[4,5,6,14],under=(62,66,67,71))
    part(17.93,"ki mi ni",[67,66,64],[4,4,4],.596)
    part(20.55,"ma ta a shi ta",[66,69,71,73,69],[4,3,6,4,13],.677,under=(62,66,67,69,64))
    part(24.119,"yo ru ga o chi ru",[62,61,59,62,66,62],[4,3,6,4,4,8],.584,airy=True)
    part(26.947,"ka ge ga ha shi ru",[60,64,67,66,61,58],[4,4,6,3,4,9],.638)
    part(29.936,"ko e o ki ka se te",[64,66,67,69,71,69,67],[3,4,4,3,3,4,9],.714)
    part(35.917,"ko ko ni i ru yo",[67,69,71,73,71,69],[4,3,4,5,4,10],.762,width=.114)
    part(39.084,"ha shi re",[66,69,71],[3,3,12],.789,wet=.43)
    part(42.061,"ha shi re",[69,71,73],[3,3,13],.79,wet=.43,under=(66,67,69))
    part(45.297,"ma da",[71,70],[6,11],.713,airy=True,wet=.62)
    part(48.066,"so ra no a o ga",[67,71,74,73,69,64],[4,3,4,6,4,9],.711,wet=.64)
    part(51.39,"to o ku na ru",[66,69,71,67,64],[5,4,4,5,13],.636,wet=.782,airy=True)
    part(57.137,"na mi no o to",[59,62,66,64,62],[4,4,4,6,10],.586,airy=True)
    part(60.022,"o bo e te ru",[59,62,67,66,64],[3,4,5,3,8],.594,airy=True,pickup=False)
    part(63.194,"sa yo na ra",[66,64,62,58],[4,5,6,13],.628,airy=True,wet=.64)
    for k,line in enumerate(REFRAIN):
        emit(71.912+3*k,line,.796+.019*k,width=.167+.019*k,
              under=PARTS[k],wet=.343,seed=1698+k,pickup=k in (0,2,4))
    for k,line in enumerate(REFRAIN[:2]):
        emit(89.917+3*k,line,.898,width=.213,under=PARTS[k],wet=.296,seed=275+k)
    part(95.943,"yo bu yo",[67,69,73],[4,4,15],.894,width=.19,under=(64,66,70))
    part(99.507,"a a",[66,59],[8,13],.457,airy=True,wet=.86,pickup=False)
    part(102.056,"ki mi no te ga",[62,66,67,69,64],[3,4,5,6,11],.629,airy=True)
    part(104.957,"a ta ta ka i",[66,69,71,69,66],[3,4,4,6,11],under=(62,66,67,66,62))
    part(108.047,"ta da i ma",[67,71,69,67],[4,4,4,9],.621)
    part(111.415,"o ka e ri",[64,66,69,66],[4,4,6,8],.588,airy=True)
    part(113.985,"ma ta a shi ta",[67,69,71,69,62],[4,4,6,6,22],.589,airy=True,
         under=(62,66,67,66,54),wet=.601)


def singers(desk,dry=False):
    desk.lead=blank(COUNT)
    def perform(t,line,level,**kw):
        voice(desk,t,line,level,dry=dry,**kw)
    vocal_book(perform)
    export(MASTER/"Voice.wav",COUNT,(desk.lead,))
    del desk.lead


def song():
    desk=Desk()
    band(desk)
    print('Orchestration complete.',flush=True)
    singers(desk)
    print('Solo and harmonies complete.',flush=True)
    desk.hall()
    print('Hall complete.',flush=True)
    return desk


def peak_kernels():
    """Fractional offsets between two samples, using a 32-tap windowed sinc."""
    for fraction in (.25,.5,.75):
        row=[]
        for m in range(-15,17):
            x=pi*(m-fraction)
            row.append((sin(x)/x)*(.5+.5*cos(x/16.)))
        scale=sum(row)
        yield tuple(v/scale for v in row)


QUARTERS=tuple(peak_kernels())


def peak_scan(channel,hot=.54):
    """Probe both neighbouring intervals of hot samples. This is a local
    interpolation check for overshoot, not a certified true-peak meter."""
    end=len(channel)-17
    previous=-1
    for i,x in enumerate(channel):
        if -hot<x<hot:
            continue
        for n in (i-1,i):
            if n==previous or n<15 or n>end:
                continue
            previous=n
            packet=channel[n-15:n+17]
            top=max(abs(sum(a*b for a,b in zip(packet,row))) for row in QUARTERS)
            yield n,max(top,abs(x))


def protect_transients(left,right):
    """Only trim events that would reconstruct above the ceiling. A linked,
    zero-latency offline envelope avoids moving the transient or the pan."""
    ceiling=.834
    cuts={}
    for channel in (left,right):
        for index,peak in peak_scan(channel):
            if peak>ceiling:
                cuts[index]=min(cuts.get(index,1.),ceiling/peak)
    if not cuts:
        return
    attack,hold,release=samples(.0028),samples(.0012),samples(.024)
    gains={}
    for at,ratio in cuts.items():
        for n in range(max(0,at-attack),min(len(left),at+hold+release)):
            factor=ease((at-n)/attack) if n<at else ease((n-at-hold)/release)
            gains[n]=min(gains.get(n,1.),ratio+(1.-ratio)*factor)
    for n,factor in gains.items():
        left[n]*=factor
        right[n]*=factor


def finish(music, filename, world=None):
    """Stereo-linked compressor. High-pass infrasonic drift, then soft knee."""
    y=blank(COUNT)
    z=blank(COUNT)
    a=b=0.
    env=.03
    for i,(l,r) in enumerate(zip(music.left,music.right)):
        if world is not None:
            keep=world.music[i]
            l=keep*l+world.left[i]
            r=keep*r+world.right[i]
        a+=.002*(l-a)
        b+=.002*(r-b)
        l-=a
        r-=b
        detector=l*l+r*r
        env+=(detector-env)*(.0054 if detector>env else .00026)
        # The soft ceiling keeps a little headroom for encoding. Never
        # compress the two sides independently when a sound crosses frame.
        strength=1.541/(1+.75*max(0.,sqrt(env)-.369))
        fade=.831*ease(i/2400)*ease((COUNT-i)/51500)
        y[i]=fade*tanh(strength*l)
        z[i]=fade*tanh(strength*r)
    protect_transients(y,z)
    export(MASTER/filename,COUNT,(y,z))

# ---- Foley: no input files; every event is a wave or a moving band of air ----
# Mirrored from the shot list. Slips displace air but never make contact.
# The four cue columns are checked against src/duel.js in --verify. The
# second exchange is not an alternating left-right game: read the actual side.
A = ((40.5,1,'jab','block'),(41.25,-1,'hook','slip'),(42,1,'spin','hit'),
     (42.75,-1,'kick','block'),(43.5,1,'cross','hit'),(44.25,-1,'rise','block'),
     (47.25,1,'jab','launch'))
B = ((91.5,1,'spin','block'),(91.875,-1,'cross','slip'),(92.25,-1,'hook','block'),
     (92.625,1,'kick','hit'),(93,1,'cross','hit'),(93.375,1,'jab','hit'),
     (93.75,1,'rise','hit'),(94.125,1,'hook','launch'),(98.25,1,'clash','clash'))


def walk_prints():
    """One time at each foot's entry into stance. Distinct strides in streetActing.js."""
    for i,(rate,phase) in enumerate(((1.025,-.026),(1.083,.341),(1.165,.723))):
        for step in range(10):
            t=9+(.5*step-phase)/rate
            if 9<=t<12:
                yield t,i,step%2


def guarded_prints():
    """Inverting fatigue.js rather than laying down evenly spaced shoes."""
    for contact in (.454,.954,1.454):
        a,b=0.,2.25
        for _ in range(40):
            mid=(a+b)/2
            phase=.327+.697*mid-.059*ease((mid-.471)/.619)-.134*ease((mid-1.83)/.531)
            if phase<contact:
                a=mid
            else:
                b=mid
        yield 57.+(a+b)/2


def wet_prints():
    """Road distances and phases from gait.js, including the collecting paw."""
    lead,cut,launch=33.981,36.,37.17
    span,speed=255*8.31,3375.
    accel=speed/(cut-lead)
    p0=.23
    p1=p0+.5*speed*(cut-lead)/span
    yield 34.391,-1,False
    for side in (-1,1):
        for rear in (False,True):
            for step in range(1,5):
                ph=step-(.52 if rear else .031)-.068*side
                t=(lead+sqrt(2*(ph-p0)*span/accel) if ph<p1
                   else cut+(ph-p1)*span/speed)
                if t<launch:
                    yield t,side,rear


# Stance-time control data, not sound. Stereo side is the projected
# location at contact. Verified against the posed geometry on --verify.
# [seconds, strength, drift in mm/s, boot, taking off, stereo]
STANCE=(
    (39.0331611, 0.599, -427, 'y1', 0, 0.197),
    (39.2414944, 0.658, -136, 'y0', 0, -0.213),
    (39.4498278, 0.622, -142, 'y1', 0, -0.128),
    (39.6581611, 0.658, -136, 'y0', 0, -0.105),
    (39.8664944, 0.622, -142, 'y1', 0, -0.079),
    (40.0748278, 0.662, -146, 'y0', 0, -0.093),
    (40.2831611, 0.666, -272, 'y1', 0, -0.163),
    (40.4914944, 0.715, -303, 'y0', 0, -0.107),
    (40.8645377, 0.257, 14, 'y0', 0, -0.092),
    (40.8648436, 0.334, 53, 's0', 0, 0.094),
    (41.2330884, 0.394, 244, 's1', 0, 0.19),
    (41.2676564, 0.313, -7, 'y0', 1, -0.098),
    (41.4702251, 0.369, -411, 'y1', 1, -0.221),
    (41.6148436, 0.458, 427, 's1', 0, 0.305),
    (41.9830884, 0.373, 172, 's0', 0, 0.124),
    (42.2597126, 0.628, -415, 'y1', 0, -0.295),
    (42.3258891, 0.518, 559, 's1', 0, 0.369),
    (42.3648436, 0.517, -31, 'y0', 0, -0.072),
    (42.3812103, 0.484, -711, 's0', 1, 0.029),
    (42.7330884, 0.397, -251, 'y1', 0, -0.227),
    (43.1148048, 0.496, 87, 's0', 0, 0.122),
    (43.1148436, 0.329, -38, 'y0', 0, -0.122),
    (43.4830884, 0.403, -269, 'y1', 0, -0.344),
    (43.4830884, 0.442, 384, 's1', 0, 0.219),
    (43.8646514, 0.275, 29, 's1', 0, 0.315),
    (43.8647971, 0.302, -9, 'y0', 0, -0.121),
    (44.2327539, 0.253, 13, 's0', 0, 0.153),
    (44.2329509, 0.282, 24, 'y1', 0, -0.124),
    (46.6946389, 0.391, -170, 'y0', 0, 0.124),
    (46.6946389, 0.39, 169, 's0', 0, 0.72),
    (46.9987112, 0.47, -282, 'y1', 0, -0.1),
    (46.9987112, 0.471, 284, 's1', 0, 0.72),
    (47.2257289, 0.476, -289, 'y0', 0, -0.08),
    (47.2257289, 0.475, 287, 's0', 0, 0.176),
    (90.0331611, 0.608, -454, 'y1', 0, -0.092),
    (90.2414935, 0.67, -173, 'y0', 0, -0.16),
    (90.4497932, 0.589, -181, 'y1', 0, -0.165),
    (90.658102, 0.464, -157, 'y0', 0, -0.199),
    (90.8001818, 0.581, 711, 'y0', 1, -0.289),
    (90.8664916, 0.602, -183, 'y1', 0, -0.127),
    (90.9702579, 0.393, 711, 'y1', 1, -0.188),
    (91.6457626, 0.488, 103, 'y1', 0, -0.195),
    (91.6823799, 0.572, 568, 's1', 0, 0.345),
    (91.6849105, 0.912, 180, 'y0', 0, -0.044),
    (91.8665017, 0.568, 545, 's0', 0, 0.168),
    (91.8665154, 0.438, 131, 'y1', 0, -0.128),
    (92.0570635, 0.284, 109, 's1', 0, 0.251),
    (92.0573312, 0.524, -561, 'y1', 0, -0.263),
    (92.2411812, 0.254, 23, 's0', 0, 0.091),
    (92.241529, 0.622, -585, 'y0', 0, -0.2),
    (92.4129446, 0.559, -257, 'y1', 0, -0.214),
    (92.4142264, 0.538, 711, 'y0', 1, -0.188),
    (92.4322195, 0.312, 95, 's0', 0, 0.135),
    (92.6163994, 0.319, -54, 's1', 0, 0.189),
    (92.8074218, 0.677, 703, 's1', 0, 0.391),
    (92.8098855, 0.912, 711, 'y0', 0, -0.09),
    (92.9915442, 0.699, 711, 's0', 0, 0.105),
    (92.9915445, 0.527, 273, 'y1', 0, -0.335),
    (93.1824218, 0.499, -129, 'y0', 0, -0.197),
    (93.1824218, 0.707, 711, 's1', 0, 0.559),
    (93.3665442, 0.49, -156, 'y1', 0, -0.434),
    (93.3665442, 0.707, 711, 's0', 0, 0.206),
    (93.5574218, 0.504, -143, 'y0', 0, -0.104),
    (93.5574218, 0.675, 689, 's1', 0, 0.652),
    (93.7415442, 0.68, 671, 's0', 0, 0.264),
    (93.7415443, 0.542, 325, 'y1', 0, -0.115),
    (93.9324218, 0.476, -61, 'y0', 0, 0.048),
    (93.9324218, 0.762, 711, 's1', 0, 0.565),
    (94.1165442, 0.456, 711, 's0', 0, 0.133),
    (94.1165444, 0.329, 262, 'y1', 0, -0.156),
)

def sprint_prints(start):
    """Solve the approach's foot phase for zero (not the drum grid)."""
    for j in range(6):
        elapsed=(.5*j+.08)/2.4
        if start==90 and elapsed>.97:
            break  # turn already airborne
        yield start+elapsed,j


# Two broad resonances, their damping, contact density, high-band level.
SURFACES={
    'wool':    ( 624, 2388,.72,.61, 158,.84),
    'grain':   ( 413, 3189,.64,.52, 318,.62),
    'sleeve':  ( 928, 3912,.69,.53, 253,.87),
    'snow':    ( 417, 2227,.43,.39, 631,.55),
    'leather': ( 275, 1366,.43,.61,  96,.76),
    'slap':    ( 788, 3117,.49,.56, 113,.94),
    'water':   ( 547, 2274,.49,.34, 274,.84),
    'paper':   (1291, 3732,.53,.39, 389,.74),
    'glass':   (1592, 4889,.16,.14, 106,.83),
    'lip':     ( 834, 2072,.56,.51,  88,.51),
    'steel':   (1862, 5107,.13,.23, 143,.92),
}


class World(Desk):
    def __init__(self):
        super().__init__()
        self.music=array('f',[1.])*COUNT
        self.rand=Random(503)

    def open_space(self, point, amount, fade_in, after, hold=.0):
        """Make a hole in the band, keeping the two channels phase-locked."""
        a=round((point-fade_in)*FS)
        b=round((point+hold+after)*FS)
        p=round(point*FS)
        q=round((point+hold)*FS)
        for j in range(max(0,a),min(b,COUNT)):
            k=ease((j-a)/(p-a)) if j<p else ease((b-j)/(b-q)) if j>q else 1.
            self.music[j]=min(self.music[j],1-amount*k)

    def pan(self, time, mono, level, start, finish, reflection=0.):
        """A moving mono source with a quiet cross-channel wall reflection."""
        n=len(mono)
        index=round(time*FS)
        echo=round(FS*(.054+.014*abs(start)))
        for j,v in enumerate(mono):
            i=index+j
            if not 0<=i<COUNT:
                continue
            x=start+(finish-start)*j/n
            a=level*v*sqrt(1-x)
            b=level*v*sqrt(1+x)
            self.left[i]+=a
            self.right[i]+=b
            if reflection and i+echo<COUNT:
                self.right[i+echo]+=reflection*a
                self.left[i+echo]+=reflection*b

    def air(self, t, span, low_hz, high_hz, amplitude, attack, start, finish,
            *, width=.49, reflection=.117, curled=False):
        """Moving state-variable filter. Normalize energy as the aperture changes."""
        n=samples(span)
        mono=blank(n)
        rng=self.rand.random
        y=z=0.
        for j in range(n):
            u=j/n
            x=sin(pi*u) if curled else ease(u)
            if not j%32:
                hz=low_hz+(high_hz-low_hz)*x
                f=2*sin(pi*hz/FS)
                makeup=sqrt(width/f)
            w=2*rng()-1
            z+=f*y
            y+=f*(w-z-width*y)
            shape=(u/attack if u<attack else (1-u)/(1-attack))
            mono[j]=makeup*y*shape**1.43
        self.pan(t,mono,amplitude,start,finish,reflection)

    def curve(self, t, span, f_start, f_end, level, pan=0., decay=2.7,
              attack=.003, travel=None, breath=0.):
        """Integrated cubic ease in frequency and a smooth release."""
        n=samples(span)
        mono=blank(n)
        phase=0.
        for j in range(n):
            x=j/n
            f=f_start+(f_end-f_start)*ease(x)
            phase+=tau*f/FS
            p=phase+breath*sin(3.203*phase)
            env=ease(x*span/attack)*ease((1-x)*5.5)*exp(-decay*x)
            mono[j]=env*(sin(p)+.11*sin(1.9981*p+.24))
        if travel is None:
            self.lay(t,mono,level,pan,0.)
        else:
            self.pan(t,mono,level,pan,travel,.094)

    def metal(self, t, fundamental, strength, life, side):
        # Strike a tiny dish; the shortest partials point to the contact.
        for ratio,amp in ((1.,1.),(1.531,.49),(2.42,.37),(4.176,.21),(5.783,.13)):
            f=fundamental*ratio
            self.curve(t,life/sqrt(ratio),f,.986*f,strength*amp,
                       side,decay=4.2,attack=.0017,breath=.042)

    def pearl(self, t, base, level, side):
        self.air(t,.022,1900,4100,level*.711,.096,side,side)
        self.curve(t+.009,.123,base,1.891*base,level,side,4.,.003)
        self.curve(t+.017,.209,base*1.91,1.26*base,level*.217,-side,3.9,.013)

    def birds(self, dates):
        for t in dates:
            a=self.rand.uniform(-.71,.71)
            f=self.rand.uniform(1736,2442)
            self.curve(t,.116,f*.91,f*1.47,.021,a,2.,.031,breath=.071)
            self.curve(t+.111,.106,f*1.31,f*.97,.014,a,1.7,.018)

    def shower(self,start,end,volume,hang=False):
        # Stereo curtain plus separate, sparse droplets on nearby surfaces.
        n=samples(end-start)
        for side in (-.87,.87):
            layer=blank(n)
            p=q=r=0.
            for j in range(n):
                w=self.rand.random()*2-1
                p+=.048*(w-p)
                q+=.606*(w-q)
                r+=.004*(w-r)
                t=j/FS
                env=ease(t/1.44)*ease((end-start-t)/1.271)
                gust=.86+.09*sin(t*3.49+side)+.11*sin(t*1.59+1.)
                if hang:
                    # Ease the close curtain away with the suspended drops.
                    freeze=ease((t+start-69.55)/.56)*ease((71.96-t-start)/.77)
                    env*=1-.873*freeze
                layer[j]=env*gust*(q-p+2.61*r)
            self.lay(start,layer,volume,side,.0)
        for j in range(int((end-start)*22)):
            t=self.rand.uniform(start,end)
            side=self.rand.uniform(-.92,.92)
            f=self.rand.uniform(740,2850)
            if hang and 69.51<t<71.21:
                continue
            upward=hang and t>=71.21
            gate=ease((t-start)/.629)*ease((end-t)/.37)
            self.air(t,self.rand.uniform(.017,.065),f if upward else f*1.48,
                     f*1.37 if upward else f,gate*volume*self.rand.uniform(.23,.78 if upward else 1.23),
                     .83 if upward else .047,side,side,width=.28)

    def breaker(self,t,span,strength):
        """A rolling front, separate foam edges, then a slower undertow.
        The two banks don't crest at the same time or share a random source."""
        n=samples(span)
        for side in (-.83,.83):
            bank=blank(n)
            rng=Random(samples(t)+int(719*side))
            low=mid=bright=dc=0.
            for j in range(n):
                w=2*rng.random()-1
                low+=.028*(w-low)
                mid+=.146*(w-mid)
                bright+=.579*(w-bright)
                dc+=.004*(w-dc)
                if j%48==0:
                    u=j/n
                    shift=.029*side
                    rise=ease((u+shift)/.247)*ease((1.-u)/.747)
                    curl=ease((u+shift-.125)/.183)*ease((.832-u)/.497)
                    fall=ease((u+shift-.297)/.371)*ease((1.-u)/.364)
                    ripples=.87+.116*sin(21.8*u+side)+.053*cos(68.4*u+.57*side)
                bank[j]=(rise*(3.47*(low-dc)+1.47*(mid-low))
                         +(.62*curl+.27*fall)*ripples*(bright-mid)
                         +1.79*fall*(low-dc))
            self.lay(t,bank,strength,side,0.)
        for k in range(11):
            dt=self.rand.uniform(.193,.66)*span
            edge=self.rand.uniform(-.87,.87)
            self.surface(t+dt,self.rand.uniform(.124,.363),'water',
                         strength*self.rand.uniform(.11,.39),edge,.65*edge,True)

    def embers(self,t,span,level):
        """Intermittent flecks in the gaps around the low opening of the shrine."""
        rng=Random(samples(t))
        for _ in range(round(span*7.5)):
            u=rng.random()
            side=rng.uniform(-.79,.79)
            gain=level*rng.uniform(.34,1.)*sin(pi*u)**.43
            a=t+span*u
            self.surface(a,rng.uniform(.028,.115),'paper',gain,side)
            if rng.random()<.31:
                self.surface(a+.017,.049,'grain',gain*.73,side*.94)
                self.curve(a+.006,.026,rng.uniform(711,1732),277,gain*.44,side,3.6,.001)

    def surface(self,t,span,name,level,side,finish=None,swipe=False):
        """Small contacts excite damped modes. A continuous brush is a cloud
        of short strokes, not a white-noise sweep or a pitched oscillator."""
        n=samples(span)
        grain=blank(n)
        rng=Random(f'{name}/{samples(t)}/{n}')
        body,edge,d1,d2,rate,glint=SURFACES[name]
        voice=rng.uniform(.89,1.12)
        # Impulses are denser where the material compresses. A short direct
        # flap distinguishes a slap or footfall from a long cloth gesture.
        for k in range(max(7,int(span*rate))):
            at=0 if k==0 else int(n*rng.random()**(1.11 if swipe else 1.74))
            ring=samples(rng.uniform(.001,.013 if swipe else .006))
            weight=rng.uniform(.17,1.) if k else 1.
            for i in range(min(n-at,ring)):
                grain[at+i]+=weight*sin(pi*i/ring)**1.46
        low=mid=high=top=prev=0.
        for i,g in enumerate(grain):
            u=i/n
            if i%32==0:
                bend=voice*(1+.067*sin(13*u)+.043*cos(27*u)-.225*u)
                f1=2*sin(pi*body*bend/FS)
                f2=2*sin(pi*edge*bend/FS)
                w1=sqrt(d1/f1)
                w2=glint*sqrt(d2/f2)
                env=(sin(pi*u)**1.63 if swipe else
                     ease(i/61)*exp(-3.17*u)*ease((1-u)/.16))
            x=(2*rng.random()-1)*(.271+.73*g)
            low+=f1*mid
            mid+=f1*(x-low-d1*mid)
            high+=f2*top
            top+=f2*(x-high-d2*top)
            grain[i]=env*tanh(1.49*(w1*mid+w2*top+.104*(x-prev)))
            prev=x
        self.pan(t,grain,level,side,side if finish is None else finish,.069)

    def foot(self,t,side,level,wet=False,heavy=False):
        """Sole, grit, toe roll. A separate small drop canopy follows a wet pad."""
        root=123 if heavy else 208
        root*=1+.112*sin(53*t)
        self.surface(t,.134,'leather',level*.91,side)
        self.curve(t+.001,.137 if heavy else .089,root,.48*root,.59*level,side,3.49,.002,
                   breath=.189)
        if not wet:
            self.surface(t+.017,.123,'grain',level*.62,side,.77*side)
            self.surface(t+.048,.052,'leather',level*.39,side)
            return
        self.surface(t+.006,.174,'water',level,side,.57*side)
        droplets=Random(samples(t))
        for k in range(3):
            dt=droplets.uniform(.029,.121)
            a=droplets.uniform(930,3950)
            self.air(t+dt,.022,a,a*.79,level*.38,.052,side,side,width=.27)

    def effort(self,t,span,base,level,side,open_mouth=.44,voiced=.54):
        """An incidental, wordless breath; short catches, laughs and exertion."""
        n=samples(span)
        clip=blank(n)
        rng=Random(43+samples(t))
        phi=p=q=r=s=u=v=0.
        width=jump=1.
        for i in range(n):
            f=i/n
            if i%24==0:
                jaw=open_mouth*ease(f/.24)*ease((1-f)/.68)
                support=ease(f/.21)*ease((1-f)/.72)
                centre=base*(1+.24*sin(pi*f)-.36*f+.06*sin(16*f))
                a=2*sin(pi*(422+372*jaw)/FS)
                b=2*sin(pi*(1479-251*jaw+64*cos(7*f))/FS)
                c=2*sin(pi*(2440+334*jaw)/FS)
            phi+=centre*width/FS
            if phi>=1.:
                phi-=1.
                width=rng.uniform(.943,1.059)
                jump=rng.uniform(.76,1.23)
            glottis=sin(tau*phi)
            pulse=jump*support*(.17*glottis+.16-1.36*exp(-((phi-.49)*11.)**2))
            wind=(2*rng.random()-1)*(.81-.27*voiced)*(.71+.24*glottis)
            source=voiced*pulse+wind
            p+=a*q
            q+=a*(source-p-.207*q)
            r+=b*s
            s+=b*(source-r-.173*s)
            u+=c*v
            v+=c*(source-u-.194*v)
            clip[i]=sin(pi*f)**.83*(.39*voiced*pulse+.66*q-.43*s+.22*v)
        self.pan(t,clip,level,side,.73*side,.089)

    def swat(self,t,sign,move,response,fast):
        """Use the actual travel, limb and answer of the exchange. Don't hear
        the same stock swish every beat. A slip ends before contact synthesis."""
        speed,hardness,root={
            'jab':   (.131,.81, 209),
            'cross': (.183,.92, 177),
            'hook':  (.197,.97, 194),
            'rise':  (.193,1.06,155),
            'spin':  (.313,1.15,138),
            'kick':  (.227,1.09,149),
            'clash': (.351,1.32,112),
        }[move]
        spin=move=='spin'
        leg=spin or move=='kick'
        extended=response in ('launch','clash')
        block=response=='block'
        slip=response=='slip'
        pocket=fast and not extended
        if extended:
            speed=.191 if fast and response=='launch' else .344
        elif pocket and not spin:
            speed*=.773
        size=hardness*(1.16 if pocket else 1.049)
        if extended:
            size=hardness*(.966 if response=='clash' else 1.163)
        side=sign*(.283+.071*cos(19*t))
        body=side*(-1.15 if move=='rise' else .86)
        lift=1.29 if leg else 1.
        if spin:
            self.surface(t-.481,.364,'wool',.141,-.54,.37,True)
        self.surface(t-speed,speed+.039,'wool' if leg else 'sleeve',.158*size,
                     -1.6*side,side,True)
        self.air(t-speed,speed+.042,217 if leg else 362,938 if leg else 1647,
                 .173*size,.766,-side,side,width=.72)
        if slip:
            self.air(t-.071,.192,2367,396,.166,.367,1.57*side,-2*side,width=.31)
            self.surface(t-.038,.187,'wool',.14,.31,-.37,True)
            return
        # Slap, coat underneath it, then the low delayed body of the sound.
        self.surface(t,.073 if block else .057,'slap',(.533 if block else .42)*size,side)
        self.surface(t+.004,.117*lift,'leather',.626*size,body)
        self.curve(t+.001,.124*lift,root,root*.39,.316*size,body,3.14,.0013,breath=.27)
        self.curve(t+.013,.228*lift,93 if block else 77,46,.26*size,0.,3.24,.004)
        self.air(t+.011,.183*lift,469 if block else 321,119,.33*size,.051,side,0.,width=.91)
        if block:
            self.surface(t+.019,.084,'sleeve',.234,side,-side)
            self.metal(t+.006,1104 if leg else 1310,.046,.193,side)
        elif not extended:
            self.surface(t+.023,.187,'grain',.19*size,side,-side)
            if leg or move=='rise':
                self.effort(t+.019,.222,172,.136,body,.68,.87)
        if extended:
            self.air(t,.099,4637,731,.319*size,.043,side,0.,width=.83)
            self.air(t+.039,.772,1220,164,.263,.061,side,-side,width=.82)
            self.curve(t+.031,.86,79,32,.253,0.,2.45,.009)
            self.surface(t+.139,.483,'grain',.183,side,-side)
            if response=='launch':
                self.effort(t+.093,.36,174,.154,side,.74,.75)
        if response=='hit' and move in ('cross','jab','rise'):
            grit={'cross':.278,'jab':.32,'rise':.267}[move]
            self.surface(t+.002,.039,'paper',grit,side)
            self.curve(t+.004,.057,567 if move=='jab' else 378,226,.168,body,
                       3.684,.001,breath=.21)
        self.open_space(t,.192 if pocket else .211 if block else .304,
                        .033,.134 if pocket else .216)

    def burst(self,t,k,chorus=False):
        """Environmental impact, distinct from bare contact in the exchanges."""
        weight=(.79,1.,.85,1.17,.73,1.08,.81,1.12,1.29,.99)[k]
        amp=weight*(.77 if chorus else 1.)
        side=(1 if k%2 else -1)*(.41+.17*sin(k*3.02))
        scale=(1.,.72,1.28)[k%3]
        ink=t in (28.5,56.331)
        if ink:
            self.surface(t-.094,.119,'paper',.213,-side,side,True)
            self.surface(t,.106,'steel',.229,side)
        elif t==37.535:
            self.surface(t-.163,.181,'wool',.212,-side,side,True)
            self.surface(t,.124,'leather',.48,side)
            self.surface(t+.014,.213,'water',.193,side,-side)
        else:
            self.air(t-.253,.301,232+114*(k%4),1291+322*(k%3),.149*amp,
                     .731,-side,side,width=.69)
        self.surface(t,.093,'slap',.369*amp,side)
        self.air(t,.088,4130+486*sin(k),880+244*cos(k),.269*amp,.043,side,side*.43,width=.77)
        self.air(t+.004,.275*scale,471+121*sin(2*k),118,.421*amp,.057,side*.9,side*.23,width=.89)
        self.curve(t,.119*scale,167+27*sin(k),43,.339*amp,.32*side,2.81,.0015)
        self.curve(t+.019,.416,63,39,.362*amp,0.,2.91,.006)
        self.open_space(t,(.118 if chorus else .222)*weight,.044,.165 if chorus else .28)
        if k%3==0:
            self.curve(t,.049,460,196,.157*amp,side,3.39,.002,breath=.31)
            self.surface(t+.015,.189,'grain',.192*amp,side,-side)
        elif k%3==1:
            self.metal(t+.005,1034+83*sin(k),.093*amp,.438,side)
        else:
            self.surface(t+.021,.314,'grain',.19*amp,side,-side)
            self.metal(t+.012,318+65*cos(k),.089*amp,.498,side)
        if k in (2,6,8):
            # Individual pieces arrive after the larger, lower pressure wave.
            for j in range((7,12,17)[(2,6,8).index(k)]):
                later=self.rand.uniform(.099,.632)
                f=self.rand.uniform(730,4200)
                pan=self.rand.uniform(-.82,.82)
                self.air(t+later,self.rand.uniform(.017,.055),f,f*.53,
                         .122*amp*exp(-1.628*later),.035,pan,pan)
                if j%4==0:
                    self.curve(t+later,.102,f*.72,f*.321,.041*amp,pan,4.1,.001)
        if weight>1.:
            self.air(t+.061,.718,883,217,.132*amp,.064,side,-.26,width=.67)
            self.curve(t+.131,.486,66,40,.12*amp,-side,2.58,.022)

    def growl(self,t,span,start,end,strength,pan,canine=False):
        """Two unsynchronised folds, driven breath and a vibrating chest.
        The closer four-legged source changes jaw shape faster than the giant."""
        n=samples(span)
        clip=blank(n)
        p=q=a=b=c=d=h=m=0.
        jump=weight=1.
        rng=Random(samples(t)+141)
        for j in range(n):
            u=j/n
            sec=j/FS
            if not j%32:
                jaw=sin(pi*u)**.81
                jaw*=.84+.13*sin(16.7*sec)+.11*sin(31.3*sec)
                f=start+(end-start)*ease(u)
                f*=1.+.13*jaw+.061*sin(26*sec)+.052*sin(47*sec)
                # Excited throat, nasal cavity, a small broken edge above.
                x=2*sin(pi*((239 if canine else 136)+192*jaw)/FS)
                y=2*sin(pi*((751 if canine else 474)+396*jaw)/FS)
                z=2*sin(pi*((1621 if canine else 1129)+369*jaw)/FS)
            p+=f*jump/FS
            q+=f*(.487+.083*sin(sec*23))/FS
            if p>=1.:
                p-=1.
                jump=rng.uniform(.864,1.136)
                weight=rng.uniform(.69,1.28)
            if q>=1.:
                q-=1.
            throat=sin(tau*p)+.42*sin(tau*q)
            fold=weight*(.39*throat+.21-1.49*exp(-((p-.34)*10.)**2))
            scratch=(2*rng.random()-1)*(.42+.33*jaw+.24*sin(tau*q))
            source=fold*(.89+.37*sin(tau*q))+scratch
            a+=x*b
            b+=x*(source-a-.213*b)
            c+=y*d
            d+=y*(source-c-.149*d)
            h+=z*m
            m+=z*(source-h-.163*m)
            clip[j]=jaw*tanh(.49*throat+1.34*b-.82*d+.51*m)
        self.pan(t,clip,strength,pan,-.51*pan,.187)

    def duet_foley(self):
        """A hand through cloth, breath on the approach, then a soft cheek
        contact. Keep the pad press separate from its very quiet release."""
        self.surface(109.783,.647,'wool',.031,.41,.031,True)
        self.effort(110.128,.329,206,.089,.103,.33,.054)
        self.surface(110.417,.231,'sleeve',.027,.313,-.093,True)
        self.open_space(110.812,.319,.226,.429,.071)
        self.effort(110.637,.188,247,.061,.11,.14,.37)
        self.air(110.739,.096,612,1448,.069,.692,.153,.086,width=.79)
        self.surface(110.787,.05,'lip',.082,.078)
        self.surface(110.812,.041,'lip',.27,.078)
        # Pressure in the cheek dies in a few cycles, no long sliding pitch.
        self.curve(110.812,.034,693,844,.167,.067,4.3,.0009,breath=.23)
        self.curve(110.817,.032,1284,672,.073,.071,3.86,.001)
        self.air(110.821,.046,2161,967,.121,.156,.057,.114,width=.89)
        self.effort(110.926,.248,154,.069,-.109,.23,.37)
        self.metal(111.021,1319,.021,.916,-.32)
        self.surface(111.494,.038,'lip',.112,.069)
        self.surface(111.879,.493,'wool',.031,-.061,.393,True)

    def opening(self):
        self.air(0.,2.983,456,2420,.083,.779,-.71,.317,curled=True)
        self.growl(1.769,1.31,58,107,.192,-.37)
        self.metal(1.51,1071,.052,1.21,.29)
        self.surface(2.27,.118,'steel',.162,.28)
        self.metal(2.313,303,.087,.447,.34)
        self.burst(3.,3)
        self.metal(3.67,769,.105,.811,-.27)
        self.air(3.779,.778,179,3330,.113,.848,-.57,.52)
        self.open_space(4.5,.34,.148,.25)
        self.metal(4.5,659,.067,1.719,.13)
        self.surface(5.243,.094,'paper',.083,.183,-.103)
        self.air(5.641,.399,721,2441,.051,.789,.39,-.17)
        self.birds((6.124,6.395,7.16,8.778,10.35))
        self.air(6.036,5.961,541,1493,.021,.407,-.61,.73,curled=True)
        for t,actor,foot in walk_prints():
            side=(actor-1)*.396+(.041 if foot else -.049)
            self.foot(t,side,(.057,.099,.061)[actor]*(.87+.22*ease((t-9)/2.75)))
        self.effort(10.59,.146,177,.062,-.044,.66,.75)
        self.effort(10.803,.186,203,.066,.039,.81,.83)
        self.effort(11.176,.244,264,.061,.38,.69,.53)
        # Keep the rubber stretch playful, but the actual cheek swat lands
        # at the jolt, not a fifth of a second later at the reaction cut.
        self.curve(12.171,.249,290,861,.069,.285,.11,.08,breath=.189)
        self.pearl(12.446,824,.114,.173)
        self.curve(12.477,.341,734,242,.087,.127,1.661,.009,breath=.361)
        self.surface(13.131,.184,'sleeve',.114,-.39,.127,True)
        self.surface(13.308,.093,'slap',.334,.107)
        self.curve(13.31,.078,323,168,.169,.081,3.16,.002)
        self.drum(13.486,'rim',.127,.417)
        self.effort(14.016,.181,292,.127,.302,.76,.91)
        self.effort(14.302,.214,171,.117,-.283,.61,.83)
        self.air(16.484,.698,311,3180,.119,.779,-.559,.349)
        self.metal(17.041,1175,.067,1.421,.206)
        self.surface(18.212,.544,'sleeve',.061,-.36,.16,True)
        for i in (-1,0,1):
            t=19.125+i
            self.surface(t,.041,'steel',.047 if i else .141,.17)
            self.curve(t+.003,.044,777,536,.043 if i else .138,.13,5.,.001)
        self.open_space(19.125,.437,.137,.327)
        self.metal(19.125,988,.064,.986,-.087)
        self.air(21.,2.974,329,1231,.041,.623,-.55,.49,curled=True)

    def wolf(self):
        self.shower(24.013,38.799,.019)
        self.air(24.,3.011,137,56,.161,.261,.59,-.378)
        self.curve(24.,2.998,76,41,.198,decay=3.11,breath=.349)
        self.burst(28.5,4)
        self.pearl(31.131,783,.074,-.311)
        self.air(31.605,1.4,196,2164,.158,.919,.612,-.36)
        self.metal(32.516,745,.081,1.216,.33)
        self.burst(33.033,2)
        self.growl(33.315,1.17,94,66,.256,-.27,True)
        self.growl(34.575,1.153,93,179,.175,.19,True)
        for t,side,rear in sorted(wet_prints()):
            pan=-.469+.693*ease((t-34.31)/2.96)+.077*side
            gain=(.083 if rear else .113)*(.721+.47*ease((t-34.39)/1.71))
            self.foot(t,pan,gain,True,True)
        self.air(36.038,1.562,217,1207,.143,.847,-.84,.684)
        self.growl(36.598,.923,137,87,.213,-.42,True)
        self.burst(37.535,8)
        for j in range(6):
            t=38.118+.081*j
            self.surface(t,.121,'glass',.102,-.39,.57,True)
            self.curve(t+.013,.201,1307+136*j,884+69*j,.047,.071,2.6,.008,travel=.573)
        self.surface(38.633,.127,'glass',.344,.071)
        self.curve(38.634,.266,129,61,.219,.03,3.57,.002)
        self.foot(38.922,.201,.169,True,True)

    def presswater(self,second):
        # Isolate these sprays from the noise stream in the rest of the
        # score. A change of boot at 41 s cannot change the surf at 62 s.
        prev=self.rand
        try:
            for t,strength,drift,boot,lift,pan in STANCE:
                if (t>90)!=second:
                    continue
                self.rand=Random(6300+samples(t)+ord(boot[0]))
                turn=boot[0]=='y'
                end=pan+drift*.00021
                if lift:
                    self.surface(t,.126,'water',.066+.068*strength,pan,end,True)
                    self.air(t+.01,.085,367,3719,.029,.19,pan,end,curled=True)
                else:
                    approach=t<(90.97 if second else 40.49)
                    heel=abs(t-42.26)<.004 or abs(t-91.646)<.004
                    if approach or heel:
                        gain=(.147 if boot[1]=='0' else .173) if approach else .141
                    else:
                        gain=(.049+.073*strength)*(.91 if turn else .77)
                        if t>94.1 or 46.37<t<47.303:
                            gain*=.74
                    self.foot(t,pan,gain,True,turn or strength>.559)
                    if strength>.476:
                        self.surface(t+.016,.091,'water',gain*.488,pan,end,True)
        finally:
            self.rand=prev

    def duel(self,chart,start,second=False):
        self.presswater(second)
        if second:
            self.surface(90.426,.331,'grain',.179,-.461,-.156,True)
        for t,sign,move,response in chart:
            self.swat(t,sign,move,response,second)
            if response=='launch':
                if not second:
                    # Last pressure leaves the puddle at 47.305. The two
                    # boots spread a second pair of rings on the return.
                    self.surface(47.305,.087,'water',.072,.17,.34,True)
                    self.foot(47.869,.497,.173,True,True)
                    self.foot(47.919,.372,.147,True,True)
                else:
                    # One shock, a stretch of flight, then the feet do
                    # NOT reach the asphalt together. Let the late hand
                    # and cloth release land under, not over, the vowel.
                    self.surface(94.180,.135,'water',.136,.11,.32,True)
                    self.air(94.209,.66,691,114,.176,.081,.224,.673,width=.73,curled=True)
                    self.surface(94.319,.248,'grain',.133,.18,.49,True)
                    self.surface(94.677,.239,'wool',.082,.56,.432,True)
                    self.foot(95.324,.477,.23,True,True)
                    self.curve(95.327,.244,127,42,.185,.443,3.1,.003)
                    self.foot(95.396,.312,.176,True)
                    self.surface(95.411,.086,'slap',.162,.117)
                    self.surface(95.416,.123,'water',.125,.151,.01,True)
                    self.surface(95.444,.18,'grain',.109,.321,.504,True)
                    self.surface(95.517,.097,'water',.056,.158,.214,True)
                    self.effort(95.447,.289,116,.114,.317,.49,.367)
        self.effort(start+6.114,.421,184,.108,-.147,.62,.324)
        self.air(start+5.975,1.415,171,641,.098,.416,.32,-.34,curled=True)
        self.air(start+7.391,.838,251,2789,.119,.829,-.547,.421)
        if second:
            self.surface(92.677,.121,'wool',.132,.088,-.412,True)
            self.surface(92.774,.169,'leather',.107,-.26,-.433,True)
            self.air(92.764,.19,573,2876,.139,.821,-.43,.079)
            self.surface(93.089,.238,'sleeve',.086,.27,-.203,True)
            self.effort(93.431,.179,173,.116,-.16,.47,.58)
            self.air(93.793,.193,1733,368,.082,.31,-.13,.25,width=.861)
            self.surface(96.369,.136,'wool',.069,-.328,-.261,True)
            self.effort(97.153,.22,137,.064,.278,.54,.333)
            # Same ten surface contacts as the two pressure crowns.
            for side,steps in ((-.418,(97.646,97.936,98.144,98.614,98.956)),
                               (.431,(97.717,98.007,98.215,98.65021,98.99221))):
                for j,step in enumerate(steps):
                    self.foot(step,side,(.092,.119,.147,.086,.043)[j],True,j in (1,2,3))
            self.surface(98.33,.24,'water',.14,-.241,.272,True)
            self.air(98.439,.282,2370,201,.094,.152,-.331,.491,curled=True)

    def void(self):
        for side,f in ((-.779,107.),(.779,1147.)):
            self.curve(48.19,2.404,f,392,.061,side,.317,.831,travel=0.,breath=.169)
            self.air(48.119,2.557,174,1675,.148,.791,side,0.,width=.382)
        self.metal(50.401,493,.093,1.961,.127)
        self.burst(50.957,7)
        self.open_space(51.86,.62,.218,.337)
        self.metal(52.165,1318,.067,2.537,-.17)
        self.air(52.133,1.864,2247,178,.135,.141,-.56,.68)
        for j in range(6):
            self.metal(54.+.317*j,283+53*j,.053,.59,.37*cos(j*2.46))
        self.air(55.533,.849,566,5309,.233,.877,.51,0.)
        self.burst(56.331,6)
        self.open_space(56.353,.796,.081,.661,.113)
        self.metal(56.69,1480,.041,.798,-.061)
        self.metal(56.698,1501,.022,.523,.077)

    def farewell(self):
        self.air(57.,2.493,376,104,.117,.22,-.79,.154)
        for t,side,level in zip(guarded_prints(),(-.119,.091,-.108),(.163,.116,.154)):
            self.foot(t,side,level,False,True)
        self.surface(58.345,.315,'wool',.069,.071,-.108,True)
        self.effort(58.482,.431,157,.079,.116,.48,.327)
        # Two overlapping breakers and the bridge/temples of the glasses.
        self.breaker(58.843,3.93,.098)
        self.breaker(61.431,4.236,.079)
        self.surface(60.98,.279,'sleeve',.054,.207,.068,True)
        self.metal(61.136,2114,.021,.238,.171)
        self.surface(61.286,.221,'wool',.032,.011,.154,True)
        self.surface(61.82,.079,'steel',.086,.29)
        self.metal(61.82,1693,.031,.97,.24)
        self.air(61.931,1.101,2781,377,.048,.617,.327,-.56)
        self.open_space(62.584,.283,.105,.174)
        self.surface(62.584,.074,'glass',.219,.129)
        self.surface(62.586,.118,'grain',.118,.081,-.043)
        self.surface(62.648,.089,'glass',.121,-.104)
        self.surface(62.673,.052,'steel',.046,.038)
        self.open_space(63.,.392,.216,.369)
        for i,f in enumerate((1046.,1318.,1568.,2637.)):
            self.metal(63.+i*.018,f,.059/(1+.39*i),2.133-i*.23,.38*cos(i*2.51))
        self.air(63.089,2.56,1203,2317,.023,.241,-.55,.56,curled=True)
        self.surface(63.241,.314,'sleeve',.023,-.311,-.21,True)
        # Downstroke, lighter recovery, then a turn away from his hand.
        for j,at in enumerate((63.739,63.872,64.018,64.149,64.29,64.441)):
            side=-.31+.052*j
            self.air(at,.082,3927,870,.035*(1-.088*j)*(.73 if j%2 else 1),
                     .168,side,side+.084,width=.43)
        self.surface(64.293,.287,'sleeve',.019,.062,.281,True)
        self.shower(65.701,72.14,.054,hang=True)
        self.surface(67.136,.311,'wool',.106,-.401,.053,True)
        self.surface(67.353,.263,'grain',.176,-.066)
        self.air(67.352,.28,417,135,.268,.039,-.19,.07,width=.81)
        self.curve(67.353,.191,114,51,.194,decay=2.6)
        for t in (66.563,67.992,69.188,70.191,71.096):
            self.curve(t,.193,77,48,.147,-.027,2.73,.026)
            self.curve(t+.19,.164,72,51,.082,.049,2.413,.023)
        self.surface(68.959,.063,'water',.112,-.174)
        self.curve(68.964,.042,1361,1846,.037,-.143,4.317,.002)
        self.lament()

    def lament(self):
        """One breath performance, close at first, then thrown out into the rain.
        Controls: seconds from 68, fundamental Hz, voicing, aspiration, jaw.
        Keep the tongue still through the two catches. The jaw only really
        drops on the head lift. The long note reaches A, then falls G–E.
        """
        control=(
            (-.18,158,0,0,.15),(-.02,179,0,.24,.29),
            (.093,229,.031,.76,.39),(.137,244,.12,.51,.44),
            (.207,204,.17,.36,.38),(.282,183,.068,.24,.31),
            (.381,162,0,.021,.13),(.431,174,0,.037,.16),
            (.486,216,.034,.38,.24),(.535,236,.10,.59,.28),
            (.603,229,.052,.34,.24),(.646,195,0,.11,.17),
            (.866,162,0,0,.14),(1.063,157,0,.017,.1),
            (1.227,179,.035,.25,.17),(1.327,204,.145,.53,.29),
            (1.405,197,.19,.38,.27),(1.496,171,.03,.12,.19),
            (1.548,179,0,.09,.14),(1.61,204,.01,.38,.24),
            (1.784,234,.014,.81,.39),(1.944,251,.01,.38,.53),
            (1.995,240,0,.033,.53),(2.041,258,.019,.094,.59),
            (2.107,345,.55,.73,.83),(2.18,396,.72,.72,.94),
            (2.304,423,.79,.79,1.),(2.477,446,.87,.68,.98),
            (2.596,436,.83,.69,.93),(2.7,442,.74,.59,.95),
            (2.766,422,.48,.76,.83),(2.811,401,.32,.64,.77),
            (2.908,396,.72,.57,.92),(3.046,389,.67,.54,.88),
            (3.215,377,.56,.55,.83),(3.297,356,.39,.48,.71),
            (3.412,327,.31,.39,.61),(3.513,307,.114,.36,.49),
            (3.578,264,.019,.28,.39),(3.769,208,0,0,.24))
        # Independent noise streams keep the shot invariant under edits elsewhere.
        airflow=Random(67533)
        rng=Random(70041)
        n=samples(control[-1][0]-control[0][0])
        line=blank(n)
        low=one=mid=two=high=three=bite=four=phase=0.
        jitter=shimmer=1.
        clock=0
        for i in range(n):
            t=i/FS+control[0][0]
            if not i%32:
                while clock+2<len(control) and control[clock+1][0]<=t:
                    clock+=1
                a,b=control[clock:clock+2]
                x=ease((t-a[0])/(b[0]-a[0]))
                hz,level,asp,jaw=(y+(z-y)*x for y,z in zip(a[1:],b[1:]))
                hz*=1+.011*sin(33*t+.79*sin(9*t))+.005*sin(51*t)
                jaw*=1+.013*sin(27*t)+.012*sin(42*t)
                f1=2*sin(pi*(352+469*jaw)/FS)
                f2=2*sin(pi*(1540-212*jaw+31*sin(14*t))/FS)
                f3=2*sin(pi*(2450+338*jaw)/FS)
                f4=2*sin(pi*(3360+365*jaw)/FS)
            phase+=hz*jitter/FS
            if phase>=1:
                phase-=1
                jitter=1+rng.uniform(-1,1)*(.011+.051*(1-level))
                shimmer=rng.uniform(.84,1.12)
            # Short glottal closure with a slow recovery. Air continues
            # through the glottal breaks and excites the same four cavities.
            glottis=sin(tau*phase)
            closure=exp(-((phase-.38)*11)**2)
            pulse=shimmer*level*(.22*glottis+.19-1.18*closure)
            leak=(2*airflow.random()-1)*asp*(.68+.18*glottis)
            drive=pulse+leak
            low+=f1*one
            one+=f1*(drive-low-.204*one)
            mid+=f2*two
            two+=f2*(drive-mid-.156*two)
            high+=f3*three
            three+=f3*(drive-high-.142*three)
            bite+=f4*four
            four+=f4*(drive-bite-.173*four)
            line[i]=ease(i/400)*ease((n-i)/400)*(
                .33*glottis*shimmer*level+.47*one+.258*two+.135*three+.071*four)
        onset=68+control[0][0]
        self.pan(onset,line,.328,-.056,.046,.091)
        # Softer, darker reflections widen as the shot pulls out.
        tone=0.
        for i,s in enumerate(line):
            tone+=.26*(s-tone)
            line[i]=tone*(.29+.71*ease((i/FS-1.94)/.43))
        for delay,gain,side in ((.093,.032,-.61),(.138,.023,.66),
                                (.193,.014,-.46),(.267,.009,.51)):
            self.pan(onset+delay,line,gain,side,side)

    def inferno(self):
        self.embers(74.884,5.967,.092)
        self.embers(81.012,8.84,.057)
        self.growl(72.216,1.39,81,54,.157,.21)
        self.metal(73.311,219,.127,1.443,-.13)
        self.burst(75.,2)
        self.air(75.02,2.91,318,91,.286,.479,-.51,.36,width=.87)
        self.curve(76.5,1.273,94,41,.223,.14)
        self.surface(76.356,.416,'grain',.149,.434,-.312,True)
        self.curve(76.501,1.211,163,128,.088,-.24,3.44,.039,breath=.116)
        self.burst(78.,7,True)
        self.air(78.103,2.928,121,934,.212,.361,.48,-.26,curled=True)
        # The travelling seed strikes asphalt 493 ms after the wide cut.
        # Keep that second, lower blow separate from the cut accent.
        self.open_space(78.493,.236,.039,.22,.051)
        self.surface(78.493,.119,'slap',.225,-.064)
        self.curve(78.494,.513,137,33,.342,0,3.1,.003)
        self.surface(78.497,.552,'grain',.297,.074,-.596)
        self.air(78.508,.827,711,83,.278,.029,.154,-.317,width=.88)
        self.metal(79.177,117,.115,1.049,-.514)
        for k in range(11):
            start=78.783+k*.122+.032*sin(3.43*k)
            self.surface(start,.086+.003*k,'grain',.096-.003*k,.68*cos(k*3.6))
        self.surface(80.061,.934,'water',.154,.609,-.26,True)
        self.air(80.186,.977,176,526,.209,.246,.49,.314,width=.73,curled=True)
        self.curve(80.801,.317,123,43,.206,.118,2.67,.006)
        self.foot(81.94,-.69,.142,True)
        self.foot(82.349,-.573,.187,True,True)
        self.foot(82.785,-.29,.144,True)
        self.growl(81.534,1.644,58,127,.204,.327)
        self.surface(82.875,.382,'wool',.173,.36,-.46,True)
        self.foot(83.1,-.27,.189,False,True)
        self.surface(83.458,.234,'grain',.141,-.57,-.18,True)
        self.air(82.324,1.157,243,1697,.236,.599,.72,-.64)
        self.air(83.515,1.019,368,2307,.209,.779,-.59,.33)
        self.air(82.983,.418,889,3538,.193,.32,.73,-.81,width=.47)
        self.metal(83.113,1124,.066,.482,-.53)
        self.surface(83.706,.227,'leather',.141,-.323)
        self.foot(83.91,-.352,.139,True,True)
        self.air(83.913,.218,283,68,.214,.071,-.49,.021)
        self.effort(84.312,.265,146,.134,-.192,.721,.53)
        self.burst(84.5,8,True)
        self.air(84.923,2.114,1611,162,.242,.083,-.4,.48,width=.89)
        self.air(85.109,1.886,402,58,.236,.27,.4,-.311)
        # Two landings sixty-one milliseconds apart, with a .31 s skid.
        self.foot(85.374,-.587,.32,True,True)
        self.foot(85.435,.411,.411,True,True)
        self.curve(85.437,.361,81,27,.334,.281,2.96,.004)
        self.surface(85.454,.313,'grain',.343,.317,.609,True)
        self.surface(85.461,.346,'water',.244,.511,.635,True)
        self.open_space(85.435,.178,.031,.134)
        # The opening wheel gives back its eight partials out of order.
        self.air(85.686,.301,631,3229,.17,.681,.241,.53,width=.712)
        self.surface(85.952,.124,'glass',.196,.46)
        self.curve(85.948,.33,114,38,.169,.342,3.3,.001)
        for i,hz in enumerate((587.33,880,1174.66,1318.51,1567.98,1760,2093.,2349.32)):
            self.metal(86.077+.026*i,hz,.051-.002*i,.672-.027*i,.311+.518*sin(2.753*i))
        self.open_space(86.156,.236,.086,.421,.146)
        self.air(86.133,.781,1493,133,.196,.113,.521,-.424,width=.89,curled=True)
        self.surface(86.294,.372,'glass',.094,.632,-.417,True)
        self.air(87.093,2.797,196,1041,.128,.671,-.479,.284,curled=True)
        # Tripod releases hand, knee, heel. Keep the splash small:
        # his hand was already bearing load when the lens found him.
        self.surface(87.573,.084,'water',.106,.071)
        self.surface(87.697,.194,'grain',.121,-.243,-.349,True)
        self.surface(87.756,.163,'leather',.074,-.382,-.281,True)
        self.foot(88.902,-.313,.115,True)
        self.effort(87.974,.299,157,.112,-.219,.41,.54)
        self.surface(88.071,.274,'grain',.137,-.441)
        self.metal(89.228,989,.067,.79,-.19)


    def fusion(self):
        for side,f in ((-.78,98.),(.78,1174.)):
            self.curve(96.647,1.583,f,392,.059,side,.21,.491,travel=0.,breath=.19)
            self.air(97.413,.793,249,2742,.144,.771,side,0.)
        self.open_space(98.219,.94,.177,.183,.018)
        self.open_space(98.269,.46,.021,.739,.111)
        self.air(98.25,.224,6251,521,.324,.031,.481,-.38)
        self.surface(98.286,.177,'steel',.23,-.64,-.86)
        self.surface(98.317,.167,'glass',.186,.4,.78)
        for i,sign in enumerate((-1,1)):
            self.air(98.326+.037*i,.739,1630+134*i,198,.187,.147,.14*sign,.91*sign)
            self.curve(98.542+.027*i,.673,223+72*i,46,.109,.7*sign,3.22,.016)
        self.air(98.352,1.852,292,61,.309,.061,.211,-.243,width=.866)
        self.curve(98.271,1.92,67,28,.324,0.,3.19,.009,breath=.144)
        for j in range(38):
            delay=2.229*self.rand.random()**1.927
            side=self.rand.uniform(-.88,.88)
            self.air(98.333+delay,.148,3217,399,.142*exp(-1.24*delay),.11,side,side*.5)
        self.air(99.06,2.881,1849,413,.089,.143,-.643,.34)
        # The first sound after the overexposure is *not* the knee.
        # Both feet skate independently through dry powder before that.
        for at,side,force in [(99.355,.558,.113),(99.468,-.138,.162)]:
            self.surface(at,.097,'leather',force*.82,side)
            self.surface(at+.004,.191,'snow',force,side,side-.124)
            self.curve(at+.002,.147,146,64,force*.595,side,3.7,.003)
        # A trough of ink carried to the left through the snow.
        self.air(99.754,1.333,3722,711,.079,.339,.571,-.221,width=.643)
        self.surface(99.891,.79,'paper',.045,.482,-.184,True)
        # A soft wool strike and a low, short body mode. Don't put an
        # extra downbeat just because this is the loudest visual accent.
        self.surface(100.452,.197,'wool',.195,-.19)
        self.surface(100.457,.251,'snow',.139,-.193,-.036,True)
        self.curve(100.454,.234,114,47,.173,-.196,3.648,.002,breath=.193)
        self.metal(100.64,659,.039,2.14,-.393)
        self.surface(100.548,.362,'wool',.051,.29,-.32,True)
        self.effort(100.763,.379,161,.067,-.164,.47,.151)

    def dawn(self):
        self.air(102.01,13.874,491,1683,.038,.394,-.486,.63,curled=True)
        self.birds((102.843,103.131,105.368,112.73,113.14,115.243,118.499))
        for t,side in ((103.128,-.349),(103.215,.347)):
            self.surface(t,.273,'wool',.093,side,side*.31,True)
        self.open_space(103.548,.149,.123,.174)
        self.open_space(105.034,.137,.163,.219)
        self.effort(103.377,.33,183,.139,-.083,.42,.217)
        self.effort(104.049,.127,178,.084,.07,.23,.241)
        self.effort(104.856,.384,159,.15,-.154,.54,.61)
        self.surface(104.417,.677,'wool',.054,-.39,.416,True)
        self.surface(104.593,.192,'snow',.076,-.19,-.086,True)
        self.surface(104.749,.168,'leather',.055,-.163,-.079,True)
        self.foot(105.525,-.034,.123,False,True)
        self.surface(105.532,.164,'snow',.067,-.039)
        self.surface(105.632,.323,'wool',.063,.21,-.06,True)
        for t in (106.5,108.75):
            self.surface(t,.061,'steel',.173,.141)
            self.surface(t+.046,.064,'paper',.191,.095)
            self.curve(t+.048,.043,591,471,.059,.09,4.4,.001)
            self.metal(t+.087,1568,.028,.773,.31)
        self.effort(107.488,.178,192,.087,-.173,.85,.89)
        self.effort(107.69,.209,253,.071,.259,.72,.74)
        self.duet_foley()
        self.air(115.411,.636,297,2324,.039,.831,.39,-.34)
        self.metal(116.,784,.061,2.747,-.18)
        self.air(118.333,1.508,1431,467,.027,.306,-.376,.488)
        self.surface(118.39,.291,'wool',.022,-.427,-.239,True)
        self.surface(118.917,.269,'wool',.016,.123,.418,True)


def soundtrack():
    w=World()
    w.opening()
    w.wolf()
    w.duel(A,39.)
    w.void()
    w.farewell()
    w.inferno()
    w.duel(B,90.,True)
    w.fusion()
    w.dawn()
    return w


def check_headroom(path):
    """Recheck the quantised master with a lower search threshold."""
    with wave.open(str(path),'rb') as reader:
        channels=reader.getnchannels()
        pcm=array('h',reader.readframes(reader.getnframes()))
    if sys.byteorder=='big':
        pcm.byteswap()
    peak=max(max(pcm),-min(pcm))
    for c in range(channels):
        for _,value in peak_scan(pcm[c::channels],.496*32768):
            peak=max(peak,value)
    if peak>=.871*32768:
        raise ValueError(f'{path.name}: insufficient local inter-sample headroom')
    print(f'{path.name}: 4x probe near hot samples {20*log10(peak/32768):.2f} dBFS')


def check_lead():
    """Check every sung line in the exported mono take, including the rests."""
    regions=[]
    def record(t,line,level,**kw):
        start=samples(t)
        length=samples(sum(m[2] for m in line))
        regions.append((start,start+length))
    vocal_book(record)
    if [a for a,_ in regions]!=[samples(entry/1000) for entry in sorted(MARKS)]:
        raise ValueError("Syllable marks and nominal vocal entrances differ")
    with wave.open(str(MASTER/'Voice.wav'),'rb') as track:
        previous=0
        for start,end in regions:
            if not previous<=start<end<=COUNT:
                raise ValueError(f"Lead overlap at {start/FS:.3f}s")
            if any(track.readframes(start-previous)):
                raise ValueError(f"Non-dry signal before {start/FS:.3f}s")
            phrase=track.readframes(end-start)
            # Each sample of the dry render is signed 16-bit, mono.
            edge=2*samples(.164)
            if not any(phrase[:edge]) or not any(phrase[-edge:]):
                raise ValueError(f"Lost lead entrance or release at {start/FS:.3f}s")
            previous=end
        if any(track.readframes(COUNT-previous)):
            raise ValueError("Non-dry signal after final phrase")
    print(f"Lead: {len(regions)} phrase windows present; silence in every written rest")


def check_picture_mix():
    """Check sampled passages where picture-only sounds should be audible."""
    with wave.open(str(MASTER/'Noroi.wav'),'rb') as film, wave.open(str(MASTER/'Music.wav'),'rb') as song:
        times=(13.308,19.125,37.535,38.633,63.,70.041,98.25,110.812)
        for t in times:
            film.setpos(samples(t))
            song.setpos(samples(t))
            a=array('h',film.readframes(samples(.119)))
            b=array('h',song.readframes(samples(.119)))
            if sys.byteorder=='big':
                a.byteswap()
                b.byteswap()
            delta=sum((x-y)**2 for x,y in zip(a,b))
            if delta<len(a)*(32768*.005)**2:
                raise ValueError(f"Picture mix indistinguishable from music at {t:.3f}s")
    print(f"Picture: {len(times)} sound-design windows differ from the song by more than -46.1 dBFS RMS")


def verify():
    """Inspect the written PCM; this branch is never a source for synthesis."""
    import ast
    import hashlib
    import re
    # Check the edit independently of the render, never executing JavaScript.
    src=HOME/"src"
    if (src/"rainstep.js").exists():
        steps=ast.literal_eval((src/'rainstep.js').read_text().split('rainstep=')[1].strip())
        posed=tuple((t,force,drift,boot,lift,pan) for t,_,_,force,drift,_,boot,lift,pan in steps)
        if STANCE!=posed:
            raise ValueError('Stance data mismatch between boots and soundtrack')
        for start in (39.,90.):
            for t,_ in sprint_prints(start):
                assert min(abs(t-at) for at,_,_,boot,lift,_ in STANCE if not lift and boot[0]=='y')<.00035
        print('Metrical controls checked:',len(STANCE),'wet transfers including',sum(q[4] for q in STANCE),'leaving the floor')
    if (src/"duel.js").exists():
        choreography=(src/"duel.js").read_text()
        for name,chart in (("A",A),("B",B)):
            block=re.search(r"export const "+name+r"\s*=\s*(\[.*?^\])",choreography,re.M|re.S)
            if not block:
                raise ValueError(f"No timing array for {name}")
            plan=ast.literal_eval(block.group(1))
            if tuple(tuple(row[:4]) for row in plan)!=chart:
                raise ValueError(f"Duel {name}: time, side, action or response changed")
            if any(t*120!=round(t*120) or samples(t)!=round(t*120)*400 for t,*_ in chart):
                raise ValueError(f"Duel {name}: off half-frame grid")
            print(f"Duel {name}: {len(plan)} motion cues matched at 800 samples/output frame (400 per half frame)")
    if (src/"sequence.js").exists():
        if not re.search(r"overtime\s*=\s*19\.125\b",(src/"sequence.js").read_text()):
            raise ValueError("Watch time no longer matches the dial insert")
        print("Watch: 19.125 s / 60 Hz frame coordinate 1147.5 / sample 918000")
    # Check only the timing constants. Geometry and shading need not be
    # present for a standalone render of the score.
    for name,keys in (
        ('sequence.js',('jump(t,13.308,','t<38.633','pulse(t,63,',
                        'constsob=70.041','ease(sob-.043,sob+.046,t)','pulse(t,103.548,','pulse(t,105.034,','up=ease(kneeOff,105.705,t)')),
        ('rescue.js',('kneeOff=104.59','footOff=104.749','footSet=105.525','ease(footOff,footSet,t)')),
        ('snowloss.js',('at:99.355','at:99.468','kneelTime=100.452','at:kneelTime')),
        ('hush.js',('ease(99.516,kneelTime,t)','ease(99.006,99.355,t)','ease(99.013,99.468,t)')),
        ('fatigue.js',('phase=.327+.697*time-.059*ease(.471,1.09,time)-.134*ease(1.83,2.361,time)','plant:u>=.454')),
        ('released.js',('consth=1/1440','release=61.82','constacc=9810')),
        ('sheet.js',('[47.305,','[47.869,','[47.919,','[94.18,','[95.324,','[95.396,','[95.411,',
                     '[97.646,','[97.936,','[98.144,','[98.614,','[98.956,',
                     '[97.717,','[98.007,','[98.215,','[98.65021,','[98.99221,')),
        ('toss.js',('up=hit+.055','down=95.396','early=down-.072')),
        ('benison.js',('liftOff=63.739',)),
        ('gait.js',('unit=255','stride=8.31','lead=33.981','cut=36','launch=37.17',
                    'hit=37.535','rush=3375','phase0=.23','(rear?.52:.031)+.068*side')),
        ('streetActing.js',('pace=[1.025,1.083,1.165]','lead=[-.026,.341,.723]')),
        ('duel.js',('phase=2.4*(t-start)+i*.5-.58','landing=second?.146:.26',
                    'flight=second?1.29:.614','pulse(t,90.58,')),
        ('daylight.js',('p(110.57,110.87)','p(111.84,111.47)')),
        ('duet.js',('pulse(t,110.31,','pulse(t,110.939,')),
    ):
        if (src/name).exists():
            text=re.sub(r"\s+","",(src/name).read_text())
            for key in keys:
                if key not in text:
                    raise ValueError(f"Recheck timing against {name}: {key}")
    print("Scheduled contacts:",len(list(walk_prints())),"street,",
          len(list(wet_prints())),"wet road,",
          sum(len(list(sprint_prints(t))) for t in (39.,90.)),"sprint")
    for path,frames,channels in ((MASTER/'Noroi.wav',COUNT,2),
                                 (MASTER/'Music.wav',COUNT,2),
                                 (MASTER/'Voice.wav',COUNT,1)):
        with wave.open(str(path),'rb') as reader:
            params=(reader.getframerate(),reader.getsampwidth(),
                    reader.getnchannels(),reader.getnframes(),reader.getcomptype())
            if params != (FS,2,channels,frames,'NONE'):
                raise ValueError(f'{path.name}: unexpected format {params}')
            energy=peak=offset=0
            stereo=False
            for start in range(0,frames,FS):
                count=min(FS,frames-start)
                pcm=array('h',reader.readframes(count))
                if sys.byteorder=='big':
                    pcm.byteswap()
                if len(pcm)!=count*channels:
                    raise IOError(f'{path.name}: short read at frame {start}')
                if start==0 and any(pcm[:channels]):
                    raise ValueError(f'{path.name}: first frame not quiet')
                peak=max(peak,max(pcm),-min(pcm))
                energy+=sum(v*v for v in pcm)
                offset+=sum(pcm)
                if channels==2 and pcm[0::2]!=pcm[1::2]:
                    stereo=True
            if any(pcm[-channels:]) or peak>=32767 or not energy:
                raise ValueError(f'{path.name}: check fade, silence or clipping')
            if channels==2 and not stereo:
                raise ValueError(f'{path.name}: duplicated mono')
        if abs(offset/(channels*frames*32768))>.001:
            raise ValueError(f'{path.name}: DC offset')
        rms=10*log10(energy/(channels*frames*32768**2))
        print(f'{path.name}: {frames} frames; {channels} ch; '
              f'{20*log10(peak/32768):.2f} dBFS peak; {rms:.2f} dBFS RMS')
        print('SHA-256',hashlib.sha256(path.read_bytes()).hexdigest())
        if channels==2:
            check_headroom(path)
    check_lead()
    check_picture_mix()


def main():
    clock=perf_counter()
    if sys.argv[1:] not in ([], ['--audition'], ['--verify']):
        raise SystemExit('usage: python3 score.py [--audition | --verify]')
    if '--verify' in sys.argv:
        verify()
        return
    if '--audition' in sys.argv:
        singers(Desk(),dry=True)
        return
    music=song()
    finish(music,'Music.wav')
    effects=soundtrack()
    finish(music,'Noroi.wav',effects)
    print(f'Elapsed: {perf_counter()-clock:.2f}s')


if __name__=='__main__':
    main()
