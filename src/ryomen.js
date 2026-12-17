// Chest coordinates, mm. +Z faces the partner, +Y toward the chin.
// The bony attachment of each shoulder remains on the original rig.
import {T,vec,Quilt,PI,tau,sin,cos,abs,min,max,sat,ease,mix,profile} from './math.js'
import {material,sun} from './surface.js'
import {jawOcclusion,followHead} from './submental.js'

const H=x=>Math.exp(-x*x)
const width=profile([[0,135],[98,138],[207,154],[337,176],[433,209],[513,221],[546,191],[574,136],[609,59]])
const depth=profile([[0,103],[95,105],[207,108],[337,123],[433,127],[513,108],[546,91],[574,83],[609,54]])
const waist=a=>121+7*sin(a+.42)+4*cos(2*a-.31)
const around=176,along=114,napeRows=29
// A welded neck patch. First derivative matches the top ring of the
// trapezius; never drop a free cylinder down onto a second surface.
const napeX=profile([[609,59],[611,56],[616,53.5],[623,52.2],[650,48.96],[685,49.6],[731,42.7]])
const napeZ=profile([[609,54],[611,52.59],[618,51.6],[631,49.7],[668,47.9],[693,49.4],[731,44.9]])
function nape(a,j){
 const q=j/napeRows,y=609+122*(.464*q+.536*q*q)
 const s=sin(a),c=cos(a),x=napeX(y)*s
 const base=ease(609,622,y)
 const h=abs(x)-13.4-.324*(y-610)-.67*sin(.076*y+.82*s)
 const tilt=H((y-646)/41)
 const band=tilt*(2.93*H(h/8.1)-1.21*H((h+6.9)/5.67))
 const notch=1.29*H((y-626)/4.32)-1.89*H((y-635)/6.2)-1.07*H((y-641)/2.1)
 const front=ease(.26,.88,c)
 const offset=base*(band*ease(.04,.7,c)-notch*H((x-1.32)/9.31)*front+2.14*H((y-659)/34)*H((c+.37)/.27))
 return vec(x+s*offset,y,(napeZ(y)+offset)*c-7.4*ease(609,649,y)-4.3*ease(648,731,y))
}
// The centre of twist runs behind the airway. Use posed head space
// and rebuild from rest even when exposure time is revisited.
function flexNape(g,head){
 const {position:p,shrineMap:rest}=g.attributes,rot=new T.Quaternion(),v=vec()
 return ()=>{
   for(let j=1;j<=napeRows;j++){
     const k=(around+1)*(along+j),y=rest.getY(k),w=ease(610,719,y)
     rot.identity().slerp(head.quaternion,w*.746)
     for(let i=k;i<=k+around;i++){
       v.fromBufferAttribute(rest,i)
       v.y-=714;v.z+=10.7;v.applyQuaternion(rot)
       p.setXYZ(i,v.x,v.y+714,v.z-10.7+w*.63*(head.position.z-20))
     }
   }
 }
}

// Frontal section of the skin spanning the thorax and acromion. The
// anatomical shoulder remains at +/-205,486: skin covers *both* masses.
// In particular, high on the shoulder it flattens across the clavicle
// rather than returning down to the trunk before the deltoid begins.
const shoulder=profile([[396,0],[421,7],[451,16],[476,19],[501,22],
 [523,26],[547,36],[561,46],[569,46],[579,34],[596,11],[609,0]])
const sling=profile([[396,0],[439,2],[497,4],[543,10],[566,16],
 [578,15],[597,4],[609,0]])

// Weld lighting across the UV cut at the spine. Do not collapse the UVs:
// grain follows the warp, whereas normals belong to the continuous form.
function finish(g,N){
 g.computeVertexNormals()
 const {normal:n,position:p,tag:d}=g.attributes
 for(let i=0;i<n.count;i+=N+1){
   const j=i+N,x=n.getX(i)+n.getX(j),y=n.getY(i)+n.getY(j),z=n.getZ(i)+n.getZ(j)
   const l=Math.hypot(x,y,z)||1
   n.setXYZ(i,x/l,y/l,z/l);n.setXYZ(j,x/l,y/l,z/l)
 }
 n.needsUpdate=p.needsUpdate=d.needsUpdate=true
}

