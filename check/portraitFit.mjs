import {vec,point} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {meshGap} from './tangency.mjs'
import {section,trunk} from './wingspan.mjs'
import {gap,buffer,scalp} from './envelope.mjs'
import {pressedPanels} from './weave.mjs'
import {crossesCut,openFraction} from '../src/shutter.js'
import {sun} from '../src/surface.js'
import {sole} from '../src/load.js'

const axis=vec(),p=vec(),cloud=new Map()
function hair(a){
  // Vertices follow the clump palette and the same crop as the screen.
  if(!cloud.has(a.id))cloud.set(a.id,buffer(240000))
  return {set:scalp(cloud.get(a.id),a.hair),key:a.id+'-locks'}
}
function center(o){
 const {v,n}=o.set
 const avg=vec()
 for(let i=0;i<n;i+=12)avg.add(p.fromArray(v,i))
 o.at=avg.divideScalar(Math.ceil(n/12))
}
export function packed(start=6390,end=6570,step=1,withHair=true){
 const mins={},issues={},peak={},stance={}
 let poses=0,broad=0,narrow=0,soleChecks=0
 function min(k,g,f){
   if(!Number.isFinite(g))throw Error(k+' bad at '+f)
   if(!(k in mins)||g<mins[k][0])mins[k]=[+g.toFixed(5),+f.toFixed(4)]
   if(g<.05)(issues[k]??=[]).push(f)
 }
 function top(k,g,f){
   if(!(k in peak)||g>peak[k][0])peak[k]=[+g.toFixed(6),f]
 }
 function compare(a,b,f){
    ++broad
    let g=gap(a.set,b.set,axis.subVectors(b.at,a.at),24)
    if(g<2&&a.surface&&b.surface){++narrow;g=meshGap(a.surface(),b.surface()).gap}
    min(a.key+'>'+b.key,g,f)
 }
 for(let i=start;i<end;i+=step){
   const span=openFraction(i/60)
   for(const f of step>1||crossesCut(i/60,(i+span)/60)?[i]:[i,i+span]){
    const t=f/60
    sun.clock.value=t
    const {cast}=evaluate(t)
    const line=[]
    ++poses
    for(const a of cast){
      a.simulate(t);a.body.updateWorldMatrix(true,true)
      const uniform=trunk(a),panels=a.guides.flatMap(pressedPanels)
      if(a.id==='nobara')panels.push(a.pelvis.getObjectByName('Indigo • pressed overskirt'))
      const lower=section(a.id+'-hips',...panels),layer=[...uniform,lower]
      const boots=a.guides.map((g,j)=>{
         const id=a.id+j,v=sole(g.foot)
         stance[id]??=v
         ++soleChecks
         top('drift',stance[id].distanceTo(v),f)
         top('clearance',Math.abs(v.y+855),f)
         top('length',Math.abs(point(g.leg,0,0,0).distanceTo(point(g.shin,0,0,0))/a.body.scale.x-398),f)
         top('length',Math.abs(point(g.shin,0,0,0).distanceTo(point(g.foot,0,0,0))/a.body.scale.x-402),f)
         return section(id+'-boot',...g.foot.children)
      })
      layer.push(...boots)
      if(withHair)layer.push(hair(a))
      for(const part of layer)center(part)
      for(const j of [2,3,5,6]){
        compare(uniform[j],lower,f)
        compare(uniform[j],uniform[0],f)
        if(withHair)compare(uniform[j],layer.at(-1),f)
      }
      compare(...boots,f)
      for(let j=1;j<=3;j++)for(let k=4;k<=6;k++)compare(uniform[j],uniform[k],f)
      for(const past of line)for(const o of past)for(const b of layer)compare(o,b,f)
      line.push(layer)
    }
   }
 }
 const faults=Object.entries(issues).map(([name,list])=>[name,list.length,list[0],list.at(-1)])
 const closest=Object.entries(mins).sort((a,b)=>a[1][0]-b[1][0]).slice(0,8)
 return {broad,narrow,poses,soleChecks,peak,faults,closest}
}
