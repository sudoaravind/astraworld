import { Group } from '../vendor/three.js'
import { bough } from './wood.mjs'
import { masonry } from './build.mjs'
import { west, north, scale } from './plan.mjs'

// Keep most of each tree in one family of values. The pale keys are for
// individual shoots facing the light above the northwest bank.
const rose  = [0x292343,0x632959,0xa7366c,0xe35186,0xff76a1,0xff9dbc,0xffc2d1,0xffebd5]
const flame = [0x302039,0x77253e,0xb63036,0xe9422a,0xff602c,0xff8242,0xffaf63,0xffdf91]
const apricot = [0x36223c,0x803247,0xc54843,0xf36641,0xff8a48,0xffab60,0xffcd87,0xffedb0]
const ivory = [0x193244,0x385766,0x78908a,0xb1bca8,0xe2dfbe,0xfff0ce,0xfffade,0xfffef6]
const gold  = [0x502633,0x94402a,0xc7661e,0xed8d0a,0xffb509,0xffd72a,0xffec6d,0xfff6ae]
const leaf  = [0x101e34,0x103447,0x115450,0x29795a,0x6b9d43,0xa8c349,0xded655,0xffe683]
const bark  = [0x294056,0x392c41,0x523244,0x70403e,0x8e4d39,0xb46b40,0xe49147,0xffcc79]
const {sin,cos,PI}=Math
const shade=(inks,t)=>inks[Math.max(0,Math.min(7,Math.round(t)))]

// Stations are fractions of the tree's size on all three axes. Rotate the
// section along the limb, keeping the grain continuous through the elbows.
const ray=(a,r,h=0)=>[r*cos(a),h,r*sin(a)]
const move=([x,h,z],a,r,y)=>[x+r*cos(a),h+y,z+r*sin(a)]

export const inletTree='Queen’s Garden · inlet rose'

