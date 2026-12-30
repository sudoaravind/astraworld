import * as T from '../vendor/three.js'

const { sin, cos, PI } = Math
const ink = 0x13283a, cream = 0xffedbd, gold = 0xffb433

// Sections run from tail to bill along +Z. Paint a cool belly, a band of
// local colour and a warm top edge directly into each transverse section.
class Paint {
  points = []
  colours = []
  triangles = []
  colour = new T.Color()

  point(x,y,z,paint,light=1) {
    this.points.push(x,y,z)
    const c=this.colour.setHex(paint)
    this.colours.push(c.r*light,c.g*light,c.b*light)
    return this.points.length/3-1
  }
  quad(a,b,c,d) {
    this.triangles.push(a,b,d,b,c,d)
  }
  rows(start,n,m) {
    for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){
      const k=start+i*m+j
      this.quad(k,k+1,k+m+1,k+m)
    }
  }
  form(sections,tones,n=16,x=0) {
    const start=this.points.length/3
    for(const [z,y,w,h] of sections)for(let i=0;i<=n;i++){
      const a=(i%n)*2*PI/n, v=cos(a), u=sin(a)
      const dab=sin(5*a+z*29)+.5*cos(9*a-z*67)
      const sun=v-.23*u+.105*dab
      const hue=tones[sun>.63?2:sun<-.32?0:1]
      this.point(x+u*w,y+h*v,z,hue,.84+sun*.21+.08*dab)
    }
    this.rows(start,sections.length,n+1)
  }
  oval(x,y,z,w,h,d,tones,n=10) {
    const sections=[]
    for(let i=0;i<=6;i++){
      const a=PI*i/6
      sections.push([z-d*cos(a),y,w*sin(a),h*sin(a)])
    }
    this.form(sections,typeof tones==='number'?[tones,tones,tones]:tones,n,x)
  }
  // Off-centre shafts and a slanted tip break up the overlapping vanes.
  // A third pigment picks out the rim on the longer flight feathers.
  quill(base,end,width,bow,shade,light,rim) {
    const start=this.points.length/3
    const stroke=sin(end[2]*173+end[1]*71+Math.abs(end[0])*97)
    const columns=rim?4:3
    for(const [t,r] of [[0,.11],[.29,.8],[.61,1],[.91+.034*stroke,.62+.09*stroke]]){
      const shaft=.09+.33*t+.15*stroke
      for(const k of rim?[-1,shaft-.15,shaft,.83]:[-1,shaft,.83]){
        const edge=k===.83 || k===-1
        const at=i=>base[i]+(end[i]-base[i])*t+width[i]*r*k+bow[i]*4*t*(1-t)*(edge?.82:1)
        const glint=rim && k===shaft && (t===.61 || (t>.8 && stroke>0))
        const pigment=glint?rim:edge || t<.3?shade:light
        this.point(at(0),at(1),at(2),pigment,(.61+.43*t+.17*stroke)*(k<0?.6:k===.83?.91:1))
      }
    }
    this.rows(start,4,columns)
    const tip=this.point(...end,shade,1.03+.14*stroke)
    for(let i=tip-columns;i<tip-1;i++)this.triangles.push(i,i+1,tip)
  }
  eye(side,x,y,z,r) {
    // Nested rings share one convex surface, including the reflected sky.
    const start=this.points.length/3
    for(const [depth,size,dy,dz,hue] of [
      [-.24,1.34,0,0,ink],[.44,1.11,0,0,ink],[.57,.96,0,0,gold],
      [.67,.73,0,.05,gold],[.71,.66,0,.06,0x091528],[.83,.27,.29,.23,0x112436],
      [.85,.21,.31,.23,0xfffadc],[.87,0,.31,.23,0xffffff]
    ])for(let i=0;i<=12;i++){
      const a=i*PI/6
      this.point(side*(x+r*depth),y+r*(dy+size*sin(a)),z+r*(dz+size*cos(a)),hue,1-.18*sin(a))
    }
    this.rows(start,8,13)
  }
  mesh(material,name) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
    geo.setIndex(this.triangles)
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    return mesh
  }
}

