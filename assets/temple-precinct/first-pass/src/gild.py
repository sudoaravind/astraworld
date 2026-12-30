"""Drawing originals for plaster, brass repoussé, lost-wax roundels and cut borders."""

from math import *
from pathlib import Path
import random

random.seed(193)
out = Path("art")


def start(w=1000, h=1000, bg="792526"):
    global page
    page = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="100%" height="100%" fill="#{bg}"/><g stroke-linecap="round" stroke-linejoin="round">'
    ]


def finish(name):
    (out / f"{name}.svg").write_text("\n".join(page + ["</g></svg>"]))


def group(t):
    page.append(f'<g transform="{t}">')


def end():
    page.append("</g>")


def pen(k):
    return "#" + k if k else "none"


def path(d, c="", s="", w=4):
    page.append(f'<path d="{d}" fill="{pen(c)}" stroke="{pen(s)}" stroke-width="{w}"/>')


def oval(x, y, r, c, s="", w=4, h=None):
    page.append(
        f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r if h is None else h}" fill="{pen(c)}" stroke="{pen(s)}" stroke-width="{w}"/>'
    )


def dotring(x, y, r, n, a, c):
    for i in range(n):
        oval(round(x + r * cos(tau * i / n), 2), round(y + r * sin(tau * i / n), 2), a, c)


ink = "441d25"
leaf = "226265"
cream = "ffe09a"
gold = "edaa47"
sun = "ffefc0"
rust = "c44728"
jade = "6dafa0"


def blossom(x, y, k):
    group(f"translate({x} {y}) scale({k})")
    for a in [-72, 72, -48, 48, -24, 24, 0]:
        group(f"rotate({a})")
        path("M0 0 Q-46 -48 -9 -93 L0 -117 Q46 -75 21 -25Z", "e57152", ink, 4)
        path("M0 -8 Q-22 -44 0 -105 Q-4 -67 14 -44Z", "ffd594")
        end()
    path("M-74 -13 Q-24 -8 0 31 L10 4 Q58 6 72 -13 Q0 -32 -74 -13", "257373", ink, 4)
    end()


def rosette(x, y, k, n=8):
    group(f"translate({x} {y}) scale({k})")
    for i in range(n):
        group(f"rotate({360 * i / n})")
        path("M0 0 Q-51 -36 0 -94 Q45 -36 0 0", cream, ink, 3)
        path("M0 -15 Q-9 -42 0 -78 Q22 -38 0 -15", gold)
        end()
    oval(0, 0, 24, rust, ink, 3)
    oval(0, 0, 12, sun)
    end()


def collar(x, y, s=1):
    group(f"translate({x} {y}) scale({s})")
    path("M-80 0 Q-15 40 83 -8 L81 11 Q6 63 -80 16Z", gold, ink, 5)
    for x in range(-72, 78, 15):
        oval(x, 40 - 0.0034 * x * x, 6, cream, ink, 1)
    oval(8, 51, 12, rust, cream, 4)
    end()