// Unroll each hemithorax about the mid-axillary line. s increases towards
// the spine; all bands are in millimetres. Lift and reach lift the blade
// and slide its medial border round the ribs, not up the painted texture.
function sculpt(a,y,lift,reach){
 const sa=sin(a),ca=cos(a),s=(abs(a)-PI/2)*150
 const x=width(y)*sa,r=abs(x),d=PI*75-s
 const unilateral=ease(0,55,r)
 lift*=unilateral
 reach*=unilateral
 const pad=(i,j,w,h)=>H((r-i)/w)*H((y-j)/h)
 // Keep the old punch surface at the sternum and across the rectus.
 let z=depth(y)*ca+sat(2*ca)*(39*pad(109,426,86,79)-9*pad(0,414,11,73)
  +14*pad(45,309,42,35)+16*pad(41,246,43,34)+17*pad(43,181,46,37)
  +11*pad(120,270,27,67)+7*pad(78,521,68,10))
 const load=ease(-109,-38,s)*ease(80,150,y)*ease(610,574,y)
 const high=ease(455,510,y)*ease(598,559,y)*ease(0,83,ca*100)
 const collar=y-536+.13*r-.00112*(r-25)**2-11*lift*ease(13,153,r)
 const shaft=H((r-95)/89)*high,notch=pad(0,551,22,19)*high
 z+=shaft*(6.6*H(collar/9)-4.1*H((collar-13)/14))-6.9*notch
 let highPlane=shaft*.113*H(collar/6),shade=shaft*.155*H((collar+9)/5)+.21*notch
 let relief=0
 if(load>0){
   const h=y-41*lift-9*reach,arc=s+27*reach+7*lift
   // Posterior deltoid feeds a small hollow. Moving the arm away opens
   // this triangle; it never changes the shoulder or elbow transforms.
   const axilla=H((s-14-.34*(h-397))/32)*H((h-413)/62)
   const caudal=H((s-4)/48)*H((h-414)/88)
   relief-=11*axilla+10*caudal
   const ridge=h-481+.53*(arc-90)+.0017*(arc-90)**2
   const medial=arc-117-.21*(h-374)
   const bed=H((arc-109)/63)*H((h-444)/69)
   const ledge=H(ridge/13)*H((arc-108)/59)
   const hollow=H((ridge+15)/10)*H((arc-104)/57)
   const blade=H((medial+22)/37)*ease(525,468,h)*ease(348,400,h)
   const margin=H((medial-8)/10.7)*H((h-414)/53)
   const tip=h-365-1.11*(115-arc)
   const turn=H(tip/11)*H((arc-101)/32)
   relief+=8.2*bed+6.3*ledge-2.8*hollow+8.3*blade-4.8*margin-4.2*turn
   // Latissimus folds forward under the arm; the lower ribs fan into
   // the flank instead of circling the body like rigid hoops.
   const fold=s-41+.343*(h-354)
   const lat=H((fold-28)/51)*H((y-339)/95)
   const inset=H(fold/12)*H((y-324)/89)
   const waistPlane=H((s-35)/65)*H((y-180)/48)
   const roll=H((s-22)/69)*H((y-143-.164*s)/23)
   relief+=14.1*lat-4.2*inset-7.6*waistPlane+4.8*roll
   let rib=0,sulcus=0
   for(let i=0;i<3;i++){
     const line=y-344+34*i-.48*s+.0029*s*s+5*reach
     const fade=H((s-4-11*i)/49)*ease(45,4,fold)
     rib+=fade*H(line/12.4)
     sulcus+=fade*H((line+12.2)/6.2)
   }
   relief+=3.6*rib-1.8*sulcus
   // Trapezius and lumbar columns across a shallow spinous furrow.
   const trap=H((d-57+.0042*(y-465)**2)/52)*H((y-489)/88)
   const valley=H(d/12)*H((y-366)/232)
   const erector=H((d-31-.06*(y-319))/22)*H((y-304)/175)
   const lower=H((s-147+.37*(y-206))/58)*H((y-227)/72)
   relief+=13*trap-9.6*valley+7.8*erector+5.4*lower
   highPlane+=load*(.136*ledge+.063*blade+.093*lat+.079*rib+.067*erector+.061*trap+.047*roll)
   shade+=load*(.285*axilla+.16*hollow+.149*margin+.176*turn+.147*inset+
    .109*sulcus+.236*valley+.064*waistPlane)
 }
 // Lift carries the far end of the collarbone, protraction wraps the
 // anterior fold round the arm. Start outside the original contact
 // surface. Below the shoulder strap no torso vertex is displaced.
 let spread=0,rise=0
 if(y>401&&y<609){
   const side=ease(.605,1.362,abs(a))
   const outer=ease(.603,1.088,abs(a))*ease(1.73,1.05,abs(a))
   const forward=ease(-.31,.743,ca)
   const wing=ease(401,439,y)*ease(610,575,y)
   const frontLift=H((y-455-63*lift)/53)
   const arch=H((y-533-18*lift)/29)
   const notch=H((s+85-.43*(y-489)-14*reach)/15)*H((y-501)/45)
   const chest=H((s+96-.27*(y-436)-16*reach)/36)
   const insertion=frontLift*chest
   spread=side*(shoulder(y)+sling(y)*lift)
   rise=side*H((y-555)/36)*wing*(2.4+6.1*lift)
   const reachR=outer*wing*(6.1*frontLift+5.2*arch+13.6*reach)
   z+=reachR+wing*(8.2*insertion-3.6*notch)*outer
   highPlane+=wing*(.102*insertion+.076*arch*forward)*outer
   shade+=wing*(.123*notch+.086*H((s+52)/22)*H((y-429-41*lift)/26))*outer
 }
 const radial=relief*load+spread
 const slope=ease(480,549,y)*ease(610,571,y)*H((r-100)/58)
 const dy=slope*(5.4+5.2*lift)+rise
 return [x+sa*radial,y+dy,z+ca*(relief*load),highPlane,shade]
}

// A single key/fill response continues across the crest. Both sides use
// the same physical normal field and pigment here; the ink, the axillary
// fold and everything distal to the upper tattoo keep their own charts.
export const shoulderLight=`
 if(D.w>.001){
   float rollS=.26*soft+.32*stepLight+.42*smoothstep(-.36,.58,e);
   vec3 valueS=base*mix(vec3(.712,.49,.544)*fill,key*(.89+.12*soft),rollS);
   float edgeS=powc(1.-facing,1.82);
   valueS+=vec3(.036,.025,.027)*(1.-rollS)+shineEdge*.262;
   valueS+=rim*vec3(.037,.066,.094)*edgeS*(.35+.65*sky);
   valueS+=key*(.029*shine+.028*powc(spec,10.));
   valueS*=.779+.221*smoothstep(.05,.32,.73*e+.27*n.y);
   hue=mix(hue,valueS,D.w);
 }
`

// Guide the highlight from the clavicle over the turning deltoid. A
// shoulder is not a ball on a peg: the axis of curvature is medial to
// the bone and shifts outward as the arm rises. Only the normals and
// their lighting weights change here, never the posed coordinates.
function shoulderBlend(g){
 const {position:p,normal:n,tag:d}=g.attributes
 const a=vec(),v=vec(),aim=vec(),ori=new T.Quaternion()
 const sideTable=[[],[]]
 for(let i=0;i<p.count;i++){
   if(p.getY(i)<407||abs(p.getX(i))<102)continue
   sideTable[p.getX(i)>0?1:0].push(i)
 }
 function field(side,lift,pro){
   const x=side*a.x,y=a.y,z=a.z
   if(x<=104||x>=300||y<415||y>604)return 0
   const h=y-21*lift
   const reach=209+11*lift-.0008*(h-516)**2
   const delta=x-reach
   const band=1-ease(9,66,abs(delta))
   const load=ease(420,512,h)*ease(606,578,y)
   const gain=.92*load*band
   if(gain<=0)return 0
   aim.set(side*(x-128-9*lift)/271,(h-469)/88,(z-15*pro)/85).normalize()
   return gain
 }
 return (guides,motions)=>{
   for(let k=0;k<2;k++){
     const arm=guides[k].arm,side=k?1:-1
     const {lift,pro}=motions[k]
     for(const i of sideTable[k]){
       a.fromBufferAttribute(p,i)
       const w=field(side,lift,pro)
       d.setW(i,w)
       if(w<=0)continue
       v.fromBufferAttribute(n,i).lerp(aim,w).normalize()
       n.setXYZ(i,v.x,v.y,v.z)
     }
     const q=arm.children[0].geometry.attributes
     ori.copy(arm.quaternion).invert()
     // The elbow solver recomputes the skin normals each sample. Stop
     // well short of its shared ring and the forearm's wrist channel.
     for(let i=0;i<q.tag.count;i++){
       const station=q.tag.getX(i)
       if(station>76)break
       a.fromBufferAttribute(q.position,i).multiply(arm.scale)
         .applyQuaternion(arm.quaternion).add(arm.position)
       const w=field(side,lift,pro)*ease(76,32,station)
       q.tag.setW(i,w)
       if(w<=0)continue
       aim.applyQuaternion(ori).multiply(arm.scale).normalize()
       v.fromBufferAttribute(q.normal,i).lerp(aim,w).normalize()
       q.normal.setXYZ(i,v.x,v.y,v.z)
     }
     q.normal.needsUpdate=q.tag.needsUpdate=true
   }
   n.needsUpdate=d.needsUpdate=true
 }
}

