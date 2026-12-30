// Local-coordinate paint and daylight for the south bank. X east, Y north, Z up.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <vector>
#include <numeric>
#include <cstdlib>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return{x*b,y*b,z*b};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-b.y*z,z*b.x-b.z*x,x*b.y-b.x*y};}
 float len()const{return sqrtf(dot(*this));}
 V unit()const{return *this*(1/max(.000001f,len()));}
};
float sat(float x){return clamp(x,0.f,1.f);}
float s(float a,float b,float x){float v=sat((x-a)/(b-a));return v*v*(3-2*v);}
float line(float x,float w,float aa=.002){return s(w+aa,w-aa,fabsf(x));}
V lerp(V a,V b,float v){return a+(b-a)*sat(v);}
float sq(float x){return x*x;}
float f(float x){return x-floorf(x);}
V col(int c){return V{float(c>>16),float(c>>8&255),float(c&255)};}
unsigned seed=5567;
float randf(){seed=seed*1664525U+1013904223U;return (seed>>8)/16777216.f;}
float fleck(int i,int j){unsigned n=(unsigned)i*473239U+((unsigned)j*48271U+435); n=(n^(n>>13))*1274126177U;return ((n^(n>>16))&65535)/65535.f;}
struct P{unsigned char r,g,b;void put(V c){r=sat(c.x/255)*255+.5;g=sat(c.y/255)*255+.5;b=sat(c.z/255)*255+.5;}};
struct Face{V p[4];int c,k;float density;int n;};
struct UV{float u,v,x,y,z;V fibre;};
struct Patch{int w,h,x,y;bool rot;float a,b;float inset;};
vector<Face> faces;
vector<Patch> info;
int dim; float reach=22;
bool closeHouse=false;
constexpr float tau=6.28318530718f;
const int pad=4;
enum K{BASE,WOOD,WALL,FLOOR,TILE,STRAW,CLAY,WEAVE,RED,RIBBON,BIRD,CHALK,EARTH,THREAD,LEAF,GRASS,BRASS,SLIP,INDIGO,SKY};
// Ink laid down with a loaded flat, lifted with different pressures at each corner.
// Off-register tufts leave a dry fringe along the direction of travel.
const int N=1536;
float brush[N*N];
float &pt(int x,int y){return brush[((y+N*4)%N)*N+(x+N*4)%N];}
void pull(float x,float y,float length,float r,float sl,float bend,float value,float load){
 float angle=randf()-.48f,bristle=.2f+.36f*randf();
 for(int i=x-r;i<=x+length+1;i++){
  float u=(i-x)/length;float v0=y+sl*(i-x)+bend*(u-u*u)*4;
  float radius=max(.65f,r*(.71f+.29f*sinf(4.1f*u+.23f)-.18f*u+.05f*cosf(u*14)));
  for(int j=v0-radius-1;j<=v0+radius+1;j++){
   float h=(j-v0)/radius;
   float tooth=line(h-bristle,.045f,.04f);
   float a=.051f*sq(h)+h*angle*.23f+.083f*tooth;
   float b=1-.135f*fabsf(h+.27f)+.05f*sinf(h*10)-.23f*tooth;
   float op=load*s(a-.01f,a+.015f,u)*s(b+.02f,b-.013f,u)*s(radius+.55f,radius-.5f,fabsf(j-v0));
   float tint=value*(1+.18f*line(h+.62f,.1f,.035f)-.29f*tooth);
   float &q=pt(i,j);q+=op*(tint-q);
  }
 }
}
void loadBrush(){
 for(int pass=0;pass<4;pass++){
  float length[]={394,191,82,41};int cnt[]={80,226,441,595};
  for(int i=0;i<cnt[pass];i++){
   float x=N*randf(),y=N*randf(),l=length[pass]*(.53f+.76f*randf()),w=l*(.04f+.11f*randf());
   float sl=(randf()-.5f)*.26f+(i%9==0?.26f:0),bend=(randf()-.5f)*w,value=randf()*2-1;
   pull(x,y,l,w,sl,bend,value,.86);
   float d=randf()*l*.5f;
   pull(x+d,y+sl*d+w*1.03f,l*.62f,w*.19f,sl-.008f,bend*.38f,value,.67);
   if(randf()>.51f) pull(x+d*.74f,y+sl*d*.74f-w*.93f,l*.55f,w*.086f+.55f,sl+.012f,bend*.32f,value,.76);
  }
 }
}
float b(float x,float y){
 x=f(x)*N;y=f(y)*N;
 int i=x,j=y;float t=x-i,u=y-j;
 return (1-u)*((1-t)*pt(i,j)+t*pt(i+1,j))+u*((1-t)*pt(i,j+1)+t*pt(i+1,j+1));
}
// The coordinates below are in whole courses. The relief plate and
// the underpainting must agree even at the end of an odd-width roof.
V course(float across,float up){
 float x=across/6,y=up/3;
 float q=across+.018f*sinf(tau*(2*y+x))+.009f*b(2*y,3*x);
 float tile=f(q+.28f)-.28f;
 int bay=(int(floorf(q+.28f))%6+6)%6;
 float lap=up+.22f*tile*(1-tile)+.04f*fleck(bay,43)+.009f*b(3*x,4*y);
 return {tile,f(lap),float(bay)};
}
// Three seamless, independently addressable pigment fields. No colour
// conversion. The fired lips, split fibres and lime pulls share one map.
void plate(){
 vector<P> marks(N*N);
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
  float x=(i+.5f)/N,y=(j+.5f)/N;
  float drag=b(y,3*x),dry=b(2*y,6*x),tips=b(5*y,17*x);
  V t=course(6*x,3*y);
  float side=t.x+.28f, row=t.y, fillet=side+.006f*tips;
  float pool=(.78f+.21f*drag);
  float lip=line(row-.011f,.012f,.003f)*(.86f+.29f*dry)
    -.96f*line(row-.992f,.01f,.002f)-.55f*s(.949f,.997f,row);
  float ridge=.91f*line(fillet-.066f,.021f,.011f)-1.29f*line(fillet-.015f,.024f,.009f)
    -.55f*s(.966f,.999f,fillet)+.35f*line(fillet-.533f,.032f,.012f)*(.63f+.7f*drag);
  // Broken gold on the belly of each cover, denser oxide below its lip.
  float curl=x+.004f*sinf(tau*(2*y+x))+.0016f*drag;
  float lay=b(2*y+curl,4*curl);
  float belly=line(side-.47f+.065f*lay,.175f,.07f);
  float gold=belly*(.43f*lay+.64f*s(.3f,.72f,dry+.39f*lay));
  float oxide=pool*(.82f*lip+.65f*ridge)+.46f*drag+.26f*dry+.13f*tips
    +gold+.24f*b(4*y,7*curl)+.13f*b(7*y,9*x);
  float h=y+.008f*sinf(tau*x+.4f)+.0025f*sinf(3*tau*x+tau*y)+.0013f*b(x,y);
  float longPull=b(x,4*h),fine=b(2*x,9*h);
  float fibre=.74f*longPull+.49f*fine+.23f*b(3*x,16*h)
    -.42f*line(f(h*49+.083f*longPull)-.47f,.08f,.04f)*s(-.38f,.47f,fine);
  float lime=.71f*b(x,y)+.49f*b(2*x+y,2*y)+.26f*b(5*x-y,5*y+x)+.15f*b(7*x,10*y);
  auto pigment=[](float v){return 4*roundf(v*.25f);};
  marks[j*N+i].put(V{128,128,128}+V{pigment(oxide*62),pigment(fibre*76),pigment(lime*83)});
 }
 FILE* fp=fopen(".work/grain.rgb","wb");fwrite(marks.data(),3,marks.size(),fp);fclose(fp);
}
// Planar coordinates stay affine across both triangles. Across the hips
// the rows taper but the palm ribs still follow the pitch straight down.
V fibre(int id,int j){
 const auto& a=faces[id];const auto& m=info[id];
 V along=(a.p[1]-a.p[0]).unit(),up=(a.p[a.n-1]-a.p[0]);
 up=(up-along*up.dot(along)).unit();
 V d=a.p[j]-a.p[0];
 float x=d.dot(along),y=d.dot(up),u=fleck(id,9),v=fleck(id,4);
 if(a.k==TILE)return {x/m.a*roundf(m.a/.174f)/6,y/m.b*roundf(m.b/.312f)/3,3};
 if(a.k==STRAW)return {y+u,x*1.46f+v,2};
 if(a.k==WOOD||a.k==INDIGO){
  if(m.b>m.a)swap(x,y);
  return {x+u,1.23f*y+v,1};
 }
 if(a.k==CLAY||a.k==BRASS){
  if(m.b>m.a)swap(x,y);
  return {1.29f*x+u,1.78f*y+v,a.k==BRASS?4.f:5.f};
 }
 if(a.k==WEAVE||a.k==THREAD)return {2*x+u,2*y+v,6};
 if(a.k==CHALK||a.k==BIRD||a.k==RIBBON)return {x*1.74f+u,y*1.74f+v,7};
 return {x+u,y*1.13f+v,0};
}
struct Depth{
 int n; V U,W,D;
 vector<float> heights;
 V proj(V p)const{p.z-=2;return V{U.dot(p)+n*.5f,W.dot(p)+n*.5f,D.dot(p)};}
 void init(int size,V l){
  n=size;D=l.unit();U=D.cross({0,0,1}).unit()*(n/reach);W=D.cross(U);
  heights.assign(n*n,-100);
  for(auto &a:faces){
   if(a.k==SKY)continue;
   V p=proj(a.p[0]),q=proj(a.p[1]);
   for(int v=2;v<a.n;v++){
    V r=proj(a.p[v]),e=q-p,h=r-p;
    float den=e.x*h.y-e.y*h.x;
    if(fabsf(den)>.00001f){
     int x0=max(0,int(ceilf(min({p.x,q.x,r.x})))),y0=max(0,int(ceilf(min({p.y,q.y,r.y}))));
     int x1=min(n-1,int(max({p.x,q.x,r.x}))),y1=min(n-1,int(max({p.y,q.y,r.y})));
     for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float i=((x-p.x)*h.y-(y-p.y)*h.x)/den,j=((y-p.y)*e.x-(x-p.x)*e.y)/den;
      if(i>=0&&j>=0&&i+j<=1.00001f){
       float& t=heights[y*n+x];t=max(t,p.z+i*e.z+j*h.z);
      }
     }
    }
    q=r;
   }
  }
 }
 float visible(V p,float bias,int i=0,int j=0)const{
  V v=proj(p);
  auto tap=[&](int x,int y){
   if(x<0||x>=n||y<0||y>=n)return 1.f;
   return s(bias*1.72f,bias*.38f,heights[y*n+x]-v.z);
  };
  if(!closeHouse)return tap(int(v.x+.5f)+i,int(v.y+.5f)+j);
  int x=int(v.x)+i,y=int(v.y)+j;
  float a=f(v.x),b=f(v.y);
  return (1-b)*((1-a)*tap(x,y)+a*tap(x+1,y))+b*((1-a)*tap(x,y+1)+a*tap(x+1,y+1));
 }
}sun,sky[10];
unsigned char parrot[1380][780][4];
float petals(float x,float y,float a,float d,float t){
 float r=sqrtf(x*x+y*y),th=atan2f(y,x);
 return line(r-(a+d*cosf(th*t)),.008,.003);
}
V paint(int id,V p,V n,float u,float v){
 auto& face=faces[id];auto k=face.k;auto& m=info[id];
 float x=p.x,y=p.y,z=p.z;
 float U=m.a*u,T=m.b*v;
 float X=abs(n.x)>.73f?y:x+.08f*y,Y=abs(n.z)>.63f?y:z+.07f*y;
 float edge=min(min(U,m.a-U),min(T,m.b-T));
 float a=b(X*.19f+z*.07f,Y*.23f-.034f*X),ink=b(.54f*X,.61f*Y-.036f*X),small=b(1.39f*X,1.65f*Y+.15f*X);
 float mark=.68f*a+.54f*ink+.31f*small,glint=0;
 V c=col(face.c);
 if(k==WOOD||k==INDIGO){
  float l=m.a>m.b?U:T,h=m.a>m.b?T:U;float phase=fleck(id,53);
  h+=.009f*sinf(l*3+phase*13)+.003f*sinf(l*8+phase);
  float grain=b(.3f*l+phase,h*1.57f)+.35f*b(.6f*l,h*4+phase);
  float streak=line(f(h*25+grain*.07f)-.56f,.056f,.044f)*s(-.3f,.4f,grain);
  mark=grain*1.35f+.22f*a-.64f*streak;
  glint=.27f*line(edge+.003f*grain,.006,.004)*(.53f+.5f*grain);
 }else if(k==WALL){
  float h=z+.02f*ink+.004f*small;
  float stain=s(1.04f,.31f,h+.13f*a);
  c=lerp(c,col(0x907b4d),.31f*stain);
  c=lerp(c,col(0xb44b30),s(.844f,.825f,h)+line(h-.91f,.016f,.006f));
  c=lerp(c,col(0xfac058),line(h-.792f,.012f,.006f));
  mark=.95f*mark+.3f*stain*small;
 }else if(k==TILE){
  // The cover tiles run down slope. The troughs collect oxide at their lower lip.
  float j=roundf(m.a/.174f),q=u*j+.03f*b(T*.23f,U*.58f)+.022f*sinf(T*5+U*.68f);
  float tile=f(q),row=f(v*roundf(m.b/.312f)+.015f*ink+tile*(1-tile)*.24f+.052f*fleck(floorf(q),43));
  if(closeHouse){
   V t=course(u*j,v*roundf(m.b/.312f));
   tile=f(t.x);row=t.y;q=u*j+.28f;
  }
  float variation=fleck(floorf(q),floorf(v*roundf(m.b/.312f)+.05f));
  float roll=.39f*cosf(6.283f*(tile-.34f))-.86f*line(tile-.72f,.055,.07);
  float slip=(variation-.5f)*.89f+.52f*(fleck(floorf(q),8)-.5f);
  c=lerp(c,col(0x914334),.27f+.32f*a-slip*.3f);
  mark=.43f*mark+.62f*b(T*.53f,U*1.85f)+roll+slip-.95f*s(.87f,1,row);
  glint=.15f*line(tile-.28f,.048f,.066f)*(.74f+.5f*ink)+.14f*s(.14f,.016f,row);
 }else if(k==STRAW){
  float ww=m.inset?m.a:m.a+((face.p[2]-face.p[3]).len()-m.a)*v;
  float w=(u-.5f)*ww+.014f*sinf(8*T+2*U)+.019f*a;
  float tufts=b(T*.27f,w*.95f)+.62f*b(T*.55f,w*3.67f)+.36f*b(T*.91f,6.8f*w);
  float j=sin(36*w+tufts*1.6f);
  float blades=sinf(w*145+3*tufts);
  mark=.87f*tufts+.35f*a+.17f*j+.19f*blades;
  glint=.13f*s(.7f,1.15f,blades)*s(-.42f,.47f,tufts);
  c=c*V{.89f,.921f,1.04f}*(.82f+.18f*s(.02f,.25f,1-v+.05f*tufts));
 }else if(k==GRASS){
  float kernels=b(x*3.1f,y*5.1f)+.49f*b(y*5.7f,x*6.35f);
  mark=.64f*ink+1.39f*kernels;
  glint=.18f*s(.42f,.79f,kernels);
 }else if(k==WEAVE||k==THREAD){
  float h=(k==WEAVE?z:T)+.004f*ink;
  float l=(abs(n.x)>.6f?y:x);
  float stripe=cosf(h*241),warp=cosf(l*192),weft=cosf(h*120.5f)*cosf(l*96);
  mark+=.45f*stripe+.29f*warp+.36f*weft;
  c=lerp(c,col(0x8a3625),line(f(h*6)-.48f,.092,.03));
 }else if(k==CLAY||k==BRASS){
  mark=.64f*a+.82f*b(X*.43f,z*2.64f);
  glint=k==BRASS?.91f*s(.55f,.96f,-n.x+.15f*ink)*(.57f+.4f*n.z):.17f*s(.79f,.98f,-n.x);
 }else if(k==RIBBON){
  float j=f(u*roundf(m.a/.19f)+.018f*small)-.5f,h=v-.5f+.018f*ink;
  float d=abs(j)+.67f*abs(h);
  c=lerp(c,col(0xfabb54),line(d-.299f,.04,.024)+line(abs(h)-.41f,.033f,.02f));
  c=lerp(c,col(0xffdc8c),s(.124f,.055f,d));
 }else if(k==BIRD){
  int i=clamp(int((u+.003f*ink+.0018f*small)*780),0,779),j=clamp(int((1-v-.002f*a-.001f*small)*1380),0,1379);
  auto t=parrot[j][x<0?779-i:i];
  c={float(t[0]),float(t[1]),float(t[2])};
  float thin=b(U*1.12f,T*1.6f)+.62f*b(T*2.32f,U*2.74f)+.37f*small;
  mark=.67f*ink+.97f*thin;
  c=lerp(c,col(0xffc570),s(.57f,1.1f,thin)*.34f);
 }else if(k==CHALK){
  float l=U-.5f*m.a+.0021f*ink+.0006f*small,h=T-.5f*m.b+.0021f*a+.0006f*small;
  float r=hypotf(l,h);
  float drawing=petals(l,h,.32f,.14f,8)+petals(l,h,.27f,.113f,8)+petals(h,l,.127f,.055f,4)+line(r-.06f,.01f)+line(r-.497f,.008f);
  float an=atan2f(h,l);
  drawing+=s(.021f,.012f,hypotf(r-.39f,.36f*(f(an*8/6.283185f)-.5f)*.79f));
  drawing+=line(abs(h)-.58f,.009f)*s(.59f,.51f,abs(l))+line(abs(l)-.58f,.009f)*s(.59f,.51f,abs(h));
  c=lerp(c,col(0xffefc4),drawing*(.9f+.2f*small));
 }else if(k==FLOOR||k==SLIP){
  mark=.65f*mark+.48f*b(.14f*x,.56f*y-.028f*x);
  if(k==SLIP)glint=.17f*line(edge,.011f,.008f);
 }else if(k==EARTH){
  float g=sqrtf(sq(x*.82f)+sq(y));float lawn=s(2.25f,5.15f,abs(y+5.2f-.19f*x)+a*1.47f+1.6f*ink+1.36f*sinf(.87f*x));
  c=lerp(c,col(0x949e43),lawn);
  if(reach>30) c=lerp(c,col(0x508965),s(7,16,abs(y+4)+2.f*ink));
  mark=.45f*mark+.45f*b(.071f*x,.12f*y);
 }else if(k==SKY){
  float th=atan2f(y,x);float g=b(th*.8f,z*.07f-.18f*th),scud=b(th*2.16f,z*.22f+.32f*th);
  float alpha=s(1.f,29,z+2*g);
  V skycol=lerp(col(0xfff6c7),col(0x62bdcd),alpha);
  skycol=lerp(skycol,col(0xfffee3),s(.14f,.71f,g+.33f*scud)*.75f);
  float mountains=6.3f+3*sinf(th*6)+1.84f*cosf(14*th)+.76f*sinf(32*th)+.35f*g;
  skycol=lerp(skycol,col(0x97c7be),s(mountains+.22f,mountains-.3f,z)*.65f);
  float grove=2.3f+.92f*cosf(14*th)+.54f*sinf(57*th)+scud*.9f;
  return lerp(skycol,col(0x599e93)+V{21,21,13}*g,s(grove+.31f,grove-.26f,z));
 }
 if(k==BASE||k==LEAF)mark*=.37f;
 if(k==TILE)c=c*V{.92f,.935f,1.04f};
 V under=c*(1+.195f*mark)+V{14,3,-6}*mark;
 float key=n.dot(sun.D);
 float open=0,den=.01f;
 for(auto &l:sky){
  float w=max(0.f,n.dot(l.D)+.16f);
  V pt=p+n*.044f;
  float io=l.visible(pt,.046f);
  if(k==WALL||k==CHALK||k==FLOOR||k==BIRD||k==SLIP)io=(2*io+l.visible(pt,.045f,1,1)+l.visible(pt,.045f,-1,-1)+l.visible(pt,.045f,-1,1)+l.visible(pt,.045f,1,-1))/6;
  open+=io*w;den+=w;
 }
 open/=den;
 V org=p+n*.013f;
 float light=(sun.visible(org,.019f)*2+sun.visible(org,.02f,1)+sun.visible(org,.02f,-1)+sun.visible(org,.02f,0,1)+sun.visible(org,.02f,0,-1))/6;
 float gx=x+.78f*z,gy=y+1.04f*z;
 float dap=b(.127f*gx,.19f*gy-.05f*gx),leaves=b(.38f*gx,.48f*gy+.08f*gx);
 float canopy=s(-.16f,.46f,.32f+.49f*sinf(1.19f*gx+.45f*gy)+.23f*sinf(2.31f*gy-.86f*gx)+.58f*dap+.61f*leaves);
 if(k==TILE||k==STRAW)canopy=.46f+.46f*s(-.36f,.68f,.36f+.44f*sinf(gx*.76f+gy*.38f)+.28f*dap+.095f*leaves);
 if(k==EARTH)canopy=.16f+.8f*s(-.43f,.77f,.21f+.42f*sinf(gx*.85f-gy*.7f)+dap*.53f+leaves*.22f);
 float sunlit=light*s(.04f,.33f,key+.059f*mark)*(.15f+.85f*canopy);
 float base=.269f+.357f*open+.039f*n.z+.038f*(-n.y)+.024f*ink;
 float low=s(1.6f,.04f,z+.085f*mark);
 float rim=k==EARTH?0.f:low*.08f;
 V cool=under*V{.79f,.963f,1.15f}*(base-rim)+V{8,16,25}*(.84f+.4f*open);
 V warm=under*V{1.087f,1.026f,.916f}*(.75f+.34f*sat(key))+V{18,13,6};
 float pool=line(x+.52f*y+.78f*z-1.37f+.08f*ink,.52f,.14f)*s(-.2f,-.82f,y)*s(2.8f,1.85f,z);
 if(k==BIRD||k==CHALK)pool=.73f+.11f*ink;
 V out=lerp(cool,warm,sunlit);
 out=lerp(out,warm,.38f*pool*(1-sunlit));
 out=out+V{28,12,3}*(low*open*(1-sunlit));
 if(k==CHALK)out=lerp(out,c,.21f);
 if(k==GRASS)out=lerp(out,under,.28f);
 if(k==BRASS)out=out+V{47,32,14}*(.59f+.34f*n.z);
 if(k==LEAF)out=lerp(out,under,.49f);
 if(k==LEAF && reach>30)out=out*(.86f+.16f*b(x*.19f+z*.04f,z*.46f+y*.13f)) + V{0,3,8};
 out=lerp(out,V{255,222,145},glint*(.25f+.75f*sunlit));
 if(k==EARTH&&reach>30){
  out=lerp(out,col(0x6fa394),s(14.f,30.f,hypotf(x*.84f,y))* .86f);
 }
 if(k==EARTH && reach<30)out=lerp(out,V{181,207,202},s(5.54f,10.1f,hypotf(x*.64f,y)));
 return out;
}
bool pack(float sc){
 vector<int> ord;
 for(int i=0;i<faces.size();i++){
  auto& a=faces[i];auto& r=info[i];
  r.a=(a.p[1]-a.p[0]).len();r.b=(a.p[3]-a.p[0]).len();
  if(closeHouse&&a.k==STRAW&&a.n==4&&r.a>.8f){
   r.inset=(a.p[3]-a.p[0]).dot((a.p[1]-a.p[0]).unit())/r.a;
   r.b=sqrtf(max(0.f,sq(r.b)-sq(r.inset*r.a)));
  }
  if(!a.density)continue;
  float pp=a.density*(a.density>=350?1.f:sc);
  r.w=max(4,int(r.a*pp)); r.h=max(4,int(r.b*pp));
  r.rot=r.w<r.h;
  if(r.rot)swap(r.w,r.h);
  if(r.w>dim-2*pad)return false;
  ord.push_back(i);
 }
 sort(ord.begin(),ord.end(),[](int i,int j){return info[i].h>info[j].h;});
 int x=0,y=24,h=0;
 for(auto i:ord){
  auto& r=info[i];
  if(x+r.w+2*pad>dim){x=0;y+=h;h=0;}
  if(y+r.h+2*pad>dim)return false;
  r.x=x+pad;r.y=y+pad; x+=r.w+2*pad;h=max(h,r.h+2*pad);
 }
 return true;
}
int main(int argc,char**argv){
 if(argc==2){loadBrush();plate();return 0;}
 dim=atoi(argv[1]);reach=atof(argv[2]);
 closeHouse=dim>=2560&&reach==22;
 FILE *in=fopen(".work/faces","rb");
 Face face;while(fread(&face,sizeof(face),1,in)==1)faces.push_back(face);fclose(in);
 FILE *art=fopen(".work/painting","rb");if(!art||!fread(parrot,sizeof(parrot),1,art))return 1;fclose(art);
 loadBrush();info.resize(faces.size());
 float scale=1;while(!pack(scale)){scale*=.956f;if(scale<.08)return 2;}
 printf("%zu faces, %dx%d at %.3f density\n",faces.size(),dim,dim,scale);
 sun.init(closeHouse?4096:reach>30?3584:2560,{-.78,-1.04,1});
 for(int i=0;i<10;i++){
  float t=i*2.399963f;
  sky[i].init(closeHouse?1152:reach>30?1024:768,{cosf(t),sinf(t),.14f+i*.13f});
 }
 vector<UV> coords;
 vector<P> atlas(dim*dim,{115,78,58});
 for(int i=0;i<24*dim;i++)atlas[i]={255,255,255};
 for(int i=0;i<faces.size();i++){
  auto& a=faces[i];auto r=info[i];auto p=a.p;
  V n=(p[1]-p[0]).cross(p[2]-p[0]).unit();
  for(int j=0;j<a.n;j++){
   float u=j==1||j==2,v=j>=2;
   if(!a.density){
    V q=paint(i,p[j]*.9f+(p[0]+p[1]+p[2]+p[3])*.025f,n,u,v)*(1.f/255);
    coords.push_back({.5f,1-10.f/dim,sat(q.x),sat(q.y),sat(q.z)});
   }else{
    if(v)u+=r.inset*(1-2*u);
    if(r.rot)swap(u,v);
    coords.push_back({(r.x+.5f+u*(r.w-1))/dim,1-(r.y+.5f+v*(r.h-1))/dim,1,1,1});
   }
   if(closeHouse)coords.back().fibre=fibre(i,j);
  }
  if(!a.density)continue;
  for(int y=-pad;y<r.h+pad;y++)for(int x=-pad;x<r.w+pad;x++){
   auto sample=[&](float dx,float dy){
    float u=sat((x+dx)/(r.w-1)),v=sat((y+dy)/(r.h-1));
    if(r.rot)swap(u,v);
    V t=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[3]*(1-u)+p[2]*u)*v;
    if(r.inset)t=p[0]+(p[1]-p[0])*(u-r.inset*v)+(p[3]-p[0])*v;
    if(a.n==3)t=p[0]+(p[1]-p[0])*max(u,v)+(p[2]-p[1])*v;
    return paint(i,t,n,u,v);
   };
   V colour=closeHouse?(sample(-.375f,.125f)+sample(-.125f,-.375f)+sample(.375f,-.125f)+sample(.125f,.375f))*.25f:sample(0,0);
   atlas[(y+r.y)*dim+x+r.x].put(colour);
  }
 }
 FILE *out=fopen(".work/atlas","wb");fwrite(coords.data(),sizeof(UV),coords.size(),out);fwrite(atlas.data(),3,atlas.size(),out);fclose(out);
}
