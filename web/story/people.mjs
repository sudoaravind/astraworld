import * as T from '../vendor/three.js'
import { makeCast } from './cast.mjs'

const clamp = t => Math.max(0, Math.min(1,t))
const offset = (p,x,z,floor) => ({x:p.x+x,z:p.z+z,floor})
const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z)
const heading = (a,b) => Math.atan2(b.x-a.x,b.z-a.z)

// Sample by distance so a bend in the path doesn't change a walker's pace.
// The same path can be sampled backwards, or entered at a saved checkpoint.
function route(...points) {
  const lengths = [0]
  for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+distance(points[i-1],points[i]))
  return t => {
    const d = clamp(t)*lengths.at(-1)
    let i = 1
    while(lengths[i]<d && i<points.length-1) i++
    const a=points[i-1], b=points[i], u=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
    return offset(a,(b.x-a.x)*u,(b.z-a.z)*u)
  }
}

// A soft, cool wash beneath the feet. All visible shadows share one draw.
// Shear the patch with the local slope, keeping the figure itself upright.
function contacts(scene,count,height) {
  const patch = new T.PlaneGeometry(1,1,12,12)
  const colors=[], pos=patch.attributes.position
  for(let i=0;i<pos.count;i++) {
    const r = 2*Math.hypot(pos.getX(i),pos.getY(i))
    colors.push(.017,.035,.039,.51*Math.max(0,1-r*r)**3)
  }
  patch.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const wash = new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  })
  const shadows = new T.InstancedMesh(patch,wash,count)
  shadows.name = 'Footfall shadows'
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadows.frustumCulled = false
  scene.add(shadows)
  const matrix = new T.Matrix4()
  function add({x,y,z},spot,scale,wet) {
    let dx=0,dz=0
    if(!wet) {
      if(spot.floor==null) {
        dx=(height(x+.22,z)-height(x-.22,z))/.44
        dz=(height(x,z+.22)-height(x,z-.22))/.44
      } else if(spot.pitch) {
        dx=spot.pitch.x
        dz=spot.pitch.z
      }
    }
    const w=1.28*scale,d=.86*scale
    matrix.set(w,0,0,x, w*dx,-d*dz,1,y+.023, 0,-d,0,z, 0,0,0,1)
    shadows.setMatrixAt(shadows.count++,matrix)
  }
  return {
    begin(){ shadows.count=0 },
    add,
    end(){
      shadows.visible=shadows.count>0
      if(shadows.visible) shadows.instanceMatrix.needsUpdate=true
    },
  }
}