// A quiet, frontal, inhaling chest needs different forms than the
// protected point of impact in the duel. Bake offsets against material
// coordinates once. Coefficients below are in mm; the bridge runs out
// above the waistband and dies before reaching the neck's top ring.
// The instep pushes a broad area. Press into the sampled contact patch
// and roll a smaller bulge away. Reconstruct from rest / posed vertices,
// never from the previous shutter: the same clock always gives the same fit.
export function heelPressure(at){
 const dt=at-92.625,u=dt/.0218
 if(dt<=0||dt>=.15)return 0
 return 9.31*(u<=1?u*(2-u):1-ease(.0218,.079,dt)-.147*ease(.053,.083,dt)*ease(.147,.089,dt))
}
function bellyImpact(g){
 const {position:p,shrineMap:rest}=g.attributes,active=[]
 let before=false
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const w=ease(139,201,y)*ease(469,386,y)*ease(18,91,z)
   if(!w)continue
   const dx=x-34.492,dy=y-228.503,r=(dx/69)**2+(dy/113)**2
   const q=w*Math.exp(-r)
   active.push(i,q*(1.-.792*r),q*.0141*dx,q*(.18+.0079*dy),+(y<=198))
 }
 return at=>{
    const load=heelPressure(at)
    if(!load&&!before)return
    before=!!load
    for(let j=0;j<active.length;j+=5){
       const i=active[j],src=active[j+4]?rest:p
       p.setXYZ(i,src.getX(i)+load*active[j+2],src.getY(i)+load*active[j+3],src.getZ(i)-load*active[j+1])
    }
 }
}

function invocation(g){
 const {position:p}=g.attributes, mapping=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const r=abs(x),side=x<0?-1:1
   const upper=ease(202,237,y)*ease(606,576,y)
   if(!upper)continue
   const front=ease(9,73,z),bone=ease(7,77,r)
   const pad=(x0,y0,w,h)=>H((r-x0)/w)*H((y-y0)/h)
   // The acromial heads are not level with the sternal heads. At
   // the centre two small rises bracket a single suprasternal hollow.
   const clav=y-538+.105*r-.00128*(r-26)**2-1.73*sin(.036*r)-1.31*side
   const tendon=r-15.3-.531*(y-550)-3.17*side
   const plinth=H((r-84)/74)
   const condyle=pad(18,540,15,11)
   const throat=pad(0,549,12,11)
   const sternal=H((x-1.83*sin(y*.031))/13)*H((y-452)/62)
   const hollow=H((x+.81)/22)*H((y-402)/43)
   const slope=H((r-86-.0072*(y-561)**2)/39)*H((y-574)/36)
   const strap=H(tendon/9.1)*H((y-573)/28)
   const shoulder=pad(151,545,39,29)
   const plane=H((r-90)/79)*H((y-412)/66)
   const outer=H((r-133-.461*(y-365))/29)*H((y-419)/63)
   const fold=y-369-.0024*(r-78)**2+.121*(r-81)-2.68*side
   const lower=H((r-91)/77)
   const serratus=r-133-.224*(y-293)
   let rib=0
   for(let j=0;j<3;j++){
     const blade=y-331+30*j-(r-113)*(.347+.066*j)+2*side
     rib+=H((serratus+4*j)/25)*(3.4*H(blade/10)-1.33*H((blade+10)/7))
   }
   const wall=r-72-.131*(y-282)
   const abdomen=H((y-288)/62)*H((r-43)/41)
   const rectus=2.9*abdomen-2*H(wall/8)*H((y-261)/52)
       -3.4*H((y-278-.088*x)/8)*H((r-42)/36)
       -1.78*H((y-334+.07*x)/6)*H((r-39)/42)
   const contour=front*(plinth*(3.04*H(clav/8)-3.98*H((clav-13)/14))+
     4.73*condyle-2.99*throat+3.03*strap-3.4*sternal-3.16*hollow+
     6.32*plane+2.47*outer+lower*(5.42*H((fold-14)/19)-4.82*H((fold+5)/9))+
     rectus+rib-3.68*H((r-167-.333*(y-488))/14)*H((y-485)/62))
   // Rib excursions decrease at the insertion of the pectoralis.
   // The outside is allowed to expand but does not slide the arm socket.
   const air=H((y-414)/123)
   const strain=front*H((r-130)/62)*H((y-446)/83)
   mapping.push(i,side,upper,
     side*bone*(1.74*slope-.94*shoulder),
     8.93*slope-2.28*shoulder-1.3*throat,
     contour+3.67*slope*front,
     side*3.13*bone*air,air*(2.27*bone+1.5),air*front*(4.25-.0072*r),
     -side*2.86*strain,2.88*strain,4.82*strain)
 }
 const table=new Float32Array(mapping)
 return (clock,weight,palms)=>{
   if(!weight)return
   const t=clock-72
   const inhale=.64*sin(3.17*t-.8)+.141*sin(5.62*t)+.224*ease(.17,1.49,t)
   const drawn=palms.map(q=>ease(52,258,q.value.z)*ease(187,32,abs(q.value.x)))
   for(let k=0;k<table.length;k+=12){
     const i=table[k],sgn=table[k+1]
     const tension=drawn[sgn<0?0:1],amt=weight*table[k+2]
     p.setXYZ(i,
       p.getX(i)+amt*(table[k+3]+table[k+6]*inhale+table[k+9]*tension),
       p.getY(i)+amt*(table[k+4]+table[k+7]*inhale+table[k+10]*tension),
       p.getZ(i)+amt*(table[k+5]+table[k+8]*inhale+table[k+11]*tension))
   }
 }
}

