import assert from 'node:assert/strict'
import {vec,point,sat} from '../src/math.js'
import {evaluate} from '../check/stage.mjs'
import {sole} from '../src/load.js'
import {arc as roll,radius} from '../src/kneel.js'
import {up,down,hit,early,centre,tossTime,seconds} from '../src/toss.js'
import {clawStart,clawEnd} from '../src/duel.js'
import {sparks} from '../src/sheet.js'
import {knuckle} from '../src/rally.js'
import {draping} from './weave.mjs'
import {sun} from '../src/surface.js'
const fmt=v=>v.toArray().map(n=>+n.toFixed(3))
function cast(t){return evaluate(t).cast.find(x=>x.id==='sukuna')}
const feet=[0,1,1,0]
for(const [i,t] of [up,up,early,down].entries()){
 const f=feet[i]
 const here=sole(cast(t).guides[f].foot)
 const out=sole(cast(t+(i>=2?-.006:.006)).guides[f].foot)
 const [start,x,z]=sparks[i]
 assert.ok(Math.abs(t-start)<.00001&&here.distanceTo(vec(x,-855,z))<.01&&out.y>-854.97,JSON.stringify({t,f,here,out}))
 console.log(t,f,fmt(here),+(out.y+855).toFixed(6))
}
let total=0,prevTip=[],marks=0
const peak={},prev=new Map()
function high(k,v,t){if(!peak[k]||peak[k][0]<v)peak[k]=[+v.toFixed(5),+t.toFixed(6)]}
for(let j=0;j<900;j++){
 const t=hit+j/480
 sun.clock.value=t
 const {cast:actors,loc}=evaluate(t)
 for(const a of actors){
 const id=a.id[0]
 if(a.id==='sukuna'&&t>95.156){
    a.simulate(t)
    a.body.updateWorldMatrix(true,true)
    const g=a.guides[0]
    high('handBuried',-855-knuckle(g.palm.mesh).y,t)
    high('handSpan',point(g.palm.node,0,0,0).distanceTo(point(g.arm,0,0,0)),t)
    if(t<=95.61){
       const [thigh,shin]=draping(a.guides[1])
       high('kneeBuried',-855-Math.min(knuckle(thigh).y,knuckle(shin).y),t)
    }
    if(t>=clawStart&&t<=clawEnd){
       let set=g.palm.contact({gap:p=>p.y+855})
       for(let i=0;i<4;i++){
         high('tipHeight',set.gaps[i],t)
         if(prevTip[i])high('tipDrift',set.pads[i].distanceTo(prevTip[i]),t)
         else prevTip[i]=set.pads[i]
         marks++
       }
    }
 }
 total++
 for(const [i,g]of a.guides.entries()){
  const toe=sole(g.foot),dy=toe.y+855
  high('under'+id,-dy,t);high('high'+id+i,dy,t)
  const v=vec(0,-1,0).applyQuaternion(g.shin.quaternion).applyQuaternion(g.foot.quaternion.clone().invert())
  high('angle'+id+i,Math.acos(sat(v.y,-1,1))*180/Math.PI,t)
  if(dy>.0001){prev.delete(g);continue}
  const pos=point(g.foot,0,0,0)
  const axis=point(g.foot,0,0,1).sub(pos).normalize()
  const tilt=-Math.asin(axis.y)
  axis.y=0;axis.normalize()
  const mark=pos.addScaledVector(axis,146-roll(Math.max(0,tilt)));mark.y=-855
  if(prev.has(g))high('slide'+id+i,prev.get(g).distanceTo(mark),t)
  prev.set(g,mark)
 }
 }
}
console.log({total,marks,peak})
assert.equal(total,1800)
for(const [k,[v]] of Object.entries(peak)){
 if(k.startsWith('under')||k.startsWith('slide'))assert.ok(Math.abs(v)<.002,k)
 if(k.startsWith('angle'))assert.ok(v<48,k)
}
assert.ok(peak.highs0[0]>767&&peak.highs1[0]>480)
assert.ok(peak.kneeBuried[0]<-3)
assert.ok(peak.handBuried[0]<0&&peak.handSpan[0]<587)
assert.ok(marks>=196&&peak.tipHeight[0]<.37&&peak.tipDrift[0]<.001)
assert.ok(Math.abs(centre((down+up)/2)-608)<.001)
console.log('Two staggered takeoffs/landings and four-finger lock. Playback duration',down-up,'seconds versus',seconds,'physical seconds.')
