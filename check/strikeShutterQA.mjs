// Include all physically exposed shutter instants of each seal, whether
// the music cue is on a 60 Hz boundary or exactly half a frame away.
import assert from 'node:assert/strict'
import {A,B,contact} from './exchange.mjs'
import {samples} from '../src/shutter.js'
const beats=process.argv.slice(2).map(Number)
const all=[]
for(const [at,,kind,answer] of [...A,...B]){
 if(answer==='slip'||beats.length&&!beats.includes(at))continue
 const f=Math.ceil(at*60),n=samples(f/60),rows=[]
 for(let k=0;k<n;k++){
   const t=f/60+.25*k/(60*(n-1))-at
   const probe=contact(at,t,false,false,false)
   const {mm,type,marker,P,Q}=probe
   assert.ok(type!=='intersect'&&mm>.002&&mm<.75&&marker<.001&&Math.hypot(P[0]-Q[0],P[1]-Q[1])<2.25,JSON.stringify(probe))
   rows.push(mm)
 }
 const out={f,at,kind,answer,gaps:rows}
 all.push(out);console.log(JSON.stringify(out))
}
if(!beats.length)assert.equal(all.length,14)
console.log('First exposed surfaces: passed '+all.length+' scored beats, '+all.reduce((a,b)=>a+b.gaps.length,0)+' discrete samples, distance mm')