// Draw the seals on the pre-strain material chart. A single signed
// distance on each side gives a deliberately tapered inner nib. The
// two tiny bare bridges remain bare all the way through the inhalation.
const ritualInk=`
 if(sealLoad>.0001){
   float sr=abs(chestRest.x),sy=chestRest.y,ss=sign(chestRest.x);
   float az=smoothstep(12.,74.,chestRest.z);
   float mmR=max(.13,.48*length(fwidth(chestRest.xy)));
   float detailR=1.-smoothstep(1.,3.,mmR);
   float grainR=noise(chestRest.xy*.37)-.5;
   float washR=noise(chestRest.xy*.068)-.5;
   float paperR=.24*grainR*detailR+.54*washR;
   float cvR=sy-538.+.105*sr-.00128*(sr-26.)*(sr-26.)-1.73*sin(.036*sr)-1.31*ss;
   float sternR=chestRest.x-1.83*sin(.031*sy);
   float keelR=H(sternR/7.6)*H((sy-438.)/76.);
   float foldR=sy-369.-.0024*(sr-78.)*(sr-78.)+.121*(sr-81.)-2.68*ss;
   float slingR=H((sr-91.)/75.);
   float weightR=H((sr-106.)/101.);
   float axR=sr-167.-.333*(sy-488.);
   float ribR=sr-133.-.224*(sy-293.);
   float wallR=sr-72.-.131*(sy-282.);
   float trapR=sr-15.3-.531*(sy-550.)-3.17*ss;
   float spreadR=H((sy-578.)/34.);
   float notchR=H(sr/11.)*H((sy-548.)/10.);
   float bladeR=0.;
   float rakeR=0.;
   for(int jr=0;jr<3;jr++){
     float j=float(jr);
     float blade=sy-331.+30.*j-(sr-113.)*(.347+.066*j)+2.*ss;
     float slip=H((ribR+4.*j)/24.);
     bladeR+=slip*H((blade+9.)/5.81);
     rakeR+=slip*H((blade-.3)/6.4);
   }
   // Set the main lift in planes; a thin drawn break describes the
   // tension at the foot of the pectoral and along the inner clavicle.
   float lightR=.23*soft+.41*smoothstep(.046,.104,e)+.36*smoothstep(-.34,.57,e);
   vec3 planeR=base*mix(vec3(.742,.477,.58)*fill,key*(.875+.137*soft),lightR);
   planeR+=bounce*(1.-lightR)*(.34+.72*glancing)+.267*shineEdge;
   float clipR=H((cvR+6.4+paperR)/5.7)*weightR;
   float throatR=H((trapR+2.)/5.1)*spreadR;
   float armR=H(axR/10.)*H((sy-477.)/53.);
   float shelfR=slingR*H((foldR+4.)/(9.7+.58*paperR));
   float stitchR=H((sy-278.-.088*chestRest.x)/8.)+.65*H((sy-334.+.07*chestRest.x)/6.);
   float bellyR=H((sr-42.)/37.)*stitchR+H(wallR/7.)*H((sy-261.)/52.);
   float cleftR=H((chestRest.x+1.4*sin(.051*sy))/5.3)*H((sy-276.)/85.);
   float jawR=H((chestRest.x+19.)/79.)*smoothstep(543.,602.,sy);
   float thinR=.19*clipR+.123*throatR+.179*armR+.256*shelfR+.23*notchR+
        .152*bladeR+.241*keelR+.133*bellyR+.16*cleftR+.215*jawR;
   planeR*=1.-vec3(.706,.937,1.)*min(.753,thinR);
   planeR*=1.-.89*armShade-.211*H((vY-D.z)/16.);
   // Cupped palms occlude and reflect the fire only where they are
   // really close. The hands are already in the moving chest basis.
   float handsR=H(length(local-guardLeft)/71.)+H(length(local-guardRight)/71.);
   planeR*=1.-min(.427,.334*handsR)*vec3(.87,1.,.957);
   planeR+=vec3(.077,.022,.031)*handsR*soft;
   planeR+=key*(.074*H((cvR-.74)/4.6)*weightR+.057*rakeR+
     .067*H((trapR-7.7)/3.3)*spreadR+.056*H((foldR-19.)/15.)*slingR);
   planeR*=1.+.061*grainR*detailR+.046*washR;
   float inkNib=.65+mmR;
   float etchR=H((cvR+5.64+paperR)/inkNib)*H((sr-47.)/29.)+
     .86*H((foldR+2.53+paperR)/inkNib)*H((sr-63.)/37.)+
     .78*H((axR+1.24+paperR)/inkNib)*H((sy-481.)/24.)+
     .81*H((trapR+1.92+paperR)/inkNib)*H((sy-566.)/23.)+
     .89*H((sternR+2.4+paperR)/inkNib)*H((sy-451.)/26.);
   vec3 lineR=vec3(.172,.043,.076)+.141*planeR;
   planeR=mix(planeR,lineR,.67*C(etchR)*(.6+.4*detailR));
   planeR+=key*(.036*shine+.027*powc(spec,10.)+.043*powc(spec,58.)*detailR);
   // Vary the width as the ink reaches the ribs. Nibs point inward
   // rather than stopping at a rectangular alpha cutoff on the sides.
   float archR=.00397*sr*sr-.033*sr;
   float edgeR=.45+.58*mmR;
   float wR=sy+paperR+1.28*ss+.93*sin(.056*sr+ss);
   float innerR=sr-8.61+ss*.95;
   float fadeA=smoothstep(0.,23.,innerR)*(1.-smoothstep(127.,161.,sr));
   float fadeB=smoothstep(0.,18.,innerR)*(1.-smoothstep(116.,149.,sr));
   float fadeC=smoothstep(0.,18.,innerR)*(1.-smoothstep(125.,169.,sr));
   float da=abs(wR-342.-archR+.084*sr)-fadeA*(11.57+1.13*sin(.023*sr)-.41*ss);
   float db=abs(wR-417.-archR-.00037*sr*sr+.28*paperR)-fadeB*(11.49+.94*cos(.038*sr));
   float dc=abs(wR-505.-.00214*(sr-74.)*(sr-74.))-fadeC*(9.18+.72*sin(.072*sr));
   da=max(da,max(-innerR,sr-160.));
   db=max(db,max(-innerR,sr-148.));
   dc=max(dc,max(-innerR,sr-168.));
   // The oblique chevron turns into the edge of the sash. A thin
   // hooked return at its top is deliberately not a symmetric V.
   float stemR=wR-265.;
   float notchX=sr-131.5+abs(stemR)*.596+.031*stemR;
   float bandR=abs(notchX)-9.1*(1.-smoothstep(277.,311.,wR));
   bandR=max(bandR,max(139.-wR,wR-310.));
   float bestR=min(min(da,db),min(dc,bandR));
   float paintR=(1.-smoothstep(-edgeR,edgeR,bestR))*smoothstep(5.1,11.,innerR+5.);
   float edgeLift=H((bestR-1.69)/(.68+.64*mmR));
   vec3 sootR=mix(vec3(.032,.013,.048),vec3(.142,.056,.091),.27+.52*lightR);
   sootR+=vec3(.066,.027,.045)*(.54*washR+.23*grainR*detailR)+rim*.021*shine;
   sootR+=vec3(.062,.034,.039)*H((bestR+1.8)/(.91+mmR));
   planeR*=1.-edgeLift*.106;
   planeR=mix(planeR,sootR,paintR);
   planeR=mix(planeR,hue,D.w*D.w);
   col=mix(col,planeR,az*sealLoad*(1.-smoothstep(168.,199.,sr))*
     smoothstep(127.,164.,sy)*(1.-smoothstep(590.,610.,sy)));
 }
`