function heronBody(material) {
  const p=new Paint()
  p.form([[-.33,.06,0,0],[-.22,.04,.089,.075],[-.12,.01,.13,.114],
    [.014,0,.15,.142],[.13,.004,.129,.139],[.21,.025,.095,.103],[.26,.05,0,0]],
    [0x3b6671,0xb2c6ba,0xe8e6c6],24)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      p.quill([0,0,-.11],[s*.024*i,-.026+i*.009,-.406+i*.022],
        [s*.047,0,0],[0,.03,0],0x203b53,0x547390)
    }
    p.oval(.085*s,.021,-.028,.079,.118,.216,[0x19374c,0x406078,0x92b7ba],12)
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      const a=(i-2.8+.36*(j%2))*.29, x=s*(.088+.079*cos(a)), y=.024+.112*sin(a)
      const z=.091*j-.056+.019*sin(4*i+j)
      const low=[0x142b43,0x254b66,0x497d8b][j]
      const high=[0x446484,0x6b9baa,0xb2d1c9][j]
      p.quill([x*.86,y*.76,z],[x*(.58+.12*j),y-.071+.009*j,z-.248-.058*cos(a+j*.34)],
        [s*.025*sin(a),-.035*cos(a),.013],[s*.044*cos(a),.049*sin(a)+.009,0],
        low,high,i%3===1?0xbae6d6:undefined)
    }
    for(let i=0;i<8;i++){
      const a=.31*i-.68
      p.quill([s*.092,.045,.156],[s*(.091+.083*cos(a)),.012+.12*sin(a),-.015-.015*i],
        [s*.015*sin(a),-.022*cos(a),.011],[s*.049*cos(a),.051*sin(a),.007],
        i<3?0x355b69:0x769eaa,i<3?0x7db0ae:0xdee4ca)
    }
    for(let i=0;i<5;i++){
      const a=i*.32-.5
      p.quill([s*.104,.043,.144],[s*(.096+.071*cos(a)),.015+.108*sin(a),.034-.013*i],
        [s*.013*sin(a),-.023*cos(a),.011],[s*.032,.015,.011],0x385e70,i<2?0x78a098:0xd7debe)
    }
    for(let i=0;i<6;i++){
      p.quill([s*.047,.092,.17],[s*(.018+i*.021),-.175+.013*i,.127-.011*i],
        [s*.022,0,-.012],[s*.026,.003,.092],i===3?0x23485a:0x94b3ac,i===3?0x517280:cream)
    }
    for(let i=0;i<4;i++){
      p.quill([s*.041,.1,.095],[s*(.042+.024*i),.061-.03*i,-.36+.023*i],
        [s*.012,.009,0],[s*.051,.084,0],0x548399,0xc8dbca,i<2?cream:undefined)
      p.quill([s*.061,.109,.085],[s*(.105+.016*i),.08-.028*i,-.259+.012*sin(i*5)],
        [s*.008,.005,0],[s*.066,.056-.01*i,0],0x527b89,i%2?0x9cc9c4:cream)
      p.quill([s*.024*i,.123,.038],[s*(.034+.021*i),.078+.008*sin(i*4),-.298+.023*i],
        [s*.016,0,.009],[s*.025,.042,0],0x6095a1,i===1?cream:0xadd0c6)
    }
  }
  return p.mesh(material,'Reed · mantle and trailing plumes')
}

