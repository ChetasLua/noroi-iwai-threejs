// Shibuya • drops are keyed to the street, not the lens. The crossing imports
// the same clock for the meniscus in its mirror shader. Units here: metres
// until the last transform; the director's group and camera are in mm.
import {T,add,data} from '../math.js'

export const active=(t,{place,street,weather})=>street==='night'||street==='dusk'

// xy = landing point within a cell, z = seconds since contact (negative on
// approach), w = interval. The next drop changes its aim between flights.
export const rainClock=`
const float dropPitch=1.27;
float rainSeed(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1099,.0973));
 a+=dot(a,a.yxz+33.33);
 return fract((a.x+a.y)*a.z);
}
vec4 impact(vec2 key,float t,float nextDrop){
 float period=1.09+.52*rainSeed(key+39.);
 float phase=t/period+rainSeed(key-13.);
 float i=floor(phase)+nextDrop;
 vec2 pick=key+vec2(13.,-23.)*i;
 vec2 origin=.285+.43*vec2(rainSeed(pick+5.),rainSeed(pick-8.));
 return vec4(origin,(phase-i)*period,period);
}`

// Only the airborne veil and tiny recoil beads belong to this beauty pass.
// Buildings, lamps, moving traffic and the water surface live in crossing.js.
export function create(root,cam){
 const g=new T.InstancedBufferGeometry(),cells=[]
 for(let z=-21;z<16;z++)for(let x=-21;x<21;x++)cells.push(x,z)
 g.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(cells),2))
 g.instanceCount=cells.length/2
 const corners=[],idx=[]
 for(let i=0;i<3;i++){
  const j=i*4
  corners.push(-1,0,i,1,0,i,1,1,i,-1,1,i)
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 data(g,'position',corners);g.setIndex(idx)
 const uniforms={time:{value:0},power:{value:0}}
 const drops=add(root,g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:rainClock+`
  attribute vec2 cell;
  uniform float time,power;
  varying vec3 wet;
  void main(){
   bool falling=position.z<.5;
   vec4 hit=impact(cell,time,falling?1.:0.);
   vec2 landing=(cell+hit.xy)*dropPitch;
   float age=hit.z,seed=rainSeed(cell+3.);
   float along=position.y;
   vec3 p=vec3(landing.x,0.,landing.y);
   float brightness=power;
   if(falling){
    float height=-age*(6.8+seed*2.6)+along*(.22+.25*seed);
    vec2 wind=vec2(-.223,.061)+.046*sin(vec2(1.13,.74)*time+landing.y*.35);
    p+=vec3(wind.x,1.,wind.y)*height;
    brightness*=smoothstep(0.,.054,height)*(1.-smoothstep(5.3,7.3,height));
   }else{
    float life=age/(.16+.059*seed);
    if(life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
    float a=seed*6.283185+2.6*position.z;
    p.xz+=vec2(cos(a),sin(a))*(.034+.105*life);
    p.y=.003+.29*life*(1.-life)+.033*along;
    brightness*=1.6*(1.-life);
   }
   vec4 v=modelViewMatrix*vec4(p*1000.+vec3(0.,-855.,0.),1.);
   float d=-v.z*.001;
   // Leave the lens rain and the close actor silhouettes to the director.
   brightness*=smoothstep(2.4,6.,d)*(1.-smoothstep(32.,71.,d));
   float width=falling?3.+d*.64:5.+d*.56;
   v.x+=position.x*width;
   wet=vec3(position.x,along,brightness*(.27+.73*seed));
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`
  varying vec3 wet;
  void main(){
   float a=wet.z*(1.-abs(wet.x))*(1.-wet.y*wet.y);
   gl_FragColor=vec4(.58,.82,1.,a);
  }`
 }))
 drops.frustumCulled=false
 drops.name='Crossing • slant rain and rebound'
 return (t,{street,seal=0})=>{
  drops.visible=street==='night'
  uniforms.time.value=t
  uniforms.power.value=.49*(1-.457*seal)
 }
}
