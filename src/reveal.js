// Teacher / the seal. All positions on the silk and the moving thumb
// are expressed in actual geometry, not a 2-D overlay on a close-up.
import {T,point,vec,mix,sin,cos,ease,sat,pulse,PI} from './math.js'
import {tween} from './kata.js'
import {crossFingers} from './mudra.js'
import {light,sun} from './surface.js'
import {blue} from './effects.js'
import {snap,impact,idle,handheld,creep,shake} from './motion.js'
const turn=(axis,z)=>{
 const x=axis.clone().cross(z).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,x.clone().cross(axis)))
}
function hook(t,a,u,rise){
 const g=a.guides[1],p=g.palm,head=a.root
 const bearing=head.getWorldQuaternion(new T.Quaternion())
 const Y=vec(-.83+.148*rise,.54+.193*rise,-.131).normalize().applyQuaternion(bearing)
 const normal=vec(.617,.127,.897).normalize().applyQuaternion(bearing)
 const z=turn(Y,normal)
 const fold=mix(.21,.834,u)
 const shape={portrait:u,0:[-.207*u,-.016*u,-.201*u],1:[-.281*u,-.15*u,.036*u],4:[-.261*u,.072*u,.05*u,.051*u]}
 const flex=()=>p.flex(fold,3,u,shape)
 flex()
 const pad=()=>p.pad(0,87,12)
 const contact=head.localToWorld(a.blindfold.userData.hem())
 const goal=contact.clone().sub(pad().multiplyScalar(p.node.scale.x).applyQuaternion(z))
 const hint=point(a.chest,320+36*rise,269+31*rise,274)
 hint.lerp(point(g.fore,0,0,0),1-u)
 const sweep=sin(PI*u)
 g.reach(goal,hint,Y,normal,u,fold,{turn:u,offset:vec(114,24,62).multiplyScalar(sweep)})
 flex()
 const finger=p.node.localToWorld(pad())
 a.maskTouch={t,u,rise,contact,finger,gap:finger.distanceTo(contact)}
}
export function seal(t,a,u){
 const p=a.guides[0].palm
 const q=new T.Quaternion().setFromEuler(new T.Euler(.013,-.193,-.103))
 p.node.quaternion.slerp(q,ease(.23,.94,u))
 crossFingers(p,u,t)
}
export function reveal(t,d){
 const {crew,lens,actor,weather,air,beam,fx,mix:post}=d
 const u=(t-15)/3,step=snap(15.093,16.243,t,.78)
 const hookUp=snap(15.173,16.082,t,.8)
 // Acting layer: breath and weight never stop; the head (and the gaze under
 // the silk) leads the hand; the pull lands as a beat the head rides out.
 const life=idle(t,1.7),lead=snap(15.0,15.86,t,.62),orbit=t>=17.04?1-(1-sat((t-17.04)/.96))**2.1:0
 const kick=impact(16.566,t,.11,.38)
 const strain=ease(16.081,16.565,t)
 const pull=strain*(.968+.032*sin(9.35*(t-16.46))+.037*pulse(t,16.576,.093))
 const cold=ease(15.926,16.935,t)
 const flash=pulse(t,16.661,.113)
 const pose=tween('rest','seal',step)
 // The seal hand has a separate rhythm. Keep the other elbow out at
 // rib height before the upward motion reaches the temple.
 // Do not run the signing palm through the jacket on the way up. Keep
 // its ulna ahead of the rib-cage, then draw it back above the sternum.
 const sweep=sin(PI*step)
 pose[0][0]+=56*(1-step);pose[0][2]+=138*step+48*sweep
 pose[0][3]+=14*step+8*pull+63*(1-step)
 pose[0][4]+=34*step;pose[0][5]+=53*step+164*sweep
 pose[1].splice(0,6,326,262,48,258,149,175)
 const go=actor('gojo',[6*life.sway,4.5*life.breath-5*sin(PI*sat((t-15.05)/.9)),0],pose,
   {joy:.07+.583*ease(15.99,16.677,t),blindfold:1,reveal:pull,
     wind:.893+.84*strain+.81*flash,roll:.148-.152*step-.085*pull,
     x:-.694+.92*strain+.13*snap(16.76,16.84,t)+.1*snap(17.1,17.28,t),y:-.41+.774*pull,shut:ease(16.085,16.281,t)*ease(16.572,16.311,t),
     fire:.805*strain},
   {turn:-.142+.236*(.55*lead+.45*step)-.103*pull+.012*life.sway+.045*snap(17.22,17.85,t),nod:.231-.272*(.5*lead+.5*step)+.039*pull-.03*kick+.01*life.breath,
    clavicles:[vec(7,4,20).multiplyScalar(step),vec(-8,17,9).multiplyScalar(hookUp)],
    hands:[1,4],handsWeight:[ease(.243,.869,step),1]})
 seal(t,go,ease(.2,.978,step))
 hook(t,go,hookUp,pull)
 const eye=point(go.root,33,1,74)
 if(u<.68){
  const target=point(go.root,8*pull,-53+22*pull,36+31*pull)
  const c=.68*creep(15,17.04,t),push=.7*snap(15.2,16.45,t,.85)+.3*creep(15,17.04,t),h=handheld(t,4,.6)
  lens(target,1680-906*push-88*pull,.592-.916*c+.037*pull+h.az,-.252+.292*c+.068*pull+h.alt,-.139+.095*c+.172*pull+h.roll,shake(t,[[16.566,3.5]],.16))
  post.dusk=cold
  post.aperture=.607
  post.bloom=.31+.326*flash
  sun.key.value.lerp(vec(.931,.951,1.036),cold)
  sun.fill.value.lerp(vec(.654,.717,.904),cold)
  sun.rim.value.lerp(vec(.37,.819,1.),cold)
  beam(eye,pull*(.109+.124*flash),blue)
  sun.magnet.value.copy(eye)
  sun.nova.value.copy(blue).multiplyScalar(.096*pull+.091*flash)
 }else{
  crew.place=null;weather.voidness=1
  light('#c5d4fc','#817cbe','#9df4ff',1,-.74,.43,.34)
  const slide=orbit,h=handheld(t,8,1.1)
  lens(point(go.root,0,-118-93*slide,36),1146+1779*slide,-.078+.163*slide+h.az,-.115-.046*slide+h.alt,.082-.122*slide+1.6*h.roll,shake(t,[[17.048,7]],.18))
  fx.shards.show(t,vec(0,386,-143),{c:blue,power:.036,furl:ease(.62,.872,u),count:391})
  beam(eye,.24,blue);post.bloom=.417
  post.expose=.24*pulse(t,17.048,.088)
 }
 air.density=.026+.049*pull;air.alpha=.439;air.color=blue
 post.outline=.774
}

