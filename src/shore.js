// Kuantan · weight comes off the right hip. The guarded palm starts
// exactly where the previous frame left it. Release each joint in turn.
import {T,PI,tau,vec,point,sat,sin,cos,mix,ease,pulse} from './math.js'
import {step} from './saltair.js'
import {unhook} from './unhook.js'
import {quietHand,liftOff} from './benison.js'
import {cover} from './fatigue.js'
const footY=-781
export function shorePose(t,d){
 const {wake,rest,heel,draw,breeze,breath,quiet,wave,center,spine,ear}=step(t)
 const easeOut=ease(59.428,60.238,t),unload=ease(59.34,59.892,t)
 const planted=[vec(-121,footY,73),vec(143,footY,-31)]
 const at=vec(-181.7,211,51.63)
 at.lerp(vec(-285-12*wave,-84-4*quiet,51+18*quiet),easeOut)
 at.x-=139*sin(PI*easeOut)
 at.z+=95*sin(PI*easeOut)+22*heel
 const small=pulse(t,59.992,.149)
 const arms=[
  [386-114*wake,98+89*wake,-156+75*wake, -at.x-62*ease(100,-55,at.y),at.y,at.z,131,-321,133,128,-749,54],
  [273-27*draw,164,-115+32*quiet,214+8*wave,-87+8*wave+18*draw,54+23*quiet,106,-349,102,141,-751,-21]
 ]
 const notice=ease(62.63,63.167,t),up=ease(liftOff+.015,64.636,t),peace=ease(64.369,64.621,t)
 const blink=notice*(1-peace)
 if(t>=63){
  // A slow, settled breath from the chest, the head floating a beat
  // behind it while he watches the wing; nothing in the frame holds dead.
  const b=sin(tau*.34*(t-63)-.5),bl=sin(tau*.34*(t-63.12)-.5)
  center[1]+=3.5*b
  spine.lean-=.011*b
  spine.nod+=.016*bl+.008*sin(1.3*t+.4)
  spine.turn+=.01*sin(.9*t+1.1)
  spine.bank+=.006*bl
 }
 spine.turn+=-.331*notice+.384*up
 spine.nod+=.617*notice-.584*up-.114*pulse(t,64.199,.28)
 spine.twist+=-.05*notice+.041*up
 spine.bank+=-.018*notice+.035*up
 const n=d.actor('nanami',center,arms,
  {mouth:.083*pulse(t,61.81,.197)+.078*pulse(t,63.97,.247),joy:.019+.626*rest-.127*pulse(t,61.837,.211)-.284*notice+.41*up,pain:.239*(1-unload),shut:.083+.892*rest+.277*pulse(t,60.013,.064)-.899*blink,roll:ear-.051*notice+.068*up,
   wind:.851+1.368*breeze+.131*breath,glass:.08*rest,x:-.73+.58*rest-1.517*notice+1.496*up,y:.27*wave-.54*draw-2.131*notice+3.611*up+1.26*pulse(t,64.164,.154)},
  {planted,...spine,
   clavicles:[vec(12-18*wake,-31+33*wake+7*draw,31-34*wake),vec(-11,-3+6*draw,5+8*quiet)]})
 for(let i=0;i<2;i++){
  n.guides[i].foot.rotateY(i?.17:-.21)
 }
 const p=n.guides[0].palm
 const release=ease(59.421,60.107,t)
 if(release<1){
  const follow=p.node.quaternion.clone()
  cover(n,.12)
  p.node.quaternion.slerp(follow,release)
  const unfurl=ease(59.504,59.79,t)
  const strength=.075+.019*unfurl+(.078+.017*quiet)*release
  const r=1-unfurl
  p.flex(strength,4,1,{portrait:.79*r,fan:.847-.391*unfurl,
   0:[ .04262*r-.078*unfurl],1:[-.03907*r-.021*unfurl],2:[-.07454*r],3:[-.07024*r],4:[0,0,0,.09934*r]})
  p.bearing.value=.806*(1-unfurl)
 }else p.flex(.172+.017*quiet,4,1,{fan:.456,0:[-.078],1:[-.021]})
 p.node.rotateX(release*(.057*quiet-.091-small*.212))
 const q=n.guides[1].palm
 q.flex(.158+.039*wave+.026*breeze,4,1,{fan:.544,0:[-.097],1:[-.029],2:[.063],3:[.147]})
 q.node.rotateY(-.314+.037*quiet)
 q.node.rotateZ(.089*wave+.031)
 n.glasses.visible=t<61.82
 unhook(n,t)
 quietHand(t,n)
 return n
}
