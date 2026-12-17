import {unravel} from './blown.js'
import {T,vec,sat} from './math.js'

// One fitted, orthographic depth plate per exposure. Re-use the program
// responsible for skinning each visible surface (guide textures, folded
// lids, animal plumes, cloth), not its undeformed silhouette. Proxy draws
// do not move objects between parents or mutate the main renderer.
export function casterPlate(gl){
 const scene=new T.Scene(),light=new T.OrthographicCamera()
 const look=vec(),aim=vec(),axis=vec(),center=vec(),mat=new T.Matrix4(),transform=new T.Matrix4()
 const cache=new WeakMap(),frags=new WeakMap()
 const target=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),depthBuffer:true,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false
 })
 const params={stamp:{value:target.depthTexture},lightClip:{value:transform},pen:{value:new T.Vector4()},focal:{value:new T.Vector2(1,.5625)}}
 const basic=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 // The remnant must not cast an intact figure behind the receding edge.
 const maskDepth=`
   varying vec3 world;
   uniform float dust,clock;
   void main(){
     vec3 col=vec3(0.);
     ${unravel}{ }
     gl_FragColor=vec4(1.);
   }`
 function shadowMat(m){
  if(!m.isShaderMaterial)return basic
  if(!frags.has(m))frags.set(m,new T.ShaderMaterial({
     defines:{...m.defines},uniforms:m.uniforms,
     vertexShader:m.vertexShader,fragmentShader:m.uniforms.dust&&m.fragmentShader.includes('#ifdef WINTER_BODY')?maskDepth:'void main(){gl_FragColor=vec4(1.);}',
     side:T.DoubleSide,colorWrite:false
  }))
  return frags.get(m)
 }
 function bitmap(o){
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.material?.visible||o.material.transparent||!o.material.depthWrite)return
   let x=cache.get(o)
   if(!x){
    x=new T.Mesh(o.geometry,shadowMat(o.material))
    x.frustumCulled=false;x.matrixAutoUpdate=false;x.matrixWorldAutoUpdate=false
    cache.set(o,x)
   }
   x.geometry=o.geometry
   x.matrixWorld.copy(o.matrixWorld)
   scene.children.push(x)
 }
 function draw(cam,bodies,focus,street,place,daylight){
   const aspect=cam.aspect
   const half=Math.tan(cam.fov*Math.PI/360)
   params.focal.value.set(half*aspect,half)
   scene.children.length=0
   for(const node of bodies){
     if(!node.visible)continue
     node.updateWorldMatrix(true,true)
     node.traverseVisible(bitmap)
   }
   if(!scene.children.length||!focus||focus>17100){
    params.pen.value.set(0,0,0,0);return
   }
   const road=place==='road',setting=place==='sunset',hot=street==='fire',storm=street==='snow'
   const far=setting||road&&focus>2060
   const scale=sat(focus*1.19+210,455,10640)
   const size=gl.domElement.width>1950?4096:1024
   if(target.width!==size)target.setSize(size,size)
   if(setting)axis.set(.136,.714,-.9)
   else if(far)axis.set(-.47,1.,-.46)
   else if(hot)axis.set(.493,.994,.932)
   else if(storm)axis.set(-.39,1.,.19)
   else axis.copy(daylight).add(vec(.02,.30,.014))
   axis.normalize()
   const depth=scale*2.7+3400
   cam.getWorldDirection(look)
   center.copy(cam.position).addScaledVector(look,focus)
   light.position.copy(center).addScaledVector(axis,depth*.5)
   light.lookAt(center)
   // Snap only lateral movement. Subpixel tracking no longer makes a
   // stationary shadow grid crawl across a face as the lens tracks in.
   for(let k=0;k<2;k++){
     aim.set(1-k,k,0).applyQuaternion(light.quaternion)
     const cell=scale/size,d=center.dot(aim)
     light.position.addScaledVector(aim,cell*Math.round(d/cell)-d)
   }
   light.left=light.bottom=-scale*.5;light.top=light.right=scale*.5
   light.near=.1;light.far=depth
   light.updateProjectionMatrix();light.updateMatrixWorld()
   mat.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
   transform.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse).multiply(mat)
   const power=setting?.31:far?.27:hot?.28:storm&&bodies.length===3?.208:storm?.122:street?.208:road?.18:.153
   params.pen.value.set(power*sat((17100-focus)/2700),scale/size,depth,1/size)
   const previous=gl.getRenderTarget()
   try{gl.setRenderTarget(target);gl.render(scene,light)}
   finally{gl.setRenderTarget(previous)}
 }
 return {params,draw}
}

