// Probe the transitions *between* the 60 Hz pictures. The fastest
// contacts can change which facet is loaded in under a millisecond.
import assert from 'node:assert/strict'
import {contact,A,B} from './exchange.mjs'
import {seats} from '../src/duel.js'
const filter=process.argv.slice(2).map(Number),errors=[]
let tested=0,locks=0,props=0
for(const [t,side,move,type] of [...A,...B]){
 if(type==='slip'||filter.length&&!filter.includes(t))continue
 const seat=seats.get(t),clipped=[]
 let peak=0,worst=0,depth=Infinity,minAt=0,worstAt=0
 for(let tick=-32;tick<=92;tick++){
    const dt=tick/4000
    const q=contact(t,dt)
    tested++
    if(q.mm<depth){depth=q.mm;minAt=tick/4}
    if(q.type==='intersect'||q.mm<=0)clipped.push(tick/4)
    if(tick>=0&&tick<=56){
       const [x,y]=q.P,[u,v]=q.Q
       if(q.mm>worst){worst=q.mm;worstAt=tick/4}
       peak=Math.max(peak,Math.hypot(u-x,v-y))
       assert(q.marker<.001)
       locks++
    }
    assert(Math.abs(seats.get(t)-seat)<1e-6,'Offset varies when probed again '+t)
 }
 const result={t,move,type,depth,minAt,worst,worstAt,peak:+peak.toFixed(3),clipped}
 console.log(JSON.stringify(result))
 if(clipped.length||worst>=.75||peak>=2.25)errors.push(t)
 props++
}
console.log({tested,locks,props,errors})
assert(!errors.length,'Inspect lock or release at '+errors.join(' / '))
