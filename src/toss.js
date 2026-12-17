// The long lens follows the delayed second blast. One unit is a mm.
// The middle third of the arc plays slower than takeoff and landing.
// Solve on the same clock for hips and both treads. Boot 1 reaches the
// road first; the heel of the leading boot is still in the air.
import {cos,sin,sat,ease,PI,pulse} from './math.js'
export const hit=94.125,up=hit+.055,down=95.396,early=down-.072
export const span=2633,height=608,seconds=Math.sqrt(8*height/9810)
function clock(t){
 const u=sat((t-up)/(down-up))
 return u+.284*Math.sin(2*PI*u)/(2*PI)
}
// The hips do not change their vertical velocity instantaneously. Roll
// velocity into a short positive ramp on takeoff and a crouch on arrival.
function runoff(x,r=.048){
 if(x<r)return x*x/(2*r*(1-r))
 if(x>1-r)return 1-(1-x)*(1-x)/(2*r*(1-r))
 return (x-.5*r)/(1-r)
}
export function tossTime(t){
 return runoff(clock(t))
}
export const displacement=t=>span*t*(1.127-.127*t)
export const centre=t=>{
 const s=seconds*tossTime(t)
 return 4905*s*(seconds-s)
}
export function airborne(t){
 const f=tossTime(t),lift=4*f*(1-f)
 const dropped=ease(.49,.963,f),reach=ease(.38,.873,f)
 const toss=ease(.027,.342,t-hit)*(1-dropped)
 const snap=pulse(t,down+.061,.128)*ease(down-.191,down+.003,t)
 const settle=ease(.672,.972,f)*(1-ease(down+.121,down+.682,t))
 const drop=ease(down-.281,early,t)
 const turn=ease(.034,.377,t-hit)*ease(.964,.527,f)
 return {f,lift,dropped,reach,toss,snap,settle,drop,turn}
}
export function ankles(t,feet){
 const f=tossTime(t)
 for(let i=0;i<2;i++){
   const foot=feet[i]
   const step=tossTime(t+(i?.072*ease(down-.517,early,t):0))
   const lift=4*step*(1-step)
   // The rear thigh extends to absorb the load. The leading knee tucks,
   // opens and reaches away from the other shin before its foot returns.
   const curl=ease(.016,.361,step)*(1-ease(.428,.863,step))
   const opened=ease(.44,.84,step)*(1-ease(.884,1.,step))
   const plant=ease(.603,.992,step)
   foot.x+=displacement(step)+(i?85:-174)*plant
      +lift*(i?-173:-94)+(i?-96:-177)*curl+(i?47:-54)*opened
   foot.y+=(i?536:571)*lift+(i?114:275)*curl
   foot.z+=(i?145:-84)*lift+(i?-69:56)*plant
 }
}
// Public data for the stage make-up, water sheet and score.
export const exchangeTime=t=>Math.max(0,t-up)

