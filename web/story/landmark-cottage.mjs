import {workshop,roof,ink,teak,gold,light,jade,mix} from './landmark-paint.mjs'

const {abs,cos,sin,PI}=Math

// The inner lining is the origin of the nestling in the window memory.
// Alternate each strip in and out of the staves. Fold the cloth back over
// the far rim, leaving the foreground clear for the chick.
function cradle({face,rod,turned},x,y,z){
  turned(x,y,z,[[-.153,.21,ink],[-.137,.178,0x6a3c28],[-.12,.13,teak]],24)
  const n=36
  function at(i,j,extra=0){
    const a=i*2*PI/n, r=.13+.048*sin(j*.15)+extra
    return [x+1.2*cos(a)*r,y-.137+.014*j,z+sin(a)*r]
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<10;j++){
      const knot=(a,b)=>at(a,b,cos(a*PI)*cos(j*PI)*.004)
      const c=mix(j%2?0xecaa54:0xd38638,ink,.62-j*.044)
      face([mix(c,ink,.25),c,mix(c,light,.43),c],knot(i,j),knot(i+1,j),knot(i+1,j+.93),knot(i,j+.93))
    }
    rod(at(i,0),at(i,10),.0041,0xf1b755,4,false)
    rod(at(i,10),at(i+1,10),.009,i%2?0xb45f2b:0xe29943,6,false)
    rod(at(i,9.3),at(i+1,9.3),.005,0x914726,5,false)
  }
  const fold=(i,j)=>{
    const a=PI*i/n*2, k=j/7
    const r=.184*k, ripple=.006*sin(13*a+k)+.003*sin(23*a-k*3)
    return [x+r*cos(a)*1.19,y-.011+.023*sin(PI*k/1.7)**4+k*ripple-.014*(j===7),z+r*sin(a)]
  }
  for(let i=0;i<n;i++)for(let j=1;j<=7;j++){
    const c=j<=3?0x984239:j===4?0xffc156:j===6?0xffdda3:0xd44331
    const hi=mix(c,light,.12+.12*sin(i*3))
    face([mix(c,ink,.23),hi,c,mix(hi,ink,.26)],fold(i,j-1),fold(i,j),fold(i+1,j),fold(i+1,j-1))
  }

  // Iridescent little remex, with a broken edge and a pale curved shaft.
  const feather=(t,w=0)=>[x+.141+.096*t-.04*t*t+w,y-.002+.129*t-.03*w,z+.101+.039*t+.022*sin(PI*t)]
  for(let i=0;i<15;i++){
    const t=i/15,u=(i+1)/15
    rod(feather(t),feather(u),.0014,0xffdd99,4)
    const width=.025*sin(t*PI)**.72
    for(const s of [-1,1]){
      if((i===5 && s>0) || (i===8 && s<0))continue
      const c=i>11?0xffae47:s>0?0x096775:0x23465c
      face([0xfcd673,c,s>0?0x91ebbf:0x51afab,c],feather(t),feather(u),feather(Math.min(1,u+.09),s*width),feather(Math.min(1,t+.095),s*width*.96))
    }
  }
}

// The wick lights the inside of the opening, leaving a cool dark shape
// behind the chick. Keep the lamp back against the right-hand jamb.
function lamp({face,rod,turned},x,y,z){
  const at=(u,v,d=0)=>[x+u,y+v,z+d]
  const halo=(i,r)=>at(r*cos(i*PI/8),1.24*r*sin(i*PI/8))
  for(let i=0;i<16;i++){
    face([0xffc75b,0xad4e24,0xad4e24],at(0,0),halo(i,.134),halo(i+1,.134))
    face([0xad4e24,0x212433,0x212433,0xad4e24],halo(i,.134),halo(i,.394),halo(i+1,.394),halo(i+1,.134))
  }
  for(const s of [-1,1]){
    rod(at(0,.29,.097),at(s*.117,-.068,.097),.006,0xffba50,4,false)
  }
  rod(at(0,.29,.097),at(0,.53,.097),.009,0xba692b,5,false)
  turned(x,y,z+.097,[[-.206,.007,gold],[-.17,.044,teak],[-.132,.026,gold],
    [-.102,.092,0xaf4823],[-.059,.127,gold],[-.047,.124,0xffeb91],[-.046,.093,0xb23c1c]],10)
  turned(x,y,z+.097,[[-.045,.016,0xff922b],[-.009,.033,0xfff5b0],[.048,.017,0xffe566],[.105,.002,0xffb11c]],6)
}

