// Independently intersect all six bare hands with the actual outside
// shell of their own turned cuffs, including their inside-facing rims.
// The rear lining intentionally encloses the buried end of a wrist.
import assert from 'node:assert/strict'
import {evaluate} from './stage.mjs'
import {T,vec} from '../src/math.js'
import {layer} from './exterior.mjs'
import {crossesCut,samples,openFraction} from '../src/shutter.js'

const [a='6120',b='6390',step='1']=process.argv.slice(2)
const history=new Map(),last=new Map(),above=vec(),below=vec(),xform=new T.Matrix4()
let samplesN=0,i=0,hits=0,frames=0,buried=Infinity,span=Infinity,speed=0,peak=0,base=Infinity
const overlaps=[]
for(let f=+a;f<+b;f+=+step){
  const t=f/60,width=openFraction(t)
  const n=crossesCut(t,t+width/60)?1:samples(t)
  frames++
  for(let s=0;s<n;s++){
    const time=t+width*(s/Math.max(1,n-1))/60
    const d=evaluate(time)
    for(const actor of d.cast)actor.simulate(time)
    d.scene.updateMatrixWorld(true)
    samplesN++
    for(const actor of d.cast){
      for(const [j,g] of actor.guides.entries()){
        const key=actor.id+j,h=g.palm.mesh,c=g.fore.children[1],button=g.fore.children[3]
        assert.equal(c.geometry.attributes.position.count,405)
        const pull=g.fore.userData.pull,shift=-c.position.y
        assert(pull===shift&&Math.abs(button.position.y-283+shift)<1e-4)
        assert(pull===h.material.uniforms.wristPull.value)
        if(!s){
          if(last.has(key))speed=Math.max(speed,Math.abs(pull-last.get(key)))
          last.set(key,pull)
        }
        peak=Math.max(peak,pull);base=Math.min(base,pull)
        assert(h.material.uniforms.wristMap.value.equals(new T.Matrix3().getNormalMatrix(h.matrixWorld)))
        const name=key+'@'+f+'.'+s
        let count=0,coord
        layer('cuff',c).touch(layer('palm',h),q=>{
           if(!count++)coord=d.loc(q).map(v=>2*v)
        })
        if(count){overlaps.push([name,count,coord]);hits+=count}
        const {position:p,tag}=h.geometry.attributes
        if(!history.has(key)){
          let idx=[]
          for(let k=0;k<p.count;k++)if(tag.getW(k)===0&&tag.getY(k)===-32)idx.push(k)
          assert.equal(idx.length,72)
          history.set(key,idx)
        }
        xform.copy(g.fore.matrixWorld).invert().multiply(h.matrixWorld)
        for(const k of history.get(key)){
          below.fromBufferAttribute(p,k).applyMatrix4(xform)
          buried=Math.min(buried,273-pull-below.y)
          for(let r=1;r<=3;r++){
            above.fromBufferAttribute(p,k+r*72).applyMatrix4(xform)
            span=Math.min(span,above.y-below.y)
            below.copy(above)
          }
        }
        i++
      }
    }
  }
}
console.log({frames,samplesN,cuffs:i,hits,buried,span,pull:[base,peak],speed})
if(overlaps.length)console.log('rim collisions',overlaps.length,overlaps.slice(0,8))
assert.equal(history.size,6)
assert(buried>7)
assert(span>2)
assert.equal(hits,0)

