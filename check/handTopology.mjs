// Topology test on the hand. Weld the coincident triangle
// corners (the raw Three.js isosurface is non-indexed). Nail plates,
// which are open by design, do not participate.
export function topology(hand){
 const p=hand.rig.children[0].geometry.attributes.position
 const ids=new Map(),edges=new Map(),parent=[]
 const id=i=>{
   const s=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1e4)).join(',')
   if(!ids.has(s)){parent.push(ids.size);ids.set(s,ids.size)}
   return ids.get(s)
 }
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 function edge(x,y){
   const key=Math.min(x,y)*1e6+Math.max(x,y)
   parent[root(x)]=root(y)
   edges.set(key,(edges.get(key)??0)+1)
 }
 let F=0
 for(let i=0;i<p.count;i+=3){
   const a=id(i),b=id(i+1),c=id(i+2)
   if(a===b||a===c||b===c)continue
   edge(a,b);edge(b,c);edge(c,a);F++
 }
 const V=ids.size,E=edges.size,chi=V-E+F,components=new Set(parent.map(root)).size
 let boundary=0,nonmanifold=0
 for(const n of edges.values()){if(n===1)boundary++;if(n>2)nonmanifold++}
 return {V,E,F,chi,components,boundary,nonmanifold}
}
