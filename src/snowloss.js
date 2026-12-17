// From ink to hoarfrost. Grain trajectories are seeded on the actual area
// of the animated costume, arms, hair and skin, not a box around the actor.
// Distances in millimetres. One interface to the film, shoe marks and score.
import {T,vec,ease,sin,cos,random,tau} from './math.js'

export const releaseTime=99.313,extinct=100.566,kneelTime=100.452
export const prints=[
 {name:'Sukuna / rolling toe',at:99.355,x:1204.54882,z:15.19264,r:354,n:48},
 {name:'Yuji / front foot',at:99.468,x:-221.99349,z:32.41964,r:393,n:57},
 {name:'Yuji / left knee',at:kneelTime,x:-515.30741,z:274.47092,r:480,n:86}
]
// The same distance and weathering waves run on the CPU and in all fragment
// programs. Limb tips go first; the last remaining core is inside the ribs.
export const limit=t=>1024-1117*ease(releaseTime,extinct,t)
export function field({x,y,z}){
 const u=x-1002,v=y-173,w=z+224
 return Math.sqrt(u*u+.5929*v*v+.7396*w*w)+26*sin(.019*u+.015*w+.008*v)
    +17*sin(.027*v-.023*w+.053*u)+9*sin(.093*w+.071*u+.044*v)
    +5*sin(.176*u-.143*v+.093*w)
}
export const lossField=`
 if(dust<-.001&&clock>=99.&&clock<102.){
   #ifdef WINTER_BODY
    vec3 q=world-vec3(1002.,173.,-224.);
    float dist=length(q*vec3(1.,.77,.86))+26.*sin(dot(q,vec3(.019,.008,.015)))+
            17.*sin(dot(q,vec3(.053,.027,-.023)))+9.*sin(dot(q,vec3(.071,.044,.093)))+
            5.*sin(dot(q,vec3(.176,-.143,.093)));
    float remain=1024.+dust*(1117./1.124)-dist;
    if(remain<0.)discard;
    float silver=exp(-remain*.101);
    float heat=exp(-remain*.0145);
    float bleach=smoothstep(.456,.718,-dust);
    float trace=max(bleach,.919*(1.-smoothstep(21.,161.,remain)));
    float value=dot(col,vec3(.3,.53,.17));
    col=mix(col*(.94+.05*col),vec3(.037,.061,.149)+min(.201,value*.247)*vec3(.64,.62,1.14),trace);
    float veins=.5+.5*sin(.037*q.y+.031*q.x-.019*q.z);
    vec3 leaf=mix(vec3(.333,.15,.203),vec3(.061,.169,.359),veins);
    col=mix(col,leaf,.741*heat);
    col+=mix(vec3(1.87,1.169,1.01),vec3(.855,1.631,2.386),veins)*silver;
   #endif
 }else
`
// A small number of boot insets share a material across roles. Keep these
// local to the departing body, while keeping the live uniform references.
export function maskBody(actor){
 const instances=new Map()
 actor.body.traverse(m=>{
   if(!m.material?.isShaderMaterial)return
   const a=m.material
   if(!a.uniforms.dust||a.defines.WINTER_BODY)return
   // A hand's flex solver restores its own skin. Its factory assigns
   // a fresh material per hand so tag it in place instead of replacing it.
   if(a.uniforms.grip){a.defines={...a.defines,WINTER_BODY:1};return}
   let b=instances.get(a)
   if(!b){
     b=a.clone()
     b.defines={...a.defines,WINTER_BODY:1}
     b.uniforms=a.uniforms
     instances.set(a,b)
   }
   m.material=b
 })
}
function scatter(actor,r,N){
 const maps=[],a=vec(),b=vec(),c=vec()
 let total=0
 actor.body.updateWorldMatrix(true,true)
 actor.body.traverseVisible(m=>{
   if(!m.isMesh||m.isInstancedMesh||!m.material?.defines?.WINTER_BODY)return
   const raw=m.geometry,points=raw.attributes.position,indices=raw.index
   if(!indices||!points)return
   const sum=new Float64Array(indices.count/3)
   for(let i=0,k=0;i<indices.count;i+=3,k++){
     a.fromBufferAttribute(points,indices.getX(i)).applyMatrix4(m.matrixWorld)
     b.fromBufferAttribute(points,indices.getX(i+1)).applyMatrix4(m.matrixWorld).sub(a)
     c.fromBufferAttribute(points,indices.getX(i+2)).applyMatrix4(m.matrixWorld).sub(a)
     total+=.5*b.cross(c).length()
     sum[k]=total
   }
   maps.push({m,points,indices,sum,total})
 })
 if(!Number.isFinite(total)||total<1000)throw Error('No surface area to release')
 let ageAtlas=0
 return Array.from({length:N},(_,i)=>{
   const p=(i+r())*total/N
   while(maps[ageAtlas].total<=p)ageAtlas++
   const {m,points,indices,sum}=maps[ageAtlas]
   let lo=0,hi=sum.length-1
   while(hi>lo){const j=(lo+hi)>>1;if(sum[j]>p)hi=j;else lo=j+1}
   const f=3*lo,u=Math.sqrt(r()),v=r()*u
   const s=r(),spin=(r()<.5?-1:1)*r(3.1,17.6)
   const hot=r()<.128
   return {m,points,ids:[indices.getX(f),indices.getX(f+1),indices.getX(f+2)],
     weights:[1-u,u-v,v],at:vec(),last:vec(),sep:undefined,stamp:null,
     color:hot?new T.Color(1.37,.853,.821):s<.439?new T.Color(.071,.049,.092):
        s<.68?new T.Color(.203,.034,.062):s<.86?new T.Color(.091,.148,.261):new T.Color(.625,.73,.829),
     size:2.98+r()**2*11.32,phase:r(0,tau),wind:r(383,1515),lift:r(98,533),depth:r(-442,416),
     offset:r(-2.3,8.41),life:r(.496,1.066),width:r(.407,1.29),spin,hot}
 })
}
function host(actor,scene){
 const N=4620,seed=random(25593)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(
    [-.51,.09,-.381,-.031,-.08,-1,.398,.11,-.46,-.32,.06,.33,.56,-.18,.046,.15,.164,1.],3))
 geo.setIndex([0,1,2,0,2,3,2,4,3,3,4,5]);geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
   varying vec3 dye;
   void main(){
     vec3 v=normalize(mat3(instanceMatrix)*normal);
     float daylight=abs(dot(v,normalize(vec3(-.226,.743,.319))));
     dye=instanceColor*(.776+.321*daylight)+vec3(.51,.56,.67)*pow(daylight,13.);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`
   varying vec3 dye;
   void main(){gl_FragColor=vec4(max(vec3(0.),dye),1.);}
   `})
 const flecks=new T.InstancedMesh(geo,mat,N)
 flecks.frustumCulled=false;flecks.name='Thaw / shed pigment'
 scene.add(flecks)
 const item=new T.Object3D(),p=vec(),tmp=vec(),dye=new T.Color(),silver=new T.Color(.684,.854,.967)
 const bits=scatter(actor,seed,N)
 let before=-Infinity
 flecks.sources=bits
 flecks.advance=t=>{
    if(t<before||t-before>.12)for(const bit of bits){bit.stamp=null;bit.sep=undefined}
    let painted=0,released=0
    const line=limit(t)
    for(const bit of bits){
      if(bit.stamp===null){
         p.set(0,0,0)
         for(let k=0;k<3;k++)p.addScaledVector(tmp.fromBufferAttribute(bit.points,bit.ids[k]),bit.weights[k])
         p.applyMatrix4(bit.m.matrixWorld)
         const sep=line-field(p)-bit.offset
         if(sep>0){bit.sep=sep;bit.last.copy(p);continue}
         const portion=bit.sep>0?bit.sep/(bit.sep-sep):1
         bit.at.copy(p)
         bit.stamp=t
         if(portion<1){
           bit.at.lerp(bit.last,1-portion)
           bit.stamp=before+portion*(t-before)
         }
      }
      ++released
      const h=t-bit.stamp,u=h/bit.life
      if(u>=1)continue
      const {phase,wind,lift,depth,spin,hot}=bit
      const turn=spin*.614*h
      const rise=1-Math.exp(-3*h)
      const gust=h-.122*(1-Math.exp(-8.19*h))
      item.position.copy(bit.at)
      const shear=sin(.011*bit.at.y+.0042*bit.at.z+.02*bit.at.x+3.7*h)
      item.position.x-=(wind+Math.max(-97,.318*bit.at.y))*gust+77*rise*cos(phase+turn)+113*rise*shear
      item.position.y+=lift*(h*.68+.153*rise)+102*rise*sin(phase+turn)+67*rise*shear-118*h*h
      item.position.z+=depth*h+113*rise*cos(phase+turn*.94)
      if(item.position.y< -854)continue
      const scale=bit.size*(.624+.376*ease(.007,.076,h))*(1-ease(.434,1,u))
      if(scale<.48)continue
      item.scale.set(bit.width*scale,.94*scale,scale)
      item.rotation.set(turn*1.17+phase,.28*phase-turn,spin*h+phase)
      item.updateMatrix()
      flecks.setMatrixAt(painted,item.matrix)
      dye.copy(bit.color).lerp(silver,.774*ease(.19,.884,u))
      dye.multiplyScalar(.907+.61*Math.exp(-18*h)+(hot?.294*Math.exp(-3*h):0))
      flecks.setColorAt(painted,dye)
      ++painted
    }
    flecks.count=painted;flecks.released=released
    before=t
    flecks.visible=painted>0
    if(flecks.visible){
       flecks.instanceMatrix.needsUpdate=true
       flecks.instanceColor.needsUpdate=true
    }
 }
 return flecks
}
export function closeSnow(t,crew,scene,actor){
 const bits=crew.soot??=host(actor,scene)
 bits.advance(t)
 return bits
}
