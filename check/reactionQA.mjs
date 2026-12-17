import {blocking} from './wingspan.mjs'
import assert from 'node:assert/strict'
const x=blocking(720,900,1,true)
console.dir(x,{depth:5})
assert.deepEqual(x.faults,[])
assert(x.poses>=350&&x.drift<.01&&x.footErr<.01)