// A single flowering stem runs up the sunward post and reaches in towards
// the shutter. Offset its silhouette on the limewash beneath the leaves.
function climber({face},x,y,z){
  const stem=t=>[x-.44*t-.19*sin(7*t),y+1.5*t,z+.102]
  for(let i=0;i<21;i++){
    const [a,h,b]=stem(i/21),[u,v]=stem((i+1)/21)
    face(0x564629,[a-.016,h,b],[a+.016,h,b],[u+.015,v,b],[u-.015,v,b])
    for(const s of [-1,1]){
      const w=s*(.13+.09*cos(3*i+s)),l=.13*sin(i*4+s)+.038
      const leaf=(dx,dy,d)=>[[a+dx,h+dy,d],[a+.44*w+dx,h+.5*l+.061+dy,d+.008],
        [a+w+dx,h+l+dy,d],[a+.49*w+dx,h+.49*l-.066+dy,d]]
      face(0xcb915d,...leaf(-.044,-.051,z+.004))
      face([0x193e3a,i%3?0x65863d:0x92a33d,0xcace48,0x21553b],...leaf(0,0,b+.04*sin(i+s)))
    }
    if(i<4 || i%5>1)continue
    const petal=(j,r)=>[a+r*cos(j),h+r*sin(j),b+.066]
    for(let k=0;k<5;k++){
      const angle=2*k*PI/5+i
      face([0xffbf3c,0x9e2331,0xff9990,0xe33139],petal(0,0),
        petal(angle-.68,.045),petal(angle,.084),petal(angle+.64,.056))
    }
  }
}

