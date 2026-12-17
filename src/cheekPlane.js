// The pressure solver works in the oblique basis U=(.8,0,-.6),
// V=(0,1,0), W=(.6,0,.8) on Yuji's *posed* cheek. Tissue goes inward
// parallel to W; tangential coordinates remain unchanged. All units mm.
import {vec,ease,mix,sat,sin,cos,pulse} from './math.js'
const H=x=>Math.exp(-x*x)
export function aside(t,amt){
 const syllable=pulse(t,12.51,.087)+1.27*pulse(t,12.747,.126)+1.42*pulse(t,13.04,.115)
 const open=ease(.19,.88,amt)*sat(.36+.46*syllable)
 return [amt,open,23*mix(amt,Math.sqrt(amt),ease(0,.32,amt))*(1.077-.085*open)]
}
export const relief=`
 if(lipCtl.x>.002 && local.z>10. && local.x>5. && local.y<0. && local.y> -68.){
   float A=lipCtl.x, X=(local.x-36.)/max(.05,lipCtl.z);
   if(abs(X)<1.){
     float E=pow(max(.0,1.-X*X),.69), h=lipCtl.y*A;
     float up=local.y+34.+X*2.25*A-A*(.38*sin(8.3*X)-.43*cos(4.5*X));
     float upper=up-6.*E*h,lower=up+11.1*h*E*(1.-.127*X);
     // Upper lip overhang, lower lip roll and the cheek pulled in between.
     float crest=1.28*H((upper-1.86)/2.84)+1.66*H((lower+1.95)/3.1);
     float valley=H((up+1.37*E*h)/(1.08+4.22*E*h));
     p+=vec3(.6,0.,.8)*(A*E*(crest-2.22*h*valley));
     n=normalize(n+vec3(.013*X,.21*(H((lower+.49)/1.83)-H((upper-.47)/1.7)),0.)*A*E);
   }
 }
 if(coverDab[0].w>.001){
   for(int j=0;j<3;j++){
     vec3 d=p-coverDab[j].xyz;
     float s=length(vec2(.8*d.x-.6*d.z,d.y));
     float press=H(s/7.6)*coverDab[j].w;
     float depth=(.714*press-.106*H((s-11.)/3.)*coverDab[j].w);
     p-=vec3(.6,0.,.8)*depth;
     n=normalize(n-.021*press*(d-n*dot(n,d)));
   }
 }
`
function lift(x,y,z,v){
 if(v.x<=.002||z<=10||x<=5||y>=0||y<=-68)return 0
 const A=v.x,X=(x-36)/Math.max(.05,v.z)
 if(Math.abs(X)>=1)return 0
 const E=(1-X*X)**.69,h=v.y*A
 const up=y+34+X*2.25*A-A*(.38*sin(8.3*X)-.43*cos(4.5*X))
 const upper=up-6*E*h,lower=up+11.1*h*E*(1-.127*X)
 const crest=1.28*H((upper-1.86)/2.84)+1.66*H((lower+1.95)/3.1)
 const valley=H((up+1.37*E*h)/(1.08+4.22*E*h))
 return A*E*(crest-2.22*h*valley)
}
// Shared with the JS test of projected cheek and shaded lip. A change
// of this deformation has to pass the independent vertex-shader probe.
export function posePoint(u,position,fold,i,out){
 const ax=position.getX(i),ay=position.getY(i),az=position.getZ(i)
 const face=u.faceCue.value,act=u.yujiAct.value,side=Math.sign(ax)
 const lead=side*face.x,J=u.joy.value,G=sat(J),M=u.mouth.value,A=u.anger.value,b=face.y
 const K=sat(u.shut.value),k=sat(K+(1-K)*(.041*Math.max(0,lead)+.31*K*lead))
 let x=mix(ax,fold.getX(i),k),y=mix(ay,fold.getY(i),k),z=mix(az,fold.getZ(i),k)
 const q=Math.abs(x),r=y,V=ease(25,52,z)
 const bell=(a,h,s,t)=>H((q-a)/s)*H((r-h)/t)
 const pull=bell(22,-64,12,7)
 y+=V*(J*1.98*pull-M*8.3*(1-ease(-87,-61,y))-A*4.2*bell(18,14,16,8)+A*2.3*bell(54,18,18,7))
 x+=side*pull*J*3*V
 const span=sat((Math.abs(x)-9)/50),bow=4*span*(1-span)
 const reach=ease(-30,-8,y)*(1-ease(8,23,y)),arch=bell(20,17,22,8)*ease(2,12,q)
 const elevate=V*(reach*bow*(face.z+.53*lead+1.08*G+.56*b)+arch*(1.92*lead+.93*G-.83*b))
 z-=.012*elevate*(2*y+elevate)*reach;y+=elevate
 if(y<1&&z>6){
   const t=sat(M),free=face.w*ease(6,42,z),ang=.121*t*(1-.33*G)
   const hinge=(1-ease(-88,-52,y))*free,ay=y+22,az=z-6
   y+=hinge*(-az*sin(ang)+ay*(cos(ang)-1));z+=hinge*(ay*sin(ang)+az*(cos(ang)-1))
   x+=hinge*(1.69*face.x-.026*t*x)
   const pad=bell(39,-28,19,16),bunch=free*(1+.36*lead)*(.68*b+G)
   const jaw=bell(48,-55,15,19),cheek=bell(31,-18,18,7)
   y+=pad*(3.91*bunch-1.65*free*t)+1.12*bunch*cheek
   z+=.86*bunch*cheek+1.67*pad*bunch+jaw*free*(1.66*b-2.17*t)
   x+=side*jaw*free*(1.52*b-1.73*t)
   if(r< -39&&r> -100&&q<43){
     const width=19+7*G+3.9*t,curve=sat(1-(ax/width)**2)
     const lip=position.getY(i)+63-(2.9*t-1.2*G)-(5.8*G-2.1*A)*(1-curve)
     const gape=15.9*t*curve,outer=H((q-width)/9)*H(lip/8)
     y+=free*outer*(1.75*lead-1.04*b)
     z-=free*outer*(.73+.72*b+.47*G)
     z+=free*curve*(.64*H((lip-1.34)/2.21)+1.13*H((lip+gape+1.91)/2.49)-3.66*ease(-1,4,Math.min(-lip,lip+gape)))
   }
 }
 const along=sat((Math.abs(x)-11.2)/45.2),arc=4*along*(1-along)
 const temple=ease(2,10,Math.abs(x))*(1-ease(56,71,Math.abs(x)))
 const eye=ease(-22,-6,y)*(1-ease(-2,17,y))
 const smile=act.x*V*temple*eye*(11.1*arc-2.76*along*along)
 z-=.012*smile*(2*y+smile);y+=smile
 const jaw=V*(1-ease(-77,-43,y)),press=sat(act.y)
 const start=sat(-act.y)*V*bell(0,-66,35,19)
 x+=jaw*(act.z-.027*press*x)-.398*start*x
 y+=jaw*press*(3.2-4.7*ease(3,26,Math.abs(x)))+start*(.29*(y+63)-2.7*ease(2,21,q))
 z+=jaw*(.78*press-2.34*M*M)
 const raise=lift(ax,position.getY(i),position.getZ(i),u.lipCtl.value)
 return out.set(x+.6*raise,y,z+.8*raise)
}
export function inset(x,y,marks){
 if(!marks||marks[0].w<=.001)return 0
 let d=0
 for(const v of marks){
   const s=Math.hypot(x-.8*v.x+.6*v.z,y-v.y)
   d+=v.w*(.714*H(s/7.6)-.106*H((s-11)/3))
 }
 return d
}

