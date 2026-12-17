import {joinHands} from './assist.js'
export {joinHands}
import {T,point,vec,group,sin,cos,PI,tau,ell,wire,Quilt,add,random,ease,sat} from './math.js'
import {sun,metal,ink,cloth,material} from './surface.js'
import {smear} from './duel.js'
import {binary} from './binary.js'
import {backwash} from './sheet.js'
import {squeeze} from './deflect.js'
import {prank} from './yuji.js'
import {wolf} from './wolf.js'
import {hill} from './hill.js'
import {temple} from './temple.js'
import {chibi} from './chibi.js'
import {beach} from './beach.js'
import {prison} from './prison.js'
import {domain} from './void.js'
import {undertow} from './undertow.js'
import {omens} from './omens.js'
export function departments({scene,cam,gl,props,sky}){
 const trail=smear(props),dog=wolf(props),spray=squeeze(props)
 const wash=group(scene)
 const plumes=undertow(wash)
 const api={trail,dog,spray,water:backwash(props),binary:binary(props),plumes(t,p,turn){wash.visible=true;plumes(t,p,turn)},omens:omens(scene),void:domain(scene),cube:prison(scene),reach:joinHands,beach:beach(scene),nap:chibi(scene),shrine:temple(scene),hill:hill(scene,sky),place:null,
  before(t,cast){
    if(!api.place)return
    const samples=cast.map(a=>[a.body.position.x,a.body.position.z,262])
    for(const actor of cast)for(const {foot} of actor.guides){
      for(const [z,size] of [[-31,104],[99,122]]){
        const p=point(foot,0,-74,z)
        if(p.y< -752)samples.push([p.x,p.z,size*ease(-750,-855,p.y)])
      }
    }
    api.hill.update(t,api.place,api.nap.root.visible?api.nap.contacts:samples)
  },
  reset(){
    api.orbits=null
    api.binary.root.visible=wash.visible=api.nap.root.visible=api.beach.root.visible=api.cube.root.visible=api.void.root.visible=api.omens.root.visible=api.shrine.root.visible=trail.root.visible=api.water.root.visible=spray.root.visible=dog.root.visible=api.hill.root.visible=false;api.place=null
    if(api.gag)api.gag.root.visible=false
    if(api.duo)api.duo.root.visible=false
  },
  dress(a){
   if(a.id==='yuji')api.gag=prank(a.root)
  }
 }
 return api
}

