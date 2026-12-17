// The grip test checks the loaded pressure surface under the actual hand.
// This test covers the journey *to* that surface, including coat cuffs,
// pleats, helper palms, knees, and the support under the person rising.
import {point,vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {pressedPanels,panelHeight} from './weave.mjs'
import {skin,meshGap} from './tangency.mjs'
import {collect,buffer,gap} from './envelope.mjs'
import {sole} from '../src/load.js'
import {crossesCut,openFraction} from '../src/shutter.js'
import {footOff,footSet,kneeOff} from '../src/rescue.js'
import assert from 'node:assert/strict'

const stock=new Map(),sparse=process.argv.includes('--sparse')
function shape(key,...meshes){
 const shelf=stock.get(key)||buffer()
 if(!stock.has(key))stock.set(key,shelf)
 collect(shelf,...meshes)
 let cache
 return {key,shelf,surface:()=>cache??=skin(...meshes)}
}
const minima={},events={},feet={}
let total=0,soles=0,locked=0,poses=0,narrow=0
function minimum(k,v,i){
 assert.ok(Number.isFinite(v),k+' @ '+i)
 if(!minima[k]||v<minima[k][0])minima[k]=[v,i]
}
function compare(l,r,i){
 const a=l.key+'>'+r.key
 let dist=gap(l.shelf,r.shelf,vec(128,-13,95),7)
 if(dist<4){dist=meshGap(l.surface(),r.surface()).gap;++narrow}
 minimum(a,dist,i)
 if(dist<.05)(events[a]??=[]).push(i)
 ++total
}
for(let i=6120;i<6390;i+=sparse?3:1){
 const span=openFraction(i/60)
 for(let j of sparse||crossesCut(i/60,(i+span)/60)?[0]:[0,span]){
   const f=i+j,t=f/60
   const d=evaluate(t),[m,n,y]=d.cast
   for(let a of d.cast){a.simulate(t);a.body.updateWorldMatrix(true,true)}
   const drawers=[]
   for(let a of d.cast){
     const panels=a.guides.flatMap(g=>pressedPanels(g))
     const low=panelHeight(panels)
     minimum(a.id[0]+' fabric floor',low,f)
     if(a===y&&t<=kneeOff){
       assert.ok(low>0&&low<.85,'unseated leg '+low+' @ '+f)
       assert.ok(y.kneel.drift<.000001,'knee slip')
       ++locked
     }
     if(a===n){
       const skirt=n.pelvis.getObjectByName('Indigo • pressed overskirt')
       assert(skirt.visible)
       panels.push(skirt)
     }
     drawers.push(shape(a.id[0]+'.hip',...panels))
   }
   const palms=[],cuffs=[]
   for(let a of d.cast)for(let [k,g] of a.guides.entries()){
      const key=a.id[0]+k
      const q=sole(g.foot)
      const carried=a===y&&k===0,touch=!carried||t<=footOff||t>=footSet
      assert.ok(q.y+855>-.004,'below street '+f+' '+key)
      if(touch){
         const id=key+(carried&&t>=footSet?'land':'support')
         feet[id]??=q
         const drift=feet[id].distanceTo(q)
         minimum('max displacement',-drift,f)
         assert.ok(drift<.01&&q.y+855<.011,'support '+drift+' '+f+' '+key)
         ++soles
      }
      minimum(key+'.knee',point(g.shin,0,0,0).y+783.5,f)
      const calf=point(g.foot,0,0,0).distanceTo(point(g.shin,0,0,0))
      const thigh=point(g.shin,0,0,0).distanceTo(point(g.leg,0,0,0))
      assert.ok(Math.max(Math.abs(calf-402),Math.abs(thigh-398))<.00001,'unreachable foot '+key)
      if(!g.fore.children[0].material.uniforms.fitted.value)g.sleeves.cuff.prepare()
      const p=shape(key+'.hand',g.palm.mesh),arm=shape(key+'.sleeve',g.fore.children[0])
      for(let h of drawers){compare(arm,h,f);compare(p,h,f)}
      for(let h of palms)compare(p,h,f)
      for(let h of cuffs)if(h.key[0]===arm.key[0])compare(arm,h,f)
      palms.push(p);cuffs.push(arm)
   }
   ++poses
 }
}
console.log({total,soles,poses,locked,narrow})
for(let [k,v] of Object.entries(minima))if(v[0]<5)console.log(k,...v)
for(let [k,v] of Object.entries(events))console.log(k,v.length,'samples from',v[0],'through',v.at(-1))
assert.deepEqual(Object.keys(events),[])
assert.ok(Object.entries(minima).every(([k,[v]])=>v>-.01),'support below deck')
if(!sparse){
 assert.equal(poses,539)
 assert.equal(locked,312)
 assert.equal(total,poses*54)
}
