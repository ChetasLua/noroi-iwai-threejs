import {T,vec,ease} from './math.js'
// A small contact manifold rather than an interpenetrating pair of spheres.
// Units are in the recipient's head frame. This is a local front-cheek
// height field; it is never used to test the ear or back of the head.
export function manifold(a,b,cheek,mouth){
 const A=a.root.matrixWorld,B=b.root.matrixWorld
 const rel=A.clone().invert().multiply(B),reverse=new T.Matrix3().setFromMatrix4(rel).invert()
 const normal=cheek(a,54.1,-43).sub(cheek(a,53.9,-43)).cross(cheek(a,54,-42.9).sub(cheek(a,54,-43.1))).normalize()
 const depth=p=>{
  let x=p.x,y=p.y,q
  for(let i=0;i<10;i++){q=cheek(a,x,y);x+=p.x-q.x;y+=p.y-q.y}
  q=cheek(a,x,y)
  if(q.z<8)return 20
  const du=cheek(a,x+.05,y).sub(cheek(a,x-.05,y))
  const dv=cheek(a,x,y+.05).sub(cheek(a,x,y-.05))
  return du.cross(dv).normalize().dot(p.clone().sub(q))
 }
 // Compress both vermilion pads. At the corners the lip is pulled
 // away from the contact, so leave the crease and smile line mobile.
 function fit(x,y){
  if(Math.abs(x)>=16||y< -73||y> -52)return vec()
  const p=mouth(b,x,y).applyMatrix4(rel)
  const d=depth(p)
  if(d<=-5||d>=5)return vec()
  const lobe=Math.exp(-(((y+65.35)/3.31)**2+(x/8.7)**2))
  const w=ease(16,7,Math.abs(x))*ease(10,5,Math.abs(y+63))
  const pad=w*(1.21*lobe+.35*Math.exp(-(((y+61.1)/1.41)**2+(x/7.23)**2)))
  const pushed=p.clone().addScaledVector(normal,-pad)
  const gap=depth(pushed)
  const target=Math.max(-.035,gap*(.33+.67*ease(0,3.11,gap)))
  for(let j=0;j<3;j++)pushed.addScaledVector(normal,(target-depth(pushed))*w)
  return pushed.sub(p).applyMatrix3(reverse)
 }
 function measure(){
  let min=10,area=0,sum=0,total=0,under=0
  for(let j=-34;j<=34;j++)for(let i=-46;i<=46;i++){
   const x=i*.25,y=-63+j*.25
   const p=mouth(b,x,y),before=depth(p.clone().applyMatrix4(rel))
   if(before< -8)continue
   const d=depth(p.add(fit(x,y)).applyMatrix4(rel))
   if(d<min)min=d
   if(d<.16){area+=.0625;sum+=Math.abs(d);total++}
   if(before<under)under=before
  }
  return {beforeMinimum:under,afterMinimum:min,areaUV:area,meanGap:sum/Math.max(total,1)}
 }
 function bind(){
  const mesh=b.root.children.find(o=>o.material?.defines?.SKIN)
  const g=mesh.geometry,p=g.attributes.position
  const pad=new T.BufferAttribute(new Float32Array(3*p.count),3)
  for(let i=0;i<p.count;i++)if(p.getZ(i)>40){
    const x=p.getX(i),y=p.getY(i)
    if(y< -52&&y> -73&&Math.abs(x)<16){
      const q=fit(x,y)
      pad.setXYZ(i,q.x,q.y,q.z)
    }
  }
  g.setAttribute('contactMove',pad)
 }
 return {fit,measure,bind}
}
