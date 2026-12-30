// Face-local dry brush, pigment and light. Inputs in metres, Blender Z up.
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;
using B = unsigned char;
using U = unsigned;
struct V {
  float x, y, z;
  V operator+(V p) const { return {x + p.x, y + p.y, z + p.z}; }
  V operator-(V p) const { return {x - p.x, y - p.y, z - p.z}; }
  V operator*(float s) const { return {x * s, y * s, z * s}; }
  V operator*(V p) const { return {x * p.x, y * p.y, z * p.z}; }
  V cross(V p) const {
    return {y * p.z - z * p.y, z * p.x - x * p.z, x * p.y - y * p.x};
  }
  float dot(V p) const { return x * p.x + y * p.y + z * p.z; }
  float len() const { return sqrtf(dot(*this)); }
  V unit() const { return *this * (1 / max(.000001f, len())); }
};
V mix(V a, V b, float q) { return a + (b - a) * q; }
float sat(float q) { return min(1.f, max(q, 0.f)); }
float smooth(float a, float b, float x) {
  x = sat((x - a) / (b - a));
  return x * x * (3 - 2 * x);
}
V rgb(int c) { return {float(c >> 16), float(c >> 8 & 255), float(c & 255)}; }
U scramble(U a) {
  a ^= a >> 16;
  a *= 0x7feb352d;
  a ^= a >> 15;
  a *= 0x846ca68b;
  return a ^ (a >> 16);
}
float rnd(U a) { return float(scramble(a) >> 8) / 16777216.f; }
float noise(float x, float y) {
  int a = floorf(x), b = floorf(y);
  x -= a;
  y -= b;
  U k = a * 331u + b * 39139u;
  return ((1 - x) * rnd(k) + x * rnd(k + 331)) * (1 - y) +
         ((1 - x) * rnd(k + 39139) + x * rnd(k + 39470)) * y;
}
struct Face {
  V a, b, c, d;
  int k;
  float rate;
  int slots;
  float tint;
};
vector<Face> F;
struct Depth {
  V u, v, l;
  int N;
  float s, mx, my;
  vector<float> z;
  V point(V p) const {
    return {u.dot(p) * s + mx, v.dot(p) * s + my, l.dot(p)};
  }
  void tri(V a, V b, V c) {
    V d = b - a, e = c - a;
    float det = d.x * e.y - e.x * d.y;
    if (fabsf(det) < .00001f)
      return;
    det = 1.f / det;
    int x0 = max(0, int(min({a.x, b.x, c.x}))),
        x1 = min(N - 1, int(max({a.x, b.x, c.x})));
    for (int j = max(0, int(min({a.y, b.y, c.y})));
         j <= min(N - 1, int(max({a.y, b.y, c.y}))); j++) {
      for (int i = x0; i <= x1; i++) {
        float y = j - a.y, x = i - a.x, r = (x * e.y - y * e.x) * det,
              t = (d.x * y - d.y * x) * det;
        if (r >= -.00001f && t >= -.00001f && r + t <= 1.00001f) {
          auto &h = z[j * N + i];
          h = max(h, a.z + d.z * r + e.z * t);
        }
      }
    }
  }
  void build(V sun, int n) {
    N = n;
    l = sun.unit();
    u = l.cross({0, 0, 1}).unit();
    v = l.cross(u);
    s = 1;
    mx = my = 0;
    float left = 1e3, right = -1e3, bottom = 1e3, top = -1e3;
    for (auto f : F)
      if (f.k != 30)
        for (auto p : {f.a, f.b, f.c, f.d}) {
          V q = point(p);
          left = min(left, q.x);
          right = max(right, q.x);
          bottom = min(bottom, q.y);
          top = max(top, q.y);
        }
    s = (N - 6) / max(right - left, top - bottom);
    mx = 3 - left * s;
    my = 3 - bottom * s;
    z.assign(N * N, -1e4f);
    for (auto f : F)
      if (f.k != 30) {
        V a = point(f.a), b = point(f.b), c = point(f.c), d = point(f.d);
        tri(a, b, c);
        tri(a, c, d);
      }
  }
  float mask(V p, float bias) const {
    V q = point(p);
    int i = int(q.x + .5f), j = int(q.y + .5f);
    return i < 0 || i >= N || j < 0 || j >= N
               ? 1
               : smooth(bias * 2, bias, z[j * N + i] - q.z);
  }
};
int groupMode, blendMode;
bool isQuiet, isWall, isPier, hip, flight;
array<Depth, 13> sky;
struct Pic {
  int w, h;
  vector<B> im;
  void load(string n, int W, int H) {
    w = W;
    h = H;
    im.resize(w * h * 4);
    FILE *a = fopen((".work/" + n + ".raw").c_str(), "rb");
    assert(a);
    fread(im.data(), 1, im.size(), a);
    fclose(a);
  }
  V at(float x, float y) {
    auto p =
        im.data() + 4 * (int(sat(x) * (w - 1)) + int(sat(1 - y) * (h - 1)) * w);
    return {(float)p[0], (float)p[1], (float)p[2]};
  }
};
Pic art[4];
const int S = 2048;
vector<float> strokes(S *S);
float pull(float x, float y) {
  return strokes[(int(x * 699 + 8192) & 2047) +
                 (int(y * 699 + 8192) & 2047) * S];
}
void bristles() {
  U seed = 7;
  auto r = [&]() { return rnd(++seed); };
  for (int layer = 0; layer < 4; layer++) {
    float L[] = {319, 178, 86, 40};
    for (int j = 0; j < (260 << layer); j++) {
      int start = int(r() * S), p = int(r() * S);
      float d = L[layer] * (.44f + r()), w = d * (.035f + .105f * r()),
            theta = (r() - .48f) * .33f + .08f * sinf(.012f * p);
      float val = (r() - .5f) * 2, bend = (r() - .5f) * 1.2f * w,
            slip = (r() - .5f) * .24f;
      for (int k = 0; k < 3; k++) {
        for (int i = 0; i < d; i++) {
          float t = i / d, y = p + theta * i + 4 * bend * t * (1 - t),
                wid = max(.65f, w * (.70f + .35f * sinf(4 * t) +
                                     .055f * sinf(17 * t)));
          for (int b = int(y - wid); b < y + wid; b++) {
            float h = (b - y) / wid, tear = .07f * sinf(5 * h) +
                                            .06f * sinf(11 * h) +
                                            .08f * sinf(18 * h);
            if (t < .09f + h * slip - .33f * tear ||
                t > .88f - .12f * fabsf(h) + tear + .03f * sinf(61 * h))
              continue;
            float &cur = strokes[((start + i) & 2047) + (b & 2047) * S];
            float ink =
                val * (.93f + .13f * sinf(h * 12) + .08f * sinf(h * 48));
            float a = .87f * smooth(1, .82f, fabsf(h)) *
                      (1 - .84f * smooth(.048f, 0, fabsf(h + .53f)));
            cur += a * (ink - cur);
          }
        }
        int advance = int((.13f + r() * .6f) * d);
        start += advance;
        p += int(advance * theta + w * (r() > .5f ? 1 : -1));
        w *= .18f;
        d *= .78f;
        bend *= .36f;
        val *= 1.16f;
      }
    }
  }
}
// Deep shade and open sky, then low amber key. Colour pairs are in display
// space.
int palette[][2] = {
    {0x394344, 0xf2bd7c}, {0x212c34, 0xb86c48}, {0x59605b, 0xffe3a0},
    {0x161c24, 0x73412d}, {0x43302c, 0xd76a3b}, {0x331e22, 0x953625},
    {0x604322, 0xffc442}, {0x1d4342, 0x4b9281}, {0x433f3c, 0xd3915c},
    {0x13222a, 0x576062}, {0x20232a, 0x8a4932}, {0x533623, 0xffb43a},
    {0x161a20, 0x50221d}, {0x623335, 0xf64932}, {0x868175, 0xffedbd},
    {0x254936, 0x96a136}, {0x41393e, 0xe18a5b}, {0x14232a, 0x543927},
    {0x2b3b40, 0xc29d76}, {0x783443, 0xff7478}, {0x4b3a36, 0xf1b966},
    {0x39403b, 0xe9a656}, {0x392b2f, 0xfadd96}, {0x315455, 0xe4bd8a},
    {0x4a3834, 0xc4562e}, {0x17212a, 0x452422}, {0x524546, 0xdeb596},
    {0x273d43, 0xbaa171}, {0x1a3844, 0x457380}, {0x494842, 0xc4a179},
    {0x203138, 0x92afab}};
