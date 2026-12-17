import {turnTest} from './shinRoom.mjs'
import assert from 'node:assert/strict'
// Sample all temporal slots plus the middle and trailing three-quarter turn.
let poses=0,checks=0,narrow=0
const violations=[]
for(const [lo,hi] of [[2340,2700],[2820,2880],[5400,5667],[5848,5940]]){
 const r=turnTest(lo,hi,[0,.0625,.125,.1875,.25,.5,.75])
 console.log(JSON.stringify({lo,hi,...r}))
 if(Object.keys(r.violations).length)violations.push([lo,r.violations])
 poses+=r.poses;checks+=r.checks;narrow+=r.narrow
}
console.log({poses,checks,narrow})
assert.equal(poses*36,checks)
assert.deepEqual(violations,[])