function heronHead(material) {
  const p=new Paint()
  p.form([[-.119,.021,0,0],[-.087,.013,.043,.037],[-.05,.008,.052,.051],
    [-.01,.006,.056,.056],[.029,.008,.05,.047],[.061,.002,.032,.03],[.075,0,0,0]],
    [0x70959a,0xffedc8,0xfff8de],24)
  p.form([[.022,.003,.032,.021],[.085,.001,.021,.02],[.177,-.002,.012,.011],[.304,-.012,0,0]],
    [0x95321e,0xf38c1c,0xffda63],12)
  for(const s of [-1,1]){
    p.quill([s*.027,0,.044],[0,-.012,.303],[0,.002,0],[s*.003,0,0],0x763521,0x854020)
    p.quill([s*.048,.015,.037],[s*.009,.047,-.148],[0,.021,0],[s*.024,.004,0],ink,0x1b374b)
    p.quill([s*.046,.023,.02],[s*.026,.04,-.088],[0,.008,0],[s*.017,.018,0],0x1e3953,0x396376)
    p.quill([s*.034,.034,-.067],[s*.021,-.028,-.306+s*.028],[0,.01,0],
      [s*.008,.043,0],0x14233b,0x2a4d65)
    p.quill([s*.011,.05,-.045],[s*.012,.004,-.25],[0,.004,0],[0,.037,0],0x315674,0x628598)
    p.quill([s*.052,.002,.015],[s*.027,.003,.066],[0,.013,0],[s*.005,0,0],0x9b8325,0xe8c043)
    p.quill([s*.051,.024,.028],[s*.039,.048,-.086],[0,.005,0],[s*.009,.008,0],0xe3d5ad,cream)
    p.quill([s*.019,.019,.059],[0,-.012,.302],[s*.005,.002,0],[0,.005,0],0xffb52f,cream)
    p.eye(s,.052,.009,.013,.0125)
    p.oval(.021*s,.009,.085,.0014,.0025,.008,0x90471a,6)
  }
  return p.mesh(material,'Reed · saffron bill and ink aigrettes')
}

// Bend the whole neck, including the dark ventral flecks, along a live
// spline. Its rings stay normal to the centreline even during a strike.
function heronNeck(material) {
  const p=new Paint(), n=32, m=20
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const a=j*2*PI/m, side=Math.min(j,m-j), tip=(i+(j>m/2?1:0))%5
    const stripe=side===(tip===3?1:2) && tip>0 && tip<4 && i>2 && i<27
    const hue=stripe?0x294453:side>=7?0x68949b:side>=5?0xb1c8bb:side===4?0xfff7d8:0xffe3ae
    p.point(0,0,0,hue,.98+.065*sin(i*.73+7*a)-.1*sin(a))
  }
  p.rows(0,n+1,m+1)
  const neck=p.mesh(material,'Reed · fishing neck')
  const pos=neck.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  neck.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.24,.3),.76)
  const path=new T.CatmullRomCurve3(Array.from({length:5},()=>new T.Vector3()))
  const point=new T.Vector3(), tangent=new T.Vector3()
  function bend(head,dip,reach,turn) {
    const controls=path.points
    controls[0].set(0,.034,.133)
    controls[1].set(0,.16-.193*dip,.23+.065*dip)
    controls[2].set(0,.275+.05*reach-.348*dip,.162+.236*dip)
    controls[3].set(turn*.038,.434+.08*reach-.643*dip,.162+.344*dip)
    controls[4].set(turn*.084,.50+.1*reach-.82*dip,.27+.294*dip)
    head.position.copy(controls[4])
    for(let i=0,k=0;i<=n;i++){
      const t=i/n, r=.039+.051*(1-t)**4+.006*t**7
      path.getPoint(t,point)
      path.getTangent(t,tangent)
      for(let j=0;j<=m;j++){
        const a=j*2*PI/m, v=r*cos(a)
        pos.setXYZ(k++,point.x+r*sin(a),point.y-tangent.z*v,point.z+tangent.y*v)
      }
    }
    pos.needsUpdate=true
  }
  return {neck,bend}
}

