import {T,vec} from './math.js'
import {temple} from './temple.js'
import {sun,light} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(41,16/9,23,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),shrine=temple(scene),post=finish(gl)
window.film={gl,scene,cam,shrine,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const [x,y,z,w,h,fov,r]=[[0,500,6000,0,990,41,1],[880,432,5180,0,840,42,1],[-810,180,4520,0,522,30,1],[0,750,6000,0,514,41,.55],[0,500,6000,0,990,41,0],[0,1916,6000,0,1460,43,1],[0,500,6000,0,990,41,.83]][Math.floor(t)%7]
 cam.position.set(x,y,z);cam.lookAt(vec(w,h,0));cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 sun.clock.value=t;light('#ffe9d6','#e68693','#ff1a30')
 sky.frame(cam,{weather:1,heat:1,floor:-855})
 shrine.update(t,r)
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.34,near:23,outline:.53})
}}
