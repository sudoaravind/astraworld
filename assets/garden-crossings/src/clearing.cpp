// A painted cyc for the review stage. Screen coordinates increase upwards,
// at 1304 pixels per radian. No photograph, game scene or geometry input.
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdio>
#include <random>
using namespace std;
constexpr int w=8192,h=1536;
constexpr float pi=3.14159265f;
struct Colour {
    float r,g,b;
    Colour():r(0),g(0),b(0){}
    Colour(float a,float d,float c):r(a),g(d),b(c){}
    Colour(int hex):r(hex>>16),g(hex>>8&255),b(hex&255){}
    Colour operator+(Colour q)const{return {r+q.r,g+q.g,b+q.b};}
    Colour operator*(float f)const{return {r*f,g*f,b*f};}
};
float clip(float f){return max(0.f,min(1.f,f));}
float sq(float f){return f*f;}
Colour mix(Colour c,Colour d,float q){q=clip(q);return c*(1-q)+d*q;}
mt19937 dice(75195);
float r(float lo=0,float hi=1){return lo+(hi-lo)*(dice()/4294967296.f);}
vector<Colour> canvas(w*h);
int at(int x,int y){return ((x+w*3/2)%w)+(h-1-y)*w;}
void dot(int x,int y,Colour c,float a){
    if(y<0||y>=h)return;
    auto &v=canvas[at(x,y)];v=mix(v,c,a);
}
// Drag a notched flat brush in any direction. A squarer heel can be
// exchanged for a point to give the terminal leaflet on a palm.
void stroke(float x,float y,float dx,float dy,float rad,Colour c,float alpha=1,float point=.45f){
    bool tall=fabsf(dy)>fabsf(dx);
    if(tall){swap(x,y);swap(dx,dy);}
    if(fabsf(dx)<.35f)return;
    float tilt=r(-.48,.48),feather=r(0,7);
    float b=rad*(.91f+.28f*fabsf(dy/dx));
    for(int i=int(x+min(dx,0.f)-rad*.29f);i<=x+max(0.f,dx)+rad*.32f;i++){
        float t=(i-x)/dx,mid=y+t*dy+b*.109f*sinf(5*t);
        float d=max(.68f,b*(.88f-point*t*t+.11f*sinf(t*6.28f))+.17f);
        for(int j=mid-d;j<=mid+d;j++){
            float q=(j-mid)/d;
            if(fabs(q)>1)continue;
            float br=sinf(25*q+feather)*.06f+.041f*cosf(41*q);
            if(t<(.25f*q*tilt+br)*b/fabsf(dx)||t>1-.36f*q*q*(1-point)+.10f*tilt*q+br)continue;
            dot(tall?j:i,tall?i:j,c,alpha*(.94f+br));
        }
    }
}
void limb(float x,float y,float u,float v,float z,float t,float size,Colour c,float taper=.8f,int n=14){
    for(int k=1;k<=n;k++){
        float a=float(k-1)/n,b=float(k)/n;
        auto p=[](float a,float x,float y,float z){return sq(1-a)*x+2*a*(1-a)*y+a*a*z;};
        float X=p(a,x,u,z),Y=p(a,y,v,t);
        stroke(X,Y,1.28f*(p(b,x,u,z)-X),1.28f*(p(b,y,v,t)-Y),size*(1-a*taper),c,.999f,0);
    }
}
struct Set {int black,shade,hue,glow;};
Set rain{0x0b2935,0x0b4341,0x2e6960,0x7e9c45},forest{0x0b2232,0x113a3a,0x1f5545,0x5c833b},
lime{0x104144,0x276852,0x7c9d40,0xded95e},red{0x43203a,0x9c2e4a,0xe65c56,0xffaa73},
farset{0x316468,0x518579,0x83a273,0xd7d578};
void crown(float x,float y,float a,float b,Set s,float power=1,float detail=1){
    float slope=r(-.17,.17);
    for(int k=0;k<5;k++){
        float u=r(-.67,.38);
        stroke(x+a*u,y+b*r(-.43,.37),a*r(.55,1.07),slope*a,b*r(.6,1.08),s.black,1,.3f);
    }
    for(int j=0;j<36*detail;j++){
        float u=r(-1,1),v=sqrtf(1-u*u)*r(-1,1);
        float L=a*r(.12,.63),X=x+a*u,Y=y+b*v+a*slope*u;
        float p=v+.28f*u+r(-.35,.34);
        Colour c=mix(s.black,s.shade,.71f+p*.81f);
        c=mix(c,s.hue,p*.92f*power);
        c=mix(c,s.glow,(p-.69f)*1.43f*power);
        float bend=r(-.58,.49);
        stroke(X,Y,L,bend*L,b*r(.073,.28),c,1,.61);
        for(int i=0;i<3;i++)stroke(X+L*r(-.13,.81),Y+b*r(-.091,.12),L*r(.23,.71),L*(bend+r(-.27,.33)),b*r(.037,.094),c*r(.88,1.21),.94,.61);
    }
}
void coconut(float x,float y,float size,float lean,Set s){
    float X=x+size*lean,Y=y+size;
    limb(x,y,x+size*lean*1.07,y+.46f*size,X,Y,size*.039,s.black,.66);
    limb(x+size*.019,y,x+size*(lean*1.07+.017),y+.46f*size,X,Y,size*.008,s.shade,.48);
    for(int i=0;i<12;i++){
        float sign=i%2?-1:1;
        float A=r(.3,.65)*size*sign,B=r(-.36,.021)*size;
        float rise=r(.09,.41)*size;
        if(i<3){A*=.42;rise*=1.1f;B=.129f*size;}
        float ax=X+A*.69f,ay=Y+rise;
        float stretch=r(.64,1.25);
        Colour ink=mix(s.black,s.hue,r(.02,.64));
        if(i%4==1)ink=mix(ink,s.glow,.37);
        auto pos=[](float t,float p,float a,float b){return p+2*t*(1-t)*(a-p)+t*t*b;};
        limb(X,Y,ax,ay,X+A,Y+B,.017*size,ink);
        for(int k=1;k<34;k++){
            float t=k/34.f;
            float xx=pos(t,X,ax,A),yy=pos(t,Y,ay,B);
            float dr=(.026f+.14f*sin(t*pi))*r(.71,1.17)*stretch*size;
            Colour col=mix(ink,s.glow,r(.0,.29));
            stroke(xx,yy,dr*(.68-t*.32)*sign,-dr,.016*size*stretch,ink,1,.85);
            stroke(xx,yy,dr*r(.46,1.01)*sign,dr*(.45-t*1.13),.013*size,col,.97,.82);
        }
    }
}
void banyan(float x,float y,float a,int mirror){
    float dx=a*mirror;
    limb(x,y,x+dx*.29,y+a*.14,x+dx*.41,y+a*.9,.121*a,0x101f2c,.8f);
    limb(x,y,x+dx*.22,y+a*.72,x+dx*.71,y+a*.68,.091*a,0x182333,.94f);
    limb(x,y,x+dx*.23,y+a*.66,x+dx*.72,y+a*.69,.025*a,0x303441,.93f);
    for(int i=0;i<28;i++){
        float u=r(.13,.74);
        float Y=y+a*(.74+u*.37+r(-.12,.13));
        float X=x+dx*u;
        if(i<8){
            float size=r(.15,.6)*a;
            limb(X,Y,X+dx*r(-.057,.05),Y-size*.46,X+dx*.009,Y-size,.003*a,0x192435);
        }
        crown(X,Y,a*r(.13,.29),a*r(.07,.15),forest,r(.36,.71));
        if(i%3==2)crown(X,Y+a*.043,a*.087,a*.04,red,.92);
    }
}
float light(float x){return expf(-sq((x-225)/584))+.78f*expf(-sq((x-2010)/670));}
void ground(){
    for(int x=-w/2;x<w/2;x++){
        float sun=light(x);
        for(int y=0;y<h;y++){
            auto c=mix(0xffebbf,0x31829b,.07f+.00125f*y);
            c=mix(c,0xffe6a0,sun*.71f*expf(-sq((y-260)/326.f)));
            canvas[at(x,y)]=c;
        }
    }
    for(int i=0;i<1713;i++){
        float x=r(-4096,4096),y=r(11,1390),l=r(26,415);
        stroke(x,y,l,l*r(-.29,.09),l*r(.011,.087),i%6?0xfff3ca:0x366893,r(.027,.21));
    }
    for(int l=0;l<3;l++){
        vector<float> edge(w);
        float jag=0;
        for(int x=-w/2;x<w/2;x++){
            float t=2*pi*x/w;
            jag=.938f*jag+r(-3.5,3.5);
            float q=(.75f+.28f*sinf(14*t+2*l)+.19f*sinf(24*t-l)+.077f*sinf(47*t+l*2.4f)+.043f*sinf(113*t));
            float top=(440-111*l)*q*(1-.42f*light(x))+jag;
            edge[x+w/2]=top;
            Colour tone[]={0x72a4ae,0x497e8a,0x245965};
            for(int y=0;y<top;y++){
                float v=(y-top)*.0043f;
                auto c=mix(tone[l],0xcee2c7,.052f-v*.35f);
                c=mix(c,0xffe699,light(x)*(.39f-.21f*v));
                canvas[at(x,y)]=c;
            }
        }
        for(int i=0;i<9300;i++){
            int x=int(r(-4095,4095));
            float y=edge[x+w/2];
            if(y<20)continue;
            y*=r(.18,1.012);
            auto c=mix(canvas[at(x,y)],i%3?0xd2e2bd:0x154561,.48f);
            stroke(x,y,r(-66,-19),-r(12,62),r(1,13),c,r(.1,.43));
        }
    }
    for(int x=-4096;x<4096;x++){
        float rim=35+17*sinf(x*.0061f);
        for(int y=0;y<rim;y++)canvas[at(x,y)]=mix(0x276156,0xfce875,light(x)*.9f);
    }
    for(int x=-4096;x<4096;x+=22){
        float sun=light(x),level=(1-sun*.84)*(100+55*sinf(.017*x)+41*sinf(.009*x));
        for(float y=14;y<level+19;y+=46)crown(x,y,r(31,91),r(26,57),sun>.27?farset:rain,r(.57,1.03));
        if(r()<.18)coconut(x,5,r(119,302)*(1-.73*sun),r(-.38,.34),sun>.41?farset:rain);
    }
    for(int x=-4096;x<4096;x+=37){
        float sun=light(x);
        if(sun>.82)continue;
        float high=(1-sun*.96f)*(1+.42f*sinf(.0062*x)+.3f*sinf(.012*x-.3))*131;
        for(float y=17;y<high;y+=39)
            crown(x,y,r(47,104),r(28,64),y>.65*high&&r()<.41?lime:forest,r(.31,.94));
    }
    for(float x:{-1120,-834,-633,-497,-411,805,1031,1130,1304,2891,3155,-2950}){
        float height=r(180,391);
        coconut(x,4,height,x<0?r(.04,.44):r(-.46,-.028),forest);
        coconut(x,3,height*.69,r(-.39,.31),rain);
    }
    for(float x:{-1730,-753,1281,3190})banyan(x,0,r(491,652),x<0?1:-1);
    for(int x=-4096;x<4096;x+=22){
        float sun=light(x);
        auto s=sun>.51?lime:forest;
        float top=(1.16f-sun)*r(37,112);
        crown(x,top*.33f,r(50,98),top*.55f,s,r(.61,1.3));
        if(r()<.15)crown(x,top*.57f,r(28,56),r(11,24),red);
    }
    for(int x=-4096;x<4096;x++){
        float sun=light(x);
        for(int y=0;y<421;y++){
            auto &c=canvas[at(x,y)];
            c=mix(c,0xfde995,sun*expf(-sq((y-64)/182.f))*.45f);
            c=mix(c,0x81c4ae,expf(-y*.024f)*.47f);
        }
    }
    for(int i=0;i<1524;i++){
        float x=r(-4096,4096);
        stroke(x,r(0,15),r(10,133),r(-3,2),r(.4,3),mix(0x123c42,0xffdd79,light(x)),.48f);
    }
}
int main(){
    ground();
    for(int j=0;j<h;j++){
        vector<unsigned char> row;
        for(int i=0;i<w;i++){
            auto c=canvas[j*w+i];
            for(auto v:{c.r,c.g,c.b})row.push_back(clamp(v,0.f,255.f));
        }
        fwrite(row.data(),1,row.size(),stdout);
    }
}
