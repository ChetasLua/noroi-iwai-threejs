import {T,vec,v,sat,sin,cos,ease} from './math.js'
import {sun} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
import {character} from './body.js'
import {prison} from './prison.js'
import {sequence} from './sequence.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,15,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),cube=prison(scene),actor=character(scene,'gojo'),post=finish(gl)
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const mix={bloom:.295}
 sun.clock.value=t
 sequence(t,{cam,crew:{cube},mix,street(){},actor(id,center,limbs,emotion,options){
  actor.poseAt({center,limbs,emotion,time:t,...options});return actor
 },lens(p,d,az,alt,roll){
  p=v(p)
  cam.position.copy(p).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
  cam.lookAt(p);cam.rotateZ(roll);cam.near=sat(d*.004,1.4,38)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  mix.near=cam.near;mix.sharp=d-29;mix.aperture=.86*(1.-ease(741,4100,d))
 }})
 actor.simulate(t)
 sky.frame(cam,{weather:1,heat:.03,floor:-856})
 post.begin();gl.render(scene,cam);post.print(t,mix)
}}
