// A parakeet in the water lilies. All outlines are drawn here, in ink, on red lime.
const {createCanvas,Path2D}=require('../cache/node_modules/@napi-rs/canvas')
const fs=require('node:fs')
const canvas=createCanvas(1024,1536),ctx=canvas.getContext('2d')
const ink='#401c23',red='#b13c22',rust='#7c2821',rose='#da5034',light='#ffe4a2',yellow='#fcb741',ochre='#d8842f',teal='#116164',leaf='#638e51',blue='#073842',mint='#8dba83'
function path(d,f,s=ink,w=7){
 const p=new Path2D(d)
 if(f){ctx.fillStyle=f;ctx.fill(p)}
 if(s){ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=s;ctx.stroke(p)}
}
function dot(x,y,r,f,s=ink,w=4){
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=f;ctx.fill()
 if(s){ctx.lineWidth=w;ctx.strokeStyle=s;ctx.stroke()}
}
function at(x,y,a,s,fn){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);fn();ctx.restore()
}
function flower(x,y,s){
 at(x,y,0,s,()=>{
  for(let j=-3;j<=3;j++)at(0,0,j*.426,1-.071*Math.abs(j),()=>{
    path('M0 0 Q-60 -44 0 -134 Q59 -43 0 0',j%2?yellow:light,ink,5)
    path('M0 -6 Q-22 -44 0 -91 Q25 -43 0 -6',rose,null)
    path('M-8 -28 Q-14 -48 -1 -71',null,light,4)
  })
  path('M-76 -12 Q-22 -25 0 -6 Q37 -29 76 -12 Q-2 46 -76 -12',leaf)
  dot(0,-9,17,ochre);dot(-5,-14,7,light,null)
 })
}
function leafTip(x,y,a,s){
 at(x,y,a,s,()=>{
 path('M-2 2 C-86 -24 -69 -139 0 -202 C-17 -121 86 -72 -2 2',teal,ink,6)
 path('M-1 -2 C-49 -43 -36 -96 -12 -146 Q-26 -90 -1 -2',mint,null)
 path('M0 0 Q-22 -48 -14 -109',null,yellow,4)
 })
}
ctx.fillStyle=rust;ctx.fillRect(0,0,1024,1536)
for(let j=0;j<3;j++){
 ctx.lineWidth=j===1?20:5;ctx.strokeStyle=j===1?ochre:light;ctx.strokeRect(24+29*j,24+29*j,976-58*j,1488-58*j)
}
ctx.fillStyle=red;ctx.fillRect(88,88,848,1360)
for(const k of [53,971])for(let i=0;i<23;i++)dot(k,54+65*i,8,light,ink,3)
for(const k of [53,1483])for(let i=0;i<13;i++)dot(122+65*i,k,8,light,ink,3)
for(const x of [142,882])for(const y of [142,1394])at(x,y,0,.49,()=>{
 for(let i=0;i<8;i++)at(0,0,i*Math.PI/4,1,()=>path('M0 0 Q-46 -50 0 -96 Q44 -50 0 0',yellow,ink,5))
 dot(0,0,40,teal);dot(0,0,19,light)
})
path('M144 922 C61 302 398 147 524 142 C852 207 947 555 866 880 Q862 1329 511 1396 Q111 1279 144 922Z',rust,ochre,9)
path('M167 921 C105 357 395 176 524 166 C837 249 920 543 846 882 Q824 1312 511 1375 Q143 1255 167 921Z',red,yellow,4)
for(let j=0;j<44;j++){let t=j*Math.PI/22;dot(511+327*Math.cos(t),739+525*Math.sin(t),5,light,null)}
// Stems grow from one pool. Leave the ochre ground open between the beak and the flower.
path('M391 1283 Q134 1077 256 713 Q306 540 205 574 Q153 593 176 651 M236 1033 Q97 815 174 691 M520 1307 Q720 1220 775 889 Q796 754 845 686',null,ink,21)
path('M391 1283 Q134 1077 256 713 Q306 540 205 574 Q153 593 176 651 M236 1033 Q97 815 174 691 M520 1307 Q720 1220 775 889 Q796 754 845 686',null,yellow,9)
leafTip(221,904,.67,.79);leafTip(239,780,-.535,.64);leafTip(749,1045,1,.84);leafTip(775,898,-.614,.74);leafTip(846,689,-.64,.61)
flower(839,692,.678);flower(176,705,.536);flower(319,1155,.91)
path('M237 1086 Q268 971 708 870 Q785 852 883 783 Q857 824 763 881 Q450 977 237 1086',ochre)
path('M313 1031 Q442 974 713 893',null,light,6)
// Long, overlapping flight feathers.
path('M571 823 Q540 1105 789 1331 L747 1200 L846 1307 Q713 1048 672 777Z',teal)
path('M619 921 Q649 1130 765 1267 Q643 1157 591 967',mint,null)
path('M650 893 Q656 991 798 1219',null,yellow,10)
path('M517 818 L519 922 Q534 940 538 973 L502 943 L458 961 Q461 940 494 925 L480 841 M604 839 L601 898 L637 938 Q604 934 592 923 L559 951 Q556 930 577 904 L562 840',ochre,ink,8)
path('M420 548 C311 732 348 951 570 883 Q643 867 682 764 Q680 600 549 469Z',mint,ink,11)
path('M401 646 Q321 828 509 861 Q351 845 401 646',light,null)
path('M414 588 Q496 616 528 480 C626 473 649 367 584 311 C497 234 338 310 350 414 Q364 457 393 504Z',leaf,ink,10)
path('M355 388 C419 269 567 286 591 361 Q508 280 355 388',mint,null)
path('M381 468 Q506 557 569 480 Q502 604 406 523Z',ink,ink)
path('M407 537 Q521 614 591 469 Q543 626 413 563Z',rose,ink,5)
path('M373 402 C293 346 244 464 301 534 C296 471 372 491 385 449Z',rose,ink,11)
path('M299 488 Q276 401 347 402',null,yellow,8)
path('M310 497 Q356 526 381 453 Q341 482 310 497Z',ochre)
path('M391 397 Q439 352 506 383 Q451 446 391 397',light,ink,8)
dot(435,393,27,yellow);dot(432,393,16,ink);dot(425,388,6,light,null)
path('M388 370 Q448 325 529 361 M463 411 Q499 404 525 376',null,ink,5)
path('M472 608 C571 459 689 561 690 717 Q701 870 764 1060 Q651 951 523 861 Q436 785 472 608Z',teal,ink,12)
path('M500 738 Q540 848 720 984 Q656 838 627 665',blue,ink,6)
for(let i=0;i<4;i++)at(515+i*39,685-i*17,-.613+i*.107,1,()=>{
 path('M0 0 Q-48 105 18 222 Q27 92 0 0Z',i%2?teal:leaf,ink,4)
 path('M-3 55 L12 184',null,yellow,4)
})
path('M460 713 Q408 515 556 530 Q657 539 673 697 C628 713 617 668 607 668 C603 735 570 774 531 749 Q530 711 503 692 Q503 724 460 713',leaf,ink,9)
for(let j=0;j<3;j++)for(let i=0;i<4-j;i++)at(498+38*i+12*j,575+40*j,-.38,.81,()=>path('M-17 0 Q0 49 17 0 Q0 19 -17 0',light,null))
path('M404 589 Q458 621 490 595',null,yellow,8)
for(let j=0;j<7;j++)dot(411+j*12,604+9*Math.sin(j*.53),5.9,light,ink,2)
flower(507,1298,1.23)
for(let j=0;j<3;j++)path('M339 '+(1330+j*14)+' q75 -12 143 0 t130 0',null,j==1?light:ochre,4)
fs.writeFileSync('export/Parakeet.png',canvas.toBuffer('image/png'))
const p=ctx.getImageData(0,0,1024,1536).data, out=Buffer.alloc(1024*1536*3)
for(let i=0,j=0;i<p.length;i+=4){out[j++]=p[i];out[j++]=p[i+1];out[j++]=p[i+2]}
fs.writeFileSync('cache/art.bin',out)

