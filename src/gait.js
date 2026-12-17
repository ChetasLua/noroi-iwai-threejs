// Coordinates in the dog's sagittal frame (+Z forward, Y up).  The shot,
// water and articulated rig all use this distance clock. A paw has exactly
// one road-space anchor during stance, not an IK target eased toward one.
import {PI,sin,mix,sat} from './math.js'

export const unit=255, stride=8.31, span=unit*stride, contactDuration=.27
export const lead=33.981,cut=36,launch=37.17,hit=37.535,landing=launch+.72
export const rush=3375,accel=rush/(cut-lead),approach=.5*rush*(cut-lead)
export const phase0=.23,phase1=phase0+approach/span
const smooth5=t=>{t=sat(t);return t**3*(10+t*(6*t-15))}
export const gate=(a,b,t)=>smooth5((t-a)/(b-a))
// Integral of t²(1−t)²(24+168(t−½)²). Same C² endpoints as smooth5,
// but a flatter mid-swing speed: no single-frame zip through the leg pair.
const transfer=t=>t**3*(22+t*(-75+t*(114+t*(-84+24*t))))

// Accelerate off the supports for 87 ms. Constant negative acceleration
// thereafter, then absorb the downward velocity before the settling pose.
// This makes both velocity and acceleration continuous at the road.
export function rise(t){
 const u=Math.max(0,Math.min(t-launch,landing-t)),r=.087
 const h=u<r?r*((u/r)**3-.5*(u/r)**4):u-.5*r
 const v=h/(.36-.5*r)
 return 512*v*(2-v)
}

export const toeHeight=.276, toeCenter=.1
function spec(side,rear){
 const offset=(rear?.52:.031)+.068*side
 const rootZ=rear?-5.742:-1.694, rest=rootZ+(rear?-.339:.307)
 const width=rear?.601:.719
 const scale=rear?.832:.927
 return {rear,side,offset,rootZ,rest,width,scale}
}
export const feet=[-1,1].flatMap(s=>[spec(s,false),spec(s,true)])
function phaseOf(cycles,leg){
 const q=cycles+leg.offset
 return q-Math.floor(q)
}
export function contactAt(leg,n){
 const phase=n-leg.offset
 return phase<phase1?lead+Math.sqrt(2*(phase-phase0)*span/accel):cut+(phase-phase1)*span/rush
}

// First, a collecting fore step. The rear feet leave one at a time
// while the front pair take the load, then the stride reaches full length.
// Each [lift, plant] segment interpolates fixed *world* contacts. At either
// end horizontal and vertical velocity AND acceleration match the road.
function collect(t,cycles,leg){
 const {side,rear,offset}=leg,d=cycles-phase0
 const landing=contactAt(leg,1),right=side>0
 let z=side*(rear?-.255:.286),start
 if(rear)start=right?34.083:34.348
 else if(right)start=34.596
 else{
   const first=.188*stride
   if(t<34.391){
      const u=gate(33.964,34.391,t),h=sat((t-33.964)/.427)
      return {path:mix(z,first,u)-stride*d,h,factor:.465}
   }
   z=first
   start=34.868
 }
 const h=sat((t-start)/(landing-start))
 const next=(1-offset-phase0+.5*contactDuration)*stride
 return {path:mix(z,next,transfer(h))-stride*d,h,factor:rear?.636:.811}
}

export function gait(t,cycles,run,leap,tracked,leg){
 const {rear,side,offset,rest,width,scale,rootZ}=leg
 const a=phaseOf(cycles,leg)
 const h=sat((a-contactDuration)/(1-contactDuration))
 // The last third of the return opens out into the next pad strike.
 let path=stride*(.5*contactDuration-a+transfer(h))
 let step=h,factor=tracked?1:run
 if(tracked&&cycles+offset<1){
    const first=collect(t,cycles,leg)
    path=first.path;step=first.h;factor=first.factor
 }else if(tracked&&t>=hit){
    path=side*(rear?-.247:.193)+(rear?-.165:.284)
    step=0
 }else if(!tracked)path=mix(side*(rear?-.182:.194),path,run)
 const arch=sin(PI*step)**2
 const swing=arch*(1-(1-arch)**6)*factor
 // Late release of the last thrusting hind pad. Subtract the root's rise
 // until that paw is clear. Keep the landing staggered as well.
 const release=rear?(side<0?contactAt(leg,4)+contactDuration*span/rush:launch+.006)
                   :launch+(side<0?.007:-.046)
 const land=landing+(rear?(side>0?.116:.16):side>0?.047:0)
 const reach=tracked?gate(release,release+(rear?.21:.244),t)*gate(land,land-(rear?.29:.239),t):leap
 const flat=.046,u=sat((t-release)/flat)
 const clock=t<release?t:release+flat*(u-u**3+.5*u**4)
 const lockY=tracked&&rear&&t>launch&&t<hit?rise(clock)/unit*(1-reach):0
 const grounded=(step===0||step===1||factor===0)&&reach===0
 return {a,h:step,swing,reach,lockY,grounded,rest,width,scale,path,rootZ}
}