struct Patch {
  V n, dir, cold, light;
  float w, h, ox, oy, exposure, scale, ambient;
  bool flip;
  int k;
  Face f;
  Patch(Face a, U id) {
    f = a;
    k = f.k;
    V dx = (a.b - a.a + a.c - a.d) * .5f, dy = (a.c - a.b + a.d - a.a) * .5f;
    n = dx.cross(dy).unit();
    w = dx.len();
    h = dy.len();
    flip = h > w;
    dir = (flip ? dy : dx).unit();
    ox = rnd(541 * id + 1) * 8;
    oy = rnd(id + 32) * 7;
    cold = rgb(palette[k][0]);
    light = rgb(palette[k][1]);
    exposure = n.dot(sky[0].l);
    scale = k == 3 || k == 10 ? .55f : 1;
    ambient = 0;
    for (int j = 1; j < 13; j++)
      ambient += max(0.f, n.dot(sky[j].l));
  }
  V col(float x, float y) {
    V light = this->light, cold = this->cold;
    V p = mix(mix(f.a, f.b, x), mix(f.d, f.c, x), y);
    float X = x * w, Y = y * h;
    if (flip)
      swap(X, Y);
    // Two sizes of an angled flat brush, a dry liner, and a third loaded
    // brush across the grain. Put the edge of a mark into a different hue.
    float fibre = k == 3 || k == 10 || k == 12 ? .52f : 1.f;
    float i = X * .55f + ox, j = Y * .51f / fibre + oy;
    // Follow the watercourse across the five facets of each pan. At the
    // hip, all nine courses run through the taper towards the same cap.
    float radius = hip ? max(fabsf(p.x), fabsf(p.y)) : fabsf(p.y);
    float cross = hip && fabsf(p.x) > fabsf(p.y) ? p.y : p.x;
    if (k == 4 && flight) {
      i = 2.1f + .55f * radius;
      j = 4.73f + .69f * cross;
    }
    float field = p.x + .61f * p.y, upright = p.z - .53f * p.y;
    float roll = pull(i + .13f * j, j - .057f * i);
    float grain = pull(1.87f * i + 3, 2.03f * j);
    float hair = pull(i * 3.2f, j * 4.27f + .026f * i);
    float knife = pull(1.32f * i + 2.57f, .91f * j - .22f * i);
    float wash = pull(field * .228f + 1.6f, upright * .273f - .021f * field);
    float dab = roll + .38f * grain + .136f * hair + .25f * knife;
    float plane = noise(i * 2.11f, j * 3.3f) - .5f;
    float cloud = noise(field * .74f, upright * .63f);
    float sh = 0;
    if (exposure > .004f || k == 30) {
      float bias = .006f / max(.19f, exposure);
      V o = p + n * .013f + dir * (dab * .014f);
      sh = .4f * sky[0].mask(o, bias);
      for (auto v : {sky[0].v, sky[0].u})
        sh += .15f * (sky[0].mask(o + v * .009f, bias) +
                      sky[0].mask(o - v * .009f, bias));
    }
    float ao = 0;
    for (int l = 1; l < 13; l++) {
      float a = n.dot(sky[l].l);
      if (a > .001f)
        ao += a * sky[l].mask(p + n * .026f, .015f / max(a, .23f));
    }
    ao /= max(.1f, ambient);
    float dark = smooth(.02f, 1, ao);
    float up = sat(n.z), water = sat(-n.y + .1f);
    float z = p.z;
    float U = p.x - z * sky[0].l.x / sky[0].l.z,
          W = p.y - z * sky[0].l.y / sky[0].l.z;
    float gobo = .55f * noise(U * .816f + .9f, W * 1.3f) +
                 .30f * noise(U * 2.18f, W * 2.41f) +
                 .15f * noise(U * 5.49f, W * 6.6f) + .054f * dab;
    float leaves = smooth(.51f, .61f, gobo);
    float flood = 0;
    float deflect = .039f * dab + .069f * wash;
    if (groupMode == 1) {
      float a = p.x - .51f * p.y + .013f * dab + .04f * z;
      // Firmer edges at the two slices of light crossing the aisle.
      float gap = max(smooth(.49f, .393f, abs(a + 1.82f)),
                      smooth(.37f, .254f, abs(a - 3.76f)));
      gap = max(gap, smooth(.27f, .21f, abs(a + 5.78f)));
      if (isQuiet)
        gap = max(smooth(.46f, .365f, abs(a + .47f)),
                  smooth(.288f, .18f, abs(a - 4.7f)));
      flood = .013f + .987f * max(gap * (.68f + .32f * leaves), leaves * .12f);
      float top = smooth(3.37f, 3.98f, z);
      float d = p.x + .61f * p.y + .25f * wash + .09f * dab;
      float swath = smooth(.52f, 1.22f,
                           .58f + .56f * cosf(.73f * d - .5f) + .26f * leaves);
      flood = max(flood, top * (.13f + .87f * max(swath, .86f * leaves)));
      if (k == 20) {
        float a = p.x + .75f * z + .14f + deflect;
        sh = 1;
        flood = .045f + .955f * smooth(.53f, .197f, abs(a));
      }
    } else {
      // Connect stones with one continuous silhouette of canopy. An opening
      // catches one shoulder, the finial, and isolated patches of the stair.
      float run = .71f * p.x - .29f * p.y + z + .23f * wash + deflect;
      float skybreak = smooth(4.17f, 4.51f, run + .86f * gobo);
      float beam = smooth(.83f, .49f,
                          abs(p.x - .54f * p.y + .47f * z - 1.15f + deflect));
      float leafgap = smooth(.552f, .634f, gobo + .03f * wash);
      float peak = smooth(5.08f, 5.59f, z + deflect + .24f * p.x);
      flood =
          .036f + .964f * max(max(beam * .914f, leafgap * .99f),
                              max(peak, skybreak * (.726f + .27f * leaves)));
      if (isWall)
        flood = .031f + .969f * max(.87f * leafgap,
                                    smooth(1.95f, 2.28f, run + .41f * gobo));
      if (isPier)
        flood = .03f + .97f * max(.86f * leafgap,
                                  smooth(2.24f, 2.59f, run + .54f * gobo));
    }
    float sun = sat(sh * smooth(.015f, .22f, exposure + dab * .031f) * flood);
    if (k == 30) {
      float radius = sqrtf(p.x * p.x + p.y * p.y);
      V c = mix(rgb(0x12212b), rgb(0x617e72), .41f * ao + .42f * sh);
      c = mix(c, rgb(0x91ac99), .29f * sh * leaves);
      return mix(c * (1 + .14f * dab + .11f * plane), rgb(0x98b6b2),
                 smooth(5, 14.5f, radius));
    }
    float drag = .133f * dab + .12f * plane + .095f * wash + .054f * knife;
    float tint = plane + .46f * roll - .67f * knife + .18f * hair;
    float edge = min(min(x, 1 - x) * w, min(y, 1 - y) * h);
    float rub = smooth(.035f, .003f, edge + .017f * dab);
    float pen = smooth(.004f, .0006f, edge);
    float rake = smooth(.37f, .68f, noise(i * 5.3f, j * 5.61f) + dab * .27f);
    bool stone = k == 0 || k == 1 || k == 2 || k == 8 || k == 18 || k == 26 ||
                 k == 27 || k == 29;
    bool fired = k == 4 || k == 24 || k == 16;
    if (stone) {
      cold = mix(cold, rgb(0x18344a), .52f);
      light = mix(light, rgb(0xffbf70), .24f);
      if (blendMode == 1)
        light = light * V{.937f, 1, 1.089f};
      if (blendMode == 3)
        light = light * V{1.018f, .891f, .917f};
      if (k == 2)
        light = rgb(0xffdb9e);
      if (k == 0)
        light = rgb(0xe9a063);
      if (k == 1)
        light = rgb(0xa65330);
      if (k == 8)
        light = rgb(0xdb8150);
    }
    float pool = groupMode == 2 ? 1.f : .58f;
    float face = sat(water + .43f * n.x);
    float roof = smooth(3.4f, 5.7f, z + .12f * dab);
    float glimmer = smooth(
        .7f, .97f,
        noise(field * 1.82f + z * .63f, z * 12.f + field * .48f) + .15f * hair);
    float caustic = smooth(2.57f, .02f, z) * max(0.f, .62f - n.z * .52f) * face;
    // The colour of the water occupies the upward bounce. Skylight on the
    // opposite face is dusty blue. The eave soffits pick up a streak of rust.
    V low = cold * (.312f + .59f * dark + .25f * up + drag * .89f);
    if (stone) {
      low = low + V{-4, 6, 9} * (.14f + dark);
      low = low + V{24, 13, 12} * (roof * dark) + V{12, 5, 9} * tint;
      low = low + V{27, 12, 3} *
                      ((.12f + .88f * cloud) * sat(-n.z + .59f * water) * dark);
      low = low +
            V{4, 37, 30} * (caustic * (.54f + grain * .49f + glimmer) * pool);
      low = mix(low, V{26, 54, 63}, .18f * smooth(1.5f, 0, z));
      if (groupMode == 1)
        low = low * V{.81f, .898f, .943f};
      low = low + V{11, 3, 1} * (sat(-n.z) * dark);
      if (k == 2)
        low = low + V{11, 9, 4} * (dark * dark);
    }
    float energy = .711f + exposure * .314f + .113f * up;
    V hi = light * (energy + drag * .83f) + V{6, 27, 45} * tint;
    if (stone) {
      hi = hi + V{-3, 15, 16} * (grain - wash * .52f);
      hi = mix(hi, rgb(0xffeb93), .22f * smooth(.13f, .48f, dab));
      hi = hi + V{9, 12, 12} * up;
    }
    if (fired) {
      low = mix(rgb(0x291a2b), rgb(0x804338),
                .24f * dark + .56f * up + .21f * dab);
      low = low + V{19, 12, 19} * tint;
      hi = mix(rgb(0xb44223), rgb(0xf78843),
               sat(.16f + up * .32f + .51f * drag + .22f * tint + .12f * dab));
      hi = hi * (energy + .153f * dab);
    }
    if (k == 15) {
      low = mix(rgb(0x0c4d42), rgb(0x9baa31),
                sat(.29f + .43f * up + .65f * drag));
      hi = rgb(0xc5ce46) * (energy + drag);
    }
    if (k == 7 || k == 28) {
      low = V{13, 49, 53} * (.51f + dark + drag);
      hi = V{60, 156, 126} * (energy + drag) + V{39, 36, 2} * tint;
    }
    V c = mix(low, hi, sun);
    if (k == 6 || k == 11) {
      float spec = powf(sat(n.dot(V{-.46f, -.56f, .69f})), 6);
      c = mix(V{87, 37, 18} * (.58f + .64f * dark + drag),
              rgb(0xffbc31) * (energy + drag), sun);
      c = c + V{162, 138, 76} * ((.18f + .91f * sh) * spec + .078f * dark);
    }
    if (k == 11)
      c = mix(c, rgb(0xff9423), .55f + .09f * drag);
    if (k == 4) {
      float t = flight ? (hip ? (3.31f - radius) / 2.96f
                              : (3.167f - radius) / 3.167f) *
                             9.f
                       : y * h / .383f + .029f * ox + .012f * dab;
      t -= floorf(t);
      c = flight ? c * (.89f + .12f * up - .27f * smooth(.82f, .99f, t) +
                        .19f * smooth(.085f, 0, t))
                 : c * (.83f + .12f * x + .12f * up -
                        .47f * smooth(.87f, .988f, t) +
                        .34f * smooth(.072f, 0, t));
      c = c + V{47, 22, 6} * (sun * smooth(.09f, .01f, t) * rake);
    }
    if (k >= 20 && k <= 23) {
      float u = x;
      if (k == 21) {
        u *= max(1.f, roundf(w / (h * 6)));
        u -= floorf(u);
      }
      V img = art[k - 20].at(u, y);
      float wear = .28f * noise(i * 18, j * 20) + .64f * noise(i * 4, j * 3) +
                   .16f * dab;
      V chalk = mix(img, rgb(0xf9bc75), .69f * smooth(.69f, .86f, wear));
      float coeff = k == 20 ? .61f : k == 21 ? .23f : .37f;
      c = chalk * (coeff + .14f * dark + .69f * sun + drag * .76f) +
          V{2, 9, 14} * (1 - sun);
    } else if (k == 13 || k == 14 || k == 19) {
      c = mix(c, light * (1 + .071f * grain), .49f + .38f * dark);
    } else if (!flight || k != 4) {
      c = c * (1 - .23f * pen);
      c = c + mix(V{12, 29, 25}, V{48, 44, 26}, sun) *
                  (rub * rake * (.35f + .65f * dark));
    }
    if (stone || fired) {
      // Small calligraphic chips sit inside the larger colour planes.
      float chalk = smooth(.55f, .79f, knife + .34f * grain + .064f * hair);
      float dry = smooth(.6f, .912f, -grain + .24f * roll);
      c = c + mix(V{9, 24, 28}, V{52, 45, 32}, sun) * (chalk * .84f) -
          mix(V{7, 12, 9}, V{49, 31, 16}, sun) * dry;
      float lich =
          noise(field * 2.08f + p.y * 1.23f, z * 6.74f + .37f * field) +
          .154f * roll + .064f * hair;
      float wet = smooth(.71f, .13f, z + .11f * wash);
      float high =
          smooth(.25f, .75f, up + .12f * wash) * smooth(2.76f, 4.11f, z);
      float growth = wet + .36f * high;
      V moss = mix(mix(rgb(0x0c312b), rgb(0x30604d), .68f * lich),
                   mix(rgb(0x67822a), rgb(0xc3bb42), rake), sun);
      c = mix(c, moss, .81f * growth * smooth(.28f, .69f, lich));
    }
    return c * f.tint;
  }
};
struct Tile {
  int x, y, w, h;
};
int main(int argc, char **argv) {
  string base = argv[1];
  int size = atoi(argv[2]), stage = atoi(argv[3]);
  V key{-.94f, -.464f, .361f};
  groupMode = stage;
  isWall = base.find("Wall") != string::npos;
  isPier = base.find("Threshold") != string::npos;
  isQuiet = base.find("Quiet") != string::npos;
  hip = base.find("Turn") != string::npos;
  flight = base.find("-far") == string::npos;
  blendMode = base.find("Square") != string::npos  ? 3
              : base.find("Lotus") != string::npos ? 2
              : base.find("Vault") != string::npos ? 1
                                                   : 0;
  if (stage == 1)
    key = {-.51f, -1.f, .461f};
  if (stage == 2)
    key = {-.72f, -.8f, .53f};
  auto file = fopen((base + ".geo").c_str(), "rb");
  assert(file);
  Face f;
  while (fread(&f, sizeof f, 1, file))
    F.push_back(f);
  fclose(file);
  bristles();
  art[0].load("Monsoon", 1000, 1400);
  art[1].load("Tendril", 1200, 200);
  art[2].load("Wheel", 1000, 1000);
  art[3].load("Current", 1000, 1000);
  sky[0].build(key, 3072);
  for (int j = 1; j <= 12; j++) {
    float a = j * 2.4f, h = .037f + j * .077f, t = sqrtf(1 - h * h);
    sky[j].build({t * cosf(a), t * sinf(a), h}, 896);
  }
  vector<int> order(F.size());
  iota(order.begin(), order.end(), 0);
  vector<Tile> T(F.size());
  int pad = size >= 2048 ? 3 : 2;
  float rate = 220;
  for (; rate > 1; rate *= .96f) {
    for (int i : order) {
      auto &a = F[i];
      float w = max((a.a - a.b).len(), (a.c - a.d).len()),
            h = max((a.a - a.d).len(), (a.c - a.b).len());
      float k = rate * a.rate;
      if (a.k == 21)
        k = max(k, rate * 4.2f);
      if (a.k == 22 || a.k == 23)
        k = max(k, rate * 4.65f);
      if (a.k == 20)
        k = max(k, rate * 6.55f);
      T[i] = {0, 0, max(3, int(w * k + .5f)), max(3, int(h * k + .5f))};
      if (k == 0 || min(w, h) < .029f || w * h * k * k < 28)
        T[i].h = 0;
    }
    stable_sort(order.begin(), order.end(),
                [&](int a, int b) { return T[a].h > T[b].h; });
    int x = 0, y = 14, next = 0;
    for (int i : order) {
      auto &t = T[i];
      if (!t.h)
        continue;
      if (x + 2 * pad + t.w > size) {
        x = 0;
        y = next;
      }
      if (t.w + 2 * pad > size) {
        next = size + 1;
        break;
      }
      t.x = x + pad;
      t.y = y + pad;
      x += t.w + pad * 2;
      next = max(next, y + t.h + pad * 2);
    }
    if (next <= size)
      break;
  }
  printf("%s : %zu faces, %.1f texels/m\n", base.c_str(), F.size(), rate);
  assert(rate > 1);
  vector<B> atlas(3 * size * size, 255);
  file = fopen((base + ".uv").c_str(), "wb");
  for (int i = 0; i < F.size(); i++) {
    auto t = T[i];
    auto a = F[i];
    Patch patch(a, i + 782);
    V tint{255, 255, 255};
    if (!t.h) {
      tint = patch.col(.5f, .5f);
      t = {5, 5, 1, 1};
    } else {
      auto pixel = [&](int x, int y) {
        return &atlas[3 * ((t.y + y) * size + t.x + x)];
      };
      for (int j = 0; j < t.h; j++) {
        for (int k = 0; k < t.w; k++) {
          // Integrate the canopy, pen and scattered light within each
          // footprint, keeping the brush plate independent of the light.
          V c{0, 0, 0};
          if (flight && a.k != 30) {
            for (auto d : {V{.125f, .625f, 0}, V{.375f, .125f, 0},
                           V{.625f, .875f, 0}, V{.875f, .375f, 0}})
              c = c + patch.col((k + d.x) / t.w, (j + d.y) / t.h) * .25f;
          } else
            c = patch.col((k + .5f) / t.w, (j + .5f) / t.h);
          auto dest = pixel(k, j);
          int r = 0;
          for (float u : {c.x, c.y, c.z})
            dest[r++] = B(255 * sat(u / 255.f) + .5f);
        }
      }
      for (int j = -pad; j < t.h + pad; j++)
        for (int k = -pad; k < t.w + pad; k++) {
          if (j >= 0 && k >= 0 && j < t.h && k < t.w)
            continue;
          copy_n(pixel(clamp(k, 0, t.w - 1), clamp(j, 0, t.h - 1)), 3,
                 pixel(k, j));
        }
    }
    float uv[] = {float(t.x + .45f) / size,
                  1 - (t.y + .45f) / size,
                  float(t.x + t.w - .45f) / size,
                  1 - (t.y + t.h - .45f) / size,
                  tint.x,
                  tint.y,
                  tint.z};
    fwrite(uv, 4, 7, file);
  }
  fclose(file);
  file = fopen((base + ".rgb").c_str(), "wb");
  fwrite(atlas.data(), 1, atlas.size(), file);
  fclose(file);
}
