import {T,point,vec} from '../src/math.js'
import {skin,meshGap} from './tangency.mjs'
import {evaluate} from './stage.mjs'
import {fingers,reduced} from './spectacleProbe.mjs'
import {openFraction} from '../src/shutter.js'
function probe(a,k){
 const g=a.guides[k],p=g.palm
 const section=(i,start=-30)=>skin(reduced(p.mesh,(slot,v,tag)=>tag.getW(slot)===i&&tag.getY(slot)>=start))
 const hand=section(0),thumb=section(5),far=section(5,54)
 const v=vec()
 const fingers=[],gaps={}
 for(let j=1;j<=4;j++){
   fingers.push(section(j,17))
   gaps['thumb'+j]=meshGap(thumb,fingers.at(-1)).gap
   if(j>2)gaps['palm'+j]=meshGap(hand,section(j,56)).gap
   if(j>1)gaps['pair'+j]=meshGap(fingers[j-2],fingers[j-1]).gap
 }
 gaps.palm5=meshGap(far,hand).gap
 const {tag,position}=p.mesh.geometry.attributes
 const M=g.fore.matrixWorld.clone().invert().multiply(p.mesh.matrixWorld)
 let max=0
 for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(M)
    if(v.y>303)continue
    max=Math.max(max,Math.hypot(v.x,v.z)/(a.m.f?.866:1))
 }
 gaps.lining=36-max
 return gaps
}
export function report(step=1){
 let poses=0,tests=0
 const faults={},peaks={}
 function test(label,x,f){
   if(!Number.isFinite(x))throw Error(label)
   ++tests
   if(!peaks[label]||x<peaks[label][0])peaks[label]=[+x.toFixed(5),f]
   if(x<.015){
     const list=faults[label]??=[]
     list.push(f)
   }
 }
 for(let i=6390;i<6570;i+=step)for(const dt of step===1?[0,openFraction(i/60)]:[0]){
   const frame=i+dt,t=frame/60,{cast,loc}=evaluate(t)
   for(const a of cast){
     if(a.id==='megumi')continue
     a.simulate(t);a.body.updateWorldMatrix(true,true)
     const k=+(a.id==='nobara')
     if(k){
       const d=a.root.children.find(q=>q.position.x===76.5)
       const end=d.children.find(o=>o.geometry?.type==='OctahedronGeometry')
       const dot=o=>loc(point(o,0,0,0))
       const ear=dot(end)
       for(const tip of a.guides[k].palm.tips.slice(0,2)){
         const [x,y]=dot(tip)
         test('ear',Math.hypot(x-ear[0],y-ear[1]),frame)
       }
     }
     for(const [n,x] of Object.entries(probe(a,k)))test(a.id+n,x,frame)
   }
   ++poses
 }
 return {poses,tests,peaks,faults:Object.entries(faults).map(([k,v])=>[k,v.length,v[0],v.at(-1)])}
}
