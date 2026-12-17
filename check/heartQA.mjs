// Registers the knuckles against the loaded surface of the breast
// pocket including the raised placket and all five metal fasteners.
import {strict as assert} from 'node:assert'
import {evaluate} from './stage.mjs'
import {jacket} from './wardrobe.mjs'
import {skin,meshGap} from './tangency.mjs'
import {sun} from '../src/surface.js'
import {openFraction,crossesCut,samples} from '../src/shutter.js'
let count=0,seated=0,deep=0
const near={},far={}
function test(name,gap,f,hold=false){
 assert(Number.isFinite(gap))
 if(!(name in near)||gap<near[name][0])near[name]=[gap,f]
 if(hold&&(!(name in far)||gap>far[name][0]))far[name]=[gap,f]
}
for(let i=4002;i<=4241;i++){
 const t=i/60,n=samples(t),end=openFraction(t)
 for(let j=0;j<n;j++){
   const f=i+end*j/(n-1)
   if(j&&crossesCut(t,f/60))continue
   sun.clock.value=f/60
   const a=evaluate(f/60).cast[0]
   a.simulate(f/60);a.body.updateWorldMatrix(true,true)
   const palm=a.guides[1].palm
   const h=skin(palm.mesh)
   let rail
   a.chest.traverse(o=>{
      if(o.geometry?.attributes.position.count===7812)rail=o.parent
   })
   const studs=rail.children.slice(2,7).flatMap(x=>x.children)
   assert.equal(studs.length,15)
   const hold=f>=4035&&f<=4210
   test('knuckle',meshGap(h,skin(jacket(a))).gap,f,hold)
   test('placket',meshGap(h,skin(jacket(a,552))).gap,f)
   test('stud',meshGap(h,skin(...studs)).gap,f)
   count++;if(hold)seated++
   deep=Math.max(deep,a.chest.userData.graspAmount.value)
 }
}
console.log({count,seated,near,far,deep})
assert(count>465&&seated>340)
assert(near.knuckle[0]>.002&&far.knuckle[0]<.57)
assert(near.placket[0]>7&&near.stud[0]>9)
assert(deep>1.04&&deep<1.08)
