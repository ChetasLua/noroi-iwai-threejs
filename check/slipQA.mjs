import {strict as assert} from 'node:assert'
import {evaluate} from './stage.mjs'
import {gap,buffer,collect,scalp} from './envelope.mjs'
import {samples,openFraction} from '../src/shutter.js'
import {vec} from '../src/math.js'
const root=buffer(),end=buffer(),loop=buffer(),arm=buffer()
const marks=process.argv.slice(2).map(Number)
for(const beat of marks.length?marks:[41.25,91.875]){
 let min=Infinity,where,joints=0,n=0,ray=Infinity
 const pivot=Math.floor(beat*60)
 for(let idx=pivot-27;idx<=pivot+8;idx++){
    const k=samples(idx/60)
    for(let j=0;j<k;j++){
      const t=idx/60+openFraction(idx/60)*j/60/(k-1)
      const {cast,crew}=evaluate(t)
      const a=cast.find(o=>o.id==='yuji'),b=cast.find(o=>o.id==='sukuna')
      for(const role of [a,b]){role.simulate(t);role.body.updateWorldMatrix(true,true)}
      if(idx<pivot-8)continue
      assert.equal(crew.contactWitness.impact,beat)
      assert.equal(crew.contactWitness.response,'slip')
      const g=b.guides[beat>60?1:0]
      g.sleeves?.cuff?.prepare()
      scalp(root,a.hair)
      collect(end,g.palm.mesh)
      collect(loop,g.fore.children.find(o=>o.isMesh))
      collect(arm,g.arm.children.find(o=>o.isMesh))
      const axis=vec(0,171,beat>60?96:-47)
      const reads=[end,loop,arm].map(s=>gap(root,s,axis))
      const delta=Math.min(...reads)
      if(marks.length&&!j)console.log(idx,...reads.map(x=>x.toFixed(1)))
      if(delta<min){where=t*60;min=delta}
      ray=Math.min(ray,crew.contactWitness.tip.distanceTo(a.root.getWorldPosition(vec())))
      joints+=root.n/3;n++
    }
 }
 console.log({beat,n,joints,min,where,ray})
 if(!marks.length){
   assert(n===85)
   assert(min>5&&Number.isFinite(min))
 }
}
