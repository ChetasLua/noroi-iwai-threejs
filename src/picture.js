import {T,vec,point,ease,pulse,mix,sin,cos} from './math.js'
import {sun} from './surface.js'
import {tween,kata} from './kata.js'
import {snap as quick,spring,handheld,creep,wave as drift} from './motion.js'

// The raised signs live in the same world as the faces. Wrist goals
// intersect the group plane at separate times, rather than both arriving
// with the same interpolated local-pose angle.
export function picture(t,d){
 const {actor,lens,mix:post,air}=d
 const k=t-106.5,q=ease(.096,1.263,k),smile=ease(.246,1.047,k)
 const push=ease(.023,1.263,k),r=ease(2.41,3.19,k)
 const pop=pulse(k,2.25,.1),snap=pulse(k,2.34,.086)
 const laugh=pulse(k,1.196,.148)+.708*pulse(k,1.666,.185)+.55*pulse(k,2.643,.185)
 const ys=ease(.053,1.129,k)-.22*r,ns=ease(.256,1.414,k)-.119*r
 const wave=ease(.209,1.17,k),arch=wave*sin(9.8*k+.63)
 const breakEye=(at,s=.063)=>pulse(k,at,s)
 // Front to back: Nobara, Yuji, then the two men leaning in.
 // The hips stay over marked ankle pairs, not over the face rectangles.
 const dress=['megumi','yuji','nobara','gojo']
 const up=vec(0,1,0),street=-855,mark=1662
 const roots=[[-685,-352],[-193,-112],[227,151],[673,-237]]
 // Shutter beat: the group squeezes in and holds its breath for the
 // click, then lets it go one by one (Gojo first, Megumi last) and turns
 // to each other. Eyes lead each head by ~5 frames.
 const hold=quick(1.78,2.3,k)*(1-quick(2.4,2.75,k))
 for(const [i,id] of dress.entries()){
  const a=i===0,b=i===1,c=i===2,g=i===3
  const off=[.21,.07,.12,0][i]
  const after=quick(2.38+off,2.98+off,k),glance=quick(2.3+off,2.78+off,k)
  const exhale=spring(2.36+off,k,.3,.55)-after
  const breath=Math.sin(6.2832*(.33+.045*i)*k+1.7*i)*(1-.7*hold)
  const heave=[.5,1,.8,.6][i]*laugh
  const dir=[-.13,.21,-.17,-.09][i]
  const turn=[.698,.305,-.282,-.728][i]
  const lean=[.202,.157,.155,.374][i]*q+[.028,.034,.059,.058][i]+.012*sin((3.3+.4*i)*k+i)+.026*hold-.034*after+.012*heave
  const bank=[-.172,-.029,.116,.181][i]*q+.013*cos(4.8*k-1.7*i)+.011*arch
  const [bias,Z]=roots[i],X=bias+mark
  const baseX=X+(i-1.5)*18*(1.-q)-(i-1.5)*5*hold
  const baseY=[14,-3,-29,54][i]+[4,13,9,-5][i]*laugh+3.1*sin((4.3+.55*i)*k+1.931*i)+2.6*breath-3.5*exhale
  const baseZ=Z+[6,11,12,23][i]*sin(k*3.8+i)+.8*pop
  const yaw=turn*(.796+.204*q)
  const tilt=[.063,.152,.155,.24][i]*(.63+q*.37)+.026*sin((3.4+.5*i)*k+i+.71)-.037*laugh*(a?0:1)+(a?.05:g?-.045:.02)*after+.018*heave
  const look=[.184,.096,-.126,-.393][i]-.059*(1-q)+.03*cos((2.7+.45*i)*k+i)+.012*drift(1.7*k,i)+dir*after
  const rock=[.042,-.086,.045,.129][i]*q+.021*sin(k*(3.1+.6*i)+i*2.8)-.039*r+(b?.05:c?-.04:0)*after
  const joy=[.018,.97,.887,.91][i]*(.27+.73*smile)+.015*laugh
  const mouth=[0,.83+.182*laugh,.729+.132*sin(4.17*k),.54-.053*arch][i]*(.14+.86*smile)
  const closed=a?breakEye(.773,.075)+.08*snap+breakEye(1.93,.06)+breakEye(2.66,.065):b?.986*ys+.2*r:c?breakEye(.341,.069)+breakEye(2.55,.062):.58*pop
  const t0=b?ys:c?ns:g?wave:0
  const sign=tween('rest',g?'wave':b?[kata.peace[1],kata.rest[1]]:c?'peace':'rest',t0)
  // Settle non-saluting hands outside the hem. Each sleeve needs
  // clearance on its own side even when the camera sees only the collar.
  if(a)for(const side of [0,1])sign[side].splice(0,6,348,182,4,314+89*q*side,-56+26*q*side,71+6*sin(k*3.19+side))
  if(b)sign[1].splice(0,6,375,201,-14,297,-58,39+8*sin(k*4.52))
  if(c)sign[0].splice(0,6,392,216,52,326,-44,138+12*sin(3*k+.47))
  // Gojo's outward arm is foreshortened along the upper-right edge,
  // below the ear. The returning arm clears both near heads.
  if(g){
    const left=sign[0],right=sign[1]
    left.splice(0,6,382,687,-159,455,807,103)
    right.splice(0,6,388,331,136,531,367,378)
  }
  const scale=[1.022,1.011,.973,1.079][i]
  const planted=[-1,1].map(s=>vec(s*(g?144:132),74,s*[32,-26,21,-57][i])
    .multiplyScalar(scale).applyAxisAngle(up,turn).add(vec(X,street,Z)))
  const handsAt=[],poles=[]
  let wrists=[]
  if(b){
    const t=ys
    handsAt[0]=vec(mix(-495,-239,t)-22*sin(Math.PI*t),mix(-29,467,t)+12*laugh,mix(10,248,t)+88*sin(Math.PI*t)+11*sin(k*4.9))
    wrists[0]=[.037,-.157,-.125+.092*sin(3*k)]
  }
  if(c){
    const t=ns
    handsAt[1]=vec(mix(494,246,t)+27*sin(Math.PI*t),mix(-19,465,t)+14*cos(k*4.31),mix(327,474,t)+89*sin(Math.PI*t))
    wrists[1]=[.183,.086,.076+.098*sin(4.37*k)]
  }
  if(g){
    handsAt[0]=vec(60+82*(1-q)+12*arch,783+44*wave+9*sin(k*5.44),-182-55*q)
    poles[0]=vec(282,784,-524)
    handsAt[1]=vec(850-275*push,470+111*push,409+104*push)
    poles[1]=vec(939-276*push,268+116*push,211)
    wrists[0]=[.084,2.69,-1.161+.24*arch]
  }
  if(b||c){
     const i=+c
     const pole=handsAt[i].clone().add(vec((c?1:-1)*44,-284,-39))
     // Start outside the close formation and swing under the projected
     // sign. The knuckle base should not have to hinge across the cuff.
     pole.carry=.896*ease(.184,.751,t0)
     poles[i]=pole
  }
  for(const control of [...poles,...handsAt])if(control)control.x+=mark
  const who=actor(id,[baseX,baseY,baseZ],sign,
   {joy,mouth,shut:closed,x:[2.34,.37,-.58,-1.94][i]+14*dir*glance,y:(a?1.42:.84)-(a?.5:0)*glance,wind:.771+.16*sin(4*k+i),roll:rock,
    glass:g?.161+.058*arch:undefined},
   {yaw,turn:look-yaw,nod:tilt-lean,lean,bank,scale,hands:[b?2:4,c?2:4],
      handsWeight:[t0,t0],handsAt,poles,planted,wrists,highArc:b||c})
  for(const [j,p] of [point(who.root,0,9,-12),...who.guides.map(g=>point(g.arm,0,59,0))].entries())
    sun.peers.value[i*3+j].set(p.x,p.y,p.z,(j?81:98)*scale)
  for(const [j,g] of who.guides.entries())g.foot.rotateY(turn-yaw+(j?1:-1)*.084)
  if(g){
    const palm=who.guides[0].palm
    const Y=vec(-.616+.191*arch,.81,.39-.152*wave).normalize()
    const X=Y.clone().cross(vec(.17,-.07,-1.)).normalize()
    const Z=X.clone().cross(Y)
    const local=who.chest.getWorldQuaternion(new T.Quaternion()).invert()
    palm.node.quaternion.copy(local).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)))
    palm.flex(.019+.037*(1-wave)+.02*arch,4,1,{portrait:1,0:[-.026,.06,.024],
     1:[-.031,.051,.147],2:[.028,.247,.079],3:[.02,.119,.076]})
  }
  if(b||c){
    const grip=who.guides[b?0:1].palm
    const engage=t0*ease(-28,349,grip.node.position.y)
    // Turn palms out to the camera after clearing the chest. Spreading
    // the fingers before pronation otherwise leaves the thumb behind them.
    const facing=who.chest.getWorldQuaternion(new T.Quaternion()).invert()
    const signAxis=vec(b?.045:-.041,.98,-.058).normalize()
    const normal=vec(b?.127:-.19,-.074,-1.)
    const signX=signAxis.clone().cross(normal).normalize()
    const turn=new T.Matrix4().makeBasis(signX,signAxis,signX.clone().cross(signAxis))
    const tilt=(b?-.142:.253)+.073*sin(4.11*k+2*i)
    // Transport orientation through a +Z rest. Never interpolate two
    // almost-opposite wrist quaternions by independently choosing arcs.
    const ref=vec(0,0,1)
    const pose=new T.Quaternion().setFromRotationMatrix(turn)
       .multiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),tilt))
    const arm=who.guides[b?0:1]
    const axis=point(grip.node,0,0,0).sub(point(arm.fore,0,0,0)).normalize()
    const aim=vec(0,1,0).applyQuaternion(pose)
    const base=new T.Quaternion().setFromUnitVectors(ref,aim)
    const swing=new T.Quaternion().setFromUnitVectors(ref,axis)
    swing.slerp(base,ease(.37,.989,t0))
    grip.node.quaternion.copy(facing).multiply(swing).multiply(base.invert()).multiply(pose)
    const softFlex=sin(4*k+.72*i)*engage
    // The thumb passes OVER the ring finger while closing. The widest
    // part of their trajectories crosses before the pads finally seat.
    const over=ease(.38,.719,engage)*(-.175+.036*ease(.807,.989,engage)+.0113*softFlex)
    grip.flex(mix(.12,.972,engage),2,engage,{portrait:engage,
       0:[-.054*engage,.102*engage,.073*softFlex-.045*engage],1:[.021*engage,.03*softFlex,.071*engage],
       2:[-.098*engage,-.119*engage,-.04*engage],3:[-.109*engage,-.073*engage,-.173*engage],
       4:[.056*engage,.06*softFlex,-.048*engage,over]})
  }
  if(b||c||g){
    const arm=who.guides[c?1:0]
    arm.palm.seatCuff(arm.fore,c?.866:1)
  }
 }
 // Long lens on a shoulder: it floats in, steadies for the click, then
 // the operator breathes out and eases back a touch.
 const ease2=creep(1.263,3.1,k),lower=quick(2.42,3.,k)
 const op=handheld(k+106.5,4,.85-.55*hold+.2*lower)
 const d0=(2037-686*push+28*r+3.7*sin(k*3.1)-34*ease2)*1.633
 lens([mark+12+26*(1.-push),645+27*push-8*r,31],d0+42*lower,.071-.043*push-.031*r+op.az,.151-.155*push+op.alt,.144-.184*push+.061*r+op.roll,2.41*snap,15.99)
 post.sharp=d0-116-18*q
 post.aperture=.251
 post.outline=.81
 post.bloom=.326+.59*pop
 post.expose=.39*ease(.193,0,k)+.421*ease(2.122,2.256,k)*ease(2.513,2.254,k)
 air.density=.013;air.alpha=.243
}
