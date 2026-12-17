// Numeric-only. No renderer, image files, or GPU. node check/haunchQA.mjs
import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {arch} from '../src/challenge.js'
import {wheel} from '../src/wheel.js'
import {haunchData} from '../src/haunch.js'

const giant=wheel(new T.Scene()),{sides,sash,belt0,waist}=haunchData.get(giant.actor)
const pose=t=>{giant.play(t,arch(t));giant.actor.updateWorldMatrix(true,true)}
const delta=(a,b)=>a.distanceTo(b),at=(p,i)=>vec().fromBufferAttribute(p,i)
const wraps=sides.flatMap(l=>l.bands.map(b=>b.wrap).filter(Boolean))
const pieces=[waist,...wraps,...sides.flatMap(({cloth,shin,silk})=>[cloth,shin,silk])]
const inspect=()=>pieces.flatMap(m=>[m.p.array.slice(),m.n.array.slice()])
const initial=inspect(),v=vec(),u=vec(),w=vec(),cross=vec()
const stats={samples:0,linkError:0,footError:0,topError:0,wrapError:0,seamError:0,shinBaseError:0,
 minTailGap:1e6,nearSamples:0,minArea:1e6,maxKneeStep:0,maxSilkStep:0,maxKneeStroke:0,
 downAt5127:0,peakDrop:0,stepHz:120}
const details={}
function peak(k,val,t){
 if(val>stats[k]){stats[k]=val;details[k]=t}
}
function low(k,val,t){
 if(val<stats[k]){stats[k]=val;details[k]=t}
}

// Independent camera-space analogue: compare silk samples to the actual
// projected triangles of the nearer trouser leg, not the collision proxy.
function clearance({cloth,silk,panel},t){
 const r=cloth.p.array,c=cloth.cols,bins=Array.from({length:128},()=>[])
 const bin=y=>Math.max(0,Math.min(127,Math.floor((y+3700)/22)))
 function add(i,j,k){
  const a=r[i+1],b=r[j+1],d=r[k+1],lo=bin(Math.min(a,b,d)),hi=bin(Math.max(a,b,d))
  for(let y=lo;y<=hi;y++)bins[y].push(i,j,k)
 }
 for(let i=0;i<cloth.p.count-c;i++){
  if((i+1)%c===0)continue
  const j=i*3,k=j+c*3
  add(j,j+3,k);add(j+3,k+3,k)
 }
 function test(p){
  const {x,y,z}=p,list=bins[bin(y)]
  let high=-1e6
  for(let j=0;j<list.length;j+=3){
   const a=list[j],b=list[j+1],d=list[j+2],ax=r[a],bx=r[b],dx=r[d]
   if(x<Math.min(ax,bx,dx)||x>Math.max(ax,bx,dx))continue
   const ay=r[a+1],by=r[b+1],dy=r[d+1],det=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy)
   if(Math.abs(det)<1e-8)continue
   const s=((by-dy)*(x-dx)+(dx-bx)*(y-dy))/det
   const q=((dy-ay)*(x-dx)+(ax-dx)*(y-dy))/det
   if(s<0||q<0||s+q>1)continue
   high=Math.max(high,s*r[a+2]+q*r[b+2]+(1-q-s)*r[d+2])
  }
  if(high>-1e5){
   stats.nearSamples++
   low('minTailGap',z-high,t)
  }
 }
 for(let i=0;i<silk.p.count;i++){
  const h=1-silk.uv.getY(i)
  if(h<.175)continue // pinned root sits under the belt
  test(v.fromBufferAttribute(silk.p,i).applyQuaternion(panel.quaternion).add(panel.position))
  if(i>=silk.cols&&i%silk.cols){
   v.fromBufferAttribute(silk.p,i-1).lerp(u.fromBufferAttribute(silk.p,i-silk.cols),.5)
   test(v.applyQuaternion(panel.quaternion).add(panel.position))
  }
 }
}
function topology(m,closed,t){
 const {p,n,cols}=m
 for(let j=0;j<p.count;j++){
  v.fromBufferAttribute(p,j);w.fromBufferAttribute(n,j)
  assert(Number.isFinite(v.lengthSq()+w.lengthSq())&&Math.abs(1-w.lengthSq())<1e-5)
  if(j%cols===0){
   if(closed){
    peak('seamError',v.distanceTo(u.fromBufferAttribute(p,j+cols-1)),t)
    assert(w.distanceTo(u.fromBufferAttribute(n,j+cols-1))<1e-5)
   }
   continue
  }
  if(j>=cols){
   u.fromBufferAttribute(p,j-1).sub(v);w.fromBufferAttribute(p,j-cols).sub(v)
   low('minArea',.5*cross.crossVectors(u,w).length(),t)
  }
  if(j+cols<p.count){
   u.fromBufferAttribute(p,j-1);v.sub(u);w.fromBufferAttribute(p,j+cols-1).sub(u)
   low('minArea',.5*cross.crossVectors(v,w).length(),t)
  }
 }
}

