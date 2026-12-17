import {T,vec} from './math.js'
import {crossing} from './crossing.js'
import {sun,light} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,25,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),city=crossing(scene,gl,cam),post=finish(gl)
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 let i=Math.floor(t),mode=['night','dusk','ruin','snow','fire'][i]||'night'
 cam.position.copy(i>=5?vec(-4500,22000,42000):vec(300,100,5000));cam.lookAt(i>=5?vec(0,10000,-18000):vec())
 cam.fov=i>=5?49:38;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 sun.clock.value=t
 light('#fdeae9','#a4b5f7','#67bbff')
 sky.frame(cam,{weather:mode==='snow'?.3:mode==='dusk'?.25:.96,heat:mode==='fire'?.74:0,twilight:mode==='dusk'?1:0})
 city.update(t,mode,[[0,0,273]])
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.34,near:25})
}}
