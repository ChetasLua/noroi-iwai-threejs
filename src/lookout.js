import {point,vec,mix,sat,sin,cos,ease,pulse,PI} from './math.js'
import {reassurance} from './assist.js'
import {tween,kata} from './kata.js'
import {light} from './surface.js'
import {snap,idle,handheld,creep,lag} from './motion.js'

// overlook() uses a 64 mm rail, with 69/72 mm sleeves every
// 1800 mm from x = −2700. Keep the hands off those larger sockets.
const Y=122,Z=-3440,R=64
function railFit(actor,g,s){
 const width=actor.body.position.x
 const at=vec(width-s*269,210,Z+101)
 const pole=vec(width-s*354,125,Z+334)
 const tangent=vec(s*.046,-.11,-1)
 const p=g.palm,mesh=p.mesh
 // For every palm vertex over the cylinder find the smallest vertical
 // translation on its upper branch. Use the maximum support, not a
 // guessed average thickness or an authored "palm radius".
 const solve=()=>{
   g.reach(at,pole,tangent,vec(0,1,0),1,.291)
   mesh.updateWorldMatrix(true,false)
   const P=mesh.geometry.attributes.position,target=vec()
   let slack=1e6
   for(let k=0;k<P.count;k++){
     target.fromBufferAttribute(P,k).applyMatrix4(mesh.matrixWorld)
     const d=target.z-Z
     if(Math.abs(d)<R)slack=Math.min(slack,target.y-Y-Math.sqrt(R*R-d*d))
   }
   return slack
 }
 at.y-=solve()
 return solve()
}
const street=-855
const V=vec(0,1,0)
const stance=(x,z,yaw,scale,pairs)=>pairs.map(([a,b])=>vec(a,74,b).multiplyScalar(scale).applyAxisAngle(V,yaw).add(vec(x,street,z)))
export function lookout(t,d){
 const {crew,actor,weather,lens,mix:post}=d
 crew.place='sunset';weather.twilight=1
 light('#ffd39f','#8e689a','#ffefa0',1.045,-.34,.396,-.81)
 const u=(t-21)/3,rise=ease(21.087,21.759,t)
 const breezy=pulse(t,22.416,.587),look=ease(22.026,23.392,t)
 // Nobody turns in unison: Gojo leads, the others pick it up one by one.
 // Each body breathes and shifts on its own clock instead of a shared sine.
 const lookG=snap(21.92,23.05,t,.62),lookM=snap(22.14,23.3,t,.66),lookN=snap(22.3,23.45,t,.66),lookC=snap(22.52,23.7,t,.7)
 const lm=idle(t,.4),ly=idle(t,1.3),lg=idle(t,2.2),ln=idle(t,3.1),lc=idle(t,4.6)
 const people=[]
 function stand(id,x,z,s,yaw,recede,feet,shape,emotion,o){
  const planted=stance(x,z,yaw,s,feet)
  const shift=o.shift||0
  // The long leg bears the weight. Infer pelvis height from the actual
  // side and fore/aft reach of each planted foot; keep the higher knee
  // just short of full extension, even at the crest of the wave.
  const height=Math.min(...feet.map(([a,b],j)=>{
   const dx=a-(j?-95:95)-cos(yaw)*shift/s,dz=b-sin(yaw)*shift/s
   return Math.sqrt(799*799-dx*dx-dz*dz)
  }))
  const center=[x+shift,street+(74+height-recede)*s,z]
  const a=actor(id,center,shape,{wind:1.13+.741*breezy,...emotion},{...o,scale:s,yaw:PI+yaw,planted})
  // In this reverse view X on the ground is opposite chest-local X.
  // Keep a little toe splay without moving the ankle contact.
  for(let k=0;k<2;k++)a.guides[k].foot.rotateY(k===0?-.093:.114)
  a.ledge={t,planted}
  people.push(a)
  return a
 }
 const m=stand('megumi',-1417,-2821,1,-.043,11+3.5*lm.breath+2*lm.sway,[[123,89],[-155,-72]],tween('rest','rest',0),
  {joy:.114,roll:-.093+.064*lookM},{lean:.364+.084*lookM+.01*lm.breath,twist:-.042,turn:-.279+.226*lookM,
  nod:.06-.299*rise+.137*lookM,bank:.036+.016*lm.sway,hands:[4,4],shift:9*lm.shift})
 m.ledge.palms=m.guides.map((g,i)=>railFit(m,g,i?1:-1))
 const fling=snap(21.035,21.843,t,.62)*ease(23.948,23.302,t)
 // The wave breathes in tempo and size, and runs down the arm: shoulder,
 // then elbow, then wrist each trail the one before.
 const wv=s=>sin(7.85*s+3.125+.32*sin(1.7*s))*(.82+.18*sin(2.3*s+1))*ease(21.443,21.917,s)*ease(23.448,22.911,s)
 const hello=wv(t),helloE=wv(lag(t,1,2.2)),helloW=wv(lag(t,2,2.2))
 const pat=pulse(t,22.496,.227)+.4*pulse(t,23.174,.325)
 const wave=tween('rest','peace',fling)
 const lift=wave[1]
 lift[0]+=118*fling+38*hello;lift[1]+=104*fling
 lift[3]+=199*fling+62*helloE;lift[4]+=214*fling-33*helloE*helloE
 lift[5]-=12*fling
 wave[0][0]+=72;wave[0][3]+=66+7*pat;wave[0][5]+=9*fling
 wave[1][3]+=86*(1-fling)
 const y=stand('yuji',-541,-2778,1,-.095,24-19*fling+8*hello*hello+7*pat+2.5*ly.breath,[[211,46],[-156,-54]],wave,
   {joy:.817,roll:-.159*hello,mouth:.32+.43*fling},{lean:-.099+.061*hello+.008*ly.breath,turn:-.521+.442*rise,nod:-.196,bank:.047-.074*hello,
    shift:-22*fling,twist:.077*hello-.139,hands:[4,2],handsWeight:[1,ease(.11,.67,fling)],
    wrists:[null,[.112,-.428,.219*helloW+.104]],clavicles:[vec(-19,3-7*pat,-39),vec(12,22,-4).multiplyScalar(fling)],highArc:true})
 const jacket=tween('rest','rest',0)
 jacket[0].splice(0,6,358,259,-123,272,-55,116+23*lookG)
 const g=stand('gojo',326,-2837,1.079,.116,5+3*lookG+8*pat+2.5*lg.breath,[[198,45],[-136,-62]],jacket,
  {blindfold:1,joy:.477,roll:-.053+.139*rise},{lean:-.099+.06*lookG+.008*lg.breath,turn:.545-.739*lookG,nod:.082-.148*lookG+.012*lg.breath,
    twist:.104,shift:-2-18*snap(22.05,23.2,t,.7),hands:[4,4],bank:-.064-.046*pat+.012*lg.sway})
 g.guides[0].palm.flex(.246+.061*lookG,4)
 g.ledge.pat=reassurance(t,g,y,pat)
 const fists=tween('rest','rest',0)
 fists[0].splice(0,6,408,286,-18,177,174,213)
 fists[1].splice(0,6,286,163,-92,342,-58,74)
 const n=stand('nobara',1101,-2685,.928,.308,5+2.5*ln.breath+1.5*ln.bounce,[[191,-79],[-124,21]],fists,
  {joy:.662,roll:.099-.143*lookN},{lean:.068+.062*lookN+.008*ln.breath,nod:-.195+.235*lookN,twist:.155,turn:.314-.722*lookN,
    bank:-.091,shift:-22,hands:[0,4]})
 n.guides[1].palm.flex(.251-.086*lookN,4)
 const man=tween('rest','rest',0)
 man[0].splice(0,6,348,233,-86,254,-64,14+15*lookC)
 man[1].splice(0,6,306,227,-106,205,-72,41)
 const c=stand('nanami',1863,-2961,1.052,.552,3+2*lc.breath,[[159,-69],[-174,55]],man,
   {joy:.146*rise,wind:1.03+.62*breezy},{lean:.026+.007*lc.breath,nod:.053-.154*lookC,twist:-.107,
   turn:.021-.388*lookC,bank:.041+.01*lc.sway,shift:29+5*lc.shift,hands:[4,4]})
 c.guides[0].palm.flex(.337-.099*rise,4)
 c.guides[1].palm.flex(.188+.084*lookC,4)
 const cu=creep(21,24,t),h=handheld(t,9,.7),yaw=.177*cos(PI*(.058+.815*cu))
 lens([33+78*cu,437+294*cu,-2847],4630+3230*cu,yaw+h.az,.041+.044*cu+h.alt,-.026*cos(cu*PI)+h.roll,0,29)
 post.bloom=.416;post.outline=.618;post.fade=ease(23.61,24.06,t)
 return people
}
