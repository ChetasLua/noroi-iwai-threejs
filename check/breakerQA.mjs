import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {quarry,arrival,flight} from '../src/breaker.js'
import {radiusAt,rupture} from '../src/rift.js'
import {trajectory} from '../src/detonation.js'
import {openFraction,samples} from '../src/shutter.js'
let count=0,scatter=0,drift=0,below=0,peak=0,lost=0
const fragments=quarry(),w=vec(),obj=new T.Object3D(),origin=trajectory(rupture,vec())
const seen=new Set()
for(const piece of fragments){
  assert(radiusAt(piece.launch)+1e-6>=piece.r)
  drift=Math.max(drift,Math.abs(piece.r-radiusAt(arrival(piece.r))))
}
for(let i=4710;i<=4859;i++){
  const n=samples(i/60),w0=openFraction(i/60)/60
  for(let j=0;j<n;j++){
    const t=i/60-rupture+w0*j/(n-1)
    for(const item of fragments){
      if(!flight(t,item,obj))continue
      assert(t>item.launch)
      seen.add(item)
      let low=1e5
      for(const p of item.support){
         const y=w.copy(p).applyMatrix4(obj.matrix).y
         low=Math.min(low,y)
         count++
      }
      below=Math.max(below,-low)
      const stamp=t-item.launch
      if(stamp>2*item.vy/9.81*(1+item.bounce+item.bounce**2)+.00001)lost=Math.max(lost,Math.abs(low))
      peak=Math.max(peak,low)
      scatter++
    }
  }
}
console.log('Aggregate',{seen:seen.size,count,scatter,drift,below,peak,lost,origin:origin.toArray()})
assert(seen.size>800&&drift<.000001)
assert(below<.001&&lost<.001&&peak>1200)
