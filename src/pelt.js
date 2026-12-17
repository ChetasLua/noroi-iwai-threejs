// Opaque, combed volumes grow in part space. A shared heading frame
// drives deflection and the shaft response under the street lights.
import {T,vec,v,lerp,add,Quilt,profile,random,tau,PI,sin,cos,abs,sat,mix,data} from './math.js'
import {sun,material} from './surface.js'

export const darkHide=material('#1a2132',`
 vec2 hairline=vec2(11.*local.z+local.x*5.,77.*local.y+local.x*31.);
 float detail=1.-smoothstep(.38,1.23,length(fwidth(hairline)));
 float stroke=(noise(hairline)-.5)*detail;
 float plane=smoothstep(.031,.533,e+.103*stroke);
 col=base*(.54+.29*soft+.45*plane)*mix(fill,key,.21+.73*soft);
 col+=vec3(.049,.062,.086)*key*smoothstep(.48,.862,e)+.164*shineEdge;
 col*=1.+.189*stroke;
 `)

// The rib volume and its fur share this deformation; arch and side bend
// taper to zero at the pelvis and shoulder. Apply the inverse transpose
// of the local shear to each normal as well as bending the surface.
const spineGLSL=`
 uniform vec4 spine;
 void bowSpine(inout vec3 p,inout vec3 n){
    float u=clamp((p.z+5.963)/3.792,0.,1.);
    float s=4.*u*(1.-u),f=s*s;
    vec2 wave=spine.xy+p.xy*spine.zw;
    n.xy/=1.+f*spine.zw;
    n.z-=dot(wave,n.xy)*(8./3.792)*s*(1.-2.*u);
    p.xy+=wave*f;
 }
`
export function spinalCoat(fur,spine){
 function skin(m,marker){
   const out=m.clone()
   out.uniforms={...m.uniforms,spine}
   if(!out.vertexShader.includes(marker))throw new Error('Missing torso skinning point')
   out.vertexShader=spineGLSL+out.vertexShader.replace(marker,'bowSpine(p,n);'+marker)
   return out
 }
 return {fur:skin(fur,'// GROOM'),hide:skin(darkHide,'vec4 mat=modelMatrix')}
}

export function section(rows){
 const profileAt=i=>profile(rows.map(k=>[k[0],k[i]]))
 const bottom=profileAt(1),top=profileAt(2),width=profileAt(3)
 function surface(z,a){
    return vec(width(z)*sin(a),mix(bottom(z),top(z),.5+.5*cos(a)),z)
 }
 function skin(parent,mat,span=52,rings=40,modify=p=>p){
   return new Quilt().patch(rings,span,(u,t)=>[modify(surface(mix(rows[0][0],rows.at(-1)[0],t),u*tau),u,t)]).mesh(parent,mat)
 }
 return {surface,bottom,top,width,skin}
}
export function tendril(q,from,control,to,width,depth=width,taper=.81){
 const a=v(from),b=v(control),c=v(to),axis=c.clone().sub(a).normalize()
 const right=vec(1,0,0)
 if(abs(axis.x)>.928)right.set(0,1,0)
 const side=axis.clone().cross(right).normalize()
 right.crossVectors(side,axis)
 q.patch(12,10,(u,t)=>{
   const center=lerp(lerp(a,b,t),lerp(b,c,t),t)
   const radius=(1.001-t)**taper*(1+.34*sin(PI*t))
   return [center.addScaledVector(right,cos(u*tau)*width*radius).addScaledVector(side,sin(u*tau)*depth*radius)]
 })
}