const skin=`
 float u=abs(p.x),vY=local.y;
 float front=smoothstep(2.,65.,local.z);
 float cut=H(u/4.62)*H((vY-342.)/179.);
 cut+=H((u-79.-.04*(vY-283.))/9.)*H((vY-267.)/119.);
 cut+=H((vY-358.-.00095*(u-73.)*(u-73.))/6.3)*H((u-76.)/94.);
 cut+=.36*H((vY-246.)/91.)*H((u-37.)/56.)*powc(.5+.5*cos((vY-130.)*.104),9.);
 // The limb occludes the ribs in its actual bent pose. Both endpoints
 // are in chest space. Round the cap rather than projecting a cylinder.
 vec3 rootA=local.x<0.?rootL:rootR;
 vec3 axisA=(local.x<0.?elbowL:elbowR)-rootA;
 float lenA=max(.001,length(axisA));
 axisA/=lenA;
 vec3 offsetA=local-rootA;
 float runA=clamp(dot(offsetA,axisA),0.,lenA);
 float gapA=length(offsetA-runA*axisA)-69.+21.*smoothstep(31.,241.,runA);
 float armShade=(.311*H(max(0.,gapA)/21.)+.137*H(max(0.,gapA)/47.))*smoothstep(74.,148.,u);
 // A buried shoulder is not an occluder. Keep the dark return in
 // the armpit and let the upper surface receive the same overhead key.
 float raiseA=smoothstep(-.943,.913,axisA.y);
 float elevationA=vY-25.*raiseA;
 armShade*=.073+.927*(1.-smoothstep(399.,511.,elevationA));
 float sky=smoothstep(-.53,.72,n.y);
 float halfLight=.23*soft+.43*stepLight+.34*smoothstep(-.33,.45,e);
 halfLight=mix(halfLight,.39*soft+.61*smoothstep(-.47,.67,e),smoothstep(568.,608.,vY));
 vec3 hue=base*mix(vec3(.712,.495,.538)*fill,key*(.919+.101*soft),halfLight);
 // Warm reflected ground; cold skylight grazes the upper ledges. Bind
 // both to surface orientation, not to an angle painted on the torso.
 vec3 bounce=mix(vec3(.079,.024,.022),rim*vec3(.063,.082,.108),sky);
 float glancing=powc(1.-facing,1.59);
 hue+=bounce*(1.-halfLight)*(.39+.83*glancing)+.37*shineEdge;
 hue+=key*(.044*shine+.023*powc(spec,10.));
 hue+=mix(base*fill,key,.23)*D.x*(.46+.54*sky);
 hue*=1.-min(.68,D.y+.251*front*cut+armShade);
 hue*=1.-.295*H((vY-563.)/53.)*H(u/65.);
 hue*=1.-.32*H((vY-D.z)/13.)-.096*H((vY-D.z)/29.);
 // Under-plane of the pectoral, clavicular notch, external oblique.
 float ridgeY = vY-378.+.128*(u-71.)-.0039*(u-78.)*(u-78.);
 float pect = H(ridgeY/12.)*H((u-82.)/79.);
 float slip = u-101.-.336*(vY-240.);
 float ache = front*(.19*pect+.128*H(slip/11.)*H((vY-256.)/86.)+
            .195*H((vY-514.+.011*(u-50.)*(u-50.))/9.)*H((u-63.)/62.));
 float cord=H((vY-558.-.006*(u-80.)*(u-80.))/17.)*H((u-46.)/45.);
 hue*=1.-ache*vec3(.78,.96,1.)-.166*front*cord;
 if(clock>79.&&clock<87.){
    float rear=1.-smoothstep(-95.,-36.,local.z);
    float draw=clamp(-axisA.y+.286*axisA.z,-.6,1.);
    float eave=vY-498.+.393*u-.003*(u-117.)*(u-117.)+draw*23.;
    float slant=u-79.+.138*(vY-410.)-11.*draw;
    float broad=H((u-121.)/79.);
    float shade=H((eave+13.)/13.)*broad;
    float slot=H(slant/15.)*H((vY-399.)/61.);
    float fan=H((u-.276*(vY-104.))/31.)*H((vY-310.)/93.);
    float notch=H((vY-538.)/21.)*H(u/37.);
    hue*=1.-rear*(.273*shade+.138*slot+.161*fan+.202*notch);
    hue+=rear*(.131*key*H((eave-5.)/9.)*broad+.094*rim*H((slant-17.)/22.)*H((vY-412.)/82.));
 }
 hue+=front*key*vec3(.073,.047,.04)*H((ridgeY-23.)/14.)*H((u-96.)/85.);
 hue*=.975+.047*noise(local.xy*.34+local.zz*.21);
 // The neck tendon fades into the sternal head of the clavicle. The
 // more lateral end follows the raised humerus instead of mirroring it.
 float strapY=vY-531.+.029*u-.00039*(u-83.)*(u-83.)
       -(13.+9.*raiseA)*smoothstep(90.,194.,u)-11.*raiseA*smoothstep(13.,163.,u);
 float collarFade=H((u-109.)/97.)*front;
 float throatY=u-19.-.47*(vY-530.);
 float skewer=H(throatY/7.2)*H((vY-565.)/39.);
 float shelf=H((strapY+6.)/6.3)*collarFade;
 float yoke=smoothstep(495.,555.,vY)*smoothstep(77.,186.,u);
 hue*=1.-.184*shelf-.116*front*skewer-.082*collarFade*H((strapY-15.)/15.);
 hue+=key*vec3(.095,.068,.056)*(H((strapY-1.)/4.6)*collarFade+
    .61*H((throatY-8.)/4.3)*H((vY-562.)/38.)*front);
 hue+=rim*vec3(.019,.021,.043)*yoke;
 float sternH=H((vY-368.)/124.);
 float sternV=H((p.x-.94*sin(vY*.032))/10.6)*sternH*front;
 hue*=1.-vec3(.22,.284,.243)*sternV;
 float bandGap=vY-343.-.0039*u*u+3.4*H(u/18.);
 float arch=1.-smoothstep(10.,13.,min(abs(bandGap),abs(bandGap-76.)));
 float collar=1.-smoothstep(7.,10.,abs(vY-509.-.002*(u-73.)*(u-73.)));
 float stamp=1.-smoothstep(136.,160.,u);
 float midInk=1.-smoothstep(1.8,4.4,min(abs(bandGap),abs(bandGap-76.)));
 arch=mix(midInk,arch,smoothstep(.1,17.,u));
 float notch=1.-smoothstep(7.,10.,abs(u-132.+abs(vY-267.)*.6));
 float ink=front*max(max(arch,collar)*stamp,notch*smoothstep(164.,177.,vY)*(1.-smoothstep(289.,313.,vY)));
 ${shoulderLight}
 col=mix(hue,vec3(.084,.037,.095)*direct,ink);
 ${ritualInk}
 if(clock>=90.&&clock<99.){
   // The trapezius is in the fill from the road. Dissolve its join
   // into the cast shadow of the moving jaw, but leave the crest lit.
   float seatN=vY-602.+.13*u-2.14*sin(.047*p.x);
   float sinkN=H(seatN/28.)*H(u/81.);
   float lineN=H((seatN+.313*u-7.)/12.)*H((u-81.)/34.);
   col*=1.-vec3(.194,.294,.287)*sinkN-.142*lineN;
   col+=key*vec3(.082,.039,.021)*H((seatN+.313*u+2.)/5.)*H((u-77.)/44.);
 }
 // A single continuous material pass from clavicle to nape.
 if(vY>568.){
    float spanN=smoothstep(568.,625.,vY);
    float strap=abs(p.x)-13.4-.324*(vY-610.)-.73*sin(.076*vY+.82*p.x/49.);
    float throat=smoothstep(-11.,37.,local.z);
    float knot=H((p.x-1.33)/7.35)*H((vY-635.3)/4.9);
    float hinge=H((p.x-.62)/9.21)*H((vY-628.+.132*p.x)/4.43);
    float bandN=H((vY-645.)/37.)*throat;
    float swale=H((strap+6.4)/6.13)*bandN;
    float gleamN=H((strap-1.4)/3.62)*bandN;
    float tightN=H((strap-11.)/5.5)*bandN;
    float cuff=H((vY-608.+.16*abs(p.x))/27.);
    float creaseN=H((strap+5.5)/1.14)*bandN*H((vY-639.+.41*p.x)/11.);
    col*=1.-vec3(.194,.317,.217)*spanN-.083*tightN-.23*swale-.16*hinge-.186*creaseN;
    col+=key*(.079*knot+.064*gleamN+.022*cuff*H((p.x-79.)/63.));
    col+=rim*.118*edge*spanN;
    col+=.015*(noise(p*.493)-.5)*spanN;
    vec3 baseN=col;
    ${jawOcclusion}
    col=mix(baseN,col,smoothstep(568.,605.,vY));
 }
 // Travelling run-off at the exposed ribs. Use the actor chart rather
 // than screen noise, so highlights never switch sides in a camera move.
 if(clock>=33.&&clock<57.){
    float ab=atan(local.x,local.z)*148.;
    float lane=floor((ab+3.11*sin(.032*vY))*.038);
    float keyW=hash(vec2(lane,.756));
    float offY=mod(vY+(157.+92.*keyW)*clock+401.*keyW,318.)-159.;
    float offX=ab+3.11*sin(.032*vY)-(lane+.16+.69*keyW)/.038;
    float tip=H(offY/6.)*H(offX/2.17);
    float tail=H((offY-17.)/16.)*H((offX-.28)/.921);
    float catchLight=smoothstep(.28,.65,keyW)*smoothstep(.12,.4,facing);
    col*=1.-.179*catchLight*(tip+.37*tail);
    col+=catchLight*(.328*tip+.127*tail)*rim;
    col+=(1.-D.w)*vec3(.073,.086,.132)*powc(spec,8.)*(.79+.24*noise(local.xy*.071));
 }
`

