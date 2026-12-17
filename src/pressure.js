// Burnout. A single world-space discharge pulls away from the hit.
// All distances are mm. The wake isn't attached to the camera or the
// launched person: it loses its root and gets stretched into the street.
import {T,vec,tau,PI,ease,sat,sin,cos,group,random,add,Quilt,data} from './math.js'
import {hit} from './toss.js'

const transparent={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}
function afterstroke(root,age){
 const R=random(349881),marks=new Quilt()
 // Build each leader and the returning inner edge from the same tangent.
 // Keep a few lateral notches; use a set of finer ridges for the discharge.
 function cut(start,end,bow,pace,hair,seed,delay){
   const dir=end.clone().sub(start),ortho=vec(-dir.y,dir.x,0).normalize()
   const n=Math.max(12,Math.floor(dir.length()/26)),keys=[]
   let h=0
   for(let j=0;j<=n;j++){
     const u=j/n,taper=Math.sin(Math.PI*u)
     h=.59*h+R(-1,1)
     const crease=(5.1*h+7.4*sin(u*62.73+seed)+9.31*sin(28*u+seed))*taper
     const shift=bow*(1.1-.2*u)*taper
     const p=start.clone().addScaledVector(dir,u).addScaledVector(ortho,shift+crease)
     p.z+=taper*(79*sin(5.1*u+seed)+22*h)
     keys.push([p,u,R(.53,1.32)])
   }
   marks.patch(n,1,(_,w,j)=>{
     const [p,u,noise]=keys[j]
     const weight=(.138+.862*sin(PI*u)**.51)*(noise+.59+.24*sin(8*u+seed))
     return [p.clone().addScaledVector(ortho,(w-.53)*hair*weight),[u,w,seed,delay+pace*u]]
   })
 }
 const source=vec(958,535,104)
 for(let i=0;i<19;i++){
   const s=i%2?1:-1
   const start=source.clone().add(vec(R(-11,17),R(-9,9),R(-51,-17)))
   const high=i%5===0
   const end=vec(R(1557,3548),high?R(1398,2128):s>0?R(819,1247):R(-716,73),R(-1324,-296))
   const pace=R(.246,.423)
   cut(start,end,s*R(112,461),pace,i<4?R(18,40):R(1.46,7),i+.32,R(.007,.07))
 }
 const mat=new T.ShaderMaterial({...transparent,uniforms:{age},vertexShader:`
  attribute vec4 tag;
  uniform float age;
  varying vec4 ink;
  void main(){
    ink=tag;
    vec3 p=position;
    float shear=max(0.,age-tag.w);
    p.x+=shear*(746.+682.*tag.x);
    p.y+=shear*(423.+263.*sin(tag.z+3.11*tag.x));
    p.z+=shear*(323.*cos(.71*tag.z)-643.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:`
  varying vec4 ink;uniform float age;
  void main(){
    float h=age-ink.w;
    float swell=smoothstep(-.022,.009,h)*(1.-smoothstep(.026,.384,h));
    float x=abs(ink.y-.467-.059*sin(ink.x*31.9+ink.z))*2.;
    float aa=clamp(fwidth(x)*.52,.014,.35);
    float braid=1.-smoothstep(.413-aa,.497+aa,x);
    float edge=1.-smoothstep(.709-aa,1.+aa,x);
    float chalk=sin(94.*ink.x-13.*ink.z+4.23*age);
    vec3 mid=mix(vec3(.023,.008,.054),vec3(.183,.031,.045),.44+.51*chalk);
    vec3 red=mix(vec3(.932,.022,.102),vec3(1.,.521,.519),pow(.5+.5*chalk,7.));
    vec3 col=mix(red,mid,braid*(1.-smoothstep(3.9,6.,ink.z)));
    col+=vec3(.791,.379,.19)*(1.-smoothstep(.003,.081,abs(h)))*edge;
    gl_FragColor=vec4(col,swell*edge*(.965-.384*smoothstep(3.6,8.,ink.z)));
  }`})
 const strokes=marks.mesh(root,mat)
 strokes.name='Hematite / departing arc'
 strokes.frustumCulled=false;strokes.renderOrder=2
}

function grit(root,age){
 // Facets cut at different angles into the blue-black road aggregate.
 // The leading pressure peels damp chips up, then the wind rolls them away.
 const R=random(451315),P=[],V=[],W=[],S=[],Z=[]
 for(let i=0;i<337;i++){
    const lit=R(),s=R()<.5?-1:1,swing=R(-1.47,1.47)
    const reach=R(0,1),lane=s*R(4,512),a=R(0,tau)
    const r=R(1.7,5.2)+18*Math.pow(R(),6)*(i%8===0?2.2:1)
    const root=[998+reach*1321,-852+r*.47,lane]
    const start=.052+.256*reach+R(.013,.113)
    const vx=R(176,2673),vy=R(411,4240)*(1-.134*reach),vz=s*R(186,1739)
    let high=[],low=[]
    const sides=i%3+4
    const deep=R(.17,.54)
    const key=R(0,6.28),nx=R(.72,1.49),wobble=R(-.313,.317)
    const lean=R(-.34,.11)
    function triangle(A,B,C,heat){
       for(const p of [A,B,C]){
         P.push(...p);V.push(vx,vy,vz);W.push(...root)
         Z.push(start,key,heat,r);S.push(lit,swing,lean)
       }
    }
    for(let j=0;j<sides;j++){
      const k=a+tau*j/sides+R(-.174,.192)
      const x=cos(k)*R(.67,1.21)*nx,z=sin(k)*R(.74,1.13)
      high.push([x*r,r*(R(.19,.31)+lean*z),z*r])
      low.push([r*(x*.87+wobble),-r*deep,z*r*.693])
    }
    for(let j=0;j<sides;j++){
      const q=(j+1)%sides
      triangle(high[j],[0,r*.39,0],high[q],1)
      triangle(low[j],low[q],[0,-r*deep,0],.07)
      triangle(high[j],high[q],low[j],R(.17,.78))
      triangle(low[q],low[j],high[q],R(.14,.58))
    }
 }
 const g=new T.BufferGeometry()
 data(g,'position',P);data(g,'kick',V);data(g,'baseP',W);data(g,'rank',Z,4);data(g,'tint',S)
 g.computeVertexNormals()
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{age},
 vertexShader:`
  attribute vec3 kick,baseP,tint;attribute vec4 rank;
  uniform float age;
  varying vec3 colour;varying float visibility;
  mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float t=(age-rank.x)*.733, speed=(7.+rank.y*2.1)*t;
    float stop=2.*kick.y/9810.;
    float drop=t-stop;
    float high= t>stop ? drop*(kick.y*.364-4905.*drop) : t*(kick.y-4905.*t);
    float path=(1.-exp(-1.64*t))/1.64;
    visibility=smoothstep(-.006,.016,t)*(1.-smoothstep(stop*1.214,stop*1.364,t));
    float push=smoothstep(.0,.036,t);
    vec3 n=normal,p=position;
    mat2 a=turn(speed+tint.y),b=turn(speed*1.181+rank.y);
    n.xz=a*n.xz;n.xy=b*n.xy;
    p.xz=a*p.xz;p.xy=b*p.xy;
    vec3 c=baseP+vec3(kick.x*path,high,kick.z*path);
    p=p*visibility+c;p.y=max(-854.,p.y);
    vec3 v=normalize(cameraPosition-p);
    float edge=pow(1.-abs(dot(n,v)),3.);
    float shine=pow(abs(dot(normalize(v+normalize(vec3(-.83,.417,-.65))),n)),18.);
    vec3 ink=mix(vec3(.019,.011,.027),vec3(.229,.157,.172),rank.z*(.23+.77*abs(n.y)));
    colour=ink+vec3(.67,.241,.104)*(shine+edge*.422)+vec3(.97,.213,.03)*pow(tint.x,9.)*rank.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:`
   varying vec3 colour;varying float visibility;
   void main(){if(visibility<.041)discard;gl_FragColor=vec4(colour,1.);}
  `})
 const o=add(root,g,mat)
 o.name='Grit / first bounce';o.frustumCulled=false
}


