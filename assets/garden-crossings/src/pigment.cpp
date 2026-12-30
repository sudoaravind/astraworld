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
enum {teak,red,ironwood,jade,gold,rust,gneiss,granite,laterite,sand,brass,band,road,plank,fresh,peg,polish,coir,panel,flower,endgrain,blossom};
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
        if(N>1500){
            // Interpolate four visibility tests. Filtering the depths first
            // would smear the rail onto the deck far below it.
            float u=t.x-.5f,v=t.y-.5f;
            int x=floorf(u),y=floorf(v);
            if(x<0||y<0||x+1>=w||y+1>=h)return 1;
            auto sample=[&](int pos){return smooth(.079f,.003f,data[pos]-t.z);};
            int i=x+y*w;
            u-=x;v-=y;
            return (1-v)*((1-u)*sample(i)+u*sample(i+1))
                      +v*((1-u)*sample(i+w)+u*sample(i+w+1));
        }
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
        int count[]={127,339,653,889};
        float lengths[]={325,190,114,53};
        for(int k=0;k<count[l];k++){
            float x=r()*M,y=r()*M,a=.47f*(r()-.5f),len=lengths[l]*(.56f+.94f*r()),w=len*(.063f+.156f*r());
            float val=(r()<.51f?-1:1)*(.33f+.86f*r()),bow=w*(r()-.5f);
            drag(x,y,a,len,w,bow,val,.93f-l*.081f);
            if(r()>.21f)drag(x+len*.14f,y+w*1.04f,a+.024f,len*.81f,w*.226f,bow,val*.97f,.85f);
            if(r()>.42f)drag(x+len*.38f,y-w*.88f,a,len*.7f,w*.087f,bow,val*1.2f,.77f);
        }
    }
}
float patch(float x,float y){
    x=x*428+M*25; y=y*428+M*25;
    int i=floorf(x),j=floorf(y);
    x-=i;y-=j;
    return (1-y)*(pixel(i,j)*(1-x)+pixel(i+1,j)*x)+y*(pixel(i,j+1)*(1-x)+pixel(i+1,j+1)*x);
}
unsigned char art[2][512*1024*4];
V enamel(int m,float u,float v){
    int i=int(511*sat(u))+512*int(1023*sat(1-v));
    auto f=&art[m-panel][i*4];return {float(f[0]),float(f[1]),float(f[2])};
}
#include "lacquer.hpp"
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
            else if(fabs(c.x)<.42f && c.z>4.19f && fabs(c.y)>1.78f)q.rate*=5.5f;
            else if(fabs(c.x)<2.6f&&fabs(c.y)>1.85f&&c.z>3.78f)q.rate*=2.95f;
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
    beams[0].init({-.64f,-.66f,.57f},N>1500?160:96);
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
            V value{};
            if(N>1500){
                // Integrate the narrow bristles and cast shadows over each
                // texel, including the long skinny faces under the boards.
                constexpr float taps[][2]={{-.375f,-.125f},{.125f,-.375f},{.375f,.125f},{-.125f,.375f}};
                for(auto &d:taps){
                    float s=u+d[0]/q.w,t=v+d[1]/q.h;
                    value=value+paint(q,q.swap?t:s,q.swap?s:t)*.25f;
                }
            }else value=paint(q,q.swap?v:u,q.swap?u:v);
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
