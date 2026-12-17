// Resolve every 2.083ms for the joint moving, deforming contact patch.
// At the exchange seal, the nearest triangle can change to a different
// finger so using a second-order fit to the whole envelope is inadequate.
import assert from 'node:assert/strict'
import {contact} from './exchange.mjs'
import {follow,travel} from '../src/duel.js'
const at=Number(process.argv[2])
follow.delete(at);travel.delete(at)
const rows=[]
for(const f of [0,2,4,6,8,10,12,13.44]){
 const dt=f/960
 const r=contact(at,dt,true)
 assert.ok(Math.abs(r.mm-.05)<.002&&r.marker<.0001,JSON.stringify(r))
 rows.push([f,r.x,r.mm,r.local])
}
const x=rows[0][1],values=rows.map(([f,y])=>[f,+((y-x)+(f?.087:0)).toFixed(5)])
console.log(JSON.stringify({at,x,values,local:rows[0][3]}))