export const shading=`
 uniform sampler2D stamp;
 uniform vec4 pen;
 uniform vec2 focal;
 uniform mat4 lightClip;
 // The contact field normal is computed from the nearest screen-space
 // slope in each direction. A single edge must not stretch a normal from
 // the tip of a nose all the way to the sky.
 float viewDepth(vec2 uv){return 1./max(invZ(uv),.000004);}
 vec3 eyeP(vec2 uv,float d){return vec3((uv*2.-1.)*focal,-1.)*d;}
 float ambient(vec2 uv,float d){
   vec3 P=eyeP(uv,d);
   vec2 dx=vec2(invSize.x,0.),dy=vec2(0.,invSize.y);
   vec3 ex=eyeP(uv+dx,viewDepth(uv+dx))-P,wx=P-eyeP(uv-dx,viewDepth(uv-dx));
   vec3 ny=eyeP(uv+dy,viewDepth(uv+dy))-P,sy=P-eyeP(uv-dy,viewDepth(uv-dy));
   vec3 N=cross(abs(ex.z)<abs(wx.z)?ex:wx,abs(ny.z)<abs(sy.z)?ny:sy);
   N*=inversesqrt(max(.0000001,dot(N,N)));
   if(dot(N,P)>0.)N=-N;
   float mm=clamp(d*.049,7.4,113.);
   vec2 ticks=mm/(2.*d*focal);
   float total=0.;
   vec2 ray=vec2(.936,.352);
   for(int i=0;i<48;i++){
      ray=mat2(-.737369,.67549,-.67549,-.737369)*ray;
      float r=(float(i)+.67)/48.;
      vec2 st0=uv+ray*max(invSize*1.37,ticks*(.056+.86*r*r));
      vec3 hop=eyeP(st0,viewDepth(st0))-P;
      float l2=max(dot(hop,hop),.0001);
      float range=1.-smoothstep(.08,1.34,l2/(mm*mm));
      total+=range*max(0.,dot(N,hop)*inversesqrt(l2)-.119);
   }
   return min(.39,total*.027)*(1.-smoothstep(5700.,12400.,d));
 }
 float shapeShadow(vec2 uv,float raw){
   vec4 l=lightClip*vec4(uv*2.-1.,raw*2.-1.,1.);
   vec3 q=.5+.5*l.xyz/l.w;
   vec3 fence=min(q,1.-q);
   float fade=smoothstep(.004,.089,min(fence.x,min(fence.y,fence.z)));
   if(fade==0.)return 0.;
   // Slope bias in mm. The small penumbra sits at the blocker and
   // broadens proportionally to blocker / receiver separation.
   float bias=.802*pen.y+.36;
   vec2 a=pen.w*vec2(.78,.52);
   float sep=(q.z-texture2D(stamp,q.xy).r)*pen.z;
   float radius=2.84+min(26.,max(0.,sep-bias*2.)*.122/pen.y);
   float v=0.;
   for(int i=0;i<48;i++){
     float r=sqrt((float(i)+.7)/48.);
     a=mat2(-.737369,.67549,-.67549,-.737369)*a;
     float h=(q.z-texture2D(stamp,q.xy+a*r*radius).r)*pen.z;
     v+=smoothstep(bias,3.5*bias,h);
   }
   return fade*pen.x*v/48.;
 }
 vec3 shade(vec3 col,vec2 screen){
   float raw=texture2D(zTex,screen).x;
   float d=viewDepth(screen);
   if(pen.x<.0001||d>20100.||raw>=1.)return col;
   float occ=ambient(screen,d);
   float cover=shapeShadow(screen,raw);
   float key=smoothstep(.15,.72,dot(col,vec3(.26,.62,.12)));
   vec3 transmission=mix(vec3(.81,.93,1.),vec3(.82,.96,.79),key);
   vec3 bounced=vec3(.011,.014,.026)*(1.-key)*(.7*cover+.4*occ);
   return col*(1.-transmission*cover*(.64+.36*key))*(1.-occ*vec3(.929,1.,.94)*(.62+.31*key))+bounced;
 }
`
