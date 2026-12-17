// Rigid frame basis for the worn spectacles. The same equations drive
// the actor AND define a history-independent release with a known speed.
// The torso spring settles over the held weight before the free fall.
import {T,vec,pulse,ease,sin} from './math.js'
export const opticalScale=1.134
export function step(t){
 const wake=ease(59.36,60.346,t),rest=ease(59.71,61.24,t)
 const heel=pulse(t,60.14,.201),draw=pulse(t,60.779,.414)
 const breeze=pulse(t,59.861,.342)+.62*pulse(t,61.81,.512)
 const breath=sin((t-59.47)*2.36)
 const quiet=sin((t-59.7)*3.496)
 const wave=sin((t-59.25)*4.283)
 const hips=1-ease(60.24,60.66,t)+ease(62.44,63.54,t)
 const center=[-24+62*wake+7*wave*hips,-17+13*wake+2.4*breath*hips-4.5*heel,0]
 const spine={
   roll:.051-.082*wake,bank:.049-.107*wake+.048*rest+.013*breath,
   lean:.041-.091*wake-.025*draw,twist:-.137+.247*wake-.259*rest,
   turn:.742-.911*rest-.128*draw,nod:-.197+.322*wake-.281*rest+.024*breath}
 return {wake,rest,heel,draw,breeze,breath,quiet,wave,center,spine,ear:.073*wave-.029*rest}
}
export function headFrame(t){
 const {center,spine:s,ear}=step(t)
 const q=new T.Quaternion().setFromEuler(new T.Euler(0,0,s.roll,'ZYX'))
 q.multiply(new T.Quaternion().setFromEuler(new T.Euler(s.lean,s.twist,s.bank,'YXZ')))
 const p=vec(0,755,20+31*s.nod).applyQuaternion(q).add(vec(...center))
 q.multiply(new T.Quaternion().setFromEuler(new T.Euler(s.nod,s.turn,ear,'YXZ')))
 return {p,q}
}
