// In flight, a roof appears close enough to see individual clay strokes.
// Lift the existing illumination off the original islands into one continuous
// field per roof. Reuse the exact canopy, geometry and colours of the studio.
#define ROOF_LIGHT
#include "day.cpp"

struct Roof {
    float x, y, c, s, w, d, u, v;
    V flat(V p) const {
        float a=p.x-x, b=p.y-y;
        return {a*c+b*s, b*c-a*s, p.z};
    }
};
constexpr int width=2048, height=768;
constexpr float density=36;
Roof roofs[7];
struct Patch {
    int index, face;
};
vector<Patch> target;
vector<V> sum(width*height);
vector<int> countAt(width*height);

void raster(const Roof &r, int id, V a, V b, V c){
    V n=(b-a).cross(c-a).unit(), A=r.flat(a), B=r.flat(b), C=r.flat(c);
    V ab=B-A, ac=C-A;
    float det=ab.x*ac.y-ab.y*ac.x;
    if(abs(det)<1e-7) return;
    auto u=[&](float x){return (x+r.w/2)*density+r.u;};
    auto v=[&](float y){return (y+r.d/2)*density+r.v;};
    int x0=floor(u(min({A.x,B.x,C.x}))), x1=ceil(u(max({A.x,B.x,C.x})));
    int y0=floor(v(min({A.y,B.y,C.y}))), y1=ceil(v(max({A.y,B.y,C.y})));
    for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){
        // Four sub-pixel locations per light sample at the original light angles.
        const float off[4][2]={{.125,.625},{.375,.125},{.625,.875},{.875,.375}};
        for(const auto &p:off){
            float dx=(x+p[0]-u(A.x))/density, dy=(y+p[1]-v(A.y))/density;
            float s=(dx*ac.y-dy*ac.x)/det, t=(dy*ab.x-dx*ab.y)/det;
            if(s<0 || t<0 || s+t>1) continue;
            samples.push_back({a+(b-a)*s+(c-a)*t,n});
            target.push_back({y*width+x,id});
        }
    }
}

int main(){
    if(readScene())return 1;
    for(auto &r:roofs)if(scanf("%f%f%f%f%f%f%f%f",&r.x,&r.y,&r.c,&r.s,&r.w,&r.d,&r.u,&r.v)!=8)return 2;
    samples.reserve(5200000);
    for(int i=0;i<(int)mesh.size();i++){
        Face &f=mesh[i];
        if(f.a[0].u>=1024 || f.a[0].v>=1024) continue;
        V a=f.a[0].p,b=f.a[1].p,c=f.a[2].p,d=f.a[3].p;
        V mid=(a+b+c+d)*.25f;
        // The three-sided hood of a vent has its own original UVs.
        if(!f.w && (c-d).dot(c-d)>1e-7) continue;
        int roof=-1;
        float best=2;
        for(int j=0;j<7;j++){
            auto &r=roofs[j];
            V q=r.flat(mid);
            float score=max(abs(q.x)/r.w,abs(q.y)/r.d);
            if(score<best){best=score;roof=j;}
        }
        if(roof<0 || best>.51f) return 3;
        // Reintroduce fired colour differences on actual tile boundaries,
        // rather than on the old packing rectangles.
        const V tint[]={{.93,.82,.85},{1,.94,.95},{.88,.83,.9},{1.09,1.11,.92},
                        {.96,.74,.73},{.88,.91,1.05},{1,1,.87}};
        f.tint=tint[roof];
        f.w=1;
        raster(roofs[roof],i,a,b,c);
        raster(roofs[roof],i,a,c,d);
    }
    for(int j=0;j<=skyCount;j++)pass(j);
    for(size_t i=0;i<samples.size();i++){
        const auto &p=target[i];
        V col=illuminate(samples[i],mesh[p.face],{176.8f,86.4f,62.5f});
        sum[p.index]=sum[p.index]+col;
        countAt[p.index]++;
    }
    vector<Pixel> image(width*height);
    for(auto &r:roofs){
        int left=int(r.u), right=left+int(ceil(r.w*density))-1;
        int top=int(r.v), bottom=top+int(ceil(r.d*density))-1;
        int gaps=0;
        for(int y=top-10;y<=bottom+10;y++)for(int x=left-10;x<=right+10;x++){
            int k=clamp(y,top,bottom)*width+clamp(x,left,right);
            if(countAt[k]==0){
                gaps++;
                for(int d=1;d<=3 && !countAt[k];d++)
                    for(int j=-d;j<=d && !countAt[k];j++)for(int i=-d;i<=d;i++)
                        if(countAt[k+j*width+i]){k+=j*width+i;break;}
            }
            if(!countAt[k]) return 4;
            V c=sum[k]*(1.f/countAt[k]);
            image[y*width+x]={toByte(c.x),toByte(c.y),toByte(c.z)};
        }
        fprintf(stderr,"%.1f m, %.1f m, %d edge fills\n",r.w,r.d,gaps);
    }
    FILE *out=fopen("cache/roof-light.rgb","wb");
    fwrite(image.data(),3,image.size(),out);
    fclose(out);
}