function torso(parent,model,head){
 const socket=[vec(-205,486,0),vec(205,486,0)],elbow=[vec(-268,196,0),vec(268,196,0)]
 const guards=[{value:vec()},{value:vec()}]
 const pose={rootL:{value:socket[0]},rootR:{value:socket[1]},elbowL:{value:elbow[0]},elbowR:{value:elbow[1]},
   guardLeft:guards[0],guardRight:guards[1],sealLoad:{value:0}}
 const mat=material(model.skin,skin,{pose,defs:{TAGGED:1}})
 mat.vertexShader='attribute vec3 shrineMap; varying vec3 chestRest;\n'+
   mat.vertexShader.replace('st=uv;','st=uv; chestRest=shrineMap;')
 mat.fragmentShader='uniform vec3 rootL,rootR,elbowL,elbowR,guardLeft,guardRight; uniform float sealLoad; varying vec3 chestRest;\n'+mat.fragmentShader
 // Precompute displacement from rest, not an Euler-dependent simulation.
 // These four independent targets give a continuous reversible pose and
 // avoid evaluating all of the anatomy per vertex on each shutter sample.
 const shape=new Quilt(),flex=[[],[]]
 shape.patch(around,along+napeRows,(u,v,i,j)=>{
   const a=(u-.5)*tau,y=609*j/along
   if(j>along)return [nape(a,j-along),[0,.08,waist(a),0]]
   const rest=sculpt(a,y,0,0)
   if(y>198&&y<610){
     const row=flex[i<around/2?0:1]
     row.push(j*(around+1)+i,...rest)
     for(const [lift,pro] of [[1,0],[0,1],[0,-1]]){
       const dst=sculpt(a,y,lift,pro)
       for(let k=0;k<5;k++)row.push(dst[k]-rest[k])
     }
   }
   return [vec(...rest.slice(0,3)),[rest[3],rest[4],waist(a),0]]
 })
 const obj=shape.mesh(parent,mat)
 obj.name='Mantle / thorax'
 followHead(obj,head)
 const g=obj.geometry,{position:p,tag:d}=g.attributes
 const inhale=invocation(g)
 g.setAttribute('shrineMap',p.clone())
 const pressFoot=bellyImpact(g),twist=flexNape(g,head)
 finish(g,around)
 const axis=vec(),carry=shoulderBlend(g),motions=[{},{}]
 return guides=>{
   const at=sun.clock.value
   const loaded=ease(72,72.17,at)*ease(80.79,79.73,at)
   const bareDuel=at>=90&&at<99
   pose.sealLoad.value=bareDuel?1:loaded
   for(let k=0;k<2;k++){
     if(loaded||bareDuel){
       const palm=guides[k].palm.node
       guards[k].value.set(0,53,0).applyQuaternion(palm.quaternion).add(palm.position)
     }
     socket[k].copy(guides[k].arm.position)
     elbow[k].copy(guides[k].fore.position)
     axis.subVectors(elbow[k],socket[k]).normalize()
     const lift=ease(-.943,.913,axis.y)
     const pro=max(0,axis.z)*(1-.66*lift),back=max(0,-axis.z)*(1-.66*lift)
     motions[k].lift=lift;motions[k].pro=pro-back
     const r=flex[k]
     for(let i=0;i<r.length;i+=21){
       const idx=r[i],q=i+1
       p.setXYZ(idx,r[q]+lift*r[q+5]+pro*r[q+10]+back*r[q+15],
        r[q+1]+lift*r[q+6]+pro*r[q+11]+back*r[q+16],
        r[q+2]+lift*r[q+7]+pro*r[q+12]+back*r[q+17])
       d.setXY(idx,r[q+3]+lift*r[q+8]+pro*r[q+13]+back*r[q+18],
        r[q+4]+lift*r[q+9]+pro*r[q+14]+back*r[q+19])
     }
   }
   inhale(at,loaded,guards)
   pressFoot(at)
   twist()
   finish(g,around)
   carry(guides,motions)
 }
}

