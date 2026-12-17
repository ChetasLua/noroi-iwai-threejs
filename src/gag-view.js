import {T,vec,ease} from './math.js'
import {sun,light} from './surface.js'
import {face} from './face.js'
import {prank} from './yuji.js'
import {finish} from './finish.js'
const gl=new T.WebGLRenderer({preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(25,16/9,1,33000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('shader: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const hero=face(scene,'yuji'),gag=prank(hero.root),post=finish(gl)
scene.background=new T.Color(.8,.64,.44)
window.film={gl,resize(w){gl.setSize(w,w*9/16);post.resize(w,w*9/16);return gl.domElement},draw(t){
 cam.position.set(122,4,302);cam.lookAt(vec(8,-17,44));cam.updateMatrixWorld()
 sun.clock.value=t;light('#fff6e2','#efd1de','#fff5df')
 hero.express({joy:.53,shut:.07,x:1.23,mouth:.19})
 gag.update(t,ease(12,12.68,t)*ease(15,14.61,t))
 post.begin();gl.render(scene,cam);post.print(t,{bloom:.21})
}}
