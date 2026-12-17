import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {arch,archLocal,site} from '../src/challenge.js'
import {wheel} from '../src/wheel.js'
import {evaluate} from './stage.mjs'
import {sampler,fingerLength} from '../src/talons.js'
import {openFraction,samples} from '../src/shutter.js'
const scene=new T.Scene(),demon=wheel(scene),hand=demon.arms[1]
const p=vec(),q=vec(),r=vec(),u=vec(),turn=new T.Quaternion(),claw=sampler()
let checks=0,points=0,contact=0,error=0,reach=0,closest=1e6,where=null,station=1e6
const warm=4959
const X=new Float64Array(3*90000),Y=new Float64Array(3*26000)
const A=vec(),B=vec(),direction=vec(),candidate=vec(),delta=vec()
function extreme(into,list,N,D,S){
 let value=-1e10
 for(let i=0;i<N;i+=3){
   const q=S*(D.x*list[i]+D.y*list[i+1]+D.z*list[i+2])
   if(q>value){value=q;into.fromArray(list,i)}
 }
}
function hullClearance(N,M){
 // Frank-Wolfe on the Minkowski difference of the two convex hulls.
 // A gap along any unit axis lower-bounds the 3D distance. No
 // convergence is assumed: return our strongest proven separation.
 direction.set(0,142,0)
 let best=-1e5
 for(let i=0;i<60;i++){
   const r=direction.length()
   if(r<.00001)break
   extreme(A,X,N,direction,1)
   extreme(B,Y,M,direction,-1)
   candidate.subVectors(B,A)
   best=Math.max(best,direction.dot(candidate)/r)
   if(r-best<.1||best>116)break
   delta.subVectors(candidate,direction)
   const f=Math.max(0,Math.min(1,-delta.dot(direction)/Math.max(1e-7,delta.lengthSq())))
   direction.addScaledVector(delta,f)
 }
 return best
}
for(let frame=warm;frame<=5009;frame++){
 const n=samples(frame/60)
 for(let j=0;j<n;j++){
   const t=frame/60+openFraction(frame/60)*j/60/(n-1)
   const {cast:[a]}=evaluate(t)
   a.simulate(t);a.body.updateWorldMatrix(true,true)
   const opt=arch(t),space=archLocal(t,opt)
   demon.play(t,opt);scene.updateMatrixWorld(true)
   const tips=claw(t,opt,space)
   for(let k=0;k<4;k++){
     const tip=point(hand.digits[k],0,-.99*fingerLength[k],187)
     error=Math.max(error,tips[k].distanceTo(tip))
   }
   contact=Math.max(contact,space(site).distanceTo(demon.rib.localToWorld(site.clone())))
   reach=Math.max(reach,Math.abs(hand.palm.position.distanceTo(hand.lower.position)-866),
     Math.abs(hand.lower.position.distanceTo(hand.upper.position)-744))
   checks++
   if(frame<4979||frame>4993)continue
   // Any separating plane with a positive gap gives a lower bound on
   // all pairs of triangles, not just the nearest vertex pair.
   let nail=1e5,nX=0,nY=0
   hand.palm.traverse(o=>{
     if(!o.isMesh)return
     const P=o.geometry.attributes.position
     for(let k=0;k<P.count;k++){
       const y=p.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld).y
       nail=Math.min(nail,y);p.toArray(Y,nY);nY+=3
     }
   })
   const hair=a.hair,{position,bone}=hair.geometry.attributes
   const data=hair.material.uniforms.palette.value.image.data
   let peak=-1e5
   for(let i=0;i<position.count;i++){
     const id=bone.getX(i),j=Math.floor(id),f=id-j
     const k=j*8
     p.fromBufferAttribute(position,i)
     q.copy(p).applyQuaternion(turn.fromArray(data,k)).add(u.fromArray(data,k+4))
     r.copy(p).applyQuaternion(turn.fromArray(data,k+8)).add(u.fromArray(data,k+12))
     const y=q.lerp(r,f).applyMatrix4(hair.matrixWorld).y
     peak=Math.max(y,peak);points++;q.toArray(X,nX);nX+=3
   }
   assert(nX<=X.length&&nY<=Y.length)
   const safe=hullClearance(nX,nY)
   if(safe<closest){closest=safe;where=t*60}
   if(!j&&process.argv.includes('--show'))console.log(frame,Math.round(nail-peak),safe.toFixed(2))
 }
}
console.log('Talons above hair',{checks,points,error,reach,contact,closest,where})
assert(error<.0001&&reach<.0001&&contact<.0001)
assert(closest>5&&closest<81)
