// Paint in model space. All distances in metres, Y up, Z towards the water.
// Receives consecutive face corners from Blender and returns colour + UVs.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>

using namespace std;
struct V {
    float x, y, z;
    V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
    V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
    V operator*(float t) const { return {x * t, y * t, z * t}; }
    V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
    float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
    V cross(V b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
    float len() const { return sqrtf(dot(*this)); }
    V unit() const { return *this * (1.f / max(.000001f, len())); }
};
float sat(float k) { return max(0.f, min(1.f, k)); }
V mix(V a, V b, float t) { return a + (b - a) * sat(t); }
V hex(int n) { return V{float(n >> 16), float((n >> 8) & 255), float(n & 255)}; }
float curve(float t) {
    t = sat(t);
    return t * t * (3 - 2 * t);
}
float ramp(float a, float b, float v) { return curve((v - a) / (b - a)); }
float sine(float u) { return sinf(u); }
float sq(float u) { return u * u; }
unsigned hash32(unsigned h) {
    h ^= h >> 16;
    h *= 0x7feb352dU;
    h ^= h >> 15;
    h *= 0x846ca68bU;
    return h ^ (h >> 16);
}
float rand1(unsigned v) { return (hash32(v) >> 8) * (1.f / 16777216.f); }
struct Pixel {
    unsigned char r, g, b;
    V rgb() const { return V{float(r), float(g), float(b)}; }
    void put(V col) {
        r = 255 * sat(col.x / 255) + .5f;
        g = 255 * sat(col.y / 255) + .5f;
        b = 255 * sat(col.z / 255) + .5f;
    }
};
struct Corner {
    V p, n;
    float u, v;
};
struct Sample {
    float u, v, r, g, b;
};
struct Face {
    int i, n, mat, section;
};
struct Patch {
    int f, w, h, x, y;
    bool turn;
};
vector<Face> faces;
vector<Corner> vert;
vector<Sample> out;
vector<Pixel> src, page;
int width, paper;
constexpr int pad = 3;
int block = 2048;
template <class F> void par(int size, F func) {
    vector<thread> threads;
    atomic<int> task(0);
    for (unsigned i = 0; i < min(12U, max(1U, thread::hardware_concurrency())); i++)
        threads.emplace_back([&] {
            for (;;) {
                int j = task++;
                if (j >= size)
                    break;
                func(j);
            }
        });
    for (auto &t : threads)
        t.join();
}

// Light-space height fields retain the shadows of brackets and projecting eaves.
struct Relief {
    int size;
    V U, W, L, origin;
    vector<float> z;
    V map(V p) const { return origin + V{p.dot(U), p.dot(W), p.dot(L)}; }
    void raster(V a, V b, V c) {
        int x0 = max(0, int(ceilf(min({a.x, b.x, c.x})))), x1 = min(size - 1, int(max({a.x, b.x, c.x})));
        int y0 = max(0, int(ceilf(min({a.y, b.y, c.y})))), y1 = min(size - 1, int(max({a.y, b.y, c.y})));
        if (x0 > x1 || y0 > y1)
            return;
        V s = b - a, t = c - a;
        float det = s.x * t.y - s.y * t.x;
        if (fabsf(det) < 1e-6)
            return;
        float inv = 1.f / det;
        for (int y = y0; y <= y1; y++) {
            for (int x = x0; x <= x1; x++) {
                float u = ((x - a.x) * t.y - (y - a.y) * t.x) * inv,
                      v = ((y - a.y) * s.x - (x - a.x) * s.y) * inv;
                if (u >= 0 && v >= 0 && u + v <= 1) {
                    auto &d = z[y * size + x];
                    d = max(d, a.z + u * s.z + v * t.z);
                }
            }
        }
    }
    void build(V dir, int dim) {
        size = dim;
        L = dir.unit();
        U = L.cross({0, 1, 0}).unit() * (dim / 91.f);
        W = U.cross(L);
        origin = {dim / 2.f, dim / 2.f, 0};
        origin = origin - V{22 * U.y, 22 * W.y, 0};
        z.assign(dim * dim, -200);
        for (auto f : faces) {
            if (f.section >= 8 || f.mat == 4)
                continue;
            auto p = &vert[f.i];
            V a = map(p->p), b = map(p[1].p);
            for (int i = 2; i < f.n; i++) {
                V c = map(p[i].p);
                raster(a, b, c);
                b = c;
            }
        }
    }
    float trace(V p) const {
        V uv = map(p);
        int x = int(uv.x + .5f), y = int(uv.y + .5f);
        if ((unsigned)x >= size || (unsigned)y >= size)
            return -100;
        return z[y * size + x] - uv.z;
    }
};
array<Relief, 11> maps;
void light() {
    par(maps.size(), [](int j) {
        if (!j)
            maps[j].build({-.94f, .352f, .469f}, 4096);
        else {
            float a = j * 2.4f, y = j * .094f;
            maps[j].build({cosf(a) * sqrtf(1 - y * y), y, sinf(a) * sqrtf(1 - y * y)}, 1536);
        }
    });
}
float opening(V p, V n) {
    float sum = 0, occlusion = 0;
    for (int i = 1; i < (int)maps.size(); i++) {
        auto &m = maps[i];
        float c = n.dot(m.L);
        if (c <= 0)
            continue;
        float d = m.trace(p + n * .044f);
        sum += c;
        occlusion += c * ramp(-.006f, .081f, d);
    }
    return 1 - occlusion / max(.7f, sum);
}

// Three sizes of split, flat-ended strokes. Each stroke has a direction,
// loading of pigment, a broken tail and parallel streaks from a dry brush.
constexpr int SIDE = 1024;
vector<float> field;
float brush(float x, float y) {
    int u = int((x + 1024) * 96) & (SIDE - 1), v = int((y + 1024) * 96) & (SIDE - 1);
    return field[u + SIDE * v];
}
void strokes() {
    field.assign(SIDE * SIDE, 0);
    unsigned seed = 882;
    auto r = [&]() { return rand1(++seed); };
    for (auto layer : {0, 1, 2}) {
        int count = layer == 0 ? 590 : layer == 1 ? 2150 : 5300;
        for (int k = 0; k < count; k++) {
            float x = r() * SIDE, y = r() * SIDE, a = (-.31f + .43f * r()) + (r() < .22f ? .98f : 0.f);
            float c = cosf(a), s = sinf(a);
            float dist = (.47f + 1.2f * r()) * (layer == 0 ? 120 : layer == 1 ? 50 : 23);
            float h = dist * (.055f + .25f * r()), bend = (r() - .5f) * h * .31f;
            float v = (r() - .5f) * 2, opacity = layer == 0 ? .99f : layer == 1 ? .69f : .45f;
            for (int j = 0; j < int(h + 1); j++) {
                float w = j / h - .5f;
                float start = dist * (w * .23f + .16f * r() + .2f * fabsf(w));
                float end = dist * (1.f - .21f * r() - .37f * fabsf(w)) + (r() > .93 ? dist * .15f : 0.f);
                float bristle = v + .32f * (r() - .5f);
                float alpha = (r() < .09 ? .17f : opacity);
                for (float i = start; i < end; i += .65f) {
                    float b = j + bend * sine(i / dist * 4);
                    int u = int(x + i * c + b * s + SIDE) & (SIDE - 1),
                        q = int(y + i * s - b * c + SIDE) & (SIDE - 1);
                    auto &dst = field[q * SIDE + u];
                    dst += (bristle - dst) * alpha;
                }
            }
        }
    }
}
V paperAt(float u, float v) {
    return src[clamp(int((1 - v) * paper), 0, paper - 1) * paper + clamp(int(u * paper), 0, paper - 1)]
        .rgb();
}
int motif(Corner a) { return min(5, int((1 - a.v) * 6)) * 6 + min(5, int(a.u * 6)); }
float band(float x, float w, float feather) { return ramp(w + feather, w - feather, fabsf(x)); }
float fall(V p, V o, float r) { return 1.f / (1 + (p - o).dot(p - o) / (r * r)); }

#include "brush.hpp"
V pigment(Corner a, Face f, int tile, int index, float edge) {
    auto [p, n, u, v] = a;
    if (f.mat == 10)
        f.mat = 5;
    float x = p.x, h = p.y, z = p.z + 17.57591f;
    V key = maps[0].L;
    float nx = fabsf(n.x), ny = fabsf(n.y), nz = fabsf(n.z);
    float U = nz > nx ? x : z, W = h;
    if (ny > max(nx, nz)) {
        U = x;
        W = z;
    }
    float sc = (h > 14 ? .28f : h > 1 && h < 9 ? .59f : .44f);
    float drag = ink::stone(sc * .56f * (U + .028f * W), sc * .54f * (W - .052f * U));
    if (f.section == 5 && ny < .43f && h < 6.66f)
        drag = ink::stone(W * .51f + .15f * U, U * .48f + .022f * W);
    float skip = ink::sample(.34f * U + 1.6f, .36f * W - .11f * U);
    float wash = ink::sample(x * .076f + z * .042f, h * .094f - z * .043f);
    float paint = (drag * .47f + .22f * skip + .52f * wash);
    if (f.mat == 5)
        paint *= .36f;
    if (f.section == 2)
        paint *= .51f;
    if (f.section == 6)
        paint *= .75f;
    float shade = opening(p, n);
    float lightdot = n.dot(key);
    float shadow = maps[0].trace(p + n * .029f);
    float visible = ramp(.055f, -.002f, shadow);
    if (shadow < .25f || h < 11) {
        V a = maps[0].U.unit() * .0135f, b = maps[0].W.unit() * .0135f;
        V org = p + n * .029f;
        auto tap = [&](V vec) { return ramp(.055f, -.002f, maps[0].trace(org + vec)); };
        visible = (visible * 2 + tap(a) + tap(b) + tap(a * -1) + tap(b * -1)) / 6;
    }
    float tilt = lightdot + .14f * paint;
    float sun = ramp(.015f, .30f, tilt) * visible;
    float flick = sine(x * 2.11f + z * .7f) + sine(.8f * x - .43f * z + h * 1.44f);
    float grove = sine(.49f * x + .8f * z + .2f * h) + .7f * sine(.17f * x - .53f * h - .29f * z) +
                  .19f * flick + paint * .95f;
    // The peak and selected facets are illuminated above a diagonal cloud shadow.
    float ridge = h - 22.6f - .65f * x + .016f * z + paint * 1.8f;
    float high = ramp(-1.2f, .84f, ridge);
    float second = band(ridge + 4.7f, .53f, .42f) * .72f;
    float beams = x - .87f * z + 2.2f * h + .74f * paint;
    float beam = band(beams + 12.4f, 2.56f, .84f) + band(beams + 8.52f, .34f, .28f);
    beam += band(beams + 23.2f, 4.73f, 1.f) + band(beams + 17.5f, .29f, .2f);
    float porch = band(beams + 31.f, 1.95f, .77f);
    float veil = ramp(-.51f, .80f, grove);
    float window = sat(beam + .96f * porch + .04f + veil * .12f);
    float sky = max(high, second);
    float floorwash = mix({window, 0, 0}, {.08f + .64f * veil, 0, 0}, ramp(37, 51, z)).x;
    float reveal = max(sky, floorwash * ramp(16, 9, h));
    sun *= reveal;
    float reflected = ramp(24, 44, z) * ramp(8, 2, h);
    float spring = band(.65f * z + x - 30.2f + .51f * paint, 3.85f, 1.2f);

    // A break in the foliage throws a band over one painted pier.
    float aisle = h + .36f * x - 4.61f + .62f * (z - 19.95f) + .091f * drag + .049f * skip;
    float pool = (band(aisle, .34f, .061f) + band(aisle - .49f, .035f, .032f) * .75f) *
                 ramp(1.6f, 1.14f, fabsf(z - 19.95f)) * ramp(.83f, 1.33f, x) * ramp(3.17f, 2.44f, x);
    if (f.section == 5)
        sun = max(sun, pool * ramp(-.22f, .7f, tilt));
    float side = .51f + .30f * n.z - .23f * n.x + .25f * n.y;
    float turn = shade * .43f + .57f * side;
    float deep = ramp(1, 7, h) * ramp(13, 6, h) * ramp(38, 31, z) * ramp(9, 13, z) * ramp(10, 5, fabsf(x));
    float stroke = ((rand1(index) - .5f) * .071f + .184f * paint);
    float heel = ramp(1.24f, .07f, h + paint * .35f);
    float rim = ramp(.021f, .002f, edge + drag * .009f);
    // Petrol core shadows. Blue-green reflected light faces the tank.
    float plane = turn + stroke + .09f * sky - .21f * deep - .14f * heel;
    V cold = mix(hex(0x09161b), hex(0x16222a), ramp(.03f, .44f, plane));
    cold = mix(cold, hex(0x684538), ramp(.40f, .85f, plane));
    cold = mix(cold, hex(0xb57546), ramp(.78f, 1.15f, plane) * .78f);
    float blue = ramp(-.26f, .75f, .5f * n.x - .44f * n.y + .16f * paint + .27f * shade);
    V water = mix(hex(0x071b20), hex(0x28555b), ramp(.09f, .99f, plane + .08f));
    water = mix(water, hex(0x498778), ramp(.67f, .95f, plane));
    cold = mix(cold, water, .81f * blue + .40f * heel);
    float hot = sat(.11f + tilt * .7f + shade * .23f + stroke * .58f);
    V lit = mix(hex(0x893c2b), hex(0xd87b3a), ramp(.19f, .59f, hot));
    lit = mix(lit, hex(0xffbf6b), ramp(.49f, .86f, hot));
    lit = mix(lit, hex(0xffe6a0), ramp(.76f, 1.02f, hot));
    float line = ramp(.04f, .55f, drag + skip * .42f) * rim;
    lit = mix(lit, hex(0xffedb0), line * .72f);
    cold = mix(cold, hex(0xb47748), line * .34f * sat(turn + .1f));
    float bounce = ramp(.58f, .97f, plane + .16f * sky) * reveal;
    cold = mix(cold, hex(0xd78046), bounce * .51f);
    if ((f.section == 1 && h < 11) || f.section == 5) {
        float slant = band(beams + 12.4f, 1.52f, .88f);
        lit = mix(lit, hex(0xffdf8a), (.48f + .26f * paint) * slant + .19f);
        cold = mix(cold, hex(0x0f1f21), .43f * deep + .15f);
        cold = mix(cold, hex(0x215448), .48f * ramp(17, 33, z) * ramp(.1f, .87f, n.z + .29f * paint));
    }
    V col = mix(cold, lit, sun);
    float lamp = fall({fabsf(x), h, z}, {1.7f, 4.14f, 13}, .91f) +
                 fall({fabsf(x), h, z}, {1.32f, 3.88f, 28.7f}, .57f);
    col = mix(col, hex(0xff8530), lamp * 1.6f);
    // Individual strips of broken yellow lime catch on corners and lotus ribs.
    if (f.mat == 1) {
        if (tile < 12 && tile != 9) {
            float tone[] = {1, .0f, .88f, .73f, .978f, .891f, 1.03f, .69f, .85f, 1, .47f, .54f};
            col = col * (tile == 1 ? 1.105f : tone[tile]);
            if (tile == 1 || tile == 4)
                col = mix(col, hex(0xffb743), (.15f * sun + .05f * reveal));
            if (tile == 7 || tile == 8)
                col = col * V{1.08f, .81f, .71f};
        } else if (tile >= 18 || tile == 9) {
            V tileColor = tile >= 34 ? ink::dance((u * 6 - (tile % 6) - .042f) / .916f,
                                                  ((1 - v) * 6 - 5 - .042f) / .916f, tile)
                                     : paperAt(u, v);
            float k = tileColor.dot({.37f, .44f, .19f}) / 156;
            if (tile >= 34 || tile == 9 || (tile >= 21 && tile <= 24) || tile == 26 || tile == 27) {
                V mur = tileColor * V{1.f, .89f, .8f};
                V old = mix(col, mur, .58f) * (.55f + .34f * lamp + paint * .19f);
                V gilt = mix(mur * 1.46f, hex(0xffdf85), .18f);
                if (tile >= 34) {
                    old = mix(col, mur, .852f) * (.59f + lamp * .35f + paint * .093f);
                    gilt = mix(mur * 1.42f, hex(0xffdf85), .135f);
                    gilt = mix(gilt, hex(0x6d311e), .37f * ramp(76, 25, mur.x));
                }
                col = mix(old, gilt, sun);
            } else {
                if (tile <= 20 || tile == 33) {
                    col = mix(col, hex(0xe98431), (.25f + .57f * sun) * ramp(.97f, 1.34f, k));
                }
                col = col * (.43f + .64f * k);
            }
        } else {
            V c = paperAt(u, v);
            col = mix(c * V{.6f, .49f, .62f}, c * 1.2f, .31f + sun * .63f + side * .33f);
        }
    }
    if (f.mat == 2 || f.mat == 3) {
        float gold = .37f * shade + .35f * side + sun * .48f + paint * .16f +
                     .14f * sine(n.x * 13 - n.z * 6) + .13f * sine(n.y * 27);
        if (f.mat == 3) {
            gold -= .21f;
            gold += .29f * lamp;
            gold += .16f * sat(.7f - n.y) * sin(n.x * 9.6f + n.z * 5.47f);
        }
        col = mix(hex(0x2c201c), hex(0xb55e21), ramp(.12f, .50f, gold));
        col = mix(col, hex(0xffbe43), ramp(.49f, .74f, gold));
        col = mix(col, hex(0xfff3a8), ramp(.71f, .9f, gold));
        float oil = lamp * ramp(3.72f, 3.92f, h);
        col = mix(col, hex(0xffb744), oil * .65f);
    }
    if (f.mat == 4)
        col = hex(0xfff7a4);
    if (f.mat == 5) {
        float day = lightdot + .054f * paint;
        col = mix(hex(0x081415), hex(0x223339), ramp(.08f, .75f, plane));
        col = mix(col, hex(0x255456), ramp(.37f, .98f, plane) * blue);
        col = mix(col, hex(0x827060), ramp(.13f, .8f, day) * .64f);
        col = mix(col, hex(0xffb65e), ramp(.84f, .98f, day) * .7f);
    }
    if (f.mat == 6)
        col = hex(0x080e12);
    if (f.mat == 7)
        col = mix(hex(0x8e1836), hex(0xff5227), plane + sun * .6f);
    if (f.mat == 8)
        col = mix(hex(0x997483), hex(0xffe8aa), plane + sun * .66f);
    // A narrow line of lichen along the water side of the lowest stone.
    if (f.mat == 1 && h < 1 && f.section != 8 && f.section != 7) {
        float lichen = ramp(.35f, .02f, h + .43f * drag + .22f * grove - .06f);
        col = mix(col, mix(hex(0x15372e), hex(0xa2a33b), sun + .24f * shade + paint * .25f), lichen);
    }
    if (h > 13)
        col = mix(col, hex(0x5997aa), .095f * ramp(12, 43, h) * (1 - .59f * sun));
    if (f.mat == 1 && h > 11)
        col = mix(col, hex(0x0b2227), (.29f + .19f * blue) * (1 - reveal) * (.95f + .28f * wash));
    if (f.mat == 1 && h < 10 && (f.section == 5 || f.section == 1))
        col = mix(col, hex(0x091924), deep * .39f * (1 - sun));
    if (f.mat == 1 && f.section == 5) {
        float flare = expf(-2.5f * fabsf(aisle)) * ramp(1.5f, .93f, fabsf(z - 19.95f)) *
                      ramp(1.05f, 1.44f, x) * ramp(2.9f, 2.35f, x);
        col = col + hex(0xff8d28) * (.18f * flare);
    }
    if (f.mat == 1 && f.section == 1 && h > 2.5f && h < 2.54f && fabsf(n.y) > .9f) {
        col = mix(col, hex(0xffcd71), (.18f + .21f * drag) * sun);
        col = mix(col, hex(0x11292a), .48f * (1 - sun));
    }
    if (f.mat == 1) {
        float amber = sat((.21f + paint * .58f) * reflected * spring);
        col = mix(col, hex(0xffbf64), amber * .38f);
        col = mix(col, hex(0x256052), .28f * reflected * (1 - spring) * (1 - sun));
    }
    if (f.section == 8) {
        float dark = max(ramp(9, 27, fabsf(x)), ramp(29, 4, z));
        col = mix(col, mix(hex(0x132739), hex(0x236064), plane * .69f + .19f * paint), dark * .89f);
    }
    if (f.mat == 1 && h > 11) {
        float glint = visible * ramp(.33f, .74f, tilt + .34f * paint) * reveal;
        col = mix(col, hex(0xffdf95), glint * .39f);
        col = mix(col, hex(0x123b41), ramp(.2f, .71f, wash + paint * .24f) * .45f * (1 - reveal));
    }
    if (f.mat == 1 && h < 13 && f.section != 8 && tile < 18) {
        float point = (drag + .37f * skip) * (f.section == 2 ? .48f : 1.f);
        float chalk = ramp(.47f, .80f, point) * ramp(.23f, .78f, turn);
        col = mix(col, mix(hex(0x478076), hex(0xffdf90), sun), chalk * .32f);
    }
    if (f.section == 6) {
        col = mix(col, hex(0xffab51), .24f * sat(side - .18f) * ramp(0, .33f, n.y + .29f));
        if (tile == 1 || tile == 4)
            col = mix(col, hex(0xffc573), .16f * sat(side + .12f));
    }
    if (f.mat == 8 && h > 3.53f)
        col = mix(col, hex(0xffedbb), .56f);
    return col * (1 + .078f * paint);
}

bool niche(Face f, int k, float h) { return f.section == 2 && k == 10 && h > 2.8f && h < 3.09f; }
int pack(vector<Patch> &rows, float q) {
    rows.clear();
    for (int j = 0; j < (int)faces.size(); j++) {
        Face f = faces[j];
        if (f.n != 4 || f.mat != 1)
            continue;
        auto p = &vert[f.i];
        float a = max((p[1].p - p[0].p).len(), (p[2].p - p[3].p).len());
        float b = max((p[3].p - p[0].p).len(), (p[2].p - p[1].p).len());
        V c = (p[0].p + p[1].p + p[2].p + p[3].p) * .25f;
        int k = motif(p[0]);
        bool artwork = k >= 18;
        if (niche(f, k, b))
            continue;
        if (artwork && k < 34)
            continue;
        if (k >= 34 && !(fabsf(c.x - 2.04f) < .58f && fabsf(c.z - 2.374f) < .57f))
            continue;
        if (f.section == 8 && (p[0].n.y < .68f || a * b > 25))
            continue;
        if (f.section == 8 && (fabsf(c.x) > 26 || c.z < -17))
            continue;
        if (f.section == 3 && a * b < 1.65f)
            continue;
        if ((f.section == 1 || f.section == 5) && a * b < .3f)
            continue;
        if (a * b < .46f && f.section != 5)
            continue;
        if (f.section == 5 && a * b > .5f && c.y > 7 && p[0].n.y > 0.6f && a * b < 2)
            continue;

        if (p[0].n.y < -.7f && c.y < 2)
            continue;
        if (a * b > 700)
            continue;
        float scale = c.y > 14 ? 6.75f : f.section == 8 ? 8.f : c.z < -5 ? 11.f : 15.f;
        if (c.y < 7.91f && c.z > -5 && f.section != 8 && c.y > 2.32f && a * b < 10)
            scale = 28.f;
        if (f.section == 7)
            scale = 86;
        if (a * b > 21.f)
            scale *= .49f;
        if (a * b > 120)
            scale *= .47f;
        if (f.section == 5 && c.y < 5.5f && fabsf(c.x) < 3.16f && c.z > -5)
            scale = 51;
        if (f.section == 5 && c.y < 5.5f && fabsf(c.x - 2.04f) < .56f && fabsf(c.z - 2.374f) < .58f)
            scale = 184;
        if (f.section == 3 || f.section == 4) {
            if (fabsf(p[0].n.y) < .85f)
                scale = 31.f;
            if (f.section == 4)
                scale = 43.f;
        }
        if (f.section == 2 && fabsf(p[0].n.y) < .81f && a * b < 130)
            scale = 18.f;
        if (f.section == 2 && a * b < 8 && fabsf(p[0].n.y) < .76f && c.y < 7.46f)
            scale = 37.f;
        if (f.section == 5 && c.y > 7.6f && fabsf(p[0].n.y) < .73f && c.z > 11)
            scale = 35.f;
        if (f.section == 1 && fabsf(p[0].n.y) < .81f)
            scale = 22.f;
        bool paving = f.section == 1 && c.y > 2.49f && c.y < 2.54f && p[0].n.y > .8f;
        if (paving && c.z > -5 && c.z < 20 && fabsf(c.x) < 7)
            scale = fabsf(c.x) < 2.7f ? 124 : 42;
        int cap = width > 2048 ? 740 : 192;
        int w = clamp(int(a * scale * q), 4, cap), h = clamp(int(b * scale * q), 4, cap);
        if (k >= 34) {
            // Give the aisle-facing panel the full resolution of the drawing.
            bool aisle = c.x < 1.7f;
            w = aisle ? 1024 : 678;
            h = aisle ? 1925 : 1264;
        }
        rows.push_back({j, max(w, h), min(w, h), 0, 0, h > w});
    }
    sort(rows.begin(), rows.end(), [](auto a, auto b) { return a.h > b.h; });
    // Place the tallest panel in the corner. Use the free space beside
    // it for shorter rows, then fill gaps at row ends with small details.
    struct Shelf { int x, y; };
    vector<Shelf> shelves;
    int y = block, corner = 0, bottom = block;
    for (auto &m : rows) {
        if (&m == &rows.front() && m.h > 740 && m.w + 2 * pad <= width) {
            m.x = pad;
            m.y = block + pad;
            corner = m.w + 2 * pad;
            bottom = block + m.h + 2 * pad;
            continue;
        }
        auto slot = find_if(shelves.begin(), shelves.end(),
                            [&](Shelf r) { return r.x + m.w + 2 * pad <= width; });
        if (slot == shelves.end()) {
            if (y < bottom && corner + m.w + 2 * pad > width)
                y = bottom;
            shelves.push_back({y < bottom ? corner : 0, y});
            slot = shelves.end() - 1;
            y += m.h + 2 * pad;
        }
        m.x = slot->x + pad;
        m.y = slot->y + pad;
        slot->x += m.w + 2 * pad;
    }
    return max(y, bottom);
}
void bake() {
    // Seek the densest set of islands that fits below the motif strip.

    ink::prepare();
    strokes();
    light();
    vector<Patch> rows;
    float quality = .15f, upper = 2.3f;
    for (int pass = 0; pass < 10; ++pass) {
        float scale = (quality + upper) / 2;
        if (pack(rows, scale) <= width)
            quality = scale;
        else
            upper = scale;
    }
    if (pack(rows, quality) > width)
        abort();
    printf("Painting %zu panels at %.3f on %d\n", rows.size(), quality, width);
    page.resize(width * width);
    vector<char> unique(faces.size());
    for (auto row : rows)
        unique[row.f] = 1;
    // The first band holds a repeatable dry stone, one white tile, and
    // small ornamental motifs for faces below the individual chart cutoff.
    par(block, [&](int y) {
        for (int x = 0; x < width; x++) {
            auto &pixel = page[y * width + x];
            if (width > 2048 && x < 505 && y < 1020) {
                pixel.put(ink::recess((x - 7.5f) / 488, (y - 7.5f) / 1004));
            } else if (width > 2048 && x >= 512 && x < 2035 && y < 1018) {
                pixel.put(ink::brass((x - 521.5f) / 1280, (989.5f - y) / 522));
            } else if (x < block) {
                V c = paperAt((x + .5f) / block, 1 - (y + .5f) / block);
                float tone = c.dot({.4f, .4f, .2f}) / 155;
                int tile = (y * 6 / block) * 6 + (x * 6 / block);
                if (tile == 34 || tile == 35 || tile == 26 || (tile >= 21 && tile <= 24) || tile == 27)
                    pixel.put(c * 1.56f);
                else
                    pixel.put(hex(0xfbeae3) * (.12f + .82f * tone));
            } else if (x < block * 2) {
                pixel.put(ink::rock((x - block + .5f) / block, (y + .5f) / block));
            } else if (width == 2048 || (x < 2 * block + 160 && y < 160)) {
                pixel.put(hex(0xffffff));
            } else if (x >= block * 2 + 1630 && x < block * 2 + 2040 && y < 236) {
                pixel.put(ink::almond((x - (block * 2 + 1830)) * .001f, (130 - y) * .001f));
            } else if (x < block * 3) {
                pixel.put(ink::bull((x - 2 * block + .5f) / block, 1 - (y + .5f) / block));
            } else {
                int k = x >= block * 3 + 1024 ? 35 : 34;
                float u = ((x % 1024) - 7.5f) / 1008, v = (y - 75.5f) / 1895;
                pixel.put(ink::dance(u, v, k));
            }
        }
    });
    par(faces.size(), [&](int j) {
        Face f = faces[j];
        if (unique[j])
            return;
        int k = motif(vert[f.i]);
        auto p = &vert[f.i];
        V center{};
        for (int i = 0; i < f.n; i++)
            center = center + p[i].p;
        center = center * (1.f / f.n);
        float dx = (p[1].p - p[0].p).len(), dy = (p[f.n - 1].p - p[0].p).len();
        float offsetX = .012f + .38f * rand1(j * 307);
        float offsetY = .024f + .39f * rand1(j * 827 + 56);
        bool mainY = dy > dx;
        float size = f.section == 3 ? 3.39f : f.section == 6 ? .79f : 1.69f;
        float w = clamp(dx / size, .019f, .58f), h = clamp(dy / size, .019f, .58f);
        if (w > .57f && h < .43f)
            h = max(.013f, h * size / max(dx, size) * .93f);
        if (h > .57f && w < .43f)
            w = max(.013f, w * size / max(dy, size) * .93f);
        for (int i = 0; i < f.n; i++) {
            Corner a = p[i];
            if (f.mat == 1)
                a.p = mix(a.p, center, .20f);
            bool stamp = k >= 18 && f.mat == 1;
            V c = pigment(a, f, stamp ? 0 : k, j, .04f);
            float u = (block * 2.f + 72), v = 78;
            if (niche(f, k, dy)) {
                u = 8 + 488 * sat((a.u * 6 - 4 - .042f) / .916f);
                v = 8 + 1004 * sat(((1 - a.v) * 6 - 1 - .042f) / .916f);
                c = mix(hex(0xa48f85), hex(0xffebb3), ramp(0, 106, c.x));
            } else if (stamp && k >= 34 && width > 2048) {
                u = 3 * block + (k == 35 ? 1024 : 0) + 8 + 1008 * sat((a.u * 6 - (k % 6) - .042f) / .916f);
                v = 76 + 1895 * sat(((1 - a.v) * 6 - 5 - .042f) / .916f);
                float heat = .57f * c.x + .29f * c.y + .14f * c.z;
                c = mix(hex(0x776260), hex(0xffe8bc), ramp(22, 165, heat));
            } else if (stamp) {
                u = block * a.u;
                v = block * (1 - a.v);
                c = c * 1.42f;
                if (k >= 34 || k == 26 || (k >= 21 && k <= 24) || k == 27)
                    c = mix(hex(0x352c29), hex(0xffdc93), ramp(30, 142, c.x) * .9f + .02f);
            } else if (f.mat == 3 && f.section == 7 && width > 2048) {
                u = 522 + 1280 * a.u;
                v = 990 - 522 * a.v;
                c = c * 1.34f + hex(0x1e0d06);
            } else if (f.mat == 9) {
                float dx = (fabsf(a.p.x) - .5f) * .64f + (a.p.z - 26.91f) * .76f;
                u = block * 2 + 1830.5f + 1000 * dx;
                v = 130.5f - 1000 * (a.p.y - 3.47f);
                c = hex(0xffffff);
            } else if (f.mat == 5) {
                u = block * (1.41f + (fabsf(a.p.x) - .5f) * .2f + (a.p.z - 26.91f) * .12f);
                v = block * (.5f - .15f * (a.p.y - 2.22f));
                c = c * 1.12f;
            } else if (f.mat == 10) {
                u = block * (2 + .019f + .962f * a.u);
                v = block * (1 - (.019f + .962f * a.v));
                c = c * 1.137f;
            } else if (f.mat == 1 && k < 12) {
                float x = w * (a.u * 6 - floorf(a.u * 6)), y = h * (1 - (a.v * 6 - floorf(a.v * 6)));
                if (mainY)
                    swap(x, y);
                u = block * (1 + offsetX + x);
                v = block * (offsetY + y);
                c = c * 1.128f;
            }
            out[f.i + i] = {u / width, 1 - v / width, sat(c.x / 255), sat(c.y / 255), sat(c.z / 255)};
        }
    });
    par(rows.size(), [&](int j) {
        auto b = rows[j];
        Face f = faces[b.f];
        auto p = &vert[f.i];
        int k = motif(p[0]);
        for (int i = 0; i < 4; i++) {
            bool right = i == 1 || i == 2, down = i >= 2;
            if (b.turn)
                swap(right, down);
            out[f.i + i] = {(b.x + .5f + right * (b.w - 1)) / width,
                            1 - (b.y + .5f + down * (b.h - 1)) / width, 1, 1, 1};
        }
        float dw = (p[1].p - p[0].p).len(), dh = (p[3].p - p[0].p).len();
        for (int j = 0; j < b.h; j++)
            for (int i = 0; i < b.w; i++) {
                float s = float(i) / (b.w - 1), t = float(j) / (b.h - 1);
                if (b.turn)
                    swap(s, t);
                auto interp = [&](auto key) {
                    return (p[0].*key) * ((1 - s) * (1 - t)) + (p[1].*key) * (s * (1 - t)) +
                           (p[2].*key) * (s * t) + (p[3].*key) * ((1 - s) * t);
                };
                Corner a{interp(&Corner::p), interp(&Corner::n).unit(), interp(&Corner::u),
                         interp(&Corner::v)};
                float edge = min(min(s, 1 - s) * dw, min(t, 1 - t) * dh);
                V c = pigment(a, f, k, b.f, edge);
                if (f.section != 8 && k < 18) {
                    float along = (dw >= dh ? s : t) * max(dw, dh),
                          across = (dw >= dh ? t : s) * min(dw, dh);
                    float inkScale = f.section == 3 || f.section == 4 ? .125f
                                     : f.section == 7                 ? .97f
                                     : f.section == 2                 ? .218f
                                                                      : .59f;
                    float pos = along * inkScale + rand1(b.f + 412),
                          cross = across * inkScale + rand1(b.f + 16);
                    float dab = ink::stone(pos, cross);
                    float speed = ink::sample(pos * 2.4f, cross * 2.4f + .17f * pos);
                    float grain = .83f * dab + .22f * speed;
                    float heat = ramp(40, 154, c.x);
                    V light = mix(hex(0x779995), hex(0xffeab6), heat);
                    V dark = mix(hex(0x061820), hex(0xa0522d), heat);
                    float alongEdge = ramp(.042f, .005f, edge + .012f * dab) * ramp(-.15f, .36f, grain);
                    bool flagstone = f.section == 1 && a.p.y > 2.5f && a.p.y < 2.54f;
                    if (flagstone)
                        grain *= .72f;
                    if (f.section == 2 || f.section == 3 || f.section == 4) {
                        grain *= .74f;
                        alongEdge *= .4f;
                    }
                    if (f.section == 7)
                        grain *= .63f;
                    c = c * (1 + grain * .149f);
                    c = mix(c, light, .19f * ramp(.34f, .73f, grain) + alongEdge * .31f);
                    c = mix(c, dark, .21f * ramp(-.27f, -.62f, grain));
                }
                page[(b.y + j) * width + b.x + i].put(c);
            }
        for (int j = -pad; j < b.h + pad; j++)
            for (int i = -pad; i < b.w + pad; i++) {
                if (i >= 0 && i < b.w && j >= 0 && j < b.h)
                    continue;
                page[(b.y + j) * width + b.x + i] =
                    page[(b.y + clamp(j, 0, b.h - 1)) * width + b.x + clamp(i, 0, b.w - 1)];
            }
    });
}
#include "sky.hpp"
int main() {
    FILE *fp = fopen("geometry.bin", "rb");
    int n, m;
    if (!fp || fscanf(fp, "%d %d %d %d!", &n, &m, &paper, &width) != 4)
        return 1;
    if (width == 2048)
        block = 704;
    faces.resize(n);
    vert.resize(m);
    out.resize(m);
    src.resize(paper * paper);
    if (fread(faces.data(), sizeof(Face), n, fp) != n || fread(vert.data(), sizeof(Corner), m, fp) != m ||
        fread(src.data(), sizeof(Pixel), src.size(), fp) != src.size())
        return 2;
    ink::motif.resize(ink::MW * ink::MH);
    if (fread(ink::motif.data(), sizeof(Pixel), ink::motif.size(), fp) != ink::motif.size())
        return 3;
    fclose(fp);
    bake();
    sky();
    FILE *fo = fopen("paint.bin", "wb");
    fwrite(out.data(), sizeof(Sample), out.size(), fo);
    fwrite(page.data(), sizeof(Pixel), page.size(), fo);
    fclose(fo);
}