export function makePeople({scene,gardens,sites:s,camera,models,search}) {
  const {height} = gardens
  const {actors,cast,ready,failures}=makeCast({scene,models,search})
  const shade=contacts(scene,Object.keys(cast).length,height)

  const tree=offset(s.nest,-2.1,-.3)
  const roots=offset(tree,-1.62,-.38)
  const inlet=offset(s.gate,2.98,.57), winch=offset(s.gate,-2.98,.57)
  const wheel=sign=>({x:s.gate.x+sign*2.33,y:3.24,z:s.gate.z+1.15})
  const westWheel=wheel(1), eastWheel=wheel(-1)
  const lookout=offset(s.berm,.8,-.12)
  const young=offset(s.sapling,-.98,.26)
  const cottage=offset(s.safe,-3.1,.15)
  const roundTree=offset(tree,.45,-2.64)
  const tend=route(s.mullai,roundTree,roots,inlet)
  const touch=route(roots,inlet)
  const plant=route(cottage,young)
  const gardenWalk=route(s.mullai,offset(s.twig,-.4,-.3),young)
  const bank=route(inlet,offset(s.gate,2.86,-5.74),offset(s.gate,-2.91,-5.74),offset(s.berm,2.9,-.77),lookout)
  const climb=[roots,roundTree,s.mullai,offset(s.twig,0,-.15),young,cottage]
  const uphill=route(inlet,...climb), returnToTree=route(...climb)
  const mark=offset(s.steps,.84,.015)
  const line={x:mark.x,y:1.04,z:s.steps.z+.6}
  const bell=offset(s.dev,.03,1.94), baskets=offset(s.dev,1.47,.78)
  const landing=offset(s.steps,-1.74,-.17)
  const approach=route(baskets,landing,mark)
  const bellApproach=offset(s.dev,1.56,1.72)
  const tower=route(mark,landing,bellApproach,bell)
  const eastBank=route(bell,bellApproach,offset(s.dev,1.47,-1.1),
    offset(s.dev,-.7,-4),offset(s.dev,-1.5,-11),offset(s.dev,-5.4,-15.3))
  const seedlings=offset(s.palace,9,-15.9)
  const flowerWalk=route(offset(seedlings,-1.6,-1.4),offset(seedlings,2.9,-1.48))
  const paddy=offset(s.ravi,.55,-.22)
  const breach=offset(s.field,1,.75), high=offset(s.ridge,.75,.5)
  const bund=route(paddy,offset(s.ravi,.4,-8),breach)
  const escape=route(breach,offset(s.field,-10.55,-1.89),offset(s.ridge,.98,6.4),high)
  const workers=[-1,1].map((side,i)=>{
    const start=offset(s.ravi,1.36+i*1.28,-4.8-3.5*i)
    const end=offset(high,side*1.45,-1.28+i*.9)
    const leave=route(start,offset(breach,1-i,1.6-i),offset(s.field,-10+side,-2.1-side),
      offset(s.ridge,1+side,6),end)
    return {name:'Worker'+(i+1),start,end,leave}
  })

  // South village models face local +Z (south), rotated by their plan angle.
  function house(center,a) {
    const c=Math.cos(a),d=Math.sin(a)
    return (x,z,floor=1.63)=>offset(center,-x*c+z*d,-x*d-z*c,floor)
  }
  const lac=house(s.roof,.3), indigo=house(s.cloth,-.17)
  // Stand on the river-facing slope of Lac's gable, below the ridge caps.
  const pitch=1.737/2.345
  function tiles(x,z) {
    const p=lac(x,z,1.2+3.428+pitch*(z+3.36))
    p.pitch={x:pitch*Math.sin(.3),z:-pitch*Math.cos(.3)}
    return p
  }
  const baluRoof=tiles(.64,-2.35), ashaRoof=tiles(-.5,-2.47)
  const porch=[indigo(-1.91,2.2,1.634),indigo(-.87,2.12,1.634)]
  const loom=indigo(2.94,1.44,1.638)
  const shore=offset(s.ferry,4,-14.2)
  const firstJetty=offset(s.jetty,0,0,1.64)
  const lane=indigo(-1.4,3.83)
  const play=route(offset(lane,2.22,-.04),offset(lane,-1.4,-.65))
  const passengers=['Tara','Balu','Asha','Kayal','Ilango']
  const seats=Array.from({length:5},()=>new T.Vector3())
  const bow=new T.Vector3()
  let lastStep, lastAge, wasMemory

  function update(f) {
    const {step,time,age,game,boat,cinematic,callAge}=f
    const t=cinematic && cinematic.id!=='memory' ? cinematic.t : age
    const memory=cinematic?.id==='memory'
    const cut=lastStep!==step || Math.abs(age-lastAge)>.5 || wasMemory!==memory
    if(wasMemory && !memory)actors.Mullai.rotation.set(0,0,0,'XYZ')
    wasMemory=memory
    lastAge=age
    lastStep=step
    shade.begin()
    const delivered=f.relay && !f.salvaged && (step>=24 || step===23 && t>=6.75)
    cast.Ravi.flowers(f.lotus && (!f.relay || delivered) && step>=13 ? 1 : 0)
    cast.Kayal.flowers(f.lotus && step>=20 ? f.relay && !delivered ? 2 : 1 : 0)

    function place(name,spot,action,face,amount=1,aboard=false) {
      const {root,pose,phase,size,gaze}=cast[name]
      const {x,z}=spot
      let ground=aboard ? spot.y : spot.floor ?? height(x,z)
      if(name==='Dev' && Math.abs(z-s.steps.z)<2.45 && x>=s.steps.x-2.44 && x<s.steps.x+3.3) {
        ground=s.steps.y-.03-.163*Math.max(0,Math.round((x-s.steps.x)/.445))
        spot={x,z,floor:ground}
      }
      const water=aboard ? 0 : f.water(x,z)
      const y=Math.max(ground,water-.19)
      const p=root.position.set(x,y,z)
      const d2=p.distanceToSquared(game)
      const nearCamera=cinematic && p.distanceToSquared(camera.position)<72**2
      const ferryCloseup=aboard && (cinematic?.id==='crossing' || cinematic?.id==='gate' && t>=6)
      const visible=!f.aerial && (cinematic?.id==='ending' && name==='Ravi' || cinematic?.id==='gate' && name==='Dev' || d2<58**2 || nearCamera || ferryCloseup)
      const yaw=typeof face==='number' ? face : heading(p,face)
      const diff=yaw-root.rotation.y
      root.rotation.y=cut || !root.visible || aboard ? yaw : root.rotation.y+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-10*f.dt))
      root.visible=!!visible
      if(!visible)return
      if(!aboard) {
        const wet=water>ground
        shade.add({x,y:wet?water:y,z},spot,size*(name==='Kayal'||name==='Ilango'?.76:1),wet)
      }
      const look=typeof face==='number' ? undefined : gaze.set(face.x,
        face.y ?? (face.floor ?? height(face.x,face.z))+1.1,face.z)
      const carrying=name==='Mullai' && (step<0 || step>=25 || (step<=5 && cinematic?.id!=='memory') || (step===24 && t>=9 && !f.salvaged))
      pose(time+phase,action,amount,look,carrying,f.dialogue)
    }

    function walk(name,path,u,back=false) {
      if(u<0 || u>=1) return false
      const at=back?1-u:u
      const pos=path(at),next=path(at+(back?-.035:.035))
      place(name,pos,'walk',heading(pos,next))
      return true
    }
    function hears(pos,delay=0,duration=2.2) {
      return callAge>=delay && callAge<delay+duration && distance(game,pos)<13 && Math.abs(game.y-height(pos.x,pos.z))<12
    }

    function mullai() {
      const show=(...args)=>place('Mullai',...args)
      if(memory) {
        // The same rig leans over the shelf. Resume its route on the next cut.
        const root=actors.Mullai, seconds=cinematic.t
        root.visible=true
        root.position.set(s.basket.x+.21,s.basket.y-1.14,s.basket.z+.68)
        root.rotation.set(.11+.035*Math.sin(seconds*1.5),Math.PI+.31,0,'YXZ')
        return cast.Mullai.pose(seconds,'memory',1,undefined,false,f.dialogue)
      }
      if(step<0) {
        const phase=time%61
        if(phase<7) return hears(s.mullai,.2) ? show(s.mullai,'whistle',game) : show(s.mullai,'work',tree,.75)
        if(walk('Mullai',tend,(phase-7)/7)) return
        if(phase<20) return show(inlet,hears(inlet)?'whistle':'work',hears(inlet)?game:westWheel)
        if(walk('Mullai',tend,(phase-20)/7,true)) return
        if(walk('Mullai',gardenWalk,(phase-27)/9)) return
        if(phase<48) return show(young,hears(young)?'whistle':'kneel',hears(young)?game:s.sapling)
        if(walk('Mullai',gardenWalk,(phase-48)/9,true)) return
      }
      if(step<=5) {
        const reply=step===3 && t<4.5
        if(hears(s.mullai,.23) || reply) return show(s.mullai,reply && t<.42?'look':'whistle',reply?s.nest:game)
        const looking=step===2 || step===3 || distance(s.mullai,game)<4
        return show(s.mullai,looking?'look':'work',looking?game:tree,.84)
      }
      if(step<=20) {
        if(step===6 && walk('Mullai',tend,age/6)) return
        if(step===17 && walk('Mullai',uphill,age/15)) return
        if(step===17) return show(cottage,'kneel',s.sapling)
        if(step===18 && walk('Mullai',returnToTree,age/12,true))return
        if(step===18) return show(roots,'look',s.nest)
        if(step===19 && age<3) return show(roots,'open',tree,.5)
        if(step===19 && walk('Mullai',touch,(age-3)/3.5)) return
        if(hears(inlet,.2))return show(inlet,'whistle',game)
        return show(inlet,step===20?'look':'work',step===20?game:westWheel)
      }
      if(step===21) {
        if(cinematic?.id==='bank')return show(lookout,t<3?'point':t>6.7 && t<8.25?'whistle':'look',t<3?boat.root.position:s.nest)
        if(f.bank)return show(lookout,'look',game)
        if(age<.5) return show(inlet,'look',game)
        if(walk('Mullai',bank,(age-.5)/4.7))return
        return show(lookout,'point',boat.root.position)
      }
      if(step===22) {
        // The cut to the red leaf bridges the walk back to the wheel.
        if(t<3.65)return show(inlet,t<2.32?'look':'whistle',s.nest)
        if(t<(f.salvaged?10:6.6))return show(inlet,'open',westWheel)
        return show(inlet,'look',s.nest)
      }
      if(step===23) {
        if(walk('Mullai',uphill,age/10))return
        return show(cottage,'look',s.nest)
      }
      if(step===24 && t<7.35) return show(cottage,'look',s.nest)
      if(step===24 && walk('Mullai',plant,(t-7.35)/2.4)) return
      if(step===24){
        if(t<10.15 || !cinematic && !f.activity)return show(young,'look',game)
        return show(young,f.salvaged?'steady':'offer',s.sapling,Math.min(1,(t-10.15)/1.65))
      }
      const answer=step===26 && ((t>=9.45 && t<12.5) || (!cinematic && hears(young,.24)))
      if(answer)return show(young,t<.48?'look':'whistle',t<4.5?s.sapling:game)
      if(step===26 && distance(young,game)>6) return show(young,'work',s.sapling,.68)
      show(young,'look',game)
    }

    function dev() {
      const show=(...args)=>place('Dev',...args)
      if(step<10) {
        if(hears(baskets))return show(baskets,'wave',game)
        return show(baskets,'work',s.steps,.79)
      }
      if(step===10 || step===11) {
        if(step===10 && age<.85)return show(baskets,'wave',game)
        if(step===10 && walk('Dev',approach,(age-.85)/2.4))return
        return show(mark,step===10?'look':'kneel',step===10?game:line)
      }
      if(step===15 && f.relay && t<2)return show(bell,'open',s.dev)
      if(step===12) {
        if(t<.55)return show(mark,'kneel',line)
        if(t<.8)return show(mark,'look',game)
        if(walk('Dev',tower,(t-.8)/1.75))return
        if(t<4.3)return show(bell,'open',s.dev)
        return show(bell,cinematic?.id==='bell' && t>=6.6?'heart':'look',s.ferry)
      }
      if(step===13 || step===15 && f.relay){
        const t=age+(step===13?4.3:2.3)
        if(walk('Dev',eastBank,(t-4.3)/8.5))return
        if(t<34) {
          const u=(t-12.8)/21.2
          const pos=offset(s.dev,-5.4+41.1*u,-15.3-2.4*u,1.1+.15625*u+15.2*u*(1-u))
          return show(pos,'walk',1.629)
        }
      }
      if(step>=24) {
        if(hears(mark,.2))return show(mark,'wave',game)
        return show(mark,time%11<7?'kneel':'work',line)
      }
      if(cinematic?.id==='gate' && t>=14)return show(winch,'heart',boat.root.position)
      if(step===22 && t>=3.6 && t<(f.salvaged?10:6.6))return show(winch,'open',eastWheel)
      if(step>=22 && (step===23 || t>=6.6))return show(winch,'look',boat.root.position)
      show(winch,step===21?'look':'work',step===21?actors.Mullai.position:eastWheel)
    }

    function farmers() {
      for(const [i,w] of workers.entries()) {
        if(step<14) place(w.name,w.start,'work',i?-.91:1.85,.76)
        else if(step>=23 && f.salvaged){
          place(w.name,w.end,'look',high)
        } else if(cinematic?.id==='crossing' || step===23){
          const seat=boat.seats[i+1].getWorldPosition(seats[i+1])
          place(w.name,seat,'sit',boat.root.rotation.y,1,true)
        } else if(step>=24) {
          const repair=offset(shore,i?1.62:-1.62,-2.22,1.63)
          place(w.name,repair,(time+5*i)%12<6?'kneel':'work',boat.root.position)
        } else {
          if(step===14 && i===0 && age<1.2) {
            place(w.name,w.start,'look',s.ridge)
            continue
          }
          if(step===14 && i===1 && age>=7.47) {
            place(w.name,w.leave(.83),'look',high)
            continue
          }
          if(step===14 && walk(w.name,w.leave,i===0?(age-1.2)/7:age/9))continue
          if(step===15 && i===1 && walk(w.name,w.leave,.83+.17*t/1.75))continue
          place(w.name,w.end,step===15 && t<2?'wave':'look',s.field)
        }
      }
      if(cinematic?.id==='duet'){
        const spot=offset(s.mullai,1.54,2.16)
        return place('Ravi',spot,t<4.65?'look':'wave',offset(s.mullai,1.95,1.4))
      }
      if(cinematic?.id==='bank')return place('Ravi',high,t>4.72 && t<6.32?'wave':'look',s.ferry)
      if(cinematic?.id==='crossing'){
        const seat=boat.seats[3].getWorldPosition(seats[3])
        if(t<4.85)return place('Ravi',seat,t<2.5?'sit':'wave',shore,1,true)
        const u=clamp((t-4.85)/1.84)
        const end=offset(shore,-.38,-.98,1.63)
        const pos=offset(seat,(end.x-seat.x)*u,(end.z-seat.z)*u,
          seat.y+(end.floor-seat.y)*u+.32*Math.sin(Math.PI*u))
        return place('Ravi',pos,u<1?'walk':'embrace',offset(shore,-.38,-1.4))
      }
      if(!f.salvaged && step===23)return place('Ravi',offset(shore,-.38,-.98,1.63),'embrace',offset(shore,-.38,-1.4))
      if(cinematic?.id==='ending' && f.salvaged){
        return place('Ravi',high,cinematic.answered && t<7.55?(cinematic.silent?'heart':'wave'):'look',t<4.4?workers[0].end:s.sapling)
      }
      if(step<=12) {
        const tip=hears(paddy,.14) || (f.perched && distance(game,paddy)<4)
        place('Ravi',paddy,tip?'wave':'work',tip?game:s.field)
      } else if(step===13) {
        if(t<.75)return place('Ravi',paddy,'wave',game)
        if(!walk('Ravi',bund,(age-.75)/7.7)) place('Ravi',breach,'look',s.field)
      } else if(step===14) {
        if(t<.6)return place('Ravi',breach,'point',high)
        if(!walk('Ravi',escape,(age-.6)/8))place('Ravi',high,'point',s.field)
      } else if(step>=24 && !f.salvaged){
        const home=offset(s.sapling,.1,2.38)
        place('Ravi',home,t>=4.45 && t<6.45 || hears(home)?'wave':'look',offset(s.sapling,.36,1.65))
      } else {
        const tip=(step===15 && t>=1.6 && t<4.2) || hears(high)
        place('Ravi',high,tip?'wave':step===15 && t<1.6?'point':'look',tip?game:step>=24?workers[0].end:s.field)
      }
    }

    function palace() {
      const cycle=time%23
      if(cycle<3.6 && walk('Leela',flowerWalk,cycle/3.6))return
      if(cycle>=12 && walk('Leela',flowerWalk,(cycle-12)/3.6,true))return
      const pos=flowerWalk(cycle<12?1:0)
      const shoo=hears(pos) || distance(pos,game)<2.8
      place('Leela',pos,shoo?'wave':'kneel',shoo?game:seedlings,.83)
    }

    function village() {
      boat.root.getWorldDirection(bow)
      const yaw=Math.atan2(bow.x,bow.z)
      function ride(i,action,turn=0) {
        const spot=boat.seats[i].getWorldPosition(seats[i])
        place(passengers[i],spot,action,yaw+turn,1,true)
      }
      if(cinematic?.id==='launch' && t<1.48)ride(0,'heart')
      else if(step===26 && !f.salvaged && !cinematic)ride(0,'row')
      else if(step>=24) {
        const haul=offset(shore,1.53,-.6,1.63)
        place('Tara',haul,hears(haul)?'wave':f.salvaged?'work':'open',hears(haul)?game:boat.root.position)
      } else if(cinematic?.id==='brace' || (step===21 && ['loosen','signal'].includes(f.bank)) || (step===22 && f.salvaged && t<=8))ride(0,'steady')
      else if(cinematic?.id==='gate' && t>=12)ride(0,'heart')
      else if(f.salvaged && step===22 && t<10)ride(0,'hesitate')
      else if(f.salvaged && (step===22 && t>8 || step===23))ride(0,'wave')
      else ride(0,hears(boat.root.position,.12,1.1)?'wave':'row')

      if(step<15 || step>=24) {
        const offer=hears(shore) || distance(shore,game)<3
        place('Balu',offset(shore,0,-.55,1.63),offer?'kneel':'work',offer?game:s.ferry,.84)
        const veranda=lac(1.3,2.31)
        place('Asha',veranda,hears(veranda)?'wave':'idle',hears(veranda)?game:3.1)
      } else if(step===17 && (!cinematic || cinematic.cleared && t>=3.25)){
        ride(1,'sit')
        ride(2,'sit')
      } else if(step<18) {
        const helping=step===15 || step===16 && t<1.45
        place('Balu',baluRoof,helping?'open':'wave',helping?ashaRoof:game)
        place('Asha',ashaRoof,helping?'kneel':step===17?'wave':'look',helping?baluRoof:game)
      } else if(step===18 && t<5.55) {
        for(const i of [1,2]){
          const u=clamp((t-2.32-(2-i)*.64)/1.39)
          if(!u){ride(i,'sit');continue}
          const start=boat.seats[i].getWorldPosition(seats[i])
          const end=offset(firstJetty,i===1?.34:-.33,-.08,1.64)
          const pos=offset(start,(end.x-start.x)*u,(end.z-start.z)*u,
            start.y+(end.floor-start.y)*u+.37*Math.sin(Math.PI*u))
          place(passengers[i],pos,u<1?'walk':i===2?'steady':'hesitate',u<1?end:offset(firstJetty,i===1?-.33:.34,-.08))
        }
      } else {
        place('Balu',offset(firstJetty,.34,-.08,1.64),'wave',boat.root.position)
        place('Asha',offset(firstJetty,-.33,-.08,1.64),'look',boat.root.position)
      }

      const warning=step>=15 && step<24
      const waiting=warning && step<20
      if(step>=20 && step<24) {
        const welcome=offset(shore,1.05,-1.62,1.63)
        place('Uma',welcome,step===23?'open':'wave',step===23?shore:boat.root.position)
      } else {
        place('Uma',loom,waiting?'point':hears(loom)?'wave':'work',waiting?s.launch:hears(loom)?game:0)
      }
      for(let i=0;i<2;i++) {
        const name=passengers[i+3]
        if(cinematic?.id==='duet' || step>=24){
          if(cinematic?.id==='duet' && t>=4.65){
            const spot=offset(s.mullai,1.15+i*.8,1.4)
            place(name,spot,i===0 && t>=6.2?'salute':'look',offset(s.mullai,1.54,2.16))
            continue
          }
          const singing=cinematic?.id==='duet' || cinematic?.id==='ending' ? t-1.8 : f.callAge-.18
          const spot=cinematic?.id==='duet'?offset(s.mullai,1.15+i*.8,1.4):offset(s.sapling,-.4+i*.76,1.65)
          if(cinematic?.id==='fall' && t>=9.75 && t<12.15){
            place(name,spot,'steady',s.sapling)
            continue
          }
          if(cinematic?.id==='ending' && t>=(f.salvaged?7.5:6.65) && t<9.45){
            const wait=f.salvaged && i===1 && t<8.65
            place(name,spot,wait?'hesitate':cinematic.silent?'heart':'salute',wait?offset(spot,-.8,0):f.salvaged?high:s.sapling)
            continue
          }
          if(cinematic?.id==='ending' && !i && t>=2.94){
            place(name,spot,'look',offset(spot,.76,0))
            continue
          }
          place(name,spot,singing>i*.68 && singing<i*.68+1.1?'whistle':'look',cinematic?.id==='duet'?s.nest:s.sapling)
        } else if(waiting) {
          if(f.question!=null && !i){
            place(name,porch[i],f.question<.65?'whistle':'look',game)
            continue
          }
          if(cinematic?.id==='rescue' && t>=5.55){
            place(name,porch[i],t>6+i*.68 && t<7.45+i*.68?'whistle':'wave',offset(porch[i],-.8,-3.2))
            continue
          }
          const signal=step>=18 || hears(porch[i])
          place(name,porch[i],signal?'wave':'look',signal?game:porch[1-i])
        } else if(step===22 && t>=10){
          const start=boat.seats[i+3].getWorldPosition(seats[i+3])
          const u=clamp((t-10-i*.42)/1.55)
          const landing=offset(shore,i-.9,-1.4,1.63)
          const pos=offset(start,(landing.x-start.x)*u,(landing.z-start.z)*u,
            start.y+(landing.floor-start.y)*u+.47*Math.sin(Math.PI*u))
          place(name,pos,u<1?'walk':'wave',u<1?landing:boat.root.position)
        } else if(warning && step<23) {
          ride(i+3,'sit',i?.09:-.09)
        } else if(step===23) {
          const close=!f.salvaged && (cinematic?.id!=='crossing' || t>6.42)
          const tuck=close?clamp((t-6.42)*2):0
          place(name,offset(shore,i-.9+(i?-.21:.21)*tuck,-1.4,1.63),close?'steady':'wave',f.salvaged?boat.root.position:actors.Ravi.position)
        } else {
          const u=.5+.5*Math.sin(time*.69+i*.38)
          const spot=offset(play(u),i*.4,-i*.98)
          const sing=hears(spot,.18+i*.92,1.14) ||
            distance(spot,game)<10 && (time+10-i*1.15)%10<1.26
          const moving=Math.abs(Math.cos(time*.69+i*.38))>.3
          place(name,spot,sing?'whistle':moving?'walk':'idle',
            sing?game:moving?heading(spot,offset(play(.5+.5*Math.sin((time+.1)*.69+i*.38)),i*.4,-i*.98)):loom)
        }
      }
    }

    if(f.walking)actors.Mullai.visible=false
    else mullai()
    dev()
    farmers()
    palace()
    village()
    shade.end()
  }
  return {actors,update,ready,failures}
}
