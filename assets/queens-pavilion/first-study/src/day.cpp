// Orthographic painted sunlight, with a second pass on the flagstone atlas.
#include <cstdio>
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
float canopy(P p){
 float u=p.x+1.497f*p.z,v=p.y-.883f*p.z;
 float s=.47f*wave(u*.78f,v*.76f)+.27f*wave(u*2.9f,v*3.6f)+.13f*wave(u*9.5f,v*12.2f);
 return .3f+.70f*ease(-.08f,.04f,s+.15f-.13f*cosf(u*.5f+v*.61f)+.19f*sinf(v*.85f+u*.31f));
}
float edge(P p){return max(fabsf(p.x)-6.07f,fabsf(p.y)-5.1f);}
P hue(P p,P n,P t,int kind){
 float tilt=n.dot(light),v=sunlight(p,n);
 float sun=v*ease(-.02f,.36f,tilt);
 float f=wave(.68f*p.x+.68f*p.z,.64f*p.y);
 float outer=ease(-2.6f,2.f,edge(p));
 float exposed=ease(4.14f,4.7f,p.z)*ease(-.15f,.42f,n.z);
 float low=ease(1.2f,.32f,p.z);
 float sky=sat(.34f+.22f*n.z+.33f*outer+.14f*f+.05f*n.x+.08f*n.y+.3f*exposed);
 float fill=.15f+.41f*sky+.06f*tilt;
 float glimmer=.5f+.5f*wave(1.7f*p.x+.23f*p.z,p.y*.97f-.67f*p.z);
 float gold=ease(.36f,.90f,glimmer)*(.55f+.45f*outer);
 float sparkle=canopy(p);
 if(p.z>4.42f) sparkle=mix({sparkle,0,0},{.95f,0,0},.63f*ease(4.4f,7.f,p.z)).x;
 P lit=t*P{1.20f,1.12f,.97f}*(.73f+.27f*sat(tilt)+.075f*f);
 P shade=t*P{.75f,.93f,1.12f}*fill+P{5,16,28}*(.47f+.75f*sky);
 float reflection=gold*(.09f+.25f*outer+.14f*low);
 shade=shade+P{38,63,48}*(.16f*sky*(1-n.y));
 shade=mix(shade,t*P{.94f,.63f,.38f},reflection);
 if(kind==1){ // chased metal
    float hot=.5f+.5f*sinf(6.2f*n.z+3.8f*n.x-1.3f*n.y+f);
    shade=mix(P{42,31,36},t*P{.85f,.67f,.48f},.13f+.43f*hot+.23f*gold);
    lit=mix(t*P{.68f,.50f,.41f},P{329,280,185},(.44f+.52f*hot));
    if(n.z>.33f || tilt>.75f)lit=lit*1.23f;
 }
 if(kind==2 || kind==4){ // fresco and woven straw
    float accent=ease(.16f,.91f,glimmer);
    if(kind==2) accent=max(accent,ease(1.6f,0.f,fabsf(p.x+1.42f*p.y-4.3f)));
    shade=mix(shade,t*P{.88f,.78f,.7f},.21f+.55f*accent);
    if(kind==4)shade=t*P{.56f,.55f,.63f};
 }
 if(kind==5)shade=shade*1.27f;
 if(kind==3){ // paving in the shade of the pavilion
    float pool=.5f+.5f*wave(.68f*p.x,.84f*p.y);
    shade=mix(P{40,44,59},P{80,110,115},.1f+.62f*outer+.26f*pool);
    shade=shade+P{40,18,1}*(.55f*gold+.30f*outer);
    lit=P{295,269,224}*(.91f+.06f*f);
 }
 P paint=mix(shade,lit,sun*sparkle);
 if(kind==6)paint=paint*(.72f+.28f*ease(-.04f,.55f,p.z));
 // Broken reflection from the warm approach. Two smaller glints reach the pot and the north tie.
 float pool=ease(2.13f,.25f,fabsf(p.x+1.22f*p.z-2.09f+.24f*f))*ease(-2.3f,-4.9f,p.y)*ease(2.41f,3.02f,p.z)*ease(4.95f,4.13f,p.z);
 pool+=ease(1.54f,.17f,fabsf(p.y+3.86f-.8f*p.z))*ease(2.75f,4.56f,p.x)*ease(2.1f,.68f,p.z);
 pool+=ease(2.8f,.16f,fabsf(p.x+3.1f*p.z-17.86f))*ease(1.f,4.4f,p.y)*ease(6.11f,4.56f,p.z);
 pool*=.39f+.53f*ease(-.52f,.39f,wave(p.x*2.3f,p.z*4.55f+p.y));
 if(kind!=3)paint=mix(paint,t*P{1.09f,.94f,.65f},sat(pool));
 if(p.z>3.32f && p.z<4.6f && p.y< -4.2f)paint=paint+P{24,37,31}*ease(-1.f,2.2f,p.x)*(.54f+.46f*n.x);
 if (kind==4){
   float bowl=sqrtf((p.x-4.953f)*(p.x-4.953f)+(p.y+4.027f)*(p.y+4.027f));
   float pot=sqrtf((p.x-4.721f)*(p.x-4.721f)+(p.y+4.401f)*(p.y+4.401f));
   paint=paint*(.24f+.76f*ease(.079f,.26f,min(bowl,pot)));
 }
 if (kind==2 && p.y < -4.56f && fabsf(p.x)<1.6f)
    paint=mix(paint,t*P{1.11f,.96f,.72f},ease(.84f,.15f,fabsf(p.x+.45f))* .81f);
 if (kind==2 && p.z>5.7f)paint=paint*1.23f;
 return paint;
}
int main(){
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
 for(int i=0;i<2032;i++)for(int j=0;j<2032;j++){
    P p={(j-1016)/118.f,(1016-i)/118.f,.2725f};
    P c=hue(p,{0,0,1},{255,255,255},3);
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
