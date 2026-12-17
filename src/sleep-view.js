import {T,vec,sin,cos,ease} from './math.js'
import {hill} from './hill.js'
import {sun,light} from './surface.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
import {chibi} from './chibi.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,15,250000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const sky=skyfield(gl,scene),park=hill(scene,sky),post=finish(gl),nap=chibi(scene)
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 const crowd=t>100,k=crowd?(t-112.5)/3.5:(t-6)/3
 const d=crowd?3300+1770*k:2440-1020*k,az=.34-k*.45,alt=.89+.42*k,p=vec(0,-684,25)
 cam.position.copy(p).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
 cam.lookAt(p);cam.rotateZ(-.073+.11*k);cam.near=d*.004
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 light('#ffeccb','#eedbde','#fff1af',1.,-.536,.57,.65)
 sun.clock.value=t
 sky.frame(cam,{grass:1})
 nap.update(t,crowd)
 park.update(t,'grass',nap.contacts)
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.265,near:cam.near,outline:.41,sharp:d-29,aperture:.86*(1.-ease(741,4100,d))})
}}