// CARTILAGE is enabled only for the two ear batches. Both their skins and
// their guard hairs bend through this same arc; the root stays in the skull.
export const cartilage=`
 float tip=max(0.,p.y-.16);
 float sweep=flex*tip;
 p.yz+=vec2(-.18*abs(sweep),sweep)*tip;
 n.y-=2.*sweep*n.z;
`
export function peltShader(pose){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sun,...pose},
 vertexShader:`
 attribute vec3 comb;
 attribute vec4 tag;
 varying vec3 N,Tn,P;
 varying vec4 s;
 uniform float clock,velocity,gust;
 uniform vec3 wake,origin;
 uniform mat3 windFrame;
 #ifdef CARTILAGE
 uniform float flex;
 #endif
 void main(){
    s=tag;
    vec3 p=position,n=normal;
    #ifdef CARTILAGE
    ${cartilage}
    #endif
    // GROOM
    // Disturbance is evaluated in character space in mm. Rotating
    // articulated parts move through a single wave travelling downwind.
    P=(modelMatrix*vec4(p,1.)).xyz;
    vec3 b=(P-origin)*windFrame*(1./255.);
    vec3 stem=mat3(modelMatrix)*comb;
    float len=max(.001,length(stem)),f=s.x;
    vec3 t=stem/len;
    float air=5.21*clock+.87*b.z-.36*b.x-.39*b.y-1.51*f;
    float wetWeight=smoothstep(27.,270.,len)*(.104+.055*sin(2.7*b.z+2.2*b.y+s.z)*.721);
    vec3 drift=vec3(gust*(.047+.038*sin(air)),.031*sin(air+.51)-wetWeight,-.216*velocity);
    drift=windFrame*(drift+wake*(.65+.35*f));
    drift-=t*dot(drift,t);
    float flexion=f*f*smoothstep(15.,229.,len);
    P+=drift*flexion*min(288.,len);
    vec3 n0=normalize((vec4(normalize(normalMatrix*n),0.)*viewMatrix).xyz);
    N=normalize(n0-t*dot(n0,drift)*(1.53*flexion));
    Tn=normalize(t+1.61*flexion*drift);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:`
 varying vec4 s;
 varying vec3 N,Tn,P;
 uniform vec3 leftEye,rightEye,origin;
 uniform mat3 windFrame;
 uniform vec3 L,key,fill,rim,magnet,nova;
 uniform float power;
 float sat(float f){return clamp(f,0.,1.);}
 float lobe(float u,float spread){return exp(-spread*u*u);}
 void main(){
    vec3 eye=normalize(cameraPosition-P);
    vec3 n=normalize(N),t=normalize(Tn);
    float f=s.x,c=s.y,k=s.z,ash=s.w;
    float e=dot(n,L),facing=abs(dot(eye,n));
    float lamp=sat(.48+.54*e);
    // Two scales of pigment follow each guide. Retire subpixel fibres
    // to their average rather than making every strand a flashing edge.
    float strand=c+.11*sin(4.*f+5.71*k)+.044*sin(8.1*f+3.2*k);
    float aa=fwidth(strand);
    float fine=1.-smoothstep(.032,.146,aa);
    float coarse=1.-smoothstep(.106,.536,aa);
    float wave=sin(12.7*strand+21.7*k)*coarse;
    float grain=sin(39.*strand+13.*k+1.82*wave)*fine;
    float root=.743+.257*smoothstep(.011,.694,f);
    float plane=smoothstep(.017,.414,e+.081*wave+.047*grain+.097*(k-.5));
    vec3 under=vec3(.054,.062,.086)*fill;
    vec3 guard=vec3(.151,.173,.218)*key;
    vec3 coat=mix(under,guard,.45*lamp+.55*plane);
    coat+=mix(fill,key,lamp)*vec3(.41,.47,.54)*ash*(.37+.67*lamp);
    vec3 body=(P-origin)*windFrame*(1./255.);
    // The wet saddle covers many tufts at once. Short directional bands
    // expose the undercoat along the flank and the paler bib, not tiles.
    float shoulder=smoothstep(1.061,3.17,body.y);
    float wavy=.49*sin(3.1*body.z+2.1*body.y)+.19*sin(6.4*body.z-1.5*body.y);
    float halo=1.-smoothstep(.076,.49,abs(body.y-2.36+.19*wavy));
    float dash=sin(34.*(body.y+.051*wavy)+3.*sin(3.*body.x)+.51*body.z);
    coat*=root*(.86+.207*k+.094*wave+.074*grain+.035*dash+.101*wavy);
    coat+=vec3(.017,.029,.047)*halo*lamp;
    coat*=mix(.792,1.,shoulder);
    // Broad cool scattering follows the shaft. The offset, narrower
    // cuticle reflection rides over it and breaks up in the guard tips.
    // Both track the light and view rather than fixed patches of UV.
    vec3 halfway=normalize(eye+L);
    float axial=dot(t,halfway),outward=dot(n,halfway);
    float facingKey=smoothstep(-.163,.762,outward);
    float diffuse=lobe(axial+.101,12.)*(.26+.74*lamp);
    float wet=lobe(axial-.137+.04*wave,61.)*facingKey;
    float tip=smoothstep(.23,.917,f);
    float split=.49+.48*k+.18*wave+.13*grain;
    float slim=1.-smoothstep(.85,2.91,body.y);
    coat+=key*vec3(.073,.095,.138)*diffuse*facingKey*root*(1.-.23*slim);
    coat+=mix(key,rim,.39)*vec3(.123,.141,.173)*wet*split*(.31+.69*tip)*(.94-.26*slim);
    vec3 backLight=normalize(vec3(-L.x,.736,-.592));
    float back=pow(sat(1.-facing),2.36)*smoothstep(-.28,.65,dot(n,backLight));
    float sky=smoothstep(.16,.85,n.y);
    coat+=rim*(back*(.197+.247*k)*(.48+.52*f)+.041*sky);
    coat+=vec3(.076,.117,.146)*sky*sky*(.643+.357*wavy);
    float box=smoothstep(.08,.86,dot(n,normalize(vec3(-.57,.624,.45))));
    float rimVelour=pow(sat(1.-facing),1.71);
    float signFall=smoothstep(1.842,3.59,body.y);
    coat+=vec3(.222,.089,.12)*box*mix(.29,.83,rimVelour)*(.53+.47*signFall)*(.78+.24*wave);
    coat+=vec3(.018,.023,.032)*(1.-slim)*(.57+.43*sky);
    coat=mix(coat,vec3(.026,.033,.042),.33*(1.-smoothstep(.018,.273,body.y)));
    float optics=min(distance(P,leftEye),distance(P,rightEye));
    coat+=vec3(.036,.264,.421)*exp(-.000327*optics*optics)*(.377+.661*facing);
    float crest=distance(P,.5*(leftEye+rightEye)+vec3(0.,84.,0.));
    coat+=vec3(.045,.078,.109)*exp(-.000211*crest*crest)*(.27+.7*sky);
    // A dimmer under-light on downward-facing tips comes from the road.
    coat+=vec3(.024,.017,.031)*max(0.,-n.y)*(.32+.68*tip);
    vec3 beam=magnet-P;
    float radius=length(beam);
    vec3 bounce=nova*(.052+(.36+.56*sat(dot(n,beam/max(.01,radius))))/(1.+radius*radius*.000019));
    gl_FragColor=vec4(max(vec3(0.),coat*power+bounce),1.);
 }`})
}
export class Pelt{
 constructor(parent,material,seed=129){
   this.parent=parent;this.material=material
   this.r=random(seed);this.p=[];this.n=[];this.t=[];this.dx=[];this.idx=[]
 }
 // comb: a narrow curved undercoat stroke. tuft: a closed, fluted cross
 // section plus an occasional split end. Share the spine and flex across
 // the section, including its back, for readable edges in a profile shot.
 lock(p,delta,normal,wide,ash,rise,segments,depth){
   const {r}=this,len=delta.length()
   if(len<.0001)return
   const side=normal.clone().cross(delta)
   if(side.lengthSq()<1e-8){
     side.set(0,Math.abs(delta.y)<.92*len?1:0,Math.abs(delta.y)<.92*len?0:1).cross(delta)
   }
   side.normalize()
   const axis=delta.clone().normalize(),face=axis.clone().cross(side)
   const n=normal.clone().normalize().lerp(face,depth?.57:.27).normalize()
   const roll=r(-.171,.171),twist=r(-.231,.231),k=r(),bend=r(-.557,.526)*wide
   const slices=depth?8:2
   for(let j=0;j<=segments;j++){
     const t=j/segments,arc=sin(t*PI)
     const width=wide*(.004+.996*(1-t)**(.824+.348*k))*(1.01+(.176+.152*k)*arc)*(.983+.109*sin(t*7.2+6.18*k))
     const tangent=delta.clone().addScaledVector(n,rise*PI*cos(PI*t)+.18*wide)
        .addScaledVector(side,bend*PI*cos(PI*t)).setLength(len)
     const center=p.clone().addScaledVector(delta,t).addScaledVector(n,rise*arc-.18*wide*(1-t)).addScaledVector(side,bend*arc+wide*.171*sin(2*t*PI)*(.561+k))
     const tilt=roll+twist*t
     for(let h=0;h<slices;h++){
       const c=depth?cos(tau*h/slices):2*h-1,v=depth?sin(tau*h/slices):0
       const a=center.clone().addScaledVector(side,width*c).addScaledVector(face,width*(c*tilt+depth*v))
       const g=n.clone().multiplyScalar(depth?.904+.171*v:1).addScaledVector(side,(depth?.351:.14)*c-tilt)
         .addScaledVector(axis,-.81*rise*cos(t*PI)/len)
       this.p.push(a.x,a.y,a.z);this.n.push(g.x,g.y,g.z)
       this.t.push(tangent.x,tangent.y,tangent.z)
       this.dx.push(t,c,k,ash)
     }
     if(j===segments)continue
     const base=this.p.length/3-slices
     for(let h=0;h<(depth?slices:1);h++){
       const a=base+h,b=base+(h+1)%slices
       this.idx.push(a,b,a+slices,a+slices,b,b+slices)
     }
   }
 }
 comb(p,delta,normal,wide,ash=.02,rise=.068,segments=4){
   this.lock(p,delta,normal,wide,ash,rise,segments,0)
 }
 tuft(p,d,n,width,ash=.02,count=2,rise=.058){
   const {r}=this,side=n.clone().cross(d).normalize()
   this.lock(p,d,n,width*.914,ash,rise,6,.264)
   for(let i=0;i<count;i++){
      const off=(i%2?1:-1)*r(.37,.94)
      const root=p.clone().addScaledVector(side,off*width).addScaledVector(n,.035*width)
      const motion=d.clone().multiplyScalar(r(.812,1.143)).addScaledVector(side,-off*width*r(.584,1.172))
      motion.addScaledVector(n,r(.074,.287)*width)
      this.comb(root,motion,n,width*r(.057,.21),sat(ash+r(-.036,.065)),rise*1.12,5)
   }
 }
 finish(){
   const g=new T.BufferGeometry()
   data(g,'position',this.p);data(g,'normal',this.n);data(g,'comb',this.t);data(g,'tag',this.dx,4);g.setIndex(this.idx)
   g.computeBoundingSphere()
   g.boundingSphere.radius+=.5
   return add(this.parent,g,this.material)
 }
}
