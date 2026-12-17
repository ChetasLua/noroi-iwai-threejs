// Side-on recovery shot only. Both boundaries are cuts. The bind mesh
// changes here, not the lengths, material, spring state or order of guides.
import {T,PI,vec,add,data,Quilt,mix,ease,pulse,sin,cos} from '../math.js'

export const inProfile=t=>t>=104.702&&t<106.5

function tuck(hair){
 const g=hair.geometry,{position,normal,tag,bone}=g.attributes
 const p=position.clone(),rows=new Map()
 // Positive-X half from groom(): 13 main to 25 nape (including the
 // recessed coverage locks); 32 sweep, 33 short return, 34 cheek.
 let id=-1,last
 for(let i=0;i<p.count;i++){
   const layer=tag.getW(i),s=tag.getZ(i)
   if(layer<0)continue
   if(layer===0&&s!==last){id++;last=s}
   if(id>35)break
   if(id<13||(id>25&&id<32))continue
   const t=tag.getY(i),u=tag.getX(i),x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   let dx=0,dy=0,dz=0
   // Sweep back around the upper pinna and return under, leaving a few
   // millimetres of breathing room at the stud. Positive Z is anterior.
   if(id===13){
     const front=.62-.38*u*(1-ease(.938,1,t))
     const roll=9.65*pulse(y,-14,27)+2.38*pulse(y,-38,42)
     dx-=1.76*front*pulse(y,-22,34)
     dz-=front*(roll+4.31*pulse(t,.922,.038))
     dy+=1.22*front*pulse(t,.928,.039)
   }else if(id===32||id===33){
     const front=.64+.36*u*(1-ease(.788,1,t))
     dz-=front*(id===32?10.75*pulse(y,-11,29):4.14*pulse(y,2,18))
     dx-=1.13*front*pulse(y,-14,26)
   }else if(id===34){
     dz+=1.54*pulse(y,-18,14)-1.79*ease(-31,-52,y)
     dx+=.73*pulse(y,-27,21)
   }
   if(id!==33&&id!==34){
     // A small stagger between scissor bites, not jitter per vertex.
     // The near/far faces of each lenticular lock remain sewn together.
     const hem=ease(.742,.963,t),chip=hem*(1-ease(.905,1,t))
     dy+=hem*(1.79*sin(s*29)+.72*cos(s*51))+1.52*ease(.943,1,t)
     dy+=chip*(1.28*sin(6.51*u+s*23)+.83*cos(3.47*u-s*14))
     dz+=hem*(1.38*sin(s*36)+.86*cos(t*21+s*17))
   }
   p.setXYZ(i,x+dx,y+dy,z+dz)
   if(layer!==0||u!==(id===32?1:-1))continue
   if(!rows.has(id))rows.set(id,[])
   const row=rows.get(id)
   if(!row.length||t>tag.getY(row.at(-1)))row.push(i)
 }
 // Never change the active geometry's identity or draw range: the earlier
 // casting insert already has its own range and the palette owns disposal.
 const shell=new T.BufferGeometry()
 shell.setIndex(g.index);shell.setAttribute('position',p);shell.computeVertexNormals()
 const origP=position.array.slice(),origN=normal.array.slice()
 const quilt=new Quilt(),joints=[],axes=[]
 // Follow a measured seam on the existing moving guide. The sample's
 // fractional joint number is exactly the one used by the broad lock.
 function edge(id,start,stop,girth,bow,slip,fall){
   const row=rows.get(id)
   if(!row||tag.getY(row.at(-1))!==1)throw Error('Nobara: missing bob seam '+id)
   const line=new T.CatmullRomCurve3(row.map(i=>vec().fromBufferAttribute(p,i)),false,'catmullrom')
   const a=bone.getX(row[0]),b=bone.getX(row.at(-1)),s=tag.getZ(row[0])
   const at=f=>{
     const u=mix(start,stop,f),v=line.getPoint(u),lift=sin(PI*f)
     v.x+=.8*lift+.54*ease(.14,.48,f)
     v.z+=bow*lift+mix(-1.32,slip,ease(.03,1,f))
     v.y-=fall*ease(.22,1,f)
     return v
   }
   quilt.patch(2,24,(u,f)=>{
     const v=at(f),t=mix(start,stop,f),w=girth*(.018+.982*sin(PI*f)**.73)*(1-.4*f)
     const d=at(Math.min(1,f+.006)).sub(at(Math.max(0,f-.006))).normalize()
     const across=vec(0,d.z,-d.y).normalize()
     v.addScaledVector(across,(2*u-1)*w)
     v.x+=.27*w*sin(PI*u)
     joints.push(mix(a,b,t));axes.push(d.x,d.y,d.z)
     return [v,[2*u-1,t,s,1.31]]
   })
 }
 edge(32,.54,.773,.82,3.56,1.41,2.13)
 edge(13,.625,.856,.58,3.42,.54,1.12)
 edge(13,.804,.983,1.07,2.63,4.73,5.55)
 edge(34,.568,.966,.51,2.33,1.66,2.85)
 edge(14,.785,.994,.93,1.43,3.94,3.92)
 edge(16,.829,.996,.81,1.06,3.11,4.44)
 edge(19,.771,1,.89,1.42,3.45,3.89)
 edge(22,.831,.986,.73,1.88,1.87,4.17)
 const strands=quilt.mesh(hair,hair.material)
 data(strands.geometry,'bone',joints,1);data(strands.geometry,'strandAxis',axes)
 strands.frustumCulled=false
 return visible=>{
   strands.visible=visible
   position.array.set(visible?p.array:origP)
   normal.array.set(visible?shell.attributes.normal.array:origN)
   position.needsUpdate=normal.needsUpdate=true
 }
}
export function bobline(hair){
 const advance=hair.userData.simulate
 let active=false,set
 hair.userData.simulate=t=>{
   advance(t)
   const on=inProfile(t)
   if(on!==active){
     set??=tuck(hair)
     set(on);active=on
   }
 }
}

