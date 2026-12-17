// Metering happens on the GPU output, not on an imported frame.
// Negative field channels (32 x 18) are bilinear and use a 5x5 low-pass
// support. Shutter sub-exposures all use one set of measurements.
import {T} from './math.js'
import {W,H,nx,ny,readFields,correction,repairMap} from './assess.js'
import {sun} from './surface.js'
const quadCode='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
const u=v=>({value:v})
const mesh=(body,uniforms)=>{
 const q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,vertexShader:quadCode,fragmentShader:'varying vec2 uv0;\n'+body
 }));q.frustumCulled=false;return q
}
export function negative(){
 const planes=Array.from({length:3},()=>{
   const t=new T.DataTexture(new Uint8Array(nx*ny*4),nx,ny,T.RGBAFormat)
   t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
   return t
 })
 return {planes,uniforms:{fieldA:u(planes[0]),fieldB:u(planes[1]),fieldC:u(planes[2]),responseGain:u(0)}}
}
export function cameraMeter(gl,post){
 const g=gl.getContext(),camera=new T.Camera(),sample=new T.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:false})
 const base=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false})
 const retake=base.clone(),reserve=base.clone(),master=base.clone()
 const probe={source:u(null),range:u(post.depth),nearPlane:u(1),focalDistance:u(1)}
 const pixels=new Uint8Array(W*H*4),referenceDepth=new Uint8Array(W*H)
 const sense=mesh(`
 uniform sampler2D source,range;
 uniform float nearPlane,focalDistance;
 void main(){
   vec2 dx=vec2(1./${W}.,1./${H}.);
   vec3 c=vec3(0.);
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) c+=texture2D(source,uv0+dx*vec2(float(i),float(j))/3.).rgb;
   float inv=(1.-texture2D(range,uv0).x)/nearPlane+.000004;
   gl_FragColor=vec4(c/9.,clamp(inv*focalDistance/3.,0.,1.));
 }`,probe)
 const copyU={image:u(null)},blit=mesh('uniform sampler2D image;void main(){gl_FragColor=texture2D(image,uv0);}',copyU)
 const repair=new T.DataTexture(new Uint8Array(nx*ny*4),nx,ny,T.RGBAFormat)
 repair.minFilter=repair.magFilter=T.LinearFilter;repair.needsUpdate=true
 const relief=new T.DataTexture(new Uint8Array(nx*ny*4),nx,ny,T.RGBAFormat)
 relief.minFilter=relief.magFilter=T.LinearFilter;relief.needsUpdate=true
 const printU={...post.film.uniforms,localMeter:u(relief),restraint:u(repair),feedback:u(0),source:u(null),stepPx:u(new T.Vector2()),moment:u(0),adjust:u(1)}
 const lens=mesh(optical,printU)
 let w=0,h=0,first=null
 function resize(){
   w=gl.domElement.width;h=gl.domElement.height
   for(const t of [base,retake,reserve,master])t.setSize(w,h)
   printU.stepPx.value.set(1/w,1/h)
 }
 function copy(src,dst=null){
    copyU.image.value=src.texture;gl.setRenderTarget(dst);gl.render(blit,camera)
 }
 function meter(plate,geo,thumb=false){
   probe.source.value=plate.texture;probe.nearPlane.value=geo.near;probe.focalDistance.value=geo.focus
   gl.setRenderTarget(sample);gl.render(sense,camera)
   gl.readRenderTargetPixels(sample,0,0,W,H,pixels)
   const error=g.getError()
   if(error||g.isContextLost())throw Error('Frame meter: GL '+error)
   // Re-use only the geometric footprint. Otherwise a 90-degree shutter's
   // trailing pose can switch which surface a pixel is attributed to.
   if(plate===base){
     for(let k=0,i=3;i<pixels.length;k++,i+=4)referenceDepth[k]=pixels[i]
   }else{
     for(let k=0,i=3;i<pixels.length;k++,i+=4)pixels[i]=referenceDepth[k]
   }
   const fields=readFields(pixels,geo,plate===base?null:first)
   if(plate===base)first=fields
   if(thumb){
     const snap=new OffscreenCanvas(W,H),ctx=snap.getContext('2d')
     const raw=new Uint8ClampedArray(W*H*4)
     for(let y=0;y<H;y++)raw.set(pixels.subarray(y*W*4,(y+1)*W*4),(H-1-y)*W*4)
     for(let i=3;i<raw.length;i+=4)raw[i]=255
     ctx.putImageData(new ImageData(raw,W,H),0,0)
     fields.preview=snap
   }
   return fields
 }
 function read(settings){
   post.film.uniforms.responseGain.value=settings?.gate||0
   const g=settings?.gain||[0,0,0,0]
   sun.filmFill.value.fromArray(g)
 }
 function apply(fields,spots,geo,amount=1){
   const settings=correction(fields,spots,geo,post.film.planes,amount)
   read(settings)
   return +settings.gate.toFixed(4)
 }
 function revise(proof,decision,spots,residual){
   repairMap(proof,decision,spots,residual,repair,relief)
   printU.feedback.value=1
 }
 function expose(frame,src,dst,factor=1){
   printU.source.value=src.texture;printU.moment.value=(frame%101)*.803
   printU.adjust.value=factor
   gl.setRenderTarget(dst);gl.render(lens,camera)
 }
 return {base,retake,reserve,master,meter,resize,apply,expose,copy,revise,reset:()=>{first=null;printU.feedback.value=0;read(null)}}
}
const optical=`
 uniform sampler2D source,fieldA,fieldB,fieldC;
 uniform vec2 stepPx;
 uniform float moment,adjust,responseGain,feedback;
 uniform sampler2D restraint,localMeter;
 float Y(vec3 x){return dot(x,vec3(.223,.689,.088));}
 vec3 falloff(vec3 x){return max(x-.739,vec3(0.));}
 float rng(vec2 p){vec3 q=fract(p.xyx*vec3(.1099,.1051,.1327));q+=dot(q,q.yzx+53.89);return fract((q.x+q.y)*q.z);}
 void main(){
   vec2 xy=uv0;
   vec3 original=texture2D(source,xy).rgb;
   if(responseGain<.001){gl_FragColor=vec4(original,1.);return;}
   vec4 a=texture2D(fieldA,xy),b=texture2D(fieldB,xy),c=texture2D(fieldC,xy);
   vec2 radius=stepPx*max(1.,.00051/stepPx.y),jx=vec2(radius.x,0.),jy=vec2(0.,radius.y);
   vec3 near0=.25*(texture2D(source,xy-jx).rgb+texture2D(source,xy+jx).rgb+
     texture2D(source,xy-jy).rgb+texture2D(source,xy+jy).rgb);
   vec3 near1=.25*(texture2D(source,xy-jx-jy).rgb+texture2D(source,xy+jx-jy).rgb+
     texture2D(source,xy-jx+jy).rgb+texture2D(source,xy+jy+jx).rgb);
   vec3 hood=near0*.723+near1*.277;
   vec3 wide=vec3(0.),glare=vec3(0.);
   vec2 ray=vec2(.264,.965);
   for(int j=0;j<10;j++){
     vec3 s=texture2D(source,xy+ray*radius*mix(2.9,12.3,float(j)/9.)).rgb;
     wide+=.1*s;glare+=.1*falloff(s);
     ray=mat2(-.737369,.675490,-.675490,-.737369)*ray;
   }
   float light=Y(original),remainder=light-Y(hood);
   float gradient=smoothstep(.005,.137,abs(remainder));
   float star=smoothstep(.095,.533,remainder);
   // Approximate finite photosite and dispersive fringe, keeping the
   // centre of broad pen strokes dark. Only chroma is diffused for colour.
   vec3 image=mix(original,hood, .046 + gradient*(.107+.30*a.a+.253*b.x*star)+.081*c.y);
   vec3 hue=(hood-Y(hood))-(image-Y(image));
   image+=hue*(.035+.27*b.y);
   image+=vec3(1.,.528,.337)*glare*(.062+.149*b.x+.07*a.y)*(1.-image);
   float y=Y(image);
   float band=clamp(y-Y(wide),-.073,.073);
   image+=band*(.024+.169*b.w)*(1.-gradient);
   float maximum=max(max(image.r,image.g),image.b);
   float chroma=maximum-min(min(image.r,image.g),image.b);
   float saturation=smoothstep(.2,.86,chroma)*(.032+.092*a.z)+c.w*.094*(1.-smoothstep(.12,.47,y));
   image=mix(image,vec3(y),saturation);
   // Neutral toe, locally lifted with indirect colour, not a screen fade.
   float low=(1.-smoothstep(.03,.322,y))*smoothstep(.004,.071,y);
   image+=vec3(.013,.017,.024)*low*(.151+a.x+.25*c.w);
   // The top of each channel rolls over independently.
   vec3 upper=max(image-.75,vec3(0.));
   image-=upper*upper*vec3(.53,.57,.56)*(.114+.791*a.y);
   // Per-frame, luminance-shaped grain. Energies are in display units.
   vec2 pp=gl_FragCoord.xy+vec2(moment*11.1,moment*13.21);
   float noise=(rng(floor(pp))-.5)+.73*(rng(floor(pp*.669)+81.252)-.5);
   float mids=4.*clamp(y,0.,1.)*(1.-clamp(y,0.,1.));
   image+=noise*(.006+.018*b.z+.002*a.a)*(.37+.59*mids);
   // A near overlap gets a sub-pixel transition, not a global blur.
   // Add small-scale contrast only on broad unsaturated gradations.
   if(feedback>.5){
     vec4 f=texture2D(restraint,xy);
     float limit=1.-smoothstep(.139,.34,abs(remainder));
     vec4 readout=texture2D(localMeter,xy);
     vec3 mid=.224*hood+.776*image;
     image=mix(image,mid,f.x*(.41+.59*limit));
     float wideEdge=smoothstep(.024,.152,abs(Y(image)-Y(wide)));
     image-=clamp(image-wide,vec3(-.126),vec3(.126))*(.107*f.x*max(wideEdge,gradient));
     // Restore the light-and-shade roll across a fold, without
     // artificially outlining both sides of its silhouette.
     float spread=clamp(Y(image)-readout.x,-.066,.066);
     float relief=(.047+.214*readout.y)*(1.-.57*readout.z);
     float boundary=1.-smoothstep(.115,.38,abs(Y(image)-readout.x));
     image+=(band*.197+spread*relief*boundary)*f.y*(1.-.722*gradient)*(1.-star);
     image+=vec3(.019,.026,.032)*f.z*low;
     image-=vec3(.006,.018,.026)*f.w*smoothstep(.621,.966,y);
   }
   gl_FragColor=vec4(mix(original,image,clamp(responseGain*adjust,0.,1.)),1.);
 }`

