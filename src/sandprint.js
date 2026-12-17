// Tiny-scale contact detail for the macro lens. The film's light direction
// (-.536,.57,.65) projects an actual semicircular hinge and two tinted discs
// on the beach plane. Do not cast a blob from the actor's centre.
import {T,vec,point,sin,cos,random,ease,group} from './math.js'
export const shading=`
 uniform vec3 brass[12];
 uniform vec3 caseCentre;
 uniform vec3 impacts[2];
 vec2 shadowPoint(vec3 v){return v.xz+v.y*vec2(.536,-.65)/.57;}
 float softStroke(vec2 p,vec3 a,vec3 b,float w){
   vec2 side=shadowPoint(b)-shadowPoint(a);
   vec2 delta=p-shadowPoint(a);
   float x=clamp(dot(delta,side)/max(.0001,dot(side,side)),0.,1.);
   float h=mix(a.y,b.y,x);
   float d=length(delta-x*side);
   float r=w+.039*h;
   float contact=spot((p-mix(a,b,x).xz)/(3.1+max(h,0.)*.42))*bell(max(h,0.)/17.);
   return max(.72*contact,(1.-smoothstep(.14*r,r+1.,d))*w/r);
 }
 vec2 punched(vec2 p,vec3 o,vec3 x,vec3 y){
   vec2 u=shadowPoint(x)-shadowPoint(o);
   vec2 v=shadowPoint(y)-shadowPoint(o);
   vec2 point=p-shadowPoint(o);
   float det=u.x*v.y-v.x*u.y;
   float d=det<0.?-max(1.,-det):max(1.,det);
   vec2 s=mat2(v.y,-u.y,-v.x,u.x)*point/d;
   float h=max(0.,o.y+s.x*(x.y-o.y)+s.y*(y.y-o.y));
   float unit=max(.0005,abs(det)/max(.1,length(u)+length(v)));
   float spread=.7+.031*h;
   float ring=(length(s)-1.)*unit;
   float rim=bell(ring/(.97+spread))*.96/(.97+spread*.69);
   float interior=1.-smoothstep(-spread,spread,ring);
   return vec2(rim,interior)*smoothstep(1.,22.,abs(det));
 }
 float lowest(vec2 p,vec3 o,vec3 a,vec3 b){
    vec3 x=a-o,y=b-o;
    vec2 pull=-vec2(x.y,y.y);
    vec2 f=pull/max(.001,length(pull));
    vec3 touch=o+x*f.x+y*f.y;
    vec2 v=x.xz*f.y-y.xz*f.x;v/=max(.01,length(v));
    vec2 d=p-touch.xz;
    float h=max(0.,touch.y-2.2);
    vec2 z=vec2(dot(v,d),dot(vec2(-v.y,v.x),d));
    return .879*spot(z/vec2(9.+.254*h,3.4+.48*h))*bell(h/9.);
 }
 vec3 imprint(vec3 col,vec2 p,float foot){
   vec2 edge=p-caseCentre.xz;
   float h=caseCentre.y;
   vec2 off=p-shadowPoint(caseCentre);
   if(h<0.||h>496.)return col;
   float near=1.-smoothstep(200.,496.,h);
   float occlusion=.306*spot(edge/(64.+h*.47))*bell(h/91.);
   vec3 stain=vec3(0.);
   if(max(abs(off.x),abs(off.y))<251.){
     vec2 a=punched(p,brass[0],brass[1],brass[2]);
     vec2 b=punched(p,brass[6],brass[7],brass[8]);
     vec3 a1=brass[0]+.625*(brass[6]-brass[0])*.5;
     vec3 b1=brass[6]+.625*(brass[0]-brass[6])*.5;
     float wire=softStroke(p,a1,b1,2.37);
     for(int i=0;i<2;i++){
      int j=i*6;
      wire=max(wire,softStroke(p,brass[j+1],brass[j+3],2.86));
      occlusion+=lowest(p,brass[j],brass[j+1],brass[j+2]);
      vec3 pad=brass[j+4]-.34*(brass[j+4]-brass[j+3]);
      vec3 stepN=brass[j+4]-brass[j+5];
      pad+=.143*stepN;
      wire=max(wire,softStroke(p,brass[j+3],pad,1.64));
      wire=max(wire,softStroke(p,pad,brass[j+4],1.62));
      wire=max(wire,softStroke(p,brass[j+4],brass[j+5],2.33));
     }
     occlusion+=.718*max(wire,max(a.x,b.x));
     stain=vec3(.287,.197,.241)*min(1.,a.y+b.y)*81./(81.+.412*h);
   }
   for(int i=0;i<2;i++){
    vec2 d=p-impacts[i].xz;
    float size=(i==0?11.:7.);
    d.x+=.53*d.y;
    d.y*=1.34;
    float dist=length(d)+3.5*paint(p*.437);
    float rim=.126*bell((dist-size)/1.6)-.232*bell(dist/size);
    col+=impacts[i].y*vec3(1.,.824,.61)*rim*(.43+.57*paint(p*1.28));
   }
   return col*(1.-near*(min(.78,occlusion)*vec3(.586,.551,.434)+stain));
 }
`

