// Megumi's paired shadow puppet. Units are mm in the chest frame, then
// transformed once into world coordinates for the lens and contact marks.
import {T,vec,point,ease,sat,mix,sin} from './math.js'

// One hand in its native +X radial, +Y digital, +Z dorsal coordinates.
// Each row: MCP splay; then three successive bends in radians. A softly
// hooked index makes an ear; the next three joints press along the muzzle.
const hold=[
 [-.435,-.442,-.036,.111],
 [-.078,1.02,1.0404342,.712],
 [.016,1.067,1.0171643,.754],
 [.139,.995,.953,.764]
]
const web=[2.25,.65,-.89,-2.24]
const relaxThumb=[-.04,0,0,-.047,0],cupThumb=[.213,-.163,.032,-.16,-.18]
const press=.69
// palm.flex applies curl offsets *after* pressure, so compensate for the
// ordinary fist pose, including the cushion at the inside of each knuckle.
function flexion(f,pressure){
 const u=sat(pressure+(f-1.4)*.067*pressure*(1-pressure))
 const pad=ease(.49,.971,u)
 return [
  mix([-.161,-.036,.066,.19][f],[-.009,-.014,-.021,-.058][f],u),
  mix(.038+f*.043,1.488+.049*f,u),
  mix(.04+f*.041,1.748+.016*f-pad*[.112,.275,.27,.211][f],u),
  mix(.062+f*.041,1.186+.038*f-.081*pad,u)
 ]
}
const idle=hold.map((_,f)=>flexion(f,.12))
function form(palm,u){
 const pressure=mix(.12,press,u)
 const adjust={portrait:.83*u,cross:[],4:cupThumb.map((a,j)=>mix(relaxThumb[j],a,u))}
 for(let f=0;f<4;f++){
  const base=flexion(f,pressure)
  adjust.cross.push({socket:vec(web[f],0,0),splay:mix(idle[f][0],hold[f][0],u)})
  adjust[f]=[1,2,3].map(j=>mix(idle[f][j],hold[f][j],u)-base[j])
 }
 palm.flex(pressure,4,1,adjust)
}

// X is the outward normal of the contact plane, in the hand's bind
// space. Both hands have the same support. Mirroring both the sign
// and the hand mount preserves a proper rotation on either wrist.
const X=vec(.21,-.43,.876).normalize(),Y=vec(.26,.912,.34)
Y.addScaledVector(X,-X.dot(Y)).normalize()
const Z=X.clone().cross(Y)
// All three flexed digits attain support at skin ring 74, column 23.
// The largest measured support is 98.755276 mm before the hand scale.
// Leave 0.000144 mm to avoid coplanar skin after Float32 quantisation.
const halfSpan=98.75542
function orientation(s){
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(
  X.x,s*X.y,s*X.z,0,
  s*Y.x,Y.y,Y.z,0,
  s*Z.x,Z.y,Z.z,0,
  0,0,0,1))
}
const poses=[orientation(-1),orientation(1)]
const tip=(palm,digit)=>point(palm.tips[digit],0,0,0)
const skin=(palm,digit)=>palm.node.localToWorld(palm.pad(digit,74,23))
const path=(a,b,c,d,u)=>{
 const v=1-u
 return a.multiplyScalar(v**3).addScaledVector(b,3*v*v*u)
  .addScaledVector(c,3*v*u*u).addScaledVector(d,u**3)
}

export function houndSign(a,t,b){
 const {chest,guides}=a
 const time=t-31.561
 const lock=ease(31.561,32.5,t),strain=ease(32.35,32.5,t)
 const frame=new T.Quaternion().setFromEuler(new T.Euler(.092,.154,-.052))
 // After the lock the joined hands keep pressing forward as the shadow
 // pours out (slow enough to respect the wrist acceleration budget).
 const centre=vec(-17,385+2*sin(4.8*time)*lock,396+4*strain+10*ease(32.55,33,t))
 const toChest=p=>p.applyQuaternion(frame).add(centre)
 const world=p=>chest.localToWorld(p)
 const wrists=[],elbows=[],ears=[],pads=[]
 const q=chest.getWorldQuaternion(new T.Quaternion())
 for(const [i,g] of guides.entries()){
  const s=i?1:-1,palm=g.palm
  // The right wrist lifts just before the left. Both complete their
  // pronation and shape while there is still daylight between the hands.
  const u=ease(31.561+.033*i,32.5,t)
  const fold=ease(.034,.798,u),turn=ease(.068,.81,u)
  const wrist=toChest(vec(s*halfSpan*palm.node.scale.x,0,0))
  const target=path(vec(217*s,-73,34),vec(291*s,55,245),
   vec(191*s,323,445),wrist,u)
  const pole=vec(s*(219+84*u),187+39*u,-26+222*u)
  const orient=frame.clone().multiply(poses[i]),goal=q.clone().multiply(orient)
  const direction=vec(0,1,0).applyQuaternion(goal),up=vec(0,0,1).applyQuaternion(goal)
  g.reach(world(target),world(pole),direction,up,1,.12)
  palm.node.quaternion.copy(g.fore.quaternion)
  palm.node.rotateY(s*1.36)
  palm.node.quaternion.slerp(orient,turn)
  form(palm,fold)
  wrists.push(point(palm.node,0,0,0))
  elbows.push(point(g.fore,0,0,0))
  ears.push(tip(palm,0))
  pads.push([1,2,3].map(f=>skin(palm,f)))
 }
 const contacts=['middle','ring','little'].map((digit,j)=>{
  const left=pads[0][j],right=pads[1][j]
  return {digit,left,right,gap:left.distanceTo(right),mid:left.clone().lerp(right,.5)}
 })
 const normal=vec(1,0,0).applyQuaternion(frame).applyQuaternion(q)
 const origin=world(centre.clone())
 const center=world(toChest(vec(0,75,29)))
 a.sign={t,b,amount:lock,locked:t>=32.5,center,origin,normal,ears,wrists,elbows,contacts,
  gap:Math.max(...contacts.map(c=>c.gap))}
 return center
}
