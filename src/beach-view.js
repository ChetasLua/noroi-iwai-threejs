import {T,vec,sat,sin,cos} from './math.js'
import {sun} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
import {sequence} from './sequence.js'
import {beach} from './beach.js'
import {character} from './body.js'
import {kata} from './kata.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,15,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),crew={beach:beach(scene)},post=finish(gl),n=character(scene,'nanami')
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const mix={},weather={},air={},wing={fly(){}}
 function actor(id,center,pose,emotion,options){
  n.poseAt({center,limbs:kata[pose],hands:[4,4],...options,time:t,emotion});return n
 }
 function lens(p,d,az,alt,roll){
  if(!p.isVector3)p=vec(...p)
  cam.position.copy(p).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
  cam.lookAt(p);cam.rotateZ(roll)
  cam.near=sat(d*.004,1.4,38);cam.fov=27;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  mix.near=cam.near;mix.sharp=d-29;mix.aperture=.86*(1-sat((d-741)/3359))
 }
 sun.clock.value=t;sun.dust.value=0
 sequence(t,{actor,crew,lens,cam,mix,weather,air,wing})
 n.simulate(t)
 sky.frame(cam,weather)
 post.begin();gl.render(scene,cam);post.print(t,mix)
}}