function leg(material) {
  const p=new Paint()
  for(const [y,z,dy,dz,w] of [[0,0,-.257,-.048,.017],[-.25,-.048,-.493,.007,.011]]){
    const start=p.points.length/3
    for(const t of [0,.4,.97,1])for(let i=0;i<=9;i++){
      const a=i*PI*2/9, r=w*(t===0?1.35:t===1?.98:.72)
      p.point(sin(a)*r,y+(dy-y)*t,z+(dz-z)*t+r*cos(a),cos(a)>.2?0xc69748:0x514c38)
    }
    p.rows(start,4,10)
  }
  p.oval(0,-.25,-.048,.017,.023,.017,[0x564631,0x89713e,0xd9aa5d])
  p.oval(0,-.478,.007,.014,.012,.021,[0x503528,0x936631,0xd4a357])
  for(let i=-1;i<=1;i++){
    p.quill([0,-.477,.009],[.065*i,-.486,.138-.032*Math.abs(i)],
      [.009,.003,0],[0,.001,0],0x724126,0xcd933e)
  }
  p.quill([0,-.479,.009],[.007,-.487,-.051],[.009,.004,0],[0,.004,0],0x70402b,0xca9543)
  return p.mesh(material,'Reed · wading leg')
}

function wing(material,large) {
  const p=new Paint(), dark=large?0x142b43:0x101932
  const blue=large?0x48748c:0x154874, silver=large?0xbcd6cb:0x28b8b9
  // Broad fingered primaries for Reed, a swept sickle for the swallows.
  // The outer feathers fan from the wrist, turning their vanes with the tip.
  const tips=large?[
    [.061,-.319],[.133,-.35],[.212,-.365],[.289,-.358],[.36,-.352],[.431,-.347],
    [.498,-.337],[.568,-.323],[.644,-.319],[.728,-.298],[.817,-.257],
    [.902,-.181],[.961,-.081],[.948,.024]
  ]:[
    [.06,-.28],[.179,-.253],[.299,-.228],[.416,-.218],[.536,-.245],
    [.651,-.279],[.761,-.315],[.864,-.352],[.94,-.37]
  ]
  for(let i=0;i<tips.length;i++){
    const [x,z]=tips[i], t=i/(tips.length-1)
    const wrist=Math.max(0,(t-.55)/.45)
    const root=large?.035+.55*t:.028+.49*t
    const w=large?.073-.057*wrist:.105-.038*wrist
    p.quill([root,0,.079],[x,-.083*t*t,z],[w,0,(large?.077:.043)*wrist],
      [large?.004:.056*wrist,.057-.026*t,.043*wrist],dark,
      large?(i%3===1?0x3f6781:0x284860):0x233f67,large?0x7096a6:0x477e98)
  }
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const t=i/7, elbow=sin(t*PI)
    const z=large?-.235+.112*j+.117*t:-.16+.116*j+.077*elbow-.043*t
    p.quill([.021+.47*t,.02,.089],[.043+(.744-.093*j)*t,.017-.035*t,z+.019*sin(i*4+j)],
      [.097-.012*j,0,.017],[.034,.073+.019*j-.028*t,.021],
      j?blue:dark,j?silver:i%3===1?(large?0x729ea9:0x217e98):blue)
  }
  p.quill([0,0,.065],[.674,.021,.082],[0,.008,.09],[0,.082,.025],blue,silver,large?cream:0x82dccc)
  p.quill([.34,.064,.093],large?[.938,-.071,.026]:[.927,-.073,-.342],
    [0,.015,.084],[.045,.044,large?.042:.16],dark,blue,silver)
  if(large)for(let i=0;i<6;i++){
    const x=.085+.085*i
    p.quill([x,.064,.117],[x+.118,.069-.004*i,-.014+.023*sin(i*2.7)],
      [.043,0,.008],[.014,.033,.005],i%2?0x608a97:0x7b9ea4,i===2?0xe4dfb9:0xb6d0c2)
  }
  return p.mesh(material,large?'Reed · slate flight feathers':'Swallow · primaries')
}

