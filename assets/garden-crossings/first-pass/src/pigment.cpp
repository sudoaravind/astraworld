// Sun and diffuse sky visibility in bridge space. Every face gets a separate
// chart. The first chart direction follows the tool that shaped the piece.
#include <algorithm>
#include <array>
#include <vector>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <cstdlib>
using namespace std;
struct V{
    float x,y,z;
    V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
    V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
    V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
    V operator*(float a)const{return {x*a,y*a,z*a};}
    float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
    V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
    float len()const{return sqrtf(dot(*this));}
    V unit()const{return *this*(1/max(.000001f,len()));}
};
V mix(V a,V b,float t){return a+(b-a)*t;}
float sat(float x){return max(0.f,min(x,1.f));}
float smooth(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
float stripe(float d,float r,float f){return smooth(r+f,r-f,fabs(d));}
float sq(float t){return t*t;}
float noise(unsigned n){
    n ^= n>>16; n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;
    return (n&0xffff)/65535.f;
}
enum {teak,red,ironwood,jade,gold,rust,gneiss,granite,laterite,sand,brass,band,road,plank,fresh,peg,polish,coir,panel,flower,endgrain};
V hex(int i){return {float(i>>16),float((i>>8)&255),float(i&255)};}
int pigments[]={0x924a32,0xa63d25,0x5e372d,0x2e6460,0xe7a248,0xb5452a,0xa18263,0xd19767,0xb86541,0xd6a476,0xc67c3b,0x922b1c,0xd98c4a,0xd18a52,0xe3b273,0x803a20,0xc7763f,0xe7ac65,0,0,0xbc7949};
struct Chart{
    V p[4];
    int mat,id;
    float rate,offset;
    float du,dv; V n;
    int x,y,w,h;
    bool swap;
};
vector<Chart> Q;
int N,region;
struct Depth{
    V dir,a,b;
    float zoom;
    int w,h;
    vector<float> data;
    V project(V p)const{
        p=p-V{0,0,3};
        return {p.dot(a)*zoom+w*.5f,p.dot(b)*zoom+h*.5f,p.dot(dir)};
    }
    void triangle(V u,V v,V t){
        int x0=max(0,int(min({u.x,v.x,t.x}))), x1=min(w-1,int(max({u.x,v.x,t.x})));
        int y0=max(0,int(min({u.y,v.y,t.y}))), y1=min(h-1,int(max({u.y,v.y,t.y})));
        v=v-u;t=t-u;
        float d=v.x*t.y-v.y*t.x;
        if(fabs(d)<1e-7)return;
        for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
            float i=x+.5f-u.x,j=y+.5f-u.y,k=(i*t.y-j*t.x)/d,l=(j*v.x-i*v.y)/d;
            if(k>=0&&l>=0&&k+l<=1)data[x+y*w]=max(data[x+y*w],u.z+v.z*k+t.z*l);
        }
    }
    void init(V v,float res){
        dir=v.unit(); b=dir.cross({1,0,0}).unit();a=b.cross(dir);
        zoom=res; w=int(56*res);h=int(13*res);
        data.assign(w*h,-80.f);
        for(auto &q:Q){
            V p=project(q.p[0]),r=project(q.p[1]),s=project(q.p[2]),t=project(q.p[3]);
            triangle(p,r,s);triangle(p,s,t);
        }
    }
    float visibility(V p)const{
        V t=project(p);
        int x=int(t.x),y=int(t.y);
        if(x<0||y<0||x>=w||y>=h)return 1;
        return smooth(.079f,.003f,data[x+y*w]-t.z);
    }
};
Depth beams[10];
// Paint clustered curved marks in a field, then comb them around knots in grain space.
constexpr int M=1536;
float marks[M*M];
mt19937 rng(32844);
float r(){return rng()/4294967296.f;}
float &pixel(int i,int j){return marks[(i+M*128)%M+M*((j+M*128)%M)];}
void drag(float x,float y,float a,float len,float half,float bow,float value,float alpha){
    float bias=r()-.5f;
    for(int i=-.15f*len;i<len*1.18f;i++){
        float t=i/len;
        float c=y+t*a*len+4*t*(1-t)*bow;
        float width=max(.9f,half*(.85f+.21f*sinf(6*t)+.051f*sinf(21*t)-.64f*t*t));
        for(int j=c-width;j<=c+width;j++){
            float h=(j-c)/width;
            float phase=sinf(h*29+bias*4)*.035f+sinf(h*8)*.05f;
            float tail=1-.23f*fabsf(h+bias)+phase+stripe(h-.34f,.07f,.04f)*.17f;
            float mask=smooth(bias*h*.21f+phase,bias*h*.21f+phase+.024f,t)*smooth(tail,tail-.019f,t);
            mask*=smooth(1,.83f,fabsf(h))*(.88f+.082f*sinf(h*32))*(1-.56f*stripe(h+.58f,.044f,.047f));
            auto &f=pixel(x+i,j);f+=(value-f)*alpha*mask;
        }
    }
}
void gesso(){
    for(int l=0;l<4;l++){
        int count[]={148,446,1060,1320};
        float lengths[]={317,173,67,41};
        for(int k=0;k<count[l];k++){
            float x=r()*M,y=r()*M,a=.17f*(r()-.5f),len=lengths[l]*(.56f+.94f*r()),w=len*(.041f+.131f*r());
            float val=(r()<.51f?-1:1)*(.33f+.86f*r()),bow=w*(r()-.5f);
            drag(x,y,a,len,w,bow,val,.93f-l*.081f);
            if(r()>.21f)drag(x+len*.14f,y+w*1.04f,a+.024f,len*.81f,w*.226f,bow,val*.97f,.85f);
            if(r()>.42f)drag(x+len*.38f,y-w*.88f,a,len*.7f,w*.087f,bow,val*1.2f,.77f);
        }
    }
}
float patch(float x,float y){
    x=x*428+M*3; y=y*428+M*3;
    int i=floorf(x),j=floorf(y);
    x-=i;y-=j;
    return (1-y)*(pixel(i,j)*(1-x)+pixel(i+1,j)*x)+y*(pixel(i,j+1)*(1-x)+pixel(i+1,j+1)*x);
}
unsigned char art[2][512*1024*4];
V enamel(int m,float u,float v){
    int i=int(511*sat(u))+512*int(1023*sat(1-v));
    auto f=&art[m-panel][i*4];return {float(f[0]),float(f[1]),float(f[2])};
}
float canopy(float u,float v,float dry){
    dry=patch(.49f*u,.62f*v);
    float t=u+.19f*v+.29f*sinf(1.74f*v+.32f*u)+dry*.44f;
    float broad=.51f*cosf(.492f*t-1)+.24f*sinf(.941f*t-.82f*v)+.28f*sinf(1.61f*v+1.77f*t);
    float br=.66f*patch(u*.32f+v*.15f,v*.42f)+.4f*patch(.82f*u,v*.87f);
    float mask=broad+.24f*br+.145f*dry;
    if(region==0)return .025f+.975f*smooth(-.09f,.25f,mask+.082f*u+.114f);
    return .087f+.913f*smooth(-.7f,-.35f,mask+(region==1?.16f:.22f)-fabsf(u)*.046f);
}
V paint(Chart &q, float a,float b){
    auto &p=q.p;
    V P=mix(mix(p[0],p[1],a),mix(p[3],p[2],a),b),n=q.n;
    float X=P.x,Y=P.y,Z=P.z;
    int m=q.mat,idx=q.id;
    bool stone=m>=gneiss&&m<=sand,deck=m==plank||m==fresh||m==road;
    bool metal=m==gold||m==brass;
    float s=noise(idx),g=noise(idx+639),u=q.offset+a*q.du,v=b*q.dv;
    if(stone&&abs(n.z)<.78f){u=abs(n.y)>.55f?X:Y;v=Z;}
    float f=(.5f-s)*2;
    float U=u+s*5,Vv=v+g*3;
    // Long swirls, short companion marks, and a little exposed edge.
    float knot=expf(-sq(4.7f*(u-.32f-3*s))-sq((v-q.dv*.56f)*11));
    float cy=Vv+.033f*sinf(U*3.0f+v*6)+.007f*sinf(U*7.9f+Vv*13)+.061f*knot;
    if(stone)cy=Vv*.74f+U*.23f;
    float broad=patch(U*.294f,cy*.644f);
    float dry=patch(U*.77f,cy*1.43f+.057f*U);
    float fine=patch(U*1.76f+.55f,cy*3.05f);
    float br=.68f*broad+.55f*dry+.24f*fine;
    float ring=cosf(cy*93+2*broad+.55f*fine);
    float taper=stripe((v+.007f*dry)-q.dv*.065f,.002f,.007f)*smooth(-.65f,.34f,dry+.23f*broad);
    float edge=smooth(.035f,0.f,min(v,q.dv-v)+.018f*fine);
    V c=hex(pigments[m]);
    if(m==panel||m==flower){
        float feck=patch(u*2,v*3), wear=patch(u*4.1f,v*4.8f-.7f*u);
        c=enamel(m,a+.0021f*wear,b+.0018f*feck);
        c=mix(c,hex(0xd98850),.51f*smooth(.65f,.88f,wear+.34f*feck)+.28f*edge);
        c=c*(1+.139f*feck+.083f*wear+.08f*br)+V{12,7,2}*dry;
    }else if(m==endgrain){
        float x=X+.57f*s, z=Z+.52f*g;
        float mark=patch(x*1.5f,z*1.6f);
        float line=cosf(z*168+x*12+3.8f*sinf(x*24)+mark*.68f);
        c=c*(.88f+.13f*f+.18f*mark+.062f*line);
    }else if(stone){
        c=c*(1+.105f*f+.22f*br+.051f*patch(1.5f*Vv,U)) + V{6,12,22}*broad;
        c=mix(c,hex(0x333e36),.74f*smooth(.54f,.27f,Z+.145f*br));
    }else if(metal){
        float gleam=smooth(.46f,.85f,.48f*sinf(41*X-32*Y+7*Z)+.33f*br+.28f*fine+.38f);
        c=mix(c,hex(0x50816b),.79f*smooth(.36f,.97f,broad+.29f*dry+.09f*edge));
        c=mix(c,hex(0xffef9d),gleam*.59f)*(1+.112f*br+.16f*taper);
    }else if(m==band&&abs(n.y)>.83f){
        float h=X*5.75f;
        float t=fabsf(h-floorf(h)-.5f)+fabsf(b-.5f)*.86f;
        c=mix(c,hex(0xffcb70),sat(stripe(t-.35f,.041f,.058f)+stripe(t,.11f,.03f)+stripe(b-.91f,.036f,.032f)+stripe(b-.09f,.036f,.032f)))*(1+.142f*br);
    }else{
        float wear=deck? smooth(1.76f,.35f,abs(Y)+.16f*dry):0;
        if(region==2&&deck){
            wear=.33f*wear+.79f*stripe(abs(Y)-.72f+.03f*dry,.125f,.27f);
        }
        float gouge=stripe(ring-.95f,.044f,.055f)*smooth(.28f,.88f,dry);
        c=mix(c,hex(0xf8bf7c),sat(.48f*wear+.12f*taper));
        c=c*(1+f*(deck?.084f:.078f)+br*.198f+fine*.065f+.032f*ring+.058f*edge-.24f*gouge-.37f*knot)+V{6,10,14}*br;
        if(m==coir)c=c*(.97f+.2f*sinf(307*u+89*v));
        if(m==jade||m==red)c=mix(c,hex(0xe7a75e),.52f*smooth(.56f,.97f,br+edge*.27f));
        float split=smooth(.65f,1.f,cosf(126*cy+.23f*ring))*smooth(.29f,.76f,fine+.34f*dry);
        float strand=stripe(sinf(cy*32+1.9f*broad+.21f*dry)-.47f,.025f,.087f);
        c=c*(1-.23f*split-.16f*strand*smooth(-.28f,.26f,br));
        c=mix(c,hex(0xffcc7a),.34f*taper+.19f*strand*smooth(.23f,.61f,fine));
        if(deck)c=c*(1-.38f*smooth(.033f,.005f,min(v,q.dv-v)));
    }
    float sky=.001f,weight=.001f;
    for(int i=1;i<10;i++){
        float w=max(0.f,n.dot(beams[i].dir));weight+=w;
        if(w>0)sky+=w*beams[i].visibility(P+n*.034f);
    }
    sky/=weight;
    float sun=beams[0].visibility(P+n*.015f);
    float tr=(6-Z)/beams[0].dir.z;
    sun*=canopy(X+tr*beams[0].dir.x,Y+tr*beams[0].dir.y,dry);
    float inc=max(0.f,n.dot(beams[0].dir));
    if(n.z<-.76f)sun=0;
    float key=sun*powf(inc,.56f);
    float low=smooth(4.2f,.46f,Z);
    float bounce=(.31f+.35f*low-.26f*n.z)*(.92f+.34f*patch(.54f*X+.21f*Y,1.3f*Z)+.21f*br);
    float water=low*smooth(.67f,.93f,.62f*sinf(13*Z+1.6f*X+.78f*Y+.69f*broad)+.22f*dry+.32f);
    V ambient=c*(V{.143f,.168f,.219f}+V{.236f,.28f,.316f}*sky)+V{4,8,16}+V{8,21,24}*bounce+V{22,34,28}*water;
    if(region==0)ambient=ambient*V{.87f,.99f,.985f}+V{1,4,4};
    V lit=c*V{1.19f,1.137f,.986f}+V{9,7,5};
    V col=mix(ambient,lit,key);
    if(metal)col=col+V{24,17,7}*(.26f+.74f*key);
    // Scattered gold reflected up against the dark faces of the capital.
    float collar=smooth(1.5f,.28f,fabsf(X+.1f*(region==0?46.318f:region==1?41.17f:37.915f)));
    float spot=collar*smooth(1.3f,.18f,fabsf(Z-(region==0?3.59f:region==1?3.13f:2.34f)+.31f*X+1.17f+.087f*broad));
    col=col+(c*V{.31f,.32f,.28f}+V{12,17,16})*(spot*smooth(-1.49f,-1.99f,Y)*(.79f+.28f*br));
    if(m==panel||m==flower)col=col*(1.12f-.10f*key);
    if(stone&&Z<.79f){
        float line=Z-.305f+.026f*dry+.032f*broad;
        float chips=smooth(-.48f,.59f,fine+.5f*dry);
        col=mix(col,hex(0x5b6c4e),smooth(.07f,-.025f,line)*(.47f+.39f*chips));
        col=col+V{51,71,59}*stripe(line,.024f,.035f)*chips;
    }
    if(Z<.2f)col=mix(col,hex(0x132a2d),.62f*smooth(.2f,0.f,Z+br*.093f));
    return col;
}
int place(vector<int> &order,float px){
    for(auto &c:Q){
        c.w=max(2,int(c.du*c.rate*px+.6f));
        c.h=max(2,int(c.dv*c.rate*px+.6f));
        c.swap=c.w<c.h;
        if(c.swap)std::swap(c.w,c.h);
    }
    sort(order.begin(),order.end(),[](int x,int y){return Q[x].h==Q[y].h?x<y:Q[x].h>Q[y].h;});
    int y=0,rh=0,x=0;
    for(int k:order){
        auto &c=Q[k];
        if(c.w+6>N)return N*2;
        if(x+c.w+6>N){y+=rh;rh=0;x=0;}
        c.x=x+3;c.y=y+3;x+=c.w+6;rh=max(rh,c.h+6);
    }
    return y+rh;
}
int main(int argc,char **argv){
    N=atoi(argv[1]);region=atoi(argv[2]);
    int count;fread(&count,4,1,stdin);
    Q.resize(count);
    for(auto &q:Q){
        fread(q.p,12,4,stdin);fread(&q.mat,4,4,stdin);
        auto &v=q.p;
        q.n=(v[2]-v[0]).cross(v[3]-v[1]).unit();
        q.du=max((v[1]-v[0]).len(),(v[2]-v[3]).len());
        q.dv=max((v[3]-v[0]).len(),(v[2]-v[1]).len());
        V c=(v[2]+v[0])*.5f;
        if(N>1500){
            if(q.mat==panel)q.rate=26;
            else if(q.mat==flower)q.rate=6;
            else if(q.mat==endgrain)q.rate=(fabs(c.x)<2.6f?3.7f:1.38f);
            else if(fabs(c.x)<.42f && c.z>4.36f && fabs(c.y)>1.78f)q.rate*=5.5f;
            else if(fabs(c.x)<2.6f&&fabs(c.y)>1.85f&&c.z>4.47f)q.rate*=2.95f;
            else if(q.mat==plank||q.mat==fresh)q.rate*=q.n.z>.81f?1.43f:.56f;
            else if(fabs(c.x)<6.f&&c.z<1.2f&&q.mat>=gneiss&&q.mat<=sand)q.rate*=2.08f;
            else if(fabs(c.y)<1.13f&&q.mat!=plank)q.rate*=.51f;
            else if(c.z<-.18f)q.rate*=.4f;
            else if(fabs(c.x+.1f*(region==0?46.318f:region==1?41.17f:37.915f))<1.46f&&c.y<-1.53f&&c.z>1.5f&&c.z<4.91f)q.rate*=3.08f;
            else if(c.z<3.65f&&fabs(c.x)<6.3f)q.rate*=1.43f;
        }
    }
    vector<int> order(count);iota(order.begin(),order.end(),0);
    float lo=1,hi=280;
    for(int i=0;i<12;i++){
        float q=(lo+hi)*.5f;
        if(place(order,q)<=N)lo=q;else hi=q;
    }
    if(place(order,lo)>N)return 4;
    fprintf(stderr,"%d painted faces at %.2f px/m\n",count,lo);
    for(int i=0;i<2;i++){
        FILE*f=fopen(argv[3+i],"rb");
        if(!f||fread(art[i],1,sizeof(art[i]),f)!=sizeof(art[i]))return 2;
        fclose(f);
    }
    gesso();
    beams[0].init({-.55f,-.8f,.76f},96);
    for(int i=1;i<10;i++){
        float a=i*2.4f,t=i*.103f,h=sqrtf(1-t*t);
        beams[i].init({cosf(a)*h,sinf(a)*h,t},34);
    }
    vector<unsigned char> RGB(N*N*3);
    for(auto &q:Q){
        for(int i=0;i<4;i++){
            int u=(i==1||i==2),v=(i>=2);
            if(q.swap)std::swap(u,v);
            float xy[2]={(q.x+u*q.w)/float(N),1-(q.y+v*q.h)/float(N)};
            fwrite(xy,4,2,stdout);
        }
        for(int y=0;y<q.h;y++)for(int x=0;x<q.w;x++){
            float u=(x+.5f)/q.w,v=(y+.5f)/q.h;
            V value=paint(q,q.swap?v:u,q.swap?u:v);
            auto dest=RGB.data()+((y+q.y)*N+q.x+x)*3;
            int k=0;for(float f:{value.x,value.y,value.z})dest[k++]=min(255.f,max(0.f,f+.5f));
        }
        for(int y=-3;y<q.h+3;y++)for(int x=-3;x<q.w+3;x++){
            if(x>=0&&y>=0&&x<q.w&&y<q.h)continue;
            int src=((clamp(y,0,q.h-1)+q.y)*N+q.x+clamp(x,0,q.w-1))*3;
            int dest=((y+q.y)*N+q.x+x)*3;
            copy_n(RGB.begin()+src,3,RGB.begin()+dest);
        }
    }
    fwrite(RGB.data(),1,RGB.size(),stdout);
}
