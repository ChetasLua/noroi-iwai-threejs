// A single tessellated leaf, shared by all six hinges. Coordinates are mm
// in the unscaled plate, before the original -6.5 mm seating translation.
import {T,cos,sin,tau,ease,sat} from './math.js'
import {material} from './surface.js'

// The actual *outer* eyelid, not an ellipse fitted to the visible iris.
// The six central lid angles differ by only ±.0037 rad; use the mid-angle
// for their common die. The worst corner offset is then under .29 mm.
function die(x,y,r,tilt){
 const n=r>50?84:48,C=cos(tilt),S=sin(tilt)
 const arc=[]
 let px=1.109*r,py=.064*r
 for(let i=1;i<=n;i++){
  const c=cos(i*tau/n),s=sin(i*tau/n)
  const qx=r*1.109*c,qy=r*(.053*c*c+.025*c-.014+.696*s*Math.abs(s)+.102*s)
  const dx=qx-px,dy=qy-py
  arc.push([px,py,dx,dy,1/(dx*dx+dy*dy)])
  px=qx;py=qy
 }
 return (a,b)=>{
  const X=(a-x)*C+(b-y)*S,Y=(b-y)*C-(a-x)*S
  if(Math.abs(X)>1.11*r+24||Math.abs(Y)>.82*r+24)return 24
  let d2=576
  for(let i=0;i<n;i++){
   const e=arc[i],u=X-e[0],v=Y-e[1],t=sat((u*e[2]+v*e[3])*e[4])
   d2=Math.min(d2,(u-t*e[2])**2+(v-t*e[3])**2)
  }
  const c=X/(1.109*r),k=Math.max(0,1-c*c)
  const h=Math.abs(Y/r-(.053*c*c+.025*c-.014))
  return (h<.696*k+.102*Math.sqrt(k)?-1:1)*Math.sqrt(d2)
 }
}
const dies=[die(0,0,68,.12382),die(-54,66,26,-.34),die(52,68,30,.32),
            die(53,-68,22,-.24),die(-49,-65,32,.28)]
const bell=(x,w)=>Math.exp(-x*x/(w*w))
const inset=(x,y)=>Math.min(109-Math.max(Math.abs(x),Math.abs(y)),
 (201-Math.abs(x)-Math.abs(y))*Math.SQRT1_2)
function skin(x,y,side){
 const bevel=Math.max(0,Math.abs(x)-103,Math.abs(y)-103)
 return side*6.5*(1-.064*bevel)+.61*sin(x*.13+y*.22)*sin(y*.24-x*.13)
}

