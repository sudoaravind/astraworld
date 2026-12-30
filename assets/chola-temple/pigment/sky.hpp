// Cylindrical sky. The sliding, nearly horizontal scumbles break up the cloud banks.
float grain(float x, float y) {
    int i = int(floorf(x)), j = int(floorf(y));
    auto dot = [&](int u, int v) { return rand1(unsigned(u) * 2246822519u + unsigned(v) * 73531u); };
    float t = curve(x - i), s = curve(y - j);
    return (dot(i, j) * (1 - t) + dot(i + 1, j) * t) * (1 - s) +
           (dot(i, j + 1) * (1 - t) + dot(i + 1, j + 1) * t) * s;
}
void sky() {
    constexpr int w = 8192, h = 2048;
    vector<Pixel> canvas(w * h);
    par(h, [&](int j) {
        for (int i = 0; i < w; i++) {
            float u = float(i) / w, r = (1.f - float(j) / h) * 1.36f - .22f;
            float x = cosf(u * 6.2831853f), y = sinf(u * 6.2831853f);
            float direction = max(0.f, -x * .616f - y * .788f);
            float focus = expf(-1.53f * (1 - direction) - 3.f * sq(r - .14f));
            float flare = expf(-11 * (1 - direction) - 12 * sq(r - .32f));
            float X = (x - y * .63f) * 14, Y = r * 25 - 5 * x;
            if (y < 0.f)
                X += 5.5f * (1.f + x) * (-y);
            float d = brush(X * 1.6f, Y * 3.7f);
            float q = brush(X * .33f, Y * .55f);
            float noise = .48f * grain(X * .57f, Y * .35f) + .21f * grain(X, Y) +
                          .14f * grain(X * 2.7f, Y * 3.3f) + .103f * grain(X * 6.6f, Y * 7.1f) +
                          .066f * grain(X * 9, Y * 19);
            float clouds = noise + .032f * d + .049f * q + .053f * sine(X * .7f + Y * .9f);
            V blue = mix(hex(0xffe3a8), hex(0x86d3d5), ramp(-.12f, .31f, r));
            blue = mix(blue, hex(0x307aa0), ramp(.21f, .90f, r));
            blue = mix(blue, hex(0xffefb2), .26f * focus);
            V pearl = mix(hex(0xe1e8d8), hex(0xffdfb0), .9f * focus);
            V deep = mix(hex(0x75a6b9), hex(0xe8c3a3), focus * .89f);
            V body = mix(pearl, deep, ramp(.53f, .7f, clouds));
            float cover = ramp(.48f, .64f, clouds) * ramp(.06f, .25f, r);
            float silver = ramp(.51f, .62f, clouds) * ramp(.66f, .61f, clouds) * .69f;
            V col = mix(blue, body, cover * .85f + silver * .53f);
            col = mix(col, hex(0xfffbe2), flare * .97f);
            col = mix(col, hex(0xfffdf1), ramp(.7f, .95f, flare));
            canvas[w * j + i].put(col * (1.f + (d * .019f + .025f * q) * (1 - flare * .9f)));
        }
    });
    auto file = fopen("monsoon.raw", "wb");
    fwrite(canvas.data(), sizeof(Pixel), canvas.size(), file);
    fclose(file);
}
