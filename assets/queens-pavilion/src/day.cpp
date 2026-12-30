// Orthographic painted sunlight, with a second pass on the flagstone atlas.
#include <cstdio>
#include <string>
#include <vector>
#include <algorithm>
#include <cmath>
using namespace std;
struct P {
 float x,y,z;
 P operator+(P a)const{return {x+a.x,y+a.y,z+a.z};}
 P operator-(P a)const{return {x-a.x,y-a.y,z-a.z};}
 P operator*(float s)const{return {x*s,y*s,z*s};}
 P operator*(P a)const{return {x*a.x,y*a.y,z*a.z};}
 float dot(P a)const{return x*a.x+y*a.y+z*a.z;}
 P cross(P a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
 P unit()const{return *this*(1.f/sqrtf(max(.000000001f,dot(*this))));}
};
float sat(float v){return min(1.f,max(0.f,v));}
float ease(float a,float b,float v){v=sat((v-a)/(b-a));return v*v*(3-2*v);}
P mix(P a,P b,float v){return a+(b-a)*v;}
struct Corner{P p,n,t;float kind;};
constexpr int W=3072;
P light=P{-1,.59,.668}.unit(),uAxis=light.cross({0,0,1}).unit()*(W/26.f),up=light.cross(uAxis);
vector<float> depth(W*W,-40);
P project(P q){return {q.dot(uAxis)+W/2,q.dot(up)+W/2,q.dot(light)};}
void cover(P a,P b,P c){
 int x0=max(0,(int)min({a.x,b.x,c.x})),x1=min(W-1,(int)max({a.x,b.x,c.x}));
 int y0=max(0,(int)min({a.y,b.y,c.y})),y1=min(W-1,(int)max({a.y,b.y,c.y}));
 P u=b-a,v=c-a;
 float d=u.x*v.y-v.x*u.y;if(fabsf(d)<1.e-7f)return;
 for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
    float x=i+.5f-a.x,y=j+.5f-a.y;
    float s=(x*v.y-y*v.x)/d,t=(y*u.x-x*u.y)/d;
    if(s>=0 && t>=0 && s+t<=1){
        float& m=depth[j*W+i];m=max(m,a.z+s*u.z+t*v.z);
    }
 }
}
float sunlight(P p,P n){
 P r=project(p+n*.022f);
 float l=0;
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
   int x=(int)r.x+i,y=(int)r.y+j;
   if(x>=0 && x<W && y>=0 && y<W) l+=ease(.045f,.004f,depth[x+y*W]-r.z);else l+=1;
 }
 return l/9;
}
float wave(float x,float y){
 return sinf(x+cosf(y*1.33f))*.38f+.28f*cosf(1.83f*y+x)+.21f*sinf(3.5f*x+1.5f*y)+.13f*cosf(6*x-3*y);
}
vector<float> bristle(1024*1024);
float dab(float x,float y) {
 x+=4096;y+=4096;
 int i=int(x),j=int(y);
 float u=x-i,v=y-j;
 auto tap=[](int i,int j){return bristle[(i&1023)+1024*(j&1023)];};
 return (1-v)*((1-u)*tap(i,j)+u*tap(i+1,j))+v*((1-u)*tap(i,j+1)+u*tap(i+1,j+1));
}
float edge(P p){return max(fabsf(p.x)-6.0f,fabsf(p.y)-5.1f);}
float dapple(float x,float y) {
 float brush=dab(55*x-23*y,65*y+29*x);
 float shape=.26f*wave(1.13f*x,y*1.49f)+.20f*brush+.09f*dab(x*154,y*129);
 float arc=x*.33f-y*.94f+.23f*sinf(x*.81f)+shape;
 float fan=ease(.15f,.29f,arc+3.59f)*ease(.42f,.18f,arc+1.84f);
 float gap=ease(-.62f,-.12f,arc-.35f)*ease(4.1f,3.82f,arc);
 float fringe=ease(.25f,.54f,arc-4.46f)*ease(5.42f,5.24f,arc);
 return sat(max(max(fan,gap),fringe)+.55f*ease(.36f,.69f,shape));
}
float canopy(P p){
 return dapple(p.x+1.497f*p.z,p.y-.883f*p.z);
}
P kiln(P p,P n,P t,int kind){
 // The roof is one shape pierced by a diagonal shaft. The shape continues across the hips.
 float x=p.x,y=p.y,h=p.z;
 float rake=dab(x*49+y*7,73*y+35*x)+.45f*dab(x*126-86*y,68*x+167*y);
 float scar=wave(.81f*x,1.12f*y)+rake*.37f;
 float d=-.46f*x+.89f*y+.47f*sinf(.64f*x)+scar*.36f;
 float crown=ease(6.35f,8.35f,h);
 float band=ease(-2.54f,-1.85f,d)*ease(6.28f,5.59f,d);
 float slip=ease(-4.47f,-4.1f,d)*ease(-3.41f,-3.81f,d);
 float stream=sat(max(.92f*slip,band)+.46f*ease(.44f,1.09f,rake));
 float facing=ease(.28f,-.69f,n.x+.21f*n.y);
 float ridge=ease(4.44f,5.71f,h+.22f*scar);
 float sun=sat((.08f+.85f*facing+.40f*crown)*ridge*stream+.45f*crown-.02f);
 float lit=1.f;
 if(kind==8)lit=.79f;
 if(kind==9)lit=.61f;
 if(kind==10)lit=1.16f;
 float s=clamp(.46f+.28f*scar+.21f*rake+.13f*facing,.05f,.97f);
 float wear=ease(4.61f,5.23f,h+.13f*scar);
 P blue=mix(P{27,38,61},P{75,62,85},s);
 P earth=mix(P{102,52,68},P{169,80,61},s);
 P shade=mix(blue,earth,sat((.26f+.5f*wear+.23f*facing)*(.75f+.39f*s)));
 P clay=mix(P{206,81,44},P{282,177,84},sat(.36f+.35f*scar+.27f*rake+.24f*crown));
 P c=mix(shade,clay,sun);
 float accent=ease(.37f,.82f,rake)*(.65f+.35f*scar);
 c=mix(c,P{288,213,123},accent*sun*.56f);
 if(kind==11){
   float water=ease(.48f,1.23f,-scar)*ease(5.73f,4.4f,h);
   c=mix(c,P{43,102,86},water*.73f);
 }
 return c*(lit*(.89f+.12f*t.x/255.f))+(t-P{224,103,52})*P{.24f,.24f,.17f};
}
P hue(P p,P n,P t,int kind){
 if(kind>=8 && kind<=11)return kiln(p,n,t,kind);
 float x=p.x,y=p.y,h=p.z;
 float tilt=n.dot(light);
 float outside=ease(-3.7f,2.3f,edge(p));
 float u=x+1.497f*h,v=y-.883f*h;
 float brush=dab(u*52-15*v,v*86+53*u);
 float stain=.59f*brush+.33f*wave(u*1.48f,v*.88f)+.29f*dab(124*u,174*v);
 float pool=dapple(u,v);
 float beam=sunlight(p,n)*ease(-.06f,.33f,tilt);
 float notch=wave(.42f*x,.33f*y+.26f*h)+.26f*brush;
 float k=sat(.3f+.51f*outside+.17f*notch+.09f*n.z);
 float spill=.5f+.5f*wave(1.64f*x+.62f*h,y*1.14f-h*.56f);
 float glint=ease(.20f,.78f,spill+.25f*stain);
 float patch=sat((.12f+.88f*pool)*beam);
 float rim=ease(.21f,.85f,tilt)*(.4f+.55f*glint);
 float under=ease(4.65f,2.56f,h);
 float sweep=x+1.55f*h+.23f*y+.18f*stain;
 float slash=ease(1.39f,.29f,abs(sweep-.98f))*ease(-3.73f,-4.72f,y);
 float blossom=ease(1.4f,.02f,abs(x+1.54f*h-9.62f))*ease(2.45f,4.65f,y);
 float water=ease(-.09f,.6f,-n.y+.36f*n.x+.56f*n.z)*(.16f+.84f*glint)*(.38f+.58f*outside);
 float shine=sat(.79f*slash+.71f*blossom+.43f*rim*outside+.10f*stain);
 // Petrol sky, jade reflected light, violet from the flowering trees. Reds return at the sun edge.
 P dark=mix(P{7,15,22},P{24,47,55},sat(.28f*k+.32f*under+.24f*glint+.16f*notch));
 P lightSide=mix(P{87,40,43},P{189,87,51},glint);
 P shade=dark+t*P{.073f,.115f,.153f}*(.4f+.7f*k);
 shade=mix(shade,lightSide,shine*.67f);
 shade=shade+P{4,29,28}*water+P{24,7,14}*(.13f+.39f*spill);
 P lit=t*P{1.22f,1.23f,1.08f}+P{36,28,14}*(.28f+glint);
 lit=lit*(.74f+.25f*sat(tilt)+.13f*stain);
 if(h<.826f && !(x>3.4f && x<5.35f && y<-3.43f && y>-4.76f)){
   float moss=ease(.21f,.63f,stain-.28f*h+.11f*y-.18f)+.42f*ease(-.11f,-.52f,h);
   shade=mix(P{17,31,47},P{95,115,132},sat(.19f+.38f*outside+.26f*n.z+.24f*notch+.18f*stain));
   shade=shade+P{22,10,-5}*shine+P{-12,28,16}*water;
   shade=mix(shade,P{33,85,64},sat(moss));
   lit=mix(P{220,139,90},P{310,272,163},sat(.58f+.3f*n.z+.40f*stain));
   lit=mix(lit,P{154,164,69},sat(moss)*.72f);
   if(h<.12f)patch*=.64f;
 }
 if(kind==13 || kind==14){
   P clay=kiln(p,n,{240,124,68},11);
   float bevel=sat((n.z*.4f+.46f*tilt+.22f*glint+.10f*stain)*ease(4.4f,6.9f,h));
   P ridge=clay*(.94f+.35f*bevel)+P{34,17,6}*bevel;
   if(kind==14)ridge=mix(ridge,P{265,201,93},.07f+.62f*bevel);
   return ridge;
 }
 if(kind==1){
   float hot=sat(.5f+.45f*sinf(6.2f*n.z+3.8f*n.x-1.3f*n.y+notch)+.14f*stain);
   shade=mix(P{27,28,51},P{201,114,62},.14f+.38f*hot+.33f*glint*shine);
   shade=mix(shade,P{35,110,108},.42f*water);
   lit=mix(P{171,88,46},P{353,285,135},.22f+.92f*hot);
   patch=max(patch,(.08f+.43f*shine)*hot);
   if(h>4.34f){
      float s=ease(-.38f,.38f,tilt+.24f*notch)*ease(4.6f,7.2f,h+.62f*stain);
      patch=max(patch,s);
      shade=mix(shade,P{43,52,77},.55f*(1-s));
   }
 }
 if(kind==15 || kind==16){
   float z=2.2f*n.x-5.2f*n.y+3.7f*n.z+.71f*stain;
   float turn=.5f+.5f*sinf(z);
   float glimmer=ease(.63f,.96f,turn)*(.43f+.57f*glint);
   shade=mix(P{42,51,63},P{147,76,43},.29f+.28f*turn+.29f*tilt);
   shade=mix(shade,P{24,106,97},sat(water+(.4f-.55f*n.z)*turn));
   lit=mix(P{187,85,36},P{290,249,141},.22f+.78f*turn);
   patch=sat(.16f+.31f*glimmer+.48f*ease(-.09f,.89f,tilt)+.37f*ease(7.4f,8.68f,h)+.1f*stain);
   if(t.y>t.x){shade=P{18,56,61};lit=P{81,182,149};}
   if(kind==16){shade=P{132,122,112};lit=P{282,240,191};}
 }
 if(kind==2){
   // A single beam carries the bird painting. The repeated fret recedes beneath the eaves.
   float picture=ease(1.79f,1.29f,abs(x))*ease(4.4f,4.78f,abs(y));
   float accent=sat(.17f+.16f*glint+.57f*shine+.34f*picture);
   if(h>5.69f)accent=.45f+.18f*notch+.48f*ease(.64f,.02f,abs(x+.59f*y+.19f*brush+.38f));
   if(h>4.37f && h<5.6f)accent*=.59f;
   shade=mix(P{41,62,103},P{251,184,123},accent);
   shade=shade+P{7,29,27}*water;
   lit=P{265,228,173};
   patch*=.61f;
 }
 if(kind==3){
   float drag=.60f*dab(57*x,98*y+17*x)+.46f*dab(x*184+19*y,y*225);
   shade=mix(P{17,24,39},P{61,96,105},sat(.14f+.52f*outside+.33f*glint+.20f*drag));
   shade=shade+P{-9,28,20}*water;
   lit=mix(P{248,151,77},P{297,267,164},sat(.55f+.41f*drag+.15f*glint));
   float slit=ease(.62f,.06f,abs(.66f*x+.81f*y+.39f+.12f*drag))*ease(1.4f,-1.f,x);
   patch=max(patch,.92f*slit);
   patch=sat(patch+.095f*drag*beam);
 }
 if(kind==4){
   float bowl=hypotf(x-4.953f,y+4.027f),pot=hypotf(x-4.721f,y+4.401f);
   shade=mix(P{77,85,131},P{246,199,136},ease(.63f,.14f,fabsf(x+.51f*y-2.3f)));
   return shade*(.19f+.81f*ease(.079f,.27f,min(bowl,pot)));
 }
 if(kind==5 || kind==12){
   shade=t*P{.56f,.52f,.72f}+P{7,12,20};
   lit=t*P{1.21f,1.25f,1.08f}+P{14,17,9};
   patch=max(patch,.16f+.38f*glint+.19f*shine);
 }
 if(h>.27f && h<.84f && x>3.4f && x<5.35f && y<-3.43f && y>-4.76f && kind!=3 && kind!=12 && kind!=5){
    shade=t*P{.42f,.57f,.77f}+P{4,12,26};
    patch=.08f+.65f*ease(-.54f,.75f,tilt+stain*.33f);
 }
 P c=mix(shade,lit,patch);
 // The roof's underside reads as one large shape broken by a few waterlit edges.
 if(h>3.34f && kind!=12){
   float lid=ease(3.32f,3.94f,h)*ease(6.07f,4.83f,h);
   float occlusion=sat(1.f-shine*1.4f-.5f*patch-.55f*water);
   c=c*(P{1,1,1}-P{.235f,.159f,.193f}*(lid*occlusion));
 }
 float hit=sat((max(slash,blossom)*.68f+.065f*stain)*ease(1.64f,2.74f,h)*ease(5.35f,4.1f,h));
 if(kind==2) c=mix(c,P{262,237,186},hit);
 else c=mix(c,lit,hit);
 if(h<.20f && kind!=3)c=c*(.48f+.52f*ease(-.51f,.2f,h));
 return c;
}
int main(int argc,char** argv){
 FILE* plate=fopen("work/cuts.f32","rb");fread(bristle.data(),4,1024*1024,plate);fclose(plate);
 FILE *fp=fopen("work/surfaces.bin","rb");
 int nv,nt;fread(&nv,4,1,fp);fread(&nt,4,1,fp);
 vector<Corner> vertices(nv);fread(vertices.data(),sizeof(Corner),nv,fp);
 vector<int> tris(nt*3);fread(tris.data(),4,nt*3,fp);fclose(fp);
 for(int i=0;i<nt*3;i+=3)
   cover(project(vertices[tris[i]].p),project(vertices[tris[i+1]].p),project(vertices[tris[i+2]].p));
 fp=fopen("work/light.bin","wb");
 for(auto &v:vertices){
   P c=(v.kind==3)?v.t:hue(v.p,v.n,v.t,int(v.kind));fwrite(&c,12,1,fp);
 }
 if(argc>1 && std::string(argv[1])=="skyline"){fclose(fp);return 0;}
 // Integrate four subpixel samples of the sun and the hand-cut shadow
 // edge, centred on the same texels as the inlay rather than their corners.
 for(int i=0;i<2032;i++)for(int j=0;j<2032;j++){
    P p={(j-1015.5f)/118.f,(1015.5f-i)/118.f,.2725f};
    P c={0,0,0};
    for(float x:{-.25f,.25f})for(float y:{-.25f,.25f})
        c=c+hue(p+P{x/118.f,y/118.f,0},{0,0,1},{255,255,255},3)*.25f;
    float x=fabs(p.x),y=fabs(p.y);
    float corner=min({max(fabsf(x-5.94f),fabsf(y-4.98f)),max(fabsf(x-3.14f),fabsf(y-4.98f)),max(fabsf(x-5.94f),fabsf(y-2.56f))});
    float ao=.50f+.50f*ease(.38f,.78f,corner);
    ao*=.55f+.45f*ease(-.03f,.17f,max(fabsf(p.x-4.48f)-.81f,fabsf(p.y+4.13f)-.56f));
    c=c*ao;fwrite(&c,12,1,fp);
 }
 for(int i=0;i<1024;i++)for(int j=0;j<1024;j++){
    P p={(j-512)/36.f,(512-i)/36.f,0};
    float l=sunlight(p,{0,0,1})*canopy(p);fwrite(&l,4,1,fp);
 }
 fclose(fp);
}
