// Software shadow maps in a horizontal plane. Keep only one direction resident.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
struct V {
    float x, y, z;
    V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
    V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
    V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
    V operator*(float b) const { return {x * b, y * b, z * b}; }
    float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
    V cross(V b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
    V unit() const { return (*this) * (1 / max(.00000001f, sqrtf(dot(*this)))); }
};
float sat(float x) { return min(1.f, max(0.f, x)); }
struct P {
    V p;
    float u, v;
};
struct Face {
    P a[4];
    V tint;
    float nx, ny, w, h, flag;
};
struct Sample {
    V p, n;
    float sky, sun;
};
vector<Sample> samples;
vector<Face> mesh;
vector<float> dep;
int W, H;
float dx, dy, scale;
V project(V v) { return {(v.x - dx * v.z + 93) * scale, (v.y - dy * v.z + 65) * scale, v.z}; }
void triangle(V a, V b, V c) {
    V p = b - a, q = c - a;
    float det = p.x * q.y - p.y * q.x;
    if (abs(det) < .00001)
        return;
    int x0 = max(0, (int)ceilf(min(a.x, min(b.x, c.x)))), x1 = min(W - 1, (int)max(a.x, max(b.x, c.x)));
    int y0 = max(0, (int)ceilf(min(a.y, min(b.y, c.y)))), y1 = min(H - 1, (int)max(a.y, max(b.y, c.y)));
    for (int y = y0; y <= y1; y++)
        for (int x = x0; x <= x1; x++) {
            float u = ((x - a.x) * q.y - (y - a.y) * q.x) / det,
                  v = ((y - a.y) * p.x - (x - a.x) * p.y) / det;
            if (u >= -.00002f && v >= -.00002f && u + v <= 1.00002f) {
                auto &d = dep[y * W + x];
                d = max(d, a.z + u * p.z + v * q.z);
            }
        }
}
constexpr int skyCount = 7;
V light = {-.88f, 1.37f, 1.f};
void pass(int i) {
    float angle = 6.2831853f * i / (skyCount - 1) + .34f;
    bool sun = i == 0;
    dx = sun ? light.x : (i == skyCount ? .03f : 1.62f * cosf(angle));
    dy = sun ? light.y : (i == skyCount ? .01f : 1.62f * sinf(angle));
    scale = sun ? 62 : 16;
    W = scale * 186;
    H = scale * 106;
    dep.assign(W * H, -10);
    for (auto &f : mesh) {
        if (f.flag == 3)
            continue;
        V a = project(f.a[0].p), b = project(f.a[1].p), c = project(f.a[2].p);
        triangle(a, b, c);
        triangle(a, c, project(f.a[3].p));
    }
    for (auto &s : samples) {
        V t = project(s.p + s.n * (sun ? .012f : .042f));
        int x = int(t.x + .5f), y = int(t.y + .5f);
        if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1) {
            s.sun = 1;
            s.sky = 1;
            continue;
        }
        if (sun) {
            float a = 0;
            for (int v = -1; v <= 1; v++)
                for (int u = -1; u <= 1; u++)
                    a += (dep[(y + v) * W + x + u] < t.z + .025f) ? 1 : 0;
            s.sun = a / 9;
        } else {
            float occ = dep[y * W + x] - t.z;
            s.sky += (occ < .046f ? 1 : .17f * sat(occ * .5f)) / skyCount;
        }
    }
}
struct Pixel {
    unsigned char r, g, b;
};
vector<Pixel> pigment(4096 * 4096);
V get(int x, int y) {
    Pixel c = pigment[x + 4096 * y];
    return {(float)c.r, (float)c.g, (float)c.b};
}
V lookup(float u, float v) {
    int x = int(u), y = int(v);
    float a = u - x, b = v - y;
    return (get(x, y) * (1 - a) + get(x + 1, y) * a) * (1 - b) +
           (get(x, y + 1) * (1 - a) + get(x + 1, y + 1) * a) * b;
}
unsigned char toByte(float x) { return (unsigned char)min(255.f, max(0.f, x + .5f)); }
#include "dye.hpp"
int readScene() {
    FILE *stencil = fopen("cache/sun.dat", "rb");
    if (!stencil || fread(canopy.data(), 1, canopy.size(), stencil) != canopy.size())
        return 1;
    fclose(stencil);
    FILE *in = fopen("cache/forms.bin", "rb");
    Face f;
    while (fread(&f, sizeof(f), 1, in))
        mesh.push_back(f);
    fclose(in);
    FILE *plate = fopen("cache/plates.raw", "rb");
    fseek(plate, -4096 * 2048 * 3, SEEK_END);
    fread(pigment.data(), 3, 4096 * 2048, plate);
    fclose(plate);
    return 0;
}
#ifndef ROOF_LIGHT
int main() {
    if (readScene()) return 1;
    auto normal = [](Face &f) { return (f.a[1].p - f.a[0].p).cross(f.a[2].p - f.a[0].p).unit(); };
    auto interpolate = [](Face &f, float u, float v) {
        V p = {};
        float x = 0, y = 0;
        float weights[] = {(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v};
        for (int i = 0; i < 4; i++) {
            p = p + f.a[i].p * weights[i];
            x += weights[i] * f.a[i].u;
            y += weights[i] * f.a[i].v;
        }
        return P{p, x, y};
    };
    samples.reserve(10000000);
    for (auto &f : mesh) {
        V n = normal(f);
        if (f.w > 0) {
            for (int j = 0; j < f.h; j++)
                for (int i = 0; i < f.w; i++)
                    samples.push_back({interpolate(f, i / (f.w - 1), j / (f.h - 1)).p, n});
        } else {
            V m = interpolate(f, .5, .5).p;
            for (auto &a : f.a)
                samples.push_back({a.p * .975f + m * .025f, n});
        }
    }
    fprintf(stderr, "%zu faces, %zu paint samples\n", mesh.size(), samples.size());
    for (int i = 0; i <= skyCount; i++)
        pass(i);
    FILE *out = fopen("cache/color.bin", "wb");
    size_t j = 0;
    for (auto &f : mesh) {
        if (f.w > 0) {
            int X = f.nx, Y = f.ny;
            for (int b = -2; b < f.h + 2; b++)
                for (int a = -2; a < f.w + 2; a++) {
                    int x = max(0, min(int(f.w) - 1, a)), y = max(0, min(int(f.h) - 1, b));
                    auto &s = samples[j + y * int(f.w) + x];
                    auto p = interpolate(f, x / (f.w - 1), y / (f.h - 1));
                    V col = lookup(p.u, p.v);
                    V c = illuminate(s, f, col);
                    pigment[(Y + b) * 4096 + X + a] = {toByte(c.x), toByte(c.y), toByte(c.z)};
                }
            j += f.w * f.h;
        }
        P mid = interpolate(f, .5f, .5f);
        V src = lookup(mid.u, mid.v);
        if (f.w == 0) {
            for (auto &v : f.a)
                src = src + lookup(.4f * mid.u + .6f * v.u, .4f * mid.v + .6f * v.v);
            src = src * .2f;
            if (mid.u > 3072 && mid.v < 1024)
                src = {186, 142, 109};
            if (f.flag == 2 && mid.v >= 1024 && mid.u < 2048)
                src = {210, 164, 96};
        }
        for (int k = 0; k < 4; k++) {
            V col = f.w > 0 ? V{1, 1, 1} : illuminate(samples[j++], f, src);
            if (f.w == 0) {
                col.x = sat(col.x);
                col.y = sat(col.y);
                col.z = sat(col.z);
            }
            fwrite(&col, sizeof(V), 1, out);
        }
    }
    fclose(out);
    for (int i = 0; i < 4096 * 2048; ++i) {
        V c = lift(get(i, 0));
        pigment[i] = {toByte(c.x), toByte(c.y), toByte(c.z)};
    }
    out = fopen("cache/baked.rgb", "wb");
    fwrite(pigment.data(), 3, pigment.size(), out);
    fclose(out);
}
#endif
