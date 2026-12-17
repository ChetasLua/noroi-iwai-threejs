import {ease} from './math.js'
// Anatomical R / L here refer to the subject. Positions are signed
// OUT from the sternum, up and forward, in mm, prior to the final reach.
// Hold supports are frame numbers. The cubic ingress and egress are
// evaluated at shutter time, never by rounding to a contact cell.
const right=0,left=1
export const east=[
 // Arm pump, bringing the rear fist up into a guard.
 [2390,2401,2404,2415,right,48,1,16],
 [2407,2412,2416,2426,left,44,0,61],
 // The arm goes around the body on landing, not through the deltoid.
 [2524,2535,2537,2549,right,171,-42,0],
 [2582,2591,2596,2604,left,91,4,104],
 [5400,5407,5410,5421,right,28,31,18],
 [5468,5476,5478,5486,right,63,0,14],
 // Shoulder receives the hook. Keep both layers of sleeve in front
 // of the jacket and the trailing hand outside the rising knee.
 [5524,5533,5535,5548,left,24,0,80],
 [5535,5538,5541,5548,left,9,0,65],
 [5545,5551,5552,5557,right,107,25,9],
 [5563,5570,5572,5578,left,86,12,89],
 [5587,5593,5594,5600,right,28,0,34],
 [5614,5619,5621.35,5625,right,103,78,94],
 [5921,5935,5940,5952,left,61,0,68]
]
export const west=[
 [2547,2554,2556,2561,right,32,66,0],
 // Passed all the frame centers. The departing thumb still grazed
 // his own flank from +.125 to +.75 in the 2864th interval.
 [2858,2863,2865,2872,right,41,-6,4],
 [5496,5503,5505,5511,left,52,0,51],
 [5501,5508,5512,5521,right,62,0,63],
 [5611,5619,5621,5632,left,136,-128,-123],
 [5633,5639,5640,5646,right,23,-31,-7],
 [5739,5746,5748,5756,left,31,0,-1]
]
export function insideLine(t,side,limbs){
 const f=t*60
 for(const [start,first,last,end,index,x,y,z] of side===1?east:west){
   if(f<=start||f>=end)continue
   const w=ease(start,first,f)*ease(end,last,f)
   const p=limbs[index]
   p[3]+=x*w;p[4]+=y*w;p[5]+=z*w
 }
}