export function reedModel(material) {
  const root=new T.Group(), body=heronBody(material), head=heronHead(material)
  const {neck,bend}=heronNeck(material)
  root.name='Reed'
  root.add(body)
  body.position.y=.49
  body.add(head,neck)
  const foot=leg(material), fan=wing(material,true)
  const wings=[fan,fan.clone()], legs=[foot,foot.clone()]
  for(let i=0;i<2;i++){
    const s=i*2-1
    body.add(wings[i],legs[i])
    wings[i].position.set(s*.075,.067,.06)
    legs[i].position.set(s*.047,-.007,-.047*s)
  }
  return {root,body,head,bend,wings,legs}
}

export function duckModel(material,chick) {
  const p=new Paint()
  const back=chick?[0x9e5229,0xea9631,0xffd05d]:[0x402e32,0x854630,0xb4683a]
  const breast=chick?[0xc06b2b,0xffd65b,cream]:[0x86473a,0xefad68,0xffdd98]
  p.form([[-.304,.111,0,0],[-.23,.07,.043,.041],[-.159,.058,.085,.063],
    [-.055,.047,.114,.084],[.054,.047,.109,.084],[.134,.056,.076,.069],
    [.163,.057,.044,.044],[.174,.057,.027,.026],[.179,.057,0,0]],
    breast)
  p.oval(0,.089,-.051,.09,.065,.17,back)
  p.oval(0,.12,.085,.066,.082,.071,breast)
  for(const s of [-1,1]){
    p.oval(.072*s,.08,-.036,.043,.054,.136,back)
    for(let j=0;j<3;j++)for(let i=0;i<6;i++){
      const a=.39*(i-2)+.14*(j%2), x=s*(.075+.043*cos(a)), y=.079+.055*sin(a)
      const z=.084-.067*j+.009*sin(i*4.6+j)
      const blue=!chick && j===2 && i>0
      const shade=blue?0x102f43:chick?back[1]:j?0x543033:0x90492d
      const sun=blue?(i===5?cream:0x1ead9c):chick?cream:j?0xb46c44:0xeeb66a
      p.quill([x*.8,y*.91,z],[x*(.92-.142*j),y+.013-.005*j,z-.125-.024*j],
        [s*.014*sin(a),-.017*cos(a),.007],[s*(.013+.008*j+.006*cos(a)),.015*sin(a),0],
        shade,sun,i%3===1?cream:undefined)
    }
    for(let i=0;i<5;i++){
      const x=.019*i, y=.159-.018*(i/4)**2
      p.quill([s*x,.126,.066],[s*(x+.013),y-.051,-.245+.017*i],
        [s*.02,-.005,.01],[s*.005,.038+.006*sin(i*4),.008],back[0],i%2?back[2]:back[1])
      p.quill([s*x,.138,.053],[s*(x+.016),y-.006,-.094+.019*sin(i*5)],
        [s*.013,-.004,.009],[s*.006,.021,0],back[1],chick?cream:0xe69b57)
    }
    if(!chick)p.quill([s*.119,.062,-.042],[s*.067,.124,-.169],[0,.007,0],
      [s*.004,.01,0],0xe8ad65,cream)
  }
  const body=p.mesh(material,chick?'Duckling':'Spot-billed duck')
  const h=new Paint()
  h.oval(0,0,0,.064,.065,.075,breast,20)
  h.oval(0,.037,-.009,.057,.036,.062,back,20)
  for(const s of [-1,1]){
    h.quill([s*.046,.012,.053],[s*.021,-.009,-.072],[0,.014,0],[s*.034,.007,0],
      0x271c2c,0x533332)
    h.quill([s*.039,.031,.047],[s*.024,.022,-.067],[0,.009,0],[s*.032,.012,0],0xf3c470,cream)
    h.quill([s*.019,.052,.031],[s*.023,.041,-.058],[s*.014,0,0],[s*.004,.019,0],back[1],back[2])
    h.eye(s,.06,.01,.021,.009)
  }
  h.form([[.048,-.009,.034,.02],[.081,-.016,.027,.014],[.113,-.022,.031,.011]],
    chick?[0x913c22,0xf48325,gold]:[0x152837,0x263442,0x525052],12)
  h.form([[.113,-.022,.031,.011],[.131,-.023,.022,.008],[.139,-.024,0,0]],
    [0xc86729,gold,0xffdc6b],12)
  const head=h.mesh(material,'Duck · brow and bill')
  head.position.set(0,.196,.119)
  body.add(head)
  if(chick){
    head.scale.setScalar(1.32)
    head.position.y=.18
    body.scale.set(.48,.53,.42)
  }
  return body
}

