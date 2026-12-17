// Same front in the jacket, skin, and hair programs. It crosses a point once.
import {T,vec,sin,cos,random,ease,tau} from './math.js'
import {lossField} from './snowloss.js'
export const unravel=`${lossField}
 if(dust>.001&&clock>=63.&&clock<66.){
   float h=world.y+.17*world.x+.08*world.z+34.*sin(.016*world.x+.003*world.z)
            +18.*sin(.039*world.x-.012*world.z)+7.1*sin(.077*world.z+.045*world.y+.036*world.x);
   // Let the tide erase the hem, never leave a disembodied head.
   float front=850.*dust-780.;
   float coast=186.+73.*(1.-exp(-max(0.,front-186.)/73.));
   float left=h-min(front,coast);
   if(left<0.)discard;
   float white=exp(-left*.112);
   float sunlight=exp(-left*.0132);
   float tinge=.5+.5*sin(world.x*.025-world.z*.017);
   col=mix(col,vec3(.75,.438,.246),sunlight*.304);
   col+=mix(vec3(.288,.747,.81),vec3(1.31,.883,.331),tinge)*sunlight*.248;
   col+=vec3(2.61,1.593,.591)*white;
 }else
`
export function value(p){
 return p.y+.17*p.x+.08*p.z+34*sin(.016*p.x+.003*p.z)+18*sin(.039*p.x-.012*p.z)+7.1*sin(.077*p.z+.045*p.y+.036*p.x)
}
// The wind only takes a flake once. At departure store a vertex in world
// space; subsequent motion comes from age, not the hidden shoulders.
function host(scene,n){
 const r=random(729617)
 const verts=[0,.14,-1,-.27,0,-.34,.334,.17,-.29,-.45,.059,.212,.24,.11,.291,0,-.18,1]
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setIndex([0,1,2,1,3,4,1,4,2,3,5,4]);geo.computeVertexNormals()
 const shader=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
   varying vec3 dye;
   void main(){
     vec3 lobe=normalize(mat3(instanceMatrix)*normal);
     float a=abs(dot(lobe,normalize(vec3(-.6,.71,.28))));
     dye=instanceColor*(.747+.621*a+1.37*pow(a,13.));
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`
     varying vec3 dye;
     void main(){gl_FragColor=vec4(dye,1.);}`})
 const flecks=new T.InstancedMesh(geo,shader,2900)
 flecks.frustumCulled=false;flecks.name='Salt in the light';scene.add(flecks)
 const batch=[]
 let sum=0
 n.body.updateWorldMatrix(true,true)
 n.body.traverseVisible(m=>{
   if(!m.geometry||!m.isMesh||m.isInstancedMesh)return
   const positions=m.geometry.attributes.position
   if(!positions||positions.count<50)return
   m.geometry.computeBoundingBox()
   const size=m.geometry.boundingBox.getSize(vec()).multiply(m.getWorldScale(vec()))
   const weight=Math.min(140000,Math.abs(size.x*size.y)+Math.abs(size.x*size.z)+Math.abs(size.y*size.z))
   sum+=weight;batch.push({m,positions,peak:sum})
 })
 const origins=Array.from({length:2660},(_,i)=>{
   const draw=r(0,sum)
   const {m,positions}=batch.find(b=>b.peak>=draw)
   const id=Math.floor(r(0,positions.count))
   const u=r()
   const color=u<.09?new T.Color(.296,1.165,1.81):u<.464?new T.Color(1.51,1.26,.734):new T.Color(1.741,.91,.261)
   const spread=r(.573,1.2)
   return {at:vec(),release:null,m,positions,id,color,life:r(.56,1.281)+(i%51===0?.157:0),size:r(1.437,8.91),spread,drift:vec(r(-.47,1.14),r(.206,1.061),r(-.86,1.3)),phase:r(0,tau),spin:r(-11.23,12.04)}
 })
 const p=vec(),item=new T.Object3D()
 let before=-Infinity
 flecks.sail=front=>{
   if(front<before||front-before>92)for(const bit of origins)bit.release=null
   before=front
   n.body.updateWorldMatrix(true,true)
   let j=0
   for(const bit of origins){
     const {m,positions,id,color,life,size,spread,drift,phase,spin}=bit
     if(bit.release===null){
       p.fromBufferAttribute(positions,id).applyMatrix4(m.matrixWorld)
       if(!m.visible||!Number.isFinite(p.y))continue
       const limit=value(p)+phase*4.81
       if(front<limit)continue
       bit.at.copy(p)
       bit.release=limit
     }
     const age=(front-bit.release)/(850*.847)
     if(age<0||age>life)continue
     p.copy(bit.at)
     const growth=ease(0,.041,age)*ease(life,life*.32,age)
     const a=age*441*spread
     p.addScaledVector(drift,a)
     p.x+=a*(.283+age*.517+.287*sin(phase+age*5.31))
     p.y+=a*(.154*sin(phase+age*7.11)-age*.083)
     p.z+=a*(.347*sin(phase+age*3.904)+.312*age)
     item.position.copy(p)
     item.rotation.set(phase+age*spin,phase*6.3+age*spin*.614,phase*1.293-age*spin*.514)
     item.scale.setScalar(size*growth)
     item.updateMatrix();flecks.setMatrixAt(j,item.matrix);flecks.setColorAt(j++,color)
   }
   flecks.count=j;flecks.instanceMatrix.needsUpdate=true
   if(flecks.instanceColor)flecks.instanceColor.needsUpdate=true
   flecks.visible=j>0
 }
 return flecks
}
export function shoal(d,n,dust){
 if(!d.gl||dust<.001)return
 const bits=d.crew.blessing??=host(d.scene,n)
 bits.sail(-780+850*dust)
}

