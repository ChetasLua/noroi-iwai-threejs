import './bakeSteps.mjs'
import {rainstep,capacity} from '../src/rainstep.js'
import {backwash} from '../src/sheet.js'
import {T} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {sole} from '../src/load.js'
import assert from 'node:assert/strict'
// Check the printed centre against a second evaluation of the outsole
// at the cue and a guard check a few milliseconds into flight.
const pool=backwash(new T.Scene())
let record=0,frame,active=0,peak=0,spray=0
for(const [t,x,z,power,v,r,boot,leave] of rainstep){
 const get=t=>sole(evaluate(t).cast.find(a=>a.id[0]===boot[0]).guides[+boot[1]].foot)
 const p=get(t),err=Math.hypot(p.y+855,p.x-x,p.z-z)
 if(err>record){frame=t*60;record=err}
 const air=get(t+(leave?.011:-.011))
 assert.ok(air.y>p.y+.003,'Crown in air or not moving at '+t+' '+boot)
 const [count]=pool.run(t+.054)
 assert.ok(count>0)
 active=Math.max(active,rainstep.filter(([s])=>s<=t&&s>=t-.66).length)
 peak=Math.max(peak,count)
 spray+=count
}
console.log({marks:rainstep.length,frame,record,active,peak,spray})
assert.ok(record<.003)
assert.equal(capacity,active)
assert.ok(!pool.run(62)[0]&&!pool.root.visible)
