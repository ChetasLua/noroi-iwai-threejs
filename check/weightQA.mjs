// Numeric-only check. No canvas, renderer, external assets or GPU.
// node check/weightQA.mjs [--probe=105] [--detail] [--shutter]
import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {joinHands,gripContacts} from '../src/assist.js'
import {sequence} from '../src/sequence.js'
import {sole} from '../src/load.js'
import {kata} from '../src/kata.js'
import {crossesCut} from '../src/shutter.js'
import assert from 'node:assert/strict'

const args=process.argv.slice(2),probe=args.find(s=>s.startsWith('--probe='))
const detail=args.includes('--detail'),solo=probe!==undefined,shutter=args.includes('--shutter')
const scene=new T.Scene()
const table=Object.fromEntries(['yuji','nobara','megumi'].map(id=>[id,character(scene,id)]))
const {yuji:y}=table,at=o=>point(o,0,0,0)
let t,current
const data={street(){},lens(){},mix:{},air:{},crew:{
 reach(...args){current=joinHands(...args)}
},actor(id,center,pose,emotion,options){
 return table[id].poseAt({hands:[4,4],...options,center,limbs:typeof pose==='string'?kata[pose]:pose,emotion,time:t})
}}
function evaluate(ti){
 t=ti
 sequence(t,data)
 for(const a of Object.values(table))a.simulate(t)
 return gripContacts(y)
}
const metrics=new Map(),before=new Map()
const record=(name,value,joint='')=>{
 assert(Number.isFinite(value),name+' at '+t)
 if(!metrics.has(name))metrics.set(name,[])
 metrics.get(name).push({value,t,joint})
}
const round=n=>Number(n.toFixed(4))
const names=['index','middle','ring','little','thumb']
const scratch=vec(),older=new Map(),deg=180/Math.PI
let gripCount=0,skinProbes=0,neighborProbes=0,exposures=0
let minH=Infinity,maxH=-Infinity
let restingPressure=0,peakPressure=0
const tight=new Set()
// Independent exhaustive nearest-triangle check on the attribute actually
// sent to the loaded draw, including nonuniform scale and mirrored poses.
function checkSheet(wearer,sheet,p,expected,id){
 const mesh=wearer.children.find(child=>child.isMesh)
 const {wearPosition,wearNormal}=mesh.geometry.attributes
 assert.equal(mesh.material.uniforms.fitted.value,1)
 const vertices=[]
 for(let i=0;i<wearPosition.count;i++){
  const q=vec().fromBufferAttribute(wearPosition,i).applyMatrix4(mesh.matrixWorld)
  vertices.push(q)
  assert(q.distanceToSquared(sheet.points[i])<1e-10,'surface registration '+id)
  assert(wearNormal.getW(i)>=0&&wearNormal.getW(i)<=1,'fabric load '+id)
 }
 const indices=mesh.geometry.index.array,tri=new T.Triangle()
 let nearest=Infinity
 for(let j=0;j<indices.length;j+=3){
  tri.a=vertices[indices[j]];tri.b=vertices[indices[j+1]];tri.c=vertices[indices[j+2]]
  nearest=Math.min(nearest,tri.closestPointToPoint(p,scratch).distanceTo(p))
 }
 record('mesh witness error',Math.abs(nearest-Math.abs(expected)),id)
}
function inspect(){
 const contacts=evaluate(t)
 exposures++
 assert.equal(contacts.length,6)
 const state=new Map()
 for(const a of Object.values(table)){
  for(const [i,g] of a.guides.entries()){
   const id=a.id+i
   const A=at(g.arm),B=at(g.fore),W=at(g.palm.node)
   const fore=W.clone().sub(B),axis=point(g.palm.node,0,100,0).sub(W)
   record('upper length error',Math.abs(A.distanceTo(B)-303),id)
   record('lower length error',Math.abs(B.distanceTo(W)-284),id)
   record('wrist bend deg',fore.angleTo(axis)*deg,id)
   record('ankle floor error',Math.max(0,-855-sole(g.foot).y),id)
   for(const [name,node] of Object.entries({palm:g.palm.node,arm:g.arm,fore:g.fore,leg:g.leg,shin:g.shin,foot:g.foot,head:a.root})){
    const key=id+name,q=node.getWorldQuaternion(new T.Quaternion())
    if(before.has(key))record(name+' step deg',q.angleTo(before.get(key))*deg,id)
    state.set(key,q)
   }
   for(const [name,value] of Object.entries({wrist:W,elbow:B,shoe:at(g.foot)})){
    const key=id+name
    if(before.has(key)){
     const step=value.distanceTo(before.get(key))
     record(name+' step mm',step,id)
     if(name==='shoe'&&Math.abs(value.y+781)<1e-7&&Math.abs(before.get(key).y+781)<1e-7)record('plant slip',step,id)
     if(!shutter&&older.has(key))record(name+' accel mm',value.clone().sub(before.get(key)).sub(before.get(key)).add(older.get(key)).length(),id)
    }
    state.set(key,value)
   }
  }
  for(const piece of a.clothSim.pieces){
   for(const n of piece.nodes){
    assert(n.pos.toArray().every(Number.isFinite),'cloth '+a.id+' at '+t)
    if(n.fixed)record('cloth pin drift',n.pos.distanceTo(n.local.clone().applyMatrix4(piece.shape.parent.matrixWorld)),a.id)
   }
  }
 }
 for(let i=0;i<6;i++){
  const c=contacts[i],r=current[+(c.side>0)]
  const {guide:g,sheet}=y.contacts[i],{mesh}=g.palm
  const id=c.role+c.side,locked=c.amount===1
  const target=r[c.role==='brace'?'grasp':c.role]
  const {position,tag}=mesh.geometry.attributes
  const wearer=table[c.sleeve].guides[+(c.side>0)]
  const brace=c.role==='brace'
  const bearing=brace?wearer.fore:wearer.arm
  if(solo||[103.5,104.5,105,105.5,106].includes(t)){
   checkSheet(bearing,sheet,c.palmWitness,c.palmGap,id)
   checkSheet(bearing,sheet,c.pads[4],c.gaps[4],id+' thumb')
  }
  // The upper cuff can be correctly held while the nail cuts through
  // the *other* half of the elbow. Check the adjacent sleeve separately.
  const neighbor=c.role==='cap'?null:brace?wearer.sleeves.cap:wearer.sleeves.cuff
  const adjacent=neighbor&&c.amount>.2?neighbor.prepare():null
  const center=at(wearer.fore)
  if(locked){
   gripCount++
   tight.add(id)
   record('wrist drift',target.wrist.distanceTo(c.wrist),id)
   record('palm air',Math.max(0,c.palmGap),id)
   record('palm depth',Math.max(0,-c.palmGap),id)
   const fore=c.wrist.clone().sub(c.elbow),axis=point(g.palm.node,0,100,0).sub(c.wrist)
   record('loaded wrist bend deg',fore.angleTo(axis)*deg,id)
   if(t>103.87&&t<104.18)restingPressure=Math.max(restingPressure,g.palm.bearing.value)
   if(t>104.8&&t<105.3)peakPressure=Math.max(peakPressure,g.palm.bearing.value)
   if(c.role==='brace'){
    record('elbow drift',r.elbow.distanceTo(c.elbow),id)
    minH=Math.min(minH,r.grasp.h);maxH=Math.max(maxH,r.grasp.h)
    if(before.has(id+'h'))record('h step',Math.abs(r.grasp.h-before.get(id+'h')),id)
    state.set(id+'h',r.grasp.h)
   }
  }
  for(let f=0;f<5;f++){
   const k=id+names[f],tip=at(g.palm.tips[f]),d=c.gaps[f]
   if(locked){
    record('pad air',Math.max(0,d),k)
    record('pad depth',Math.max(0,-d),k)
    record('pad abs',Math.abs(d),k)
   }
   if(before.has(k)){
    const step=tip.distanceTo(before.get(k))
    record(locked?'loaded tip step mm':'free tip step mm',step,k)
    if(!shutter&&older.has(k))record(locked?'loaded tip accel mm':'free tip accel mm',tip.clone().sub(before.get(k)).sub(before.get(k)).add(older.get(k)).length(),k)
    const drive=g.palm.drives[f]
    if(before.has(k+'d'))record('flexor step deg',Math.abs(drive-before.get(k+'d'))*deg,k)
    state.set(k+'d',drive)
   }
   state.set(k,tip)
  }
  // Every visible hand vertex vs its own load-bearing triangles, not
  // a nominal capsule. Nail-zone samples are monitored separately.
  let low=0,nail=0,adjacentLow=0,where=''
  for(let j=0;j<position.count;j++){
   const p=scratch.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld)
   const d=sheet.gap(p)
   assert(Number.isFinite(d),'skin probe at '+t)
   if(d<low){low=d;where=(names[tag.getW(j)-1]||'palm')+'@'+tag.getY(j)}
   let neighborGap=Infinity
   if(adjacent&&p.distanceToSquared(center)<150**2){
    neighborGap=adjacent.gap(p);neighborProbes++
    adjacentLow=Math.min(adjacentLow,neighborGap)
   }
   if(tag.getW(j)>0&&tag.getY(j)>=79&&tag.getZ(j)>.62)nail=Math.max(nail,-d,-neighborGap)
   skinProbes++
  }
  if(adjacent){record('adjacent depth',-adjacentLow,id);neighbor.reset()}
  record(locked?'loaded skin depth':'approach skin depth',-low,id+' '+where)
  record('nail depth',nail,id)
  if(solo||detail&&Math.abs(t-Math.round(t*10)/10)<1e-5)console.log(t.toFixed(3),id,
    'u',round(c.amount),'heel',round(c.palmGap),'pads',c.gaps.map(round).join(' '),
    'deepest',round(low),where,'flex',Array.from(g.palm.drives,round).join(' '))
 }
 older.clear()
 for(const [k,v] of before)older.set(k,v)
 before.clear()
 for(const [k,v] of state)before.set(k,v)
}
if(solo){
 t=Number(probe.split('=')[1]);assert(t>=102&&t<106.5)
 inspect()
}else for(let i=0;i<270;i++){
 t=102+i/60;inspect()
 if(shutter&&!crossesCut(t,t+.168/60)){t+=.168/60;inspect()}
}
const format=items=>{
 items.sort((a,b)=>b.value-a.value)
 const peak=items[0]
 return {max:round(peak.value),when:round(peak.t),joint:peak.joint,p99:round(items[Math.floor(items.length/100)].value),
  rms:round(Math.sqrt(items.reduce((s,o)=>s+o.value**2,0)/items.length))}
}
console.table(Object.fromEntries([...metrics].map(([k,v])=>[k,format(v)])))
console.log({exposures,gripCount,padContacts:gripCount*5,skinProbes,neighborProbes,
 h:Number.isFinite(minH)?[round(minH),round(maxH)]:null,
 bearing:[round(restingPressure),round(peakPressure)]})
