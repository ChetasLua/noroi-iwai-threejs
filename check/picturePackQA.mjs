import {packed} from './portraitFit.mjs'
import assert from 'node:assert/strict'
const r=packed()
console.log(r)
assert.equal(r.poses,360)
assert.equal(r.soleChecks,2880)
assert.deepEqual(r.faults,[])
for(const [k,v] of Object.entries(r.peak))assert.ok(v[0]<.002,k)