const uv=()=>({value:[vec(),vec(),vec(),vec(),vec(),vec(),vec(),vec(),vec(),vec(),vec(),vec()]})
export function macroBeach(root,uniforms){
 const brass=uv(),caseCentre={value:vec(0,-1,0)},impacts={value:[vec(),vec()]}
 Object.assign(uniforms,{brass,caseCentre,impacts})
 const R=random(595151),specks=[]
 const grains=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial(),112)
 grains.frustumCulled=false
 const cast=new T.InstancedMesh(new T.CircleGeometry(1.,9),new T.MeshBasicMaterial({
   color:0x432835,transparent:true,opacity:.443,depthWrite:false,side:T.DoubleSide}),112)
 cast.frustumCulled=false
 root.add(grains,cast)
 const pose=new T.Object3D(),colour=new T.Color()
 for(let i=0;i<grains.count;i++){
   const dir=R(0,6.283),speed=R(45,500)
   specks.push({dir,vx:speed*cos(dir),vz:speed*sin(dir),u:R(102,749),size:R(.12,1.07),seed:R(0,1),delay:R(.001,.013)})
   grains.setColorAt(i,colour.setRGB(...(R(0,1)<.45?[.397,.245,.158]:[1.,.925,.769])))
 }
 function clear(){
   caseCentre.value.y=-1
   grains.visible=cast.visible=false
 }
 clear()
 function rim(g,{p,time,hits}){
   caseCentre.value.copy(p);caseCentre.value.y+=855
   if(caseCentre.value.y>504)return
   let i=0
   for(const lens of g.children.filter(x=>x.isGroup)){
    const s=Math.sign(lens.position.x)
    function write(n,v){brass.value[i+n].copy(v);brass.value[i+n].y+=855}
    write(0,point(lens,0,0,0))
    write(1,point(lens,s*21.16,0,0));write(2,point(lens,0,21.16,0))
    write(3,point(g,s*74,3,50));write(4,point(g,s*82,5,15));write(5,point(g,s*79,-1,0))
    i+=6
   }
   let count=0
   for(let k=0;k<2;k++){
     const hit=k===0?hits[0]:hits.find(b=>b.s>hits[0].s+.025)
     if(!hit)continue
     const {x,z}=hit.point
     const age=time-hit.s
     impacts.value[k].set(x,ease(0,.015,age),z)
     if(age<0||age>.201)continue
     for(let j=k?85:0;j<(k?112:85);j++){
       const g=specks[j],s=age-g.delay
       const speed=k?.63:1
       const height=s*(speed*g.u-4905*s)
       if(s<=0||height<0)continue
       pose.position.set(x+g.vx*speed*s,-855+height,z+g.vz*speed*s)
       pose.rotation.set(g.seed+s*32,g.dir+s*9,g.dir*2)
       const r=g.size*ease(0,3.2,height)
       pose.scale.set(r*1.34,r*.97,r*.62)
       pose.updateMatrix()
       grains.setMatrixAt(count,pose.matrix)
       pose.position.add(vec(height*.536/.57,.14-height,-height*.65/.57))
       pose.rotation.set(-Math.PI*.5,0,g.dir)
       pose.scale.set(1.63*r,1.11*r,.6)
       pose.updateMatrix()
       cast.setMatrixAt(count++,pose.matrix)
     }
   }
   grains.visible=cast.visible=count>0;grains.count=cast.count=count
   if(count){grains.instanceMatrix.needsUpdate=true;cast.instanceMatrix.needsUpdate=true}
 }
 return {rim,clear}
}