export function swallowModel(material) {
  const p=new Paint()
  p.form([[-.108,.005,0,0],[-.062,0,.019,.02],[0,0,.028,.025],
    [.039,0,.024,.023],[.063,.009,.014,.012],[.082,.004,0,0]],
    [0xffda9a,0x152747,0x14788e],12)
  p.oval(0,.014,.042,.024,.023,.026,[0xce4723,ink,0x20537c])
  p.oval(0,-.009,.043,.019,.012,.019,[0x942c24,0xe04822,0xff9b34],8)
  p.form([[.059,.009,.014,.006],[.087,.007,0,0]],[ink,ink,0xc78445],8)
  for(const s of [-1,1]){
    p.eye(s,.022,.017,.049,.0034)
    p.quill([s*.016,.025,.057],[s*.012,.029,.013],[s*.008,0,0],[s*.003,.01,0],0x1c4973,0x35bdc4)
    for(let i=0;i<4;i++){
      const x=.006*i
      p.quill([s*x,.016,.022],[s*(x+.002),.009,-.078+.008*i],
        [s*.006,0,.006],[s*.005,.012-.001*i,0],0x14325b,i===2?0x43e1c1:0x2199af)
    }
    for(let i=0;i<3;i++)p.quill([0,.003,-.046],[s*(.015+.02*i),.013,-.125-.017*i*i],
      [.018,0,0],[0,-.008,0],ink,0x27607a,i===1?0xffedc5:undefined)
  }
  const body=p.mesh(material,'Swallow'), left=wing(material,false)
  const right=left.clone()
  left.scale.set(-.19,.19,.19)
  right.scale.setScalar(.19)
  body.add(left,right)
  return body
}

function butterflyWing(material,blue) {
  const p=new Paint()
  const fire=blue?0x115892:0xc53319, sun=blue?0x68f0d0:0xffbb28
  // Inset panels leave an unbroken dark border around both lobes.
  for(const outline of [
    [[0,.008],[.018,-.004],[.041,-.01],[.049,-.021],[.044,-.027],[.041,-.035],
      [.034,-.039],[.027,-.043],[.021,-.04],[.013,-.038],[.004,-.023],[0,0]],
    [[0,.011],[.013,.027],[.032,.037],[.049,.04],[.062,.036],[.062,.025],
      [.058,.019],[.057,.01],[.051,.005],[.047,-.002],[.032,-.009],[0,-.008]],
  ]){
    const start=p.points.length/3
    for(let i=0;i<outline.length-1;i++){
      const [x,z]=outline[i], [u,v]=outline[i+1]
      const flash=i%3===1?cream:sun
      for(const [t,color] of [[0,ink],[.39,fire],[.69,flash],[.8,ink],[.91,i%2?cream:ink],[1,ink]]){
        const k=p.points.length/3
        for(const a of [0,.5,1]){
          const w=x+(u-x)*a, d=z+(v-z)*a
          p.point(.004*(1-t)+w*t,.004*sin(t*PI)+w*w*t*.63,d*t,
            a===.5?color:t===.69?fire:ink,.93+.16*sin(i*4+t*2))
        }
        if(k>start && t!==0)p.rows(k-3,2,3)
      }
    }
  }
  p.oval(.029,.0044,-.027,.007,.0012,.007,ink,9)
  p.oval(.029,.0052,-.027,.004,.001,.004,blue?gold:0x54d6cd,8)
  return p.mesh(material,'Butterfly · eyespots and veins')
}