export function plate(){
 const g=new T.BufferGeometry(),P=[],I=[],A=[],U=[]
 function v(x,y,z,d,r,k){
  const i=P.length/3
  P.push(x,y,z);A.push(d,r,inset(x,y),k);U.push(x/218+.5,y/218+.5)
  return i
 }
 // The old chamfer folded an entire square of cells onto a diagonal.
 // End each row *at* the clipped perimeter; no collinear corner triangles.
 const rim=[93.8,95.45,97.05,98.65,100.1,101.7,103,104.5,106,107.5,109]
 const axis=[...rim.map(x=>-x).reverse(),...Array.from({length:93},(_,i)=>2*i-92),...rim]
 const N=axis.length-1,M=N+1
 for(let j=0;j<=N;j++){
  const y=axis[j],h=Math.min(109,201-Math.abs(y))
  for(let i=0;i<=N;i++){
   const x=h*axis[i]/109,edge=inset(x,y)
   let near=24,next=24
   for(const fn of dies){
    const d=fn(x,y)
    if(d<near){next=near;near=d}
    else if(d<next)next=d
   }
   // The two runs blend into a saddle only where they meet. The uncut
   // lip, eye seat, outer contour and back stay on the original surfaces.
   const merge=sat(1-(next-near)/5.5)
   const groove=near-1.375*merge*merge
   const flow=groove+.32*sin(x*.137+y*.23)+.17*cos(y*.27-x*.079)
   const orbit=ease(.1,2.2,near)*ease(9.1,15.1,edge)*
     (1.88*bell(flow-3.2,2.12)+.85*bell(flow-9.4,1.81)+.27*bell(flow-14.3,1.73))
   const border=ease(.25,2.51,edge)*ease(0,2.15,near)*
     (.93*bell(edge-7.63,1.36)+1.12*bell(edge-12.42,1.45))
   const a=v(x,y,skin(x,y,1)-orbit-border,groove,next-near,1)
   if(i&&j)I.push(a-M-1,a-M,a,a-M-1,a,a-1)
  }
 }
 // The exposed edge has its own normals. Back rings keep every boundary
 // sample but avoid storing a second dense relief grid inside the cube.
 const boundary=[]
 for(let i=0;i<N;i++)boundary.push(i)
 for(let i=0;i<N;i++)boundary.push(N+M*i)
 for(let i=0;i<N;i++)boundary.push(N*M+N-i)
 for(let i=0;i<N;i++)boundary.push((N-i)*M)
 const count=boundary.length
 function ring(scale,side,face){
  const first=P.length/3
  for(const id of boundary){
   const x=scale*P[id*3],y=scale*P[id*3+1]
   v(x,y,skin(x,y,side),24,24,face)
  }
  return first
 }
 function join(a,b){
  for(let j=0;j<count;j++){
   const q=(j+1)%count
   I.push(a+j,b+j,b+q,a+j,b+q,a+q)
  }
 }
 join(ring(1,1,0),ring(1,-1,0))
 let prev=ring(1,-1,-1)
 for(let i=1;i<14;i++){
  const cur=ring(i===1?103/109:(14-i)/14,-1,-1)
  join(prev,cur);prev=cur
 }
 const at=v(0,0,skin(0,0,-1),24,24,-1)
 for(let i=0;i<count;i++)I.push(prev+i,at,prev+(i+1)%count)
 g.setIndex(I)
 g.setAttribute('position',new T.Float32BufferAttribute(P,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
 g.setAttribute('tag',new T.Float32BufferAttribute(A,4))
 g.computeVertexNormals()
 return g
}

// The colour follows the cut, not an image-space mask. At the distant
// cage scale, prefilter gilding and pores against the projected footprint.
export const lamina=()=>material('#867779',`
 vec2 a=abs(p);
 float front=step(.5,D.w);
 float wall=1.-abs(D.w);
 float insetF=D.z;
 float res=max(.01,.5*length(fwidth(p)));
 float closeF=1.-smoothstep(.45,2.14,res);
 float smallF=1.-smoothstep(.81,3.91,res);
 float matrixF=noise(p*.021);
 float mottling=noise(.086*p+.56*matrixF);
 float fibre=noise(p*vec2(.21,.62)+.69*mottling);
 float variation=closeF*(fibre-.5);
 float crust=noise(vec2(p.x*.91,p.y*.59)+2.1*mottling);
 float pit=closeF*smoothstep(.721,.902,crust)*(.34+.66*fibre);
 float cut=D.x+.32*sin(p.x*.137+p.y*.23)+.17*cos(p.y*.27-p.x*.079);
 float flow=cut+.66*(mottling-.5)+.39*variation;
 float relief=front*smoothstep(9.1,15.1,insetF);
 float under=H((flow-3.2)/(1.78+.35*res));
 float seam=H((flow-9.4)/(1.29+.51*res));
 float high=H((flow-6.16)/(1.34+.34*res));
 float ash=.13*cos(flow*1.73+1.59*mottling)*smallF;
 float strain=H((clock-55.06)/.128)+H((clock-56.32)/.17);
 // Soft chalky islands and dark inclusions. Keep the plane between the
 // central socket and satellites quiet enough for the iris performance.
 col*=.537+.353*matrixF+.311*mottling+.199*variation-.421*pit;
 col+=direct*vec3(.081,.073,.064)*smoothstep(.37,.792,matrixF)*mottling;
 col*=1.-relief*(.53*under+.293*seam-.47*high-.32*ash*H((flow-7.)/9.));
 col*=1.-front*(1.-smoothstep(-2.61,4.25,flow))*.61;
 col+=vec3(.119,.029,.053)*relief*under*(.5+.68*mottling);
 col+=vec3(.38,.087,.047)*relief*strain*H((flow-2.6)/3.2);
 // Localized fractures follow webs under tension rather than a family
 // of identical straight rays that continue over neighbouring panels.
 float fault=D.y-1.54-1.04*sin(5.13*matrixF)-.81*(mottling+variation);
 float fracture=H(fault/(.62+.52*res))*smallF*front;
 fracture*=smoothstep(1.4,5.4,flow)*(1.-smoothstep(13.,19.7,flow));
 col*=1.-.62*fracture;
 col+=direct*vec3(.19,.131,.082)*relief*high*(.17+.83*mottling);
 // Two channels cut into the rolled edge. Some of the alloy is still in
 // the groove even where its proud surface has worn away.
 float d=insetF+.61*(mottling-.5)+.29*variation;
 float depth=H((d-7.63)/(1.09+.53*res))+.83*H((d-12.42)/(1.17+.47*res));
 float weather=noise(p*.241+vec2(.24,1.56)*fibre)*closeF+.56*(1.-closeF);
 float chip=smoothstep(.176,.587,.24*matrixF+.51*weather+.25*mottling-.22*pit);
 float plateF=1.-wall;
 col*=1.-.572*depth*plateF;
 col*=.51+.49*smoothstep(.31,4.62,d);
 float edging=H((d-4.91)/(1.04+.41*res))+.53*H((d-10.07)/(.73+.49*res));
 float gild=edging*plateF*(.12+.88*chip)/(1.+.28*res);
 // Small chased almond at each mid-rail. The dark nick is the join;
 // its two flanks only return light at a favourable view angle.
 float along=min(a.x,a.y);
 float almond=length(vec2(along*.257,(insetF-7.67)*.919))+.12*variation;
 float chase=front*smallF*H((almond-2.16)/(.37+.41*res));
 float pin=front*smallF*H((along-11.3)/1.31)*H((insetF-7.7)/1.41);
 float faceF=powc(dot(n,hv),11.);
 vec3 brass=mix(vec3(.302,.161,.082),vec3(.881,.653,.318),.41+.39*mottling+.15*weather);
 brass*=.23+.62*direct+.36*faceF;
 brass+=vec3(.179,.319,.419)*rim*(.23+.62*edge);
 col+=brass*(gild+.73*chase+.69*pin);
 col+=key*.161*shine*(.31+gild)*smallF+shineEdge*.24;
`,{defs:{TAGGED:1}})