if(!solo){
 assert.equal(tight.size,6)
 assert(gripCount>=1200&&minH>145&&maxH<204,'return grip too near the elbow or wrist')
 assert(peakPressure>restingPressure+.15,'missing load transfer')
 const limits={
  'upper length error':1e-5,'lower length error':1e-5,'wrist drift':1e-5,'elbow drift':1e-5,
  'mesh witness error':1e-5,'cloth pin drift':1e-5,'plant slip':.002,'ankle floor error':1e-5,
  'palm air':.5,'palm depth':1.2,'pad air':.35,'pad depth':1.55,
  'loaded skin depth':2.7,'approach skin depth':2.7,'adjacent depth':1.25,'nail depth':.01,
  'wrist bend deg':73,'palm step deg':14,'arm step deg':6,'fore step deg':8,
  'flexor step deg':10,'wrist step mm':38,'h step':2,'loaded tip step mm':15
 }
 if(!shutter)Object.assign(limits,{'wrist accel mm':5,'elbow accel mm':4,'loaded tip accel mm':2.5,'free tip accel mm':12})
 for(const [k,limit] of Object.entries(limits)){
  const peak=metrics.get(k)[0]
  assert(peak.value<limit,k+': '+peak.value+' at '+peak.t+' '+peak.joint)
 }
 // Repeating a paused pose must not deepen the contact stamps or lose
 // the role-specific hand. A later shot must release all six bindings.
 const a=evaluate(105),b=evaluate(105)
 for(let i=0;i<6;i++){
  assert(a[i].palm.distanceTo(b[i].palm)<1e-6)
  assert(a[i].gaps.every((g,f)=>Math.abs(g-b[i].gaps[f])<1e-6))
 }
 for(const actor of Object.values(table)){
  actor.poseAt({time:107.9,limbs:kata.peace,hands:[4,2]});actor.simulate(107.9)
  assert.deepEqual(gripContacts(actor),[])
  for(const g of actor.guides)for(const part of [g.arm,g.fore]){
   const m=part.children.find(o=>o.isMesh)
   assert.equal(m.material.uniforms.fitted.value,0)
   assert.equal(g.palm.bearing.value,0)
  }
 }
 console.log('Attachment, pressure, collision, continuity and release checks passed.')
}
