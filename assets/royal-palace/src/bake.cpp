// A directional paint bake for the north palace. All lengths are metres.
#include <cmath>
#include <array>
#include <algorithm>
#include <vector>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <cstdint>
using namespace std;
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float a)const{return{x*a,y*a,z*a};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 float len()const{return sqrtf(dot(*this));}
 V unit()const{return *this*(1/max(.000001f,len()));}
};
float sat(float x){return clamp(x,0.f,1.f);}
float ramp(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
float fpart(float x){return x-floorf(x);}
float noiseId(int x,int y=0){
 uint32_t b=uint32_t(x)*0xcf1bbcddu+uint32_t(y)*0x3779b1u;b^=b>>16;b*=0x7feb352d;b^=b>>15;b*=0x846ca68b;b^=b>>16;return (b>>8)*(1.f/16777216);
}
V rgb(int n){return{float(n>>16),float((n>>8)&255),float(n&255)};}
V mix(V a,V b,float t){return a+(b-a)*t;}
float ds(float x){return min(fpart(x),1-fpart(x));}
struct In {V p;float u,v;};
struct Rect{
 int first,n,k;float priority;
 V O,U,W,N;float a,b;
 int w,h,x,y; float density;
 int panel=-1;
 float rise=0;
};
struct Val{float u,v;V col;};
vector<In> ps;
vector<Rect> faces;
vector<Val> result;
int dim,skip,pad;
enum {TEAK, EBONY, RED, GRIT, LIME, JADE, BRICK, TILE, BRASS, FRET, LOTUS, WET, FLOOR, CLOTH, GREEN, IVORY, ART, FIRE, BLUE, BEAD, PETAL, SILK, SLATE, KNOT, BUD};
struct Relief{
 int w,h;float scale;V X,Y,Z;
 vector<float> depths;
 V project(V p)const{
    p=p-V{0,21,3};return{X.dot(p)+w*.5f,Y.dot(p)+h*.5f,Z.dot(p)};
 }
 void triangle(V a,V b,V c){
    int x0=max(0,int(ceilf(min({a.x,b.x,c.x})))),x1=min(w-1,int(max({a.x,b.x,c.x})));
    int y0=max(0,int(ceilf(min({a.y,b.y,c.y})))),y1=min(h-1,int(max({a.y,b.y,c.y})));
    V d=b-a,e=c-a;float det=d.x*e.y-d.y*e.x;if(fabs(det)<.00001f)return;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float s=((x-a.x)*e.y-(y-a.y)*e.x)/det,t=((y-a.y)*d.x-(x-a.x)*d.y)/det;
      if(s>=0&&t>=0&&s+t<=1.00001f)depths[y*w+x]=max(depths[y*w+x],a.z+s*d.z+t*e.z);
    }
 }
 void init(V light,int rate){
    scale=rate; Z=light.unit();X=V{0,1,0}.cross(Z).unit()*scale;Y=Z.cross(X);
    w=212*rate;h=int((206*fabs(Y.x)+88*fabs(Y.y)+18*fabs(Y.z))+3);
    depths.assign(w*h,-400);
    for(auto &r:faces){
        auto p=&ps[r.first];V a=project(p->p),b=project(p[1].p);
        for(int i=2;i<r.n;i++){V c=project(p[i].p);triangle(a,b,c);b=c;}
    }
 }
 float exposed(V p)const{
    V q=project(p);int x=int(q.x+.5f),y=int(q.y+.5f);
    if(unsigned(x)>=unsigned(w)||unsigned(y)>=unsigned(h))return 1;
    return (depths[y*w+x]-q.z)<1.24f/scale;
 }
};
array<Relief,10> maps;
void frames(){
 for(auto &r:faces){
    auto p=&ps[r.first];V n={},u={};
    for(int i=0;i<r.n;i++){
        V a=p[i].p-p[0].p,b=p[(i+1)%r.n].p-p[0].p;
        n=n+a.cross(b);if((b-a).len()>u.len())u=b-a;
    }
    r.N=n.unit();
    if((fabs(r.N.z)>.99f&&r.k==LOTUS)||r.k==ART||r.k==TILE||r.k==SILK)u=p[1].p-p[0].p;
    if(r.k==TILE)u=fabs(r.N.x)<fabs(r.N.y)?V{1,0,0}:V{0,1,0};
    if(r.k==ART&&fabs(r.N.z)<.01f)u=V{0,0,1}.cross(r.N);
    if(r.k==SLATE||r.k==FLOOR||r.k==BRICK||r.k==WET||r.k==GRIT||r.k==JADE){
        if(fabs(r.N.z)>.998f)u={1,0,0};
        else if(fabs(r.N.z)<.001f)u=V{0,0,1}.cross(r.N);
    }
    r.W=r.N.cross(u).unit();r.U=r.W.cross(r.N);
    if((r.k==FRET||r.k==LOTUS)&&(r.W.z<-.999f||r.W.y<-.999f)){r.U=r.U*-1;r.W=r.W*-1;}
    float x0=1e6,y0=1e6,x1=-1e6,y1=-1e6;
    for(int i=0;i<r.n;i++){
        V a=p[i].p-p[0].p;
        float x=r.U.dot(a),y=r.W.dot(a);x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);
    }
    r.O=p[0].p+r.U*x0+r.W*y0;r.a=x1-x0;r.b=y1-y0;
    float d=r.priority;
    if(r.k==ART||r.k==FRET)d=0;
    if(r.k==TEAK&&r.N.z>-.1f&&r.a<5.f&&r.b<.981f&&r.priority>1.2f)d*=2.25f;
    if(r.k==TEAK&&r.a>1.5f&&r.b<.36f&&r.priority<1.2f)d*=1.35f;
    if(r.k==GRIT&&r.a<3.f&&r.b<.85f&&r.priority<=1.4f&&r.O.z>.1f&&r.N.z<.5f)d=0;
    if(r.k==GRIT&&r.b<1.0f&&r.a<1.4f&&r.priority>1.4f)d*=3.2f;
    if(r.k==GRIT&&r.a<2.f&&r.b>.16f&&r.priority<=1.4f)d*=1.6f;
    if(r.k==BRASS&&r.a>1.5f&&r.b<.48f)d=0;
    if((r.k==TEAK||r.k==RED)&&r.a<1.96f&&r.b<.87f&&r.priority>1.33f)d=0;
    if(r.k==GRIT&&r.N.z<.1f&&r.O.z<-1.67f&&r.b<1.8f)d=0;
    if((r.k==TEAK||r.k==RED)&&r.priority<1&&r.a<5.f&&r.b<.42f&&fabs(r.N.z)>.9f)d=0;
    if(r.k==FLOOR&&r.N.z>.99f&&r.O.z>.98f)d*=1.5f;
    if(r.k==FLOOR&&r.N.z>.99f&&r.O.z<.98f)d*=1.27f;
    if(r.k==FLOOR&&r.N.z>.99f&&r.O.z>.39f&&r.O.z<.5f&&fabsf(r.O.x)<30&&r.O.y<41)d*=1.54f;
    if(r.k==GRIT&&r.a>4&&r.N.z>.92f&&r.O.z>0)d*=1.29f;
    if(r.k==GRIT&&r.N.z<-.92f)d*=.2f;
    if(r.N.z<-.91f&&r.k==TEAK)d*=.6f;
    if(r.k==GRIT&&r.b>1.5f&&r.O.z<-1.5f)d*=.59f;
    if(r.k==SLATE&&r.N.z>.99f)d*=1.26f;
    if(r.N.z>.99f&&r.k==BRICK)d*=.14f;
    if(r.k==TEAK&&r.a>1.4f&&r.b<.35f&&r.priority>1.6)d*=1.94f;
    if(r.k==BRICK&&abs(r.O.x)<8.f)d*=2.1f;
    if(r.k==TEAK&&fabsf(r.O.x)>18.f&&r.a>1.8f&&r.b<.24f&&fabs(r.N.z)<.8f)d=0;
    if(r.k==TEAK&&r.N.z<-.91f&&r.b>2)d*=.64f;
    if(r.k==TILE)d*=1.28f;
    if(r.k==SLATE&&fabs(r.N.z)<.98f&&r.a<1.7f)d=0;
    if(r.k==LOTUS)d*=1.47f;
    if(r.k==SLATE)d*=.62f;
    if(r.N.z<-.89f&&r.O.z<1.5f)d=0;
    if(r.k==EBONY)d*=.59f;
    if(r.k==TEAK&&r.a>8)d*=.87f;
    if(r.k==BRICK)d*=1.22f;
    if(r.k==SLATE&&r.priority>3.f&&r.N.z>.9f)d*=1.77f;
    if(r.k==TEAK&&r.a<2.8f&&r.b<1.2f&&r.priority<1.11f&&fabsf(r.N.z)<.5f)d=0;
    if(r.k==BRICK&&r.O.y<-11&&fabsf(r.O.x)<10.f&&fabsf(r.N.z)<.01f)d*=1.31f;
    if(r.k==TEAK&&r.a>1.5f&&r.b<.32f&&r.priority>1.23f&&fabsf(r.U.z)>.9f)d*=2.48f;
    if(r.k==GRIT&&r.N.z<.1f&&r.O.z<-1.67f&&r.b>1.8f&&r.O.y<-11)d*=3.5f;
    if(r.k==GRIT&&r.b>1.5f&&r.O.z<-1.5f)d*=.51f;
    if(min(r.a,r.b)<.125f&&r.a<2.25f&&r.k!=FRET)d=0;
    if(skip&&r.k!=TILE&&r.k!=FLOOR&&r.k!=SLATE&&r.k!=BRICK&&r.k!=GRIT)d=0;
    if(d>0&&r.a<.56f&&r.b<.56f&&r.k!=FRET)d=0;
    if(r.a<.009f||r.b<.009f||r.N.len()<.9f)d=0;
    r.density=d;
 }
}
// The bellied roof has three pitches. Unroll all three onto one continuous
// piece of clay, preserving the actual heights for the light calculation.
// A roof is authored as three rings of four trapezoids. The small dormer
// caps have no ring coordinates and keep their own frame.
void roofFrames(){
    vector<int> rings;
    for(int i=0;i<int(faces.size());i++){
        const auto &r=faces[i];
        if(r.k==TILE && ps[r.first+2].v>0)rings.push_back(i);
    }
    if(rings.size()%12)abort();
    for(int i=0;i<int(rings.size());i+=12)for(int side=0;side<4;side++){
        int index=rings[i+side];
        auto &r=faces[index];
        auto &end=faces[rings[i+side+8]];
        V a=ps[r.first].p,b=ps[r.first+1].p,top=ps[end.first+2].p;
        r.O=(a.dot(r.U)<b.dot(r.U)?a:b);
        r.W=V{-r.N.x,-r.N.y,0}.unit();
        r.b=r.W.dot(top-a);
        r.rise=top.z-a.z;
        r.N=(V{0,0,1}-r.W*(r.rise/r.b)).unit();
        if(r.b<.1f||r.rise<.1f)abort();
        for(int j=0;j<3;j++){
            auto &part=faces[rings[i+side+j*4]];
            part.panel=index;
            if(j)part.density=0;
        }
    }
    printf("Continuous roof planes: %zu\n",rings.size()/3);
}

