import {T,vec,PI,cos,sin,tau,point} from '../src/math.js'
import {squash,rupture,trajectory} from '../src/detonation.js'
import {heartRadius} from '../src/heart.js'
import {evaluate} from './stage.mjs'
import {survey} from '../src/load.js'
import {openFraction,samples} from '../src/shutter.js'
import assert from 'node:assert/strict'
function surface(t,a){
 const {star,core}=a.burst
 const r=heartRadius(t,star),flat=squash(t),p=vec()
 let bottom=1e5
 for(let j=0;j<=46;j++){
   const phi=PI*(j/46-.5)
   for(let i=0;i<=72;i++){
     const theta=tau*i/72
     p.set(sin(theta)*cos(phi),sin(phi),cos(theta)*cos(phi))
     const s=sin(7.4*p.y+11.4*t)+.72*cos(7.1*p.x+5.34*p.z-13.7*t)
     p.multiplyScalar(1+.036*s+.013*sin(14*p.x+8.4*t))
     bottom=Math.min(bottom,855+core.y+r*p.y*(1-.91*flat))
   }
 }
 return bottom
}
const feet=[],last=[]
let count=0,slip=0,height=0,reach=0,speed=0,wrist=0,turn=0
let over=0,below=1e5,clear=1e5,cap=1e5,cut=0
const v=vec(),w=vec(),z=vec()
for(let i=4679;i<4860;i++){
 const base=i/60,n=samples(base),span=openFraction(base)/60
 for(let j=0;j<n;j++){
   const t=base+j*span/(n-1)
   const {cast:[a],cam}=evaluate(t)
   a.simulate(t);a.body.updateWorldMatrix(true,true)
   const {limbs,err}=survey(a,cam)
   count++;reach=Math.max(reach,err)
   for(let k=0;k<2;k++){
     const {palm:p,fore}=a.guides[k],h=point(p.node,0,86,0)
     const {shoe,gap}=limbs[k],q=p.node.quaternion
     feet[k]??=shoe.clone();slip=Math.max(slip,feet[k].distanceTo(shoe))
     height=Math.max(height,Math.abs(gap))
     wrist=Math.max(wrist,v.set(0,1,0).applyQuaternion(q).angleTo(w.subVectors(p.node.position,fore.position))*180/PI)
     if(!j){
       if(last[k]){
         speed=Math.max(speed,h.distanceTo(last[k].h))
         turn=Math.max(turn,q.angleTo(last[k].q)*180/PI)
         if(i===4680)cut=Math.max(cut,h.distanceTo(last[k].h))
       }
       last[k]={q:q.clone(),h}
     }
     if(i>=4680&&t<rupture){
       const {core,star}=a.burst
       const R=heartRadius(t,star)
       // Bound the distorted tip, using the largest possible vertex
       // radius at full wind and the positive-Y extension.
       const maxR=(1.075+.293*1.075**3)*R
       const P=p.mesh.geometry.attributes.position
       for(let b=0;b<P.count;b++){
         const gap=v.fromBufferAttribute(P,b).applyMatrix4(p.mesh.matrixWorld).distanceTo(core)-maxR
         clear=Math.min(clear,gap)
       }
     }
   }
   if(t>=78.483&&t<rupture+.1){
     const y=surface(t,a)
     if(t<rupture)below=Math.min(below,y)
     else over=Math.max(over,Math.abs(y))
   }
 }
}
for(let i=-10;i<101;i++){
 const t=rupture+i*.001
 const {cast:[a]}=evaluate(t)
 const gap=surface(t,a)
 if(i>=0)over=Math.max(over,Math.abs(gap))
 else cap=Math.min(cap,gap)
}
console.log('Sukuna throw',{count,slip,height,reach,speed,turn,wrist,cut,clear,below,over,cap})
assert(slip<.001&&height<.001&&reach<.001)
assert(speed<65&&turn<12&&wrist<44&&cut<22)
assert(clear>23&&below>0&&cap>0&&over<.002)
