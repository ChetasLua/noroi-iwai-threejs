import {vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {meshGap} from './tangency.mjs'
import {section,trunk} from './wingspan.mjs'
import {gap} from './envelope.mjs'
import {pressedPanels} from './weave.mjs'
import {gripContacts} from '../src/assist.js'
import {crossesCut,openFraction} from '../src/shutter.js'
import {sun} from '../src/surface.js'
const south=vec(180,10,25),north=vec(-180,10,25),down=vec(0,-143,14)
const dot=vec()
function room(cloud){
 // signed distance to all three horizontal rails, including the collars
 // under the stanchions. Opposite half spaces of one tube share a test.
 const {v,n}=cloud
 let safe=1e6
 for(let i=0;i<n;i+=3){
   const z=v[i+2]+3440
   if(Math.abs(z)>safe+95)continue
   const y=v[i+1]-122
   const x=Math.abs(v[i]-1800*Math.round((v[i]-900)/1800)-900)
   const ring=x<101?8:0
   safe=Math.min(safe,Math.hypot(y,z)-64-ring,
    Math.hypot(y+293,z)-42-ring,Math.hypot(y+598,z)-42-ring)
   if(y<87)safe=Math.min(safe,Math.hypot(x,z)-73)
 }
 return safe
}
export function railChecks(start=1260,end=1440,step=1){
 const mins={},issues={},pressure={}
 let poses=0,broad=0,narrow=0,rail=0,loaded=0
 function min(k,g,f,tol=.05){
   if(!Number.isFinite(g))throw Error(k+' bad at '+f)
   if(!(k in mins)||g<mins[k][0])mins[k]=[+g.toFixed(5),f]
   if(g<tol)(issues[k]??=[]).push(f)
 }
 function top(k,g,f){
   if(!(k in pressure)||g>pressure[k][0])pressure[k]=[+g.toFixed(6),f]
 }
 function compare(a,b,d,f){
    ++broad
    let g=gap(a.set,b.set,d,9)
    if(g<2){++narrow;g=meshGap(a.surface(),b.surface()).gap}
    min(a.key+'>'+b.key,g,f)
 }
 for(let i=start;i<end;i+=step){
   const span=openFraction(i/60)
   for(const frame of step>1||crossesCut(i/60,(i+span)/60)?[i]:[i,i+span]){
    const t=frame/60
    sun.clock.value=t
    const {cast}=evaluate(t)
    const line=[]
    ++poses
    for(const a of cast){
      a.simulate(t);a.body.updateWorldMatrix(true,true)
      const uniform=trunk(a)
      const panels=a.guides.flatMap(pressedPanels)
      if(a.id==='nobara')panels.push(a.pelvis.getObjectByName('Indigo • pressed overskirt'))
      const lower=section(a.id+'-hips',...panels),layer=[...uniform,lower]
      for(const part of layer){
        ++rail
        const hand=a.id==='megumi'&&part.key.includes('hand')
        const r=room(part.set)
        if(hand)top('rail grip',Math.abs(r),frame)
        min(part.key+':pipe',r,frame,hand?-.005:.01)
      }
      for(const j of [2,3,5,6]){
        compare(uniform[j],lower,down,frame)
        compare(uniform[j],uniform[0],j>3?south:north,frame)
      }
      for(let j=1;j<=3;j++)for(let k=4;k<=6;k++)compare(uniform[j],uniform[k],north,frame)
      // Inter-actor orthogonality. The shoulder covered by the flat of
      // the hand is a coupled surface solve and gets a pressure test.
      if(line.length)for(const a of line.at(-1))for(const b of layer){
         if(a.key==='yuji-cap0'&&b.key==='gojo-hand1')continue
         compare(a,b,south,frame)
      }
      line.push(layer)
    }
    // The wind can carry the two free tails well away from the jacket
    // shell; test them at their actual current Verlet positions too.
    const tails=cast[1].clothSim.pieces.slice(0,2).map(x=>x.shape)
    const scarf=section('yuji-tails',...tails)
    for(const k of [4,5,6])compare(scarf,line[2][k],south,frame)
    const contact=gripContacts(cast[1])[0],palm=cast[2].guides[1].palm
    top('palm',Math.abs(contact.palmGap),frame)
    for(const g of contact.gaps){top('pad',Math.abs(g),frame);++loaded}
    const {position,tag}=palm.mesh.geometry.attributes
    const shirt=cast[1].contacts[0].sheet
    for(let j=0;j<position.count;j++){
      const depth=-shirt.gap(dot.fromBufferAttribute(position,j).applyMatrix4(palm.mesh.matrixWorld))
      top('depth',depth,frame)
      if(tag.getW(j)>0&&tag.getY(j)>=79&&tag.getZ(j)>.62)top('nail',Math.max(0,depth),frame)
    }
   }
 }
 const faults=Object.entries(issues).map(([name,list])=>[name,list.length,list[0],list.at(-1)])
 const closest=Object.entries(mins).sort((a,b)=>a[1][0]-b[1][0]).slice(0,12)
 return {broad,narrow,poses,rail,loaded,pressure,faults,closest}
}
