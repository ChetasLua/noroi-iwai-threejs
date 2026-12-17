// Check the continuous approach and recovery as well as five in-shutter
// poses. These are the surface triangles; not the control space spheres.
import assert from 'node:assert/strict'
import {meet,windUp} from './meet.mjs'
windUp()
const slice=[-220,-124,-64,-39,-24,-14,-9,-6,-4,-2,-1,-.5,
  ...Array.from({length:36},(_,i)=>i*.5),13.44,17.28,18,20,24,28,39,48,75,96,150]
let least=1e4,most=0,worst=0,beads=1e4,carpus=1e4,sleeve=1e4,held=0,approach=1e4
for(const k of slice){
 const extra=k%8===0||k===17||k===-1||k===20
 const v=meet(k/960,false,extra)
 assert(v.gap>.01,'unseparated hand @ '+k+' '+JSON.stringify(v))
 if(extra){
   beads=Math.min(beads,v.necklace??1e4)
   carpus=Math.min(carpus,v.carpus)
   sleeve=Math.min(sleeve,v.sleeve??1e4)
 }
 if(k>=0&&k<=17){
   held++
   assert(v.err<.001&&v.gap<.1,'lost knuckle @ '+k+' '+JSON.stringify(v))
   least=Math.min(least,v.gap)
   most=Math.max(most,v.gap)
   worst=Math.max(worst,v.err)
 }else approach=Math.min(approach,v.gap)
}
console.log({checks:slice.length,held,least,most,marker:worst,approach,beads,sleeve,carpus})
assert(beads>30&&beads<1e3&&sleeve>43&&sleeve<1e3&&carpus>54&&carpus<1e3)
