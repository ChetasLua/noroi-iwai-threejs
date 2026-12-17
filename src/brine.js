// The hall breaks the tide. Local coordinates measured from the flood.
// Gravity -9810 mm/s². Invert the cubic lift of the eaves to find the
// release time of each patch rather than resetting the jets each frame.
import {T,Quilt,vec,random,cos,sin,PI} from './math.js'
const breach=y=>74.88+2.45*(.5-sin(Math.asin(Math.max(-1,Math.min(1,y*2/6660-1)))/3))
const motion=`
 varying vec2 uv0;
 varying vec3 pitch;
 uniform float time;
 attribute vec4 tag;
 void main(){
    vec3 p=position;
    float age=time-tag.x,u=tag.y,seed=tag.z,kind=tag.w;
    float strength=0.;
    vec2 radial=normalize(vec2(p.x*.19,p.z)+.001);
    if(kind<.5){
      // Cross-section of a breaking wave sampled at different ages.
      float speed=2270.+1441.*seed;
      float flow=.83+.17*sin(.004*p.x+.0037*p.z+age*10.);
      float t=clamp(age*(1.12-.67*u)-.017,0.,.7);
      p.xz+=radial*(t*speed+75.*u);
      p.y=max(-70.,(speed*t-4905.*t*t)*(.167+.833*u)*flow-34.*(1.-u));
      strength=smoothstep(.001,.115,age)*(1.-smoothstep(.47,.794,age))*smoothstep(0.,79.,p.y);
    }else if(kind<1.5){
      // Accelerating lip. Evaluate the emitter as it was at takeoff.
      float t=clamp(age-.046-.146*seed,0.,.156+.162*seed)*u;
      float at=clamp((time-t-74.88)/2.45,0.,1.);
      float velocity=6660.*6.*at*(1.-at)/2.45;
      float height=6660.*(smoothstep(0.,1.,at)-1.);
      p.y+=height+t*velocity*.516-4905.*t*t;
      p.z+=27.+(288.+191.*seed)*t;
      p.x+=t*(133.*sin(p.x*.003+17.*time-7.*u)+178.*seed);
      strength=smoothstep(.033,.182,age)*(1.-smoothstep(.29,.714+.381*seed,age))*smoothstep(0.,59.,p.y);
    }else{
      // Taper the streak along the fall. Stop at the water.
      float t=clamp(age-u*(.0084+.013*seed),0.,.81);
      float speed=1820.+1651.*fract(seed*5.3);
      p.xz+=radial*t*(679.+1471.*seed);
      p.y=max(-70.,t*(speed-4905.*t));
      strength=smoothstep(.002,.049,age)*smoothstep(0.,94.,p.y);
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    uv0=uv;pitch=vec3(strength,seed,kind);
 }`
const shade=`
 varying vec2 uv0;
 varying vec3 pitch;
 void main(){
   float seed=pitch.y,kind=pitch.z,u=uv0.x,v=uv0.y;
   float high=sin(v*3.14159),glint=.5+.5*sin(seed*43.13+v*15.3);
   float opacity=pitch.x;
   vec3 color;
   if(kind<.5){
     float rim=smoothstep(.871,.997,v)*(.543+.457*glint);
     float strike=smoothstep(.41,.93,seed+.197*glint);
     color=mix(vec3(.312,.025,.073),vec3(.883,.037,.073),v);
     color+=vec3(1.29,.749,.538)*rim*(.37+.63*strike)+vec3(.121,.017,.011)*strike;
     opacity*=.938*(.51+.49*glint)*(.296+.704*strike)*(.13+.87*v);
   }else{
     float edge=1.-abs(u*2.-1.);
     float thread=step(.662,seed);
     color=mix(vec3(.93,.053,.089),vec3(1.357,.537,.376),thread*.634+.31*glint);
     color+=vec3(.47,.31,.244)*glint*high*thread;
     opacity*=mix(.397,.911,step(1.5,kind))*(.53+.47*glint)*(.38+.62*edge);
     opacity*=smoothstep(.0,.19,high);
   }
   if(opacity<.009)discard;
   gl_FragColor=vec4(color,opacity);
 }`
export function brine(root,uniforms){
 const q=new Quilt(),R=random(47321)
 for(let j=0;j<4;j++){
   const s=j&1?-1:1,inner=j<2
   const x=inner?1580:3780,z=inner?1590:1290
   const center=inner?76.488:76.366
   const k=R(0,6.28)
   for(let i=0;i<2;i++){
    const lane=Array.from({length:121},(_,m)=>{
      const a=(m/120-.43)*2.611,phase=2.83*a+k
      const seed=.481+.231*sin(3.63*phase)+.157*sin(11.6*phase)+R(-.151,.13)
      return [s*(x+1748*sin(a)+128*i),z+762*cos(a),center+.12*i+.053*cos(phase)+.041*sin(5.*a+k)+R(-.031,.032),seed]
    })
    q.patch(120,6,(t,u,m)=>{
     let [x,z,b,seed]=lane[m]
     return [vec(x,0,z),[b,u,seed,0]]
    })
   }
   for(let n=0;n<268;n++){
     const a=R(-1.13,1.54),b=center+R(-.188,.216),seed=R()
     const l=R(2.86,12.3),h=x+1748*sin(a),d=z+762*cos(a)+R(-126,276)
     q.patch(1,1,(t,u)=>[vec(s*h+l*(2*t-1),0,d),[b,u,seed,2]])
   }
 }
 for(const [y,w,d,h,lift] of [[2670,3850,1676,742,.97],[4320,2430,1246,568,.89],[5455,1460,816,483,.68]]){
   for(let j=0;j<173;j++){
     const x=R(-.997,.997),seed=R(),r=R(3.,13.)*(seed+.24)*(1.+.51*sin(x*47.)+.31*cos(83.*x))
     const height=y+h*(lift*Math.abs(x)**4.15+(w===3850?.4:.195)*Math.max(0,1-Math.abs(x)*(w===3850?2.96:3.8))**2-.075*sin(PI*x)**2)-.186*h
     const b=breach(height)+R(.001,.094)
     q.patch(1,12,(t,u)=>[vec(x*w+r*(1.-.719*u)*(2*t-1),height,d+26),[b,u,seed,1]])
   }
 }
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:motion,fragmentShader:shade})
 mat.forceSinglePass=true
 const wave=q.mesh(root,mat)
 wave.name='Pressure fronts and falling brine';wave.frustumCulled=false
 return wave
}

