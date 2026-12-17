import {T,vec,ease,pulse,jump,sin,cos,mix,PI,point} from './math.js'
import {sun,light} from './surface.js'
import {filaments,shed} from './filament.js'
import {heart,heartRadius,heel} from './heart.js'
import {invocation} from './vow.js'

import {omen} from './eclipse.js'
import {rupture} from './rift.js'
import {fracture} from './breaker.js'
import {handheld,shake,impact,creep} from './motion.js'
export {rupture}
const period=rupture-78.04
export const squash=t=>1-Math.exp(-55*Math.max(0,t-rupture))
const rest=heel(rupture)*heartRadius(rupture,5.91)
export function trajectory(t,anchor,amount=5.91){
 // Depart along the moving palms before the force directed downward
 // overtakes the initial release velocity. Join the asphalt at the first
 // contact of the lower cap. Millimetres. The body does not teleport.
 const s=Math.min(period,Math.max(0,t-78.04))
 const handoff=ease(0,.122,s)
 const q=vec(-14-101*s,463-416*s-(1318-rest-416*period)*s*s/(period*period),614+496*s+703*s*s)
 q.lerp(anchor,1.-handoff)
 if(t>=rupture)q.y=-855+heel(t)*heartRadius(t,amount)*(1-.91*squash(t))
 return q
}
export function recoil(t,d){
 const {cam,crew,lens,beam,mix:post,street}=d
 const a=invocation(t,d)
 const {at,star}=a.gather,age=t-rupture
 const start=ease(77.968,78.583,t),slam=ease(78.093,78.483,t)
 const follow=ease(78.462,80.998,t),lurch=jump(t,rupture,.236)
 const yank=ease(78.442,79.48,t)
 const bind=1.-ease(rupture,rupture+.098,t)
 const core=trajectory(t,at,star*bind)
 const kick=pulse(t,78.061,.073)
 street('fire',.69-.381*start+.211*yank-.242*ease(80.117,80.936,t))
 const turn=ease(79.847,81.121,t)
 const center=vec(-12+492*turn,492-713*slam+344*follow+1024*turn,191+398*start-189*follow+1092*turn)
 const gap=1768+1741*start+2264*yank+9567*follow-6147*turn
 const az=-.061+.518*start-.701*follow-.659*yank-.671*turn
 const lift=.116+.267*start+.613*follow+.139*yank-.826*turn
 // Operator: braced on the slam, a hard kick on rupture that rebounds,
 // then a loose drifting crane over the crater that never locks off.
 const h=handheld(t,50,1.9*(1-follow)+.7*follow+1.6*Math.exp(-3*Math.max(0,age))*(age>0))
 const hitDolly=impact(rupture,t,.06,.3),settle=creep(79.2,81,t)
 center.y-=38*hitDolly
 lens(center,gap*(1-.05*hitDolly)*(1-.035*settle),az+h.az+.03*settle,lift+h.alt-.018*hitDolly,-.109+.308*start-.385*yank+.267*follow+h.roll+.022*hitDolly,1.6*kick+shake(t,[[rupture,23],[rupture+.11,7]],.236),30+6*start+6*follow-1.2*hitDolly)
 post.sharp+=14-99*(1-start)-116*start
 post.aperture=.716-.41*start-.287*follow+.11*turn
 post.nearGate=.764*(1-start)
 post.bloom=.564+.214*kick+.207*lurch
 post.expose=.063*kick+.036*lurch-.113*slam
 post.outline=.813
 post.streak=.021*lurch
 if(d.gl&&age>=0)(crew.breaker??=fracture(d.scene)).break(t,core)
 if(d.gl&&bind>.0002){
   if(t>78.159)(crew.emberWake??=shed(d.scene)).shed(t,x=>trajectory(x,at),cam.position)
   if(t<78.39)(crew.silkFlame??=filaments(d.scene)).charge(t,a,core,star*16)
   const rot=a.chest.getWorldQuaternion(new T.Quaternion()).slerp(new T.Quaternion(),slam)
   ;(crew.emberSeed??=heart(d.scene)).show(t,core,star*bind,rot,squash(t))
 }
 beam(core,.276*bind+.103*kick+.53*lurch,vec(1,.187,.061))
 light('#ffc78f','#6658a3','#ff5736',.79-.193*kick+.136*start,.51-.989*turn,.42,.295-.683*turn)
 sun.magnet.value.copy(core)
 sun.nova.value.set(1,.132,.031).multiplyScalar((.483+.197*start)*bind+.068+1.74*lurch)
 if(t>=79.78){
   const q=omen(t,d)
   const r=ease(79.87,80.478,t)
   sun.magnet.value.set(q.x,q.y+413,q.z)
   sun.nova.value.set(.371,.547,1).multiplyScalar(1.93*r)
   sun.rim.value.lerp(vec(.307,.882,1.28),r)
   post.expose+=.061*turn
   post.bloom-=.122*turn
 }
 a.burst={t,core,age,star:star*bind}
}

