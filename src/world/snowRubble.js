// The wet crossing before the later snowfall. Survey units: millimetres
// above y=-855. All of the masonry is static; atmosphere and focus are
// functions of the real lens. Clusters follow the damaged crossing marks.
import {T,add,data,group,vec,random,sin,cos,tau} from '../math.js'

const up=vec(0,1,0)
const toward=vec(0,0,1)
const axes=a=>[vec(cos(a),0,-sin(a)),vec(sin(a),0,cos(a))]
const stone=0,rupture=1,iron=2,paint=3
const local=(x,z,a)=>{
 const [u,v]=axes(a)
 return (across,height,out)=>vec(x,height,z).addScaledVector(u,across).addScaledVector(v,out)
}

class Collapse{
 constructor(){
   this.positions=[];this.sides=[];this.coats=[]
   this.contacts=[];this.parts=[]
   this.rng=random(1051623)
 }
 triangle(a,b,c,kind,gain,key,outer){
   const n=vec().crossVectors(b.clone().sub(a),c.clone().sub(a))
   if(n.lengthSq()<.01)throw Error('Collapsed masonry triangle')
   if(n.dot(outer)<0)n.negate()
   n.normalize()
   for(const p of [a,b,c]){
     this.positions.push(p.x,p.y,p.z)
     this.sides.push(n.x,n.y,n.z)
     this.coats.push(kind,gain,key)
   }
 }
 face(a,b,c,d,kind,gain,key,out){
   this.triangle(a,b,c,kind,gain,key,out)
   this.triangle(a,c,d,kind,gain,key,out)
 }
 bed(x,z,w,d,a,opacity){
   this.contacts.push([x,z,w,d,a,opacity,this.rng(1,81)])
 }
 // Big fragments retain one manufactured face. The cross-section steps
 // back at the break, with torn lips on top and a dark concrete foot.
 slab(x,z,w,d,h,a,profile,lean=0,colour=1){
   const R=this.rng,key=R(1,56),at=local(x,z,a),[right,front]=axes(a)
   const first=this.positions.length/3
   const stations=profile.map(([px,level],i)=>{
     const X=px*w,Y=h*level
     const rough=R(.69,1.05),lip=Math.min(d*.152,Y*.18,76)*rough
     const heel=d*R(.381,.518),toe=d*R(.411,.549)
     const top=toe+lean*Y+R(-.046,.046)*d
     const back=-heel+lean*Y
     const step=Math.min(.37*Y,179)*R(.57,1.22)
     const delta=R(-.091,.056)*Y
     const split=R(-.15,.14)*d
     return [
       at(X,-29,-heel),at(X,-24,toe),
       at(X,step,toe+split*.56),at(X,Y-lip,top),
       at(X,Y,top-lip),at(X,Y+delta,back+lip),
       at(X,Y+delta-lip*.77,back)
     ]
   })
   // Long front and top normals point out of the volume, regardless of
   // the diagonal chosen at a chip. Only exposed breaks get a pale edge.
   const dirs=[up.clone().negate(),front,front,front.clone().add(up),up,
      up.clone().sub(front),front.clone().negate()]
   for(let i=1;i<stations.length;i++){
     const l=stations[i-1],r=stations[i]
     for(let j=0;j<7;j++){
       const next=(j+1)%7
       const kind=j===3||j===5||j===1?rupture:j===2&&colour>1.1?paint:stone
       const tone=colour*(j===1?.71:j===3?1.04:.97)*R(.957,1.046)
       this.face(l[j],r[j],r[next],l[next],kind,tone,key,dirs[j])
     }
   }
   for(const index of [0,stations.length-1]){
     const ring=stations[index],normal=right.clone().multiplyScalar(index===0?-1:1)
     const p=ring.reduce((v,q)=>v.add(q),vec()).multiplyScalar(1/ring.length)
     p.addScaledVector(normal,Math.min(w,d)*R(.039,.118))
     for(let j=0;j<7;j++)
       this.triangle(ring[j],ring[(j+1)%7],p,rupture,colour*R(.82,1.04),key,normal)
   }
   this.bed(x,z,w*.64+131,d*.81+123,a,.36)
   this.bed(x,z,w*.571+45,d*.599+68,a,.54)
   this.parts.push({type:'slab',first,end:this.positions.length/3})
   return {at,key,right,front,stations}
 }
 // Each chip is buried in the street, even where the ground is just
 // visible between pieces. No prop is placed on the face of another.
 chip(x,z,w,d,h,a,grain=1){
   const R=this.rng,at=local(x,z,a),key=R(0,70)
   const first=this.positions.length/3
   const count=5+Math.floor(R(0,4))
   const rim=[],base=[],tilt=R(-.38,.38),shift=R(-.29,.29),off=R(0,tau)
   const crown=at(w*shift*.5,h,d*.061)
   for(let i=0;i<count;i++){
     const b=(i+R(-.17,.17))*tau/count+off
     const X=w*cos(b)*R(.36,.53),Z=d*sin(b)*R(.344,.569)
     const f=R(.43,.95)
     base.push(at(X,-Math.min(12,h*.21),Z))
     rim.push(at(X*f+.19*shift*w,h*(R(.44,.85)+tilt*X/w),Z*f))
   }
   for(let i=0;i<count;i++){
     const j=(i+1)%count
     const outward=base[i].clone().add(base[j]).multiplyScalar(.5).sub(at(0,0,0))
     this.face(base[i],base[j],rim[j],rim[i],rupture,grain*R(.73,.96),key,outward)
     this.triangle(rim[i],rim[j],crown,rupture,grain*R(.8,1.11),key,up)
   }
   if(w>94)this.bed(x,z,w*.713+54,d*.76+43,a,.375)
   this.parts.push({type:'chip',first,end:this.positions.length/3})
 }
 // The distribution falls away from the shear. Keep neighbouring chips
 // related in orientation without producing a band of evenly spaced grit.
 rake(x,z,w,d,count,size,a){
   const R=this.rng,at=local(x,z,a)
   for(let i=0;i<count;i++){
     const b=R(0,tau),r=R()**.69
     const p=at(w*r*cos(b),0,d*r*sin(b))
     const length=size*(.117+.883*(1.-r*.68)*R()**1.73)
     this.chip(p.x,p.z,length,length*R(.32,.91),length*R(.146,.58),a+R(-.714,.713),R(.78,1.03))
   }
 }
 // A small amount of torn armature gives this urban debris scale. First
 // station is always below the top surface of the parent concrete.
 steel(points,r,kind=iron){
   const first=this.positions.length/3
   const key=this.rng(0,20),rings=[]
   let side=toward
   for(let i=0;i<points.length;i++){
     const v=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
     if(Math.abs(side.dot(v))>.96)side=up
     const normal=vec().crossVectors(side,v).normalize()
     side=vec().crossVectors(v,normal).normalize()
     const ring=[]
     for(let j=0;j<6;j++){
       const b=tau*j/6
       ring.push(points[i].clone().addScaledVector(normal,r*cos(b)).addScaledVector(side,r*sin(b)))
     }
     rings.push(ring)
   }
   for(let i=1;i<points.length;i++)for(let j=0;j<6;j++){
     const next=(j+1)%6,prev=rings[i-1],curr=rings[i]
     const out=curr[j].clone().sub(points[i])
     this.face(prev[j],prev[next],curr[next],curr[j],kind,1,key,out)
   }
   this.parts.push({type:'steel',first,end:this.positions.length/3})
 }
 geometry(){
   const g=new T.BufferGeometry()
   data(g,'position',this.positions);data(g,'outward',this.sides);data(g,'coat',this.coats)
   g.computeBoundingSphere()
   return g
 }
}

