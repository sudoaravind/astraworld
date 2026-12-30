// A few loaded strokes can change the hue of a whole plane. The value
// of a mark controls which pigment is applied, rather than its brightness.
float ease(float x){return smooth(0,1,x);}
float arch(float x,float y,float r){return smooth(r,.22f*r,fabsf(x-y));}
float pool(float u,float v){
    float paper=patch(.23f*u+.09f*v,.29f*v);
    float pool=u+.46f*v+.48f*sinf(.95f*v-.4f*u)+paper*.6f;
    float branch=patch(.34f*u-.309f*v,.51f*v+.17f*u);
    float wet=pool+.38f*branch;
    // Clear patches in the west alternate with long distances in shade.
    float value;
    if(region==0) value=max({arch(wet,1.1f,7.7f),arch(wet,-12.f,3.21f)*.67f,arch(wet,14.8f,8.1f)});
    if(region==1) value=max({arch(wet,-5,9.5f),arch(wet,3.6f,5.8f),arch(wet,14,8.5f),arch(wet,-17.f,2.f)});
    if(region==2) value=max({arch(wet,-1.1f,9.9f),arch(wet,-13.f,6.5f),arch(wet,10.f,9.6f)});
    return .05f+.95f*smooth(.27f,.61f,value+.22f*paper+.28f*branch+.114f*patch(.9f*u,v*1.31f));
}
struct Palette {int ink,half,sun,warm;};
Palette colour(int m){
    if(m==gold||m==brass)return m==brass?Palette{0x322434,0x91543a,0xefad55,0xffefa5}:Palette{0x4d3032,0xb87635,0xf4b853,0xffeba3};
    if(m==jade)return {0x0c2539,0x154d58,0x318775,0xb9cd77};
    if(m==rust)return {0x381535,0x85263d,0xe43f22,0xff8643};
    if(m==coir)return {0x362138,0x865740,0xd6904a,0xffda88};
    if(m==peg||m==endgrain)return {0x241c2b,0x63363b,0xa35c39,0xec9d4f};
    if(m==sand||m==granite)return {0x292b42,0x9c6955,0xe5a660,0xffed9c};
    if(m==gneiss)return {0x162534,0x485053,0xb5764c,0xffce7c};
    if(m==laterite)return {0x222135,0x83403b,0xce6d38,0xfeb45a};
    if(m==red||m==band)return {0x28122d,0x701b29,0xb43720,0xf77b31};
    if(m==fresh)return {0x382137,0xb46849,0xf7bb75,0xffed9d};
    if(m==plank||m==road){
        if(region==0)return {0x201b31,0x85524c,0xd57f4c,0xffcd75};
        if(region==1)return {0x2d202c,0x9c6140,0xe3a459,0xffdc86};
        return {0x351b34,0x915042,0xd37a3c,0xfbc567};
    }
    if(m==polish)return {0x271b33,0x995143,0xf39947,0xffe699};
    if(m==ironwood&&region!=2)return {0x0f1425,0x492937,0x8d4032,0xff9e44};
    if(region==0)return {0x17132a,0x542d43,0xa45135,0xffae53};
    if(region==1)return {0x170f20,0x5b292c,0x9b4727,0xf89b49};
    return {0x18162a,0x652337,0xab4630,0xf39038};
}
V paint(Chart &q,float a,float b){
    auto &p=q.p;
    V P=mix(mix(p[0],p[1],a),mix(p[3],p[2],a),b),n=q.n;
    float X=P.x,Y=P.y,Z=P.z;
    int m=q.mat,idx=q.id;
    bool metal=(m==gold||m==brass), stone=m>=gneiss&&m<=sand, deck=m==plank||m==fresh||m==road;
    float s=noise(idx),g=noise(idx+639),u=q.offset+a*q.du,v=b*q.dv;
    if(stone&&fabs(n.z)<.81f){u=(fabs(n.y)>.55f?X:Y);v=Z;}
    if(m==endgrain){u=X;v=Z;}
    if(metal&&fabs(n.z)<.7f){u=X-Y*.94f;v=Z;}
    float U=u+s*3.8f, B=v+g*3.47f;
    float knot=expf(-sq(2.04f*(u-.24f-3.7f*s))-sq((v-q.dv*.53f)*8.1f));
    float Vv=B+.035f*sinf(U*2.1f+v*3)+.008f*sinf(U*6.3f+v*13)+.073f*knot;
    if(stone)Vv=B*.72f+U*.144f;
    float wash=patch(U*.258f,Vv*.49f);
    float cut=patch(U*.32f-.27f,Vv*.61f+.013f*U);
    float dry=patch(U*.87f,Vv*1.36f-.37f);
    float point=patch(U*2.9f,Vv*4.54f-.44f*U);
    float marks=wash*.63f+cut*.54f+dry*.29f+.08f*point;
    float br=.23f*marks+.14f*wash+.03f*point;
    // Paint in planes with only a few sharp facets between. A long region of
    // shade connects the underside, pillars and one end of the rail.
    float sky=.001f,weight=.001f;
    for(int i=1;i<10;i++){
        float w=max(0.f,n.dot(beams[i].dir));weight+=w;
        if(w>0)sky+=w*beams[i].visibility(P+n*.03f);
    }
    sky/=weight;
    float tr=(6-Z)/beams[0].dir.z;
    float opening=pool(X+tr*beams[0].dir.x,Y+tr*beams[0].dir.y);
    float inc=max(0.f,n.dot(beams[0].dir));
    float sun=beams[0].visibility(P+n*.017f);
    float projection=opening*sun;
    float lamp=projection*min(1.f,inc*1.68f);
    float energy=.5f*sky+.39f*lamp+.17f*inc+.16f*(s-.5f)+.078f*n.z;
    float side=smooth(-.08f,.84f,n.x+.27f*n.y+.35f*n.z);
    float over=smooth(-.68f,.35f,n.z);
    float valley=smooth(5.f,.38f,Z);
    float stroke=smooth(.11f,.24f,marks);
    float paint=smooth(.5f,.59f,cut+.22f*point);
    float cool=smooth(-.07f,-.2f,marks);
    float light=sat(.285f*energy+.42f*lamp+.23f*inc*sun+br*.4f);
    Palette t=colour(m);
    V deep=hex(t.ink), mid=hex(t.half), bright=hex(t.sun),top=hex(t.warm);
    V blue=hex(region==0?0x265570:region==1?0x275056:0x285463);
    V sea=hex(region==0?0x389788:region==1?0x58a686:0x449e92);
    float rim=smooth(.05f,.008f,min(v,q.dv-v)+.025f*dry);
    // Use the same cool blue ground in the timber and the reflection.
    V shade=mix(deep,mid,sat(.135f+.37f*sky+.12f*inc+.16f*br+.075f*stroke-.111f*cool));
    float cyan=sat(.15f+.29f*side-.19f*n.z+.11f*cool+.14f*dry+.17f*valley);
    if(metal||m==red||m==rust)cyan*=.53f;
    shade=mix(shade,blue,cyan*.94f);
    shade=mix(shade,deep,.72f*sat(1-sky)*(.76f+.21f*cool));
    shade=mix(shade,mid,.235f*stroke*over);
    shade=shade+V{12,7,11}*(.69f*wash+.42f*cut+.38f*dry+.28f*paint);
    float slope=sat(.56f*inc+.26f*n.z+.19f*br+.063f*noise(idx*7));
    float value=sat(.25f+slope+.18f*stroke-.17f*cool+.09f*br);
    V ochre=mix(mid,bright,value);
    float glaze=sat(.09f+.69f*smooth(.59f,1.15f,energy+.3f*br+.115f*stroke-.083f*cool)+.094f*dry);
    ochre=mix(ochre,top,glaze*(metal?.67f:.46f));
    ochre=ochre+V{21,22,16}*(.47f*cut+.41f*dry+.22f*wash+.13f*point);
    // Very short, broken blades from the brighter paint, catching an edge.
    float spec=paint*sat(.24f+.62f*stroke+.22f*dry);
    float line=stripe(v-.019f-.012f*dry,.008f,.006f)*smooth(-.49f,.31f,cut);
    if(stone){line=0;rim=0;}
    if(deck){
        float path=region==2?stripe(fabsf(Y)-.62f+.065f*dry,.13f,.31f):arch(Y+.14f*wash,0,1.76f);
        ochre=mix(ochre,top,.31f*path);
        shade=mix(shade,hex(0xcb8757),.15f*path*(.5f+.5f*stroke));
    }
    if(region==0){
        float window=smooth(-.17f,.01f,.36f*X+.38f*Y+.63f*Z-3.64f+.087f*cut+.046f*dry);
        lamp*=1-.90f*arch(X,0,3.7f)*(1.f-window)*smooth(-.65f,-1.3f,Y)*smooth(5.9f,6.24f,Z);
    }
    // A tree shadow sweeps diagonally over the rail. Leave the cap
    // exposed to the last band of sunlight at the end of the day.
    if(region==1){
        float f=Z+.33f*X-.40f*Y+.08f*wash+.044f*dry;
        float slant=arch(f,5.88f,.83f)*arch(X,0,8.f);
        lamp*=1-.73f*slant;
    }
    if(region==2){
        float f=Z-.52f*X+.11f*Y+.078f*wash+.063f*cut;
        lamp*=1-.88f*smooth(4.89f,5.16f,f)*smooth(6.26f,5.97f,f);
    }
    float lit=sat(.13f*light+.65f*lamp+.30f*smooth(.32f,.64f,lamp+.32f*br));
    if(lamp<.025f)lit*=.29f;
    V c=mix(shade,ochre,lit);
    c=mix(c,top,sat((.3f*spec+.37f*line+.14f*rim*paint)*(.03f+.97f*lit)));
    if(m==blossom){
        V ruby=mix(hex(0x9e2752),hex(0xed536e),s);
        return mix(ruby,mix(hex(0xff8e92),hex(0xffdb9f),lit),sat(b+.24f*cut+.19f*lamp-.17f));
    }
    if(metal){
        float hot=smooth(.45f,.7f,.56f*sinf(X*19+Y*9.5f+Z*2.7f)+.47f*wash+.27f*dry+.25f);
        c=mix(c,hex(0x307b73),smooth(.34f,.81f,cut-.28f*wash)*.56f);
        c=mix(c,hex(0xffe98f),(.05f+.57f*lit)*hot);
    }else if(m==panel||m==flower){
        float dry2=patch(5*v,6.5f*u),scrape=patch(u*1.67f,v*3.4f);
        c=enamel(m,a+.0029f*point+.001f*wash,b+.0017f*scrape);
        float fade=smooth(.34f,.86f,dry2+.34f*scrape);
        c=mix(c,mid,.53f*fade+.075f*rim);
        float flash=smooth(.13f,.55f,b-.63f*a+.11f*scrape);
        c=mix(c*V{.61f,.53f,.67f}+V{2,9,17},c*V{1.15f,1.08f,.97f}+V{12,5,3},sat(.15f+.55f*lit+.29f*flash+.23f*scrape+.11f*dry2));
        c=mix(c,top,.23f*flash*spec);
    }else if(m==band&&fabs(n.y)>.86f){
        float h=X*4.1f;
        float d=fabsf(h-floorf(h)-.5f)+fabsf(b-.5f)*.73f;
        float print=sat(stripe(d-.303f,.024f,.05f)+stripe(d,.093f,.03f)+stripe(b-.921f,.026f,.024f)+stripe(b-.079f,.026f,.024f));
        c=mix(c,mix(hex(0x995a35),hex(0xffde79),lit),sat(.89f+.2f*dry)*print);
    }else if(m==coir)c=c*(.95f+.148f*sinf(240*u+89*v));
    else if(!stone){
        float crack=stripe(Vv-.41f-.056f*sinf(3.f*U)-.004f*point,.004f,.003f);
        c=mix(c,deep,sat(.17f*smooth(-.47f,-.75f,dry+.18f*point)+.39f*knot+crack*.29f));
        if(deck)c=c*(1-.45f*smooth(.033f,.005f,min(v,q.dv-v)));
    }
    if(!stone && !metal && m!=panel && m!=flower && m!=band && m!=coir){
        // A few streaks of pigment switch temperature entirely. Stagger
        // the loads of cool and warm colour along the blade of the brush.
        float blade=patch(.49f*U+1.48f,Vv*1.27f-.09f*U);
        float bristle=patch(.42f*U-1.08f,Vv*2.04f+.065f*U);
        float gate=smooth(-.21f,.21f,cut+.4f*wash);
        float wet=smooth(.31f,.48f,blade+.26f*bristle+.09f*point);
        float edge=smooth(.6f,.67f,bristle+.15f*cut);
        V och=mix(hex(0xb95538),hex(0xffbd56),smooth(.06f,.24f,blade+cut*.6f));
        V bice=mix(hex(0x512c4c),hex(0x24546c),smooth(-.29f,.4f,bristle+.48f*side));
        float cutLoad=(m==jade||m==rust||m==red)?.41f:1.f;
        float quiet=sat(sky*1.5f+.25f);
        if(deck)quiet*=.55f;
        c=mix(c,mix(bice,och,lit),(.072f+.34f*gate)*wet*quiet*cutLoad+.35f*edge*quiet*cutLoad);
        c=mix(c,mix(hex(0x130e25),hex(0x8e322a),lit),.30f*quiet*smooth(-.36f,-.64f,blade+.27f*wash));
        c=mix(c,mix(hex(0x579797),hex(0xffde78),lit),.34f*spec*wet*quiet);
    }
    // Horizontal water light breaks up the grain on the underside.
    // Still jade light reaches the fascia. Flecks turn across a long
    // brush stroke where the pier meets the water, then die out in shade.
    float tide=patch(.316f*X,Z*1.024f+.075f*X+.22f*Y);
    float cross=patch(X*.41f+Y*.097f,Z*1.89f+.14f*Y);
    float surf=sin(12.2f*Z+1.34f*X+.65f*Y+.54f*cross+.27f*wash);
    float wave=smooth(.56f,.84f,.62f*surf+.44f*cross+.21f*dry+.21f);
    float back=sat(.57f*valley+.29f*side+.36f*sat(-n.z)+.18f*n.y);
    float flood=valley*sat(.22f+.23f*cross+.52f*wave+.12f*cut);
    c=mix(c,sea,back*sat(.33f*flood+.18f*valley+.19f*wave)*(1-.59f*lit));
    c=c+V{36,37,21}*(wave*valley*sat(.33f+cross+.38f*dry));
    if(!metal && m!=flower && m!=panel){
        float glint=smooth(.32f,.51f,tide+.12f*dry+.053f*point);
        float fleck=smooth(.4f,.53f,cross+.12f*dry);
        float d=sat(1.17f-.22f*Z)*max(0.f,.55f-.26f*n.z-.21f*n.y);
        V light=mix(hex(0x3b9e99),hex(0xffdd81),smooth(.21f,.62f,lit+.2f*wash));
        c=mix(c,light,d*(.42f*glint+.34f*glint*fleck+.17f*wave));
    }
    if(stone||m==teak||m==ironwood){
        // Moss lingers in the dark end grain and lichen breaks across the cap.
        float bank=Z-.34f+.12f*dry+.16f*wash+.083f*cut;
        float topcoat=(region==0?.74f:.43f)*smooth(.45f,.78f,patch(.51f*X+Y,.36f*Z)+.21f*point+.21f*dry)*sat(n.z+.25f);
        float green=max(smooth(.32f,-.03f,bank),topcoat);
        V moss=mix(hex(0x143f3f),hex(0x798a35),sat(.74f*lit+.41f*cut+.18f*stroke));
        c=mix(c,moss,green*.82f);
        c=mix(c,hex(0xc5c958),green*lit*.59f*smooth(.11f,.55f,point+.43f*cut));
    }
    if(Z<.22f)c=mix(c,hex(0x0a2834),.74f*smooth(.23f,.015f,Z+br*.17f));
    return c;
}
