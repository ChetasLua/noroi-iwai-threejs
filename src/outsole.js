// Insert after the base sole colour for Yuji only. The first 1/11 of v is
// the nearly flat undersurface, a fan: st.x is singular at the hub. All
// cuts, scuffs and water breaks therefore live in local millimetres.
// No maps, new uniforms, screen-space texture or displacement.
export const treadLight=`
 if(clock>41.25 && clock<42.){
   float reliefWeight=smoothstep(41.25,41.48,clock)*(1.-smoothstep(41.89,42.,clock));
   vec2 lastXZ=local.xz;
   float sx=lastXZ.x,sz=lastXZ.y;
   float radiusUV=st.y*11.;
   float pad=1.-smoothstep(.975,1.67,radiusUV);
   float footprint=length(fwidth(lastXZ));
   float resolved=(1.-smoothstep(3.8,9.1,footprint))*smoothstep(.09,.41,facing);
   float mottling=noise(lastXZ*vec2(.048,.071)+vec2(8.3,5.8))-.5;
   float grain=(noise(lastXZ*vec2(.146,.254)+vec2(13.7,1.4))-.5)*resolved;
   float stipple=.74*mottling+.36*grain;
   float heelWear=bell(lastXZ,vec2(-16.,-54.),vec2(27.,25.));
   float toeWear=bell(lastXZ,vec2(14.,139.),vec2(27.,36.));
   float ballWear=bell(lastXZ,vec2(-5.,92.),vec2(41.,27.));
   float wear=C(heelWear+toeWear+.79*ballWear);
   float arch=H((sz-12.+.29*sx)/37.);
   // One heel gutter, two swept flex lines across the ball, one short
   // arch drain. A negative bank is in shadow; a positive one returns sky.
   float bendS=sz-15.;
   vec4 cuts=vec4(sz+45.-.104*sx-.0057*sx*sx,
                  sz-69.+.23*sx-.0038*sx*sx,
                  sz-114.+.15*sx+.0038*sx*sx,
                  sx+19.+.13*bendS-.00195*bendS*bendS);
   cuts+=stipple*1.57;
   vec4 ends=vec4(1.-smoothstep(11.,31.,sx),
                   1.-smoothstep(29.,49.,sx),
                   smoothstep(-44.,-17.,sx),
                   smoothstep(-22.,5.,sz)*(1.-smoothstep(86.,123.,sz)));
   ends*=resolved*(1.-smoothstep(.87,1.,radiusUV));
   vec4 widths=vec4(4.2,4.8,4.1,3.7);
   vec4 coreDist=cuts/(widths+.13*footprint);
   vec4 lipDist=(cuts-widths*1.29)/(2.15+.23*footprint);
   float gutter=C(dot(ends,exp(-coreDist*coreDist)));
   float lip=C(dot(ends,exp(-lipDist*lipDist)));
   // Follow the mesh perimeter rather than imposing an oval over the last.
   float bevel=H((radiusUV-.936)/.067)*(.37+.63*resolved);
   float bead=H((radiusUV-.819)/.048)*resolved;
   float ridge=H((radiusUV-2.51)/.52)+.56*H((radiusUV-5.34)/.38);
   vec3 reflS=reflect(-v,n);
   float roadS=smoothstep(.12,.89,-reflS.y);
   float slipS=H((reflS.x+.28*reflS.z-.188+.103*mottling)/.159);
   float windowS=H((reflS.y-.36+.19*reflS.x)/.31);
   float polishS=C(.48+.39*wear+.31*stipple-.27*arch);
   float glossS=(.353+.647*slipS)*polishS;
   // Soften the hard key terminator on the fan, but retain the darker
   // waist and a separate, cooler contact colour in the recesses.
   vec3 rubberS=vec3(.053,.043,.069)*(.84+.28*soft);
   rubberS+=vec3(.031,.026,.025)*wear+vec3(.018,.016,.019)*stipple;
   rubberS+=.014*fill+.009*key*soft;
   rubberS*=1.-.315*arch-.275*bead;
   rubberS+=vec3(.056,.013,.026)*roadS*glossS;
   rubberS+=key*(.052*lip+.045*bevel)*(.77+.46*mottling);
   rubberS+=rim*(.018*windowS+.019*powc(1.-facing,2.15))*polishS;
   rubberS=mix(rubberS,vec3(.023,.018,.037)+.012*fill,.895*gutter);
   vec3 wallS=col*(1.-.134*H((radiusUV-3.43)/.56));
   wallS+=ridge*(.56+.44*soft)*(.84+.42*mottling)*
          (vec3(.034,.019,.029)+key*.023*windowS);
   col=mix(col,mix(wallS,rubberS,pad),reliefWeight);
 }
`