function scatter(b){
 // West side: cracked plinth, its displaced kerb and two rear remnants.
 const west=b.slab(-1326,-9815,2140,1008,528,-.356,
   [[-.5,.25],[-.417,.48],[-.372,.91],[-.195,.96],[-.107,.84],[-.061,.83],
    [.01,.79],[.047,.54],[.116,.62],[.282,.566],[.321,.338],[.443,.22],[.5,.11]],-.166,1.12)
 const w=west.at
 b.steel([w(-497,339,112),w(-487,539,93),w(-416,594,94),w(-340,602,123),w(-302,547,135),w(-294,362,149)],13)
 b.steel([w(-171,305,95),w(-146,472,94),w(-91,525,123),w(75,547,158),w(193,507,171)],11)
 b.slab(-551,-9147,806,439,173,-.053,[[-.5,.45],[-.39,.961],[-.33,.946],[.21,.55],[.315,.32],[.5,.15]],.02,.89)
 b.chip(-1807,-9330,694,561,181,-.79,.94)
 b.chip(-1574,-9182,406,315,149,.37,.72)
 b.chip(-2042,-9559,536,391,239,.126,.91)
 b.chip(-898,-9127,267,241,134,-.29,1.12)
 b.chip(-689,-8963,219,107,68,.11)
 b.rake(-1102,-9067,976,295,32,320,-.196)
 b.rake(-1945,-9411,589,367,19,390,-.117)
 b.rake(-395,-9008,624,192,16,212,.19)
 b.slab(-1498,-10963,2174,662,412,-.045,[[-.5,.36],[-.423,.947],[-.114,.874],[.08,.883],[.193,.588],[.307,.472],[.5,.51]],.45,.82)
 b.slab(-418,-12853,1292,862,789,-.63,[[-.5,.288],[-.39,.408],[-.352,.89],[-.114,.969],[-.087,.674],[-.018,.651],[.258,.561],[.5,.179]],-.15,.953)
 const curb=b.slab(236,-11058,1432,545,489,-.572,[[-.5,.288],[-.452,.431],[-.247,.396],[-.15,.48],[.018,.763],[.107,.769],[.211,.956],[.469,1],[.5,.88]],.2,1.024)
 const c=curb.at
 b.steel([c(348,317,-42),c(422,540,-82),c(475,594,-143),c(678,649,-231),c(742,640,-234)],15)
 b.chip(511,-10564,612,401,217,.481)
 b.chip(883,-10611,474,346,113,-.711)
 b.rake(566,-10491,881,421,25,391,-.161)
 // Middle ranks: thin remnants of the deck. Lower the torn stub and
 // leave open air above the head; don't ring the actor with high points.
 b.slab(1898,-13132,2848,1148,712,-.145,
   [[-.5,.21],[-.43,.49],[-.37,.51],[-.233,.627],[-.17,.76],[.038,.814],[.109,.744],
    [.142,.624],[.266,.589],[.327,.329],[.5,.177]],-.13,.873)
 const deck=b.slab(1724,-12167,1583,703,324,-.521,
   [[-.5,.206],[-.335,.543],[-.11,.576],[.098,.93],[.36,.942],[.421,.797],[.5,.69]],.277,.97)
 const d=deck.at
 b.steel([d(521,191,162),d(613,366,159),d(671,399,105),d(797,394,83),d(903,349,25)],10)
 b.steel([d(681,224,24),d(779,302,22),d(1036,274,127)],14)
 b.chip(1362,-11257,738,378,167,.35,.92)
 b.rake(1210,-11054,808,316,22,367,.372)
 const pier=b.slab(2210,-10242,654,681,495,-.184,
   [[-.5,.652],[-.334,.7],[-.174,.964],[.106,1],[.211,.829],[.311,.846],[.5,.685]],-.21,1.04)
 const p=pier.at
 b.slab(2227,-9909,1008,497,178,-.314,
   [[-.5,.41],[-.361,.901],[-.244,.883],[.292,.897],[.39,.774],[.5,.3]],.12,.91)
 b.steel([p(-141,277,-72),p(-137,495,-88),p(-212,568,-64),p(-319,633,-37)],14)
 b.steel([p(63,386,-73),p(69,629,-98),p(21,718,-124),p(-78,751,-213)],12)
 b.steel([p(138,315,104),p(162,482,137),p(203,511,156),p(261,493,176),p(297,368,153)],11)
 b.chip(1782,-9947,371,433,241,-.456)
 b.rake(2209,-9554,689,281,29,254,-.31)
 b.rake(3218,-12435,389,143,11,205,.125)
 b.slab(4431,-16355,4512,625,916,-.104,
   [[-.5,.351],[-.411,.92],[-.252,.964],[-.111,.88],[-.014,.597],[.02,.621],[.198,.61],[.316,.392],[.436,.377],[.5,.286]],-.091,.851)
 b.slab(5884,-15442,1810,1202,549,-.492,[[-.5,.81],[-.386,.915],[.041,.787],[.111,.561],[.324,.503],[.5,.21]],.226,1.072)
 // East side: a fallen retaining face overlaps a much paler back wall.
 // Two separate loads split at the bend; the dark gap exposes the ties.
 const rear=b.slab(9314,-10464,4428,655,903,.04,
   [[-.5,.42],[-.459,.886],[-.407,.998],[-.266,.925],[-.193,.66],[-.144,.719],
    [.026,.672],[.111,.396],[.242,.392],[.281,.251],[.476,.15],[.5,.241]],.22,1.025)
 const r=rear.at
 b.steel([r(-1410,446,43),r(-1355,958,-75),r(-1197,1021,-11),r(-987,972,-6),r(-937,431,55)],16)
 b.slab(8354,-9120,2286,789,427,-.27,[[-.5,.912],[-.164,.839],[.02,.497],[.258,.476],[.392,.175],[.5,.147]],-.135,.92)
 const right=b.slab(6502,-7366,1818,1035,827,-.467,
   [[-.5,.157],[-.421,.38],[-.376,.393],[-.311,.608],[-.28,.655],[-.213,.712],
    [-.175,.927],[-.117,.905],[-.094,.879],[.104,.758],[.19,.677],[.254,.702],
    [.363,.441],[.429,.404],[.5,.243]],-.16,1.127)
 const h=right.at
 b.steel([h(-330,530,152),h(-427,842,188),h(-552,876,212),h(-654,858,223),h(-751,781,213),h(-803,590,224)],16)
 b.steel([h(-201,638,-105),h(-240,833,-67),h(-318,899,-36),h(-465,927,2),h(-589,899,61)],11)
 b.steel([h(337,424,104),h(456,632,133),h(592,692,149),h(697,674,97),h(769,572,21)],12)
 b.slab(7739,-6704,1640,1063,574,-.232,[[-.5,.307],[-.39,.477],[-.266,.39],[-.201,.694],[-.121,.765],[.089,.934],[.32,.812],[.5,.635]],.093,.936)
 b.slab(5779,-7339,1027,462,285,-.783,[[-.5,.114],[-.347,.289],[-.037,.417],[.156,.855],[.263,.816],[.363,.935],[.5,.79]],-.04,.871)
 b.chip(6106,-6889,696,394,182,-.207,.781)
 b.chip(6308,-6764,454,381,221,.26,.914)
 b.chip(5899,-6973,379,302,166,-.659,.984)
 b.chip(6729,-6503,384,228,168,-.416,.827)
 b.chip(6972,-6614,542,411,361,-.817,.843)
 b.chip(7179,-6401,647,283,182,.079,.99)
 b.rake(6314,-6594,1154,235,40,396,-.291)
 b.rake(7104,-6271,893,315,21,248,-.573)
 b.rake(5470,-7180,583,207,22,245,-.34)
 b.rake(7791,-9458,1121,471,22,506,.074)
}