export default function flowering(group, material, height) {
  const trunks=masonry(group,material)
  const crowns=masonry(group,material)

  function tree(u,v,size,ink,lean,rank,wood=trunks,paint=crowns) {
    let seed=u*1024+v
    const pick=(a,b)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const base=height(west(u),north(v))
    const width=size/scale
    const at=([x,y,z])=>[u+width*x,base+size*y,v+width*z]
    const stroke=(tile,p,q,[x,y,z],palette,dark,light,bow)=>
      paint.brush(tile,at(p),at(q),[width*x,size*y,width*z],
        shade(palette,dark),shade(palette,light),bow*size)

    function limb(path,radii,n,batch=wood) {
      const main=path.length>5
      const phase=lean+path[0][1]*6
      const sizes=radii.map(r=>size*r)
      // Keep the crown sequence independent of the tessellation.
      for(let i=0;i<n;i++)pick(.85,1.12)
      bough(batch,path.map(at),sizes,main?14:n+2,main?3:2,phase,bark,main?.64:0)
    }

    // Pull the whole tuft along its bough. The green skirt hangs downhill
    // from the light, leaving a cool seam between the flowering tiers.
    function fan(tip,heading,r,exposure) {
      const green=ink===leaf || (exposure<3.6 && pick(0,1)<.48)
      const color=green ? leaf : ink===flame && exposure>4.65 ? apricot : ink
      const rise=ink===flame ? .68 : ink===ivory ? 1.08 : 1
      const sweep=heading+.48*sin(heading+lean+tip[1]*7)
      const shoulder=move(tip,sweep,.21*r,.06*r)
      const skirt=move(tip,.89,.17*r,-.09*r)
      const sides=rank ? 5 : 4
      for(let i=0;i<sides;i++){
        const a=heading+2*PI*i/sides+pick(-.32,.32)
        const sun=-.63*cos(a)-.78*sin(a)
        const lit=exposure+1.18*sun+pick(-.36,.38)
        const axis=a+PI/2
        const low=move(tip,a,-.32*r,.08*r)
        const edge=move(skirt,a,pick(.99,1.37)*r,pick(-.58,-.14)*r)
        const shadow=.48*lit
        stroke(Math.floor(pick(0,4)),low,edge,ray(axis,1.01*r,pick(-.39,.39)*r),
          leaf,shadow-1.95,shadow+.62,.25*r)

        const start=move(tip,axis,pick(-.23,.23)*r,-.23*r)
        const crest=move(shoulder,a,pick(.94,1.42)*r,r*rise*(pick(.16,.86)+.17*sun))
        const tile=green ? 0 : 4
        stroke(tile+Math.floor(pick(0,4)),start,crest,ray(axis,.89*r,pick(-.48,.48)*r),
          color,lit-2.55,lit+.54,.39*r*rise)
        if(i%2===0){
          const q=move(crest,a,-r*.58,-r*.06)
          const az=a+.51*sin(sweep-a)+pick(-.49,.49)
          const end=move(q,az,.79*r,(ink===gold ? -1.11 : pick(.14,.54))*r)
          const spray=(green ? 8 : 10)+(i===2 ? 1 : 0)
          stroke(spray,q,end,ray(az+PI/2,.38*r,.14*r),color,lit-.99,lit+.85,0)
          const fleck=move(end,az+.76,.24*r,.09*r)
          stroke(spray+4,q,fleck,ray(az+1.37,.39*r,-.18*r),color,lit+.24,lit+1.93,0)
          if(rank && color!==gold){
            stroke(i===2?spray+4:spray,shoulder,end,ray(axis,.46*r,-.18*r),color,lit-1.85,lit+.42,0)
          }
          if(color===gold){
            const drop=move(end,az,.11*r,-.41*r)
            stroke(15,crest,drop,ray(axis,.29*r,.07*r),gold,lit-1,lit+1.3,0)
          }
        }else{
          const p=move(edge,a,-.48*r,.18*r)
          const end=move(p,a-.65,.71*r,-.38*r)
          stroke(i===1?8:9,p,end,ray(axis,.47*r,-.27*r),leaf,shadow,shadow+2,0)
          stroke(12,p,edge,ray(axis,.41*r,.27*r),leaf,shadow-.5,shadow+1.7,0)
          if(!green){
            const q=move(crest,a,-.52*r,-.12*r)
            const spill=move(edge,a,.12*r,.08*r)
            stroke(11,q,spill,ray(axis,.58*r,.18*r),color,lit-.52,lit-1.83,0)
          }
        }
      }
      // Broad underpainting, then shorter parallel strokes across its sunlit lip.
      for(let i=0;i<2+rank;i++){
        const a=sweep+(i===0 ? 1.36 : 0)+pick(-.33,.33)
        const h=r*rise*(pick(.36,.61)+.13*i)
        const centre=move(shoulder,.89,(.24-.25*i)*r,0)
        const p=move(centre,a,(-1.03+.16*i)*r,h*.46)
        const q=move(centre,a,(1.21-.12*i)*r,h)
        const lit=exposure-.81+.49*i+pick(-.27,.42)
        stroke((green?0:4)+i,p,q,ray(a+PI/2,(.92-.16*i)*r,pick(-.31,.31)*r),
          color,lit-1.32,lit+.94,.4*r*rise)
      }
    }

    const knee=move([0,0,0],lean+.35,sin(u)*.045,.13)
    const fork=move(knee,lean-.43,pick(.026,.085),.115+.026*cos(v))
    const bend=move(fork,lean+.6,.072,.102)
    const neck=move(bend,lean-1.2,.058,.105)
    const twist=move(neck,lean+2.58,.088,.14)
    const crest=move(twist,lean-.51,.082,pick(.14,.22))
    limb([[0,-.064,0],[0,.025,0],knee,fork,bend,neck,twist,crest],
      [.106,.073,.052,.047,.037,.026,.017,.006],6+rank)

    for(let i=0;i<3+rank;i++){
      const a=lean+2*PI*i/(3+rank)+pick(-.26,.26)
      const toe=ray(a,pick(.132,.216))
      const [x,,z]=at(toe)
      toe[1]=(height(west(x),north(z))-base-.12)/size
      const root=ray(a-.24,.073,.022)
      limb([knee,root,toe],[.024,.032,.009],4)
      for(let j=-1;j<=1;j++){
        const tip=move(root,a+j,.047,.046-.01*j)
        stroke(j===0?2:9,root,tip,ray(a+1.57+j,.045,.012),leaf,1,4+j,0)
        if(ink!==leaf && j===0)stroke(15,tip,toe,ray(a+1.3,.038,.012),ink,4,6,0)
      }
    }
    const spread=ink===flame ? 1.23 : ink===leaf ? .87 : 1
    const breadth=spread*pick(.177,.211)
    const top=ink===leaf ? 4.1 : pick(4.67,5.54)
    fan(crest,lean,breadth,top)
    function spur(from,a,r,h,power) {
      const end=move(from,a,r,h)
      const elbow=move(from,a+pick(-.52,.52),r*.6,h*.34)
      limb([from,elbow,end],[.015,.009,.003],4,paint)
      fan(end,a,breadth*pick(.72,.96),power)
    }
    spur(twist,lean+2.72,.29*spread,.14,top-.66)
    if(rank)spur(neck,lean-1.63,.26,.18,top-1.31)

    // A long low branch doubles back below the leader. The opposing arms
    // climb at different rates, leaving an open fork above the saddle.
    for(let i=0;i<(rank?4:3);i++){
      const a=lean+[3.23,-.28,1.48,-1.74][i]+pick(-.25,.25)
      const anchor=[fork,bend,knee,neck][i]
      const reach=spread*[.59,.39,.43,.4][i]*pick(.88,1.12)
      const h=[.49,.635,.59,.7][i]+pick(-.056,.071)-anchor[1]
      const kink=sin(v+i*3.72)
      const first=move(anchor,a+.32*kink,.22*reach,(.39+.12*kink)*h)
      const elbow=move(anchor,a-.18*kink,.53*reach,.54*h)
      const wrist=move(anchor,a-.16,.81*reach,(.78-.13*kink)*h)
      const end=move(anchor,a,reach,h)
      limb([anchor,first,elbow,wrist,end],[.028,.021,.016,.011,.004],4+rank)
      const light=top-.83-.61*cos(a)-.51*sin(a)+pick(-.72,.72)
      fan(end,a,breadth,light)
      // Trailing shoots put small, legible blossoms at flight height.
      for(let j=0;j<3;j++){
        const az=a-1.4+j*.62
        const sprig=move(wrist,az,.105+.04*kink,.044-j*.046)
        stroke(8,wrist,sprig,ray(az+PI/2,.044,.031),leaf,1,3+j,0)
        if(ink!==leaf)stroke(14,wrist,sprig,ray(az+1.14,.068,-.023),ink,3,6,0)
      }
      if(rank || i!==2)spur(elbow,a+.93,.24*spread,h*.53+.04,light+.32)
      if(rank===2)spur(wrist,a-1.12,.19*spread,pick(-.02,.1),light-.97)
    }
  }

  function finish(area) {
    trunks.finish('Queen’s Garden · '+area+' branches')
    crowns.finish('Queen’s Garden · '+area+' crowns',false)
  }

  // Keep Kadali's two openings clear between the landing and the stream.
  tree(493,481,8.2,rose,2.9,1)
  tree(554,384,7.8,leaf,.45,0)
  tree(602,375,10.9,rose,2.8,1)
  // Keep this tree's spray cells out of the static planting. The three
  // broad meshes still go through the grove's usual light and shadow pass.
  const shoots=new Group()
  shoots.userData.simplePlanting=group.userData.simplePlanting
  const stem=masonry(group,material), crown=masonry(shoots,material)
  tree(660,371,15.1,rose,2.97,2,stem,crown)
  const trunk=stem.finish(inletTree)
  crown.finish(inletTree+' crown',false)
  group.add(...shoots.children)
  shoots.name=inletTree+' shoots'
  trunk.add(shoots)
  // Keep a hand's breadth of worn path clear below the fallen twig.
  const litter=group.userData.fallen ||= []
  litter.push([west(630),north(376),.25])
  tree(614,470,6.6,leaf,1.93,0)
  tree(549,551,11.5,ivory,-2.9,2)
  tree(592,530,6.5,leaf,.2,0)
  tree(651,593,5.3,ivory,-.38,0)
  finish('western grove')

  tree(721,381,10.2,flame,.65,1)
  tree(777,378,12.6,flame,-.12,2)
  tree(803,441,14.5,flame,2.84,2)
  tree(892,381,13.2,ivory,.1,2)
  tree(915,436,7.1,leaf,2.76,0)
  tree(989,480,13.4,gold,5.24,2)
  tree(951,393,7,rose,-.28,0)
  tree(853,472,6.8,leaf,.55,0)
  finish('pavilion walk')

  tree(1030,590,10.4,flame,.35,1)
  tree(986,633,6.4,rose,-.8,0)
  tree(730,627,6.8,rose,.25,0)
  tree(888,663,5.7,ivory,.21,0)
  finish('south bank')
}
