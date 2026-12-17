// The turning wheel is on a different focal plane from the iris. The
// observer sees its virtual image through the convex outer tear film.
// Fissures stay in iris space. The wheel and thin arcs stay in coat
// space; the tide-line follows the lower lid. No screen coordinates.
export const lacunae=`
 float glassTake=step(51.,clock)*(1.-step(52.165,clock));
 if(glassTake>.5){
   float iceNoise=noise(19.*direction+3.1*Z+12.4);
   float deep=noise(39.*direction+6.*Z+2.1*iceNoise);
   float grid=noise(11.*Z-3.*iceNoise+24.);
   float split=mix(.5,noise(74.*direction+4.*Z+1.11*grid),fine);
   float fleck=H((rad-.53-.092*(iceNoise-.5)-.074*(grid-.5))/.037);
   float vein=smoothstep(.49,.78,.43*iceNoise+.57*deep+.14*(split-.5));
   float landing=smoothstep(.26,.51,rad)*(1.-smoothstep(.76,1.,rad));
   ice*=1.-nearEye*landing*(.107+.436*vein);
   ice+=vec3(.24,.19,.121)*nearEye*landing*(.65*fleck+.8*edgeLight*smoothstep(.53,.77,grid));
   ice+=vec3(.132,.21,.41)*nearEye*H((rad-.867)/.179)*(deep*split);
   float rimGlass=rad+.011*(split-.5)+.011*(grid-.5);
   float dimGlass=1.-smoothstep(.968-.47*fwidth(rad),1.028+.47*fwidth(rad),rimGlass);
   col=mix(white,ice,dimGlass);
 }
`
export const wheelCoat=`
 if(glassTake>.5){
   float veil=clarity*nearEye;
   vec2 wC=coat-.237*headView.xy+vec2(-.017*D.z,.016);
   wC.y+=.113*wC.x*wC.x-.056*wC.x;
   wC.x+=.143*wC.y;
   // Convex magnification of the wheel's raised crown. Expression clock
   // also drives the camera. Brightest on final approach to the iris.
   float clockC=smoothstep(51.136,52.152,clock);
   float aC=.133+1.174*clockC;
   wC=mat2(cos(aC),sin(aC),-sin(aC),cos(aC))*wC;
   wC*=vec2(.984,1.119)*mix(1.17,.823,clockC);
   float dC=length(wC);
   float faceC=3.14159265*.25;
   float turnC=mod(atan(wC.y,wC.x)+.5*faceC,faceC)-.5*faceC;
   vec2 foldC=dC*vec2(cos(turnC),sin(turnC));
   float discC=length(foldC-vec2(.185,0.));
   float ringC=nib(dC-.116,.009)+.61*nib(dC-.101,.004);
   float rayC=(1.-smoothstep(.170,.19,dC))*nib(foldC.y,.009);
   float figC=ringC+.74*rayC+edgeAA(discC-.031)+.29*nib(discC-.036,.006);
   float lightC=H(dC/.058)+.439*H(discC/.063);
   float lengthC=H((dC-.19)/.231);
   float timeC=.34+.49*clockC;
   // A quiet second reflection. The pupil still needs to read as dark.
   float pupilC=edgeAA(rimD);
   col*=1.-pupilC*veil*.52;
   col+=veil*timeC*vec3(.631,.839,1.)*lengthC*(.57*figC+.63*lightC);
   float skyC=H((coat.y+.313*coat.x*coat.x-.326)/.173)*H((coat.x+.33)/.861);
   col+=veil*vec3(.33,.429,.542)*skyC*H((rad-.986)/.326);
   // Rose-toned and slightly translucent caruncle. Droplet gathers as
   // the lid opens and follows the lower rim, not the sphere.
   float pink=D.x-.088+.031*H((D.y-.631)/.221)-.013*D.y;
   float inner=1.-smoothstep(-.054,.053,pink);
   float pool=H((D.y-.411+.07*sin(33.*D.x))/.212)*inner;
   col=mix(col,vec3(.62,.266,.342)*(.716+.25*key),nearEye*.77*pool*openEye);
   col+=vec3(.56,.391,.447)*H((pink-.002)/.0081)*H((D.y-.301+.77*pink)/.108)*openEye;
   float meniscus=below-(.576+.091*sin(23.*D.x)-.14*H((D.x-.747)/.081));
   float wetness=smoothstep(.12,.31,D.x)*(1.-smoothstep(.87,.95,D.x));
   float cut=noise(vec2(86.*D.x,1.+D.z));
   float poolC=H((D.x-.21-.08*clockC)/.075)+.816*H((D.x-.69)/.131);
   float sheenC=H((meniscus+.094)/.078)*smoothstep(.263,.638,cut);
   col+=vec3(.67,.78,.883)*nearEye*openEye*wetness*(.28*H(meniscus/.156)+.76*sheenC)*poolC;
 }
`
