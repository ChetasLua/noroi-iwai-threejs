import {T,vec,sin,cos} from './math.js'
// Bind-space two-link pole. Keep the hint in the plane perpendicular
// to the line to the wrist, even across a folded sleeve.
const vertical=vec(0,-1,0)
export function armPoleAt(w,i,flare=0){
 const s=i?1:-1
 const down=w.clone().sub(vec(205*s,486,0)).normalize()
 const axis=new T.Quaternion().setFromUnitVectors(vertical,down)
 const h=vec(s*(166+128*flare),0,-253+136*flare).applyQuaternion(axis)
 return [205+s*h.x,486+h.y,h.z]
}
