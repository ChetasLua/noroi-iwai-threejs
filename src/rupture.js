// A shared propagation model for the last exchange. Geometry and garment
// solvers use mm. Exposures are fractions of a second after the first meeting.
// The pressure front travels past the hair first, then the loose ends of
// the coat, the water beneath, and finally the exterior of the frame.
import {T,vec,group,PI,tau,cos,sin,random,Quilt,data,ease,point} from './math.js'

export function pressureAt(t,p,out){
 const dt=t-98.25
 const r=out.set(p.x-1.6,p.y-164.61,p.z-38.49).length()
 if(dt<0||dt>.615||r<18){out.setScalar(0);return out}
 const d=(12500-1210*dt)*dt-r
 const wave=ease(-145,21,d)*ease(733,44,d)-.231*ease(341,715,d)*ease(2246,745,d)
 const q=wave*98200/(1+.00000059*r*r)
 out.multiplyScalar(q/r)
 out.y+=.782*q
 out.z+=q*(.117+.236*sin(p.x*.019+p.z*.004))
 return out
}

// Forks in a swerving red return stroke. Short ridges of the shock sheet
// are resolved as separate backlit edges. Each projected line has a
// finite head, a coherent path in 3-D and its own erosion time.
// Residual shear from the retracting bolt. These are not screen-space
// rays. Both endpoints come from this exposure's animated meshes; the
// intermediate curve corkscrews outside the rib cage and sheds its ends.
function bleed(root,clock){
 const R=random(904926),q=new Quilt()
 const P={value:vec()},Q={value:vec()}
 for(let k=0;k<41;k++){
    const main=k<5,top=k&1?1:-1
    const a=top*R(.31,2.67),h=main?R(143,269):R(87,429),r=R(0,tau)
    const phase=R(.032,1.986),time=main?R(.107,.151):R(.13,.28)
    const thick=main?(k<2?R(16,27):R(9,15)):R(.83,3.46)
    const n=79,steep=R(-.57,.57)
    let shift=0,w=1
    q.patch(n,1,(t,u,i,j)=>{
       shift=.417*shift+R(-14,14)
       w=.71*w+.29*R(.061,2.1)
       const flow=Math.sin(PI*t)
       const cc=.12+flow
       const whirl=a+(.38+1.73*phase)*t
       const noise=(.42*shift+5.7*sin(33*t+r)+2.7*sin(77*t+phase))*cc
       const y=h*cc*(cos(whirl)-.37*steep)+noise
       const z=h*cc*sin(whirl)-133*(k%5===0?2.1:.74)
       const radius=(u-.5)*w*thick*(cc+.37)*(1.07+.23*cos(21*t+phase))
       return [vec(103*steep*flow,y+radius,z+.61*radius),[t,u,phase,time]]
    })
 }
 const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{clock,P,Q},
    vertexShader:`
       uniform float clock;uniform vec3 P,Q;
       attribute vec4 tag; varying vec4 mark;
       void main(){
          float u=tag.x;
          float life=clock-tag.w-u*.14;
          float q=1.2*clamp(life,0.,.441);
          float a=q*(3.+.416*tag.z);
          vec3 offset=position;
          offset.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*position.yz;
          vec3 p=mix(P,Q,u)+offset*(.61+1.94*q);
          p.x+=q*(387.+441.*tag.z)-211.*q*q;
          p.y+=q*(233.+.42*position.y)+1027.*q*q;
          mark=vec4(life,tag.y,tag.z,tag.x);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
    fragmentShader:`
       varying vec4 mark;
       void main(){
          if(mark.x<=0.||mark.x>.413) discard;
          float d=abs(mark.y-.49)*2.;
          float p=sin(76.*mark.w+17.*mark.z-18.*mark.x);
          float age=smoothstep(.0,.041,mark.x)*(1.-smoothstep(.084,.333,mark.x));
          float fade=smoothstep(.012,.144,mark.w)*(1.-smoothstep(.861,.998,mark.w));
          float w=min(.562,fwidth(d)*.57);
          float centre=1.-smoothstep(.359-w,.51+w,d+.074*p);
          vec3 c=mix(vec3(1.47,.011,.087),vec3(.032,.003,.036),centre);
          c+=vec3(.764,.193,.09)*(.526+.44*p)*(1.-centre);
          c+=vec3(.786,.592,.311)*(1.-smoothstep(.002,.041,mark.x));
          gl_FragColor=vec4(c,age*fade*(1.-smoothstep(.771-w,1.+w,d)));
       }`
 })
 const m=q.mesh(root,mat);m.name='After-current / chest pull'
 m.frustumCulled=false;m.renderOrder=5
 return (tip,receiver)=>{
    m.visible=clock.value>.104
    if(!m.visible)return
    P.value.copy(tip)
    Q.value.copy(point(receiver.chest,0,357,93))
 }
}
export function rupture(scene){
 const root=group(scene),clock={value:0}
 root.name='Aerial contact / red return'
 const q=new Quilt(),R=random(0x1db2ac),phase=[]
 const v=vec(),side=vec(),normal=vec()
 function arc(ray,seed,span,depth,ring){
   const a0=ray-.52*span,a1=ray+.48*span
   const origin=vec(1.6,164.61,38.49)
   const n=ring?32:14
   const t0=ring?R(.009,.084):R(.041,.201)
   const adv=ring?R(.82,1.091):R(.492,1.04)
   const width=ring?R(.43,2.1):R(1.4,6.71)
   const life=ring?R(.184,.329):R(.139,.317)
   const twist=R(-.079,.087)
   let h=0
   const knots=[]
   for(let j=0;j<=n;j++){
     const u=j/n
     h=h*.557+R(-.0091,.0091)
     const a=a0+(a1-a0)*u+.29*h
     const unit=vec(cos(a),sin(a),depth+.135*sin(4*a+seed)).normalize()
     const f=ring?1+.062*sin(6.3*a+.12*seed)+.029*sin(13.26*a+seed)+h:.545+.416*u+1.81*h
     const w=width*(.042+sin(u*PI)**.65)*R(.41,1.58)
     knots.push({unit:unit.multiplyScalar(f),w})
   }
   q.patch(1,n,(x,u,i,j)=>{
      const {unit,w}=knots[j]
      v.subVectors(knots[Math.min(n,j+1)].unit,knots[Math.max(0,j-1)].unit)
      normal.set(0,0,1)
      side.crossVectors(normal,v).normalize()
      phase.push(t0,adv,life,ring?1:0,unit.x,unit.y,unit.z,twist)
      return [origin.clone().addScaledVector(side,(x*2-1)*w),[seed,u,depth,x]]
   })
 }
 for(let i=0;i<79;i++){
   const ray=R(0,tau)
   arc(ray,R(1,64),R(.13,.693),R(-.91,.8),true)
 }
 for(let i=0;i<65;i++){
   const ray=R(0,tau)
   arc(ray,R(1,64),R(-.463,.467),R(-1.19,.77),false)
 }
 const g=q.build(),time=[],dir=[]
 for(let i=0;i<phase.length;i+=8){time.push(...phase.slice(i,i+4));dir.push(...phase.slice(i+4,i+8))}
 data(g,'timing',time,4);data(g,'dir',dir,4)
 const m=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   uniforms:{clock},vertexShader:`
    uniform float clock;
    attribute vec4 tag,dir,timing;
    varying vec4 A;varying vec3 B;
    void main(){
       float u=max(0.,clock-timing.x);
       float x=u/timing.z;
       float r=timing.y*(12500.-1210.*u)*u;
       float a=dir.w*(1.-exp(-11.4*u));
       vec3 d=dir.xyz;
       d.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*d.xy;
       vec3 q=position+d*r;
       q.y-=4905.*u*u*(1.-timing.w);
       A=vec4(x,tag.y,tag.x,timing.w);
       B=vec3(q.y+854.,tag.z,tag.w);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
   fragmentShader:`
    varying vec4 A;varying vec3 B;
    void main(){
       if(A.x<=0.||A.x>=1.||B.x<0.)discard;
       float age=A.x;
       float scatter=.59+.21*sin(31.*A.y+A.z)+.17*sin(A.y*56.+A.z*2.);
       float alive=smoothstep(.0,.14,age)*(1.-smoothstep(.403,1.,age));
       float strength=.737+.26*cos(A.z);
       float blade=smoothstep(.09,.38,A.y)*(1.-smoothstep(.736,1.,A.y));
       float tooth=smoothstep(.16,.78,scatter);
       vec3 light=mix(vec3(1.68,.041,.054),vec3(1.78,1.002,.69),tooth);
       float core=smoothstep(.26,.59,B.z);
       vec3 c=mix(vec3(.067,.005,.024),light,smoothstep(.51,.73,B.z+.42*tooth));
       c=mix(c,light,.831*A.w);
       float power=strength*alive*(.25+.75*blade)*(.62+.35*tooth)*smoothstep(0.,131.,B.x);
       gl_FragColor=vec4(c,power*mix(.87,.94,A.w));
    }`})
 const lines=new T.Mesh(g,m)
 lines.frustumCulled=false;lines.renderOrder=6;root.add(lines)
 const release=bleed(root,clock)
 root.userData.expose=(time,tip,receiver)=>{
   clock.value=time-98.25
   root.visible=time>=98.25&&time<98.967
   release(tip,receiver)
 }
 return root
}

