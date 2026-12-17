// A fixed reach near the top of the leap. The two supports are on the
// actual animated palm and wet nose meshes. +X is the direction of travel.
import {vec,point,ease} from './math.js'
import {punchTo} from './duel.js'
import {hit} from './gait.js'

export function supportX(mesh,side=1){
 mesh.updateWorldMatrix(true,false)
 const m=mesh.matrixWorld.elements,a=mesh.geometry.attributes.position.array
 let best=-Infinity,index=-1
 for(let i=0;i<a.length;i+=3){
   const h=(m[0]*a[i]+m[4]*a[i+1]+m[8]*a[i+2])*side
   if(h>best){best=h;index=i}
 }
 return vec().fromArray(a,index).applyMatrix4(mesh.matrixWorld)
}
export function intercept(t,a,dog){
 const dt=t-hit
 const weight=ease(-.369,-.069,dt)*ease(.449,.127,dt)
 if(!a||weight<=0)return
 const hand=a.guides[1].palm
 const nose=supportX(dog.head.userData.rhinarium)
 const prev=point(hand.node,0,99,0)
 const before=Math.max(0,-dt-.002),after=Math.max(0,dt-.042)
 const gap=before*3180+after*808
 const goal=nose.clone().add(vec(gap+12,-12,29))
 const aim=goal.clone()
 const settle=ease(-.171,-.061,dt)*ease(.112,.042,dt)
 if(settle>0){
   for(let i=0;i<7;i++){
     punchTo(a,1,aim,1)
     const diff=nose.clone().sub(supportX(hand.mesh,-1))
     diff.x+=gap
     aim.x+=diff.x*.88
     aim.y+=diff.y*.76
     aim.z+=diff.z*.76
     if(diff.length()<.001)break
   }
 }
 // Release the fist on an outward arc; once contact is lost stop
 // sampling the snout so the support cannot jump between nostrils.
 const release=vec(1022+after*2851,563+after*799,2+after*728)
 const outlet=dt<0?goal.clone().add(vec(0,44,69)):release
 aim.lerp(outlet,1-settle)
 // Open the elbow out past the lower ribs only after the nose releases.
 const flare=.76*ease(.044,.131,dt)*ease(.399,.159,dt)
 punchTo(a,1,prev.lerp(aim,weight),1,0,0,flare)
 const tip=supportX(hand.mesh,-1)
 return {t,dt,weight,nose,tip,gap:tip.x-nose.x,error:nose.distanceTo(tip)}
}
