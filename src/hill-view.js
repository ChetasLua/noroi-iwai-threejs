import {T,vec} from './math.js'
import {hill} from './hill.js'
import {sun} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,15,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),park=hill(scene,sky),post=finish(gl)
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const i=Math.floor(t),mode=['grass','road','sunset'][(i+2)%3]
 const [x,y,z,h,fov]=[[185,3300,3280,-752,33],[0,512,2330,462,26],[0,886,7460,804,29],[0,2210,1150,-830,32],[120,330,5320,91,38],[0,1320,5220,419,31]][(i+5)%6]
 cam.position.set(x,y,z);cam.lookAt(vec(0,h,0));cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 sun.clock.value=t
 sky.frame(cam,{grass:+(mode==='grass')})
 park.update(t,mode,[[0,0,273]])
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.249,near:15,outline:mode==='grass'?.12:.72})
}}
