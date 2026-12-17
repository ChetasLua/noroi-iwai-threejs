import {T,PI,vec,point,mix,ease,pulse,cos,sin} from './math.js'
import {sun,light} from './surface.js'
import {settleFolds} from './mudra.js'
import {heart} from './heart.js'
import {handheld,shake,impact,creep,launch,snap} from './motion.js'
const Q=()=>new T.Quaternion()
// The pair mirror at X=0 in chest space. All dimensions are millimetres.
// Rotate the two inward faces first, then use the actual mesh extremes
// in the plane normal, not locations of bone markers, to seat the pads.
export function poseSeal(p,s,u=1,yaw=1.537,tilt=.431,pitch=.23,free=0,tuck=0){
 const cross=[
   {socket:vec(1.52*u,-1.52*u,-1.66*u),splay:-.068,
     bends:[.169,.047,-.473]},
   {socket:vec(.61*u,1.14*u,2.61*u),splay:-.011,
     bends:[.19341,.016,-.367]},
   {socket:vec(-1.55*u,0,0),splay:.041},
   {socket:vec(-1.17*u,0,0),splay:.086}]
 for(let i=0;i<4;i++)cross[i].splay+=free*[-.132,-.051,.051,.133][i]
 p.flex(.369+.541*u-.217*free+.295*tuck,1,u,{cross,portrait:.852-.667*free,webbing:.813,fan:.841,
  2:[.041*u,.091*u+.077*free,.047*u+.096*free],3:[-.081*u+.123*free,.207*u+.13*free,.171*u+.159*free],4:[-.071*u,.066*u,.034*u,-.189*u,-.27*u]})
 settleFolds(p.mesh.geometry,u)
 const target=Q().setFromEuler(new T.Euler(pitch,s*yaw,s*tilt,'XZY'))
 const basis=vec(s,0,0).applyQuaternion(target.clone().invert()).multiply(p.mesh.parent.parent.scale).multiplyScalar(.93)
 const pos=p.mesh.geometry.attributes.position,tag=p.mesh.geometry.attributes.tag
 const limits=[0,0,0,0,0,0]
 for(let i=0;i<pos.count;i++){
   const off=-basis.x*pos.getX(i)-basis.y*pos.getY(i)-basis.z*pos.getZ(i)
   const id=tag.getW(i)
   limits[id]=Math.max(limits[id]||0,off)
 }
 return {target,limits,seat:Math.max(...limits)+.015}
}

