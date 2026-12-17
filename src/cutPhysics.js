// Editorial splices at which the actors re-block (a different world-space
// take), not just a camera change. A cut is not a 1/60 s acceleration.
// A move from a walk to a reverse close-up, for instance, moved Yuji's
// origin by 1032 mm and fired his scarf back across his cheek. Do not zero
// motion on lens cuts with continuous blocking, particularly in the fight.
export const discontinuities=Object.freeze([
  12,21,39,45,46.375,51,52.165,54,55.095,55.917,59.25,
  90,96,97.458,99,102,106.5,109.5
])
export function newBlocking(previous,now){
 if(!(previous>=0&&now>previous))return false
 for(const at of discontinuities){
   if(at<=previous)continue
   return at<=now+1e-12
 }
 return false
}
