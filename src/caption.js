// 4x6 hand plotted capitals. Stroke coordinates, not an installed font.
import {T,group,vec,add} from './math.js'
const cap={
 A:'062046 1535',B:'06003041423303 3344453606',C:'4130100105163645',
 E:'40000646 0333',F:'400006 0333',G:'41301001051636454323',H:'0006 4046 0343',
 I:'1030 2026 1636',K:'0006 0440 1346',L:'000646',M:'0600234046',N:'06004640',
 O:'103041453616050110',R:'06003041423303 2346',S:'40100102133344453606',
 T:'0040 2026',U:'000516364540',W:'0016233640',Y:'002340 2326','/':'0640',
 J:'1040 3035261605'
}
function letters(parent,text,h,y,color){
 const root=group(parent,0,y,1.7)
 const intervals=6.54
 const points=[]
 const scale=h/6
 let center=(text.length-1)*.5
 for(let j=0;j<text.length;j++){
   let strokes=cap[text[j]]
   if(!strokes)continue
   for(let stroke of strokes.split(' ')){
     const decode=i=>vec(scale*((j-center)*intervals+Number(stroke[i])-2),scale*(3-Number(stroke[i+1])),0)
     for(let i=2;i<stroke.length;i+=2){
       const a=decode(i-2),b=decode(i),x=b.clone().sub(a).normalize(),v=vec(-x.y,x.x,0)
       a.addScaledVector(x,-scale*.24);b.addScaledVector(x,scale*.24)
       for(let [p,s] of [[a,-1],[a,1],[b,-1],[b,-1],[a,1],[b,1]])points.push(...p.clone().addScaledVector(v,s*scale*.302).toArray())
     }
   }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 add(root,g,new T.MeshBasicMaterial({color:new T.Color(color).convertLinearToSRGB(),side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false})).renderOrder=45
 return root
}
export function credits(root){
 const open=letters(root,'NOROI  /  IWAI',4.56,-59,'#fff3ce')
 const close=letters(root,'A FAN FILM   /   CHARACTERS BY GEGE AKUTAMI',3.96,-59,'#38202e')
 return (time,swap)=>{
    open.visible=time>5.266&&time<6
    close.visible=swap>.81
    open.children[0].material.opacity=Math.min(1,Math.max(0,(time-5.26)*4.83))
    close.children[0].material.opacity=Math.min(1,Math.max(0,(swap-.81)/.19))
 }
}
