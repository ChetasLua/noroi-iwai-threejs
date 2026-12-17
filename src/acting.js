// Small facial beats live in score time, never in integrated render-frame time.
// The eyes arrive before the larger hand and neck turns; the lid trails the
// eye very slightly. Opt-out of automatic blinks to protect authored ones.
import {sat,pulse,sin,cos,ease} from './math.js'
const marks={
 gojo:    [[48.14,-1.34,.24],[49.19,1.62,.01],[50.28,.25,.28],[109.98,1.01,-.41],[111.32,-.83,.19]],
 yuji:    [[10.09,1.29,.26],[12.39,-1.75,.84],[12.86,.51,1.61],[13.39,1.13,-.48],[28.28,1.38,-.62],[68.36,-1.31,-.87],[69.74,.77,.73],[103.61,1.25,.41],[104.14,-1.8,.48]],
 nobara:  [[10.24,-1.41,.11],[13.54,-1.42,.22],[14.01,-.28,-.44],[30.23,-.92,.17],[37.99,.74,.12],[107.79,-1.06,.19]],
 megumi:  [[9.41,-.49,.19],[10.61,1.08,-.47],[31.79,1.24,-1.13],[32.32,-.25,.77],[107.29,1.17,-.07]],
 sukuna:  [[3.53,.71,.13],[4.26,-.54,.36],[36.92,-1.11,-.89],[37.21,-.71,.94],[73.98,1.07,.12],[97.01,-.88,-.56]],
 utahime: [[109.66,-1.48,-.35],[112.13,.69,.21]],
 nanami:  [[18.17,-.57,-1.19],[20.18,.74,.36],[60.34,-.18,.94]]
}
export function acting(id,t,face){
 const acts=marks[id],a={...face},m=acts[0][0]
 const pain=face.pain||0,joy=Math.max(0,face.joy||0),cry=face.cry||0
 let dx=.081*sin(t*4.57+m)+.033*cos(t*10.66-m)
 let dy=.067*sin(t*3.72+m)+.023*cos(t*8.34+m)
 let settle=0,follow=.18*(face.y||0),lead=0
 for(const [cue,x,y] of acts){
   let h=t-cue
   if(h<-.04||h>.885)continue
   const glance=ease(-.04,.04,h)*ease(.885,.36,h)
   dx+=x*glance;dy+=y*glance
   // The upper lid follows a vertical glance about two frames late.
   follow+=.33*y*ease(.004,.083,h)*ease(.885,.4,h)
   lead+=.23*x*pulse(h,.144,.221)
   settle+=pulse(h,.101,.064)
 }
 a.x=(face.x||0)+dx
 a.y=(face.y||0)+dy
 const blink=sat(face.shut||0)
 a.shut=blink+(1-blink)*(.054*settle+.019*joy+.037*cry+.015*(1+sin(3.67*t+m)))
 const parted=face.mouth||0
 if(parted>0){
   const laugh=joy*.168*sin(17.22*t+m)
   const breath=.049*sin(5.57*t+m)+.031*pain*cos(16.27*t+m)
   a.mouth=sat(parted*(1+breath+laugh))
 }
 a.joy=(face.joy||0)+.021*joy*cos(t*5.94-m)
 // Stagger the cheek and mouth pull. The side preference is fixed
 // to the actor; only a reaction changes it appreciably.
 const side=id==='gojo'||id==='nanami'||id==='nobara'?1:-1
 let pull=side*(.14+.37*joy+.18*pain)+lead+.047*sin(3.19*t+m)
 let brace=.39*(face.anger||0)+pain*(.59-.31*parted)+.23*cry
 if(id==='yuji'){
   const hold=ease(68.64,68.98,t)*ease(69.64,69.23,t)
   const release=pulse(t,70.19,.23)
   const swallow=pulse(t,69.16,.1)-.64*pulse(t,69.36,.094)
   pull-=.46*hold+.23*swallow-.29*release
   brace+=.41*hold+.14*swallow-.38*release
   // On the released sob the eyes find the high mark ahead of the
   // chin. The lid then catches up without cutting into the keyed blink.
   const look=ease(69.92,70.21,t)*ease(71.73,71.01,t)
   const after=ease(70.01,70.42,t)*ease(71.82,71.14,t)
   a.y+=2.71*look-.62*hold
   a.x-=1.08*look+.36*hold
   follow+=.92*after-.61*hold
   pull-=.26*after
   a.shut+=.052*hold*(1-blink)
 }
 // Keep the same picture beat, but not three simultaneous peak laughs.
 // The wink is still controlled by Nobara's role track after this stage.
 if(t>=106.5&&t<=109.5){
   const camera=ease(106.78,107.57,t)*ease(109.46,108.73,t)
   const breathe=pulse(t,107.87,.27)
   if(id==='nobara'){
     a.mouth=(a.mouth||0)*(1-.44*camera-.18*breathe)
     a.joy*=1-.16*camera
     pull-=.58*breathe
     brace+=.14*camera
   }else if(id==='yuji'){
     a.mouth=sat((a.mouth||0)+.12*breathe-.11*pulse(t,108.22,.15))
     pull+=.72*breathe
   }else if(id==='gojo'){
     a.mouth=(a.mouth||0)*(1-.29*camera)
     a.joy*=1-.11*breathe
     pull-=.17*camera
   }
 }
 a.pull=sat(pull,-1,1)
 a.brace=sat(brace)
 a.pursuit=sat(follow,-1.16,1.16)
 // The kiss has its own blocking and local compression. Protect those
 // surface anchors, and the choreographed front-jaw strikes in the duels.
 const kiss=(id==='gojo'||id==='utahime')?ease(109.89,110.34,t)*ease(112.49,112.23,t):0
 const duel=(id==='yuji'||id==='sukuna')&&(t>=39&&t<48||t>=90&&t<99)
 const cutaway=(t>=45&&t<46.375)||(t>=96&&t<97.458)
 a.freeJaw=duel&&!cutaway?0:1-kiss
 return a
}