def mural():
    start(1000, 1400, "922f25")
    for i in range(0, 1000, 100):
        for j in range(0, 1400, 100):
            x = i + (j // 100 % 2) * 50
            path(f"M{x} {j - 24}l14 24 -14 24 -14 -24Z", "a83a24")
    for i, c, w in [
        (15, ink, 32),
        (31, "e69642", 5),
        (59, "591d25", 46),
        (83, gold, 5),
        (94, "c4662a", 4),
    ]:
        path(f"M{i} {i} H{1000 - i} V{1400 - i} H{i}Z", "", c, w)
    for a in [0, 180]:
        group(f"rotate({a} 500 700)")
        for i in range(22):
            x = i * 40 + 60
            path(f"M{x - 14} 60 l14 -15 14 15 -14 15Z", "cd7136", gold, 2)
            oval(x, 60, 5, cream)
        for j in range(32):
            y = j * 40 + 80
            path(f"M60 {y - 15}l15 15 -15 15 -15 -15Z", "cd7136", gold, 2)
            oval(60, y, 5, cream)
        end()
    for x, y, r in [(377, 374, 217), (375, 372, 202)]:
        oval(x, y, r, "bc4c20", ink, 5)
    oval(375, 374, 183, "e69836", cream, 6)
    dotring(375, 374, 195, 88, 4, cream)
    for i in range(30):
        group(f"translate(375 374) rotate({i * 12})")
        path("M0 -60 L-9 -144 0 -176 9 -144Z", "facc67")
        end()
    # Lotus pond. Stems wind up behind the train.
    for p in [
        "M603 1237C701 952 180 889 242 716",
        "M148 1260Q98 994 204 1005T335 1128",
        "M614 1200Q889 1136 866 805T817 462",
        "M854 1072Q740 812 815 641",
    ]:
        path(p, "", ink, 15)
        path(p, "", gold, 6)
    for x, y, k in [
        (222, 740, 0.91),
        (816, 469, 0.83),
        (236, 993, 0.63),
        (814, 656, 0.42),
        (664, 211, 0.5),
    ]:
        blossom(x, y, k)
    for x, y, k in [
        (178, 216, 0.41),
        (705, 304, 0.36),
        (762, 739, 0.36),
        (195, 563, 0.32),
        (164, 883, 0.39),
        (346, 903, 0.24),
        (563, 540, 0.21),
        (835, 195, 0.37),
        (845, 1198, 0.38),
    ]:
        rosette(x, y, k)
    # Each bow of the train has an eye of its own.
    for i in range(8):
        t = i / 7
        tx = 797 - 432 * t
        ty = 1068 + 178 * sin(t * pi * 0.83)
        cx = 982 - 471 * t
        cy = 780 + 375 * t
        path(
            f"M480 731 Q{cx + 70} {cy - 72} {tx} {ty} Q{cx - 142} {cy + 26} 460 797Z",
            ("286264", "285254", "387267")[i % 3],
            ink,
            9,
        )
        path(f"M485 756 Q{cx} {cy} {tx} {ty}", "", gold, 4)
        group(f"translate({tx} {ty - 40}) rotate({-22 + 60 * t})")
        path("M0 65 Q-96 -2 0 -125 Q90 -4 0 65", "347478", ink, 6)
        path("M0 53 Q-83 0 0 -104 Q71 -3 0 53", gold)
        oval(0, -19, 30, "1e4652", ink, 4, 47)
        oval(0, -4, 21, jade)
        oval(0, 0, 14, "24384a")
        oval(-8, -6, 5, cream)
        end()
    # An elongated blue neck in profile.
    path(
        "M364 437 C397 397 450 427 426 507 C396 629 622 518 680 744 C692 807 622 917 498 888 Q282 864 337 667 C363 558 428 502 364 437Z",
        "205768",
        ink,
        10,
    )
    path(
        "M370 434 C510 495 280 651 363 774 Q321 653 431 566 Q406 549 432 503 Q441 416 370 434",
        "469691",
    )
    path("M353 697 Q311 818 444 855 Q339 792 353 697", cream)
    for i in range(6):
        group(f"translate({394 + i * 29} {839 + i * 5}) rotate({8 * i - 23})")
        path("M0 0 Q-17 60 6 123 Q30 29 0 0", gold, ink, 4)
        end()
    for x, y in [(431, 871), (509, 884)]:
        path(f"M{x} {y} l-19 86 10 85 m0 -3 l-52 16 m51 -16 l23 21", "", ink, 16)
        path(f"M{x} {y} l-19 86 10 85 m0 -3 l-52 16 m51 -16 l23 21", "", cream, 7)
    path("M411 717Q457 482 741 881 Q539 842 497 808 Q447 795 411 717Z", "a33327", ink, 9)
    for i in range(6):
        group(f"translate({469 + i * 9} {704 - i * 6}) rotate({43 - i * 6})")
        path("M0 20 Q72 -20 229 80 Q91 74 0 20", gold, ink, 5)
        path("M32 22 Q100 15 203 72 Q119 39 32 22", "d45929")
        end()
    oval(467, 717, 72, "3a8880", ink, 7, 75)
    rosette(467, 717, 0.69)
    for a in range(5):
        group(f"translate(393 382) rotate({a * 16 + 8})")
        path("M0 0 Q-40 -59 -4 -118", "", ink, 9)
        path("M0 0 Q-40 -59 -4 -118", "", cream, 3)
        oval(-2, -121, 12, leaf, ink, 5, 23)
        oval(-4, -127, 5, cream)
        end()
    path(
        "M367 447Q332 437 290 415Q250 375 306 334Q346 303 396 352Q461 437 410 472Z", "256073", ink, 9
    )
    path("M325 419Q228 400 217 459 Q208 358 302 375Z", "f9b344", ink, 8)
    path("M221 436 Q250 388 300 407", "", ink, 5)
    path("M273 374 Q318 341 392 361 Q385 433 298 403Z", cream)
    path("M284 379 Q304 346 382 369 Q339 362 318 402 Q302 398 284 379Z", ink)
    oval(315, 378, 16, ink)
    oval(309, 373, 6, sun)
    path("M335 417 Q362 425 391 392 Q366 439 388 461Z", jade)
    collar(392, 453, 0.74)
    collar(394, 487, 0.62)
    for y in [1117, 1163, 1209, 1255]:
        for i in range(3):
            x = 124 + 83 * i
            path(f"M{x} {y} q25 -19 49 -1t48 0", "", gold, 5)
    blossom(307, 1085, 0.94)
    blossom(212, 1259, 0.63)
    finish("Monsoon")


def borders():
    start(1200, 200, "753422")
    for i in range(-1, 5):
        group(f"translate({300 * i} 0)")
        path(
            "M0 145 C80 145 111 40 198 40 Q277 41 249 111 Q231 152 198 133 Q164 103 201 87 Q217 83 221 100",
            "",
            ink,
            30,
        )
        path(
            "M0 145 C80 145 111 40 198 40 Q277 41 249 111 Q231 152 198 133 Q164 103 201 87 Q217 83 221 100",
            "",
            gold,
            15,
        )
        path("M100 97 Q117 119 149 121 Q145 162 76 145 Q115 139 100 97", cream, ink, 5)
        rosette(0, 100, 0.63, 7)
        end()
    path("M0 12H1200M0 188H1200", "", cream, 10)
    finish("Tendril")
    start(bg="683421")
    for r, c in [(477, "d18c4c"), (451, ink), (418, "a04e29"), (384, "542725")]:
        oval(500, 500, r, c, cream, 9)
    dotring(500, 500, 432, 54, 14, cream)
    for i in range(16):
        group(f"translate(500 500) rotate({i * 22.5})")
        path("M0 -378Q104 -246 0 -113Q-119 -256 0 -378", "ebb359", ink, 7)
        path("M0 -354Q78 -262 -7 -155L0 -311L-43 -224Z", "af5024")
        end()
    oval(500, 500, 207, "24605f", cream, 9)
    rosette(500, 500, 2, 10)
    finish("Wheel")
    start(1000, 1000, "304c48")
    for i in range(2):
        group(f"rotate({180 * i} 500 500)")
        path(
            "M178 640Q-3 140 631 155C734 152 784 230 802 321Q716 448 559 398 Q342 292 258 519Q219 751 109 848L130 697L51 649Z",
            gold,
            ink,
            13,
        )
        path("M137 457Q222 187 533 176 Q384 246 552 372 Q312 327 221 528 Z", rust, ink, 9)
        for x in range(5):
            group(f"translate({191 + 47 * x} {458 - 99 * sqrt(x)}) rotate({-26 + 18 * x})")
            path("M0 0Q-8 26 49 61 Q51 2 0 0", cream, ink, 5)
            end()
        oval(655, 260, 42, cream, ink, 7)
        oval(665, 254, 23, ink)
        oval(673, 241, 8, sun)
        path("M798 314Q741 342 712 326", "", ink, 9)
        end()
    rosette(500, 500, 1.06)
    finish("Current")


mural()
borders()