// Soot rides the trough. Interrupted rim and self shadow on individual
// curls; their low edges sink into the same horizontal plane.
function billows(root,age){
 const R=random(28237),q=new Quilt()
 const params=[]
 for(let i=0;i<97;i++){
    const left=i<29,touch=i>74
    const x=left?R(928,1183):touch?R(3600,3965):R(1085,2674)
    const z=left?R(-719,-116):R(-1083,441)
    const birth=touch?1.199+R(0,.154):.033+(x-918)*.000113+R(.024,.313)
    const width=touch?R(78,209):R(86,443)
    const wind=left?R(-413,716):R(287,1582)
    q.patch(1,1,(u,w)=>{
      params.push(wind,R(.1,.99))
      return [vec(x,-857,z),[birth,width,(i*3.1443)%5.32,touch?1:0]]
    })
 }
 const g=q.build()
 data(g,'motion',params,2)
 const m=new T.ShaderMaterial({...transparent,uniforms:{age},
 vertexShader:`
   uniform float age;
   attribute vec4 tag;attribute vec2 motion;
   varying vec2 coord;varying vec4 f;
   void main(){
     float life=max(0.,age-tag.x);
     float width=tag.y;
     float size=width*(.24+.976*smoothstep(0.,.656,life));
     float drift=(1.-exp(-2.37*life))/2.37;
     vec3 p=position+vec3(motion.x*drift,0.,132.*sin(tag.z)*drift);
     vec3 vx=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
     p+=size*vx*(uv.x-.5)*3.12;
     p.y+=size*(uv.y*1.657-.27+life*.74+motion.y*.128);
     f=vec4(life,tag.z,p.y+855.,tag.w);
     coord=uv-.5;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`
   varying vec2 coord;varying vec4 f;
   float hash(vec2 v){
     vec3 p=fract(vec3(v.xyx)*vec3(.1231,.1234,.1017));
     p+=dot(p,p.yzx+34.35);return fract((p.x+p.y)*p.z);
   }
   float grain(vec2 q){
      vec2 p=floor(q),u=fract(q);u=u*u*(3.-2.*u);
      return mix(mix(hash(p),hash(p+vec2(1.,0.)),u.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),u.x),u.y);
   }
   void main(){
     if(f.x<=0.||f.x>.921||f.z<0.)discard;
     vec2 p=coord*vec2(2.,1.83)+vec2(.01,.071);
     vec2 q=vec2(1.81,1.04)*p+vec2(.37,-.76)*f.x+f.yy*7.;
     float sw=grain(q*2.4);
     float rough=.42*sw+.3*grain(q*5.8+sw)+.19*grain(q*11.+sw)+.09*grain(q*32.);
     float h=length(p)+.744*(rough-.393);
     float soft=(1.-smoothstep(.411,.921,h))*(1.-smoothstep(.731,.946,length(p)));
     float thin=.876-.417*smoothstep(.062,.851,f.x);
     float rim=exp(-pow(abs(h-.718)/.126,2.))*smoothstep(-.056,.624,p.y);
     vec3 c=mix(vec3(.052,.038,.081),vec3(.374,.234,.238),smoothstep(-.39,.592,p.y+.46*(rough-.482)));
     c+=vec3(.718,.384,.179)*rim;
     c+=vec3(.266,.073,.029)*f.w;
     float a=smoothstep(.0,.08,f.x)*(1.-smoothstep(.239,.921,f.x))*smoothstep(0.,28.,f.z);
     gl_FragColor=vec4(c,a*soft*thin*(.21+.076*rim));
   }`})
 const o=add(root,g,m)
 o.frustumCulled=false;o.renderOrder=1
}
export function pressureWake(scene){
 const root=group(scene),age={value:0}
 root.name='Counterstroke / moving atmosphere'
 afterstroke(root,age);grit(root,age);billows(root,age)
 root.userData.expose=t=>{age.value=t-hit;root.visible=age.value>0&&age.value<1.875}
 return root
}