// Plant, gather, bind, release: one timeline for the palms and jaw.
function indent(p,s,weight){
 if(weight<=0)return
 const axis=vec(s,0,0).applyQuaternion(p.node.quaternion.clone().invert()).multiply(p.mesh.parent.parent.scale)
 const {geometry}=p.mesh,{position:P,normal:N,tag}=geometry.attributes
 const q=vec(),n=vec()
 for(let k=0;k<P.count;k++){
   const digit=tag.getW(k)
   if(digit!==1&&digit!==2&&digit!==5||tag.getY(k)<69)continue
   q.fromBufferAttribute(P,k)
   const d=q.dot(axis)*p.node.scale.y+s*p.node.position.x
   const proximity=weight*ease(2.14,.081,d)
   if(proximity<=0)continue
   q.addScaledVector(axis,-proximity*Math.max(0,d-.014)/p.node.scale.y)
   n.fromBufferAttribute(N,k).lerp(axis.clone().negate(),proximity*.81).normalize()
   P.setXYZ(k,q.x,q.y,q.z);N.setXYZ(k,n.x,n.y,n.z)
 }
 P.needsUpdate=N.needsUpdate=true
}
export const seatTime=73.31,binds=[[0,87,12],[1,90,12],[4,90,22]]
export function invocation(t,d){
 const {actor,lens,crew,beam,mix:post}=d
 const gather=pulse(t,72.68,.287)
 const lift=ease(72.084,73.279,t),part=ease(72.51,seatTime,t)
 const open=ease(73.448,74.556,t),grin=ease(73.954,74.981,t)
 const command=ease(74.853,77.317,t),strain=pulse(t,73.335,.119)
 const parting=ease(77.609,78.171,t)
 const u=lift*(1-parting),v=part*(1-parting)
 const strainY=5.7*strain+6.3*cos((t-72.23)*4.67)
 const watch=ease(77.65,78.12,t)*ease(79.193,78.497,t)
 const cast=ease(78.023,78.419,t),press=sin(PI*cast),bend=ease(78.516,79.694,t)
 const deliver=ease(78.026,78.322,t)*ease(79.316,78.522,t)
 const recoil=cast*(1.-bend),out=ease(78.282,79.147,t),set=ease(79.539,80.912,t)
 const pressure=ease(72.214,73.115,t)*(1-parting)
 const face=ease(79.906,80.919,t)
 const centre=[-17+19*lift+6*sin(2.36*t),-34+13*lift-.412*strainY-26*command,0]
 centre[0]+=-51*recoil+17*bend-113*set
 centre[1]+=-120*recoil+14*bend-112*set
 centre[2]+=65*recoil+12*bend
 centre[0]+=63*face;centre[1]+=47*face;centre[2]-=44*face
 const feet=[vec(-204,-781,133),vec(206,-781,-121)]
 const limbs=[],poles=[],clavicles=[]
 const twist=-.112+.161*u+.043*sin((t-72.22)*2.33)+.237*recoil+.311*deliver-.153*bend-.293*set+1.079*face
 const lean=.099-.097*u+.037*strain-.119*grin+.082*command+.429*recoil-.173*bend+.454*set-.311*face
 for(const i of [0,1]){
   const s=2*i-1
   const call=ease(72.149-.15*i,73.276-.06*i,t)
   const curl=sin(PI*call)
   const wrist=[84.883+152*(1-v)+61*curl,(-37+53*i)*(1-call)+call*(404+strainY+7*grin+14*command),108+11*i+call*(220-11*i)+82*curl-24*command]
   // Keep the idle knuckles free of the belt until the forearm turns.
   if(!i)wrist[0]+=122*ease(72.989,72.384,t)
   // Let the pads unload before the forearms start to supinate.
   wrist[0]+=.16*ease(77.609,77.638,t)+16*parting-(i?11:43)*gather*(1-v)
   wrist[1]+=22*parting+(i?56:27)*gather*(1-v)
   wrist[2]+=122*parting
   // Unfurl off the sternum, drop the floating seed and split the arms
   // on recoil. Local wrists, world-space feet and pole targets.
   wrist[0]+=(i?48:88)*cast+139*press+(i?277:229)*out-(i?344:202)*set
   wrist[1]-=(i?246:171)*cast-56*press-(i?138:179)*out+(i?-84:312)*set
   wrist[2]+=(i?-.06:-.33)*286*cast-149*press-(i?367:236)*out+(i?216:-177)*set
   const reachThrow=ease(78.063+.032*(1-i),78.367+.041*(1-i),t)*ease(79.316,78.52,t)
   wrist[0]=mix(wrist[0],i?566:394-191*ease(78.264,78.443,t),reachThrow)
   wrist[1]=mix(wrist[1],i?401:196,deliver)
   wrist[2]=mix(wrist[2],i?73:343,deliver)
   const ward=ease(79.962+.118*i,80.881+.077*i,t)
   const guard=i?[199,512,331]:[215,396,373]
   for(let j=0;j<3;j++)wrist[j]=mix(wrist[j],guard[j],ward)
   wrist[2]+=138*sin(PI*ward)
   limbs.push([341,138,36,...wrist,187,-301,i?69:291,186,-747,i?-136:112])
   const pole=vec(s*(477-57*u+(i?21:70)*gather),44+71*u-18*i-(i?147:131)*gather,-26+173*u+(i?33:101)*gather-283*cast+(i?195:87)*set)
   pole.lerp(i?vec(597,38,-451):vec(-682,183,113),deliver)
   if(!i)pole.lerp(vec(-841,304,-427),ease(79.281,80.507,t))
   pole.lerp(i?vec(337,83,87):vec(-314,42,259),ward)
   poles.push(pole)
   clavicles.push(vec(s*(9.1-12.4*u),-21+18*u+2.6*s*sin(t*4.31),22+16*u))
 }
 const headLift=ease(73.126,74.718,t),wind=.637+1.17*lift+1.62*command+4.159*pulse(t,78.674,.063)+1.38*pulse(t,79.053,.21)
 const a=actor('sukuna',centre,limbs,
   {joy:.082+.144*lift+.76*grin-.49*recoil-.497*set,anger:.531+.194*pressure+.217*strain,extra:ease(72.433,73.306,t),vanish:.132*(1-part),
    shut:1.-.953*open+.049*strain,fire:.439+.216*lift+.308*command,wind,x:-.745+.471*lift-.263*grin+.518*watch,y:-1.39+1.62*open-2.838*watch,
    roll:.047-.075*headLift,mouth:.067*strain+.138*grin+.16*command+.21*press-.146*cast},
   {roll:.039-.052*lift,twist,lean,bank:-.061+.069*lift+.168*deliver,
    nod:.188+.091*u-.439*headLift-.1*impact(73.93,t,.24,.55)+.021*impact(73.36,t,.07,.4)+.128*command+.175*recoil-.172*deliver-.029*bend+.103*set+.183*watch-.508*ease(80.368,80.996,t),turn:.063-.194*lift+.075*open+.05*impact(73.52,t,.3,.6)+.192*press-.143*cast+.281*bend-.271*deliver+.151*set+.421*pulse(t,80.213,.415)-.326*face,planted:feet,poles,clavicles})
 for(let i=0;i<2;i++){
   const s=i?1:-1,g=a.guides[i],p=g.palm
   g.foot.rotateY(s*(i?.188:.296))
   const {target}=poseSeal(p,s,i?pressure:ease(72.316,73.144,t)*(1-parting),
     1.537,.431,.23,ease(77.681,78.187-.073*i,t),set+.48*pulse(t,78.553+.07*i,.193))
   const guard=ease(80.22+.083*i,80.867+.084*i,t)
   if(guard>0)p.flex(.153+.837*guard,0)
   // The wrist follows the radius until the moving pair can pronate.
   const base=g.fore.quaternion.clone().multiply(Q().setFromAxisAngle(vec(0,1,0),s*1.081))
   p.node.quaternion.copy(base.slerp(target,ease(72.147+.032*(1-i),73.07,t)*(1-.34*parting-.66*ease(78.051,78.553,t))))
   p.node.rotateY(s*ease(77.632,78.009,t)*ease(78.451,78.067,t)*(i?.321:.429))
   const axis=p.node.position.clone().sub(g.fore.position).normalize()
   const y=vec(0,1,0).applyQuaternion(p.node.quaternion)
   const excess=y.angleTo(axis)-.63
   if(excess>0)p.node.quaternion.premultiply(Q().setFromAxisAngle(y.cross(axis).normalize(),excess**2/(excess+.103)))
   p.mesh.updateWorldMatrix(true,false)
   ;(i?sun.wristB:sun.wristA).value.copy(p.mesh.matrixWorld).invert()
   indent(p,s,ease(73.302,73.346,t)*ease(77.633,77.596,t))
 }
 const release=ease(77.495,78.034,t)
 const p=point(a.chest,0,485+strainY+7*grin+14*command,337-24*command)
 const [left,right]=a.guides.map(g=>point(g.palm.node,0,86,0))
 p.lerp(left.clone().lerp(right,.5),release)
 p.z+=release*release*151
 p.y+=24*release
 const callStar=ease(74.812,75.813,t)*ease(77.831,77.53,t)*(.658+.081*sin(12.31*t)+.098*cos(6.713*t))
 const wish=callStar*(1.-ease(77.43,77.659,t))+.51*ease(77.429,77.679,t)+5.4*release**3
 const opening=ease(72.739,73.309,t)*ease(73.674,73.36,t)
 // Measure the opening directly. Even the hottest, fastest deformed
 // tip is less than 1.68 times the unlit seed radius (heart.js).
 let allowed=1e6
 if(t>=74.81){
   const q=vec()
   for(const {palm:h} of a.guides){
     const g=h.mesh.geometry.attributes.position
     for(let j=0;j<g.count;j++)
       allowed=Math.min(allowed,p.distanceTo(q.fromBufferAttribute(g,j).applyMatrix4(h.mesh.matrixWorld)))
   }
 }
 const star=opening+Math.min(wish,.031*allowed)
 a.gather={t,at:p,allowed,star,release}
 if(t>=78)return a
 if(d.gl&&star>0)(crew.emberSeed??=heart(d.scene)).show(t,p,star,a.chest.getWorldQuaternion(Q()))
 if(t>=seatTime&&t<77.609){
   const pairs=binds.map(station=>{
     const [l,r]=a.guides.map(g=>g.palm.node.localToWorld(g.palm.pad(...station)))
     const gap=l.distanceTo(r)
     return {center:l.lerp(r,.5),gap}
   })
   a.vow={t,seed:p,star,pairs}
 }
 const r=ease(74.88,77.33,t)
 crew.shrine?.update(t,r)
 const shade=ease(75.577,76.756,t)
 light('#ffdbb5','#703753','#fe4335',.922-.106*shade,.699-.17*shade,.307+.223*shade,.524)
 sun.fill.value.multiplyScalar(1.-.239*shade)
 sun.rim.value.multiplyScalar(1.+.831*shade)
 if(t<73.417){
   const push=ease(72.228,73.495,t)
   const punch=ease(72.784,73.297,t)
   const target=point(a.chest,7-4*push,451+117*lift+62*punch,158).lerp(p,.312*push)
   const h=handheld(t,47,.9)
   lens(target,2326-1323*push+38*impact(seatTime,t,.05,.35),.459-.772*push-.237*punch+h.az,-.081-.078*push+h.alt,.113-.235*push+h.roll,.23+shake(t,[[seatTime,2.4]],.14))
   post.sharp-=72*push
   post.expose=.014*punch
   post.aperture=.351+.126*punch;post.nearGate=.93
 }else if(t<75){
   const smile=ease(73.415,75.024,t)
   const pan=sin(PI*smile)
   const h=handheld(t,48,.55)
   lens(point(a.root,5-9*smile,-24+19*smile-25.6*smile**4,64),706-354*smile+51*smile**3-22*creep(74.6,75,t),.159-.497*smile+h.az,-.065+.052*smile+h.alt,.144-.23*smile-.061*pan+h.roll)
   post.aperture=.617+.066*pan
   post.sharp-=4.7+.524*pan
 }else{
   const truck=ease(74.697,77.618,t),breakout=pulse(t,76.45,.316)
   const turn=sin(PI*r)
   const clear=ease(75.675,76.894,t)
   const draw=ease(76.837,77.964,t)
   const h=handheld(t,49,.8),orbit=creep(75,78,t),drift=orbit+3.6*launch(76.7,78,t)
   lens([740*clear-254*draw,-4+981*r+27*draw,0],2714+3798*r-304*draw-260*drift,-.212+.214*truck+.19*turn+.296*clear-.005*draw+.06*orbit+h.az,-.158+.092*r-.018*drift+h.alt,.111-.117*truck-.032*turn+h.roll,8.42*breakout+shake(t,[[77.64,9]],.22),41)
   post.sharp+=948*ease(75.816,76.925,t)
   post.aperture=.257*ease(.54,.07,r)+.077*turn
 }
 const spark=pulse(t,seatTime,.092)
 beam(p,.206*spark+.351*callStar+.624*release,vec(1,.091,.074))
 sun.magnet.value.copy(p)
 sun.nova.value.set(1.,.127,.089).multiplyScalar(.023*pressure+.106*spark+.161*callStar+.91*release*release)
 post.bloom=.314+.139*spark+.353*release+.119*ease(73.416,73.74,t)*ease(75.,74.89,t)
 post.fade=ease(72.215,71.93,t)
 return a
}
