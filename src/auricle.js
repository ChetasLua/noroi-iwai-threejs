// Local millimetres. +a is posterior on either ear; +b is towards the hair.
// The signed chart, not the cut in angular UV at 2π, carries the drawings.
import {Quilt,vec,sin,cos,tau,ease,mix,max} from './math.js'
import {material} from './surface.js'
const G=x=>Math.exp(-x*x)
const sectors=72,rows=44
function vertex(side,u,w){
 const b=sin(u*tau),h=cos(u*tau),a=w*h,k=w*b
 const x=75+w*h*(14+2.68*b)+4.1*w*b-2.94*w*G((b+.53)/.227)*ease(.51,1,h),y=-12+w*b*27
 const rim=G((w-.835+.051*h+.037*b)/.115),inner=G((w-.499-.119*b-.039*h)/.116)
 const tragus=G((y+13)/5)*G((x-73.7)/3.3),cup=G((x-77)/5.11)*G((y+13)/8.2)
 const fork=G((x-78+.22*y)/2.31)*G((y+1)/7.16)
 const lobule=ease(-22,-37,y)
 const notch=G((y+22.9)/2.95)*G((x-76)/3.73)
 const original=inner*(3.4+1.6*h)-5.1*cup+5.16*tragus+3.4*fork-2.9*notch
 // Let the Y divide the angular triangular fossa from the lower bowl.
 // Reduce the abrupt return on the anterior side of the canal.
 const stem=.338+.072*G((k-.071)/.172)-.86*max(-k-.045,0)**2-.66*max(k-.171,0)
 const root=.106-.361*a+.67*a*a
 const ridge=G((a-stem)/.114)*G((k-.034)/.438)
 const branch=G((k-.26+.31*a-1.14*(a-.23)**2)/.087)*G((a-.074)/.229)
 const crus=G((k-root)/.069)*G((a+.061)/.229)
 const gate=G((a+.068+.95*(k+.116)**2)/.125)*G((k+.111)/.172)
 const concha=G((a-.146)/.16)*G((k+.114)/.186)
 const lower=G((a-.137)/.101)*G((k+.338)/.074)
 const shaped=3.34*ridge+1.96*branch+2.19*crus+3.51*gate-3.12*concha+2.31*lower-1.93*notch
 // Leave the attachment, central pin and lobe strictly unchanged.
 const mask=ease(-.263,.015,a)*ease(.782,.525,w)*ease(-25,-20,y)*ease(0,.097,w)
 const relief=(5.9*rim+mix(original,shaped,mask))*(1-.77*lobule)+
    3.8*G((y+31)/7.9)*G((x-75)/7)-5.1*ease(.91,1,w)
 const z=11-.91*(x-75)+.74*relief
 const lateral=76.6+.69*(x-75)+.54*relief-(2.41+5.3*ease(-29,-40,y))*lobule
 // The reflected edge of the inner helix must not surface a second time
 // through the zygoma. Reduce depth only on the buried anterior flange;
 // preserve the helix crest, ear canal, piercing and free lobule.
 const fold=2.17*ease(-11,-1,y)
 const soft=ease(74.1+fold,71.93+fold,lateral)*ease(-36.6,-28.6,y)*ease(.093,-.31,a)
 const tip=max(0,z-15+1.74*ease(-11,-1,y))
 const buried=soft*tip*tip/(1.27+tip)
 return [vec(lateral*side,y,z-2.7*lobule-buried),[a,k,rim,relief]]
}
// The flower mesh duplicates the pole and one meridian for separate UVs.
// Average the two sides so a moving catchlight cannot pick up this seam.
function weld(g){
 const n=g.attributes.normal,v=vec(),q=vec()
 for(let i=0;i<=sectors;i++)v.add(q.fromBufferAttribute(n,i))
 v.normalize()
 for(let i=0;i<=sectors;i++)n.setXYZ(i,v.x,v.y,v.z)
 for(let i=sectors+1;i<n.count;i+=sectors+1){
   const j=i+sectors
   v.fromBufferAttribute(n,i).add(q.fromBufferAttribute(n,j)).normalize()
   n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(j,v.x,v.y,v.z)
 }
}
const nib=`
 float earLine(float d,float width){
   float f=max(.0003,.59*fwidth(d));
   return (1.-smoothstep(max(0.,width-f),width+f,abs(d)))*min(1.,1.31*width/f);
 }
 float earRamp(float d){
   float f=.004+.64*fwidth(d);
   return smoothstep(-f,f,d);
 }
`
const surface=`
 vec2 at=D.xy;
 float a=at.x,b=at.y,w=length(at);
 float mm=max(length(dFdx(local)),length(dFdy(local)));
 float closeE=1.-smoothstep(.52,1.82,mm);
 float attach=1.-smoothstep(-.235,-.052,a);
 float taper=smoothstep(-.68,-.346,b);
 float shell=smoothstep(.65,.996,w)*(1.-.67*attach);
 float lightE=.26+.32*soft+.42*smoothstep(-.02,.19,e);
 // The pinna is thin, so room fill and the transmission at its rim
 // survive the key falling behind the head. Reserve black for a crease.
 vec3 ground=base*mix(vec3(.91,.758,.807)*mix(fill,key,.34),key,lightE);
 ground*=1.-.122*attach;
 ground+=key*vec3(.121,.045,.027)*shell*(1.-.56*soft);
 vec3 wine=mix(ground*vec3(.757,.477,.565),vec3(.44,.203,.286)*mix(fill,key,.54),.53);
 vec3 ink=mix(vec3(.15,.058,.127),.63*wine,.22);
 float curl=w-.676+.065*a-.067*b-.12*a*b;
 float helix=taper*smoothstep(-.35,-.095,a);
 float roll=H((curl-.149)/.139);
 float pocket=earRamp(-curl)*helix;
 col=ground*(.916+.061*D.z+.037*roll);
 col=mix(col,wine,.69*pocket);
 col=mix(col,ink,.27*H((curl+.045)/.069)*helix);
 // Antihelix and the two crura. A small wedge of cooler shadow separates
 // them. The crests are connected; the pressure marks deliberately are not.
 float stem=.338+.072*H((b-.071)/.172)-.86*pow(max(-b-.045,0.),2.)-.66*max(b-.171,0.);
 float d=a-stem;
 float arm=b-.26+.31*a-1.14*(a-.23)*(a-.23);
 float sweep=H((b-.031)/.373);
 float fork=H((a-.093)/.206)*smoothstep(-.216,-.042,a)*(1.-smoothstep(.191,.342,a));
 float inner=earRamp(-curl-.022);
 float ridge=max(H(d/.14)*sweep,H(arm/.071)*fork)*inner;
 float fossa=smoothstep(.031,.139,arm)*smoothstep(.027,.161,-d)*H((b-.389)/.136)*inner;
 col=mix(col,ink,.457*fossa);
 col=mix(col,ground,.926*ridge);
 col+=key*vec3(.145,.108,.091)*ridge*H((d-.026)/.052);
 // The root projects into the bowl from the temple, with a dark plane
 // underneath it that ends at the tragus rather than the ear outline.
 float root=b-.106+.361*a-.67*a*a;
 float foot=H((a+.073)/.225)*inner;
 float lip=H(root/.073)*foot;
 col=mix(col,wine,.55*H((root+.078)/.079)*foot);
 col=mix(col,ground,lip);
 float concha=length(vec2((a-.114-.26*b)/.224,(b+.113)/.246));
 float entrance=earRamp(1.-concha)*earRamp(-root-.006)*inner;
 float gate=a-.022+2.74*(b+.118)*(b+.118)+.024*sin(17.*b);
 float earbud=H((b+.116)/.142);
 float tongue=(1.-earRamp(gate))*earbud*inner;
 col=mix(col,ink,.71*entrance);
 col=mix(col,ground,tongue);
 col+=key*.141*H((gate+.052)/.061)*earbud;
 // Keep the lower ridge open at the intertragic notch.
 float lobe=b+.339-.059*H((a-.118)/.118)+.11*a;
 float lower=H((a-.149)/.151);
 col=mix(col,ground,.93*H((lobe+.022)/.074)*lower);
 col=mix(col,ground*(.929+.061*soft),1.-smoothstep(-.743,-.405,b));
 col+=key*vec3(.093,.056,.053)*bell(at,vec2(.128,-.769),vec2(.31,.168));
 // Pressure-controlled ink at the same location on each pose. Fade the
 // thinnest accents below a sample rather than turning them into outlines.
 float stroke=earLine(curl,.008+.014*H((a-.22)/.34))*helix;
 stroke=max(stroke,earLine(d+.109,.014*sweep*(1.-smoothstep(.065,.196,b)))*inner);
 stroke=max(stroke,earLine(arm-.047,.008*fork)*.76*inner);
 stroke=max(stroke,earLine(root+.046,.01*foot));
 stroke=max(stroke,earLine(gate,.016*earbud)*inner);
 stroke=max(stroke,earLine(lobe-.019,.011*lower));
 float outer=earLine(w-.963,.012)*(.32+.68*shell);
 col=mix(col,ink,(.39+.457*closeE)*max(stroke,.64*outer));
 float hatching=H((d-.143)/.081)*H((b+.111)/.19)*H((fract(13.7*b+4.7*a)-.36)/.131);
 col*=1.-.187*hatching*closeE;
 col*=1.+.038*(noise(local.yz*.73+local.x*.21)-.5)*closeE;
 col+=shineEdge*.106;
 float tuck=smoothstep(74.,78.8,abs(p.x)-.034*p.y);
 col*=mix(vec3(.804,.676,.677),vec3(1.),tuck);
 col+=vec3(.061,.014,.017)*(1.-tuck)*soft;
 // Water follows the outside of the helix; each small reflection is
 // attached to a moving surface normal. No screen-space white stripe.
 float wet=smoothstep(.08,.31,setLight.y)*(1.-smoothstep(.78,.98,setLight.y));
 float glint=earLine(curl-.178,.016)*helix*H((b-.401)/.282);
 float trail=.414-.47*sin(clock*2.79+.141);
 float bead=bell(vec2(curl,b),vec2(.162,trail),vec2(.031,.019));
 col+=closeE*(key*.136*glint+wet*(rim*.263*glint+key*.46*bead+shine*.117*key*shell));
`
export function auricle(parent,side,skin){
 const shell=new Quilt()
 shell.patch(sectors,rows,(u,w)=>vertex(side,u,w),side>0)
 const mat=material(skin,surface,{defs:{TAGGED:1}})
 mat.fragmentShader=nib+mat.fragmentShader
 const pinna=shell.mesh(parent,mat)
 pinna.name=side<0?'Pinna L':'Pinna R'
 weld(pinna.geometry)
}
