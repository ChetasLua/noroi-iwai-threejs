// The same sky, sand, actor and palm trees as the film. Each lens sees a
// different probe. Regenerate both at shutter time including the near hand.
import {T,vec,ease} from './math.js'
export function silver(gl,scene,sky){
 let probes
 return function reflections(t,n,cam,weather){
  const lenses=n.glasses.children.filter(x=>x.isGroup)
  const {uniforms:u}=lenses[0].children.find(x=>x.material?.uniforms?.returnA).material
  const active=n.glasses.visible&&t>60.342&&t<63
  u.reflective.value=active?ease(60.342,60.567,t):0
  if(!active)return
  if(!probes){
    probes=[0,1].map(i=>{
      const map=new T.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter})
      return new T.CubeCamera(.84,250000,map)
    })
  }
  const before=scene.onBeforeRender
  scene.onBeforeRender=(renderer,world,eye)=>sky.frame(eye,weather)
  try{
    n.glasses.visible=false
    for(let i=0;i<2;i++){
      const probe=probes[i]
      lenses[i].getWorldPosition(probe.position)
      probe.update(gl,scene)
    }
  }finally{
    scene.onBeforeRender=before
    sky.frame(cam,weather)
    n.glasses.visible=true
  }
  u.returnA.value=probes[0].renderTarget.texture
  u.returnB.value=probes[1].renderTarget.texture
  u.pivotA.value.copy(probes[0].position)
 }
}
