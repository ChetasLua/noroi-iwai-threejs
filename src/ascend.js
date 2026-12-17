// Domain: relax the second hand over an arc in front of the ribs.
// The wrist leads the fingers by ~110 ms. The hips rise before the ankles.
import {T,vec,point,mix,ease,sin,cos,pulse,PI} from './math.js'
import {seal} from './reveal.js'
import {sun} from './surface.js'
import {blue} from './effects.js'
import {handheld,creep,snap} from './motion.js'
const unitY=vec(0,1,0)
export function ascend(t,d){
 const {actor,crew,cam,lens,mix:post,beam}=d
 const u=(t-52.165)/1.835,k=ease(0,1.16,u)
 const lift=ease(.026,.873,u),fall=ease(.636,1.242,u)
 const release=ease(.029,.72,u),h=sin(PI*release)
 const fan=ease(.14,.736,u),turn=ease(.13,.962,u)
 const high=pulse(t,53.072,.414)
 const rFoot=ease(.104,.767,u),lFoot=ease(.239,1.054,u)
 const height=67+164*lift-64*fall+21*sin(5.1*u)
 const arms=[
  [231-27*lift,238,246,-9+4*turn,561+7*turn,226+9*lift,
   179+87*rFoot,-391,126+127*rFoot,153+46*rFoot,-757+189*rFoot,14-134*rFoot],
  [341+137*release+69*h,245-102*h,67+45*h,184+450*release,328-68*h+8*turn,177+169*h-84*release,
   139,-382,58,142+13*lFoot,-758+16*lFoot,-38-164*lFoot]]
 const g=actor('gojo',[21-39*lift,height,0],arms,
   {wind:1.296+1.721*high,fire:.96,anger:.81-.364*lift,joy:.103*turn,
    x:.51+1.89*turn,y:-.32+.93*lift,roll:-.031+.041*turn},
   {turn:.124+.119*turn,nod:.113-.247*lift,twist:.02-.153*turn,
    bank:-.047*high,yaw:-.106+.352*k,lean:.066-.134*lift,pitch:-.067*lift,
    roll:.086-.177*turn,hands:[1,4],clavicles:[vec(23,-13,23),vec(-24,-16+17*release,5+11*h)]})
 seal(t,g,1)
 g.guides[0].palm.node.rotation.y=-.281+.09*turn
 const {palm,fore}=g.guides[1]
 // Transport the back of the hand around the forearm rather than flipping
 // at the medial plane while the elbow opens.
 const line=palm.node.position.clone().sub(fore.position).normalize()
 const out=vec(-.92+.21*h,.282-.41*h,.063+1.84*h).normalize().lerp(vec(.96,.198,.41),release).normalize()
 const dir=line.clone().lerp(out,.439).normalize()
 const cup=ease(.417,.973,u)
 const normal=vec(.13+.4*h,-.24-.13*release,.95-.031*release).normalize()
 const x=dir.clone().cross(normal).normalize()
 palm.node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,dir,x.clone().cross(dir)))
 palm.node.rotateY(1.52*cup)
 palm.flex(.193+.178*h-.072*fan+.139*cup,4,1,{fan:.779+.356*fan+.421*cup,portrait:.731,
   0:[-.128*fan+.051*cup,0,0],1:[-.081*fan,0,0],3:[.191*fan,.131*fan,.041*fan]})
 for(const [i,{foot,shin}] of g.guides.entries()){
   const drop=(i?lFoot:rFoot)
   const q=new T.Quaternion().setFromUnitVectors(unitY,vec(0,-1,0).applyQuaternion(shin.quaternion))
   foot.quaternion.copy(q)
   foot.rotateX(.123+.314*drop)
   foot.rotateY((i?1:-1)*(.151-.091*drop))
 }
 const y=height+592-378*k-131*lift-133*high
 // The reveal keeps orbiting as it pulls away; a floating operator in the void.
 const hh=handheld(t,13,1.6),orbit=creep(52.165,54.05,t)
 lens([29+321*k,y,0],1576+5867*k-140*snap(52.165,52.5,t)*(1-k),-.103+.233*k+.11*orbit+hh.az,-.172+.113*turn+hh.alt+.03*orbit,.153-.251*k+hh.roll,1.62,33)
 const cupped=point(palm.node,0,91,-7)
 crew.void?.update(t,cam,u,cupped)
 const cheek=point(g.root,-32,0,66)
 beam(cheek,.229*(1.-k),blue)
 sun.magnet.value.copy(point(g.chest,313,609,-152))
 sun.nova.value.set(.059,.119,.242).multiplyScalar(.636+.364*turn)
 sun.rim.value.set(.22,.784,1.35)
 post.nearGate=.728;post.gravity=.102+.123*u;post.bloom=.395;post.outline=.713
 post.fade=ease(53.837,54.053,t)
}
