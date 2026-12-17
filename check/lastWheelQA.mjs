import assert from 'node:assert/strict'
import {T,vec,point,lerp} from '../src/math.js'
import {arch,archLocal} from '../src/challenge.js'
import {wheel} from '../src/wheel.js'
import {shedding} from '../src/lastWheel.js'
import {starFall} from '../src/dawn.js'
const scene=new T.Scene(),figure=wheel(scene)
const dust=shedding(scene),rays=starFall(scene)
const opts={checks:0,released:0,mats:figure.breach.materials.size,rim:0,peak:0,worst:0,anchor:0}
figure.actor.traverse(o=>{
 if(o.isMesh&&!o.isInstancedMesh&&o.visible&&!figure.breach.materials.has(o.material))
    assert(!o.parent.visible||o.material.transparent,'Unbound visible mesh '+o.name)
})
const view=vec(-3187,576,890)
let lens
for(let f=5096;f<5220;f++)for(let i=0;i<5;i++){
  const t=f/60+i/960
  const settings=arch(t)
  figure.play(t,settings)
  const pose=archLocal(t,settings)
  const p=[161.43194,-643.55946,406.02747]
  const q=pose(vec(...p))
  figure.breach.point.copy(q)
  const test=point(figure.rib,...p)
  opts.anchor=Math.max(opts.anchor,test.distanceTo(q))
  if(t>=85.8){
     const d=dust.evaluate(t,figure)
     if(!opts.checks){
        assert.equal(d.detached,0)
        opts.area=d.area;opts.meshes=d.meshes
     }
     assert(d.detached>=opts.released)
     opts.released=d.detached;opts.checks++
     opts.peak=Math.max(opts.peak,d.live)
     if(i===0&&f%6===0)for(const {stamp,spot,load} of d.list){
        assert(Number.isFinite(spot.lengthSq()))
        if(Number.isFinite(stamp)){
           assert(stamp<=t+1e-8)
           opts.worst=Math.max(opts.worst,Math.abs(load))
        }
     }
     if(t>=86.014){
       const aim=rays.release(t,view,figure)
       if(t>=86.087){
         lens??=aim.clone()
         assert(lens.distanceTo(aim)<.001)
       }
       const geom=rays.children[0].geometry.attributes.position
       for(let i=0;i<geom.count;i+=23){
         const sum=geom.getX(i)+geom.getY(i)+geom.getZ(i)
         assert(Number.isFinite(sum))
         opts.rim++
       }
     }
  }
}
console.log(opts)
assert(opts.anchor<.001&&opts.released===3912&&opts.peak>1800&&opts.worst<350)
