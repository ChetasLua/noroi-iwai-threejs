// node sound/mouths.mjs  (after npm ci). Per frame: every actor's mouth value and how big / front-facing the head is on screen.
import {writeFileSync} from 'node:fs'
const R=new URL('..',import.meta.url).pathname.replace(/\/$/,'')
const {evaluate}=await import(R+'/check/stage.mjs')
const body=await import(R+'/src/body.js')
const T=await import(R+'/node_modules/three/build/three.module.js')
const P=new T.Vector3(),Q=new T.Vector3(),D=new T.Vector3(),rows=[]
for(let f=0;f<7200;f++){
 const t=f/60,d=evaluate(t),cam=d.cam,seen={}
 cam.updateMatrixWorld()
 for(const a of d.cast){
  const e=a.pose
  const head=a.root;head.updateWorldMatrix(true,false)
  P.setFromMatrixPosition(head.matrixWorld);Q.copy(P).project(cam)
  const dist=P.distanceTo(cam.position),px=250/(2*dist*Math.tan(cam.fov*Math.PI/360))*1080
  D.set(0,0,1).transformDirection(head.matrixWorld);const face=D.dot(cam.position.clone().sub(P).normalize())
  seen[a.id]={m:+(e.mouth.value).toFixed(3),joy:+e.joy.value.toFixed(2),cry:+e.cry.value.toFixed(2),x:+((Q.x+1)/2).toFixed(3),y:+((1-Q.y)/2).toFixed(3),z:Q.z<1&&Q.z>-1,px:Math.round(px),face:+face.toFixed(2)}
 }
 rows.push(seen)
}
writeFileSync(new URL('./data/heads.json',import.meta.url),JSON.stringify(rows));console.log('rows',rows.length)