// Support the wrap against the actual pressed trouser panels. The planes
// look upwards at several inclinations; at a waist height y the narrowest
// bound is min(h - slope*y). A supporting plane through both thighs spans
// the gap between them, so the broadcloth does not cling to each leg.
const directions=36,slopes=[0,.12,.25,.44,.66,.94,1.34,1.9,2.8,4.4,7]
const axes=Array.from({length:directions},(_,i)=>[sin(tau*i/directions),cos(tau*i/directions)])
const wide=144
const columns=Array.from({length:wide+1},(_,i)=>{
 const a=(i/wide-.5)*tau,s=sin(a),c=cos(a),limits=[]
 for(let j=0;j<directions;j++){
   const q=s*axes[j][0]+c*axes[j][1]
   if(q>.24)limits.push([j,q])
 }
 return {a,s,c,limits}
})
const softMax=(a,b,k)=>max(a,b)+max(0,k-abs(a-b))**2/(4*k)
const hip=profile([[-130,216],[-40,209],[0,201],[28,193],[65,175],[94,157],[121,148],[136,148]])
const belly=profile([[-130,164],[-40,159],[0,157],[28,154],[65,141],[94,127],[121,117],[136,117]])
function envelope(parent){
 const inv=new T.Matrix4(),m=new T.Matrix4(),v=vec()
 const step=slopes.length,plane=new Float64Array(directions*step)
 const field=new Float64Array(73*directions)
 function load(guides){
   plane.fill(-1e5)
   parent.updateMatrix()
   inv.copy(parent.matrix).invert()
   for(const {leg} of guides){
     const panel=leg.children.find(o=>o.isMesh)
     leg.updateMatrix();panel.updateMatrix()
     m.multiplyMatrices(inv,leg.matrix).multiply(panel.matrix)
     const p=panel.geometry.attributes.position
     for(let i=0;i<p.count;i++){
       v.fromBufferAttribute(p,i)
       if(v.y>254)continue
       // Past the top pleat of the trousers the hem is free to slide.
       const release=.019*max(0,v.y-175)**2
       v.applyMatrix4(m)
       if(v.y< -189)continue
       for(let j=0;j<directions;j++){
         const axis=axes[j],h=axis[0]*v.x+axis[1]*v.z-release
         let k=j*step
         for(let a=0;a<step;a++,k++)plane[k]=max(plane[k],h+slopes[a]*v.y)
       }
     }
   }
   for(let i=0;i<73;i++){
     const y=4*i-146
     for(let j=0;j<directions;j++){
       let h=Infinity
       for(let k=0;k<step;k++)h=min(h,plane[j*step+k]-slopes[k]*y)
       field[i*directions+j]=h
     }
   }
 }
 function radius(column,y){
   const q=sat((y+146)/4,0,71.99),row=Math.floor(q),w=q-row
   let r=1e5
   for(const [j,den] of column.limits){
     const b=row*directions+j
     r=min(r,mix(field[b],field[b+directions],w)/den)
   }
   return r
 }
 return {load,radius}
}

const silk=`
 float twist=st.x*1382.+st.y*218.;
 float grain=sin(twist)*(1.-smoothstep(.8,2.84,fwidth(twist)));
 float velvet=.56*soft+.44*smoothstep(-.136,.28,e);
 float nap=powc(1.-facing,1.87)*(.41+.59*soft);
 float satin=powc(spec,13.);
 vec3 dye=base*mix(fill*vec3(.475,.409,.619),key,velvet);
 col=dye*(D.x+.037*grain+.036*(noise(local.xy*.32+local.zz*.51)-.5));
 col+=key*vec3(.092,.062,.069)*(satin+.61*D.z)*(.47+.53*soft);
 col+=rim*vec3(.038,.059,.131)*(nap+.44*D.z)+shineEdge*.19;
 col+=vec3(.039,.016,.025)*D.w;
 // A woven diagonal compressed by the overlap of two passes.
 float weft=local.y*.219+.061*local.x-.014*local.z;
 float foldShadow=powc(.5+.5*sin(weft),4.)*H((local.x-116.)/99.);
 float pull=sin(local.y*.061+.026*local.x+.022*local.z)*H((local.x+146.)/112.);
 col*=1.-.159*foldShadow+.083*pull+.068*(noise(vec2(local.y*.147,local.x*.018))-.5);
 col*=1.-D.y;
`

