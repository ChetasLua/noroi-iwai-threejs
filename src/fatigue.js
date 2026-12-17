// Last walk. Millimetres, signed chest basis. A guarded right side gives
// a short swing on that side; stance is a world anchor, not an IK target
// drifting with the pelvis. The rate dips on each bad footfall.
import {T,PI,tau,vec,point,ease,sat,mix,sin,cos,pulse} from './math.js'
import {gait} from './duel.js'
import {handheld,wave} from './motion.js'
export function limping(t){
 const time=t-57
 const phase=.327+.697*time-.059*ease(.471,1.09,time)-.134*ease(1.83,2.361,time)
 const arc=phase*tau
 const stride=686
 const z=(phase-1.761)*stride
 const marks=[0,1].map(i=>{
  const s=i?1:-1
  const u=(phase+.5*i)%1,f=sat(u/.454)
  const lift=sin(PI*f)**2
  const yaw=s*(i?.146:.17)
  const pitch=(.517*cos(PI*f)+.046)*lift
  const ankle=vec(s*(103+16*lift),-781+lift*((i?139:114)+34*cos(PI*f)),
    z+stride*(ease(0,1,f)-.279-u)-lift*28*cos(PI*f)+(i?17:-26))
  return {ankle,yaw,pitch,plant:u>=.454}
 })
 const sink=pulse(t,57.34,.141)+pulse(t,58.932,.238)
 const drag=pulse(t,58.381,.284)
 const contraction=.2+.61*pulse(t,58.163,.316)+.113*sin(arc+.64)
 const x=24*sin(arc+.172)+6.32*sin(arc*2)-22*sink
 const pelvis=[x,-42-12*cos(arc*2-.37)-29*sink-17*drag,z]
 return {marks,phase,arc,sink,drag,contraction,pelvis}
}

export function cover(g,load,options={}){
 const {palm}=g.guides[0]
 // check/fitRibs.mjs seats the right hand on the actual lapel, not
 // an offset ellipsoid. The grip travels a fraction of a millimetre.
 const s=(load-.51)*.0022
 const fit={0:[.04262+s],1:[-.03907+s],2:[-.07454+s],3:[-.07024+s],4:[0,0,0,.09934-s]}
 const {axis=[.643,.342,.738],normal=[-.68,-.25,.67],flex=.075,fan=.847,delta=fit}=options
 const dir=vec(...axis).normalize(),side=dir.clone().cross(vec(...normal)).normalize()
 palm.node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,dir,side.clone().cross(dir)))
 palm.flex(flex,4,1,{portrait:.79,fan,...delta})
 palm.bearing.value=.803+.19*load
}

export function lastWalk(t,d,options={}){
 const {actor,mix:post,air,lens}=d
 const m=limping(t),{marks,phase,arc,sink,drag,contraction,pelvis}=m
 const advance=(t-57)/2.25
 const relief=ease(58.731,59.49,t)
 const catching=ease(58.76,59.24,t)
 const catchBreath=ease(58.274,59.26,t),flinch=pulse(t,58.146,.137)
 const move=gait(phase,false)
 const wrist=options.wrist||[-181.7,211,51.63]
 const lag=cos(arc+PI-.427)
 const pole=options.pole||[-387-8*lag,98,-156+11*contraction]
 move[0].splice(0,6,-pole[0],pole[1],pole[2],-wrist[0],wrist[1],wrist[2])
 move[1].splice(0,6,273,161,-119+23*lag,214+7*lag,-93+38*lag*lag+17*drag,32+144*lag)
 for(const [i,p] of move.entries())p.splice(6,3,121,-327,211+41*sin(arc+PI*i))
 // Laboured breathing lifts both shoulders; the head lags the chest by
 // a few frames and dips on each exhale.
 const gasp=sin(tau*.93*(t-57)-.4),gaspLate=sin(tau*.93*(t-57.07)-.4)
 const clavicles=[vec(12,-32+9*contraction+7*gasp,31),vec(-12,-4-13*drag+5*gasp,16*lag)]
 const g=actor('nanami',pelvis,move,
  {joy:.064*catchBreath,mouth:.12*catching,pain:.83*(1-relief)+.091*flinch,shut:.142+.137*flinch,wind:1.179+.519*sink,glass:0,
    roll:.063*sin(arc+.71)+.119*drag-.091*catchBreath,
    x:-1.62+.71*catchBreath,y:-1.41+1.617*catchBreath},
  {turn:.265+ .187*catchBreath+.218*catching+.067*cos(arc)+.012*wave(1.7*t,6),nod:.272+.127*flinch+.113*sink-.316*catchBreath-.224*catching-.028*gaspLate,
    bank:.112+.115*sink-.048*cos(arc)+.051*flinch,
    lean:.176+.153*sink+.112*drag-.073*catchBreath-.017*gasp,
    roll:.066+.049*sin(arc)+ .024*drag-.116*ease(58.957,59.361,t),planted:marks.map(x=>x.ankle),twist:.053*cos(arc)-.291+.074*drag,clavicles})
 for(const [i,a] of g.guides.entries()){
   const orient=new T.Quaternion().setFromEuler(new T.Euler(marks[i].pitch,marks[i].yaw,0,'YXZ'))
   a.foot.quaternion.multiply(orient)
 }
 cover(g,contraction,options)
 g.guides[1].palm.flex(.117+.237*contraction+.058*sink,4)
 g.glasses.visible=true
 g.glasses.position.y=0
 g.glasses.rotation.set(.04,0,0)
 g.walk=m

 // Camera travels at hip speed but does not absorb the actor's head bob.
 const drift=ease(.15,1.,advance)
 // A shoulder rig walking backwards with him: the operator's own step
 // rhythm, a late pan that catches up after each bad footfall.
 const op=handheld(t,38,.85),late=.012*sin(arc-.9)+.018*drag+.01*pulse(t,58.46,.22)
 lens([-24-33*drag-102*catching,354+166*drift+58*catching+5*cos(2*arc-.6),pelvis[2]+97],2440-917*drift,
   -.29+.478*advance+op.az+late,-.086+.166*drift+op.alt+.004*sin(2*arc-1.1),.089-.132*advance+.029*drag+op.roll,1.47)
 post.aperture=.698
 post.nearGate=.511
 post.fade=ease(57.36,57,t)
 air.density=.254+.05*cos(t*3)
 air.alpha=.68+.069*sin(arc)
 air.speed=.697
 air.gust=.431
 air.eddy=.17*flinch+.191*drag-.063*cos(arc)+.68*catching
 air.alpha*=1.-.83*catching
 post.expose=.43*ease(59.079,59.32,t)
 return g
}
