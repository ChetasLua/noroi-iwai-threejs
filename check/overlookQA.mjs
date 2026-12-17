import assert from 'node:assert/strict'
import {railChecks} from './lookoutFit.mjs'
const d=railChecks()
console.dir(d,{depth:4})
assert.deepEqual(d.faults,[])
assert.equal(d.poses,360)
assert.equal(d.loaded,1800)
assert(d.pressure['rail grip'][0]<.003)
assert(d.pressure.palm[0]<1.13)
assert(d.pressure.pad[0]<1.21)
assert(d.pressure.depth[0]<2.7)
assert.equal(d.pressure.nail[0],0)