// A continuous cloth cross-section. The return of each pass curls under
// the next one by 4 mm; there is no opening between independently floating
// cylinders. Each break has its own bias as it winds around to the knot.
const sections=[
 // region, along region, hem allowance, stand-off, value, occlusion, sheen
 [0,0,6,-11,.52,.31,0],[0,0,1.6,-7,.59,.27,0],[0,0,0,-2,.69,.12,.15],
 [0,0,1,1,.77,.07,.38],[0,0,4,2.4,.84,.02,.28],
 ...Array.from({length:10},(_,j)=>[0,(j+1)/12,0,3,.81,.05,.05]),
 [0,1,-3,1,.64,.26,0],[0,1,0,0,.53,.43,0]
]
for(let k=1;k<=3;k++){
 const q=[0,.97,1.07,1.13][k]
 sections.push([k,0,-2,4,.62,.22,.08],[k,0,-3.6,8,.81,.11,.31],
   [k,0,-2,11,q,.06,.54],[k,0,1,12,q,.01,.81],[k,0,5,11,q,.01,.36],
   [k,.28,0,9,q,.015,.19],[k,.51,0,6.3,q,.02,.11],[k,.71,0,5,q*.94,.065,.01],
   [k,.85,0,4.1,q*.86,.13,0],[k,1,-2,1.7,q*.71,.23,0],[k,1,0,1,q*.63,.31,0])
}
sections.push([3,1,2,-4,.64,.19,.17],[3,1,.5,-10,.6,.21,0],[3,1,-4,-19,.46,.34,0])

function knot(parent,mat){
 // A compressed bundle of the two tied ends. Taper into the body of
 // the wrap where the two existing simulated tails have their fixed row.
 const bundle=new Quilt()
 bundle.patch(64,46,(u,v)=>{
   const a=(u-.5)*tau,t=2*v-1,x=t*134
   const pinch=H(t/.24),edge=ease(.75,1,abs(t))
   const fold=cos(3*a-1.61*t+.42*sin(3*t))
   const h=(31+11*H((abs(t)-.5)/.28)-9*pinch+3*fold)*(1-.91*edge)
   const r=(27+6*H((abs(t)-.46)/.26)-8*pinch+4*fold)*(1-.91*edge)
   const y=37+15*t+7*sin(4*t)+h*cos(a)
   const z=-165+38*t*t+32*edge+r*sin(a)
   return [vec(x,y,z),[.93+.16*fold,.12+.16*pinch+.38*edge,.35*max(0,fold),.53]]
 })
 const rolled=bundle.mesh(parent,mat)
 rolled.name='Mantle / gathered ends'
 finish(rolled.geometry,64)
 const tie=new Quilt()
 tie.patch(56,16,(u,v)=>{
   const a=(u-.5)*tau,t=2*v-1
   const r=1+.07*cos(5.4*t+.5*sin(a))-.1*ease(.92,1,abs(t))
   return [vec(25*t+7*cos(a),37+34*r*cos(a),-167+30*r*sin(a)),
    [1.14-.15*t,.06+.19*ease(.74,1,abs(t)),.36,1]]
 })
 const turn=tie.mesh(parent,mat)
 turn.name='Mantle / knot keeper'
 finish(turn.geometry,56)
 return [rolled,turn]
}

function sash(parent,fold){
 const mat=material('#692842',silk,{defs:{TAGGED:1}})
 const shape=new Quilt(),hull=envelope(parent)
 shape.patch(wide,sections.length-1,()=>[vec()])
 const sash=shape.mesh(parent,mat)
 sash.name='Mantle / three bias passes'
 const knots=knot(parent,mat)
 const g=sash.geometry,{position:p,tag:tags}=g.attributes
 const tmp=vec()
 const pattern=columns.map(({a,s,c})=>{
   const y=[-64-12*cos(2*a)+9*sin(a+.65)+7*sin(3*a+.12)-24*ease(.3,.91,-c),
    11+11*sin(a+.93)+6*cos(2*a-.35),47+11*sin(a-.13)+5*cos(2*a+.36),
    85+10*sin(a+.43)-5*cos(2*a-.24),waist(a)]
   const pleat=sections.map(([k,v,hem,stand,value,ao,sheen])=>{
     const h=(k+v)/4
     const grain=fold(tmp.set(s,0,c),a,h)
     const pattern=sin(a*8+6*h+.3)+.56*cos(13*a-4*h)
     const ridges=k?.94*pattern:2.41*pattern
     const extra=(grain.x*s+grain.z*c-1)*(k?29:59)
     return [ridges+extra+stand,value+.066*pattern,ao,sheen,k*.23]
   })
   return {y,pleat}
 })
 function update(guides){
   if(guides)hull.load(guides)
   let adjustment=0
   for(let i=0;i<=wide;i++){
     const column=columns[i],{s,c}=column,{y,pleat}=pattern[i]
     // A forward thigh raises its own sector of the hem; remaining
     // pressure expands the folded material around the fitted panels.
     const drive=guides?ease(179,269,hull.radius(column,-67)):0
     const hem=y[0]+drive*(18+21*ease(-.08,.89,c))
     for(let j=0;j<sections.length;j++){
       const [pass,v,offset]=sections[j]
       const height=mix(pass?y[pass]:hem,y[pass+1],v)+offset
       const fit=1/Math.hypot(s/hip(height),c/belly(height))
       const allowance=guides?hull.radius(column,height)+9:0
       const stretch=softMax(0,allowance-fit,15)
       const extra=min(stretch,69)*ease(129,64,height)
       const [foldR,dye,shadow,peak,warmth]=pleat[j]
       const radius=fit+extra+foldR,id=j*(wide+1)+i
       p.setXYZ(id,s*radius,height,c*radius)
       tags.setXYZW(id,dye,shadow,peak,warmth)
       if(i===0&&j===21)adjustment=extra
     }
   }
   finish(g,wide)
   for(const k of knots)k.position.z=-adjustment
 }
 update(null)
 return update
}

export function mantle(parent,model,fold,head){
 const flex=torso(parent,model,head)
 const settle=sash(parent,fold)
 return {fit(guides){
   flex(guides)
   settle(guides)
 }}
}
