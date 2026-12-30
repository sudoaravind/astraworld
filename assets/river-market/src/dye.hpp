// Shade in artist's sRGB space. The upper half of the atlas remains reusable.
// Its slightly lifted values leave headroom for cool bounced light on warm materials.
constexpr int S = 36, GW = 180 * S, GH = 90 * S;
vector<unsigned char> canopy(GW *GH);
V mix(V a, V b, float f) { return a + (b - a) * f; }
V lift(V p) { return V{41, 50, 58} + p * V{.84f, .804f, .772f}; }
float aperture(float x, float y) {
    const int i = int((x + 90) * S), j = int((y + 60) * S);
    if (i < 1 || j < 1 || i >= GW - 1 || j >= GH - 1)
        return 0;
    auto p = canopy.data() + j * GW + i;
    return (.52f * p[0] + .12f * (p[-1] + p[1] + p[-GW] + p[GW])) * (1 / 255.f);
}
float brush(float u, float v) {
    // Sample the scumbles of the lime plate in the direction of the river.
    int a = int(u + 65536) & 1023, b = int(v + 65536) & 1023;
    return (get(2048 + a, b).y - 209) * .0105f;
}
V illuminate(const Sample &s, const Face &f, V src) {
    const V p = s.p, n = s.n;
    const float x = p.x, y = p.y, z = p.z, A = sat(s.sky);
    const bool roof = f.a[0].u < 1024 && f.a[0].v < 1024;
    const bool timber = f.a[0].u >= 1024 && f.a[0].u < 2048 && f.a[0].v < 1024;
    const bool ground = f.flag == 3, linen = f.flag == 2;
    const bool deck = timber && n.z > .95f && y > -6.f && z < 1.37f;
    const float W = brush(84 * x - 13 * z, 141 * y + 42 * x - 120 * z);
    const float K = brush(29 * x, 39 * y + 13 * x + 57 * z);
    const float multi = .62f * W + .38f * K;
    const float U = x - light.x * z + .074f * W, T = y - light.y * z + .071f * K;
    float gap = aperture(U, T);
    if (!f.w && !linen)
        gap = .54f * gap + .115f * (aperture(U + .17f, T) + aperture(U - .17f, T) + aperture(U, T - .17f) +
                                    aperture(U, T + .17f));
    if (x > -26.8f && x < -22.f && y > .13f && y < 2.18f) {
        float slit = sat(1.36f - fabsf(y - 1.02f + .38f * (x + 24.36f) - .084f * W) * 3.31f);
        gap = max(gap, slit * sat(2.38f - fabsf(x + 24.34f)));
    }
    const float angle = n.dot(light.unit());
    float sun = s.sun * sat(2 + 12 * angle) * (.5f + .64f * sqrtf(sat(angle))) * (.032f + .968f * gap);
    const float facing = .79f + .21f * n.z;
    const float open = (.095f + .905f * A) * facing;
    const float river = sat(.72f + .049f * y) * sat(1.3f - .23f * z) * sat(1 - n.z * .8f);
    V local = src * f.tint;
    if (ground) {
        local = V{187, 161, 118} * (.98f + multi * .49f);
        local = mix(local, V{101, 119, 78}, sat((fabsf(x + 15) * .02f - 1.02f) + K * .6f));
    }
    // Granite and planks at the water's edge carry a streak of reflected turquoise.
    float wet = sat((1.24f - z) * 1.11f);
    if (deck)
        local = mix(local, V{145, 119, 91} * (1 + W * .38f), .39f);
    if (roof) {
        float moss = sat((K - 0.16f) * 2.4f + W * .68f + .16f * sinf(x * .63f + y * .31f) - .16f);
        local = mix(local, V{112, 114, 69}, moss * .65f);
        local = local * (.94f + multi * .39f);
    }
    float luma = .37f * local.x + .48f * local.y + .15f * local.z;
    V shade = local * V{.275f, .332f, .394f} * (open + .052f);
    shade = shade + V{5, 13, 21} * (.66f + .32f * A) + V{.019f, .093f, .13f} * luma * (.61f + .39f * A);
    shade = shade +
            V{2, 16, 15} * (river * (.49f + .51f * sin(.51f * x + z * .84f - 1.37f * y) + .48f * multi));
    shade = shade * (.95f + .19f * multi);
    if (ground)
        shade = shade * V{.82f, 1, 1.05f};
    if (roof)
        shade = shade + V{23, 4, 1} * (.65f + .53f * K);
    if (timber && !deck)
        shade = shade * V{.93f, .94f, .99f};
    if (linen) {
        // Back-lit fibres on the ridge, reflected green beneath the hem.
        float fold = sat(.58f + .36f * sinf(x * 6.7f + y * .59f) + .31f * n.x);
        shade = shade + local * V{.166f, .112f, .073f} * (.54f + fold * .69f + multi * .38f);
    }
    V sunlit = local * V{1.13f, 1.015f, .79f} + V{23, 15, 6};
    if (linen)
        sunlit = sunlit * V{1.1f, 1.035f, .91f};
    if (roof) {
        sunlit = mix(local * V{1.03f, 1.05f, .88f}, V{212, 148, 99}, .15f);
        sun *= .84f;
    }
    if (linen)
        sunlit = mix(sunlit, V{201, 146, 90}, .28f);
    if (z > 4.13f && !roof)
        sunlit = mix(sunlit, V{156, 97, 68}, .26f) * .91f;
    if (ground)
        sunlit = sunlit + V{13, 16, 20};
    V tone = mix(shade, sunlit, sat(sun * (1 + .25f * multi)));
    // Warm fill in the side of a lit pocket.
    tone = tone + V{10, 7, 2} * (gap * sat(.18f + .82f * A));
    if (z > 1.08f && z < 1.91f && n.z < .66f)
        tone = tone * (.55f + .45f * sat((z - 1.15f) * 1.68f));
    if (f.flag == 1) {
        tone = mix(tone, V{11, 66, 66} * (.94f + multi * .49f), wet * .75f);
        float band = sat(.84f - abs(z - .27f + .11f * K) * 3.51f - .29f * W);
        tone = mix(tone, V{24, 68, 49} * (1.0f + W * .48f), band * .57f);
        float sparkle = sat(.4f * sinf(35 * z + sin(3 * x) + cos(5 * y) + K) + .71f * W + .079f) * wet;
        tone = tone + V{41, 63, 45} * sparkle;
    }
    if (ground && z < 1.18f)
        tone = V{20, 48, 48} * (.82f + .15f * gap + .28f * z);
    // The first shaft on the painted panel catches the egret's wing.
    if (abs(x + 23.2f) < .33f && y < -22.5f && y > -26.52f && (f.flag == 4 || f.w > 0) && z > 2.03f &&
        z < 4.13f) {
        float falloff = sat(1.65f - abs(z - 3.19f + .78f * (y + 24.55f) + .053f * W) * 4.23f);
        tone =
            tone + local * V{.76f, .58f, .26f} * falloff * sat((z - 2.02f) * 5) * sat((4.12f - z) * 3.f);
    }
    if (f.flag == 6)
        tone = mix(tone, local, .48f) + V{1, 7, 11};
    if (f.flag == 7)
        tone = mix(tone, local, .71f) + V{21, 12, 9};
    if (f.flag == 9)
        tone = mix(tone, local, .13f);
    if (f.flag == 8)
        tone = mix(tone, local, .24f);
    if (f.flag == 5) {
        float raking = sat(1.14f - (y + 11.89f) * 1.8f - (x + 21.4f) * .52f + z * .4f - 1.08f);
        tone = tone + local * V{.29f, .22f, .131f};
        if (x > -22.9f && x < -19.91f && y < -11.05f && y > -12.44f)
            tone = tone + local * V{.47f, .39f, .22f} * raking;
    }
    if (f.flag == 4)
        tone = tone + local * V{.39f, .273f, .149f};
    float lx = x + 24.65f - .07f * (y + 23.7f), ly = y + 23.35f + .07f * (x + 24.65f);
    if (fabsf(lx) < 3.2f && fabsf(ly) < 5.3f) {
        float a = fabsf(lx) - 1.24f, b = fabsf(ly) - 3.9f, c = z - 3.63f;
        float lamp = 1 / (1 + 5.5f * (a * a + b * b + c * c));
        tone = tone + V{219, 98, 15} * lamp;
    }
    if (!f.w) {
        V base = lift(src);
        return {sat(tone.x / base.x), sat(tone.y / base.y), sat(tone.z / base.z)};
    }
    return tone;
}