export function cottage({scene,sites:{safe,basket}},material){
  const pen=workshop(scene,material,safe)
  const {box,face,rod,rand,turned,finish}=pen
  const ridge=safe.y-.18, eave=ridge-1.19, floor=basket.y-.48
  const x=basket.x-safe.x, z=basket.z-safe.z, y=basket.y
  const front=z-.39,back=-2.1,middle=(front+back)*.5,depth=front-back
  // A deep plinth beds the house into the slope on the garden side.
  box(0,middle,4.58,depth+.25,1.45,floor,0x786455,0x1e3235)
  for(let i=0;i<5;i++){
    for(let j=0;j<7;j++){
      const top=floor-i*.36
      box((j-3)*.65,back-.14,.641,.21,top-.352,top,mix(0x7d5447,0xd1935a,rand()*.65),0x473835)
    }
  }
  box(0,middle,4.75,depth+.38,floor-.16,floor,0xb27c53)
  box(0,middle,4.36,depth,floor,eave-.62,0xffe5a5,0xd99258)
  box(0,middle,4.36,depth,eave-.62,eave,0x333337,0xffe5a5)
  box(0,middle,4.465,depth+.08,floor,floor+.24,0xbd412a)
  box(0,middle,4.5,depth+.12,floor+.178,floor+.215,gold)
  box(0,middle,4.64,depth+.2,eave-.21,eave-.02,teak)
  for(const s of [-1,1]){
    for(const end of [front,back]){
      const a=s*2.18
      box(a,end,.205,.226,floor,eave,teak)
      for(const h of [floor+.19,eave-.34]){
        box(a,end,.246,.264,h,h+.121,jade)
        box(a,end,.269,.278,h,h+.029,gold)
      }
      rod([a,end===front?eave-.56:eave-.51,end],[a-.44*s,eave,end],.062,ink)
    }
    // Small slatted vents high on the gable ends.
    box(s*2.19,-.52,.1,1.5,floor+.7,eave-.41,ink)
    for(let j=-3;j<=3;j++){
      const b=-.52+j*.195
      box(s*2.257,b,.067,.109,floor+.7,eave-.41,0x984728,0x43292b)
      face([0x9f4d2e,gold,0x683025],[s*2.294,floor+.72,b],[s*2.294,floor+.91,b+.05],[s*2.294,eave-.46,b+.04])
    }
    for(const h of [floor+.68,eave-.46])box(s*2.28,-.52,.17,1.67,h,h+.068,0xd97f33)
  }

  // The casement folds clear of the doorway. A slant of sun catches
  // each louvre, with a long shadow below the window ledge.
  const a=x+.928
  box(a,front+.067,.55,.076,y-.12,y+.927,0x84432b)
  for(let j=0;j<9;j++){
    const h=y-.1+j*.108
    box(a,front+.116,.46,.038,h,h+.102,0x3e9690,0x132637)
  }
  for(const h of [y-.018,y+.773])box(a,front+.148,.561,.041,h,h+.041,gold)
  climber(pen,x+1.97,floor+.22,front)
  box(x,front+.063,1.27,.129,y-.16,y+1.012,0x212433,0x212433)
  lamp(pen,x+.239,y+.404,front+.131)
  for(const s of [-1,1])box(x+s*.63,front+.143,.098,.153,y-.16,y+1.025,teak)
  box(x,front+.134,1.49,.142,y+.91,y+1.065,0x994323)
  box(x,front+.151,1.55,.147,y+1.035,y+1.076,light)
  box(x,z-.028,1.645,.688,y-.24,y-.153,0xb65b30)
  face([0x853327,0x52302c,0x281d2a,0x45282a],[x-.77,y-.242,front+.004],[x+.77,y-.242,front+.004],
    [x+.69,y-.402,front+.004],[x-.86,y-.402,front+.004])
  for(const a of [x-.5,x,x+.5]){
    const r=a===x?.224:.105
    const at=i=>[a+r*cos(i*PI/6)-.026,y-.151,z+.83*r*sin(i*PI/6)]
    for(let i=0;i<12;i++)face([0x2a2027,0x884127,0x884127],[a,y-.151,z],at(i),at(i+1))
  }
  for(const s of [-1,1]){
    rod([x+.59*s,y-.57,front],[x+.59*s,y-.228,z+.235],.045,teak)
    // A pair of painted offering bowls on the same shelf.
    turned(x+s*.5,y-.151,z,[[0,.066,ink],[.03,.082,0xc44428],[.095,.11,0xf89239],[.105,.11,gold],[.115,.084,0x8d3d2b]],12)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      face([0x5e742e,0x488446,0xb0cb41,0x286247],[x+s*.5,y-.055,z],
        [x+s*.5+.089*cos(a-.36),y+.057,z+.087*sin(a-.36)],
        [x+s*.5+.129*cos(a),y+.07+.1*rand(),z+.136*sin(a)],
        [x+s*.5+.082*cos(a+.35),y+.046,z+.078*sin(a+.35)])
    }
  }
  cradle(pen,x,y,z)
  // Painted door facing the garden and the young sapling.
  const door=-1.26
  box(door,front+.38,1.277,.752,floor-.46,floor-.055,0xd19458,0x5f4140)
  box(door,front+.638,1.33,.877,floor-.58,floor-.192,0x79553e)
  // Rice flour loops on the worn top tread.
  for(let i=0;i<8;i++){
    const t=i*PI/4
    const line=(a,r)=>[door+1.31*r*cos(t+a),floor-.052,front+.502+r*sin(t+a)]
    for(const s of [-1,1]){
      face(0xffe9b5,line(0,.034),line(s*.31,.139),line(s*.19,.136),line(0,.062))
      face(0xffe9b5,line(0,.217),line(s*.31,.139),line(s*.19,.136),line(0,.184))
    }
  }
  box(door,front+.083,1.013,.185,floor,eave-.214,ink)
  for(let i=-3;i<=3;i++)box(door+i*.118,front+.18,.106,.062,floor,eave-.34,i%2?jade:0x339085,0x13323e)
  for(const s of [-1,1])box(door+s*.473,front+.156,.087,.106,floor,eave-.21,0xac502f,0x4d2829)
  for(const h of [floor+.15,floor+1.29,eave-.447]){
    box(door,front+.22,.81,.059,h,h+.085,0x89442b)
    for(const s of [-1,1])rod([door+s*.306,h+.043,front+.247],[door+s*.306,h+.043,front+.266],.033,gold)
  }
  const handle=door-.21
  turned(handle,floor+1.06,front,[[.21,.092,ink],[.228,.076,gold],[.258,.039,teak]],8,'z')
  const ring=i=>[handle+.077*cos(i*PI/6),floor+.988+.077*sin(i*PI/6),front+.263]
  for(let i=0;i<12;i++)rod(ring(i),ring(i+1),.013,gold,4,false)
  // Cascading strings of mango leaves and jasmine under the rafters.
  for(let i=0;i<38;i++){
    const a=(i-18.5)*.112,h=eave-.084-.197*abs(sin(PI*i/12.33)),b=front+.226
    face([0xdfae3e,0x63883b,0x205d47,0x4f772f],[a,h,b],[a-.063,h-.069,b],
      [a+.092*sin(i*2),h-.208+.068*cos(i*4),b+.061],[a+.047,h-.048,b+.03])
    rod([a-.061,h,b],[a+.061,h,b],.044+.011*sin(i*3),i%4<2?light:0xf87822,5)
  }
  roof(pen,0,ridge,2.68,2.91,1.19)
  finish('Mullai · cottage, window and feather')

  return (px,py,pz,r)=>{
    const u=abs(px-safe.x),v=pz-safe.z
    if(abs(px-safe.x-door)<.665+r && v>front && v<front+1.08+r && py<floor-.035)return true
    if(u>2.72+r || abs(v)>2.95+r || py>safe.y+.45+r)return false
    if(u<2.33+r && v>back-.18-r && v<front+.21+r && py<eave)return true
    if(abs(px-basket.x)<.823+r && abs(pz-basket.z)<.35+r && py<y-.13 && py>y-.25-r)return true
    const cap=abs(v)<.098?ridge+.149:ridge+.074-abs(v)*1.19/2.91
    if(py>eave-.125-r && py<cap+.019)return true
    return abs(u-2.68)<.106+r && abs(v)<.104+r && py>ridge && py<ridge+.42+r
  }
}