export function insectModel(material,kind) {
  const dragon=kind==='dragonfly'
  const p=new Paint()
  p.oval(0,0,0,.0045,.005,.016,[ink,dragon?0x1d8794:0x462634,gold],8)
  p.oval(0,.002,.014,.005,.005,.005,ink,8)
  for(const s of [-1,1]){
    if(dragon){
      p.oval(.004*s,.003,.014,.004,.005,.004,[ink,0x2c887f,0xffd357],8)
    }else{
      p.quill([0,.002,.013],[s*.011,.009,.031],[.00064,0,0],[0,.002,0],ink,ink)
    }
  }
  let left
  if(dragon){
    for(let i=0;i<8;i++)p.form([[-.012-.007*i,0,.003,.003],[-.019-.007*i,0,.002,.002]],
      [ink,0x155375,i===6?gold:0x54d2c4],6)
    const w=new Paint()
    for(const j of [-1,1]){
      const z=.022*j-.005
      w.quill([0,.002,j*.005],[.071,0,z],[0,.001,.008],[0,.003,0],0x408291,0xfff5bd)
      w.quill([0,.002,j*.005],[.068,0,z+.003],[0,.001,.002],[0,.003,.007],ink,0xffcc66)
      w.quill([.044,.003,.65*z],[.062,.002,.9*z],[0,0,.006],[0,.001,0],0x994333,0xe66b2d)
    }
    left=w.mesh(material,'Dragonfly · amber windows')
  }else left=butterflyWing(material,kind==='blue')
  const body=p.mesh(material,dragon?'Dragonfly':'Butterfly')
  const right=left.clone()
  left.scale.x=-1
  body.add(left,right)
  return body
}

export function fishModel(material) {
  const p=new Paint()
  p.form([[-.1,0,.006,.01],[-.062,0,.011,.024],[-.014,0,.023,.037],
    [.026,.002,.022,.033],[.058,.002,.018,.024],[.085,0,0,0]],
    [0xffdf97,0xe66b28,0xb83022],12)
  for(const s of [-1,1]){
    p.eye(s,.017,.009,.052,.0045)
    for(let i=0;i<4;i++)p.quill([s*.021,-.004,.04-.022*i],[s*.014,.024,.016-.022*i],
      [0,.009,.003],[s*.003,.002,0],0xc74425,0xffcf66)
    p.quill([0,0,-.078],[0,s*.035,-.154],[.001,.015,0],[.003,0,0],0xb63a28,0xffae43)
    p.quill([s*.019,0,.023],[s*.043,-.012,-.027],[0,.007,0],[0,.006,0],0xcb4628,0xffb033)
  }
  return p.mesh(material,'Carp · vermilion flash')
}

// A patch of warm gravel above the spring waterline, drowned in chapter two.
export function shoalModel(material) {
  const p=new Paint()
  const stones=[0x203f43,0x765043,0xd99557]
  p.oval(0,.003,0,.48,.091,.33,[0x325758,0x89563c,0xd59455],18)
  for(let i=0;i<27;i++){
    const r=.25+.15*sin(i*43.71)
    const x=r*cos(i*5.8), z=.68*r*sin(i*5.8)
    const y=.002+.089*Math.sqrt(1-(r/.48)**2)
    const size=.027+.022*sin(13.7*i)
    p.oval(x,y,z,size*1.34,size*.46,size*.69,
      i%3?[0x513e36,0x996040,0xffce84]:[0x283d40,0x566360,0xaba26d],7)
  }
  for(let i=0;i<17;i++){
    const a=i*2.4, r=.061+.033*cos(i*2.3)
    const x=.42*sin(a), z=.31*cos(a)
    p.oval(x,.012,z,r*1.4,r*.83,r,i%3?stones:[0x103737,0x356444,0x839c44],8)
    if(z<-.18)for(let j=0;j<5;j++){
      p.quill([x,0,z],[x+.13*sin(j*2.3+i),.087+.064*cos(j+i),z-.067],
        [.014,0,0],[.022,.077,0],0x164d42,j%2?0x9fca55:0xf3c84b)
    }
  }
  return p.mesh(material,'Reed · gravel bar')
}
