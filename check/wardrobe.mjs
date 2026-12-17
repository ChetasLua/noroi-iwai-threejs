// Mirror of the school-coat vertex program for camera-side contact tests.
// No skin assumptions; use the sleeve state prepared by the fitting pass.
import {compression} from '../src/gather.js'
import {vec,sin,ease,mix} from '../src/math.js'
const bell=x=>Math.exp(-x*x)
export function jacket(a,vertices=7812){
 let shell
 a.chest.traverse(o=>{
  if(o.material?.uniforms?.legSwing && o.geometry.attributes.position.count===vertices)shell=o
 })
 if(!shell)throw Error(a.id+': missing jacket')
 const out=shell.clone(false)
 const {position}=shell.geometry.attributes
 const p=vec(),q=vec()
 const {lift:{value:l},socketA:{value:s},socketB:{value:r},hipFrame:{value:h},legSwing:{value:b},coatDrag:{value:d}}=shell.material.uniforms
 out.geometry=shell.geometry.clone()
 const write=out.geometry.attributes.position
 for(let i=0;i<position.count;i++){
   const {x,y,z}=p.fromBufferAttribute(position,i)
   const ax=Math.abs(x),side=Math.sign(x),up=x<0?l.x:l.y,front=x<0?l.z:l.w
   const pocket=ease(57,204,ax)*bell((y-397)/129)
   const stripe=y-336-.714*(ax-114)-32*up+22*front*side
   const pressure=pocket*(.78*up+.6*Math.abs(front))
   const c=bell((stripe-14)/14),v=bell(stripe/11)
   p.y+=pocket*(21*up-8*Math.abs(front))
   p.z+=pocket*12*front+pressure*(5.9*c-8*v)*Math.sign(z)
   p.x+=side*pressure*(3*c-5*v)
   p.addScaledVector(x<0?s:r,ease(93,219,ax)*bell((y-483)/93))
   const drape=ease(91,-106,y)*ease(101,-68,z)
   const blend=ease(-35,35,x)
   p.x+=drape*mix(d.x,d.z,blend)
   p.z+=drape*mix(d.y,d.w,blend)
   p.lerp(q.copy(p).applyMatrix3(h),.86*ease(193,-58,y))
   const travel=mix(b.x,b.y,ease(-17,17,p.x))
   const press=ease(50,-112,y)*ease(-51,66,p.z)
   p.z+=press*(13+bell((Math.abs(p.x)-98)/92)*(29+92*travel))
   p.x+=press*side*ease(131,192,ax)*(6+14*travel)
   p.y+=press*travel*31
   const reach=mix(b.z,b.w,ease(-92,92,x))*ease(68,-123,y)*ease(-88,64,z)
   if(reach){
     const fold=sin(x*.061+.031*y)+.45*sin(.099*x-.093*y)
     p.y+=reach*(91+7*fold)
     p.z+=reach*(-54+7*fold)
     p.x+=reach*side*(12+6*fold)
   }
   p.z+=compression(p,a.chest.userData.graspAmount?.value)
   write.setXYZ(i,p.x,p.y,p.z)
 }
 out.matrixAutoUpdate=out.matrixWorldAutoUpdate=false
 out.matrixWorld.copy(shell.matrixWorld)
 return out
}

