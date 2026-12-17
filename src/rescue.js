import {vec,ease,pulse,mix,point,PI,sin} from './math.js'
import {radius} from './kneel.js'
import {armPoleAt} from './windward.js'

// Spot the knee and let it resist the initial pull. Unlike a flat-foot
// pose interpolated from standing, the top of the shin and rolled sole
// both remain fixed throughout the six-hand transfer.
export const kneeOff=104.59,footOff=104.749,footSet=105.525
const roll=1.107
const floor=-855
const ankle=vec(-131,floor+radius(roll),-568)
const pin=vec(-115,-783.5,-568+Math.sqrt(402**2-16**2-(ankle.y+783.5)**2))
export function restore(t,legs,{q,up,dip,drive,sway,breath,settle}){
 const x=17*q+8*dip-32*up-16*drive+5*sway
 const shiftZ=-42*dip+11*breath
 const z=-338+24*q+116*up+24*drive+shiftZ
 const fixedY=pin.y+Math.sqrt(398**2-(pin.x-x+95)**2-(pin.z-z)**2)
 const y=mix(fixedY,-53+14*settle,up)
 const shiftY=y-(-412+359*up-29*dip+9*breath+14*settle)
 const step=ease(footOff,footSet,t)
 const pitch=roll*(1-ease(footOff+.054,footSet-.051,t))
 const back=vec(ankle.x,floor+radius(pitch)+92*sin(PI*step),ankle.z+190*step)
 const center=[x,y,z],planted=[back,vec(168,floor+radius(0),-11)]
 legs[0].splice(6,3,mix(x-pin.x,142,up),mix(pin.y-y,-339,up),mix(pin.z-z,207,up))
 legs[1].splice(6,3,183,-131,401)
 // Elevate the loose wrist outside the front knee instead of travelling
 // through it on the way to Nobara's wrist. The bracing solve takes over.
 const far=ease(102.317,103.163,t),near=ease(102.183,102.976,t)
 for(let j=0;j<2;j++){
    const w=j?vec(358+28*far,48+55*far,147+123*far):vec(-282-6*near,41+36*near,196+91*near)
    const a=[...armPoleAt(w,j),Math.abs(w.x),w.y,w.z]
    const u=ease(102.328,102.86,t)
    for(let k=0;k<6;k++)legs[j][k]=mix(a[k],legs[j][k],u)
 }
 function measure(a){
   const g=a.guides[0]
   g.foot.rotation.set(pitch,0,0)
   const k=point(g.shin,0,0,0)
   a.kneel={q:k,focus:pin,t,pitch,pressure:1-up,drift:k.distanceTo(pin)}
 }
 return {center,planted,measure,shiftZ,shiftY}
}
export function offer(pose,t,girl){
 const early=ease(102.05,102.886,t)
 for(let j=0;j<2;j++){
   const near=Boolean(j)===girl
   const hold=near?early:ease(102.027,102.783,t)
   // At the cut they have turned in and are already reaching. Leave room
   // in front of the pleats for the knuckles, not just for the wrist bone.
   const width=(girl?357:268)+(near?13:0)-25*hold
   const rise=(near?36:67)+(girl?51:-23)+43*hold
   const lead=(near?114:52)+26*hold
   const values=[width-25,229+12*hold,-48+36*hold,width,rise,lead]
   const u=ease(102.18,102.579,t)
   for(let k=0;k<6;k++)pose[j][k]=mix(values[k],pose[j][k],u)
 }
}

