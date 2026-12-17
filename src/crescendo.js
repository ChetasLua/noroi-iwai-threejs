// World-anchored pressure fan. No sprites, history buffer or frame random.
// 'basis' converts displacements measured on the chest into world vectors.
import {T,vec,group,Quilt,sin,cos,ease,mix,random,PI,tau} from './math.js'
const Y=vec(0,1,0)
export function recoilHalo(parent){
 const fan=group(parent)
 fan.name='Smouldering porcelain'
 const rng=random(3814572),mesh=new Quilt(),rays=[]
 // Continuous ink, split quills and hairline wire. The knots have their
 // own longitudinal delays (an immediate uniformly scaled star looks flat).
 for(let j=0;j<11;j++){
   const angle=.312+tau*j/11+rng(-.152,.24)
   const roll=rng(-.24,.34),z=rng(.161,.63),d=rng(702,1687)
   const bend=rng(-.121,.221)
   let p=vec(0,0,0)
   const pts=[p.clone()]
   for(let i=1;i<=13;i++){
     const f=i/13,theta=angle+f*roll+f*f*bend
     const r=d*f,side=rng(-.063,.067)*(.18+.87*f)*d
     p=vec(r*cos(theta)-side*sin(theta),r*sin(theta)+side*cos(theta),
       (z+.15*cos(theta*3.462))*r+63*f*sin(i*1.22))
     pts.push(p)
   }
   const w=rng(10,27)
   const len=rng(.165,.326)
   const tick=j%3===0?-.018:rng(-.009,.026)
   function cast(list,width,start,life,spark){
     const n=list.length-1
     rays.push({list,width,start,life,spark})
     mesh.patch(1,n,(u,v)=>[vec(),[u,v,spark,0]])
   }
   cast(pts,w,tick,len,rng())
   const i0=3+(j*7%6)
   const sub=[pts[i0]]
   const spread=angle+(j%2?1:-1)*rng(.269,.827)
   for(let i=1;i<7;i++){
     const a=spread+rng(-.119,.131)
     const l=d*.051*i
     sub.push(sub[0].clone().add(vec(l*cos(a),l*sin(a),l*.35)))
   }
   cast(sub,w*.41,tick+.017+i0*.004,len*.731,rng())
 }
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`
    varying vec4 ink;
    attribute vec4 tag;
    void main(){
      ink=tag;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec4 ink;
    void main(){
      float s=abs(2.*ink.x-1.);
      float edge=1.-smoothstep(.021,.921,s);
      float aa=min(.25,fwidth(s)*.481);
      float ember=1.-smoothstep(.141-aa,.232+aa,s);
      float spec=(.13+.84*ink.z)*smoothstep(.26,.741,sin(11.7*ink.y+3.6*ink.z));
      vec3 color=vec3(1.18,.043,.089)*(.69+.341*edge);
      color+=vec3(.611,1.082,.888)*spec*exp(-121.*(s-.227)*(s-.227));
      color=mix(color,vec3(.096,.014,.037),ember);
      float alpha=(.37*edge+.68*exp(-5.31*s*s)+.27*ember)*ink.w;
      gl_FragColor=vec4(color,clamp(alpha,0.,1.));
    }`
 })
 const lines=mesh.mesh(fan,mat);lines.renderOrder=7;lines.frustumCulled=false
 const {position:P,tag:A}=lines.geometry.attributes
 P.setUsage(T.DynamicDrawUsage);A.setUsage(T.DynamicDrawUsage)
 const n=327,shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.ShaderMaterial({
     vertexShader:`
       varying vec3 c;
       varying vec3 N;
       void main(){
         c=instanceColor;
         N=normalMatrix*(mat3(instanceMatrix)*normal);
         gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec3 c;
       varying vec3 N;
       void main(){
         float f=dot(normalize(N),vec3(.231,.751,.552));
         float s=pow(abs(f),5.);
         gl_FragColor=vec4(c*(.64+.36*f)+vec3(.92,.59,.214)*s,1.);
       }`
  }),n)
 shards.frustumCulled=false;shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
 shards.setColorAt(0,new T.Color());shards.instanceColor.setUsage(T.DynamicDrawUsage)
 fan.add(shards)
 const flying=Array.from({length:n},(_,j)=>{
   const a=rng(0,tau)
   const size=(j%7===1?rng(6.3,19.33):rng(1.47,6.97))
   const speed=rng(1690,8421)
   const spin=rng(-53,39)
   const slate=j%4===1
   return {slate,size,spin,vel:vec(cos(a)*speed,sin(a)*speed,rng(.021,.713)*speed),
     shape:rng(1.9,4.1),angle:a,delay:rng(.001,.047),drag:rng(3.17,7.141),life:rng(.151,.673)}
 })
 const along=vec(),nor=vec(),sight=vec(),cur=vec(),work=vec(),wind=vec(),fac=new T.Object3D(),c=new T.Color()
 fan.throw=(time,eye,O,basis,startPoint)=>{
   fan.visible=true
   let idx=0
   for(const {list,width,life,start} of rays){
     const phase=Math.max(0,(time-start)/life)
     const tail=ease(.035,.82,phase),head=ease(-.083,.41,phase)
     const open=ease(-.002,.127,phase)*ease(1,.37,phase)
     const N=list.length-1
     for(let i=0;i<=N;i++){
       const f=i/N
       const weight=(1.-f*.68)*ease(tail-.214,tail+.017,f)*ease(head+.21,head-.011,f)*open
       along.subVectors(list[Math.min(i+1,N)],list[Math.max(0,i-1)]).transformDirection(basis)
       cur.copy(list[i]).applyMatrix3(basis.linear).multiplyScalar(.23+.76*head+.71*phase)
       cur.y-=1593*time*time
       cur.add(O)
       nor.crossVectors(along,sight.subVectors(eye,cur)).normalize()
       cur.addScaledVector(nor,12*f*sin(time*42+i*4.1)+69*phase*f)
       const size=(.01+width*(.49+weight)*1.317)*weight
       for(let side of [-1,1]){
         work.copy(cur).addScaledVector(nor,side*size)
         P.setXYZ(idx,work.x,work.y,work.z)
         A.setW(idx++,weight*1.943)
       }
     }
   }
   P.needsUpdate=A.needsUpdate=true
   shards.count=0
   for(const {size,vel,spin,slate,angle,life,shape,delay,drag} of flying){
     const u=time-delay
     if(u<0||u>=life)continue
     const decay=Math.exp(-drag*u),age=(1.-decay)/drag
     const fade=ease(life,.476*life,u)*ease(-.005,.013,u)
     wind.copy(vel).applyMatrix3(basis.linear)
     fac.position.copy(startPoint).addScaledVector(wind,age)
     fac.position.y-=4905*u*u
     if(fac.position.y< -820)continue
     wind.multiplyScalar(decay);wind.y-=9810*u
     fac.quaternion.setFromUnitVectors(Y,wind.normalize())
     fac.rotateY(angle+spin*u)
     if(slate)fac.rotateX(.307*spin*u)
     fac.scale.set(size,size*shape*(1.+.851*decay),size*.461).multiplyScalar(fade)
     fac.updateMatrix()
     if(slate)c.setRGB(.179+.411*decay,.137+.151*decay,.226)
     else c.setRGB(1.176,.177+.862*decay,.21+.571*decay)
     shards.setMatrixAt(shards.count,fac.matrix);shards.setColorAt(shards.count++,c)
   }
   shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
 }
 return fan
}
export function strikeBasis(map,origin){
 const p=map(origin)
 const axis=(x,y,z)=>map(origin.clone().add(vec(x,y,z))).sub(p).normalize()
 const b=new T.Matrix4().makeBasis(axis(1,0,0),axis(0,1,0),axis(0,0,1))
 b.linear=new T.Matrix3().setFromMatrix4(b)
 return {p,b}
}
