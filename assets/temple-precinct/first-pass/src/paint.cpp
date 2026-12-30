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
    float i = X * .52f + ox, j = Y * .6f / scale + oy;
    float dab = pull(i, j) * .98f + pull(i * 2.15f, j * 2.15f) * .26f +
                pull(i * 4.33f, j * 4.33f) * .083f;
    float plane = noise(i * 2.4f, j * 3.6f) - .5f,
          cloud = noise(p.x * .67f + p.z * .66f, p.y * .73f + p.z * .32f);
    float sh = 0;
    V origin = p + n * .012f;
    if (exposure > .006f || k == 30) {
      float bias = .006f / max(.19f, exposure);
      V o = origin + dir * (dab * .008f);
      sh = .36f * sky[0].mask(o, bias);
      for (auto v : {sky[0].v, sky[0].u})
        sh += .16f * (sky[0].mask(o + v * .008f, bias) +
                      sky[0].mask(o - v * .008f, bias));
    }
    float ao = 0;
    for (int l = 1; l < 13; l++) {
      float a = n.dot(sky[l].l);
      if (a > .001f)
        ao += a * sky[l].mask(p + n * .026f, .016f / max(a, .23f));
    }
    ao /= max(.1f, ambient);
    if (k == 30) {
      float dist = sqrtf(p.x * p.x + p.y * p.y);
      float open = smooth(5, 14.8f, dist);
      V c = mix(rgb(0x10212c), rgb(0x698783), .24f * ao + .76f * sh);
      return mix(c * (1 + .10f * dab + .13f * plane), rgb(0x98b6b2), open);
    }
    float dark = smooth(.02f, 1, ao);
    float mottled =
        noise((p.x + 2.18f * p.z) * .52f, (p.y + 1.56f * p.z) * .49f) * .7f +
        .30f * cloud + .042f * dab;
    float breaklight = .25f + .75f * smooth(.25f, .56f, mottled);
    float diag = p.x + p.y * .43f + p.z * 2.59f;
    if (groupMode == 1) {
      float d = p.x - .52f * p.y + .021f * dab;
      float shaft = max(smooth(1.55f, .85f, fabsf(d + .54f)),
                        smooth(1.12f, .38f, fabsf(d - 5.4f)));
      shaft = max(shaft, smooth(1.58f, .73f, fabsf(d + 5.4f)));
      float foliage =
          smooth(.27f, .54f,
                 noise(p.x * .94f + p.z * .85f, p.y * 1.08f + p.z * 1.69f) +
                     .08f * dab);
      float canopy = max(shaft, foliage * .46f);
      float wind = smooth(3.8f, 4.27f, p.z);
      breaklight *= .086f + .914f * max(canopy, wind * .96f);
      if (k == 20) {
        float patch =
            smooth(.51f, .14f, fabsf(p.x + .96f * p.z - .038f * dab - .25f));
        sh = max(.04f, .96f * patch);
        breaklight = .87f;
      }
    } else {
      float level = smooth(-.8f, 3.21f, diag + .38f * dab);
      float west = smooth(.23f, -.84f, p.x + .31f * p.y + 1.32f + .07f * dab);
      float leaves =
          smooth(.45f, .66f,
                 noise(p.x * 1.294f + p.z * 2.18f, p.y * 1.58f + p.z * .947f) +
                     .056f * dab);
      breaklight *= .081f + .919f * max(level, max(west * .83f, leaves * .77f));
    }
    float sun = sh * smooth(.006f, .15f, exposure) * breaklight;
    float up = sat(n.z), water = max(0.f, -n.y),
          height = smooth(-.25f, 1.2f, p.z);
    float drift = .151f * plane + .16f * dab + .13f * (cloud - .5f);
    if (k == 0 || k == 1 || k == 2 || k == 8 || k == 18 || k == 26 || k == 29) {
      cold = cold * V{.82f, .89f, .97f};
      light = light * V{.96f, .903f, .88f};
      if (blendMode == 3)
        light = light * V{1.014f, .89f, .83f};
      if (blendMode == 1)
        light = light * V{.91f, .981f, 1.03f};
    }
    if (k == 4)
      light = light * V{.83f, .78f, .82f};
    V low = cold * (.39f + .72f * dark + .11f * height + .12f * up + drift);
    low = low +
          V{2, 15, 21} * (water * (1 - dark * .64f) * (.35f + .65f * height));
    low =
        low + V{19, 7, 2} * (smooth(.08f, .65f, p.z) * smooth(2.9f, .65f, p.z) *
                             (.42f + water * .62f) * (.4f + cloud));
    V hi = light * (.748f + .334f * exposure + .124f * up + drift) +
           V{7, 20, 28} * (plane * .78f + dab * .85f);
    V c = mix(low, hi, sun);
    float edge = min(min(x, 1 - x) * w, min(y, 1 - y) * h);
    float worn = smooth(.014f, .003f, edge + .003f * dab);
    if (k == 6 || k == 11) {
      float spec = powf(sat(n.dot(V{-.46f, -.56f, .69f})), 8);
      c = c + V{89, 76, 41} * ((.15f + sh) * spec + .14f * dark);
    }
    if (k == 4) { // overlapping tile courses on pitched pans
      float t = y * h / .374f + .041f * ox + .008f * dab;
      t -= floorf(t);
      c = c * (.88f + .073f * x + .042f * up - .36f * smooth(.83f, 1, t) +
               .26f * smooth(.063f, 0, t));
    }
    if (k >= 20 && k <= 23) {
      float u = x;
      if (k == 21) {
        u *= max(1.f, roundf(w / (h * 6)));
        u -= floorf(u);
      }
      V image = art[k - 20].at(u, y);
      float wear = noise(i * 18, j * 19) * .31f + noise(i * 4, j * 3) * .57f +
                   dab * .23f;
      float grit = smooth(.69f, .86f, wear);
      V patina = mix(image, rgb(0xdea578), grit * .59f);
      float glint = (k == 20 ? .11f : .045f);
      c = patina * (.24f + .34f * dark + glint + .55f * sun + drift) +
          V{1, 6, 10} * (1 - sun);
    } else if (k != 13 && k != 14 && k != 19) {
      float seam = smooth(.004f, .0003f, edge);
      float gleam = smooth(.44f, .81f, noise(i * 7, j * 6) + dab * .24f);
      c = c * (1 - .19f * seam) +
          V{47, 36, 18} * (worn * gleam * (.3f + sun + .21f * dark));
    }
    if (k == 18 || k == 0 || k == 8 || k == 26 || k == 27) {
      float moss = smooth(.03f, -.32f, p.z - .45f + plane * .4f + .14f * dab);
      c = mix(c, mix(rgb(0x1d3832), rgb(0x98a349), sun), moss * .56f);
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
  V key{-.94f, -.52f, .48f};
  groupMode = stage;
  blendMode = base.find("Square") != string::npos  ? 3
              : base.find("Lotus") != string::npos ? 2
              : base.find("Vault") != string::npos ? 1
                                                   : 0;
  if (stage == 1)
    key = {-.52f, -1.f, .53f};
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
    } else
      for (int j = -pad; j < t.h + pad; j++) {
        for (int k = -pad; k < t.w + pad; k++) {
          V c = patch.col((clamp(k, 0, t.w - 1) + .5f) / t.w,
                          (clamp(j, 0, t.h - 1) + .5f) / t.h);
          auto dest = &atlas[((t.y + j) * size + t.x + k) * 3];
          int r = 0;
          for (float u : {c.x, c.y, c.z})
            dest[r++] = B(255 * sat(u / 255.f) + .5f);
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
