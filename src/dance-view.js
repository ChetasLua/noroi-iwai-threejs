import {T,vec} from './math.js'
import {wolf} from './wolf.js'
import {sun,light} from './surface.js'
import {finish} from './finish.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,15,200000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const dog=wolf(scene),post=finish(gl)
scene.background=new T.Color('#3f57a3').convertLinearToSRGB()
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const angle=Math.floor(t)
 const point=[vec(0,865,3500),vec(0,950,1980),vec(2300,1286,2660),vec(3500,990,-600),vec(0,965,1180),vec(0,1160,1730),vec(923,1041,1462),vec(1941,872,-250),vec(-436,1146,1485)][angle]||vec(0,890,3060)
 cam.position.copy(point);cam.lookAt(angle===3?vec(0,870,-710):angle>=5?vec(0,943,69):vec(0,899,0));cam.updateMatrixWorld()
 sun.clock.value=t
 light('#fdeae9','#a4b5f7','#67bbff')
 dog.update(t,angle>=5?Math.min(1,t%1):1,angle>3?0:1)
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.4,near:15})
}}