// Three lengths of dyed cloth. Keep the weft continuous across all folds.
const weaves=Buffer.alloc(3*384*640*3)
for(let sheet=0;sheet<3;sheet++){
 ctx.resetTransform()
 ctx.fillStyle=['#b72932','#126354','#b62329'][sheet]
 ctx.fillRect(0,0,384,640)
 const edge=sheet===1?'#113b3c':'#671526'
 for(let side of [0,1]){
   ctx.save()
   if(side){ctx.translate(384,0);ctx.scale(-1,1)}
   ctx.fillStyle=edge;ctx.fillRect(7,0,16,640)
   ctx.fillStyle=ochre;ctx.fillRect(6,0,3,640)
   ctx.fillStyle=light;ctx.fillRect(22,0,2,640)
   for(let j=0;j<=20;j++)dot(15.5,j*32,3.7,yellow,null)
   if(sheet<2){
      path('M48 0L48 78Q84 124 104 90 M35 584Q41 497 72 492Q115 490 108 447',null,ochre,3)
      at(96,441,.55,.22,()=>flower(0,0,1))
   }
   ctx.restore()
 }
 for(let [y,h,tint] of [[11,15,ochre],[28,5,light],[562,49,edge],[559,5,ochre],[610,4,light],[621,10,ochre]]){
   ctx.fillStyle=tint;ctx.fillRect(0,y,384,h)
 }
 for(let j=0;j<8;j++)at(24+j*48,587,0,1,()=>{
   path('M-24 0L0 -18L24 0L0 18Z',ochre,null)
   path('M-16 0L0 -11L16 0L0 11Z',teal,null)
   dot(0,0,4.5,light,null)
 })
 ctx.save()
 if(sheet===2){
   ctx.translate(0,74);ctx.scale(1,.34)
   for(let i=0;i<3;i++){
     let y=20+i*370
     path('M192 '+y+'q-72 168 0 316q76 -111 0 -316Z',edge,ochre,5)
     flower(192,y+231,.88)
   }
   ctx.restore()
 }else{
   at(192,226,0,1,()=>{
     path('M0 -173 C-12 -79 -125 -39 -113 26 Q-103 117 0 145 Q105 115 111 26 C121 -47 21 -79 0 -173Z',edge,ochre,6)
     path('M0 -123 Q-137 39 0 110 Q135 39 0 -123Z',sheet===0?teal:rust,yellow,3)
     flower(0,43,.725)
     for(let i=0;i<5;i++)dot(0,163+i*13,4.3-i*.52,i===1?light:yellow,null)
   })
   for(let x of [162,192,222])flower(x,521,x===192?.31:.195)
   ctx.restore()
 }
 const data=ctx.getImageData(0,0,384,640).data
 for(let i=0,j=sheet*384*640*3;i<data.length;i+=4) {
   weaves[j++]=data[i];weaves[j++]=data[i+1];weaves[j++]=data[i+2]
 }
}
fs.writeFileSync('cache/cloth.bin',weaves)
