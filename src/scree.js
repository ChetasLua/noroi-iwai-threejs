// Each parcel starts at a separate point on the braking trajectory.
// The heavy chips reuse the floor-contact solver from the larger rupture.
import {T,Quilt,vec,sin,cos,ease,group,random,PI,tau} from './math.js'
import {axis,line,ground} from './eclipse.js'
import {spall,aggregate} from './breaker.js'
const up=vec(0,1,0)
export function sets(arch,leaf,cog){
 const list=[],powder=[]
 const facets=Array.from({length:11},(_,i)=>spall(i).support)
 const r=random(818112)
 for(let k=0;k<4;k++){
   const giant=k>=2,side=k%2?1:-1
   const t0=giant?85.435:85.374
   const launchAt=(delay)=>{
     if(!giant)return leaf(t0+delay,k,cog(t0+delay)).at
     const o=arch(t0+delay)
     return vec(661*side,0,side===1?202:-246).applyAxisAngle(up,o.turn).add(vec(o.x,0,o.z))
   }
   for(let j=0;j<(giant?147:42);j++){
     const phase=giant?r()**2*.265:r()*.052
     const a=PI*.5-axis+(giant?PI+r(-1.314,1.218)*-side:r(0,tau))
     const shape=list.length%facets.length
     const source=launchAt(phase)
     const drive=1.-phase*2.611
     const amount=giant?1:.51
     const coarse=r()**3
     const width=amount*(.005+r(.006,.017)+coarse*.032)
     // Spread outside the sole projection, propelling outwards from the
     // direction of shear. Scaled mass controls take-off speed.
     const r0=(giant?.392:.252)+r(.001,.37)
     const v=amount*(1.-.29*coarse)*(.57+.59*drive)
     list.push({a,r:r0,source,launch:t0+phase,shape,support:facets[shape],
        scale:vec(width*r(1.1,1.68),width*r(.31,.89),width*r(.39,1.39)),
        tilt:r(-.068,.123),spin:r(-15,16),vy:r(1.12,4.39)*v,
        vr:r(1.363,4.512)*v,drag:r(1.35,3.713),bounce:r(.18,.377)})
   }
   for(let j=0;j<(giant?81:19);j++){
     const phase=giant?.311*r()**1.8:r(.012,.122)
     const a=PI*.5-axis+(giant?PI+r(-1.747,1.741)*side:r(0,tau))
     const source=launchAt(phase)
     const amount=giant?r(.73,1.316):r(.37,.58)
     const life=amount*r(.379,.907)
     const speed=amount*r(1361,3429)
     const radius=amount*r(163,529)
     const key=r(0,tau),lift=r(113,409)*amount
     powder.push({a,source,phase:t0+phase,radius,life,key,lift,speed})
   }
 }
 return {list,powder}
}
export function impactDust(parent,...solve){
 const {list,powder}=sets(...solve)
 const root=group(parent,0,ground,0)
 root.name='A moving contact front'
 const U={age:{value:0},front:{value:0}}
 const fall=aggregate(root,U,list)
 const patches=new Quilt()
 for(const q of powder){
   const {phase,a,radius,life,speed,source,key,lift}=q
   patches.patch(1,1,(u,v)=>[vec(source.x,phase-85,source.z),[a,radius,speed,key],vec(life,lift,0)])
 }
 // Quilt's fold attributes simply pass per-vertex timing forward.
 const coat=patches.mesh(root,new T.ShaderMaterial({
   uniforms:U,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
    attribute vec4 tag;
    attribute vec3 fold;
    uniform float age;
    varying vec3 stamp;
    varying vec2 sheet;
    void main(){
      float t=max(0.,age-position.y);
      float u=min(1.,t/fold.x);
      float travel=(1.-exp(-t*3.97))*.252*tag.z;
      vec2 dir=vec2(cos(tag.x),sin(tag.x));
      vec2 start=position.xz+dir*(153.+travel);
      float radius=tag.y*(.217+1.074*sqrt(u));
      float rise=.37*radius+fold.y*u*(1.31-.31*u);
      vec4 v=modelViewMatrix*vec4(start.x,rise,start.y,1.);
      sheet=uv*2.-1.;
      v.xy+=sheet*radius*vec2(1.274,.873);
      gl_Position=projectionMatrix*v;
      stamp=vec3(tag.w,u,smoothstep(0.,.098,u)*(1.-smoothstep(.21,1.,u)));
    }`,
   fragmentShader:`
     varying vec3 stamp;
     varying vec2 sheet;
     float h(vec2 q){vec3 f=fract(q.xyx*vec3(.1031,.1082,.11));f+=dot(f,f.zxy+13.32);return fract((f.x+f.y)*f.z);}
     float n(vec2 q){
       vec2 a=floor(q),f=fract(q);f=f*f*(3.-2.*f);
       return mix(mix(h(a),h(a+vec2(1.,0.)),f.x),mix(h(a+vec2(0.,1.)),h(a+1.),f.x),f.y);
     }
     void main(){
       float r=dot(sheet,sheet);
       if(r>.98||stamp.z<.001)discard;
       float a=stamp.x+stamp.y*(1.-.406*r)*3.52;
       vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*sheet+stamp.x;
       float b=.77*n(p*3.93)+.34*n(p*9.743)+.218*n(p*21.22);
       float body=.117+b-r;
       float density=smoothstep(.131,.472,body)*(1.-smoothstep(.552,.99,r));
       float fringe=smoothstep(.453,.64,b)*(1.-smoothstep(.66,.813,b));
       vec3 smoke=mix(vec3(.177,.114,.196),vec3(.323,.243,.273),smoothstep(.57,.74,b));
       vec3 hot=vec3(.794,.319,.107)*(.431+.69*fringe)*(1.-stamp.y)*(.719+.39*sheet.y);
       gl_FragColor=vec4(smoke+hot,density*stamp.z*.391);
     }`
  }))
 coat.renderOrder=4;coat.frustumCulled=false;coat.name='Torn dust'
 root.grit=t=>{
    root.visible=true
    U.age.value=t-85
    U.front.value=6.2*Math.max(0,t-85.39)
    fall(t)
 }
 return root
}
