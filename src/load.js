// Geometry probes. Bone centreline distances are alarms, not hull collisions.
// Surface contacts (actual mesh points) have their own tests at the cues.
import {T,point,vec} from './math.js'
const fixed=n=>Math.round(n*1000)/1000
const center=node=>point(node,0,0,0)
const dot=(a,b,q)=>new T.Line3(a,b).closestPointToPoint(q,true,vec())
// Lowest actual point of the outsole and its position in street space.
// Use a centre of the load band so that the equidistant vertices of a
// stationary flat tread cannot jump between the heel and toe with roundoff.
export function sole(foot){
 const mesh=foot.children[0]
 mesh.updateWorldMatrix(true,false)
 const a=mesh.geometry.attributes.position.array,m=mesh.matrixWorld.elements
 let h=Infinity
 for(let i=0;i<a.length;i+=3){
    const y=m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13]
    h=Math.min(h,y)
 }
 let x=0,z=0,mass=0
 for(let i=0;i<a.length;i+=3){
    const y=m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13]
    if(y>h+.5)continue
    const w=(.5+h-y)**2
    x+=w*(m[0]*a[i]+m[4]*a[i+1]+m[8]*a[i+2]+m[12])
    z+=w*(m[2]*a[i]+m[6]*a[i+1]+m[10]*a[i+2]+m[14])
    mass+=w
 }
 return vec(x/mass,h,z/mass)
}
export function plane(cam,p){
 const q=p.clone().applyMatrix4(cam.matrixWorldInverse)
 if(-q.z<cam.near||-q.z>cam.far)return null
 q.applyMatrix4(cam.projectionMatrix)
 if(!Number.isFinite(q.x+q.y)||Math.abs(q.x)>1.04||Math.abs(q.y)>1.04)return null
 return [Math.round((q.x+1)*1920),Math.round((1-q.y)*1080)]
}
export function survey(a,cam,floor=-855){
 const s=a.body.getWorldScale(vec()).x
 const inLens=(p,r=0)=>!!plane(cam,p)||(r>0&&!!plane(cam,p.clone().add(vec(0,r,0))))
 const head=center(a.root),hip=center(a.pelvis),chest=point(a.chest,0,520,0)
 const limbs=a.guides.map(({arm,palm,fore,leg,shin,foot})=>({
   hand:point(palm.node,0,63,0),elbow:center(fore),wrist:center(palm.node),shoulder:center(arm),
   thigh:center(leg),knee:center(shin),ankle:center(foot),shoe:sole(foot)}))
 let err=0,closest=Infinity,near=null
 for(const [i,limb] of limbs.entries()){
   const {hand,wrist,shoulder,elbow,knee,ankle,shoe,thigh}=limb
   limb.pos=plane(cam,shoe)
   limb.inLens=inLens(shoe,73*s)
   limb.gap=shoe.y-floor
   const distance=(a,b,len)=>Math.abs(a.distanceTo(b)/s-len)
   err=Math.max(err,distance(shoulder,elbow,303),distance(elbow,wrist,284),distance(knee,ankle,402),distance(thigh,knee,398))
   const look=(p,q,key,radius)=>{
     const space=p.distanceTo(q)/s
     if(!inLens(p))return
     if(space-radius<closest){
       closest=space-radius;near=[key+i,plane(cam,p),fixed(space)]
     }
   }
   look(hand,head,'palm/head',92)
   look(hand,dot(hip,chest,hand),'palm/trunk',120)
   for(const {thigh,knee,ankle} of limbs){
     look(hand,dot(thigh,knee,hand),'palm/thigh',85)
     look(hand,dot(knee,ankle,hand),'palm/shin',77)
   }
 }
 return {id:a.id,limbs,head,hip,chest,s,err,closest,near}
}
// Broad-phase only: find a crossing to inspect on the actual posed surfaces.
// Exclude joint pairs that are intended to touch one another on the same limb.
export function crossing(a,b,cam){
 let low=Infinity,record=null
 for(let [i,c] of a.limbs.entries()){
   for(let [id,x,r] of [['palm',c.hand,30],['boot',c.ankle,49],['knee',c.knee,59],['elbow',c.elbow,38]]){
     const q=plane(cam,x)
     if(!q)continue
     const test=(name,y,k)=>{
        const gap=x.distanceTo(y)-r*a.s-k*b.s
        if(gap<low){
           low=gap
           record=[a.id+' '+id+i+' / '+b.id+' '+name,q,fixed(gap)]
        }
     }
     test('head',b.head,78)
     test('body',dot(b.chest,b.hip,x),109)
     for(const [j,p] of b.limbs.entries()){
        test('forearm'+j,dot(p.elbow,p.wrist,x),40)
        test('upper arm'+j,dot(p.shoulder,p.elbow,x),47)
        test('thigh'+j,dot(p.thigh,p.knee,x),65)
        test('shin'+j,dot(p.knee,p.ankle,x),47)
     }
   }
 }
 return record
}
export function mechanics(cast,cam,floor=-855){
 const bodies=cast.filter(a=>a.body.visible).map(a=>survey(a,cam,floor))
 let near=null,lock=null
 const loads=[]
 let strain=0
 for(const a of bodies){
   if(!Number.isFinite(a.err))throw Error('Broken rig '+a.id)
   strain=Math.max(strain,a.err)
   if(a.near&&(!near||a.closest<near[3]))near=[a.id+' '+a.near[0],a.near[1],a.near[2],fixed(a.closest)]
   for(let [i,l] of a.limbs.entries()){
     if(!Number.isFinite(l.gap))throw Error('Outsole '+a.id)
     if(l.inLens)loads.push([a.id,i,fixed(l.gap),fixed(l.knee.y-floor),fixed(l.shoe.x),fixed(l.shoe.z)])
   }
   for(const b of bodies)if(b!==a){
     const r=crossing(a,b,cam)
     if(r&&(!lock||r[2]<lock[2]))lock=r
   }
 }
 return {loads,near,lock,strain:fixed(strain)}
}
