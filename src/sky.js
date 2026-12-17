import {T,group,vec,PI,tau,random,add,sin,cos,abs,ell} from './math.js'
import {sun,material,cloth} from './surface.js'
import {cloudCode} from './cloud.js'
const box=new T.BoxGeometry(1,1,1)
const layer=(v)=>({value:v})
export function skyfield(renderer,scene,baked){
 const params={clock:sun.clock,night:layer(0),omens:layer(0),heat:layer(0),twilight:layer(0),voidness:layer(0),floorY:layer(-870),sand:layer(0),bank:layer(0),rot:layer(new T.Matrix3()),field:layer(new T.Vector2()),ball:layer(vec(0,0,0)),cloud:layer(baked)}
 const panel=new T.PlaneGeometry(2,2)
 const vertex='varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,.99999,1.);}'
 if(!baked){
   const w=location.search.includes('quick')?1792:4096
   const target=new T.WebGLRenderTarget(w,w/2,{depthBuffer:false})
   const q=new T.Mesh(panel,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:cloudCode+'\nvarying vec2 coord; void main(){gl_FragColor=vec4(skyAt(coord),1.);}'}))
   q.frustumCulled=false
   renderer.setRenderTarget(target);renderer.render(q,new T.Camera());renderer.setRenderTarget(null)
   params.cloud.value=target.texture
 }
 params.cloud.value.wrapS=T.RepeatWrapping
 const shader=`
 uniform float night,heat,twilight,omens,voidness,floorY,clock,sand,bank;
 uniform sampler2D cloud;
 uniform vec2 field;
 uniform mat3 rot;
 uniform vec3 ball;
 varying vec2 coord;
 float H(float f){return exp(-f*f);}
 float hash(vec2 v){vec3 k=fract(v.xyx*vec3(.17,.28,.147));k+=dot(k.xyz,k.yzx+23.4);return fract((k.x+k.y)*k.z);}
 float wash(vec2 p){
  vec2 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);
  return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
 }
 vec3 worldSky(vec3 ray){
  vec2 p=vec2(atan(ray.x,-ray.z)*.159155+.5+clock*.00094+bank,asin(clamp(ray.y,-1.,1.))*.61728+.12);
  vec3 y=texture2D(cloud,p).rgb;
  float day=clamp(1.-twilight,0.,1.);
  vec3 sunset=mix(vec3(1.,.398,.34),vec3(.243,.178,.48),smoothstep(.0,.52,ray.y))*y;
  sunset+=vec3(1.,.41,.124)*exp(-abs(ray.y-.055)*9.);
  float stars=pow(hash(floor(p*vec2(2050.,830.))),93.)*smoothstep(-.04,.28,ray.y);
  vec3 midnight=(y*y*.21+vec3(.004,.015,.073))*mix(vec3(.63,.82,1.48),vec3(2.6,.176,.32),heat);
  vec3 z=mix(mix(y,sunset,twilight),midnight,night)+stars*night*.65;
  vec3 lunar=normalize(vec3(.228,.25,-1.));
  float d=length(ray-lunar);
  vec3 lamp=mix(vec3(.83,.93,1.),vec3(1.,.142,.16),heat);
  z+=night*lamp*(H(d/.172)*.56+1.-smoothstep(.087,.088,d));
  float m=abs(ray.y+.053*sin(ray.z*6.+clock*.13));
  vec3 space=mix(vec3(.04,.41,.97),vec3(.79,.036,.167),heat);
  float v=pow(abs(sin(51.*m+6.*ray.x+clock*.46)),7.);
  return mix(z,space*(.095+.2*y.b+H(m/.026)*.47+v*H(m/.29)*.19)+stars*.72+vec3(.061,.03,.084),voidness);
 }
 void main(){
  vec3 ray=normalize(rot*vec3((coord-.5)*field,-1.));
  if(omens>.5){
    vec2 plane=vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.,1.)));
    vec2 k=plane*vec2(3.6,6.2)+vec2(-.067,.123)*clock;
    float d=wash(k+14.49);
    float sooty=.64*wash(k+1.3*d)+.249*wash(k*2.7-vec2(1.,.12)*d)+.104*wash(k*7.94+clock*.043);
    float emberGlow=H((plane.y+.036+.15*sooty+.11*plane.x)/.21);
    vec3 inferno=mix(vec3(.043,.018,.078),vec3(.447,.039,.136),sooty*.73+emberGlow*.41);
    inferno+=vec3(.672,.127,.042)*smoothstep(.48,.87,sooty)*emberGlow;
    inferno+=vec3(.426,.063,.085)*H(length((plane-vec2(.266,.019))*vec2(.61,1.))/.092);
    gl_FragColor=vec4(inferno,1.);
    return;
  }
  vec3 sky=worldSky(ray);
  if(ray.y<-.0001&&voidness<.98&&cameraPosition.y>floorY){
   float t=(floorY-cameraPosition.y)/ray.y;
   vec3 p=cameraPosition+ray*t;
   vec2 x=p.xz;
   float phase=clock*1.4;
   float f=sin(x.x*.021+x.y*.068+phase)+.55*cos(.104*x.y-.019*x.x+clock)+sin(.0042*x.x+.016*x.y+phase);
   vec3 refl=worldSky(normalize(vec3(ray.x+.007*f,-ray.y+.015*f,ray.z)));
   vec2 k=x/1024.,grid=abs(fract(k)-.5)/max(fwidth(k),.00001);
   float seam=1.-smoothstep(.21,1.52,min(grid.x,grid.y));
   vec3 ground=mix(refl*.79+vec3(.15,.14,.103),vec3(.048,.041,.104)+refl*.69,night);
   ground*=1.-seam*.37;ground+=.019*f;
   float r=length(x-ball.xz);
   float shadow=H(r/506.)+.34*H(r/126.);
   ground*=1.-.55*shadow;
   ground+=H((r-mod(clock*476.,2079.))/11.)*.11;
   float far=smoothstep(32000.,178000.,t);
   vec2 b=vec2(atan(ray.x,-ray.z),ray.y+.016*sin(17.*ray.x-clock*.66));
   float h=wash(b*13.)*.53+wash(7.+b*24.)*.32+wash(b*63.+clock*.06)*.15;
   vec3 grass=mix(vec3(.082,.331,.263),vec3(.91,1.,.579),h);
   grass+=vec3(.36,.263,.093)*smoothstep(.56,.884,h);
   grass=mix(grass,sky*.84+vec3(.19,.21,.08),smoothstep(-.26,-.005,ray.y)*.856);
   ground=mix(ground,grass*(1.-shadow*.63),sand);
   sky=mix(ground,sky,max(far,voidness));
  }
  gl_FragColor=vec4(sky,1.);
 }`
 const back=new T.Mesh(panel,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:shader,uniforms:params,depthWrite:false,depthTest:false}))
 back.frustumCulled=false;back.renderOrder=-1000;scene.add(back)
 const R=random(847)
 const blocks=group(scene)
 const city=new T.InstancedMesh(box,new T.ShaderMaterial({uniforms:params,vertexShader:`
 varying vec3 pos,loc,n,inst;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  pos=p.xyz;loc=position;n=normal;inst=instanceMatrix[3].xyz;
  gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,fragmentShader:`
 uniform float heat,night,twilight;
 varying vec3 pos,loc,n,inst;
 float h(vec2 p){vec3 q=fract(p.xyx*vec3(.103,.199,.139));q+=dot(q,q.yzx+21.);return fract(q.z*(q.x+q.y));}
 void main(){
  vec2 axis=vec2(n.x==0.?pos.x:pos.z,pos.y);
  vec2 unit=axis/vec2(303.,461.);
  vec2 key=floor(unit);
  float w=h(key+inst.zx);
  vec2 f=fract(unit);
  float win=step(.19,f.x)*step(.305,f.y)*step(f.y,.926)*step(abs(n.y),.1);
  float a=length(cameraPosition-pos);
  vec3 mist=mix(vec3(.113,.205,.422),vec3(.38,.062,.129),heat);
  vec3 c=mix(vec3(.214,.293,.395),vec3(.026,.033,.088),night)*(.73+.42*n.z+.31*h(inst.xz));
  float wt=step(.67,w+.07*n.z);
  float blinds=sin(f.y*63.+w*16.)*.057;
  float office=(.12+w*.64*wt+blinds)*(.56+.39*n.z);
  float extrusion=smoothstep(.11,.14,f.x)-smoothstep(.19,.22,f.x);
  c+=win*mix(vec3(.136,.244,.39),vec3(.87,.611,.375),step(.78,w))*office;
  c+=vec3(.146,.187,.421)*(.36+.22*n.z)*extrusion;
  c+=vec3(.131,.087,.189)*(.069+.85*step(.915,f.y))*(.35+.54*h(key*vec2(0.,1.)+inst.z));
  c*=1.-.46*step(.986,f.x);
  c+=win*pow(h(floor(unit.yx/vec2(1.,13.))),17.)*vec3(1.,.08,.14);
  c=mix(c,mist,1.-exp(-a*.000036));
  gl_FragColor=vec4(c,1.);
 }`}),308)
 const M=new T.Matrix4()
 for(let i=0;i<308;i++){
  let a=i*2.399963,d=R(11100,57200),x=d*sin(a),z=d*cos(a),h=R(2600,16200)
  M.makeScale(R(2020,5320),h+9410,R(2120,5180)).setPosition(x,h/2-8700,z)
  city.setMatrixAt(i,M)
 }
 blocks.add(city)
 const roof=group(scene)
 const panelMat=cloth('#393956')
 for(let i=0;i<4;i++){
  let g=group(roof);g.rotation.y=i*PI/2
  const bar=(x,y,z,w,h,d)=>add(g,box,panelMat,x,y,z).scale.set(w,h,d)
  bar(0,-881,6900,13800,28,30);bar(0,45,6900,13800,32,30);bar(0,-418,6900,13800,14,11)
  for(let j=-12;j<=12;j++)bar(560*j,-428,6900,28,949,28)
 }
 return {params,frame(cam,{city=false,air=false,time=0,omens=0,weather=0,heat=0,twilight=0,voidness=0,floor=-870,grass=0,bank=0}={}){
  roof.visible=city&&!air;blocks.visible=city
  cam.updateMatrixWorld()
  params.rot.value.setFromMatrix4(cam.matrixWorld)
  params.field.value.set(2/cam.projectionMatrix.elements[0],2/cam.projectionMatrix.elements[5])
  params.omens.value=omens;params.night.value=weather;params.heat.value=heat;params.twilight.value=twilight;params.voidness.value=voidness;params.floorY.value=floor;params.sand.value=grass;params.bank.value=bank
 }}
}

