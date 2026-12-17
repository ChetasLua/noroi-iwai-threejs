// The seal is formed in the palm's unmirrored, millimetre bind space.
// +Y points along the fingers, +Z is dorsal. The right-hand mount already
// mirrors X. Do not mirror a second time, or rotate the caller's wrist.
import {vec,ease,mix,sat} from './math.js'

// A tight fist doubles the inside of a tubular knuckle back through
// itself. Give just the short palmar folds a smooth path between the web
// and the distal pad. Keep the nails, bony ridges and contact points fixed.
const skinMaps=new WeakMap()
function skinMap(geometry){
 const {tag,normal}=geometry.attributes
 const lanes=[],edited=new Uint8Array(tag.count)
 for(const digit of [3,4]){
  const rows=new Map()
  for(let i=0;i<tag.count;i++){
   const y=tag.getY(i)
   if(tag.getW(i)!==digit||y>62)continue
   if(!rows.has(y))rows.set(y,[])
   rows.get(y).push(i)
   if(y> -16)edited[i]=1
  }
  const grid=[...rows.values()]
  if(!grid.length)continue
  for(let i=0;i<grid[0].length;i++){
   const inside=ease(0,-.47,tag.getZ(grid[0][i]))
   if(inside)lanes.push({indices:grid.map(row=>row[i]*3),inside})
  }
 }
 return {lanes,edited,original:new Float32Array(normal.array.length)}
}
export function settleFolds(geometry,u){
 const compression=.49*ease(.28,.688,u)
 if(!compression)return
 if(!skinMaps.has(geometry))skinMaps.set(geometry,skinMap(geometry))
 const {lanes,edited,original}=skinMaps.get(geometry)
 const {position,normal}=geometry.attributes
 const xy=position.array
 for(const {indices,inside} of lanes){
  const k=compression*inside
  for(let pass=0;pass<6;pass++)for(let axis=0;axis<3;axis++){
   let last=xy[indices[0]+axis]
   for(let j=1;j<indices.length-1;j++){
    const id=indices[j]+axis,x=xy[id]
    xy[id]=x+k*(last+xy[indices[j+1]+axis]-2*x)
    last=x
   }
  }
 }
 // Keep the hand rig's welded web and heel normals outside this patch.
 original.set(normal.array)
 geometry.computeVertexNormals()
 for(let i=0;i<normal.count;i++)if(!edited[i]){
  const j=i*3
  normal.setXYZ(i,original[j],original[j+1],original[j+2])
 }
 position.needsUpdate=normal.needsUpdate=true
}

export function crossFingers(palm,amount,t){
 // The wrist owns the shot clock (t). Soft-tissue contact is a function
 // of closure only: no time noise, frame cache, or integration on hold.
 const u=sat(amount)
 const lift=ease(0,.47,u),fan=ease(.275,.929,u),seat=ease(.54,1,u)
 const fold=ease(.033,.927,u),knuckle=ease(.031,.572,u)
 const pressure=mix(.12,.97,fold),portrait=.74*ease(.11,.84,u)
 // Separate the two fingers in depth before sweeping them together.
 // The middle finger comes forward, crosses the index, then hooks down.
 // Angles are radians. The small MCP offsets open the web; the rig
 // retains the same bone lengths throughout all three phases.
 const index={
  socket:vec(mix(2.15,5.15,knuckle),-1.3*knuckle,-2*knuckle),
  splay:mix(-.144,.303,fan),
  bends:[mix(.198,.245,lift)-.04*seat,
         mix(.228,.045,lift)-.037*seat,
         mix(.186,.097,lift)+.048*seat]
 }
 const middle={
  socket:vec(mix(.45,-.75,knuckle),1.7*knuckle,2.75*knuckle),
  splay:mix(-.033,-.257,fan),
  bends:[mix(.252,-.223,lift)+.059*seat,
         mix(.278,.043,lift)+.56789*seat,
         mix(.234,.055,lift)+.075*seat]
 }
 // As the hand cups, draw the two shorter fingers into the heel and
 // delay the thumb's sweep until its pad clears the ring fingertip.
 const arch=1-fold
 const cross=[index,middle,
  {socket:vec(mix(-.84,-1.36,knuckle),0,0)},
  {socket:vec(mix(-1.24,-1.38,knuckle),0,0)}]
 palm.flex(pressure,1,1,{portrait,cross,
  2:[0,.046*fold,0],3:[0,.154*fold,0],
  4:[-.138*arch,.134*arch,0,-.0308*fold-.14*(1-ease(.29,.988,u)),-.34*fold]
 })
 settleFolds(palm.mesh.geometry,u)
}
