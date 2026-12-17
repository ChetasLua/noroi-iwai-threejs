import {T,vec,Quilt,group,point,mix,sat,ease,cos,sin} from './math.js'
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {material} from './surface.js'

// Near hand, posed in the other actor's jacket space. The controls travel
// from the middle of each finger pad to DIP, PIP, MCP, carpus, forearm.
// Radius is the radius of the soft tissue, not a rigid cylinder diameter.
const paths=[
 [[-58.7,697.8,77.8,6.45],[-52,688,92,6.61],[-42,671,113,7.61],[-32,652,136,9.03],[-24,628,148,11.33],[-14,601,159,14.53],[2,569,162,15]],
 [[-75.6,706.2,50.9,6.89],[-73,694,70,6.99],[-64,670,99,7.82],[-54,640,126,9.65],[-45,619,146,12.6],[-28,594,153,15.1],[-10,561,161,15.5]],
 [[-74.4,693.6,31.4,6.41],[-81,682,51,6.62],[-83,658,86,7.44],[-74,636,113,8.89],[-62,610,135,11.13],[-43,586,147,14.38],[-25,554,157,14.68]],
 [[-89,671,35,5.43],[-93,661,55,5.68],[-94,642,85,6.19],[-88,622,111,7.94],[-75,601,129,10.36],[-55,578,139,12.87],[-36,549,152,13.74]],
 [[-16.94,658,100.7,8.02],[-8,646,125,8.37],[-2,626,145,10.02],[-3,607,154,12.53],[-6,589,161,15.77],[1,564,164,15.19]]
]
const handSkin=`
  vec3 ink=vec3(.412,.216,.212), tint=vec3(.988,.824,.751);
  float back=powc(1.-facing,2.64);
  float lightBand=smoothstep(-.21,.46,e);
  float joint=D.x;
  float crease=D.y;
  float pad=D.z;
  float closeEdge=D.w;
  float wrist=1.-smoothstep(600.,646.,local.y);
  float shallow=sin(.167*local.y+.067*local.z)+.4*sin(.293*local.z-.256*local.x);
  float freckle=noise(.22*local.xy+local.z*.05);
  float micro=noise(1.35*local.xy+13.+local.z*.264);
  float pores=(micro-.5)*.058+(freckle-.5)*.043;
  float warmth=noise(local.xy*.106+local.z*.062)-.5;
  float film=noise(local.xy*2.26+local.z*.78)-.5;
  pores+=film*.026;
  vec3 light=mix(vec3(.794,.536,.501)*fill,key,.23+.59*lightBand+.17*soft);
  col=mix(base,tint,.38)*light*(1.+pores);
  col+=vec3(.071,.008,.003)*H((e-.06)/.48);
  col*=1.-vec3(.031,.149,.104)*(joint*.67+pad*.86);
  float wrinkles=.51+.49*sin(.34*local.x+.92*local.y+.412*local.z+.4*shallow);
  col=mix(col,ink*fill,crease*(.379+.231*freckle+.162*wrinkles)*(.28+.72*powc(facing,.78)));
  float plane=H((joint-.47)/.174);
  col-=plane*vec3(.031,.045,.034)*(.44+.56*wrinkles)*(.39+.61*facing);
  col+=key*.071*powc(spec,23.)+.04*joint*soft+back*vec3(.086,.024,.021);
  float f=smoothstep(553.,647.,local.y),X=local.x;
  float tendon=.85*H((X-mix(-6.,-32.,f))/7.81)+.56*H((X-mix(-14.,-54.,f))/6.6)
     +.39*H((X-mix(-22.,-74.,f))/5.7)-.43*H((X-mix(-17.,-64.,f))/7.);
  float ridge=smoothstep(551.,588.,local.y)*(1.-smoothstep(635.,680.,local.y))*smoothstep(82.,133.,local.z);
  float side=dot(n,normalize(vec3(-.89,.46,.09)));
  col*=.881+.111*facing+.013*shallow*wrist+.104*tendon*ridge;
  col*=1.-vec3(.15,.119,.073)*smoothstep(2.,45.,X+33.+.21*(local.y-644.));
  col+=vec3(.04,.043,.032)*H((X+32.)/8.)*H((local.y-650.)/12.);
  col+=vec3(.023,.013,.011)*joint*H((local.y-645.)/13.);
  col-=vec3(.008,.028,.023)*H((local.y-635.-.4*(local.x+46.))/8.)*(1.-joint);
  col*=1.-vec3(.207,.34,.308)*closeEdge*handLoad;
  col*=1.-vec3(.131,.228,.173)*powc(1.-facing,1.94);
  col+=vec3(.078,.107,.146)*side*(.71+.29*joint);
  col*=1.-vec3(.016,.092,.077)*joint;
  col+=key*.052*powc(facing,6.)*(.18+joint);
  col*=vec3(.983,.956,.947)+vec3(.022,.047,.051)*warmth;
  col+=vec3(.051,.004,.003)*joint+vec3(.011,.021,.047)*wrist;
  col*=1.-vec3(.057,.067,.049)*(1.-smoothstep(.2,.83,facing));
  col+=vec3(-.033,.009,.016)*wrist*H((local.x+33.+.42*(local.y-615.)+shallow)/3.);
`
const nacre=`
  float x=D.x,y=D.y;
  float edgeDistance=min(min(1.-abs(x),y*2.),2.*(1.-y));
  float moon=1.-smoothstep(.03,.18,1.-y+.11*x*x);
  float free=1.-smoothstep(.071,.205,y+.071*x*x);
  float tiny=noise(st*vec2(61.,36.)+D.z)-.5;
  float curve=x+.41-.261*sin(y*3.52)-.041*y+.067*sin(6.*y+3.*D.z)+.05*tiny;
  float cuticle=H((y-.927-.052*cos(4.*x))/.064);
  float tipEdge=H((y-.112+.041*x*x)/.032);
  vec3 flesh=mix(vec3(.67,.278,.316),vec3(1.,.64,.671),smoothstep(-.48,.63,e));
  vec3 polish=mix(flesh,vec3(.934,.744,.709),moon*.53+free*.83);
  vec3 glint=key*(.26*H(curve/.111)*H((y-.35)/.25)+.241*H((curve+.077)/.079)*H((y-.63)/.073));
  col=polish*mix(fill,key,.73)+glint+key*.074*powc(spec,39.);
  col*=.703+.287*smoothstep(-.021,.155,edgeDistance+.014*tiny);
  col+=vec3(.018,.094,.129)*H((curve+.28)/.35)*H((y-.71)/.19);
  col+=vec3(.054,.073,.067)*H((edgeDistance-.18)/.091)*free;
  col+=vec3(.034,.041,.031)*tipEdge+.018*tiny;
  col*=1.-.112*H((y-.87+.13*x*x+.024*tiny)/.024);
  col=mix(col,vec3(.991,.804,.749)*key,.318*cuticle*(1.+.103*tiny));
`
export function cradle(a,b){
 const rig=group(a.chest),box=vec(-34,623,111)
 const half=105,N=221,h=2*half/N,corner=box.clone().addScalar(-half)
 const skin=material('#ffe5dc',handSkin,{defs:{TAGGED:1,CRADLE:1}})
 const iso=new MarchingCubes(N,skin,false,false,360000)
 const tissue=iso.field
 tissue.fill(-28);iso.isolation=0
 const temp=new Float32Array(tissue.length).fill(-28)
 const ids=[],pos=vec(),im=(x,k)=>(x-corner.getComponent(k))/h
 const blends=[5.2,5.4,5.1,4.6,7.92,7.84]
 const second=new Float32Array(tissue.length).fill(-28)
 const creases=[],pads=[],guides=[]
 for(const [index,points] of paths.entries()){
  const line=new T.CatmullRomCurve3(points.map(k=>vec(...k)))
  guides.push(line)
  pads.push(line.getPoint(0))
  const count=points.length-1
  for(let j=1;j<4;j++)creases.push([line.getPoint(j/count),line.getTangent(j/count),points[j][3],j])
  function deposit(p,r){
    const x=im(p.x,0),y=im(p.y,1),z=im(p.z,2),q=(r+9)/h
    const lo=t=>Math.max(2,Math.floor(t-q)),hi=t=>Math.min(N-3,Math.ceil(t+q))
    const left=lo(x),right=hi(x),bottom=lo(y),top=hi(y),large=q*q
    for(let k=lo(z);k<=hi(z);k++)for(let j=bottom;j<=top;j++){
     const yz=(k-z)**2+(j-y)**2
     if(yz>large)continue
     let offset=(k*N+j)*N
     for(let i=left;i<=right;i++){
       const d2=yz+(i-x)*(i-x)
       if(d2>large)continue
       const v=r-h*Math.sqrt(d2),l=offset+i
       if(temp[l]===-28)ids.push(l)
       if(v>temp[l])temp[l]=v
     }
    }
  }
  const M=Math.ceil(line.getLength()/.83)
  for(let j=0;j<=M;j++){
    const t=j/M,u=t*count,k=Math.min(count-1,Math.floor(u))
    let r=mix(points[k][3],points[k+1][3],ease(0,1,u-k))
    r-=.52*sin(Math.PI*(u-k))**2*(1-ease(2,3,u))
    deposit(line.getPoint(t,pos),r)
  }
  if(index>0&&index<4){
   // Extend *toward* the fingers from a continuous palm. Unlike a
   // transverse connector this cannot leave an isolated gap below a bar.
   const left=guides[index-1],nL=paths[index-1].length-1
   const web=[0,3.17,3.093,3.21][index]
   for(let j=0;j<=64;j++){
     const q=mix(4.65,web,j/64),f=ease(web,web+.67,q)
     const a=left.getPoint(q/nL),b=line.getPoint(q/count)
     for(let k=0;k<3;k++){
       const u=.284+.216*k
       const bridged=pos.copy(a).lerp(b,u)
       bridged.z-=1.74*(1-f)
       deposit(bridged,mix(4.7,10.73,f))
     }
   }
  }
  // At the carpus all five rails become a single wrist. Continue down
  // the bent sleeve below the crop to join the lower arm's wrist target.
  const start=line.getPoint(1),end=vec(-14,553,159)
  for(let j=0;j<=25;j++)deposit(pos.copy(start).lerp(end,j/25),mix(points[count][3],17,j/25))
  for(let idx of ids){
    const high=corner.y+h*(Math.floor(idx/N)%N)
    const k=mix(.81,blends[index]+1.92,ease(672,632,high))
    const x=temp[idx],y=tissue[idx],q=Math.max(0,k-Math.abs(x-y))
    second[idx]=Math.max(second[idx],Math.min(x,y))
    tissue[idx]=Math.max(x,y)+.25*q*q/k
    temp[idx]=-28
  }
  ids.length=0
 }
 // Close the field with a short biased cut at the wrist, out of frame.
 for(let z=0;z<N;z++)for(let y=0;y<42;y++)for(let x=0;x<N;x++){
   let k=(z*N+y)*N+x
   tissue[k]=Math.min(tissue[k],corner.y+h*y-535)
 }
 iso.update()
 if(iso.count>1080000||iso.count===0)throw Error('Hand isosurface capacity')
 const g=new T.BufferGeometry()
 const xyz=iso.geometry.attributes.position.array.slice(0,iso.count*3)
 const normals=iso.geometry.attributes.normal.array.slice(0,iso.count*3)
 const tags=new Float32Array(iso.count*4),delta=vec()
 for(let i=0;i<iso.count;i++){
   const p=pos.fromArray(xyz,i*3).multiplyScalar(half).add(box)
   p.toArray(xyz,i*3)
   let joint=0,line=0,pad=0
   for(const [center,direction,r,idx] of creases){
     delta.subVectors(p,center)
     let d=delta.lengthSq()
     if(d>r*r*4.4)continue
     const h=delta.dot(direction)+.088*delta.x+.17*sin(.58*delta.z)
     joint=Math.max(joint,Math.exp(-d/(r*r*1.91)))
     if(idx===3)continue
     const weight=Math.exp(-d/(r*r*2.1))
     line=Math.max(line,weight*(Math.exp(-((h+.6)**2)/.26)+.44*Math.exp(-((h-1.27)**2)/.42)))
   }
   for(let c of pads)pad=Math.max(pad,Math.exp(-p.distanceToSquared(c)/207))
   const distance=field(p,second)
   const under=(1-ease(0,4.1,Math.abs(distance)))*ease(637,672,p.y)
   // Paired longitudinal extensor tendons rising from the dorsal plane.
   const s=ease(680,635,p.y)*ease(551,588,p.y)*ease(82,133,p.z)
   const f=ease(550,647,p.y)
   const valley=[[-6,-32,7.82],[-14,-54,6.6],[-22,-74,5.7]].reduce((sum,[a,b,sigma])=>sum+Math.exp(-(((p.x-mix(a,b,f))/sigma)**2)),-.31)
   const bump=s*(1.39*valley+.416*valley*valley+1.57*joint)
   xyz[i*3]-=.44*bump;xyz[i*3+2]+=bump
   const tangent=(shift)=>{
    let a=0
    for(let [b,d,r] of [[-6,-32,7.82],[-14,-54,6.6],[-22,-74,5.7]]){
      a+=Math.exp(-(((p.x+shift-mix(b,d,f))/r)**2))
    }
    return a
   }
   const bend=s*(1.39+.832*valley)*(tangent(.25)-tangent(-.25))*2
   const N=vec().fromArray(normals,i*3)
   const slope=(N.z-.44*N.x)*bend
   N.x-=slope
   N.normalize().toArray(normals,i*3)
   tags.set([joint,line,pad,under],i*4)
 }
 g.setAttribute('position',new T.BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.BufferAttribute(normals,3))
 g.setAttribute('tag',new T.BufferAttribute(tags,4))
 rig.add(new T.Mesh(g,skin))
 // Project each nail back onto the trilinear pad field. The rolling
 // edges of the nail stay embedded, even if a phalanx is repositioned.
 function field(p,fieldData=tissue){
    const x=im(p.x,0),y=im(p.y,1),z=im(p.z,2)
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    const at=(k*N+j)*N+i
    const pair=a=>mix(fieldData[a],fieldData[a+1],x-i)
    const row=a=>mix(pair(a),pair(a+N),y-j)
    return mix(row(at),row(at+N*N),z-k)
 }
 const nails=new Quilt()
 for(let i=0;i<5;i++){
   const guide=guides[i],r=paths[i][0][3],tip=guide.getPoint(0)
   const t=guide.getTangent(0)
   const forward=vec([-.48,-.54,-.93,-1.34,.09][i],.12,1)
   const right=t.clone().cross(forward).normalize()
   const face=right.clone().cross(t).normalize()
   nails.patch(24,26,(u,w)=>{
     const x=2*u-1
     const along=r*(-.85+.304*x*x+w*(2.27-.789*x*x-.144*x*x*x*x))
     const width=r*(i===4?.756:.707)*(.776+.224*sin(w*Math.PI))
     const p=tip.clone().addScaledVector(t,along).addScaledVector(right,x*width)
     let lo=0,hi=r*2
     for(let n=0;n<11;n++){
       const s=mix(lo,hi,.5)
       if(field(pos.copy(p).addScaledVector(face,s))<0)hi=s;else lo=s
     }
     const bevel=.137+.35*(1-x*x)*sin(Math.PI*w)
     p.addScaledVector(face,lo+bevel)
     return [p,[x,w,i,0]]
   })
 }
 nails.mesh(rig,material('#df868e',nacre,{defs:{TAGGED:1}}))
 iso.geometry.dispose()
 // Raised clavicle changes both the IK origin and the cloth.
 b.guides[1].arm.position.set(164,579,21)
 const arm=b.guides[1],target=point(a.chest,-14,553,159)
 arm.palm.node.visible=false
 arm.reach(target,point(a.chest,179,225,372),vec(-.35,.83,-.29),vec(.28,0,-1),1,.14)
 // Finger contact patch in head-local coordinates. Vary only surface
 // pressure within 3 mm of the actual pad, and use a wider warm falloff
 // for ambient loss. The relaxed little finger never enters this list.
 const receiver=a.root.children.find(x=>x.material?.defines?.SKIN)
 const pins=[0,1,2,4].map(i=>{
   const loc=a.root.worldToLocal(a.chest.localToWorld(pads[i].clone()))
   return new T.Vector4(loc.x,loc.y,loc.z,paths[i][0][3]/a.root.scale.x)
 })
 receiver.material.uniforms.padAnchor={value:pins}
 rig.name='Cheek support'
 return {points:iso.count,rig,pads,wrist:target}
}
