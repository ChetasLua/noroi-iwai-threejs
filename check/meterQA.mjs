// No renderer or images: generated sensor input with a flat ramp and
// depth seam tests the physical coordinates and feedback in isolation.
import assert from 'node:assert/strict'
import {nx,ny,W,H,readFields,record,rank,repairMap,correction} from '../src/assess.js'
import {reviewFrame} from '../print.mjs'
const cells=W*H,buf=new Uint8Array(cells*4)
for(let i=0;i<cells;i++){
 const x=i%W,y=Math.floor(i/W)
 const c=9+222*x/(W-1)+9*Math.sin(.81*y)
 buf.set([c,c*.91,c*.85,y<H/2?85:16],4*i)
}
const g={set:'bench',marks:[{x:.42,y:.36,r:.061,near:.21,priority:2.1,name:'Near landmark'}],book:false,mode:0}
const before=readFields(buf,g),risk=rank(before),spots=record(risk)
assert.equal(before.rows.length,nx*ny)
assert(before.rows.some(e=>e.name==='Near landmark'))
const after=readFields(buf,{...g,marks:[]},before)
for(const a of before.rows)assert.equal(a.name,after.rows[a.id].name)
const target={image:{data:new Uint8Array(nx*ny*4)}}
const make=()=>structuredClone(target)
const maps=[make(),make(),make()]
const {gate,gain}=correction(before,risk,g,maps)
assert(gate===1&&gain.every(x=>Number.isFinite(x)))
assert(maps.every(m=>m.needsUpdate))
const ix=12,iy=4,id=iy*nx+ix
const pick=[{a:before.rows[id],kind:8}]
after.rows[id].score[8]+=.074
repairMap(before,after,pick,[],target)
const at=(x,y,k=0)=>target.image.data[4*(y*nx+x)+k]
assert.equal(at(ix,ny-1-iy),255)
assert(at(ix,ny-1-iy-1)<255&&at(ix,ny-1-iy-1)>0)
assert.equal(at(ix,iy),0)
const other=rank(after)
const test={f:44,n:2,points:record(risk,after),review:record(other),retry:{
 edits:record(risk,after),test:record(other,before),residual:spots}}
reviewFrame(test,44)
test.retry.edits[8].pop()
assert.throws(()=>reviewFrame(test,44),/per-site/)
console.log('Meter: 576 sites; subject, vertical registration, peak, falloff, all 3 reads, truncated receipt rejection OK.')
