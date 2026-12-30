import { bedSurfaces } from './parterres.mjs'
import { west, north, scale } from './plan.mjs'

const { sin, cos, PI } = Math
const turn = 2*PI
// The overhead light points northwest on the painted plan.
const sunAngle = .89
const exposure = a=>.5-.5*cos(a-sunAngle)
const leaves = [
  [0x103d42,0x247866,0x62af69,0xbde581],
  [0x123e37,0x397837,0x91bb36,0xe2e967],
  [0x104640,0x2c8550,0x79be46,0xc7e96b],
  [0x22473b,0x628b31,0xb1ca37,0xffed83],
]
const rose   = [0x88205a,0xdc226c,0xff5098,0xff96bf,0xffecdc]
const blush  = [0xab2468,0xee4985,0xff82b3,0xffbfd1,0xfff7df]
const peach  = [0xa92a4d,0xe94e52,0xff8c65,0xffc68d,0xffefba]
const ivory  = [0xbc637f,0xea9f9d,0xffd5b6,0xffebc9,0xfffbe5]

function mix(a,b,t) {
  const channel=s=>Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

export default function lotus(group, material, height) {
  const {gradient,finish:flush}=bedSurfaces(group,material)
  const crowns=[]
  const pads=group.userData.lotusPads=[]
  function patch(...points) {
    gradient(points.map(p=>p[3]),...points)
  }
  let seed = 38127
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)
  const range = (a,b) => a+(b-a)*random()
  const pick = colors => colors[Math.floor(random()*colors.length)]
  const soil = (x,z) => height(west(x),north(z))
  const water = (x,z) => soil(x,z)===0

  // Each rib rises from a dimple, then opens into a scallop. Turn the
  // rim back under the leaf to meet the water, even on the lifted side.
  function pad(x,z,r) {
    // Let adjacent leaves overlap at the lip. A band of sunlight runs
    // across each raft, with the smaller pads tucked into its shadow.
    const sun=.51+.29*sin(.11*x+.16*z)+.19*cos(.24*x-.089*z)
    r*=z<250 ? .96+.13*sin(x*7.1+z*3.7) : 1.16
    pads.push({x:west(x),z:north(z),radius:r*scale})
    const [dark,green,light,vein]=pick(leaves)
    const start=random()*turn, phase=random()*turn
    const gap=random()<.64 ? range(.16,.36) : 0
    const rise=r*scale*range(.09,.18), h=range(.009,.026)
    const face=mix(green,light,.16+.64*sun+.05*r)
    const center=[x,h,z,mix(dark,green,.42)]
    const n=r<2.16 ? 5 : r<2.86 ? 6 : 7
    function point(i,d,rib=false) {
      const a=start+(turn-gap)*i/n
      const notch=gap ? .17*Math.exp(-6*Math.min(i,n-i)) : 0
      const edge=d*r*(.94+.059*sin(2*a+phase)+.024*cos(5*a+start)-notch)
      const fold=.76+.44*cos(a+phase)+.17*sin(3*a+start)-.045*cos(turn*i)
      const side=exposure(a)
      const wash=mix(green,face,.44+.52*side)
      const color=rib ? mix(wash,vein,.23+.32*side) :
        d===1 ? mix(face,vein,side*(.23+.47*sun)) : wash
      const y=h+rise*(d*d*fold+(rib ? .08 : 0))
      return [x+cos(a)*edge,y,z+sin(a)*edge,color]
    }
    const ribs=[],rim=[],back=[],foot=[]
    for(let i=0;i<=n;i++){
      const t=.52+.05*sin(3*i+phase)
      ribs.push(point(i,t,true))
      if(i<n)ribs.push(point(i+.5,.57))
      const [u,,v]=point(i,.69)
      foot.push([u,-.008,v,dark])
    }
    for(let i=0;i<=4*n;i++){
      const p=point(i/4,1)
      rim.push(p)
      // Separate normals keep the bright rim sharp against the underside.
      back.push([p[0],p[1],p[2],mix(dark,green,.66)])
    }
    if(!gap) {
      for(const row of [ribs,rim,back,foot])row[row.length-1]=row[0]
    }else{
      // Keep the cut perpendicular to the cup. Sharing its corners with
      // both skins would turn the lighting inside out across this sliver.
      for(const i of [0,n]){
        const cut=[[x,-.008,z,dark],center.slice(),ribs[2*i].slice(),rim[4*i].slice()]
        patch(foot[i].slice(),...(i ? cut.reverse() : cut))
      }
    }
    for(let i=0;i<n;i++){
      const [l,m,right]=ribs.slice(2*i,2*i+3)
      const [a,b,c,d,e]=rim.slice(4*i,4*i+5)
      patch(center,right,m,l)
      patch(b,a,l,m)
      // A tapered flick of lemon along the sunward scallops.
      if(exposure(start+(turn-gap)*(i+.5)/n)+.34*sun>1){
        const lip=point(i+.5,.9)
        lip[3]=mix(face,vein,.38)
        c[3]=0xfff7a8
        patch(m,d,lip,b)
        patch(lip,d,c,b)
      }else patch(m,d,c,b)
      patch(d,m,right,e)
      const [p,q,s,t,u]=back.slice(4*i,4*i+5)
      patch(foot[i],p,q,s,foot[i+1])
      patch(foot[i+1],s,t,u)
    }
  }

  // Sweep consecutive contours. Single points cap the two ends
  // without leaving a seam of collapsed quads at the poles.
  function loft(rows,closed=true) {
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1], b=rows[i]
      const n=Math.max(a.length,b.length)
      for(let j=0;j<(closed ? n : n-1);j++) {
        const k=(j+1)%n
        if(a.length===1)patch(a[0],b[k],b[j])
        else if(b.length===1)patch(a[j],a[k],b[0])
        else patch(a[j],a[k],b[k],b[j])
      }
    }
  }

  const ring=(n,at)=>Array.from({length:n},(_,i)=>at(-turn*i/n,i))

  function stalk(x,z,h,w) {
    const a=turn*random(), lean=h*range(.48,1.21)
    const profile=[[0,1.03,0x1f5641],[.34,.83,0x467840],[.63,.76,0x709439],
      [.87,.79,0x87a341],[1,1.58,0x9fa843]]
    loft(profile.map(([t,r,color])=>{
      const offset=lean*(1-t)*cos(t*2.52)
      // Sink the flared lip into the flower's curved underside.
      const y=h*t+(t===1 ? .01 : 0)
      return ring(6,b=>[x+offset*cos(a)+w*r*cos(b),y,z+offset*sin(a)+w*r*sin(b),color])
    }))
  }

  function bud(x,z,colors) {
    const h=range(.35,.79), r=range(.53,.84), sway=turn*random()
    stalk(x,z,h,.096)
    const at=(a,d,t,color)=>[x+r*(d*cos(a)+t*.38*cos(sway)),h+t*r*.73,
      z+r*(d*sin(a)+t*.38*sin(sway)),color]
    const profile=[[.1,.69,0x91a041],[.28,.98,colors[0]],[.46,.97,colors[1]],
      [.67,.69,colors[2]],[.86,.28,colors[3]]]
    const rows=profile.map(([t,d,color])=>ring(15,(a,i)=>{
      const seam=i%3===0
      const edge=seam ? mix(color,colors[0],.42) : mix(color,colors[4],.46*t*exposure(a))
      return at(a+.42*t,d*(seam ? .95 : 1),t,edge)
    }))
    loft([[at(0,0,-.032,0x5a753f)],...rows,[at(0,0,1,colors[4])]])
  }

  function flower(x,z,r,colors) {
    const h=range(.19,.48), phase=random()*turn, open=range(.91,1.23)
    r=1.08*r+.67
    const at=(a,d,t,color)=>[x+r*d*cos(a),h+t*r*scale,z+r*d*sin(a),color]
    stalk(x,z,h,.132)
    // Roll the outer petals back over the water. The inner cup turns
    // towards the pollen, leaving a narrow pale edge against the rose.
    function whorl(n,spread,width,rise,offset,steps,inner=false) {
      const section=inner ? [-1,0,1] : [-1,-.18,.53,1]
      for(let i=0;i<n;i++){
        const a=phase+offset+i*turn/n+(inner ? 0 : range(-.056,.056))
        const l=spread*(inner ? 1 : range(.91,1.09)), w=width*(inner ? 1 : range(.92,1.08))
        const lift=rise*open*(inner ? .95+.09*sin(3*a) : range(.85,1.15))
        const sweep=inner ? .046 : range(-.11,.11)
        const sun=exposure(a), rim=sin(a-sunAngle)>0 ? 1 : -1
        const rows=[]
        for(let j=0;j<=steps;j++){
          const t=.5-.5*cos(PI*j/steps)
          const swell=sin(PI*t)**.74*(.74+.64*t)
          const index=Math.min(3,Math.floor(4*t))
          const tone=mix(colors[index],colors[index+1],4*t-index)
          const cross=j===0 || j===steps ? [0] : section
          rows.push(cross.map(s=>{
            const cup=.096*swell*s*s
            const d=.012+l*.988*t-cup*lift+(inner ? .093*swell : 0)
            const side=s*w*swell+t*t*sweep
            const y=lift*(.19*t+1.38*t*t-.57*t**5)+cup*l+.036*swell*s
              -.16*l*t**5*(1-rise)
            const fold=mix(tone,colors[0],(.08+.38*s*s+.19*(1-sun))*swell)
            const color=s===rim ? mix(fold,colors[4],t*(.38+.56*sun)) :
              mix(fold,colors[4],.25*sun*swell)
            return [x+r*(cos(a)*d-sin(a)*side),h+r*scale*y,z+r*(sin(a)*d+cos(a)*side),color]
          }))
        }
        loft(rows,false)
      }
    }
    whorl(7,1,.35,.31,0,6)
    whorl(6,.76,.29,.59,.49,6)
    whorl(5,.42,.205,.71,.13,5,true)
    loft([[at(0,0,-.027,0xb65028)],ring(11,a=>at(a,.105,.16,0xf28b20)),
      ring(11,a=>at(a,.151,.375,0xffcb1b)),[at(0,0,.408,0xffed68)]])
    for(let i=0;i<10;i++){
      const a=phase+turn*i/10,top=range(.44,.55)
      const tip=(b,d,t,radius,color)=>{
        const p=at(a,d,t,color)
        p[0]+=radius*r*cos(b)
        p[2]+=radius*r*sin(b)
        return p
      }
      // Start inside the seed head, between the corners of its lower ring.
      loft([[at(a,.064,.103,0xe56718)],ring(3,b=>tip(b+a,.19,top-.101,.022,0xff9311)),
        ring(3,b=>tip(b+a,.212,top-.043,.052,0xffde21)),[at(a,.217,top,0xfff8a3)]])
    }
  }

  function rushes(x,z) {
    if(!water(x,z))return
    const size=range(.43,.74)
    for(let i=0;i<9;i++){
      const a=random()*turn, h=range(.68,1.27)*size, reach=range(.9,3.7)*size
      const u=x+range(-.76,.76), v=z+range(-.76,.76)
      const y=soil(u,v), c=cos(a), s=sin(a)
      // As the blade arches outwards, its folded spine turns from
      // vertical to horizontal and one margin drops into shade.
      function section(t,w) {
        const lean=2*t*reach*scale, rise=h*1.76*cos(t*1.76)
        const depth=.64*w/Math.hypot(lean,rise)
        return (w ? [-1,0,1] : [0]).map(side=>{
          const d=t*t*reach-(side ? 0 : depth*rise)
          const lift=side ? side*w*.09*s : depth*lean*scale
          const color=mix(0x31603d,0xbfc84b,t*(side===0 ? 1 : .82+.13*side*c))
          return [u+d*c-side*w*s,y+h*sin(t*1.76)+lift-.035*(1-t),v+d*s+side*w*c,color]
        })
      }
      loft([section(0,.13),section(.35,.17),section(.72,.105),section(1,0)],false)
    }
  }

  // Follow the painted banks in loose, curved drifts. Reserve the
  // crowns first so leaves can tuck under petals without crossing stems.
  function pond(name,drifts,reeds,palette) {
    const spaces=[]
    for(const [x,z] of drifts){
      const color=pick(palette)
      spaces.push([x,z,2.32])
      if(random()<.71){
        flower(x,z,range(1.57,3.53),color)
        if(water(x,z))crowns.push([west(x),north(z),color[2]])
      }else pad(x,z,2.24)
      if(random()<.32){
        const a=random()*turn, u=x+7*cos(a),v=z+7*sin(a)
        if(water(u,v)){
          bud(u,v,color)
          spaces.push([u,v,1])
        }
      }
    }
    for(const [x,z,count] of drifts){
      const line=range(-.86,.68)
      for(let i=0;i<count+3;i++) {
        const r=range(1.03,3.24)
        for(let j=0;j<15;j++){
          const a=random()*turn, d=range(3.6,10.8+j*.41)
          const u=x+d*(cos(a)*cos(line)-.57*sin(a)*sin(line))
          const v=z+d*(cos(a)*sin(line)+.57*sin(a)*cos(line))
          if(spaces.some(([p,q,w])=>(p-u)**2+(q-v)**2<(1.005*(r+w))**2))continue
          // Keep the falling rill and its whitewater clear.
          if(u+r>744 && u-r<766 && v-r<525)continue
          if(!water(u,v)||!water(u-r,v-r)||!water(u+r,v+r)||!water(u+r,v-r)||!water(u-r,v+r))continue
          spaces.push([u,v,r])
          pad(u,v,r)
          break
        }
      }
    }
    for(const [x,z] of reeds)rushes(x,z)
    flush(name)
  }

  pond('Lotus Lake · northern drifts',[
    [1238,86,6],[1256,80,4],[1268,75,3],[1293,80,6],[1334,70,8],[1349,64,3],
    [1377,78,4],[1395,50,3],[1411,69,7],[1445,76,5],[1463,50,7],
    [1491,84,7],[1515,76,5],[1529,84,4],[1564,59,6],[1583,88,4],
    [1258,115,6],[1282,122,5],[1304,109,7],[1322,99,4],[1336,94,5],
    [1355,109,6],[1369,118,4],[1422,105,4],[1510,117,5],[1526,130,7],[1566,125,6],
  ],[[1203,103],[1211,98],[1285,62],[1380,49],[1464,33],[1470,34],
    [1560,51],[1619,123]], [rose,rose,rose,blush,blush,rose,ivory])
  pond('Lotus Lake · southern drifts',[
    [1218,159,6],[1230,163,3],[1261,181,4],[1299,175,5],[1319,179,4],
    [1337,161,6],[1356,148,7],[1379,145,4],[1369,177,6],[1388,196,7],
    [1419,179,6],[1436,169,4],[1452,177,5],[1480,193,5],[1429,220,7],
    [1445,215,4],[1474,212,5],[1531,189,6],[1562,165,8],[1583,173,3],
  ],[[1191,158],[1249,216],[1256,218],[1326,227],[1402,231],[1410,232],
    [1505,236],[1590,194]], [rose,rose,blush,rose,blush,ivory])
  pond('Queen’s Garden · pavilion pool',[
    [707,548,7],[750,536,5],[764,566,6],[777,549,4],[795,554,6],[820,543,6],
    [852,552,4],[874,561,7],[884,565,3],[812,592,5],[826,580,6],[845,599,7],
    [870,585,6],[894,601,5],[907,579,5],[927,569,4],
  ],[[691,550],[726,524],[784,600],[791,602],[879,620],[930,591],[909,550]],
    [rose,rose,blush,blush,rose,ivory])
  pond('Banyan spring · coral and ivory',[
    [149,563,5],[166,587,5],[223,604,6],[244,611,4],[275,594,6],[292,582,4],
    [301,564,4],[268,541,3],
  ],[[130,555],[131,564],[173,610],[214,618],[316,589],[279,536]],
    [peach,peach,blush,ivory])

  // Give exposed blades an arch. In the heart of the tuft the fold
  // runs straight from its buried toe to its tip.
  function blade(px,pz,h,lean,angle,edge,w,curved,body,tip) {
    const toe=0x263b29
    const y=soil(px,pz), c=cos(edge), s=sin(edge)
    const dx=lean*cos(angle), dz=lean*sin(angle)
    const base=[px,y-.11,pz,toe]
    const end=[px+dx,y+h-.046,pz+dz,tip]
    const t=.44, d=curved ? t*t : t
    const u=px+d*dx, v=pz+d*dz, mid=y-.11+t*(h+.064)
    const left=[u+w*(1.36*s-.72*c),mid,v-w*(1.36*c+.72*s),mix(body,toe,.18)]
    const right=[u-w*(1.36*s+.72*c),mid,v+w*(1.36*c-.72*s),body]
    if(curved){
      const rib=[u,mid,v,mix(body,tip,.18)]
      patch(base,left,rib,right)
      patch(end,right,rib,left)
    }else{
      patch(base,left,end,right)
    }
  }

  // Trace separate crescents on the actual waterline. One arc of light
  // runs across each stand. A few long blades emerge above its edge.
  function sedges(x,z,rx,rz,arcs){
    for(const [from,to,height,density] of arcs){
      const a0=from*turn/40, a1=to*turn/40
      const count=Math.ceil((a1-a0)*Math.hypot(rx*sin(a0),rz*cos(a0))*.76)
      const warm=random()<.47
      for(let k=0;k<=count;k++){
        const t=k/count, a=a0+(a1-a0)*t
        const u=rx*cos(a),v=rz*sin(a)
        let lo=.63, hi=1.33
        if(!water(x+u*lo,z+v*lo) || water(x+u*hi,z+v*hi))continue
        for(let i=0;i<10;i++){
          const m=(lo+hi)*.5
          if(water(x+u*m,z+v*m))lo=m
          else hi=m
        }
        const mound=.54+.26*sin(PI*t)+.17*sin(15*t+a0)+.07*cos(29*t-a0)
        const phase=a+sin(t*PI*2)*.32, gap=range(-.4,1.)
        const n=Math.round(density*(1.28+1.67*mound))
        const light=.48+.39*sin(3*t+a0)+.11*cos(12*t)
        for(let i=0;i<n;i++){
          const f=random(), reach=(gap+f*f*3.4)*mound
          const px=x+u*lo-reach*cos(a)+range(-1.23,1.23)
          const pz=z+v*lo-reach*sin(a)+range(-1.23,1.23)
          const h=height*mound*(1-.49*f*f)*range(1.05,1.52)
          const lean=range(.18,.68)*h, angle=phase+range(-1.63,1.63)
          const edge=angle+range(-1.35,1.35)
          const w=range(.062,.124), glint=range(-.21,.15)+light
          const body=mix(0x537437,warm?0xbfc24c:0x8fb33e,.21+glint*.52)
          const tip=mix(0x8baf42,warm?0xffed96:0xdeec72,Math.min(1,Math.max(0,glint)))
          blade(px,pz,h,lean,angle,edge,w,f>.67 || lean>.44,body,tip)
        }
      }
    }
  }
  // Breaks along the rill, the stream and the two pool landings.
  sedges(814,567,132,65,[
    [1.5,3.4,.72,13],[4.2,5.7,.53,11],[6.25,6.87,.72,15],[7.1,8.7,.77,14],
    [9.4,10.7,.54,13],[11.8,13.6,.69,15],[14.1,15.1,.43,9],
    [17,19.8,.69,11],[21.3,22.6,.56,10],[23.3,24.7,.73,12],
    [28.4,29.8,.58,12],[31.1,33,.73,14],[34.2,35,.45,10],[36.1,38.8,.6,12],
  ])
  sedges(220,570,110,60,[
    [1,3.8,.76,13],[4.6,5.6,.44,11],[8.1,9.4,.73,14],[10.2,12,.59,11],
    [14,15,.37,11],[19,21.2,.58,11],[22.7,24.1,.76,11],[25.3,26.3,.45,9],
    [28,29.7,.5,11],[32,32.7,.47,13],[33.8,35.4,.88,16],[36.2,38.8,.67,12],
  ])
  sedges(1380,138,208,90,[
    [4,6,.73,9],[12,13,.71,10],[17,19,.83,11],[20,23,.56,9],[26,27.5,.67,9],
  ])
  flush('Pool margins · waves of sedge')
  return crowns
}
