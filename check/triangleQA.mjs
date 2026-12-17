import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {sun} from '../src/surface.js'
import {seatTime} from '../src/vow.js'
import {evaluate} from './stage.mjs'
import {fingers} from './spectacleProbe.mjs'
import {skin,meshGap} from './tangency.mjs'
import {survey} from '../src/load.js'
import {openFraction,crossesCut,samples} from '../src/shutter.js'
const best=[1e5,1e5,1e5],worst=[0,0,0],first=[],last=[]
let count=0,pads=0,reach=0,ground=0,slip=0,angle=0,speed=0,tip=1e5,near=1e5,gap=1e5,wrist=0,wet=0
const test=[[0,87,12],[1,90,12],[4,90,22]],w=vec(),p=vec()
for(let i=4320;i<4680;i++){
 const base=i/60,width=openFraction(base)/60,N=crossesCut(base,base+width)?1:samples(base)
 for(let j=0;j<N;j++){
   const t=base+(N===1?0:j*width/(N-1))
   sun.clock.value=t
   const {cast:[a],cam,loc}=evaluate(t)
   a.simulate(t);a.body.updateWorldMatrix(true,true)
   const load=survey(a,cam)
   count++
   reach=Math.max(reach,load.err)
   const hands=a.guides.map(g=>g.palm)
   for(let k=0;k<2;k++){
     const u=load.limbs[k]
     ground=Math.max(ground,Math.abs(u.gap))
     first[k]??=u.shoe.clone();slip=Math.max(slip,first[k].distanceTo(u.shoe))
     const {fore,palm}=a.guides[k],axis=palm.node.position.clone().sub(fore.position)
     wrist=Math.max(wrist,axis.angleTo(vec(0,1,0).applyQuaternion(palm.node.quaternion))*180/Math.PI)
     if(j===0){
       const b=palm.node.quaternion,h=point(palm.node,0,86,0)
       if(last[k]){
         angle=Math.max(angle,b.angleTo(last[k].b)*180/Math.PI)
         speed=Math.max(speed,h.distanceTo(last[k].h))
       }
       last[k]={b:b.clone(),h}
     }
     const mat=palm.mesh.matrixWorld,P=palm.mesh.geometry.attributes.position
     const inChest=new T.Matrix4().multiplyMatrices(a.chest.matrixWorld.clone().invert(),mat)
     for(let v=0;v<P.count;v++){
       const signed=(k?1:-1)*w.fromBufferAttribute(P,v).applyMatrix4(inChest).x
       tip=Math.min(tip,signed)
       if(t>=73.221&&t<73.438||t>=74.9&&t<=77.831)near=Math.min(near,w.fromBufferAttribute(P,v).applyMatrix4(mat).distanceTo(sun.magnet.value))
     }
   }
   if(t>=seatTime&&t<77.609){
     for(const [k,station] of test.entries()){
       const [l,r]=hands.map(h=>h.node.localToWorld(h.pad(...station)))
       const d=l.distanceTo(r)
       best[k]=Math.min(best[k],d);worst[k]=Math.max(worst[k],d)
       pads++
     }
   }
   if(j===0&&((i>=4396&&i<4405)||i%21===0||i===4656||i===4657||i===4658)){
     const [A,B]=hands
     const z=meshGap(skin(A.mesh),skin(B.mesh)).gap
     gap=Math.min(gap,z)
     if(t>=seatTime&&t<77.609){
       for(const [f] of test){
         const direct=meshGap(fingers(A,[f+1]),fingers(B,[f+1])).gap
         assert(direct<.09&&direct>.008,'separate contact '+i+': '+direct)
       }
     }
     wet++
   }
 }
}
console.log('Invocation',{count,pads,best,worst,ground,slip,angle,speed,wrist,tip,near,gap,wet,reach})
assert(pads>1450&&worst.every(d=>d<.082)&&best.every(d=>d>.019))
assert(reach<.001&&ground<.001&&slip<.001)
assert(angle<6&&wrist<46&&speed<34)
assert(tip>.009&&gap>.019&&near>22&&wet>24)
