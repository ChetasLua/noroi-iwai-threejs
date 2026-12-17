// One instant at a time. Unlike the centreline test this one reads the
// transformed triangles of the contact pair. Keep the separate 2430
// signed test for the special case of a completely enclosed finger.
import assert from 'node:assert/strict'
import {A,B,contact} from './exchange.mjs'
const singles=process.argv.slice(2).map(Number)
const moments=[-1/120,0,1/240,1/120,.0125,.014,.021]
const rows=[]
for(const [at,,kind,response] of [...A,...B]){
 if(response==='slip'||singles.length&&!singles.includes(at))continue
 let range=[],dpi=0,side=Infinity
 for(const t of moments){
   const result=contact(at,t,false,false,t===0)
   const {P,Q,mm,marker,type}=result
   if(t===0)side=Math.min(...Object.values(result.others))
   range.push(mm)
   if(t>=0&&t<=.014){
     dpi=Math.max(dpi,Math.hypot(P[0]-Q[0],P[1]-Q[1]))
     assert.ok(marker<.001,JSON.stringify(result))
   }
   assert.ok(type!=='intersect'&&mm>0,JSON.stringify(result))
 }
 const lock=range.slice(1,-1)
 const row={at,kind,response,range,dpi:+dpi.toFixed(4),side}
 console.log(JSON.stringify(row))
 assert.ok(lock[0]<.18&&Math.max(...lock)<.75&&dpi<2.25&&side>0,'Non-physical surface lock '+at)
 rows.push(row)
}
if(!singles.length)assert.equal(rows.length,14)
console.log(rows.length,'cues,',rows.length*moments.length,'posed pairs; gap list in mm at',moments.map(t=>(t*1000).toFixed(3)).join(' / '),'ms')
