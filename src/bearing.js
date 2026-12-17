// Receiving a friend, 102–106.5 s only. Runs inside handShading after
// nail and pad coverage. D.xy = lateral coordinate and flexor station,
// D.z = dorsal direction, D.w = digit index, 0 on the metacarpal sheet.
// Use the solver's continuous bearing force, not a new time animation.
export const bearingLight=`
   // Broaden the snow source. Remap the incident light, not the skin
   // markings; folded regions never inherit an unattenuated white key.
   float holdB=C(bearing);
   float archB=.101+.473*soft+.322*smoothstep(-.41,.94,e)
              +.104*smoothstep(-.12,.233,e);
   vec3 diffuseB=mix(shade,key,archB);
   vec3 ratioB=diffuseB/max(mix(shade,key,cel),vec3(.23));
   skin-=key*soft*(.056*lightBand+.046*nail*tip);
   skin*=mix(vec3(1.),ratioB,.86-.31*nail);
   float rimB=1.-smoothstep(.11,.71,facing);
   float awayB=1.-smoothstep(-.62,.32,n.y+.14*e);
   float crownB=smoothstep(.08,.81,n.y);
   skin*=1.-vec3(.089,.108,.093)*awayB-vec3(.066,.082,.075)*rimB;
   skin+=vec3(.013,.018,.033)*crownB*rimB;
   // Derivatives are evaluated above the material seam. Soften tiny
   // creases as the helper's hand turns away from the camera.
   float dyB=clamp(fwidth(y),.47,6.4);
   float dxB=clamp(fwidth(x),.029,.47);
   float detailB=1.-smoothstep(2.,6.4,dyB);
   float backB=smoothstep(.12,.81,z);
   float edgeB=1.-smoothstep(-.46,.59,z);
   if(digit>.5){
     float phaseB=sin(2.47*D.w+.31);
     float seatB=smoothstep(-16.,4.,y);
     float rootB=H((y+3.16+1.32*phaseB)/13.6);
     float bendB=y-42.-2.23*x*x+.53*x+.28*sin(D.w*2.57);
     float distalB=y-71.+1.61*x*x+.43*sin(D.w*1.83)*x;
     float middleB=H((bendB+.84*phaseB)/7.1);
     float endB=H((distalB+.28)/5.13);
     float peakB=.76*rootB+middleB+.66*endB;
     float uB=x-.113*phaseB-.065*peakB;
     float sideB=smoothstep(.35,.956,abs(uB));
     // At the outer edge of the index and little finger there is no
     // neighbour to intercept the sky. The thumb is opposed, not parallel.
     float openB=(1.-step(1.5,D.w))*smoothstep(.04,.73,x)
                +step(3.5,D.w)*smoothstep(.04,.73,-x);
     float joinsB=(1.-openB)*(1.-thumb);
     float slotB=smoothstep(.49,.974,abs(x))*joinsB
                *(.21+.55*H((y-9.)/36.)+.24*H((y-46.)/32.));
     float rollB=.26+.74*smoothstep(-.34,.73,z);
     float ridgeB=H((uB+.11)/.597)*seatB;
     float shadeB=(.043+.073*holdB)*sideB*rollB*seatB;
     shadeB+=slotB*(.136+.074*holdB)*(.78+.22*seatB);
     // Sidewall loses blue sky where cloth meets pad; this moves with
     // the finger, including when its nail turns out of view.
     float bulbB=smoothstep(63.,91.,y);
     float seatShadeB=edgeB*(.37+.63*bulbB)*holdB;
     skin*=1.-vec3(.92,1.07,.97)*shadeB-vec3(.141,.181,.135)*seatShadeB;
     skin*=1.-vec3(.023,.103,.083)*peakB*(.4+.6*sideB)
             -vec3(.029,.099,.071)*bulbB*(1.-nail)*(.41+.59*holdB);
     skin+=vec3(.037,.019,.009)*bulbB*sideB*(1.-nail)*(.86-.5*seatShadeB);
     skin+=vec3(.034,.033,.029)*backB*ridgeB*(.63+.37*holdB)*peakB;
     // A split compression fold: the side under strain stays legible,
     // its centre pales and the rim turns back to the diffuse source.
     float widthB=.79+.30*dyB;
     float primaryB=H(bendB/widthB);
     float offsetB=H((bendB+2.52+.86*x)/(.91*widthB));
     float minorB=H((distalB-.57*phaseB)/(.86*widthB));
     float biasB=H((uB-.26*phaseB)/.79)*(1.-.78*H((uB+.12)/.26));
     float lineB=(primaryB+.62*minorB+.47*offsetB*H((x-.34)/.51))*biasB;
     skin*=1.-vec3(.135,.232,.196)*lineB*(.44+.56*detailB)*(.58+.42*backB);
     skin+=key*.048*H((bendB-2.)/widthB)*backB*biasB*detailB;
     // The plate is partly translucent above a rosy nail bed. Its small
     // diffuse sky reflection follows the plane, not a painted white dot.
     float qB=x+.052*phaseB+.019*(y-86.);
     float rootFoldB=H((y-78.37-5.1*x*x+.57*phaseB)/(1.14+.28*dyB));
     float bandB=H((y-86.5+1.62*x+.79*phaseB)/(1.51+.21*dyB));
     float sourceB=H((qB+.166)/(.282+.16*dxB))*smoothstep(.18,.96,spec);
     float veilB=H((y-83.4+.69*x)/5.1)*H(qB/.46);
     skin*=1.-vec3(.055,.111,.095)*rootFoldB*backB*H(x/.61);
     skin=mix(skin,skin*vec3(.963,.876,.911)+vec3(.036,.026,.043)*veilB,nail*.78);
     skin+=nail*(vec3(.135,.146,.173)*sourceB*bandB*detailB
                +vec3(.039,.043,.053)*white*(.58+.42*soft));
     skin+=vec3(.019,.029,.032)*nick*soft;
     // Thumb: leave the exposed edge lit, but let the base disappear
     // into the web, not read as a separate cylinder glued to the wrist.
     float saddleB=thumb*H((y-7.+6.6*x)/17.4);
     skin*=1.-vec3(.143,.181,.149)*saddleB*(.47+.53*edgeB);
     skin+=vec3(.022,.012,.009)*thumb*H((y-48.-3.*x)/8.)*backB;
   }else{
     // D.z along the flat palm ribbon repeats every finger. A continuous
     // anatomical depth replaces that signal where the back is visible.
     float hB=p.y;
     float highB=smoothstep(.7,13.,local.z);
     float backMaskB=highB*smoothstep(-9.,23.,hB)*(1.-smoothstep(50.,74.,hB));
     skin=mix(skin,base*diffuseB*vec3(.923,.894,.893),.34*backMaskB);
     float runB=H((hB-41.2)/24.3)*backMaskB;
     float indexB=p.x-7.74-.31*hB;
     float midB=p.x-1.11-.137*hB+.86*sin(.067*hB);
     float ringB=p.x+4.3+.101*hB;
     float ridgeB=.93*H(indexB/3.71)+H(midB/3.06)+.53*H(ringB/3.69);
     float fallB=H((indexB+5.4)/4.3)+.74*H((midB+4.71)/3.68)+.51*H((ringB+4.69)/4.);
     skin+=runB*(vec3(.035,.032,.026)*ridgeB-vec3(.052,.058,.046)*fallB);
     float heelB=H((hB-4.+.16*p.x-.0035*p.x*p.x)/12.);
     float cleftB=H((hB-23.+.29*p.x)/5.1)*H((p.x-18.)/16.);
     float styloidB=H((p.x-19.6-.061*hB)/6.9)*H((hB-16.)/13.);
     skin*=1.-vec3(.09,.116,.089)*heelB-.088*cleftB;
     skin+=vec3(.037,.033,.033)*styloidB*highB;
   }
   // At the palm seam D.y jumps from +70 to -16. Match both the
   // normal and colour using local millimetres shared by both strips.
   float bridgeB=(1.-thumb)*mix(smoothstep(26.,67.,y),
                      1.-smoothstep(-13.,19.,y),digit);
   float thumbBaseB=mix(smoothstep(12.,27.,p.x)*(1.-smoothstep(12.,30.,p.y))
                     *smoothstep(-12.,1.,p.y),thumb*(1.-smoothstep(14.,39.,y)),digit);
   float blendB=max(bridgeB,thumbBaseB);
   if(blendB>.0001){
     // The material is per hand. Its mirrored inverse transpose is
     // known, even where a fingertip covers less than a quad of pixels.
     float lateralB=clamp(p.x/43.,-1.2,1.2);
     float domeB=H((p.y-73.+.0027*p.x*p.x-.053*p.x)/14.6);
     float railB=3.141593*(p.x-1.83+.023*p.y)/22.;
     float archSlopeB=-.099*sin(2.*railB)*domeB;
     vec3 palmNormalB=vec3(.655*lateralB*lateralB*lateralB+.091*lateralB+archSlopeB,
                       .057+.138*domeB+.041*lateralB,local.z/16.);
     vec3 thumbNormalB=vec3(.84+.011*(p.x-31.),-.23+.013*(p.y-5.),
                           .349+.033*local.z);
     vec3 shellB=mix(palmNormalB,thumbNormalB,thumbBaseB);
     vec3 mappedB=wristMap*shellB;
     mappedB/=max(length(mappedB),.0001);
     float viewB=C(dot(mappedB,v));
     float skyB=dot(mappedB,L);
     float wrapB=.142+.467*C(.54*skyB+.51)+.391*smoothstep(-.53,.96,skyB);
     vec3 broadB=base*mix(shade,key,wrapB);
     float crestB=.5-.5*cos(2.*railB);
     float creviceB=(1.-crestB)*(1.-crestB);
     float highB=1.-smoothstep(26.,44.,abs(p.x));
     float knuckleB=domeB*smoothstep(1.,13.,local.z);
     float pressureB=knuckleB*(.26+.74*crestB);
     broadB*=1.-vec3(.102,.153,.121)*creviceB*knuckleB*highB
                 -vec3(.032,.087,.073)*pressureB;
     broadB+=vec3(.031,.022,.014)*holdB*pressureB;
     broadB*=1.-vec3(.142,.182,.145)*holdB*smoothstep(3.,14.,-local.z);
     broadB*=1.-vec3(.079,.097,.081)*(1.-smoothstep(-.62,.28,mappedB.y));
     // Both sides of the thumb sweep follow the same moving cuff shadow.
     float radialB=H((p.y-16.+.34*(p.x-34.))/11.8);
     broadB+=vec3(.023,.011,.008)*thumbBaseB*radialB;
     float cuffB=thumbBaseB*H((p.y+1.+wristPull)/16.);
     broadB*=1.-vec3(.196,.207,.196)*cuffB;
     broadB*=1.-vec3(.24,.32,.29)*holdB*cuffB;
     skin=mix(skin,broadB,blendB);
     facing=mix(facing,viewB,blendB);
   }
   // A common shoulder on all three channels keeps the hue. Leave room
   // for scene power and the later film pass, without bleaching the tips.
   float topB=max(skin.r,max(skin.g,skin.b));
   float overB=max(topB-.658,0.);
   skin*=1.-(overB-.302*(1.-exp(-overB/.302)))/max(topB,.001);
`
