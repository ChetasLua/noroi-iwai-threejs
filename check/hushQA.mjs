// Follow the snow after the hit, including the second sample of every
// shutter. In particular verify the material on the hand AFTER the solve.
import assert from 'node:assert/strict'
import {point} from '../src/math.js'
import {sole} from '../src/load.js'
import {maskBody,closeSnow,prints,kneelTime} from '../src/snowloss.js'
import {crossesCut,openFraction} from '../src/shutter.js'
import {evaluate} from './stage.mjs'
import {pressedPanels,panelHeight} from './weave.mjs'
import {skin,meshGap} from './tangency.mjs'

const metrics={},frames=[],previous=new Map()
function peak(k,v,t){
 assert.ok(Number.isFinite(v),k+' at '+t)
 if(!metrics[k]||metrics[k][0]<v)metrics[k]=[v,+(t*60).toFixed(3)]
}
const d=evaluate(99),[hero,enemy]=d.cast
maskBody(enemy)
const heroMats=new Set()
hero.body.traverse(m=>{if(m.material)heroMats.add(m.material)})
let shots=0,released=0,covered=0,supports=0,distances=0
let lastKnee=999
const freeze=new Map()
for(let i=5940;i<6120;i++){
 const span=openFraction(i/60)
 for(const s of crossesCut(i/60,(i+span)/60)?[0]:[0,span]){
   const t=(i+s)/60
   const {scene,crew,cast}=evaluate(t)
   for(const a of cast)a.simulate(t)
   const bits=closeSnow(t,crew,scene,enemy)
   enemy.body.traverse(m=>{
     if(!m.material) return
     const a=m.material
     assert.ok(!heroMats.has(a),'Shared erase material')
     assert.equal(a.defines.WINTER_BODY,1,m.name+' / '+m.geometry.attributes.position.count)
     assert.ok(a.fragmentShader.includes('#ifdef WINTER_BODY'))
     ++covered
   })
   assert.ok(released<=bits.released)
   released=bits.released
   for(const f of bits.sources){
     if(f.stamp===null) continue
     if(!freeze.has(f))freeze.set(f,f.at.clone())
     else assert.ok(f.at.equals(freeze.get(f)),'Particle emitter drift')
   }
   for(let j=0;j<bits.count*16;j++)assert.ok(Number.isFinite(bits.instanceMatrix.array[j]))
   peak('n airborne',bits.count,t)
   for(const a of cast)for(const [index,g] of a.guides.entries()){
     const planted=sole(g.foot),hz=planted.y+855
     const moving=index===1&&(a===hero?t>99.013&&t<prints[1].at:t>99.006&&t<prints[0].at)
     peak('ground depth',Math.max(0,-hz),t)
     if(!moving){peak('unloaded planted foot',Math.abs(hz),t);++supports}
     const knee=point(g.shin,0,0,0),ankle=point(g.foot,0,0,0)
     peak('knee depth',Math.max(0,-783.5-knee.y),t)
     peak('calf length',Math.abs(ankle.distanceTo(knee)-402),t)
     peak('thigh length',Math.abs(point(g.leg,0,0,0).distanceTo(knee)-398),t)
     const arm=point(g.fore,0,0,0),wrist=point(g.palm.node,0,0,0)
     peak('forearm length',Math.abs(wrist.distanceTo(arm)-284),t)
     const id=a.id+index
     if(!s&&previous.has(id)){
       peak('wrist rotation',g.palm.node.quaternion.angleTo(previous.get(id).rotation)*180/Math.PI,t)
       peak('wrist step',wrist.distanceTo(previous.get(id).wrist),t)
     }
     if(!s)previous.set(id,{rotation:g.palm.node.quaternion.clone(),wrist})
     if(a===hero||t<100.566){
       const panels=pressedPanels(g),height=panelHeight(panels)
       peak('surface depth',-height,t)
       if(a===hero&&t>=kneelTime&&index===0)peak('snow contact',height,t)
       const gap=meshGap(skin(g.palm.mesh),skin(...panels))
       peak('hand fabric '+index,-gap.gap,t)
       ++distances
     }
   }
   const {q,drift}=hero.kneel
   if(t>=kneelTime){
     peak('knee seating',drift,t)
     peak('support height',Math.abs(q.y+783.5),t)
   }
   if(t>100&&t<kneelTime)peak('knee rebound',Math.max(0,q.y-lastKnee),t)
   lastKnee=q.y
   shots++
   if(!s&&(i%15===0||i===6119))frames.push([i,bits.released,bits.count])
 }
}
for(const {at,x,z,name} of prints){
 const {cast:[y,s]}=evaluate(at)
 const p=name.includes('knee')?y.kneel.q:sole((name.includes('Yuji')?y:s).guides[1].foot)
 peak('snow plume',Math.hypot(p.x-x,p.z-z),at)
}
console.log({shots,covered,supports,distances,released,metrics,frames})
assert.ok(shots>355&&covered>16800&&distances===1096&&released===4620)
for(const k of ['ground depth','unloaded planted foot','knee depth','calf length','thigh length','forearm length','knee seating','support height','snow plume'])assert.ok(metrics[k][0]<.01,k+' '+metrics[k][0])
for(const k of ['hand fabric 0','hand fabric 1'])assert.ok(metrics[k][0]<-1,k)
assert.ok(metrics['surface depth'][0]<0)
assert.ok(metrics['snow contact'][0]<.4)
assert.ok(metrics['knee rebound'][0]<.01)
assert.ok(metrics['wrist rotation'][0]<18)
assert.ok(metrics['wrist step'][0]<70)
assert.ok(metrics['n airborne'][0]>1800)