const earlier=[null,null]
for(let n=10148;n<=10440;n++){
 const t=n/stats.stepHz
 pose(t);stats.samples++
 if(t<=84.572){assert.deepEqual(inspect(),initial);continue}
 topology(waist,true,t)
 for(const wrap of wraps)topology(wrap,true,t)
 const drop=belt0.y-sash.position.y
 peak('peakDrop',drop,t)
 if(n===10254)stats.downAt5127=drop
 for(const [i,l] of sides.entries()){
  const {s,z,L,M,hip,knee,k0,ankle,bands,cloth,shin,silk,panel}=l
  peak('linkError',Math.max(Math.abs(L-delta(hip,knee)),Math.abs(M-delta(ankle,knee))),t)
  peak('footError',delta(point(giant.actor,s*661,-3770,z),point(giant.soles[i],0,0,0)),t)
  assert(Math.abs(giant.soles[i].rotation.y-.38)<1e-8)
  peak('maxKneeStroke',delta(knee,k0),t)
  for(const {o,x,q} of bands){
   peak('wrapError',delta(o.position,v.copy(x).sub(ankle).applyQuaternion(l.lower).add(ankle)),t)
   assert(o.quaternion.angleTo(l.lower.clone().multiply(q))<1e-6)
  }
  for(let j=0;j<shin.cols;j++){
   peak('shinBaseError',delta(at(shin.p,j),at(shin.rest,j)),t)
  }
  if(t>=84.843){
   for(let j=cloth.p.count-cloth.cols;j<cloth.p.count;j++){
    const a=at(cloth.rest,j),b=at(cloth.p,j)
    a.x*=s;b.x*=s
    a.sub(belt0).applyQuaternion(sash.quaternion).add(sash.position)
    peak('topError',delta(a,b),t)
   }
   if(n%6===0||Math.abs(t-85.45)<.0001)clearance(l,t)
  }
  const tail=at(silk.p,9).applyQuaternion(panel.quaternion).add(panel.position)
  if(earlier[i]){
   peak('maxKneeStep',delta(earlier[i].knee,knee),t)
   peak('maxSilkStep',delta(earlier[i].tail,tail),t)
  }
  earlier[i]={knee:knee.clone(),tail}
  for(const m of [cloth,shin,silk])topology(m,m!==silk,t)
 }
}
pose(85.45);const observed=inspect()
pose(86.102);pose(84.572);assert.deepEqual(inspect(),initial)
pose(85.45);assert.deepEqual(inspect(),observed)
console.log(stats,details)
for(const k of ['linkError','footError','seamError','wrapError','shinBaseError','topError'])assert(stats[k]<.001,k)
assert(stats.minArea>0&&stats.minTailGap>0&&stats.nearSamples>1000)
assert(stats.maxKneeStroke>420&&stats.maxKneeStep<50&&stats.maxSilkStep<90)
assert(stats.downAt5127>50&&stats.peakDrop>250)
