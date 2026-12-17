import {T,vec,group,sin,cos,add,random,ease,sat,tau,PI} from './math.js'
import {material} from './surface.js'

// Couple self-occlusion to the actual articulated cylinders rather than
// darkening a rectangle in front of the chest. Fifteen phalanges per
// opposing palm, plus two broad thenar cushions. Live only on the seal.
const touch=`
 if(clock>=31.5&&clock<33.){
   float wrap=0.,hue=0.;
   for(int k=0;k<17;k++){
     vec3 reach=otherFinger[k].xyz-world;
     float radius=otherFinger[k].w;
     float len=length(reach),gap=max(0.,len-radius);
     float halfSpace=.26+.74*smoothstep(-.41,.92,dot(n,reach)/max(.02,len));
     wrap=max(wrap,halfSpace*H(gap/13.));
     hue=max(hue,H((gap-7.)/9.)*halfSpace);
   }
   float bendContact=digit*(.67*H((y-43.-1.44*x*x)/8.8)+.46*H((y-71.+1.*x*x)/9.4));
   float nailWall=nick+.713*line;
   float load=smoothstep(32.14,32.532,clock);
   float rimHot=H((clock-32.586)/.091);
   vec3 source=normalize(magnet-world+.001);
   float wrapHot=max(0.,dot(source,n))*H(length(magnet-world)/68.);
   col*=1.-vec3(.438,.56,.575)*wrap;
   col*=1.-vec3(.027,.117,.107)*bendContact-.07*grip-.279*nailWall;
   col+=vec3(.066,.028,.017)*hue;
   col+=load*vec3(.073,.32,.436)*wrapHot*(.249+.387*rimHot);
   col+=vec3(.091,.124,.183)*load*H((y-77.)/34.)*powc(1.-facing,2.4);
 }
`
export function handShade(m){
 for(const [i,g] of m.guides.entries()){
  const sh=g.palm.mesh.material
  if(!sh.uniforms.otherFinger){
    const seam='col=skin*(.75+.25*smoothstep(.06,.31,facing));'
    if(!sh.fragmentShader.includes(seam))throw Error('Palm material missing its shading seam')
    sh.uniforms.otherFinger={value:Array.from({length:17},()=>new T.Vector4())}
    sh.fragmentShader='uniform vec4 otherFinger[17];\n'+sh.fragmentShader.replace(seam,seam+touch)
    sh.needsUpdate=true
  }
  const field=sh.uniforms.otherFinger.value,p=m.guides[1-i].palm
  const mat=p.mesh
  mat.updateWorldMatrix(true,false)
  let index=0
  const pack=(xyz,r)=>{
    const q=xyz.clone().applyMatrix4(mat.matrixWorld)
    field[index++].set(q.x,q.y,q.z,r)
  }
  for(const [k,digit] of p.centers.entries()){
    for(const [j,joint] of digit.entries())pack(joint,[12,11,9.3][j]*(k===4?1.16:k===3?.86:1))
  }
  pack(vec(14,41,-3),23.5);pack(vec(-15,43,-1),22.5)
 }
}

// Water shears into strands behind the hands and turns in on itself.
// Instances are at exact analytic flight times, including shutter samples.
export function undertow(root){
 const node=group(root),r=random(78751)
 const dye=material('#090926',`
   float crest=powc(1.-facing,2.18);
   float gloss=powc(spec,47.)+.43*powc(spec,9.);
   col=vec3(.013,.014,.061)+vec3(.018,.096,.211)*soft*soft;
   col+=vec3(.03,.28,.482)*crest*(.64+.36*soft);
   col+=vec3(.135,.36,.49)*gloss;
 `)
 const drops=Array.from({length:143},(_,i)=>({
  rate:r(.38,1.1),phase:r(0,1),a:r(-1.31,1.31),v:r(191,733),
  z:r(-76,44),radius:r(1.05,5.6),lean:r(-.74,.74),s:i%2?-1:1
 }))
 const dots=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
  new T.MeshBasicMaterial({color:0xffffff}),drops.length)
 dots.frustumCulled=false;node.add(dots)
 const up=vec(0,1,0),obj=new T.Object3D(),tone=new T.Color()
 const bands=[]
 for(let i=0;i<31;i++){
   const geometry=new T.BufferGeometry()
   const P=new T.BufferAttribute(new Float32Array(32*6),3).setUsage(T.DynamicDrawUsage)
   const idx=[]
   for(let j=0;j<31;j++){
    const k=2*j
    idx.push(k,k+1,k+2,k+2,k+1,k+3)
   }
   geometry.setAttribute('position',P);geometry.setIndex(idx)
   const bar=add(node,geometry,dye)
   bar.frustumCulled=false
   bands.push({P,geometry,s:i%2?-1:1,a:r(0,tau),delay:r(0,.216),rad:r(48,139),width:i<5?r(12,26):r(.72,7.1),z:r(-41,23)})
 }
 return (t,o,turn)=>{
   const dt=t-32.44,power=ease(.015,.28,dt)
   node.visible=dt>-.041
   if(!node.visible)return
   node.position.copy(o)
   node.rotation.y=turn+.071*power
   let count=0
   for(const b of drops){
     const life=.19+.29*b.rate
     const time=dt-life*b.phase*.591
     if(time<=0)continue
     const h=time%life,u=h/life
     const x=b.s*(42+b.v*h*(.72+.39*b.a)),y=28+b.a*b.v*h-1763*h*h
     const z=b.z-115+83*b.lean*h
     obj.position.set(x,y,z)
     obj.quaternion.setFromUnitVectors(up,vec(b.s*b.v*(.72+.39*b.a),b.a*b.v-3526*h,127*b.lean).normalize())
     const rad=b.radius*power*(1-u)*ease(0,.17,u)
     obj.scale.set(rad,rad*(1.14+u*6.),rad)
     obj.updateMatrix()
     dots.setMatrixAt(count,obj.matrix)
     const wave=(.5+.5*sin(b.v*6.7))**3
     dots.setColorAt(count,tone.setRGB(.009+wave*.11,.017+wave*.481,.083+wave*.86))
     count++
   }
   dots.count=count
   dots.instanceMatrix.needsUpdate=true
   if(dots.instanceColor)dots.instanceColor.needsUpdate=true
   for(const {P,geometry,s,a,delay,rad,width,z} of bands){
     const h=ease(delay-.107,delay+.237,dt)
     for(let j=0;j<32;j++){
       const u=j/31,f=h*u,phase=a+f*6.31-dt*7.44
       const spread=sin(PI*u)**.88
       const x=s*(rad*(.37+f)+f*89+.366*rad*cos(phase)*spread+17*cos(8*u+5*a)*spread)
       const y=rad*.69*sin(phase)*spread-186*f*f+37+48*cos(a)+24*sin(17*u-3*dt+2*a)*spread
       const depth=z-110+(14+97*f)*cos(a+.7+f*3.8)
       const w=width*spread*h*(.494+.26*sin(phase*1.67)+.241*cos(14*u+phase))
       for(let k=0;k<2;k++){
         const d=(k*2-1)*w
         P.setXYZ(j*2+k,x+s*d*f,y+d*.97,depth+.47*d*sin(a))
       }
     }
     P.needsUpdate=true
     geometry.computeVertexNormals()
   }
 }
}
