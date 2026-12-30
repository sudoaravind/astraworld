// Draw the watersheds in plan space, then grade the land by distance to
// the nearest shoreline. The flight mesh and its collision use one relief.
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
import { width, depth, margin, spacing, palace, court, market, tanks, bridges } from '../../web/gardens/plan.mjs'

const output = file => new URL('../../web/gardens/' + file, import.meta.url)
const { min, max, abs, sin, cos, sqrt, floor } = Math
let seed = 5127
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
const mix = (a,b,t) => a+(b-a)*t
function ease(a,b,x) {
  const t = max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const lattice = Float32Array.from({ length: 65536 }, () => random()*2-1)
function noise(x,y,s) {
  const a=x/s, b=y/s, i=floor(a), j=floor(b)
  const u=ease(0,1,a-i), v=ease(0,1,b-j)
  const k=(i+j*277)&65535
  return mix(mix(lattice[k],lattice[(k+1)&65535],u),
    mix(lattice[(k+277)&65535],lattice[(k+278)&65535],u),v)
}

const canvas = createCanvas(width,depth)
const c = canvas.getContext('2d')
c.translate(margin,margin)
c.lineCap=c.lineJoin='round'
function shape(d,color) {
  c.fillStyle=color
  c.fill(new Path2D(d))
}
function line(d,w,color) {
  c.strokeStyle=color
  c.lineWidth=w
  c.stroke(new Path2D(d))
}
const land='#fff', water='#000'
c.fillStyle=water
c.fillRect(-margin,-margin,width,depth)
// Outer shores turn away beyond the frame, leaving the estuary open.
shape(`M434 -15 C480 -123 229 -198 86 -152 S-174 -87 -164 125
 Q-113 265 -184 456 T-133 749 C-56 887 -215 990 -65 1112
 S330 1242 566 1146 Q727 1105 764 1014
 C778 942 867 962 935 943 S1100 925 1174 933
 C1273 945 1328 1064 1433 1113 Q1544 1161 1661 1113
 C1598 980 1450 896 1327 856 C1191 809 1130 805 1044 769
 C963 737 882 768 814 748 Q789 737 756 740
 C628 752 526 685 427 694 Q393 697 399 647
 C405 593 355 568 361 507 C367 459 397 427 380 372
 C371 336 282 298 270 234 C249 124 408 89 434 -15Z`,land)
shape(`M514 -11 C473 58 356 146 383 216 C407 279 543 295 655 292
 C814 288 997 301 1076 365 C1143 420 1125 467 1147 503
 C1159 537 1137 566 1142 609 S1095 694 1160 728
 C1233 767 1345 743 1461 809 S1647 895 1713 817
 C1787 731 1724 657 1746 558 S1700 372 1743 210
 C1776 52 1643 -149 1499 -135 Q1378 -106 1183 -163
 T796 -156 Q586 -159 514 -11Z`,land)
const island=`M444 507 C436 450 503 389 552 369 C645 330 713 353 798 355
 C875 359 982 353 1025 412 S1049 486 1068 548
 C1106 639 974 712 856 687 Q809 676 771 661
 C730 646 693 667 665 636 C566 617 460 589 444 507Z`
shape(island,land)
shape('M684 541 C704 510 742 507 787 525 C826 544 870 518 930 552 C996 599 891 642 832 625 C778 610 741 583 704 573 Q678 566 684 541Z',water)
line('M644 410 C663 428 755 441 710 462 Q691 472 733 488 T743 539',13,water)
shape('M117 558 C132 506 190 523 243 522 S360 555 326 591 C297 634 189 637 135 601 Q108 587 117 558Z',water)
line('M-157 696 C-38 589 48 675 155 577 M238 543 Q245 467 165 425 C57 369 57 246 270 205',18,water)
shape('M1191 102 C1243 44 1328 58 1401 36 C1510 4 1642 53 1634 120 C1628 214 1491 266 1410 245 S1284 257 1224 207 Q1157 164 1191 102Z',water)
line('M1208 180 Q1160 222 1161 268 T1086 393',16,water)
line('M-129 846 C25 794 133 737 244 763 Q308 777 344 718 T415 618 M566 691 C600 775 471 874 519 920 C548 959 422 888 376 984 T284 1210 M511 918 Q605 951 651 954 T718 1117',15,water)
// Flooded plots share the river plane. Rounded levees divide the dry plots.
const rows = [
  [[-62,847],[121,779],[258,780],[350,742],[466,711],[563,748]],
  [[-57,884],[91,867],[206,818],[341,805],[469,769],[563,785]],
  [[-38,950],[140,924],[222,883],[354,842],[456,844],[520,879]],
  [[-52,1041],[153,966],[261,961],[372,967],[498,942],[683,969]],
  [[-65,1149],[66,1103],[213,1049],[358,1041],[549,1050],[722,1062]]
]
const fields=[]
for(let j=0;j<rows.length-1;j++) for(let i=0;i<rows[j].length-1;i++){
  const corners=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]]
  const d='M'+corners.map(([x,y])=>x+' '+y).join(' L')+'Z'
  const flooded=[1,4,8,10,13,16,19].includes(fields.length)
  if(flooded) {
    shape(d,water)
    line(d,14,land)
  }
  fields.push({d,flooded})
}
for(const [u,v,w,h,,n] of tanks) {
  c.fillStyle=water
  const inset=n*1.7
  c.fillRect(u-w/2+inset,v-h/2+inset,w-inset*2,h-inset*2)
}
const read = () => c.getImageData(0,0,width,depth).data
const mask=read()
const dist=new Float32Array(width*depth).fill(1000)
for (let i=width;i<dist.length-width;i++) {
  const p=i*4
  if(mask[p]!==mask[p-4] || mask[p]!==mask[p-4*width]) dist[i]=0
}
for(const s of [1,-1]) {
  for(let i=s===1 ? width+1 : dist.length-width-2; i>width && i<dist.length-width-1; i+=s){
    const prev=i-s*width
    dist[i]=min(dist[i],1+min(dist[i-s],dist[prev]),1.4142+min(dist[prev-1],dist[prev+1]))
  }
}
function clear(){
  c.fillStyle='#000'
  c.fillRect(-margin,-margin,width,depth)
}
clear()
const lanes=[
  ['M362 399 Q301 424 293 470 T254 516 M355 402 Q315 350 348 321',9],
  ['M479 408 Q581 383 629 449 C672 500 584 535 676 576 Q749 610 805 652 L799 661',11],
  ['M805 652 C855 628 968 651 979 588 S958 501 1039 512 L1060 510',12],
  ['M614 430 Q645 377 721 400 C802 427 671 438 784 477 Q858 514 984 511',9],
  ['M738 425 Q845 364 935 420 T1013 504',8],
  // Turn both ends of the promenade onto the landing above the stair.
  ['M423 224 Q568.35 288.6 728.14 272.88 C751 270 752 256 778 256 S802 270 818.76 269.24 Q963.4 264.6 1085 251',11],
  ['M1152 506 L1207 503 M1175 505 C1166 554 1189 608 1156 677 Q1149 731 1271 733 L1531 735 M1179 560 H1530 M1350 538 V577',10],
  ['M775 745 C778 808 856 806 759 882 Q707 919 621 936 M755 885 Q863 886 913 942 M819 793 Q932 828 1005 880 L1151 915 M562 800 Q684 794 726 843 L796 854 M798 848 Q909 813 1049 873',16],
  ['M42 789 Q151 780 244 774 T400 702 Q467 678 574 743',8],
]
for(const [d,w] of lanes) line(d,w,land)
const roads=read()
clear()
// Grade a broad swath around each trail before applying its painted edge.
for(let i=14;i>=0;i--) {
  const g=Math.round(ease(15,1,i)*255)
  for(const [d,w] of lanes)line(d,w+4*i,'rgb('+g+',0,0)')
}
const grading=read()
clear()
for(const {d,flooded} of fields) {
  if(!flooded) shape(d,'rgb('+[65,103,143,187,219][floor(random()*5)]+',0,0)')
}
for(const {d} of fields)line(d,8,'#00ff00')
const plots=read()
clear()
shape(island,land)
const garden=read()
function terrace(u,v,x,y,w,h,fade){
  return ease(fade,0,max(abs(u-x)-w/2,abs(v-y)-h/2))
}
const stride=width/spacing+1
const heights=new Uint8Array(stride*(depth/spacing+1))
const colors=c.createImageData(width,depth)
for(let y=0;y<depth;y++)for(let x=0;x<width;x++){
  const u=x-margin, v=y-margin, i=y*width+x, p=i*4
  const broad=noise(u,v,53), mid=noise(u,v,20), small=noise(u,v,6), grain=noise(u,v,2)
  const d=(mask[p] > 127 ? 1 : -1)*dist[i] + small*.84+grain*.52
  const road=roads[p]/255, isGarden=garden[p]/255
  const wild=ease(406,218,u)*ease(788,660,v)
  const outer=ease(0,138,max(-u,u-1536,-v,v-1024))
  const rolling=.52+.48*broad+.25*mid+.08*small
  let h=1.44 + rolling*2.1 + mid*.28 + small*.11
  h+=max(wild,outer)*(3+rolling*6.6)
  h=mix(h,1.36+max(0,rolling)*3.65*ease(636,395,v),isGarden)
  h=mix(h,1.25+mid*.13,grading[p]/255*.73)
  const farm=ease(699,790,v)*ease(641,477,u)
  h=mix(h,.55+plots[p+1]*.002,farm)
  h=mix(h,market,terrace(u,v,867,837,623,230,60))
  for(const [ax,ay,bx,by] of bridges){
    for(const [a,b] of [[ax,ay],[bx,by]]) h=mix(h,1.2,terrace(u,v,a,b,20,22,25))
  }
  h=mix(h,palace,terrace(u,v,778,134,676,258,32))
  h=mix(h,court,terrace(u,v,1349,509,362,451,30))
  h=mix(h,1.7,terrace(u,v,930,483,65,60,21))
  // Narrow grassy lips, then a longer climb into the grove and knolls.
  const bank=ease(-2,8,d)
  h=mix(-.26,.91,bank)*min(1,h/.91)+max(0,h-.91)*ease(1,36+wild*28,d)
  h-=.7*ease(0,-42,d)
  // The wooden quay covers v=931..945. Continue the selling floor to its
  // landward edge, then drop the bank beneath the planks and wet steps.
  const frontage=terrace(u,v,942,928,238,52,14)
  if(frontage)h=mix(h,mix(market,-.64,ease(932,942,v)),frontage)
  // Cut the short inlet below the nine steps of the south palace landing.
  // Let the banks flare out into the original river without moving the terrace.
  if(v>=258 && v<300 && abs(u-778)<38){
    const half=15+max(0,v-271)*.34
    const bed=max(-.8,palace-(v-258)*.21)
    h=mix(h,min(h,bed),ease(half+12,half,abs(u-778)))
  }
  for(const [a,b,w,l,top,n] of tanks){
    const rim=max(abs(u-a)-w/2,abs(v-b)-l/2)
    if(rim<6)h=mix(-.94,top,ease(-n*2.25,3,rim))
  }
  if(x%spacing===0 && y%spacing===0) heights[y/spacing*stride+x/spacing]=min(255,max(0,Math.round(h*16)+16))
  let rgb=[110,151,58]
  function wash(col,t){for(let j=0;j<3;j++)rgb[j]=mix(rgb[j],col[j],t)}
  wash([37,102,70],max(wild,outer*.8))
  wash([179,176,71],ease(.15,.95,broad+.47*mid))
  wash([44,107,64],ease(-.24,-.92,mid+small*.4)*.73)
  wash([214,170,103],terrace(u,v,870,843,523,170,48)*.8)
  wash([160,183,52],farm)
  if(plots[p]) {
    wash([245,198,51],plots[p]/245)
    wash([75,123,40],.22*max(0,sin(v*1.36+u*.34+mid)))
  }
  wash([73,119,43],plots[p+1]/255)
  wash([227,167,83],plots[p+1]/255*ease(.4,.9,plots[p+1]/255)*.71)
  wash([205,163,89],ease(5,1,d+small)*.89)
  wash([66,93,67],ease(2.4,-.4,d))
  // Damp, shaded cut faces along the sides of the royal landing.
  if(v>256 && v<300 && abs(u-778)<44){
    const inlet=ease(44,24,abs(u-778))*ease(256,267,v)*ease(300,288,v)
    wash([35,80,63],inlet*ease(1.72,.35,h+.19*small))
  }
  wash([233,179,109],road*.94)
  if(frontage){
    // Continue the broken diagonals of sunlight across the earth between
    // the cloth roofs and the planks. Leave a cool, wet edge below the deck.
    const slash=v+.32*u+grain*.65
    const shade=ease(.27,-.32,noise(u*.32,slash,10)+small*.21)
    wash([202,162,108],frontage*.63)
    wash([66,91,96],frontage*shade*.83)
    wash([31,67,64],frontage*ease(1.22,.55,h+small*.08))
  }
  const variation=mid*10+small*9+grain*8+(random()-.5)*11
  for(let k=0;k<3;k++)colors.data[p+k]=rgb[k]+variation
  colors.data[p+3]=255
}
c.putImageData(colors,0,0)
writeFileSync(output('relief.bin'),heights)
writeFileSync(output('banks.webp'),canvas.toBuffer('image/webp',93))
