// Shared only with Yuji's skin fragment. lip and lower are signed distances
// (mm) from the two animated vermilion edges, not positions on the image.
// Keep the original grin, enamel masks and jaw motion. All pooled glints
// are head-local and pass through the existing lens/ink resolution gates.
export const laughLight=`
 #if defined(SKIN) && defined(VESSEL)
 if(clock>=9. && clock<15. && joy>.24 && mouth>.12){
   float effortJ=smoothstep(.24,.82,joy)*smoothstep(.12,.57,talk);
   effortJ*=smoothstep(9.,9.14,clock)*(1.-smoothstep(14.76,15.,clock));
   float fieldJ=face*effortJ*smoothstep(43.,53.,-p.y)
     *(1.-smoothstep(34.,43.,q.x));
   vec3 toneJ=col;
   float shineJ=.42+.58*smoothstep(-.19,.84,headLight.z);
   float driftJ=.112*headView.x+.062*headLight.x;
   float clearJ=(1.-lineTone)*(1.-inside);
   float skinJ=clearJ*(1.-smoothstep(.42,.82,shadow)*.25);

   // A compressed cheek makes different pockets at either end of a smile.
   // The far pocket is smaller, and a thin warm return faces the key.
   float leadJ=.49+.43*clamp(headView.x*sign(p.x)*2.,-1.,1.);
   float pinchJ=lip-.96-.34*headLight.x*sign(p.x);
   float trailJ=q.x-wide-2.12-.26*pinchJ+.067*pinchJ*pinchJ;
   float pinchGateJ=H((pinchJ-1.62)/4.34)*(.61+.39*leadJ)*skinJ;
   toneJ*=1.-vec3(.057,.103,.084)*pinchGateJ*H(trailJ/2.14);
   toneJ+=key*vec3(.037,.029,.019)*pinchGateJ*H((trailJ-1.82)/1.28);
   float anchorJ=bound*cornerLine*H((q.x-wide+1.39)/2.14);
   toneJ=mix(toneJ,mix(inkTone,dye,.23),.32*anchorJ);
   float topJ=pad*skinJ*H((lip-1.46-.49*cupid)/1.44);
   toneJ*=1.-vec3(.014,.044,.031)*topJ;
   toneJ+=key*.039*topJ*nib(lip-2.06-.47*cupid,.31)*H((x+.12)/.4)*detail;

   // A narrow complement of the overhang rolls across the curved crowns.
   // Soften fine divisions at the root without erasing their scallop.
   float airJ=inside*(1.-lineTone)*smoothstep(2.2,6.2,opening);
   float crownsJ=airJ*grin*(1.-occludedF);
   float gumJ=H((lip+.82+.33*u*u)/1.54);
   float bandJ=lip+2.94+.21*sin(12.6*x)+.43*x;
   float sourceJ=H((x+.17-driftJ)/.124)+.57*H((x-.153-driftJ)/.086);
   toneJ*=1.-crownsJ*vec3(.078,.098,.087)*gumJ;
   toneJ+=crownsJ*detail*(vec3(.017,.012,.009)*seamTooth
     +vec3(.063,.071,.078)*shineJ*sourceJ*H(bandJ/.57)*(1.-.71*seamTooth));
   float bedJ=airJ*(1.-grin)*tongue;
   float undersideJ=-lip-(2.17+4.12*C(joy)+2.38*grief*talk)*(1.-.69*u*u)+chipF;
   toneJ*=1.-bedJ*vec3(.147,.205,.194)*H((undersideJ-.72)/1.07);
   toneJ+=vec3(.042,.012,.013)*airJ*(1.-grin)*H((lower-.5*opening)/1.62)*H(x/.4);

   // Break the dark return of the lower line only where the exposed roll
   // catches sky. A fine moist margin is separate from the dry outer lip.
   float lowerEdgeJ=H((lower+.04)/.95)*amp*bound;
   float filmJ=lower-.85+.07*sin(19.*x)+.14*trace-.1*headView.y;
   float filmWidthJ=H((x-.31-driftJ)/.153)+.55*H((x+.357-driftJ)/.092);
   toneJ=mix(toneJ,mix(inkTone,dye,.35),.344*lineTone*lowerEdgeJ);
   toneJ+=vec3(.139,.099,.091)*bedJ*filmWidthJ*nib(filmJ,.261)*shineJ*detail;
   float glintJ=nib(lower+(2.13+.46*rollLip)*amp-.24*x+.18*trace,.244);
   float breaksJ=H((x+.245-driftJ)/.029)+.54*H((x-.184-driftJ)/.018);
   toneJ-=key*.046*lipPearl*lipShine*pad;
   toneJ+=vec3(.159,.153,.135)*pad*glintJ*breaksJ*detail*shineJ;

   // The chin receives an offset, soft cast under the protruding lower
   // lip. It travels with opening; the bony chin stays in skin space.
   float slantJ=lower+5.9+.49*x+.74*u*u;
   float belowJ=skinJ*H((p.x+4.52*headLight.x)/13.6)*H(slantJ/2.57);
   toneJ*=1.-vec3(.092,.137,.119)*belowJ;
   float cleftJ=H((slantJ+1.48)/1.28)*H((p.x-1.37)/8.57)*skinJ;
   toneJ*=1.-vec3(.031,.055,.056)*cleftJ;
   float chinJ=bell(p,vec2(5.4*headLight.x,-89.6),vec2(15.7,7.2))*skinJ;
   toneJ+=vec3(.033,.019,.012)*chinJ*(.74+.31*grain*detail);
   float turnJ=smoothstep(92.,105.,-p.y+.016*p.x*p.x)*H(p.x/26.3)*clearJ;
   toneJ*=1.-vec3(.113,.151,.127)*turnJ;
   toneJ+=fill*vec3(.006,.011,.023)*turnJ;
   // Just a glancing oil return on the curved plane, not a falling drop.
   vec2 oilJ=p-vec2(9.4*headLight.x+2.81*headView.x,-88.2+.51*headView.y);
   float arcJ=H((oilJ.y-.135*oilJ.x+.036*oilJ.x*oilJ.x)/.73);
   float speckJ=H(oilJ.x/3.16)*(.47+.53*smoothstep(-.38,.36,.61*pores+.49*grain));
   toneJ+=vec3(.068,.063,.043)*chinJ*arcJ*speckJ*shineJ*detail;
   col=mix(col,toneJ,fieldJ);
 }
 #endif
`