const grain=`
 float cell(vec2 v){
   vec3 a=fract(v.xyx*vec3(.113,.107,.141));
   a+=dot(a,a.yzx+31.79);
   return fract((a.x+a.z)*a.y);
 }
 float sediment(vec2 v){
   vec2 f=fract(v);
   f=f*f*(3.-2.*f);v=floor(v);
   return mix(mix(cell(v),cell(v+vec2(1.,0.)),f.x),
              mix(cell(v+vec2(0.,1.)),cell(v+1.),f.x),f.y);
 }
`

function masonry(){
 return new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`
    attribute vec3 outward,coat;
    varying vec3 lightN,stamp,site;
    void main(){
      lightN=outward;
      stamp=coat;
      site=position*.001;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:grain+`
    varying vec3 lightN,stamp,site;
    void main(){
      vec3 n=normalize(lightN);
      float seed=stamp.z;
      vec2 face=vec2(site.x*.88+site.z*.47,site.y+.31*site.z-.14*site.x);
      vec2 uv=mix(face,site.xz,abs(n.y)*abs(n.y))+.23*seed;
      float span=max(length(dFdx(site)),length(dFdy(site)));
      float fine=1.-smoothstep(.011,.043,span);
      float pool=sediment(uv*2.51+.46*sediment(uv*4.7));
      float rough=sediment(uv*8.49+.34*pool);
      float grit=mix(.5,sediment(uv*31.6+.49*rough),fine);
      float soil=sediment(uv*vec2(12.3,1.76)+.19*pool);
      float dark=smoothstep(.48,.89,.58*soil+.42*rough);
      float silt=smoothstep(.05,.236,site.y+.057*pool+.021*grit);
      float sun=dot(n,vec3(.553,.754,.354));
      float open=.51+.49*max(0.,n.y);
      float light=.714+.162*sun+.271*open+.072*smoothstep(.33,.46,sun);
      vec3 core=vec3(.227,.258,.346);
      vec3 flake=vec3(.296,.327,.414);
      float material=stamp.x;
      bool exposed=material>.5&&material<1.5;
      vec3 col=mix(core,flake,exposed?.36:.09);
      col*=stamp.y*light*(.655+.345*silt)*(.818+.257*pool+.135*rough);
      col+=vec3(.052,.057,.081)*(grit-.5);
      col*=1.-.273*dark;
      // Damp splits are interrupted, widening where the outer skin
      // has spalled. The mineral bloom follows one lip, not every edge.
      float scale=sediment(uv*3.9+.334*rough+.051*grit);
      float gap=scale-.41;
      float aa=clamp(.53*fwidth(gap),.008,.189);
      float split=(1.-smoothstep(.014,.025+aa,abs(gap)))*smoothstep(.34,.72,pool);
      float salt=smoothstep(.041,.126,gap)*(1.-smoothstep(.17,.361,gap));
      col*=1.-.304*split;
      col+=vec3(.061,.059,.06)*salt*smoothstep(.63,.824,soil);
      // The old parapet's lime coat survives in patches under the lip.
      if(material>2.5){
        float layer=smoothstep(.304,.529,.49*rough+.51*pool-.115*dark);
        float trace=site.y+.042*rough+.023*grit+.079*site.x+.026*site.z;
        float stripe=1.-smoothstep(.033,.062,abs(trace-(site.x>1.?.833:-.083)));
        col+=vec3(.077,.082,.073)*layer*(.46+.82*stripe);
      }
      if(material>1.5&&material<2.5){
        float oxide=smoothstep(.32,.781,.37*pool+.63*rough);
        col=mix(vec3(.117,.143,.207),vec3(.253,.193,.203),oxide)*light;
      }
      // Only surfaces tilted into the sky get the silver rain return.
      vec3 viewDir=normalize(cameraPosition*.001-vec3(site.x,site.y-.855,site.z));
      vec3 ray=reflect(-viewDir,n);
      float sky=smoothstep(.14,.81,ray.y)*(.18+.82*rough);
      col+=vec3(.074,.094,.129)*sky;
      float range=length(cameraPosition*.001-vec3(site.x,site.y-.855,site.z));
      float mist=.89*(1.-exp(-.022*max(0.,range-6.)));
      vec3 air=mix(col,vec3(.736,.789,.94),mist);
      gl_FragColor=vec4(air,1.);
    }`
 })
}

function footings(b){
 const positions=[],uv=[],weights=[],indices=[]
 for(const [x,z,w,d,a,density,key] of b.contacts){
   const start=positions.length/3,at=local(x,z,a)
   for(const [u,v] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
     const p=at(u*w,5,v*d)
     positions.push(...p.toArray());uv.push(u,v)
     weights.push(density,key)
   }
   indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 const g=new T.BufferGeometry()
 data(g,'position',positions);data(g,'uv',uv,2);data(g,'weight',weights,2);g.setIndex(indices)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
     attribute vec2 weight;
     varying vec2 localUV,at,coeff;
     void main(){
       localUV=uv;
       at=position.xz*.001;
       coeff=weight;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:grain+`
     varying vec2 localUV,at,coeff;
     void main(){
       vec2 v=abs(localUV);
       float r=length(max(v-vec2(.43,.24),vec2(0.))*vec2(1.75,1.32));
       float wash=sediment(at*11.7+coeff.y);
       float level=1.-smoothstep(.038,.94,r+.081*(wash-.5));
       float strength=coeff.x*level*(.83+.17*wash);
       gl_FragColor=vec4(vec3(.129,.162,.233),strength);
     }`
 })
 return {g,mat}
}

export function snowRubble(parent){
 const b=new Collapse()
 scatter(b)
 const root=group(parent,0,-855,0)
 root.name='Rain • failed retaining wall'
 const mass=add(root,b.geometry(),masonry())
 mass.name='Delaminated deck and shear ties'
 mass.userData.fragments=b.parts
 const {g,mat}=footings(b)
 const bed=add(root,g,mat)
 bed.name='Rubble contact shade'
 bed.renderOrder=5.5
 return root
}