// Project just the right lower quadrant of the real dense face mesh. A
// 2.5 mm bin indexes triangles; barycentric height is not quantized by bins.
const fields=new WeakMap()
function field(geometry){
 const {position,uv,fold}=geometry.attributes
 const stride=1+Math.round(1/uv.getX(1))
 const rows=1+Math.round(1/uv.getY(stride)),off=2*stride*rows
 const length=rows*stride
 const U=new Float64Array(length),V=new Float64Array(length),W=new Float64Array(length)
 const cache=new Float64Array(length),age=new Int32Array(length)
 const origin=vec(),posed=vec()
 const cells=Array.from({length:64*48},()=>[])
 const bin=x=>Math.floor((x+74)*.4),row=y=>Math.floor((y+108)*.4)
 let version=0,marks=null
 function emit(a,b,c){
   const x0=bin(Math.min(U[a],U[b],U[c])),x1=bin(Math.max(U[a],U[b],U[c]))
   const y0=row(Math.min(V[a],V[b],V[c])),y1=row(Math.max(V[a],V[b],V[c]))
   for(let y=Math.max(0,y0);y<=Math.min(47,y1);y++)
   for(let x=Math.max(0,x0);x<=Math.min(63,x1);x++)cells[x+y*64].push(a,b,c)
 }
 function bake(u){
   marks=u.coverDab.value;version++
   for(const cell of cells)cell.length=0
   const cols=Math.floor((stride-1)*.48)
   for(let j=0;j<rows;j++){
     for(let i=0;i<=cols;i++){
       const k=j*stride+i
       const p=posePoint(u,position,fold,off+k,posed)
       U[k]=.8*p.x-.6*p.z;V[k]=p.y;W[k]=.6*p.x+.8*p.z
       if(i&&j){emit(k-1-stride,k-1,k-stride);emit(k-1,k,k-stride)}
     }
   }
 }
 function depth(i){
   if(age[i]!==version){
      age[i]=version;cache[i]=W[i]-inset(U[i],V[i],marks)
   }
   return cache[i]
 }
 function distance(p){
   const x=.8*p.x-.6*p.z,y=p.y
   const i=bin(x),j=row(y)
   if(i<0||i>=64||j<0||j>=48)return 164
   const items=cells[i+64*j]
   let h=-1e9
   for(let k=0;k<items.length;k+=3){
     const a=items[k],b=items[k+1],c=items[k+2]
     const u=U[b]-U[a],v=V[b]-V[a],r=U[c]-U[a],s=V[c]-V[a]
     const det=u*s-v*r
     if(Math.abs(det)<1e-13)continue
     const dx=x-U[a],dy=y-V[a],l=(dx*s-dy*r)/det,m=(dy*u-dx*v)/det
     if(l< -1e-7||m< -1e-7||l+m>1.0000001)continue
     h=Math.max(h,(1-l-m)*depth(a)+l*depth(b)+m*depth(c))
   }
   return h< -1e8?164:.6*p.x+.8*p.z-h
 }
 return {bake,distance,press(){version++},origin}
}
export function posedCheek(a){
 const face=a.root.children.find(q=>q.material?.defines?.SKIN)
 if(!fields.has(face))fields.set(face,field(face.geometry))
 const F=fields.get(face)
 a.root.updateWorldMatrix(true,false)
 const inv=a.root.matrixWorld.clone().invert(),scale=a.root.getWorldScale(vec()).x
 F.bake(face.material.uniforms)
 return {gap:p=>scale*F.distance(F.origin.copy(p).applyMatrix4(inv)),press:F.press}
}

