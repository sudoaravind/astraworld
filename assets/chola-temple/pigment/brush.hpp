// Split hog-bristle and round-point marks, in metres. The inner rim of a
// stroke takes more pigment. The two side hairs sometimes outlive the point.
namespace ink {
constexpr int dim = 2048;
vector<float> plate;
float &at(int x, int y) { return plate[(y & (dim - 1)) * dim + (x & (dim - 1))]; }
void pull(float x, float y, float len, float half, float slope, float rise, float value, float opacity,
          float hook) {
    const float shear = hook * .067f;
    for (int i = int(x - .24f * len); i <= x + 1.2f * len; i++) {
        float t = (i - x) / len;
        float y0 = y + slope * t * len + rise * 4 * t * (1 - t);
        float width = half * (.68f + .31f * sine(t * 4 + .41f) + .054f * hook * sine(t * 10.8f));
        for (int j = int(y0 - width - 1); j < y0 + width + 1; j++) {
            float h = (j - y0) / max(1.f, width);
            float start = .034f * sq(h) + shear * h;
            float end = 1 - .235f * fabsf(h - .23f * hook) + .06f * sine(h * 6 + hook);
            float dry = sq(ramp(.075f, .01f, fabsf(h + .39f)));
            end += .105f * band(h - .428f, .056f, .035f) - .174f * dry;
            float a =
                ramp(start - .8f / len, start + .85f / len, t) * ramp(end + .6f / len, end - .9f / len, t);
            a *= ramp(width + .53f, width - .52f, fabsf(j - y0));
            float f = 1 + .18f * band(h + .68f, .092f, .064f) - .17f * dry;
            auto &dest = at(i, j);
            dest += (value * f - dest) * a * opacity;
        }
    }
}
void prepare() {
    plate.assign(dim * dim, 0);
    unsigned seed = 51495;
    auto r = [&]() { return rand1(++seed); };
    // Each cluster inherits a single wrist angle. Short companion accents
    // grow from the main mark, leaving quiet passages between the groups.
    for (int layer = 0; layer < 4; layer++) {
        int count[] = {190, 370, 640, 850};
        float length[] = {357, 157, 82, 37}, load[] = {.74f, .84f, .78f, .52f};
        for (int i = 0; i < count[layer]; i++) {
            float x = r() * dim, y = r() * dim, d = length[layer] * (.5f + r() * .97f),
                  w = d * (.046f + .092f * r());
            float dir = (r() - .52f) * .256f + .085f * sine(y * .008f);
            float slope = (r() > .91f ? .31f : 0.f) + dir, k = r() * 2 - 1;
            float v = (.24f + .76f * r()) * (r() > .51f ? -1 : 1);
            pull(x, y, d, w, slope, w * k * .42f, v, load[layer], k);
            if (r() < .74f) {
                float shift = (.06f + r() * .48f) * d;
                float side = r() > .5f ? 1 : -1;
                pull(x + shift, y + side * w * 1.03f + shift * slope, d * (.22f + r() * .62f),
                     max(.74f, w * (r() * .28f + .055f)), slope + k * .04f, w * k * .24f, v * 1.05f,
                     load[layer] * .88f, -k);
                if (r() < .32f)
                    pull(x + shift * .75f, y + side * w * 1.32f + shift * .75f * slope, d * .34f,
                         w * .082f + .43f, slope, w * k * .09f, v, .73f, k);
            }
        }
    }
}
float sample(float u, float v) {
    float x = u * dim, y = v * dim;
    int i = int(floorf(x)), j = int(floorf(y));
    float f = x - i, g = y - j;
    return (1 - g) * ((1 - f) * at(i, j) + f * at(i + 1, j)) +
           g * ((1 - f) * at(i, j + 1) + f * at(i + 1, j + 1));
}
float stone(float u, float v) {
    return .78f * sample(u, v) + .18f * sample(1.94f * u + .7f, 2.1f * v - .21f * u) +
           .16f * sample(.41f * u + .4f, .34f * v + .31f);
}
V rock(float u, float v) {
    float m = stone(u, v);
    return hex(0xfcfeff) * (.876f + .186f * m) + V{15, -1, -9} * m;
}
V bull(float u, float v) {
    // Follow the hump, cheekbone and the curl of the muzzle in the carved
    // bull's longitudinal UV drawing. Leave the polished brow nearly clear.
    float sweep = .026f * sine(11 * u + .37f) + .017f * sine(16 * u - 4 * v);
    float mask = ramp(.33f, .21f, u) * ramp(.44f, .65f, v);
    float jaw = .103f * sq((u - .238f) * 5.85f);
    float direction = v + sweep * (1 - mask) - jaw * mask;
    float a = sample(u * 1.75f, direction * 1.48f + .4f),
          b = sample(3 * u + v * .11f, direction * 3.0f + .28f);
    float m = (a * .75f + b * .29f);
    float glint = ramp(.44f, .76f, a + .3f * b) * ramp(.18f, .92f, v);
    V tone = V{222, 227, 228} * (1 + m * .154f) + V{13, -2, -9} * m;
    return mix(tone, hex(0xfff4d1), glint * .75f);
}
V recess(float u, float v) {
    // A narrow arc of red lime behind each head, nested bands of points
    // drawn radially in the upper part of the niche. Keep the rest quiet.
    float dry = sample(u * .82f, v * 1.89f);
    float sweep = sample(v * 1.28f, u * .59f);
    float x = u - .5f + .002f * dry, y = (v - .242f) * 2.23f + .0023f * sweep;
    float angle = atan2f(y, x), radius = sqrtf(x * x + y * y);
    float point = cosf(20 * angle + .01f * sweep);
    float transition = radius - .372f;
    V stone = mix(hex(0x0b1820), hex(0x542322), ramp(.49f, .31f, radius));
    float fret = ramp(.05f, .043f, fabsf(transition) + .046f * (1 - point));
    float line = band(radius - .297f, .0035f, .0016f) + band(radius - .458f, .004f, .0018f);
    float ring = band(radius - .436f, .006f, .0026f) * ramp(.80f, .94f, cosf(56 * angle));
    V ornament = mix(hex(0x9b5028), hex(0xffc86d), .52f - .26f * sine(5 * angle) + .31f * dry);
    stone = mix(stone, ornament, .86f * fret + .72f * line + ring);
    float border = min(min(u, 1 - u), min(v, 1 - v) * 2.23f);
    stone = mix(stone, hex(0xab542f), .41f * band(border - .059f - .003f * dry, .004f, .003f));
    return stone * (.85f + .21f * dry + .14f * sweep);
}
V brass(float u, float h) {
    float angle = u * 6.28318531f;
    float turn = sample(2 * u, h * .84f + .018f * sine(6 * angle));
    float stem = sample(h * .83f, u * 2.11f + .36f);
    float flare = sample(u * 5.2f, h * 2.27f);
    float vertical = band(h - .716f, .171f, .019f) + band(h - 1.093f, .118f, .012f);
    float stroke = turn * (1 - vertical) + stem * vertical;
    float rim = 0;
    for (float y :
         {.061f, .108f, .197f, .241f, .424f, .531f, .882f, .932f, .971f, 1.35f, 1.392f, 1.443f, 1.546f}) {
        float t = h - y + .0022f * turn;
        rim += band(t, .0027f, .0017f) - .58f * band(t + .008f, .003f, .001f);
    }
    float cuts = 0;
    for (float y : {.149f, 1.314f}) {
        float blade = cosf(angle * 28);
        float dist = fabsf(h - y + .003f * flare) + .047f * (1 - blade);
        cuts += band(dist, .029f, .0025f) - .75f * band(dist, .021f, .002f);
    }
    float highlight = .29f * stroke + .105f * flare + .77f * rim + .59f * cuts;
    V under = mix(hex(0x806257), hex(0xede2d5), ramp(-.65f, .15f, highlight));
    return mix(under, hex(0xfff9c8), ramp(.21f, .66f, highlight));
}
V almond(float x, float y) {
    // Warm reflection on the inner cut and a fine, broken lower crescent.
    float a = x + .017f, b = y - .022f;
    float rad = sqrtf(a * a + .72f * b * b);
    float dab = sample(a * 2, b * 3);
    float lower = b + .057f - 3.1f * sq(a);
    V stone = mix(hex(0x10212a), hex(0x9e8465), ramp(.32f, -.12f, x + 4 * y + dab * .021f));
    V pool = mix(hex(0x0b191b), hex(0x554232), ramp(.035f, -.074f, b + dab * .018f));
    V col = mix(pool, stone, ramp(.077f, .086f, rad + .002f * dab));
    col = mix(col, hex(0xc59047), band(lower, .003f, .002f) * ramp(-.016f, -.056f, b) * (.72f + dab * .35f));
    float flash = band(b - .013f - .45f * a, .006f, .0022f) * band(a + .031f, .017f, .005f);
    col = mix(col, hex(0xf8ce7a),
              flash * .89f +
                  band(b - .014f - .41f * a, .0025f, .0012f) * band(a + .005f, .008f, .003f) * .72f);
    return col * (1 + .09f * dab);
}
vector<Pixel> motif;
constexpr int MW = 1024, MH = 1925;
V danceSample(float u, float v, int k) {
    // Draw the second dancer looking back across the aisle. Change the dye
    // of the silk and the colour of the plaster under the drawing.
    if (k == 35)
        u = 1 - u;
    float a = sample(u * .61f + .47f, v * 1.31f - .21f * u);
    float b = sample(1.82f * v + .26f * u, u * .91f);
    float dry = sample(u * 3.77f, v * 7.4f);
    // The displacement is continuous. Rounding it to a source pixel
    // left a staircase along the drawn eyelids and gold jewellery.
    float x = clamp((u + .0018f * a + .00054f * dry) * MW - .5f, 0.f, float(MW - 1));
    float y = clamp((v + .00067f * b + .00022f * dry) * MH - .5f, 0.f, float(MH - 1));
    int left = int(x), right = min(MW - 1, left + 1);
    auto row = [&](int j) {
        return mix(motif[j * MW + left].rgb(), motif[j * MW + right].rgb(), x - left);
    };
    V c = mix(row(int(y)), row(min(MH - 1, int(y) + 1)), y - int(y));
    if (k == 35) {
        float blue = ramp(2, 29, c.y - c.x);
        float red = ramp(40, 74, c.x - c.y) * ramp(102, 67, c.y);
        c = mix(c, V{c.x + 100, c.y * .64f, c.z * .40f}, blue);
        c = mix(c, V{c.x * 1.28f, c.y * 1.85f, c.z * 1.63f}, red);
    }
    // Lime breaks through the dry paint along short, connected passages.
    float age = .58f * a + .28f * b + .29f * dry;
    float lift = ramp(.32f, .72f, age) * .39f;
    float edge = max(fabsf(2 * u - 1), fabsf(2 * v - 1));
    V stone = mix(hex(0x9a5d38), hex(0xebb577), .41f + .6f * a);
    float pressure = .91f + .29f * age - .16f * ramp(.77f, 1, edge + .047f * a);
    return mix(c * pressure, stone, lift + .063f);
}
// Four rotated subpixel samples preserve fine curves through the paint bake.
V dance(float u, float v, int k) {
    constexpr float dx = .125f / MW, dy = .125f / MH;
    return (danceSample(u - 3*dx, v - dy, k) + danceSample(u + dx, v - 3*dy, k) +
            danceSample(u + 3*dx, v + dy, k) + danceSample(u - dx, v + 3*dy, k)) * .25f;
}
} // namespace ink
