// Millimetres in tilted body space. The sleeves, boots, green canopy
// and tallest daisy stems all consume the same folded extremities.
export const poses=[
 [[[-121,-146,33],[-178,-137,30],'loose'],[[121,-162,34],[170,-185,31],'curl']],
 [[[-111,-155,34],[-132,-209,34],'curl'],[[117,-153,32],[174,-137,33],'loose']],
 [[[-107,-194,46],[-52,-199,111],'fold'],[[119,-152,33],[146,-211,30],'curl']],
 [[[-149,-112,39],[-184,-37,88],'peace'],[[127,-148,36],[101,-98,74],'curl']]
]
export const legAngles=[[-.514,.647],[-.59,.245],[-.27,.465],[.94,.74]]

// These constant arrays live in shader text; do not duplicate actor arrays.
const v2=(x,y)=>'vec2('+x.toFixed(3)+','+y.toFixed(3)+')'
const feet=legAngles.flatMap(p=>p.map((a,s)=>v2(s*76-38+141*Math.sin(a),218+141*Math.cos(a))))
const wrists=poses.flatMap(p=>p.map(([,t])=>v2(t[0],-t[1])))
const elbows=poses.flatMap(p=>p.map(([q])=>v2(q[0],-q[1])))
export const loadShape=`
const vec2 downFoot[8]=vec2[8](${feet.join(',')});
const vec2 downWrist[8]=vec2[8](${wrists.join(',')});
const vec2 downElbow[8]=vec2[8](${elbows.join(',')});
float strikeSegment(vec2 p,vec2 a,vec2 b){
 vec2 v=b-a;
 return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.001),0.,1.));
}
float stamped(int i,vec2 q){
 float head=length((q+vec2(0.,38.))*vec2(.94,1.03))-150.;
 float coat=strikeSegment(q,vec2(0.,105.),vec2(0.,203.))-81.;
 float edge=min(head,coat);
 for(int j=0;j<2;j++){
   int n=2*i+j;
   vec2 tip=downWrist[n]+25.*normalize(downWrist[n]-downElbow[n]);
   float upper=strikeSegment(q,vec2(float(j)*116.-58.,134.),downElbow[n])-34.;
   float lower=strikeSegment(q,downElbow[n],tip)-28.;
   float boot=length(q-downFoot[n])-46.;
   float leg=strikeSegment(q,vec2(float(j)*76.-38.,218.),downFoot[n])-37.;
   edge=min(edge,min(min(upper,lower),min(boot,leg)));
 }
 return edge;
}
`

