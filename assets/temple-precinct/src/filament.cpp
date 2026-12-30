// A loopable plate for a loaded flat brush, a split liner and flecks of
// exposed ground. Authored in brush space, separate from the light bake.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
constexpr int N = 1024;
unsigned seed = 90327;
float roll() {
  seed = seed * 1664525u + 1013904223u;
  return (seed >> 8) * (1.f / 16777216);
}
float sat(float x) { return min(1.f, max(0.f, x)); }
float flat(float a, float b, float x) {
  float t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
vector<array<float, 3>> plate(N *N);
void stroke(float x, float y, float l, float w, float rise, float bend,
            int chan, float strength, float wet) {
  const float start = .26f * (roll() - .5f), tip = .32f * (roll() - .5f);
  const float split = roll() * 1.48f - .74f, phase = roll() * 6.28f;
  const float rake = .5f + roll() * .34f;
  // Keep the split stable throughout one mark. The filaments
  // leave the paint at slightly different lengths.
  float tooth[49], pull[49];
  for (int i = 0; i < 49; i++) {
    tooth[i] = (roll() - .53f) * .16f;
    pull[i] = .51f + roll() * .60f;
  }
  for (int a = 0; a < l; a++) {
    float t = a / l;
    float c = y + rise * t + 4 * t * (1 - t) * bend;
    float breadth =
        w * (.62f + .34f * flat(0, .21f, t) - .29f * flat(.37f, .98f, t) +
             .037f * sin(18 * t + phase) + .062f * cos(7 * t - phase));
    for (int j = int(c - breadth - 1); j < c + breadth + 2; j++) {
      const float h = (j + .5f - c) / breadth;
      if (abs(h) >= 1)
        continue;
      const float i = (h + 1) * 24;
      const int m = (int)i;
      const float detail =
          tooth[m] + (tooth[m + 1] - tooth[m]) * flat(.2f, .7f, i - m);
      float in = .11f + start * h + .041f * sin(6 * h + phase) + detail * .51f;
      float out =
          .85f + tip * h + detail + .049f * cos(11 * h + phase) - .101f * h * h;
      float width = 1.11f / l;
      float alpha =
          flat(in - width, in + width, t) * flat(out + width, out - width, t);
      alpha *= flat(1.f, max(.44f, 1 - 1.21f / breadth), abs(h));
      float gap =
          flat(.074f, .01f, abs(h - split + .038f * sin(7 * t + phase)));
      alpha *= 1 - gap * rake;
      float bristle = pull[m] + (pull[m + 1] - pull[m]) * (i - m);
      float pigment = strength * (.28f + .69f * bristle + .14f * (h < -.73f) -
                                  .11f * (h > .63f));
      auto &v = plate[(j & (N - 1)) * N + ((int(x) + a) & (N - 1))][chan];
      v += sat(alpha * wet) * (pigment - v);
    }
  }
}
int main() {
  for (int c = 0; c < 3; c++) {
    for (int layer = 0; layer < 3; layer++) {
      int strokes[] = {114, 431, 250};
      float length[] = {262, 125, 60}, radius[] = {36, 5.8f, 7.1f};
      for (int s = 0; s < (strokes[c] << layer); s++) {
        float x = roll() * N, y = roll() * N,
              t = (.39f + .79f * roll()) / (1 + .82f * layer);
        float l = length[c] * t, w = radius[c] * t * (roll() * .9f + .64f);
        float slant = l * (roll() - .52f) *
                      (c == 1   ? .18f
                       : c == 0 ? .49f
                                : .94f);
        float bend = w * (roll() - .5f) * .84f;
        float st = (roll() - .5f) * 1.72f;
        float wet = .52f + .43f * roll();
        stroke(x, y, l, w, slant, bend, c, st, wet);
        if (roll() < .82f) {
          float a = .1f + roll() * .39f;
          stroke(x + l * a, y + slant * a + w * (roll() > .5f ? .95f : -.95f),
                 l * .71f, max(.81f, w * .17f), .71f * slant, bend * .49f, c,
                 st * 1.3f, wet);
        }
      }
    }
  }
  vector<unsigned char> rgb;
  for (int c = 0; c < 3; c++) {
    double avg = 0;
    for (auto &v : plate)
      avg += v[c] / (N * N);
    for (auto &v : plate)
      v[c] -= avg;
  }
  for (auto &v : plate)
    for (auto ch : v)
      rgb.push_back(255 * sat(.5f + .47f * ch) + .5f);
  fwrite(rgb.data(), 1, rgb.size(), stdout);
}
