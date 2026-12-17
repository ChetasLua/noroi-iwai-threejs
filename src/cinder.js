// Cut back across the street. Positive world X is the hound's travel direction.
// The cover hand is the anatomical right, screen left. All positions in mm.
import {T,tau,vec,mix,pulse,random,ease,sin,cos} from './math.js'
import {radius} from './kneel.js'
import {blue} from './effects.js'
import {sun} from './surface.js'

export const crack=38.633, stamp=38.922, hits=[0,1,3,4,6,8]
export const targets=[[2056,-306],[2772,18]]
export const angle=1.126
export function fall(t,center,pose){
 const u=ease(38.326,38.629,t),k=t-crack
 const brace=ease(-.112,.122,k),drive=ease(.099,.378,k)
 // Deceleration into the initial hit; 293 ms to catch the body on the
 // extended leg, then flex into a lower position to absorb its momentum.
 const weight=ease(stamp-.016,stamp+.092,t),dt=Math.max(-.322,k)
 const elapsed=Math.max(-.125,Math.min(.289,dt))
 const y=11-415*elapsed-1702*elapsed*elapsed-77*weight-99*Math.max(0,-dt-.125)
 const x=2291+480*(dt+.023)-45*weight
 center[0]=mix(center[0],x,u)
 center[1]=mix(center[1],y,u)
 const hand=[
    [226-74*brace+23*drive,271+83*brace-84*drive,289+96*brace-113*drive],
    [416+37*brace+22*drive,218+33*brace-171*drive,-364-52*brace+262*drive]
 ]
 for(let i=0;i<2;i++)for(let j=0;j<3;j++)pose[i][3+j]=mix(pose[i][3+j],hand[i][j],u)
 const legs=targets.map(([x,z],i)=>{
    const down=stamp-.031*i,fall=Math.max(0,down-t),travel=Math.min(fall,.5)
    const lift=i?Math.min(241,664*travel+543*travel*travel):Math.min(280,819*travel+229*travel*travel)
    const span=i?angle:0
    // Rear toe precedes the flat front shoe. Freeze world position as
    // soon as each outsole first touches the road.
    return vec(x-(i?365:606)*travel,-855+radius(span)+lift,z+58*travel)
 })
 return {u,legs,weight,brace,drive,k}
}
export function addCrash(points,r){
 for(let i=0;i<targets.length;i++){
   let [x,z]=targets[i]
   const drops=[]
   for(let j=0;j<(i?26:54);j++){
     const a=r(0,tau),v=r(367,1773)
     drops.push([sin(a)*v,cos(a)*v-130,r(405,1565),r(1.7,5.6)])
   }
   const b=i?154:73
   points.push({t:stamp-.031*i,x:x-.978*b,z:z+.209*b,drops})
 }
}
// Launch frame centres from node check/landingQA.mjs --guides; mm.
export const origins=[[2400.209,476.339,-128.566],[2421.398,446.92,-49.027],[2395.744,379.363,-225.418],[2439.615,344.899,-107.585],[2519.895,411.464,-212.621],[2541.348,381.588,-88.178]]
const bodySites=[[4,85],[16,80],[-10,71],[9,67],[-3,90],[13,87]]
export function markers(a){
 const plate=a.chest.getObjectByName('Mantle / thorax')
 const V=plate.geometry.attributes.position
 return bodySites.map(([x,y])=>plate.localToWorld(vec().fromBufferAttribute(V,y*177+88+x)))
}
function crystal(){
 const g=new T.BufferGeometry(),points=[]
 const base=[[-.72,.07,-.36],[.84,.24,-.59],[.51,-.24,.66],[-.67,.11,.47]]
 for(let i=0;i<4;i++){
   const a=base[i],b=base[(i+1)%4]
   points.push(...a,.22,1,.11,...b,...a,...b,-.058,-1,-.06)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.computeVertexNormals()
 return g
}
function storm(parent){
 const r=random(7541)
 const shader=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`
     varying vec3 normalV,shade;
     void main(){
       normalV=normalize( normalMatrix * mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))) );
       shade = instanceColor;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec3 normalV,shade;
     void main(){
       vec3 v=normalize(normalV);
       float f = pow(abs(dot(v,vec3(-.362,.538,.759))),10.);
       float g = .5 + .5 * dot(v,vec3(-.26,.704,.63));
       vec3 col = vec3(.068,.145,.26)*(1.-g) + shade*(.324+.881*g) + f*vec3(.852,1.093,1.34);
       gl_FragColor = vec4(col,1.);
     }`})
 const chips=new T.InstancedMesh(crystal(),shader,214)
 const flare=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),260)
 for(const o of [chips,flare]){
   o.frustumCulled=false;o.count=0
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.setColorAt(0,new T.Color(.16,.63,1));o.instanceColor.setUsage(T.DynamicDrawUsage)
   parent.add(o)
 }
 const debris=hits.map((_,index)=>Array.from({length:33},(_,j)=>{
    const a=r(-2.1,2.4),v=r(382,3160)
    const dir=vec(-1.16+r(-.39,1.04),sin(a)*1.24,cos(a)*.92+.3).normalize().multiplyScalar(v)
    const size=j<6?r(5,13):r(.88,4.15)
    return {dir,spin:vec(r(-1,1),r(-1,1),r(-1,1)).normalize(),W:r(-25,25),j,
      size,stretch:r(1.32,3.1),life:r(.183,.442),warm:r()>.812,phase:r(0,6.28)}
 }))
 const inv=new T.Matrix4(),M=new T.Matrix4(),o=new T.Object3D(),Y=vec(0,1,0),c=new T.Color()
 return function(t,a){
   chips.count=flare.count=0
   if(!a)return
   parent.updateWorldMatrix(true,false)
   inv.copy(parent.matrixWorld).invert()
   const submit=(m,R,G,B)=>{
     o.updateMatrix();m.setColorAt(m.count,c.setRGB(R,G,B))
     m.setMatrixAt(m.count++,M.multiplyMatrices(inv,o.matrix))
   }
   const sites=markers(a),weights=[]
   let closest=0,peak=-1
   for(let i=0;i<hits.length;i++){
     const dt=t-crack-hits[i]/60,anchor=sites[i]
     const flareLevel=pulse(dt,.011,.022)
     if(flareLevel>peak){peak=flareLevel;closest=i}
     weights.push(dt)
     if(dt<0){
       const r=vec(7625-127*i,(-1791+577*i)-4905*dt,-1494+305*sin(i))
       const f=r.clone().normalize()
       o.position.copy(anchor).lerp(vec(...origins[i]),ease(.001,.044,-dt)).addScaledVector(r,dt).addScaledVector(f,-49)
       o.quaternion.setFromUnitVectors(Y,f)
       o.scale.set(8.5,49,10.2)
       submit(chips,.37,.89,1.4)
       o.position.addScaledVector(f,-192)
       o.scale.set(6,226,6)
       submit(flare,.133,.56,.833)
       continue
     }
     let scale=ease(.103,.009,dt)
     if(scale>.002){
        for(let n=0;n<5;n++){
         const l=scale*(n%2?34:92)
         o.position.copy(anchor).add(vec(-11,5,6))
         o.scale.set(6*scale,l,6*scale)
         o.rotation.set(sin(n),cos(7*n),n*1.72+i*.472)
         submit(flare,.733,1.062,1.19)
        }
     }
     const origin=anchor.clone().lerp(vec(...origins[i]),ease(0,.025,dt))
     for(const {dir,W,j,spin,size,stretch,life,warm,phase} of debris[i]){
        if(dt>=life)continue
        const k=ease(life,.62*life,dt),drag=(1-Math.exp(-1.52*dt))/1.52
        // Release the flying facets from the moving ribcage over 25 ms.
        // Their horizontal velocity then decays under drag, Y falls under gravity.
        o.position.copy(origin).addScaledVector(dir,drag+.004)
        o.position.x-=184*drag
        o.position.y+=281*drag-4905*dt*dt
        if(o.position.y < -853)continue
        if(j<10){
           o.quaternion.setFromAxisAngle(spin,W*dt+phase)
           o.scale.set(size*k,stretch*size*k,size*.72*k)
           if(warm)submit(chips,.952,.49,.157)
           else submit(chips,.198,.722,1.1)
        }else{
           const intensity=k*(.89+.327*cos(dt*32+phase))
           o.quaternion.setFromUnitVectors(Y,dir.clone().normalize())
           o.scale.set(size*k,(size+dir.length()*.0037)*k,size*k)
           if(warm)submit(flare,1.17*intensity,.492*intensity,.12*intensity)
           else submit(flare,.379*intensity,.842*intensity,1.024*intensity)
        }
     }
   }
   for(const p of [chips,flare])p.instanceMatrix.needsUpdate=p.instanceColor.needsUpdate=true
   return {t,sites,hit:weights.findIndex(k=>k>=0&&k<1/60),peak,origin:sites[closest],pieces:chips.count+flare.count}
 }
}
export function shatter(t,a,d){
 const {crew,beam,mix:post}=d
 const dog=crew.dog
 dog.storm??=storm(dog.root)
 const beat=crew.fall=dog.storm(t,a)
 const {origin,peak}=beat,k=t-crack
 const shine=.455*peak+.146*ease(.257,0,k)
 sun.magnet.value.copy(origin)
 sun.nova.value.copy(blue).multiplyScalar(shine)
 post.bloom=.38
 post.streak=.033+.106*peak
 post.lens=.157*peak
 beam(origin,shine*.609,blue)
}

