// Iris wipes: a vanishing point in the camera's frame-height units.
// Animated by score time, with a pre-closure and a reciprocal aftershock.
export const throat=`
 if(clock>=56.094&&clock<56.548){
   float runI=smoothstep(56.116,56.373,clock);
   float getI=smoothstep(56.116,56.296,clock)*(1.-smoothstep(56.393,56.524,clock));
   float zoomI=H((clock-56.323)/.11);
   float distI=length(b);
   vec2 dirI=b/max(.0001,distI);
   float wallI=1.-smoothstep(.604,1.8,distI);
   float lowerI=dot(col,vec3(.24,.68,.08));
   // Each broken streak has a different width, speed and radius; its
   // projected width never drops below the optical sample footprint.
   float streakI=0.,outsideI=0.;
   float bendI=.136*runI+.184*sqrt(distI+.006);
   mat2 lensI=mat2(cos(bendI),sin(bendI),-sin(bendI),cos(bendI));
   vec2 rayI=lensI*dirI;
   for(int ii=0;ii<3;ii++){
    float nI=53.+61.*float(ii), cellI=(atan(rayI.y,rayI.x+.00001)*.159154943+.5)*nI;
    float phaseI=floor(cellI);
    float taperI=hash(vec2(phaseI,nI));
    float headI=fract(taperI*7.6-1.603*runI-.27*float(ii));
    float tailI=max(.009,headI-.089-.343*taperI);
    float lifeI=smoothstep(.023,.176,headI)*(1.-smoothstep(.763,.996,headI));
    float solidI=smoothstep(tailI,max(tailI+.001,headI-.011),distI)*(1.-smoothstep(headI-.014,headI+.007,distI));
    float coneI=abs(fract(cellI)-.5);
    float aaI=max(.001,.71*fwidth(cellI));
    float edgeI=(.002+.133*pow(taperI,3.))*solidI;
    float widthI=1.-smoothstep(edgeI-aaI,edgeI+aaI,coneI);
    streakI+=widthI*lifeI*min(1.,edgeI/aaI);
    outsideI+=H(coneI/.35)*solidI*lifeI*taperI;
    rayI=mat2(.8,.6,-.6,.8)*rayI;
   }
   col*=1.-.453*getI*wallI;
   col+=getI*zoomI*outsideI*vec3(.28,.028,.057);
   col+=getI*wallI*streakI*mix(vec3(.96,.17,.11),vec3(.61,.125,.237),lowerI);
   // A contracting pupil with an irregular rim, not a full-frame invert.
   float seedI=dot(dirI,vec2(.37,.43));
   float ripI=sin(21.*seedI+3.21*runI)+.53*sin(47.*dirI.y+37.*dirI.x-.91*runI);
   float coreI=.234-.206*smoothstep(56.271,56.413,clock);
   vec2 funnelI=b*vec2(1.046,.821+.174*smoothstep(56.307,56.434,clock));
   funnelI.y+=.022*H((clock-56.298)/.081);
   float ridgeI=length(funnelI)*(1.+.046*ripI)-coreI;
   float fogI=H((clock-56.298)/.088);
   float blackI=(1.-smoothstep(-.061,.023,ridgeI))*smoothstep(56.199,56.299,clock);
   col=mix(col,vec3(.031,.009,.043)+vec3(.09,.013,.042)*H(ridgeI/.042),blackI*getI);
   float rollI=H((ridgeI-.013*seedI)/.008)+.59*H((ridgeI+.017+.003*ripI)/.0031);
   col+=getI*fogI*(.63*H(ridgeI/.038)+.864*rollI)*vec3(.846,.058,.081)*(.67+.33*dirI.y);
   float snapI=H((clock-56.337)/.047);
   float spokeI=H((b.y+.178*b.x)/(.0011+.0031*getI))*H(b.x/.421);
   col+=snapI*vec3(1.24,.255,.116)*(.887*spokeI+.51*H(distI/.091));
   col+=vec3(1.,.903,.857)*snapI*(H(distI/.013)+spokeI*H(b.x/.076));
 }
`
