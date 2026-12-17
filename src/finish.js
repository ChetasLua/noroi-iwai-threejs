import {throat} from './tunnel.js'
import {negative} from './response.js'
import {T,vec} from './math.js'
import {casterPlate,shading} from './lightspace.js'
// Small HDR-like glow pyramid, then a single lens pass. Tints are in display space.
export function finish(gl){
 const frame=new T.WebGLRenderTarget(16,9,{samples:4,depthTexture:new T.DepthTexture(16,9,T.UnsignedIntType)})
 // A second view of the exact same scene at the same instant with the
 // actor out of the gate. No plate is loaded or sampled from disk.
 const memory=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const chain=[2,4,8,16,32].map(()=>new T.WebGLRenderTarget(16,9,{depthBuffer:false}))
 const screenCamera=new T.Camera(), panel=new T.PlaneGeometry(2,2)
 const quad=(uniforms,shader)=>{
  const q=new T.Mesh(panel,new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 st;void main(){gl_Position=vec4(position,1.);st=uv;}',
   fragmentShader:'varying vec2 st;\n'+shader}))
  q.frustumCulled=false;return q
 }
 const U=x=>({value:x}),d={src:U(frame.texture),stepUV:U(new T.Vector2()),first:U(1)}
 const down=quad(d,`
 uniform sampler2D src;
 uniform vec2 stepUV;
 uniform float first;
 void main(){
  vec2 r=stepUV*vec2(1.,-1.);
  vec3 c=.25*(texture2D(src,st-stepUV).rgb+texture2D(src,st+stepUV).rgb+texture2D(src,st-r).rgb+texture2D(src,st+r).rgb);
  float bright=max(c.r,max(c.g,c.b));
  c*=mix(1.,smoothstep(.53,1.,bright)*smoothstep(.15,.78,dot(c,vec3(.38))),first);
  gl_FragColor=vec4(c,1.);
 }`)
 const caster=casterPlate(gl)
 const film=negative()
 const u={clearGlass:U(null),empty:U(0),follow:U(0),...caster.params,...film.uniforms,invSize:U(new T.Vector2()),dusk:U(0),outline:U(1),nearGate:U(0),clip:U(1),sumi:U(0),slope:U(0),zTex:U(frame.depthTexture),sharp:U(0),aperture:U(0),gravity:U(0),src:U(frame.texture),g1:U(chain[1].texture),g2:U(chain[3].texture),g3:U(chain[4].texture),
  beam:U(vec()),tint:U(vec()),clock:U(0),flash:U(0),fuzz:U(0),iris:U(0),strength:U(0),lash:U(0),focus:U(new T.Vector2()),fall:U(0),split:U(0)}
 const plane=quad(u,`
 uniform sampler2D src,g1,g2,g3,zTex,clearGlass;
 uniform float empty;
 uniform sampler2D fieldA,fieldB,fieldC;
 uniform float responseGain;
 uniform float follow,nearGate,dusk,sharp,aperture,gravity,clip,outline,sumi,slope;
 uniform vec2 invSize;
 float invZ(vec2 p){return (1.-texture2D(zTex,p).r)/clip+.000004;}
 ${shading}
 float lineEdge(vec2 uv,vec2 stepSize,float dz){
   float a=invZ(uv+stepSize), b=invZ(uv-stepSize);
   float curvature=abs((a-dz)+(b-dz))/max(.000013,dz);
   float ridge=min(abs(a-dz),abs(b-dz))/max(.000013,dz);
   // A single resolved depth sample does not imply solid ink coverage.
   // Darken actual colour boundaries and ease off at subpixel whiskers.
   vec3 C=texture2D(src,uv).rgb;
   vec3 A=texture2D(src,uv+stepSize).rgb;
   vec3 B=texture2D(src,uv-stepSize).rgb;
   float edge=max(length(C-A),length(C-B));
   float contourWeight=mix(.89,.147,smoothstep(.121,.693,ridge));
   return smoothstep(.022,.078,curvature)*contourWeight*mix(.34,1.,smoothstep(.013,.133,edge));
 }
 uniform float clock,flash,fuzz,iris,strength,lash,fall,split;
 uniform vec3 beam,tint;
 uniform vec2 focus;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.0931,.1132,.101));q+=dot(q,q.yzx+21.87);return fract((q.x+q.y)*q.z);}
 float H(float x){return exp(-x*x);}
 const vec2 aspect=vec2(1.77778,1.);
 void main(){
   vec4 densities=texture2D(fieldA,st)*responseGain;
   vec4 remote=texture2D(fieldC,st)*responseGain;
   vec2 p=(st-.5)*aspect,c=(st-focus)*aspect;
   float r=length(c);
   vec2 screen=st;
   float shellK=0.,wakeK=0.,eyeK=0.;
   if(clock>=98.25&&clock<98.87){
     float dtK=clock-98.25;
     float frontK=(6.886-1.79*dtK)*dtK;
     float k=r-frontK+.008*sin(17.*c.x+24.*c.y)+.003*sin(49.*c.y-11.*c.x);
     float spreadK=.017+.098*dtK;
     eyeK=smoothstep(0.,.033,dtK)*(1.-smoothstep(.112,.496,dtK));
     shellK=(H(k/spreadK)-.42*H((k+.036)/(.86*spreadK)))*eyeK;
     wakeK=H((k+.046)/.087)*eyeK;
     vec2 travel=c/max(.081,r);
     screen-=travel*(.0071*shellK+.0026*wakeK)/aspect;
   }
   if(gravity>0.){
     float displacement=gravity*(.057*H((r-.244)/.139)+.008*sin(66.*r-clock*14.)*H((r-.31)/.27));
     screen+=displacement*c/aspect;
   }
   vec2 offset=p*(.00046+.0024*fuzz+.0034*lash)*(.5+dot(p,p));
   vec3 col=vec3(texture2D(src,screen+offset).r,texture2D(src,screen).g,texture2D(src,screen-offset).b);
   col=shade(col,screen);
   float defocus=0.;
   if(aperture>.001){
     float delta=abs(1.-sharp*(invZ(screen)));
     float blur=smoothstep(.047+(.017*smoothstep(900.,2710.,sharp)),.438+.248*smoothstep(900.,3270.,sharp),delta)*aperture;
     // A near lock also throws its defocused lip *over* the more distant
     // fabric. Include a comparable near neighbour in the kernel support.
     if(delta>.077){
       vec2 s=vec2(.00178,0.);
       float neighbour=0.;
       for(int i=0;i<8;i++){
         float deltaFront=sharp*invZ(screen+s/aspect)-1.;
         neighbour+=max(deltaFront-(sharp*invZ(screen)-1.),0.);
         s=mat2(.7071068,.7071068,-.7071068,.7071068)*s;
       }
       blur=max(blur,.293*smoothstep(.034,.398,neighbour));
     }
     // Stopping down in the near field allows two hands to remain
     // legible in front of a face. Far objects retain their large discs.
     if(nearGate>.0){
       float nearCone=smoothstep(.137,.473,sharp*invZ(screen)-1.);
       float subject=1.-smoothstep(.282,.63,1.-sharp*invZ(screen));
       blur*=1.-nearGate*subject*(1.-nearCone*.362);
     }
     blur*=1.+.28*remote.y*smoothstep(.12,.92,delta);
     defocus=blur;
     if(blur>.002){
      vec3 accum=col;float total=1.;
      float seed=hash(gl_FragCoord.xy)*6.283185;
      vec2 radial=vec2(sin(seed),cos(seed));
      for(int i=1;i<=64;i++){
       radial=mat2(-.737369,.67549,-.67549,-.737369)*radial;
       vec2 s=screen+sqrt(float(i))*.00172*blur*radial/aspect;
       s.y+=follow*smoothstep(.14,.38,delta)*radial.y*sqrt(float(i)/64.);
       float d=abs(1.-sharp*(invZ(s)));
       vec3 b=texture2D(src,s).rgb;
       float weight=(.035+smoothstep(.036,.341,d))*(1.+2.65*dot(b,b));
       accum+=b*weight;total+=weight;
      }
      col=mix(col,accum/total,smoothstep(.0,.221,blur));
     }
   }
   if(outline>0.){
     float z=invZ(screen);
     vec2 dd=invSize*max(.74,.000742/invSize.y);
     float contour=max(lineEdge(screen,vec2(dd.x,0.),z),lineEdge(screen,vec2(0.,dd.y),z));
     float strength=outline*contour*smoothstep(.000071,.000235,z)*(1.-.972*smoothstep(.037,.283,defocus));
     strength*=1.-.33*densities.a-.32*remote.x*(.15+.85*smoothstep(.012,.51,defocus));
     col=mix(col,col*.145+vec3(.024,.016,.047),strength);
   }
   float vel=.014*lash*smoothstep(.07,.81,r);
   if(lash>.003){
     vec3 a=vec3(0.);
     for(int i=1;i<=7;i++)a+=texture2D(src,st+c/aspect*vel*float(i)).rgb;
     col=mix(col,a/7.,lash*.68);
     float arc=atan(c.y,c.x)*130.;
     float strip=hash(vec2(floor(arc*2.),floor(clock*30.)));
     col+=smoothstep(.958,1.,strip)*smoothstep(.28,.98,r)*vec3(.77,.86,1.)*lash;
   }
   vec3 glow=.36*texture2D(g1,st).rgb+.39*texture2D(g2,st).rgb+.45*texture2D(g3,st).rgb;
   col+=glow*strength*(1.-col*.64)*(1.-densities.g*.409);
   col+=remote.b*vec3(.018,-.003,-.013)*smoothstep(.53,.83,col.r)*smoothstep(.18,.4,col.g);
   // Veiling reflection from the bright parts of the scene. Preserve
   // black density in the centre while admitting warm off-axis light.
   vec3 surround=texture2D(g3,screen).rgb;
   float highKey=dot(surround,vec3(.378,.52,.102));
   float warmth=.052*smoothstep(.1,.56,highKey)*smoothstep(.028,.693,dot(p,p)+p.y*.25);
   col+=vec3(1.,.658,.34)*warmth*(1.-col*.76);
   col+=(col-.46)*.021;
   col+=vec3(-.004,.002,.014)*(1.-smoothstep(.142,.74,col.g));
   if(dusk>.001){
    // Eclipse at the school gates: retain the key plane of the eye as
    // the distant garden, then the near silhouette, disappear into blue.
    float farSide=smoothstep(.244,.518,1.-sharp*invZ(screen));
    float low=dot(col,vec3(.23,.59,.18));
    vec3 cobalt=mix(vec3(.008,.016,.073),vec3(.181,.402,.786),low);
    float material=smoothstep(.187,.69,low);
    vec3 veil=mix(vec3(.498,.61,.841),vec3(.74,.798,.891),material);
    vec3 cool=mix(col*veil+vec3(.0,.006,.017),cobalt*.285,farSide);
    cool+=dusk*vec3(.008,.041,.092)*H((length(c)-.171)/.14)*(1.-farSide)*material;
    col=mix(col,cool,dusk);
   }
   vec2 b=(st-beam.xy)*aspect;
   float ray=.42*H(b.y/.0021)*H(b.x/.298)+.135*H(b.y/.009)*H(b.x/.463);
   col+=tint*beam.z*(ray+.75*H(length(b)/.042)+.165*H(length(b)/.185));
   ${throat}
   if(clock>=98.25&&clock<98.87){
     float hotK=H(r/.092);
     float distantK=smoothstep(.293,.651,1.-sharp*invZ(screen));
     col*=1.-eyeK*vec3(.21,.41,.31)*(.393+.791*distantK);
     col+=vec3(.362,.053,.076)*wakeK+.19*shellK*vec3(.69,.46,.38);
     col+=eyeK*vec3(1.16,.34,.216)*hotK*(.223+1.74*H(r/.019));
   }
   col=(col-.42)*1.047+.419;
   vec3 bright=max(col-.799,vec3(0.));
   col=min(col,vec3(.799))+bright/(1.+bright*2.62);
   col=col*(1.-.38*dot(p,p))+vec3(.006,.009,.025);
   if(abs(sumi)>.001){
     float l=dot(col,vec3(.32,.55,.13));
     float stroke=sin(730.*(p.x+slope*p.y)+3.*hash(floor(st*135.)));
     float black=smoothstep(.399,.421,l+.042*stroke+.063*hash(gl_FragCoord.xy));
     vec3 paper=mix(vec3(.011,.003,.026),vec3(.996,.991,.937),black);
     if(sumi<0.)paper=mix(vec3(.99,.009,.033),vec3(.018,.003,.019),black);
     col=mix(col,paper,abs(sumi));
   }
   col+=.008*(hash(gl_FragCoord.xy+clock*2.75)-.5);
   if(split>.001)col*=smoothstep(.0016,.0037,abs(p.x))*1.;
   col=mix(col,vec3(1.,.977,.942),flash);
   float edge=.527-iris*.506;
   col*=1.-smoothstep(edge-.025,edge+.002,abs(p.y));
   col=mix(col,vec3(.004,.006,.025),fall);
   if(empty>.0){
     vec3 away=texture2D(clearGlass,st).rgb;
     float handoff=clamp(length(col-away)*1.24,0.,1.);
     col=sqrt(mix(col*col,away*away,empty));
     col+=vec3(.134,.104,.069)*handoff*4.*empty*(1.-empty);
   }
   gl_FragColor=vec4(col,1.);
 }`)
 return {
  resize(w,h){
   frame.setSize(w,h);u.invSize.value.set(1/w,1/h)
   chain.forEach((target,i)=>target.setSize(w>>(i+1),h>>(i+1)))
  },
  film,depth:frame.depthTexture,actors:caster.draw,
  begin(){gl.setRenderTarget(frame)},
  clean(){memory.setSize(frame.width,frame.height);return memory},
  print(t,{follow=0,dusk=0,streak=0,bloom=.32,expose=0,fade=0,lens=0,eyes=0,beam=vec(),tint=vec(.19,.74,1.),focus=[.5,.5],split=0,sharp=0,aperture=0,nearGate=0,gravity=0,outline=.903,near=1,sumi=0,slope=.47}={},dst=null,empty=0){
   u.empty.value=empty;u.clearGlass.value=empty>0?memory.texture:null
   let prev=frame
   for(let target of chain){
    d.src.value=prev.texture;d.stepUV.value.set(.696/prev.width,.696/prev.height)
    d.first.value=prev===frame?1:0
    gl.setRenderTarget(target);gl.render(down,screenCamera);prev=target
   }
   u.dusk.value=dusk
   u.outline.value=outline;u.sumi.value=sumi;u.slope.value=slope;u.clip.value=near
   u.follow.value=follow;u.nearGate.value=nearGate;u.sharp.value=sharp;u.aperture.value=aperture;u.gravity.value=gravity
   u.beam.value.copy(beam);u.clock.value=t;u.flash.value=expose;u.fall.value=fade;u.tint.value.copy(tint)
   u.iris.value=eyes;u.fuzz.value=lens;u.lash.value=streak;u.strength.value=bloom;u.focus.value.set(...focus);u.split.value=split
   gl.setRenderTarget(dst);gl.render(plane,screenCamera)
  }
 }
}
