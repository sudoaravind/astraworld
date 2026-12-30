// A seamless sheet of brush loads. Red runs along the wood, green follows
// splits in stone, blue carries small dry slivers of warm/cool pigment.
// Build with c++ -std=c++17 -O3 src/grain.cpp $(pkg-config --cflags --libs libpng) -o .work/grain
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <random>
#include <png.h>
using namespace std;
constexpr int N=1024;
float sheet[N][N][3];
uint8_t out[N][N][3];
mt19937 rng(62125);
float pick(float a=0,float b=1){return a+(b-a)*(rng()*(1.f/4294967296.f));}
float sat(float a){return clamp(a,0.f,1.f);}
float smooth(float a){float t=sat(a);return t*t*(3-2*t);}
int wrap(int n){return n&(N-1);}
void mark(int channel,float x,float y,float len,float r,float slope,float bow,float pigment,float opacity){
    // Slightly diagonal blade, turning into a dry taper with separated hairs.
    float head=pick(-.19,.2),tip=pick(-.23,.21),turn=pick(2,13),flat=pick(.19,.83);
    float feather=pick(-.76,.69);
    for(int i=floorf(-.25f*len);i<=len*1.29f;++i){
        float u=i/len;
        float path=y+slope*i+bow*4*u*(1-u);
        float radius=max(.9f,r*(1.04f-.53f*u*u+.09f*sinf(9*u+turn)+.039f*sinf(19*u+turn)));
        for(int j=floorf(path-radius);j<=path+radius;++j){
            float v=(j+.5f-path)/radius;
            float hairs=.4f*sinf(18*v+turn)+.39f*sinf(8*v+turn)+.21f*cosf(52*v+u);
            float a=head*v+.12f*hairs+.14f*v*v;
            float b=1+tip*v+.155f*hairs-.24f*abs(v);
            float k=smooth((u-a)*len/(1.36f+r*.07f))*smooth((b-u)*len/(1.23f+r*.06f));
            k*=smooth((1-abs(v))*radius/(1+.03f*r));
            k*=1-flat*.91f*smooth(1-abs(v-feather)*14);
            float &c=sheet[wrap(j)][wrap(int(x)+i)][channel];
            c+=(pigment*(.9f+.16f*hairs+.13f*v)-c)*k*opacity;
        }
    }
}
void load(int ch,int count,float base,float width,float tilt,float bend,float alpha){
    for(int i=0;i<count;i++){
        float x=pick(0,N),y=pick(0,N),l=base*pick(.49,1.38),r=width*pick(.38,1.21);
        float pigment=pick(.32,1)*(pick()>.51?1:-1),s=pick(-tilt,tilt),b=pick(-bend,bend);
        mark(ch,x,y,l,r,s,b,pigment,alpha);
        if(pick()<.78f)mark(ch,x+.14*l,y-1.18f*r+.14*l*s,.69f*l,r*.29f,s,b*.68f,pigment,alpha*.76f);
        if(pick()<.44f)mark(ch,x+.21*l,y+1.12f*r+.21*l*s,.43f*l,r*.13f,s,b*.48f,-pigment,alpha*.9f);
    }
}
// The grain forks around knots. Leave most of the plane quiet, with one
// broken ochre lip alongside the darker, slightly asymmetric heart.
void knot(int x,int y,float w,float h,float angle){
    float tmp[256][512];
    for(int j=-128;j<128;++j)for(int i=-256;i<256;++i){
        float u=i/w,v=(j-angle*i)/h;
        float d=sqrtf(u*u+v*v*(1+.27f*sinf(2*u)));
        float pull=smooth(1-d/3.7f)*smooth(1-d/3.7f);
        float f=j-v*h*pull*1.6f;
        int k=int(floorf(f));
        float c=sheet[wrap(y+k)][wrap(x+i)][0];
        c+=(sheet[wrap(y+k+1)][wrap(x+i)][0]-c)*(f-k);
        d+=.068f*sinf(6*u+.7f*v)+.042f*sinf(3*v+2*u)+.12f*c;
        c-=.66f*smooth((.94f-d)*6)+.38f*smooth(1-abs(d-1.24f)*9);
        c+=.69f*smooth(1-abs(d-1.47f)*7)*sat(v+.11f);
        tmp[j+128][i+256]=c;
    }
    for(int j=-128;j<128;++j)for(int i=-256;i<256;++i)
        sheet[wrap(y+j)][wrap(x+i)][0]=tmp[j+128][i+256];
}
int main(int argc,char **argv){
    if(argc!=2)return 1;
    load(0,82,348,39,.063,13,.84);
    load(0,317,187,13,.094,7.8,.83);
    load(0,418,103,6.5,.109,5.6,.72);
    load(0,373,72,1.83,.092,3.5,.69);
    // Paired bright lips and dark cuts bend around pockets in the grain.
    for(int k=0;k<26;++k){
        float x=pick(0,N),y=pick(0,N),s=pick(-.044,.044),bow=pick(-14,14),l=pick(80,410);
        for(int j=0;j<3;j++){
            float d=pick(2,19);
            mark(0,x,y+d,l,1.43,s,bow,-.95,.86);
            mark(0,x,y+d+2.1,l,.93,s,bow,.88,.76);
        }
    }
    knot(163,279,32,16,.128);
    knot(689,745,21,11,-.09);
    knot(572,104,11,6,.16);
    load(1,130,225,39,.56,24,.75);
    load(1,629,96,20,.51,7,.76);
    load(1,1505,44,9,.85,3,.79);
    load(1,3334,18,3.6,.93,2,.69);
    load(2,233,159,19,.19,9,.79);
    load(2,469,71,10,.37,4.7,.82);
    load(2,718,43,3.7,.41,2.7,.89);
    for(int c=0;c<3;c++){
        double mean=0;
        for(auto &row:sheet)for(auto &p:row)mean+=p[c];
        mean/=N*N;
        for(int j=0;j<N;++j)for(int i=0;i<N;++i)
            out[j][i][c]=clamp(lround(127.5+138*(sheet[j][i][c]-mean)),0l,255l);
    }
    png_image p{};
    p.version=PNG_IMAGE_VERSION;
    p.width=N;p.height=N;p.format=PNG_FORMAT_RGB;
    return !png_image_write_to_file(&p,argv[1],0,out,0,nullptr);
}
