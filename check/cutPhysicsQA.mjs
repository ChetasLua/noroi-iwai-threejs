// Test the EXACT 18 editorial resets against a seek to the other side of
// the splice, down to the last panel and hanging ornament. Lens-only edits
// are specifically excluded from memory resets.
import {strict as assert} from 'node:assert'
import {cuts,samples,crossesCut,openFraction} from '../src/shutter.js'
import {newBlocking,discontinuities} from '../src/cutPhysics.js'
import {evaluate} from './stage.mjs'
const pose=t=>{
 const {cast}=evaluate(t)
 for(const a of cast)a.simulate(t)
 return cast
}
let count=0,skipped=0,compared=0,worst=0,travel=0,bend=0,tension=0,tip=-1,chains=0,energy=0
for(const t of cuts.slice(0,-1)){
 const f=Math.ceil(t*60),now=f/60,prev=(f-1)/60
 assert.equal(newBlocking(prev,now),discontinuities.includes(t))
 assert.equal(newBlocking(now,now+openFraction(now)/60),false)
 if(!newBlocking(prev,now)){skipped++;continue}
 assert.equal(newBlocking(t,t+.001),false)
 ++count
 for(let i=f-4;i<f;i++){
   const time=i/60,span=openFraction(time)/60
   const n=crossesCut(time,time+span)?1:samples(time)
   for(let j=0;j<n;j++)pose(time+span*j/Math.max(1,n-1))
 }
 const rows=pose(now).map(a=>({id:a.id,p:a.clothSim.pieces.flatMap(m=>m.nodes.map(p=>p.pos.clone())),w:a.hair.userData.witness()}))
 pose(now+.011)
 for(const a of pose(now)){
   const {p,w}=rows.find(r=>r.id===a.id)
   let i=0,peak=0
   for(const m of a.clothSim.pieces)for(const node of m.nodes){
      peak=Math.max(peak,p[i++].distanceTo(node.pos));compared++
   }
   const [n,b,e]=a.hair.userData.witness()
   assert.equal(n,w[0])
   if(peak>.0001||Math.abs(w[2]-e)>.01)console.log(f,a.id,peak,w[2]-e)
   worst=Math.max(worst,peak)
   chains+=n;energy=Math.max(energy,Math.abs(w[2]-e));bend=Math.max(bend,Math.abs(w[1]-b))
 }
 if(f!==720)continue
 const history=[]
 for(let i=f;i<=f+40;i++){
   const stamp=i/60,n=samples(stamp)
   for(let j=0;j<n;j++){
     const [a]=pose(stamp+j*openFraction(stamp)/(60*(n-1)))
     assert.equal(a.id,'yuji')
     let k=0
     for(const m of a.clothSim.pieces.slice(0,2)){
        const {nodes}=m
        for(const [z,p] of nodes.entries()){
           if(!j&&history[k])travel=Math.max(travel,p.pos.distanceTo(history[k]))
           if(!j)history[k]=p.pos.clone()
           if(p.u>0)tension=Math.max(tension,p.pos.distanceTo(nodes[z-1].pos)/p.local.distanceTo(nodes[z-1].local))
           if(p.h>.998)tip=Math.max(tip,p.pos.distanceTo(p.anchor))
           k++
        }
     }
   }
 }
}
console.log({count,skipped,compared,worst,chains,bend,energy,travel,tension,tip})
assert.equal(count,discontinuities.length)
assert.ok(compared>8000&&worst<1e-7&&bend<1e-7&&energy<1e-4&&tension<1.19&&travel<28&&tip<110)