// The solved cloth ribbon has almost zero area when seen along its short
// axis. The soldered gold core follows all seven solved cross-sections.
// No new mass, substitute pendulum, hand-keyed pose or camera-facing card.
export function chainCore(anchor,chain,stone,gold){
 const nodes=chain.nodes,links=[],centres=[],up=vec(0,1,0),dir=vec()
 // The closest point of the +X lobule to the stud's centre is
 // (75.3,-31.1,14.1), 2.49 mm from a bead of radius 2.43. Seat the
 // pin and its tapered cup there rather than dragging the fixed nodes.
 const stud=vec(75.3,-31.1,14.1).sub(anchor.position).normalize()
 const cup=add(anchor,new T.CylinderGeometry(1.18,2.03,1.59,14),gold)
 cup.position.copy(stud).multiplyScalar(2.12)
 cup.quaternion.setFromUnitVectors(up,stud)
 cup.visible=false
 const wire=new T.CylinderGeometry(.625,.625,1,8)
 for(let i=0;i<nodes.length/2;i++){
   centres.push(vec())
   const link=add(anchor,wire,gold)
   link.visible=false;links.push(link)
 }
 return on=>{
   cup.visible=on
   for(const link of links)link.visible=on
   if(!on)return
   for(let i=0;i<centres.length;i++){
     anchor.worldToLocal(centres[i].copy(nodes[i*2].pos).lerp(nodes[2*i+1].pos,.5))
   }
   for(let i=0;i<links.length;i++){
     const a=centres[i],b=centres[i+1]??stone.position,l=links[i]
     l.position.lerpVectors(a,b,.5)
     dir.subVectors(b,a)
     l.scale.y=dir.length()+.21
     l.quaternion.setFromUnitVectors(up,dir.normalize())
   }
 }
}
