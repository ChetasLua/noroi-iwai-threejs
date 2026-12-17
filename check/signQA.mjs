import assert from 'node:assert/strict'
import {report} from './signProbe.mjs'
const r=report()
console.log(r)
assert.equal(r.poses,360)
assert.equal(r.tests,12600)
assert.ok(r.peaks.ear[0]>30)
assert.deepEqual(r.faults,[])
