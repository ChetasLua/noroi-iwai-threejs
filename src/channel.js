import {T,group,vec,tau,sin,cos,ease,Quilt,profile} from './math.js'

// Three fork-tailed terns. All positions are in millimetres from the water
// line, not from the camera. An extended wrist rolls into each recovery.
export function colony(root){
 const mat=new T.ShaderMaterial({side:T.DoubleSide,
   vertexShader:`
    attribute vec4 tag; varying vec3 ink; varying float fog;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      fog=.21+.48*smoothstep(16000.,68000.,distance(world.xyz,cameraPosition));
      ink=tag.xyz*(.82+.18*abs(dot(mat3(modelMatrix)*normal,vec3(-.45,.83,.31))));
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,fragmentShader:`
    varying vec3 ink;varying float fog;
    void main(){gl_FragColor=vec4(mix(ink,vec3(.619,.739,.812),fog),1.);}`
 })
 const tip=profile([[0,0],[.16,26],[.47,41],[.77,29],[.92,17],[1,0]])
 const chord=profile([[0,56],[.42,68],[.6,53],[.85,23],[1,.4]])
 const gliders=[]
 for(let index=0;index<3;index++){
   const bird=group(root),core=new Quilt(),sheet=new Quilt(),nodes=[]
   const pearl=[.707,.747,.781,0],ink=[.064,.072,.137,0]
   core.patch(10,20,(u,v)=>{
     const h=tip(v),a=tau*u
     return [vec(h*sin(a),h*.83*cos(a)+9*v*v,-177+v*319),v>.79&&cos(a)>.03?ink:pearl]
   })
   core.patch(5,2,(u,v)=>[vec((1-v)*10*sin(tau*u),9+(1-v)*11*cos(tau*u),131+56*v),[.741,.328,.13,0]])
   for(const s of [-1,1]){
     core.patch(2,4,(u,v)=>[vec(s*(u+.24*v)*58,8*v,-107-v*(91+77*u)),u>.8?ink:pearl])
     sheet.patch(4,23,(u,v)=>{
       const w=chord(v)
       const x=s*(21+446*v)
       const z=(u-.45)*w*2+14-77*v-103*v*v
       const y=w*.112*sin(u*Math.PI)
       nodes.push({s,x,y,z,u,v})
       return [vec(x,y,z),v>.76||u<.25&&v>.381?ink:[.477,.572,.635,0]]
     },s<0)
   }
   core.mesh(bird,mat)
   const g=sheet.mesh(bird,mat).geometry
   g.boundingSphere=new T.Sphere(vec(),731)
   gliders.push(t=>{
     const dt=t-65.583333,delay=[0,.307,.71][index]
     const beat=(13.34-.742*index)*dt+[.179,1.27,4.92][index]
     const cycle=.29+.71*ease(.16,.83,.5+.48*sin(2.73*dt-4.8*delay))
     bird.position.set(-2800+9981*(dt-delay)+[0,217,-350][index],
       [4290,3680,4630][index]+117*sin(dt*3.173+4*delay)-25*cycle*cos(beat),
       -41400-6310*(dt-delay)+[0,2483,-1104][index])
     bird.rotation.set(-.067+.019*cycle*cos(beat),2.13+.073*sin(dt+delay),.236*cos(2.9*dt-4*delay),'YXZ')
     const pos=g.attributes.position
     for(let k=0;k<nodes.length;k++){
       const {s,x,y,z,u,v}=nodes[k]
       const phase=beat-.53*v*v+s*.047
       const angle=.218-.477*v*v+cycle*(.537*sin(phase)-.23*v*cos(phase))
       pos.setXYZ(k,x*cos(angle),y+Math.abs(x)*sin(angle)-u*14*v*cos(phase),z+27*v*cycle*cos(phase))
     }
     pos.needsUpdate=true;g.computeVertexNormals()
   })
 }
 return t=>gliders.forEach(f=>f(t))
}