// A second, metric grain frame for the game's close paint. X runs down
// the timber or across a tile row. The high three bits of Y select a medium.
void grainFrames(){
    vector<array<float,2>> uv(ps.size());
    for(const auto &face:faces){
        const auto &r=face.panel<0?face:faces[face.panel];
        int k=r.k;
        int medium=k==TILE?1:k==TEAK||k==RED||k==EBONY?2:
            k==SLATE||k==GRIT||k==WET?3:k==FLOOR?4:k==BRICK?5:
            k==LIME||k==JADE?6:k==BRASS||k==FRET?7:0;
        for(int j=face.first;j<face.first+face.n;j++){
            V p=ps[j].p;
            float u=r.U.dot(p),v=r.W.dot(p-r.O);
            if(medium>=3 && medium<=5)v=r.N.z>.95f?p.y:p.z;
            if(medium==7 && r.b>r.a){ u=r.W.dot(p);v=r.U.dot(p-r.O); }
            if(medium==2 || medium==7)v+=noiseId(r.first)*2;
            if(!medium)u=v=0;
            // Meter steps: 1/256 along, 1/512 across a roof or timber.
            float x=roundf(u*256)+32768;
            float y=(medium>=3&&medium<=5)?roundf(v*80)+1900:roundf(v*(medium==7?128:512))+64;
            if(y<0||y>=8192||x<0||x>=65536){
                fprintf(stderr,"Frame outside range, material %d: %f %f\n",k,u,v);
                exit(1);
            }
            uv[j]={x,y+8192*medium};
        }
    }
    FILE *f=fopen("grain.bin","wb");
    fwrite(uv.data(),sizeof(uv[0]),uv.size(),f);fclose(f);
}
int gutter;
bool pack(float rate){
 vector<int> ids;int m=0;
 for(auto &r:faces){
    r.x=-1;
    float d=r.density*rate;
    if(r.a*d>=4&&r.b*d>=1.8f){
        r.w=min(dim-2*pad-2,max(2,int(ceilf(r.a*d))));
        r.h=min(dim-2*pad-2,max(2,int(ceilf(r.b*d))));
        ids.push_back(m);
    }
    m++;
 }
 sort(ids.begin(),ids.end(),[](int a,int b){return faces[a].h>faces[b].h;});
 int x=0,y=gutter,row=0;
 for(int id:ids){
    auto &r=faces[id];
    if(x+r.w+pad*2>dim){x=0;y+=row;row=0;}
    if(y+r.h+pad*2>dim)return false;
    r.x=x+pad;r.y=y+pad;x+=r.w+pad*2;row=max(row,r.h+pad*2);
 }
 return true;
}
constexpr int res=1024;
float paint[res][res];
void prepare(){
    // Broad strokes first, then narrower flicks. Adjacent bristles travel in a loose fan.
    int seed=2;
    auto next=[&](){return noiseId(++seed,7);};
    for(int level=0;level<4;level++)
    for(int i=0;i<(168<<level);i++){
        float x=next()*res,y=next()*res,length=(.55f+next())*(196.f/(1<<level)),rise=(next()-.5f)*length*.28f;
        float radius=(.047f+next()*.081f)*length, value=(next()-.5f)*1.88f, curve=(next()-.5f)*radius*1.9f;
        for(int j=0;j<length;j++){
            float t=j/length,p=y+t*rise+t*(1-t)*curve*4;
            float w=radius*(.57f+.42f*sinf(t*4.32f+.71f))+.47f;
            for(int k=int(p-w*1.24f);k<=p+w*1.24f;k++){
                float u=(k-p)/w;
                float h=1-.41f*t+.16f*u;
                float a=ramp(.038f*u-.01f,.052f+.061f*u,t)*ramp(1.04f-.147f*fabs(u)+.047f*sinf(10*u),.87f-.1f*fabs(u),t);
                float ink=(.84f*ramp(1.02f,.78f,fabs(u))+.6f*ramp(.078f,.04f,fabs(u-1.1f)))*(1-.44f*ramp(.106f,.02f,fabs(u+.53f)));
                float &out=paint[k&1023][int(x+j)&1023];
                out+=a*ink*(value*h-out);
            }
        }
    }
}
float br(float x,float y){
    int i=int(floorf(x*=res)),j=int(floorf(y*=res));float t=x-i,u=y-j;
    auto s=[&](int a,int b){return paint[b&1023][a&1023];};
    return (s(i,j)*(1-t)+s(i+1,j)*t)*(1-u)+(s(i,j+1)*(1-t)+s(i+1,j+1)*t)*u;
}
unsigned char cloth[3][640][384][3];
unsigned char art[1536][1024][3];
unsigned char sunmask[2048][4096];
float day(float x,float y){
    float u=clamp(2048.f+18.f*x,0.f,4094.f),v=clamp(630.f+18.f*y,0.f,2046.f);
    int i=u,j=v;float t=u-i,a=v-j;
    auto sample=[&](int p,int q){return sunmask[q][p]*(1.f/255);};
    return (1-a)*((1-t)*sample(i,j)+t*sample(i+1,j))+a*((1-t)*sample(i,j+1)+t*sample(i+1,j+1));
}
const int base[]={0x975235,0x472825,0x9c3e29,0xcc9d6b,0xe4c188,0x407e69,0xb7693b,0xb15c47,0xe4ae5d,0x872221,0x662622,0x497d6b,0xb89476,0xed243d,0x179574,0xffe6b5,0xffffff,0xffd564,0x184962,0xec9930,0xf7aaa1,0xb63833,0xc29e77,0xf5bd78,0x9d8240};
V pigment(const Rect&r,V p,float u,float v,float b){
    int k=r.k;V col=rgb(base[k]);
    float x=u*r.a,y=v*r.b;
    float a=sat(u),c=sat(v);
    if(k==TILE){
        V l=ps[r.first].p;
        float ori=r.U.dot(p);
        float advance=ps[r.first].v+((p-l).x*(r.N.x>0?-1:1)*(fabs(r.N.x)>.01f)+(p-l).y*(r.N.y>0?-1:1)*(fabs(r.N.y)>.01f));
        float row=(advance+.013f*b)/.342f;
        float line=(ori+.009f*b+.005f*sinf(row*2.3f))/.223f+floorf(row)*.139f;
        float q=noiseId(floorf(line),floorf(row)),z=fpart(row),t=fpart(line);
        float flakes=.42f*b+.58f*br(p.x*.094f-.19f*p.y,p.z*.334f+p.y*.28f);
        col=mix(rgb(0x803435),rgb(0xcd7646),.39f+.26f*q+.158f*flakes+.166f*sinf(p.x*.46f+p.y*.67f));
        float tooth=.43f+.27f*flakes+.15f*sinf(p.y*1.26f+p.x*.362f);
        col=col*(.98f+tooth*(.105f*(1-z)+.117f*ramp(.18f,.6f,t)-.23f*ramp(.17f,.02f,ds(line))));
        col=col*(1+tooth*(-.424f*ramp(.161f,.025f,1-z)+.39f*ramp(.18f,.01f,z)));
        col=col+V{43,36,17}*(ramp(.183f,.016f,fabs(t-.785f))*(.17f+tooth));
        // Leave broad variations of fired colour in the light map. The
        // overlap and individual edges are drawn in the metric tile frame.
        if(!skip){
            V under=mix(rgb(0x803435),rgb(0xcd7646),.52f+.13f*flakes+.166f*sinf(p.x*.46f+p.y*.67f));
            col=mix(under*1.064f,col,.18f);
        }
    }else if(k==FRET){
        float t=fpart(x/.41f+b*.017f),s=fabs(c-.5f);
        float D=fabs(t-.5f)*1.38f+s;
        col=rgb(0x661f21);
        if(D<.446f)col=rgb(0xf5ae43);
        if(D<.269f)col=rgb(0x136768);
        if(D<.104f||s>.397f||hypotf(ds(t)*1.52f,s)<.112f)col=rgb(0xffd777);
    }else if(k==ART&&r.a>.8f&&r.b>1.f){
        auto v0=art[int(1535*(1-c))][int(1023*a)];
        col=V{float(v0[0]),float(v0[1]),float(v0[2])};
    }else if(k==LOTUS||k==SILK){
        float tx=fpart(u*(k==LOTUS?2:1))-.5f,ty=c-.5f;
        float d=hypotf(tx,ty),angle=atan2f(tx,ty);
        col=k==LOTUS?rgb(0x382023):rgb(0x8b1b24);
        if(d<.413f)col=rgb(0x135557);
        if(d<.25f+.133f*cosf(6*angle)*cosf(6*angle))col=rgb(0xd45629);
        if(d<.182f+.132f*cosf(6*angle+.93f)*cosf(6*angle+.93f))col=rgb(0xf7b550);
        if(d<.135f)col=rgb(0xb43321);
        if(d<.084f||fabs(d-.414f)<.012f||fabs(max(abs(tx),abs(ty))-.468f)<.014f)col=rgb(0xffd681);
    }else if(k==GRIT||k==FLOOR||k==WET||k==SLATE||k==BRICK||k==JADE){
        bool brick=k==BRICK;
        float row=(r.N.z>.95f?p.y:p.z)/(brick?.176f:k==FLOOR?.994f:1.22f);
        float line=r.U.dot(p)/(brick?.48f:k==FLOOR?1.785f:2.08f)+.5f*(int(floorf(row))&1);
        float grain=noiseId(int(floorf(row)),int(floorf(line)))-.5f;
        float seam=min(ds(row),ds(line)*1.5f)+b*.005f;
        float h=brick?ramp(.12f,.015f,seam):ramp(.024f,.002f,seam);
        float op=brick?.39f+.24f*sinf(.62f*p.x+p.z)+.26f*b:k==JADE?.029f:1;
        col=col*(1+grain*.132f*op-.27f*op*h+.082f*op*ramp(.049f,.007f,fpart(row)));
        if(k==WET||k==GRIT){
            float bloom=ramp(1.06f,-1.39f,p.z+.39f*b-.28f*sinf(p.x+p.y*.66f));
            col=mix(col,rgb(0x356357),bloom*.81f);
        }
        if(k==JADE)col=mix(col,rgb(0x123844),.41f*ramp(1.82f,.49f,p.z));
        if(k==SLATE||k==FLOOR)col=col+V{14,19,20}*sinf(p.x*.32f+p.y*.44f)*.39f;
    }else if(k==TEAK||k==RED||k==EBONY){
        float grain=br(x*.252f+.41f,y*1.79f+.041f*sinf(x*2.09f)+.017f*b);
        col=col*(1+.21f*grain+.053f*sinf(y*39.f+.8f*sinf(x*3.f)+b)+.13f*noiseId(r.first));
    }else if(k==BRASS)col=col*(.91f+.21f*sinf(p.z*14+3.5f*p.y+1.66f*p.x+.41f*b));
    if(k==GRIT||k==BRICK||k==FLOOR||k==SLATE||k==JADE){
        float dry=br(x*.189f+1.5f,y*.36f+.011f*b)+.47f*br(x*.46f,y*.84f);
        col=col+V{11,14,13}*dry+V{6,-7,-19}*b;
    }
    return col;
}
V shade(const Rect&r,V p,float u,float v,bool textured){
    int k=r.k;
    float x=u*r.a,y=v*r.b;
    float m=noiseId(r.first,191);
    float b=.86f*br(.205f*x+m,.203f*y+m*.287f)+.46f*br(.535f*x,.776f*y+m)+.17f*br(x*1.56f+m,y*1.83f);
    if(r.panel>=0)b=.73f*br(.166f*x+m,.191f*y)+.24f*b;
    V col=pigment(r,p,u,v,b),n=r.N;
    if(k==ART||k==FRET)col=rgb(0xfffefc);
    if(k==FIRE){float h=sat((p.z-2.532f)*10.8f);return mix(V{255,124,27},V{255,253,174},ramp(.004f,.44f,h));}
    V sun=maps[0].Z;
    float facing=n.dot(sun);
    V q=p+n*.023f;
    float lit=0;
    if(facing>.01f){
        lit=maps[0].exposed(q);
        if(!skip&&textured){
            float s=.029f+b*.024f;
            lit=.50f*lit+.125f*(maps[0].exposed(q+V{s,0,0})+maps[0].exposed(q+V{-s,0,0})+maps[0].exposed(q+V{0,s,0})+maps[0].exposed(q+V{0,-s,0}));
        }
    }
    float sky=.0f,normal=.001f;
    for(int j=1;j<int(maps.size());j++){
        float f=.137f+.863f*max(0.f,n.dot(maps[j].Z));
        sky+=f*maps[j].exposed(p+n*.089f);normal+=f;
    }
    sky=sat(sky/normal+.066f*b);
    // Large brush, edge of the brush, and dry skip. Change pigment as well as value.
    float h1=br(.061f*x+.481f*m,.083f*y-.78f*m);
    float h2=br(.43f*x+m,.74f*y+.008f*b);
    float lift=ramp(.21f,.6f,h1+.5f*h2+b*.26f);
    float sink=ramp(-.17f,-.57f,h1+.46f*h2+b*.32f);
    float angle=.5f+.5f*n.dot(V{-.49f,.49f,.49f});
    bool textile=k==CLOTH||k==GREEN||k==IVORY||k==LOTUS||k==SILK;
    float amt=k==ART?.035f:k==FRET?.2f:k==BRASS?.45f:1;
    V tone=col*(1+(.212f*b+.119f*(m-.5f)+.143f*h1+.043f*h2)*amt)
            +V{28,13,-9}*(b*amt)+V{7,21,23}*(lift*amt)+V{-11,-5,8}*(sink*amt);
    float sunX=p.x+1.121495f*p.z, sunY=p.y+1.464175f*p.z;
    float spare=day(sunX+.11f*b,sunY+.078f*h2);
    float warmth=.55f+.24f*sinf(.249f*p.y-.13f*p.x+.19f*p.z)+.126f*h1+.15f*b;
    float blue=sky*(1-spare);
    float metal=k==ART||k==FRET||k==BRASS||k==BEAD||k==KNOT;
    // Shade turns indigo high up, greener in the courts, ochre next to lamps.
    V cool=tone*V{.232f,.32f,.417f}*(.54f+.68f*sky+.157f*angle)
          +V{1,12,19}*(.58f+.89f*sky+angle*.32f)+V{9,17,23}*blue+V{3,9,10}*(lift+.39f*h2);
    if(k==TILE){
        cool=cool+V{14,12,21}*(.22f+sky)+V{10,1,6}*warmth+V{-18,9,5}*sink;
    }else if(metal||textile){
        cool=cool+tone*V{.193f,.106f,.056f}*(.57f+angle+.23f*spare);
        if(textile)cool=cool+tone*V{.176f,.143f,.126f};
    }else if(k==TEAK||k==RED||k==EBONY){
        cool=cool+V{16,3,-4}*(warmth-.29f)+V{19,7,-5}*(spare*.71f*angle);
    }
    float bounce=(.56f+.43f*sinf(p.y*.53f+1.24f*p.z+.37f*p.x+.42f*b))*(1-ramp(0,5.9f,p.z));
    cool=cool+V{-7,17,12}*(bounce*(.43f+.79f*sky)) +V{3,1,5}*(h1+.36f*b);
    if(k==BRASS||k==BEAD){
        float glint=ramp(.952f,1.f,sinf(p.z*7.3f+.29f*p.x+.94f*p.y+.3f*b+1.32f*n.x));
        cool=cool*V{.82f,.819f,.728f}+V{32,15,3}*(.39f+.47f*sinf(p.z*9+3.7f*p.y+b))+V{92,60,19}*(glint*(.43f+spare*.63f));
    }
    if(k==TEAK&&fabsf(p.x)<16.f){
        float streak=ramp(.93f,1.f,cosf(p.z*1.23f-p.y*.68f+p.x*.36f+.36f*b))*ramp(.2f,.96f,angle);
        cool=cool+V{36,16,5}*streak;
    }
    float passage=expf(-.72f*(p.x-61.75f)*(p.x-61.75f)-.17f*(p.y-32.2f)*(p.y-32.2f));
    cool=cool+V{28,19,8}*passage;
    float halo=expf(-.146f*(powf(p.x+9.68f,2)+.59f*p.y*p.y+.33f*powf(p.z-3.5f,2)));
    cool=cool+V{54,22,6}*halo+tone*(halo*.129f);
    float lamp=expf(-1.39f*(hypotf(p.x+7.63f,abs(p.y)-1.605f)+fabsf(p.z-2.91f)*.92f));
    cool=cool+V{156,81,16}*lamp;
    float kite=ramp(.93f,.24f,abs(p.y+.45f*(p.x+9.83f)-.02f*p.z+b*.17f))*ramp(5.7f,1.3f,abs(p.x+9.f));
    cool=cool+V{46,23,9}*kite+tone*(kite*.207f);
    float hot=(.58f+.63f*max(0.f,facing));
    V bright=tone*V{1.115f,1.085f,.905f}*hot+V{32,23,8}+V{9,16,6}*warmth;
    if(k==TILE){
        float band=.54f+.23f*sinf(.29f*p.x-.39f*p.y)+.17f*cosf(p.x*.98f+p.y*.81f)+.22f*h1+.185f*b;
        bright=mix(bright*V{.74f,.79f,.97f}+V{5,1,12},bright+V{23,28,7},sat(band));
    }
    float sunlit=lit*ramp(.00f,.31f,facing)*(.025f+.975f*spare);
    if(k==TILE){
        bright=bright*V{.922f,.819f,.841f};
        float crest=ramp(.32f,.84f,fabsf(h1+.33f*h2));
        bright=bright+V{2,14,12}*(.64f*crest+lift)-V{11,17,7}*sink;
        cool=cool*V{.72f,.85f,.914f}+V{-8,9,4}*lift;
    }
    if(k==BRASS||k==FRET||k==BEAD)bright=bright*V{.837f,.774f,.741f};
    if(k==TEAK||k==BRICK||k==RED)bright=bright*V{.93f,.887f,.91f};
    V out=mix(cool,bright,sunlit);
    if(k==IVORY||k==PETAL||k==CLOTH||k==BEAD){
        if(p.z<5.75f&&fabsf(p.x)<14.f)out=mix(out,tone,.294f);
    }
    if(k==ART)out=mix(cool,tone,.385f);
    if(k==FLOOR||k==SLATE){
        float rim=ramp(1.8f,.02f,min(abs(p.x+22.2f),abs(p.x-28.2f)));
        out=out+V{7,12,13}*(1-sunlit)*rim;
    }
    // Keep the patches of reflected colour near the lamp wicks small.
    if(fabs(p.x)<16&&p.z<6){
        float d=hypotf(abs(p.x)-3.385f,abs(p.y)-6.938f)+.8f*fabsf(p.z-2.56f);
        out=out+V{103,52,13}*expf(-d*1.3f);
    }
    if(!textured)out=out*1.119f;
    if(abs(abs(p.x)-3.385f)<.29f&&fabsf(fabsf(p.y)-6.938f)<.29f&&p.z>2.574f&&p.z<2.98f&&k!=FIRE){
        float a=.31f+.4f*n.dot(V{-.56f,-.71f,.435f})+.24f*sin(p.z*59+4.5f*n.x+.51f*b)+.12f*b;
        V alloy=mix(rgb(0x632823),rgb(0xffba53),sat(a+.22f));
        if(k==BRASS)out=alloy+V{28,47,52}*ramp(.54f,.96f,a);
        else if(k==RED)out=V{162,44,24}*(.72f+.68f*a);
        else if(k==JADE)out=V{27,106,96}*(.77f+.54f*a);
        else if(k==EBONY)out={19,16,23};
        else if(k==IVORY)out={255,231,155};
    }
    // A small, rubbed rice-flour floor drawing. Pair the white line with red earth.
    if(n.z>.99f&&k==FLOOR&&fabsf(p.x)<2.1f&&(fabsf(p.y+5.79f)<1.56f||fabsf(p.y+14)<1.58f)){
        float dx=p.x,dy=p.y+(p.y<-10?14.f:5.79f);
        float rad=hypotf(dx,dy)+b*.014f,theta=atan2f(dy,dx);
        float petal=.73f+.27f*cosf(theta*8);
        float paint=min({fabsf(rad-petal),fabsf(rad-petal+.11f),fabsf(rad-.26f),fabsf(rad-1.26f),fabsf(rad-1.145f)});
        float dust=ramp(.031f,.011f,paint);
        float fade=sat(.51f+.24f*h1+.33f*h2-.18f*b);
        float pollen=ramp(.041f,.02f,hypotf(dx-.27f*roundf(dx/.27f),dy-.27f*roundf(dy/.27f)))*ramp(1.16f,.93f,rad);
        V line=mix(rgb(0x94a9a2),rgb(0xffeca9),sunlit);
        V earth=mix(rgb(0x83402c),rgb(0xd15b27),sunlit);
        out=mix(out,earth,ramp(.061f,.041f,fabsf(rad-1.201f))*fade*.66f);
        out=mix(out,line,fade*max(dust,pollen*.91f));
    }
    if(k==BRASS||k==ART||k==FRET)return out;
    float tip=br(.364f*x+1.93f*m,.412f*y-.27f*m)+.72f*br(x*.184f+.42f*m,y*.217f);
    float flash=ramp(.351f,.658f,tip);
    float drag=ramp(-.36f,-.61f,tip);
    if(k==GRIT||k==BRICK||k==SLATE||k==WET||k==FLOOR||k==TEAK){
        float s1=br(.073f*x+.541f*m,.219f*y+.012f*h2);
        float s2=br(.182f*x+.821f*m,.338f*y-.0016f*s1);
        float s3=br(.34f*x+.881f*m,.72f*y+.008f*h1);
        float a=ramp(.285f,.376f,s1+.441f*s2+.26f*s3);
        float c=ramp(-.315f,-.566f,s1+.49f*s2+.294f*s3);
        V stroke=mix(V{-8,14,14},V{22,29,22},sunlit);
        out=out+stroke*a+mix(V{7,-2,-7},V{-29,-36,-9},sunlit)*c;
        out=out+V{-.5f,6,6}*(h1*.92f+s3);
    }
    return out*(1+.085f*flash-.077f*drag)+V{8,9,8}*flash+V{-4,-1,3}*drag;
}
vector<unsigned char> picture;
void writepx(int x,int y,V col){
    auto p=&picture[3*(x+dim*y)];p[0]=clamp(col.x+.5f,0.f,255.f);p[1]=clamp(col.y+.5f,0.f,255.f);p[2]=clamp(col.z+.5f,0.f,255.f);
}
int main(int argc,char **argv){
 dim=atoi(argv[1]);skip=atoi(argv[2]);pad=dim>4000?3:2;gutter=dim/8;
 FILE*f=fopen("form.bin","rb");int n,m;fread(&n,4,1,f);fread(&m,4,1,f);ps.resize(n);result.resize(n);faces.resize(m);
 fread(ps.data(),sizeof(In),n,f);
 for(auto &r:faces){float a[4];fread(a,4,4,f);r.first=a[0];r.n=a[1];r.k=a[2];r.priority=a[3];}fclose(f);
 f=fopen("art.bin","rb");if(f){fread(art,1,sizeof(art),f);fclose(f);}
 f=fopen("cloth.bin","rb");if(!f)return 3;fread(cloth,1,sizeof(cloth),f);fclose(f);
 f=fopen("sun.bin","rb");if(!f)return 2;fread(sunmask,1,sizeof(sunmask),f);fclose(f);
 frames();
 if(!skip){roofFrames();grainFrames();}
 float a=0,b=95;
 for(int i=0;i<15;i++){float c=(a+b)/2;if(pack(c))a=c;else b=c;}
 pack(a);printf("Paint density %.3f\n",a);fflush(stdout);
 prepare();picture.resize(dim*dim*3);
 for(int y=0;y<gutter;y++)for(int x=0;x<dim;x++){
    float v=212+63*br(x*.00289f,y*.00451f)+36*br(x*.0083f+.067f,y*.014f)+15*br(x*.017f+.07f,y*.028f);
    writepx(x,y,{v,v,v});
 }
 maps[0].init({-.72f,-.94f,.642f},dim>4096?55:29);
 for(int i=1;i<int(maps.size());i++){
    float theta=i*2.39996f;maps[i].init({cosf(theta),sinf(theta),.1f+i*i*.026f},12);
 }
 // Reserve a continuous high-resolution page for the mural and woven edging.
 for(int y=0;y<gutter;y++)for(int x=0;x<dim/4;x++){
    if(x<dim/10){
        float u=sat((x-7.f)/(dim*.081f-14.f)),v=sat((y-7.f)/(gutter-14.f));
        float b=.62f*br(1.14f*u,1.53f*v)+.44f*br(2.68f*u,3.1f*v)+.28f*br(7.8f*u,9.11f*v);
        auto sample=art[int(1535*sat(v+.00132f*b))][int(1023*sat(u+.0019f*b))];
        V c{float(sample[0]),float(sample[1]),float(sample[2])};
        float d=fabsf(u-v*.567f-.348f+.041f*b);
        float shaft=ramp(.27f,.091f,d)*ramp(.022f,.18f,v)*ramp(.97f,.48f,v);
        c=c*(.976f+.185f*b)+V{21,14,8}*b+V{69,76,42}*ramp(.327f,.73f,b);
        writepx(x,y,mix(c*V{.63f,.659f,.79f}+V{0,5,8},c*V{1.28f,1.159f,1.f}+V{61,33,5},shaft));
    }else{
        float u=sat((x-dim*.105f)/(dim*.14f)),v=sat((y-10.f)/(gutter*.117f-20.f));
        Rect rr={};rr.k=FRET;rr.a=8.2f;rr.b=.12f;
        float mark=br(9*u,v*.44f);writepx(x,y,pigment(rr,{},u,v,mark)*(.98f+.224f*mark));
    }
 }
 for(int y=0;y<dim*.006f;y++)for(int x=dim*.1f;x<dim*.1045f;x++)writepx(x,y,{255,255,255});
 // Three continuous textile panels, across the folded grid rather than per quad.
 for(int sheet=0;sheet<3;sheet++){
    int l=roundf(dim*(.1035f+sheet*.049f)), t=roundf(.020f*dim);
    int w=roundf(dim*.044f),h=roundf(dim*.095f);
    for(int j=-pad;j<h+pad;j++)for(int i=-pad;i<w+pad;i++){
        float u=sat(i/float(w-1)),v=sat(j/float(h-1));
        float dry=br(v*1.9f,u*2.3f)+.5f*br(v*3.9f,u*7.61f);
        auto a=cloth[sheet][int(639*v)][int(383*u)];
        V col{float(a[0]),float(a[1]),float(a[2])};
        float flick=sin(u*16.4f+v*3.5f)+.56f*sinf(u*32.7f+v*7.3f+.45f*dry)+.72f*cosf(u*7.74f+v*2.28f);
        col=col*(.92f+.14f*flick+.21f*dry)+V{13,6,8}*dry+V{37,21,6}*ramp(.6f,1.6f,flick+dry*.42f);
        writepx(l+i,t+j,col);
    }
 }
 puts("Sun and sky ready");fflush(stdout);
 for(const auto&face:faces){
    const auto&r=face.panel<0?face:faces[face.panel];
    float X=noiseId(r.first)*.693f,Y=noiseId(r.first,6)*.57f;
    if(r.k>=25){
        int l=roundf(dim*(.1035f+(r.k-25)*.049f)), t=roundf(.020f*dim);
        int w=roundf(dim*.044f),h=roundf(dim*.095f);
        for(int i=0;i<r.n;i++){
            int j=r.first+i;
            float u=ps[j].u,v=ps[j].v;V p=ps[j].p;
            float light=day(p.x+1.121495f*p.z,p.y+1.464175f*p.z);
            float sh=maps[0].exposed(p+maps[0].Z*.098f)*light;
            float sil=ramp(.93f,1.f,sinf(u*16.f+v*1.46f))*.16f;
            float beam=.22f*expf(-.44f*powf(p.z-3.35f,2));
            V tint=mix(V{.45f,.53f,.69f},V{1.f,.97f,.91f},.18f+beam+.82f*sh+sil);
            result[j]={(l+.5f+u*(w-1))/dim,1-(t+.5f+v*(h-1))/dim,tint};
        }
        continue;
    }
    if(r.x>=0 && &face==&r){
        const float du=1.f/(r.w-1),dv=1.f/(r.h-1);
        const bool integrate=!skip && (r.k==TILE || (r.a*du>.024f && r.b*dv>.024f));
        auto sample=[&](float u,float v){
            u=sat(u);v=sat(v);
            V p=r.O+r.U*(r.a*u)+r.W*(r.b*v);
            if(r.panel>=0){
                // Linear interpolation on the three real faces, using the
                // same constants as architecture.roof(). No reset at a bend.
                float lo=v<.31f?0.f:v<.7f?.31f:.7f;
                float hi=v<.31f?.31f:v<.7f?.7f:1.f;
                p.z+=r.rise*(.72f*v+.28f*((lo+hi)*v-lo*hi));
            }
            return shade(r,p,u,v,true);
        };
        for(int j=-pad;j<r.h+pad;j++)for(int i=-pad;i<r.w+pad;i++){
            float u=sat(i*du),v=sat(j*dv);
            // Integrate small shadow silhouettes and dry marks before
            // storing the light. Extrude exactly the same edge into the pad.
            float x=.265f*du,y=.265f*dv;
            V ink=integrate?(sample(u-x,v-y)+sample(u+x,v-y)+
                 sample(u-x,v+y)+sample(u+x,v+y))*.25f:sample(u,v);
            writepx(r.x+i,r.y+j,ink);
        }
    }
    V center=r.O+r.U*(.5f*r.a)+r.W*(.5f*r.b);
    V tint=r.x<0?shade(r,center,.5f,.5f,false):V{255,255,255};
    for(int i=0;i<face.n;i++){
        int j=face.first+i;V p=ps[j].p;
        float u=sat((p-r.O).dot(r.U)/max(1.e-6f,r.a)),v=sat((p-r.O).dot(r.W)/max(1.e-6f,r.b));
        if(r.x>=0)result[j]={(r.x+.5f+(r.w-1)*u)/dim,1-(r.y+.5f+(r.h-1)*v)/dim,V{1,1,1}};
        else{
            V c=mix(tint,shade(r,mix(p,center,.095f),u,v,false),r.a>1?.68f:.33f);
            if(r.k==ART&&r.a>.8f&&r.b>1.f)result[j]={(7+u*(dim*.081f-14))/dim,1-(7+(1-v)*(gutter-14))/dim,c*(1/255.f)};
            else if(r.k==FRET&&r.a>.15f){
                float repeats=clamp(roundf(r.a/.41f),1.f,20.f);
                result[j]={.105f+.14f*u*repeats/20.f,1-(10+(1-v)*(gutter*.117f-20))/dim,c*(1/255.f)};
            }
            else if(r.k==FIRE)result[j]={.102f,.997f,c*(1/255.f)};
            else result[j]={.26f+X*.712f+min(.238f,r.a*.038f)*u,1-(.062f+Y+min(.289f,r.b*.36f)*v)*gutter/dim,c*(1/255.f)};
        }
    }
 }
 f=fopen("light.bin","wb");fwrite(result.data(),sizeof(Val),n,f);fwrite(picture.data(),1,picture.size(),f);fclose(f);
}
