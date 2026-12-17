// Shared courtyard gobo. The world-space ray intersects one canopy plane;
// the pattern stays attached to the set as the lens and walkers pass it.
export const canopy=`
float leavesAt(vec3 at,float sec){
 vec2 uv=(at.xz+vec2(-.47,-.46)*(1700.-at.y))*.0031;
 uv+=.102*vec2(cos(uv.x*.62+sec*1.76),sin(uv.y*.814+1.51*sec));
 float k=.47*sin(uv.x*1.71+1.12*uv.y)+.18*cos(uv.y*3.34-uv.x*2.19)+.28*sin(.84*uv.y-1.51*uv.x);
 k+=.166*sin(4.5*uv.x+sin(uv.y*2.7))+.08*cos(uv.y*6.5-uv.x*4.41);
 return smoothstep(.05,.56,k)*(.57+.43*smoothstep(-950.,1100.,at.x));
}
`
export function press(t){
 const p=(lo,hi)=>{let x=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));return x*x*(3-2*x)}
 return p(110.57,110.87)*p(111.84,111.47)
}
