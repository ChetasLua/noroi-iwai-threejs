// The eyelids are closed volumes made of two bowed leaves. Draw the iris
// analytically on that surface: not sprites, and no image or font inputs.
import {T,vec,group,Quilt,sin,cos,ease,ell,add,random,PI,point,tau} from './math.js'
import {cloth,metal,material} from './surface.js'
export function omens(scene){
 const root=group(scene),wake=group(root),r=random(31774),eyes=[]
 for(const side of [-1,1])for(let n=0;n<7;n++){
   const geometry=new Quilt()
   const arch=r(.154,.483),slant=r(-.246,.21)
   geometry.patch(51,12,(u,w)=>{
     const x=(u-.5)*2,h=(w-.5)*2
     const y=(1.-x*x)*(h*arch+.037*x-.042*h*x)+slant*x
     return [vec(x,y,.27*(1-x*x)*(1.-h*h)),[x,h,arch,0]]
   })
   const sh=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{t:{value:0},k:{value:n+15*side}},
    vertexShader:`varying vec4 tex; attribute vec4 tag;
     void main(){tex=tag;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 tex;uniform float t,k;
    void main(){
     vec2 coord=tex.xy;
     vec2 p=vec2(coord.x-.22*sin(t*2.+k),coord.y*tex.z+.028*cos(k+3.*t));
     float r=length(p),a=atan(p.x,p.y);
     vec3 ink=vec3(.021,.004,.026);
     float edge=abs(coord.y+.042*sin(42.*coord.x+k));
     vec3 c=mix(vec3(.921,.272,.141),vec3(.47,.015,.071),coord.x*coord.x+coord.y*coord.y);
     c+=vec3(1.,.68,.17)*smoothstep(.069,.213,r)*(1.-smoothstep(.241,.275,r))*(.71+.17*sin(a*29.));
     c=mix(c,ink,1.-smoothstep(.071,.091,length(vec2(1.1*p.x,p.y*.49))));
     c=mix(c,ink,smoothstep(.69,.73,edge));
     c=mix(c,vec3(1.),1.-smoothstep(.025,.031,length(p-vec2(-.06,.06))));
     gl_FragColor=vec4(c,1.);
    }`})
   const eye=geometry.mesh(wake,sh)
   const sz=r(64,122)
   eye.position.set(side*(273+n%3*261+r(0,49)),1348-n*184+r(-61,49),r(-821,-506))
   eye.scale.set(sz,.001,sz)
   // The lid tears out of wisps of black rain. Each branch is a
   // separate warped strip, tapered twice and advected by a lower,
   // slower travelling wave than its little satellite splinters.
   const film=new Quilt(),seed=n+15*side
   for(const lip of [-1,1])for(let k=0;k<18;k++){
     const q=Math.sin(72.78*k+seed+lip),frac=(k/18)
     const offset=.74+.48*frac+(.116+.31*frac)*q
     const reach=1.33+1.803*frac+.31*q
     const stroke=k===0?.237:(.014+.087*(.8+.24*q)*(1.-frac))
     const parity=k%2?1:-1
     film.patch(27,1,(u,v)=>{
       const x=parity*(-.76+(reach+.76)*u),a=Math.abs(x)
       const decay=1-ease(.49,reach,a)
       const rim=(1-x*x)*(arch*lip*offset+.037*x-.042*x*offset*lip)+slant*x
       const branch=.168*q*sin(6.14*u+seed)+.31*q+lip*(.208+.377*frac)
       const y=rim*decay+branch*(1-decay)+lip*stroke*(v-.5)*sin(PI*u)
       return [vec(x,y,-.022-.067*frac),[u,v,q,frac]]
     })
   }
   const haze=new T.ShaderMaterial({side:T.DoubleSide,uniforms:sh.uniforms,
     vertexShader:`attribute vec4 tag;varying vec4 paint;uniform float k,t;
      void main(){paint=tag;vec3 p=position;
       float b=smoothstep(.13,2.18,abs(p.x));
       p.y+=b*(.149+.167*tag.w)*sin(4.7*p.x+5.3*t+k+.63*tag.z);
       p.x+=.113*tag.z*sin(3.9*t+k)*b;p.z-=.434*b*cos(t*4.2+k+tag.w);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
     fragmentShader:`varying vec4 paint;uniform float k,t;
      void main(){
       float ash=smoothstep(.94,.993,sin(paint.x*17.-5.*t+paint.z*7.));
       vec3 ink=mix(vec3(.018,.009,.04),vec3(.109,.031,.084),paint.w);
       gl_FragColor=vec4(ink+vec3(.418,.053,.024)*ash*paint.w,1.);}`})
   film.mesh(eye,haze)
   eyes.push({eye,sz,n,side,x:eye.position.x,y:eye.position.y})
 }
 const marks=group(root),talismans=[]
 const enamel=material('#2875b3',`
    vec3 ray=reflect(-v,n);
    float bevelE=powc(1.-facing,1.22);
    float line=H((ray.x+.57*ray.y+.17)/.126);
    float axis=H(p.x/2.21)*H(local.z/4.17);
    float baffle=H((p.y-11.)/3.12)+H((p.y+12.)/4.83);
    float stripe=sin(1.28*p.y+.337*p.x+clock*1.7);
    col=base*(.237+.48*soft+.45*ray.y)*mix(fill,key,.651);
    col+=vec3(.164,.731,1.)*(.81*bevelE+.61*axis+.193*baffle+.073*stripe);
    col+=vec3(.644,.872,1.)*(.77*line+.76*powc(spec,25.)+.69*H((p.y-26.)/8.1));
    col*=1.-.476*baffle;
 `)
 const brass=metal('#d8a566'),enamelLight=new T.MeshBasicMaterial({color:new T.Color(.52,1.26,1.74)})
 const glass=new Quilt(),planes=[[.18,-63],[9,-17],[9.6,7],[9.6,18],[7.3,24],[.05,40]]
 for(let j=0;j<8;j++){
    glass.patch(1,planes.length-1,(u,w,col,i)=>{
      const [r,y]=planes[i],a=tau*(j+u)/8
      return [vec(r*sin(a),y,r*cos(a))]
    })
 }
 for(let i=0;i<6;i++){
   let gem=group(marks)
   glass.mesh(gem,enamel)
   add(gem,new T.TorusGeometry(10.8,1.48,8,24),brass,0,11).rotation.x=1.39
   add(gem,new T.TorusGeometry(10.8,1.33,8,24),brass,0,-13).rotation.x=1.7
   add(gem,new T.TorusGeometry(14.6,.869,6,32),enamelLight,0,-2).rotation.x=.78
   ell(gem,enamelLight,0,-56,0,2.45,8.,2.45,8)
   talismans.push(gem)
 }
 return {root,eyes,talismans,marks,wake,omen(t){
    root.visible=wake.visible=true;marks.visible=false
    for(const {eye,sz,n,side,x,y} of eyes){
      eye.material.uniforms.t.value=t
      const where=27+.082*n+(side==1?.169:0)
      eye.visible=t>where
      const blink=ease(where,where+.185,t)*(1-.96*ease(where+.521,where+.568,t)*ease(where+.712,where+.568,t))
      eye.scale.y=sz*blink
      eye.scale.x=sz*(.75+.25*ease(where,where+.217,t))
      eye.position.x=x+113*sin(t*1.73+n*2.7)
      eye.position.y=y+114*cos(t*1.886+n*.9)
      eye.position.z=-714+327*cos(2.17*t+n*1.47)
      eye.rotation.z=.187*cos(2*t+n)
    }
 },release(t,origin,charge,fly=0){
    root.visible=marks.visible=true;wake.visible=false
    for(const [i,gem] of talismans.entries()){
     const h=tau*i/6+2.51*t+1.3*fly
     const q=ease(.067*i,.79+.039*i,charge)
     const radius=(t<33?91:133)*(.43+.57*q)
     gem.visible=q>.0001
     gem.position.copy(origin).add(vec(radius*cos(h),radius*sin(h)*.69+6.7*sin(t*9.8+i),.539*radius*sin(h+.96)+1184*fly*fly))
     // Keep a stable tangent about Z before varying the short-axis
     // cant. Otherwise opposing facets turn end-on and cross.
     gem.rotation.set(.17+.146*cos(h+.31)+fly,.34+.52*sin(4.9*t+i),h-.187+.157*sin(t*5.13+i),'ZYX')
     gem.scale.setScalar(q*(t<33?.517+.021*i:.707+.074*i))
    }
 }}
}
