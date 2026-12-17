import assert from 'node:assert/strict'
import {evaluate} from './stage.mjs'
import {survey} from '../src/load.js'
import {vec} from '../src/math.js'
import {coatSheet} from './coatsheet.mjs'
const sheet=coatSheet(evaluate(57).cast[0])
const plant=[null,null],lo=[null,null],v=vec()
let slide=0,stance=0,cross=0,wrist=0,movement=0,reach=0,closest=Infinity,maxPad=0,heel=0,inside=Infinity,foreMin=Infinity
let samples=0
for(let i=0;i<270;i++){
 const t=57+i/120,{cast:[a],cam}=evaluate(t)
 const m=survey(a,cam)
 reach=Math.max(reach,m.err)
 for(const [j,k] of m.limbs.entries()){
  cross=Math.max(cross,-k.gap)
  if(a.walk.marks[j].plant){
    plant[j]??=k.shoe.clone()
    stance++
    slide=Math.max(slide,k.shoe.distanceTo(plant[j]),Math.abs(k.gap))
  }else plant[j]=null
  const q=a.guides[j].palm.node.quaternion
  if(lo[j])movement=Math.max(movement,lo[j].angleTo(q)*180/Math.PI)
  lo[j]=q.clone()
 }
 const {palm,fore}=a.guides[0]
 const inward=vec(0,1,0).applyQuaternion(palm.node.quaternion)
 wrist=Math.max(wrist,inward.angleTo(palm.node.position.clone().sub(fore.position))*180/Math.PI)
 const c=palm.contact(sheet.world())
 closest=Math.min(closest,c.palmGap,...c.gaps)
 maxPad=Math.max(maxPad,...c.gaps)
 heel=Math.max(heel,c.palmGap)
 for(const n of [palm.mesh,fore.children[0]]){
    const p=n.geometry.attributes.position
    let r=Infinity
    for(let j=0;j<p.count;j++)r=Math.min(r,sheet.gap(v.fromBufferAttribute(p,j).applyMatrix4(n.matrixWorld)))
    if(n===palm.mesh)inside=Math.min(inside,r)
    else foreMin=Math.min(foreMin,r)
 }
 samples++
}
console.log('Injured walk:',{samples,stance,slide,cross,reach,wrist,movement,closest,maxPad,heel,inside,foreMin})
assert(stance>275&&slide<.001&&cross<.001&&reach<.001)
assert(wrist<40&&movement<2&&closest>=0&&maxPad<.58&&heel<.36&&inside>=0&&foreMin>0)
