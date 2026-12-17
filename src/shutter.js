import * as T from 'three'

// Boundaries are in score seconds, including the non-integer shot changes.
// The renderer won't cross a cut within an exposure; no history buffers,
// time-remapped frames, interpolated video or optical-flow estimates.
export const cuts=[3,4.5,5.25,6,9,12,13.48,14.165,15,17.04,18,18.846,19.623,21,24,27,28.5,
 30,31.38,32.484,33,36,37.75,38.633,39,39.6,45,46.375,47,48,49.23,51,52.165,54,55.095,55.917,
 57,59.25,60.366,61.82,63,66,68.228,70.094,71.47,72,73.417,75,78,81,82.64,83.57,84.93,
 87,88.948,90,94.45,96,96.711,97.458,99,100.64,102,103.483,104.702,106.5,109.5,112.5,116,120]
export const crossesCut=(t,end)=>cuts.some(c=>t<c&&end+1e-10>=c)

// Fast tracks use a narrow 90° shutter sampled five times, with more
// weight near mid-exposure. The short wings avoid the two clear silhouettes
// produced by broad, equal-weight two-sample shutters on a fast fist.
export function samples(t){
 // The hand sweeps in from nearer than the focus plane. Its projected
 // contour covers hundreds of pixels, even though the wrist is on tempo.
 if(t>=13.112&&t<13.267)return 13
 const rapid=(t>=12.974&&t<13.48)||(t>=33 && t<48)||(t>=49.23&&t<54)||(t>=54.916&&t<56.66)||(t>=60.366&&t<66)
   ||(t>=69.716&&t<72)||(t>=78&&t<87)||(t>=90&&t<99)
 return rapid?5:2
}
export const openFraction=t=>{
 if(t>=61.82&&t<66)return .152
 if(t>13.078&&t<13.316){
   const c=T.MathUtils.smoothstep(t,13.078,13.147)*(1.-T.MathUtils.smoothstep(t,13.192,13.316))
   return .25+.069*c
 }
 // The camera passes through held rain. Thin, near glints travel more
 // quickly than the face, so give the rising arc a real five-tap trail.
 if(t>69.716&&t<72){
   const k=T.MathUtils.smoothstep(t,69.721,70.12)*(1.-T.MathUtils.smoothstep(t,70.26,70.68))
   return .25+.192*k
 }
 // Ease from 90 degrees into a 41-degree sports shutter as the face
 // whips across lens. Still sample five points; no repeated frames.
 if(t>41.537&&t<41.978){
    const k=T.MathUtils.smoothstep(t,41.537,41.699)*(1-T.MathUtils.smoothstep(t,41.857,41.978))
    return .25-.136*k
 }
 return samples(t)>=5?.25:.168
}
// Cinema exposure used by the renderer: twice
// the open time of the rig model above (about 120-180 degrees instead of
// 60-90) with 5 or 13 weighted taps, so fast action reads as motion blur
// instead of strobing. The rig checks keep sampling the instants above; every
// one of them lies inside this wider window, which starts at the same time.
export const exposureSamples=t=>samples(t)===2?5:13
export const exposureOpen=t=>Math.min(.9,2*openFraction(t))
export function shutter(gl,draw){
 const camera=new T.Camera(),dim=new T.Vector2()
 const exposures=Array.from({length:13},()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}))
 const passes={}
 for(const n of [2,5,13]){
   const weights=n===5?[.072,.214,.428,.214,.072]:n===2?[.6,.4]:
     Array.from({length:n},(_,j)=>Math.exp(-1.83*((2*j/(n-1)-1)**2)))
   const sumW=weights.reduce((s,e)=>s+e,0)
   for(let i=0;i<n;i++)weights[i]/=sumW
   const uniforms={}
   let declarations='varying vec2 st;',sum=''
   for(let i=0;i<n;i++){
     uniforms['p'+i]={value:exposures[i].texture}
     declarations+='uniform sampler2D p'+i+';'
     sum+='vec3 c'+i+'=texture2D(p'+i+',st).rgb; light+='+weights[i]+'*c'+i+'*c'+i+';'
   }
   const blend=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position,1.);}',
    fragmentShader:declarations+'void main(){vec3 light=vec3(0.);'+sum+' gl_FragColor=vec4(sqrt(light),1.);}'
   }))
   blend.frustumCulled=false;passes[n]=blend
 }
 return (t,dt,target=null,first=draw)=>{
   const n=exposureSamples(t),span=exposureOpen(t)*dt
   if(!dt||crossesCut(t,t+span)){first(t,target);return 1}
   gl.getDrawingBufferSize(dim)
   for(let i=0;i<n;i++){
     exposures[i].setSize(dim.x,dim.y)
     const frame=i===0?first:draw
     frame(t+span*i/(n-1),exposures[i])
   }
   gl.setRenderTarget(target);gl.render(passes[n],camera);return n
 }
}
