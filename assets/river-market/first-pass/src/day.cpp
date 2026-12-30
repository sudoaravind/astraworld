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
V illuminate(const Sample &s, const Face &f) {
    auto p = s.p, n = s.n;
    float x = p.x, y = p.y, z = p.z, A = sat(s.sky);
    float slope = sat(n.dot(light.unit()));
    float fringe = sinf(x * .83f + y * .74f - z) * .29f + sinf(.62f * x - 1.12f * y + z * .67f) * .16f +
                   .35f * sinf(.28f * x + .26f * y) + .35f * sinf(.52f * y - .31f * x);
    float gap = sat(.69f + fringe);
    float sun = s.sun * (.27f + .73f * sqrtf(slope)) * sat(.91f + slope * 2) * (.43f + .57f * gap);
    if (n.dot(light.unit()) < -.02f)
        sun = 0;
    float air = (.28f + .72f * A) * (.90f + .10f * n.z);
    V bounce = V{.084f, .15f, .217f} * (.74f + .26f * A);
    V amb = V{.33f, .423f, .513f} * air;
    V direct = V{.98f, .85f, .55f} * sun;
    V tone = f.tint * (amb + direct) + bounce * (1 - .78f * sun);
    if (f.flag == 3) {
        float shade = sat(.8f + .26f * fringe - .21f * cosf(.157f * x - .13f * y));
        tone = tone * V{.4f + .42f * shade, .52f + .35f * shade, .69f + .21f * shade};
    }
    if (z > 1.08f && z < 1.73f && n.z < .66f)
        tone = tone * (.65f + .35f * sat((z - 1.12f) * 2.15f));
    if (z > 4.45f && n.z > .39f)
        tone = tone * V{.87f + .13f * gap, .86f + .14f * gap, .90f + .1f * gap};
    float wet = sat((1.1f - z) * 1.1f);
    if (f.flag == 1) {
        tone = tone * V{1 - .6f * wet, 1 - .3f * wet, 1 - .23f * wet} + V{.02f, .088f, .10f} * wet;
    }
    if (f.flag == 3 && z < 1.18f)
        tone = V{.14f, .29f, .34f} * (.71f + .13f * gap + .16f * z);
    if (f.flag == 5)
        tone = tone * .83f + V{.264f, .209f, .143f};
    if (f.flag == 2) {
        tone = tone * .85f + V{.125f, .119f, .095f};
    }
    if (f.flag == 4) {
        tone = tone + V{.32f, .275f, .18f};
    }
    float lx = x + 24.65f - .07f * (y + 23.7f);
    float ly = y + 23.35f + .07f * (x + 24.65f);
    if (fabsf(lx) < 3.2f && fabsf(ly) < 5.3f) {
        float a = fabsf(lx) - 1.24f, b = fabsf(ly) - 3.9f, c = z - 3.63f;
        float lamp = .75f / (1 + 2.2f * (a * a + b * b + c * c));
        tone = tone + V{1, .53f, .15f} * lamp;
    }
    if (z < 1.224f && f.flag == 3) {
        float bank = sat((y + 6.6f) * .24f);
        tone = tone * V{1 - .26f * bank, 1 - .14f * bank, 1 - .09f * bank};
    }
    return tone;
}
int main() {
    FILE *in = fopen("cache/forms.bin", "rb");
    Face f;
    while (fread(&f, sizeof(f), 1, in))
        mesh.push_back(f);
    fclose(in);
    FILE *plate = fopen("cache/plates.raw", "rb");
    fseek(plate, -4096 * 2048 * 3, SEEK_END);
    fread(pigment.data(), 3, 4096 * 2048, plate);
    fclose(plate);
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
                    if (f.flag == 3) {
                        float u = fabsf(fmodf(13824.f + 93 * s.p.x, 1980.f) - 990.f);
                        float v = fabsf(fmodf(13824.f + 93 * s.p.y, 1980.f) - 990.f);
                        col = lookup(2059 + u, 11 + v) * .79f + V{255, 229, 185} * .21f;
                    }
                    V c = col * illuminate(s, f);
                    pigment[(Y + b) * 4096 + X + a] = {toByte(c.x), toByte(c.y), toByte(c.z)};
                }
            j += f.w * f.h;
        }
        for (int k = 0; k < 4; k++) {
            V col = f.w > 0 ? V{1, 1, 1} : illuminate(samples[j++], f);
            if (f.w == 0) {
                col.x = sat(col.x);
                col.y = sat(col.y);
                col.z = sat(col.z);
            }
            fwrite(&col, sizeof(V), 1, out);
        }
    }
    fclose(out);
    out = fopen("cache/baked.rgb", "wb");
    fwrite(pigment.data(), 3, pigment.size(), out);
    fclose(out);
}
