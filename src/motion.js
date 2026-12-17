// Choreography toolkit shared by every scene. Pure functions of score time t
// (seconds): no state, no history, so any single frame, seek, test or shutter
// sub-sample evaluates exactly the same pose. Nothing else imports this file
// unless a scene opts in, so adding it changes no existing frame.
import {sat,mix} from './math.js'
const {exp,sin,cos,atan2,sqrt,PI,max,min,abs}=Math
const smooth=x=>x*x*(3-2*x)

// Fast-out, cushioned-in move from 0 to 1 over [a,b]. Zero velocity at both
// ends (C1), but most of the travel happens early, like a real strike or
// head turn, instead of the symmetric smoothstep "tween" look.
export const snap=(a,b,t,bias=.6)=>{const u=sat((t-a)/(b-a));return smooth(u**bias)}

// Slow-in, fast-out (accelerating) move: weight leaving, a fall, a lunge.
export const launch=(a,b,t,bias=1.7)=>{const u=sat((t-a)/(b-a));return smooth(u**bias)}

// Anticipation + action: dips to -back during the wind-up [a-lead, a], then
// snaps through 0 to 1 by b. Continuous value and velocity throughout.
export function windup(a,b,t,back=.14,lead=.4){
 const pre=(b-a)*lead
 if(t<a){const u=sat((t-(a-pre))/pre);return -back*smooth(u)}
 return -back+(1+back)*snap(a,b,t)
}

// Damped-spring settle from 0 to 1 starting at a. `rise` is the time to first
// reach 1, `zeta` the damping (0.3 = lively overshoot, 0.7 = firm). C1 at a.
export function spring(a,t,rise=.25,zeta=.42){
 const tau=t-a
 if(tau<=0)return 0
 const wd=(PI-Math.acos(zeta))/rise,w=wd/sqrt(1-zeta*zeta)
 const e=exp(-zeta*w*tau)
 return 1-e*(cos(wd*tau)+zeta/sqrt(1-zeta*zeta)*sin(wd*tau))
}

// Impact response normalised to a peak of 1: instant velocity at c (a hit),
// first peak after `peak` seconds, then a damped rebound. Zero before c.
export function impact(c,t,peak=.07,zeta=.32){
 const tau=t-c
 if(tau<=0)return 0
 const wd=atan2(sqrt(1-zeta*zeta),zeta)/peak,w=wd/sqrt(1-zeta*zeta)
 const h=x=>exp(-zeta*w*x)*sin(wd*x)
 return h(tau)/h(peak)
}

// Same shape as math.js jump() but with a short attack, so a hit reaction
// starts over ~2 frames instead of teleporting in one.
export const softJump=(t,c,s,attack=.034)=>t<=c?0:smooth(sat((t-c)/attack))*exp(-max(0,t-c-.5*attack)/s)

// Smooth noise in [-1,1] (sum of incommensurate sines). Deterministic in t.
export const wave=(t,seed=0)=>.55*sin(t*1.0+seed*12.9898)+.3*sin(t*2.31+seed*78.233+1.7)+.15*sin(t*5.13+seed*37.719+4.1)

// Living holds: breathing, weight shift and a fighter's guard bounce, so no
// pose ever freezes. Scale each output before adding it to an angle/offset.
export function idle(t,seed=0,bpm=160){
 const beat=2*PI*bpm/60
 return {breath:sin(2*PI*.27*t+seed*2.1),sway:wave(.45*t,seed),
   bounce:abs(sin(.5*beat*t+seed))*2-1,shift:wave(.18*t,seed+3)}
}

// Overlapping action: the time a joint k steps down the chain should sample.
// Shoulder->elbow->wrist->fingers each trail by `frames` sixtieths.
export const lag=(t,k,frames=1.6)=>t-k*frames/60

// Hand-held operator offsets (radians) for lens(az, alt, roll). amt=1 is a
// calm shoulder rig; 2-3 for a fight; 0.3 for a locked tripod that breathes.
export function handheld(t,seed=0,amt=1){
 return {az:amt*(.0042*wave(.83*t,seed)+.0011*wave(3.1*t,seed+5)),
   alt:amt*(.0033*wave(.71*t,seed+9)+.0009*wave(2.7*t,seed+2)),
   roll:amt*(.0026*wave(.52*t,seed+4))}
}

// Camera shake magnitude for lens(..., shake): sum of decaying kicks.
// hits = [[time, strength], ...]; strength ~ 6-14 for a punch, 25+ for a blast.
export const shake=(t,hits,decay=.2)=>hits.reduce((s,[c,k])=>s+k*softJump(t,c,decay,.016),0)

// A point along an arc from p to q (arrays or {x,y,z}), lifted by `lift`
// (same shape) at mid-travel. Limbs travel in arcs, never straight lines.
export function arc(p,q,u,lift){
 const P=Array.isArray(p)?p:[p.x,p.y,p.z],Q=Array.isArray(q)?q:[q.x,q.y,q.z],L=Array.isArray(lift)?lift:[lift.x,lift.y,lift.z]
 const s=sin(PI*sat(u))
 return P.map((x,i)=>mix(x,Q[i],u)+L[i]*s)
}

// Camera move across a whole shot: slow creep that never fully stops.
export const creep=(a,b,t)=>{const u=sat((t-a)/(b-a));return .5*u+.5*smooth(u)}
