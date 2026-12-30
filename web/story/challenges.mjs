import * as T from '../vendor/three.js'
import { ferryLanding, showLaneHint, circlePosition, rescueOrbit, skimRun } from './journey.mjs'

// A raised fold catches the light even when a stroke is seen edge-on.
// Use the same gold petals for the gaps through the reeds and the roof orbit.
function petals(radius,width,count,arc) {
  const position=[],color=[],index=[]
  const rim=new T.Color(0xffac42),fold=new T.Color(0xfff8cb)
  for(let i=0;i<count;i++){
    for(let j=0;j<=8;j++){
      const t=j/8, a=arc*((i+.065+.87*t)/count-.5)
      const half=width*Math.sin(Math.PI*t)
      const start=position.length/3
      for(const side of [-1,0,1]){
        const r=radius+side*half
        position.push(r*Math.sin(a),r*Math.cos(a),side?0:half)
        const tint=side?rim:fold
        color.push(tint.r,tint.g,tint.b)
      }
      if(j)for(let k=start;k<start+2;k++)index.push(k-3,k,k-2,k-2,k,k+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(index)
  return g
}

function skimHint(p,lake,skim) {
  const percent=Math.floor(100*skim)
  const far=Math.hypot(p.x-lake.x,p.z-lake.z)>skimRun.radius
  const tip=p.y>=skimRun.height?'Dive below 2 m':far?'Fly low to the gold arches':
    skim===1?'Stay low to the marker':`Stay low for ${Math.ceil((1-skim)*skimRun.length)} m`
  return `Skim ${percent}%  ·  ${tip}`
}

function circleHint(p,target,b,story) {
  switch(circlePosition(p,target,b)){
    case 'far': return story.lap?'Return to the gold ring':'Approach the gold ring'
    case 'inside': return 'Widen your turn'
    case 'low': return 'Climb above the roof'
    case 'high': return 'Descend to the ring'
    case 'on': return story.lap>.04?'Keep turning the same way':'Circle in either direction'
  }
}

export function makeChallenges({scene,sites},story) {
  const {lake,reeds}=sites
  const gold=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false,toneMapped:false})
  const arches=new T.Group()
  arches.name='Lotus Lake · skim arches'
  arches.position.copy(lake)
  arches.rotation.y=Math.atan2(reeds.x-lake.x,reeds.z-lake.z)
  const base=.34
  const arch=petals(skimRun.height-base,.05,7,Math.PI)
  for(const d of [skimRun.radius,skimRun.radius-5,skimRun.radius-10]){
    const gate=new T.Mesh(arch,gold)
    gate.position.set(0,base-lake.y,d)
    arches.add(gate)
  }
  const {radius,rise}=rescueOrbit
  const orbit=new T.Mesh(petals(radius,.078,28,2*Math.PI),gold)
  orbit.name='Rescue · gold orbit'
  orbit.rotation.x=Math.PI/2
  // Fill an inner strand as Pip turns. Keep both directions equally visible.
  const trail=new T.Mesh(petals(radius-.18,.065,28,2*Math.PI),gold.clone())
  trail.material.vertexColors=false
  trail.material.color.set(0xfff6d1)
  trail.rotation.z=Math.PI
  orbit.add(trail)
  arches.visible=orbit.visible=false
  const signal=new T.MeshBasicMaterial({color:0xffce57,side:T.DoubleSide,toneMapped:false,fog:false})
  const lane=new T.Mesh(petals(ferryLanding.radius,.11,14,2*Math.PI),signal)
  const halo=new T.Mesh(petals(.56,.066,9,2*Math.PI),signal.clone())
  halo.material.color.set(0xfff7db)
  lane.rotation.x=halo.rotation.x=Math.PI/2

  lane.visible=halo.visible=false
  scene.add(arches,orbit,lane,halo)
  let time=0
  return (f,dt)=>{
    f.challengeHint=''
    const b=story.goal
    const active=b && !f.waypoint && !f.aerial && !f.editing && !f.cinematic
    arches.visible=!!active && b.site==='lake'
    orbit.visible=!!active && b.action==='circle'
    halo.visible=!!f.cinematic?.escort || f.cinematic?.id==='channel' && !f.cinematic.cleared
    lane.visible=halo.visible && showLaneHint(f.cinematic)
    if(lane.visible){
      if(f.cinematic.escort)lane.position.set(sites.ferry.x+4,sites.ferry.y+.85,sites.ferry.z-13.5)
      else lane.position.set(sites.landing.x+ferryLanding.x,sites.landing.y+ferryLanding.rise,sites.landing.z+ferryLanding.z)
    }
    if(halo.visible){
      halo.position.copy(f.game)
      halo.position.y-=.1
    }
    if(!arches.visible && !orbit.visible)return
    time+=dt
    gold.opacity=.74+.1*Math.sin(time*2.7)
    if(arches.visible){
      f.challengeHint=!f.gliding?skimHint(f.game,lake,story.skim):
        story.assist?'Skimming · '+Math.floor(100*story.skim)+'%':'Lining up at the reeds…'
    }else{
      const target=sites[b.site]
      orbit.position.set(target.x,target.y+rise-.18,target.z)
      if(story.angle!==null)trail.rotation.z=Math.PI-story.angle+(story.sweep>0?2*Math.PI*story.lap:0)
      // Each slice across the fold is two quads (12 indices).
      trail.geometry.setDrawRange(0,12*Math.floor(story.lap*trail.geometry.index.count/12))
      f.challengeHint=!f.gliding?circleHint(f.game,target,b,story):
        story.assist?'':'Lining up beside the ring…'
    }
  }
}
