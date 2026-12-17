// Preflight is numeric only. Check approach, settlement and release.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {T,vec} from '../src/math.js'
import {duet,mouth,distance} from '../src/duet.js'
import {topology} from './handTopology.mjs'
const camera=new T.PerspectiveCamera(27,16/9,4,250000)
const d={scene:new T.Scene(),crew:{},cam:camera,mix:{},
 lens(center,r,az,alt,roll){
   const p=vec(...center)
   camera.position.copy(p).add(vec(r*Math.sin(az)*Math.cos(alt),r*Math.sin(alt),r*Math.cos(az)*Math.cos(alt)))
   camera.lookAt(p);camera.rotateZ(roll);camera.near=r*.004
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   d.mix.sharp=r-29
 }}
const records=[],axis=q=>{let p=q.clone().project(camera);return [Math.round((1+p.x)*640),Math.round((1-p.y)*360)]}
let stats, previous,peak=0
for(let i=6570;i<6750;i++){
  const t=i/60,s=duet(t,d),o=s.observation
  for(let a of [s.a,s.b])a.simulate(t)
  const arm=s.b.guides[1],elbow=arm.fore.getWorldPosition(vec())
  const dist=vec().subVectors(s.hand.wrist,arm.arm.getWorldPosition(vec())).length()
  const p=axis(o.lip),dt=previous?elbow.distanceTo(previous):0
  peak=Math.max(dt,peak);previous=elbow
  let v=Infinity
  if(o.contact>.68)for(let y=-42;y<=-24;y+=2)for(let x=-10;x<=10;x+=2){
    const closest=distance(s.a,s.b.root.localToWorld(mouth(s.b,x,y,o.contact)))
    if(closest<v)v=closest
  }
  records.push({i,t,nose:o.nose,gap:o.gap,regionMin:v,lip:p,wrist:o.wrist,reach:o.reach,contact:o.contact,armLength:dist,step:dt})
  if(i===6666){
    stats=topology(s.hand)
    console.log('Anchor',records.at(-1),'hand',stats)
    assert.deepEqual(p,[605,416]);assert.equal(stats.chi,2)
    assert.equal(stats.components,1);assert.equal(stats.boundary+stats.nonmanifold,0)
  }
}
const hold=records.filter(r=>r.gap<.001),min=key=>records.reduce((a,b)=>a[key]<b[key]?a:b)
const worst=key=>records.reduce((a,b)=>a[key]>b[key]?a:b)
const report={frames:records.length,hold:hold.length,peak,hand:stats,worst:{nose:min('nose'),patch:min('regionMin'),wrist:worst('wrist'),arm:worst('armLength'),step:worst('step')}}
mkdirSync('lab',{recursive:true})
writeFileSync('lab/contact.json',JSON.stringify({report,records}))
console.log('Frames',report.frames,'contact',report.hold)
for(let [k,r] of Object.entries(report.worst))console.log(k,r.i,r[k==='patch'?'regionMin':k==='arm'?'armLength':k])
assert.ok(hold.length>40&&min('nose').nose>.3)
assert.ok(min('regionMin').regionMin>.15)
assert.ok(peak<40,'Elbow jumps')
assert.ok(worst('wrist').wrist<.01,'Floating hand')
