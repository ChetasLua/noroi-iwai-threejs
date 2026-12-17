// Insert before handShading's final skin -> col silhouette falloff.
// p = hand-local millimetres, D.xyz = side, distance, dorsal component,
// D.w = digit number (the metacarpal sheet uses 0). No view-space marks.
export const wetFingers=`
 #if HEART_PALM == 1 && BARE_ARM == 0
 if(clock>=66.&&clock<72.){
   // Broaden the cold source only across the loaded dorsum. The old
   // cel step crosses every phalanx at the same angle. Keep a slim,
   // genuinely sheltered edge rather than filling the webs with light.
   float loadP=smoothstep(.18,.79,grip);
   float riseP=mix(smoothstep(2.,15.,local.z),smoothstep(.07,.77,z),digit);
   float reliefP=mix(.17,.91,digit)*(1.-.62*thumb);
   float wetSideP=smoothstep(.036,.51,facing);
   float widthP=clamp(fwidth(x),.025,.44);
   float lengthP=clamp(fwidth(y),.34,6.);
   float phaseP=sin(D.w*2.37+.42);
   float arcP=y+1.8*x*x-.72*x+1.29*phaseP;
   float rootP=H((arcP+1.)/9.7);
   float archP=H((arcP-39.)/7.9);
   float rimP=H((arcP-69.)/5.6);
   float highP=rootP+.84*archP+.53*rimP;
   float leanP=e+.084*phaseP*H((y-19.)/23.)+.109*highP;
   float wrapP=.183+.383*soft+.265*smoothstep(-.84,.59,leanP)
               +.169*smoothstep(-.35,.31,leanP);
   float padP=riseP*(.49+.51*wetSideP)*(.71+.29*loadP);
   float shadowP=1.-smoothstep(-.76,.28,e);
   vec3 liftP=base*(key-shade)*(wrapP-cel);
   liftP+=vec3(.043,.031,.016)*shadowP*riseP;
   skin+=liftP*(padP*reliefP*(1.-.72*nail));

   if(digit>.5){
     // Unequal pressure over each knuckle. A short secondary fold fades
     // into the sidewall; the light line sits on its raised margin.
     float lateralP=x-.089*phaseP;
     float flankP=smoothstep(.58,.936,abs(lateralP));
     float webP=flankP*H((y+4.)/16.)*smoothstep(-.48,.26,z);
     float bandP=1.22+.36*lengthP;
     float creaseP=H((arcP-5.3)/bandP)*(.51+.47*phaseP)
                  +.79*H((arcP-36.5)/bandP)+.43*H((arcP-68.)/bandP);
     float stopP=H((lateralP+.23)/.61)*(1.-.51*H(lateralP/.21));
     float pressP=loadP*riseP*highP;
     skin*=1.-vec3(.068,.127,.109)*webP-vec3(.105,.173,.158)*riseP*creaseP*stopP;
     skin+=vec3(.048,.013,.006)*pressP*(1.-.84*flankP);
     skin-=vec3(.006,.029,.024)*pressP*flankP;
     // Wet knuckle roll and reflected line on the existing nail bed.
     // Never project a white nail onto a curled finger.
     float beadP=H((lateralP-.355-.004*y)/(.129+.37*widthP));
     float sheenP=beadP*(H((arcP+1.6)/3.5)+.78*H((arcP-39.7)/3.3));
     skin+=vec3(.098,.117,.141)*riseP*sheenP*smoothstep(.25,.83,spec);
     float plateP=nail*H((y-79.+.8*x)/2.31);
     skin+=plateP*vec3(.017,.024,.023)+nail*shineN*vec3(.052,.069,.093);
     skin-=vec3(.009,.021,.017)*nick*H((y-79.)/3.8);
     float thumbP=thumb*H((y-44.+2.4*x)/7.7);
     skin+=vec3(.032,.017,.013)*thumbP*(.37+.63*wetSideP);
   }else{
     // Different extensor paths spread from the heel. Their highlights
     // taper out before the digit coordinate seam. No repeated grating.
     float hP=p.y;
     float tendonP=H((hP-43.)/26.)*(1.-smoothstep(57.,72.,hP))*riseP;
     float aP=p.x-9.6-.317*hP;
     float bP=p.x-1.4-.132*hP-.68*sin(.067*hP);
     float cP=p.x+5.5+.094*hP;
     float crestP=.86*H(aP/3.8)+H(bP/3.)+.61*H(cP/3.6);
     float furrowP=H((aP+5.4)/4.1)+.85*H((bP+5.1)/3.4)+.48*H((cP+5.)/3.8);
     skin+=tendonP*(vec3(.046,.042,.039)*crestP-vec3(.049,.061,.053)*furrowP);
     float styloidP=H((p.x-19.4-.14*hP)/7.)*H((hP-13.)/12.);
     float wristP=H((hP+16.-.135*p.x)/13.8);
     float collarP=1.-smoothstep(-23.,13.,hP+.12*p.x);
     skin*=1.-vec3(.143,.151,.091)*wristP-.089*collarP;
     skin+=vec3(.031,.033,.043)*styloidP*riseP;
     // One broken sky reflection, attached to the sloping tendon.
     float catchP=H((aP-1.1)/2.1)*(H((hP-31.)/4.9)+.36*H((hP-42.)/3.));
     skin+=vec3(.063,.082,.104)*catchP*riseP*smoothstep(.52,.94,spec);
   }
 }
 #endif
`

