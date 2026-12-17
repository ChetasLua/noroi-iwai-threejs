// Don't accept a well-seated scored fist if a different pair of hands
// passes through itself first. Includes the re-chambers either side.
import assert from 'node:assert/strict'
import {crossTest} from './passing.mjs'
for(const [start,end] of [[2340,2700],[2820,2880],[5400,5667],[5848,5940]]){
 const {prints,count,minima,events,issue}=crossTest(start,end)
 assert.equal(prints,(end-start)*5)
 assert.equal(count,prints*36)
 assert.deepEqual(issue,{})
 console.log('Both palms, forearms and boots',start,end-1,prints,'poses',count,'checks')
 for(const [pair,value] of Object.entries(minima)){
   if(value<1)console.log('  '+pair,value,'mm at',events[pair])
 }
}
