"""Architecture figures for the post, in the same style as make_task_examples.py:
  architecture(.dark).svg     a looped transformer next to a recurrent transformer that passes a middle-layer state forward (Figure 1)
  compute_matched(.dark).svg  the four models unrolled into layer passes, one box per layer application (Figure 2)

Model layouts follow model.py in the experiments folder: 2 prelude layers, a core run twice, 2 coda layers.
The looped models reuse one core block for both passes; the plain models give each pass its own layers.
In every model the end of the second core pass at token t is fed into the first core pass at token t+1.
Run: python figures/looped-recurrent/make_architecture.py"""
import os
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
THEMES = {  # the site's tokens in css/style.css, plus the looped/plain series colors of learned_vs_data.svg
    "light": dict(text="#171717", muted="#737373", box="#f4f4f1", border="#d4d4ce", accent="#1d4ed8",
                  looped="#2563eb", plain="#d97706"),
    "dark": dict(text="#ededef", muted="#a1a1aa", box="#18181b", border="#3f3f46", accent="#60a5fa",
                 looped="#60a5fa", plain="#f59e0b"),
}
SANS = "Inter, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif"


class Svg:
    def __init__(self, t, W, H):
        self.t, self.W, self.H = t, W, H
        self.out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img">',
                    "<defs>"]
        for name, col in (("ah", t["text"]), ("ahm", t["muted"])):
            self.out.append(f'<marker id="{name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" '
                            f'orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9 z" fill="{col}"/></marker>')
        self.out.append("</defs>")

    def text(self, x, y, s, size=11, color="text", weight=None, anchor="start", italic=False):
        w = f' font-weight="{weight}"' if weight else ""
        i = ' font-style="italic"' if italic else ""
        self.out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{SANS}" font-size="{size}"{w}{i} '
                        f'text-anchor="{anchor}" fill="{self.t[color]}">{escape(s)}</text>')

    def box(self, x, y, w, h, label=None, tint=None, size=11):
        fill = self.t["box"]
        self.out.append(f'<rect x="{x + .5:.1f}" y="{y + .5:.1f}" width="{w - 1:.1f}" height="{h - 1:.1f}" rx="5" '
                        f'fill="{fill}" stroke="{self.t["border"]}"/>')
        if tint:
            self.out.append(f'<rect x="{x + .5:.1f}" y="{y + .5:.1f}" width="{w - 1:.1f}" height="{h - 1:.1f}" rx="5" '
                            f'fill="{self.t[tint]}" fill-opacity="0.16" stroke="{self.t[tint]}" stroke-opacity="0.7"/>')
        if label:
            self.text(x + w / 2, y + h / 2 + size * 0.36, label, size=size, anchor="middle")

    def path(self, d, color="text", width=1.4, arrow=True, dash=False):
        m = ' marker-end="url(#{})"'.format("ah" if color == "text" else "ahm") if arrow else ""
        da = ' stroke-dasharray="3 3"' if dash else ""
        self.out.append(f'<path d="{d}" fill="none" stroke="{self.t[color]}" stroke-width="{width}"{da}{m}/>')

    def save(self, name):
        self.out.append("</svg>")
        open(os.path.join(HERE, name), "w", encoding="utf-8").write("\n".join(self.out) + "\n")


# ---------------------------------------------------------------- Figure 1: looped vs recurrent
def architecture(theme, name):
    t = THEMES[theme]
    s = Svg(t, 690, 322)
    # (a) looped transformer: one token; the core layers i..j run r times with the same weights.
    # Same rows as the right panel, so layer i / layer j line up across the two panels.
    s.text(0, 20, "Looped transformer", size=14, weight=600)
    s.text(0, 35, "the core layers i to j run several times", size=10.5, color="muted")
    s.text(0, 48, "per token, reusing the same weights", size=10.5, color="muted")
    cx, bw, bh = 112, 104, 26
    s.text(cx, 70, "output", size=10.5, color="muted", anchor="middle")
    s.path(f"M{cx} 92 L{cx} 76")
    # the core: a tinted band behind layers i and j
    s.out.append(f'<rect x="{cx - bw / 2 - 7}" y="141" width="{bw + 14}" height="88" rx="7" '
                 f'fill="{t["looped"]}" fill-opacity="0.10" stroke="{t["looped"]}" stroke-opacity="0.7"/>')
    for lab, y in (("layer L", 92), ("layer j", 148), ("layer i", 196), ("layer 1", 252)):
        s.box(cx - bw / 2, y, bw, bh, lab)
    for y in (128, 232):
        s.text(cx, y + 6, "⋮", size=13, anchor="middle", color="muted")
    s.path(f"M{cx} 196 L{cx} {148 + bh + 2}", color="muted", width=1)
    s.path(f"M{cx} 312 L{cx} {252 + bh + 2}")
    s.text(cx + 8, 308, "token", size=10.5, color="muted")
    # loop: the output of layer j goes back into layer i
    rx = cx + bw / 2 + 7
    s.path(f"M{rx} 161 C{rx + 34} 161, {rx + 34} 209, {rx + 2} 209", width=1.6)
    s.text(rx + 32, 189, "× r", size=11)
    # brackets on the left: coda, core, prelude
    bx = cx - bw / 2 - 13
    for lab, lo, hi in (("coda", 92, 139), ("core", 141, 229), ("prelude", 231, 278)):
        s.out.append(f'<path d="M{bx} {lo + 2} L{bx - 4} {lo + 2} L{bx - 4} {hi - 2} L{bx} {hi - 2}" fill="none" '
                     f'stroke="{t["muted"]}" stroke-width="1"/>')
        s.text(bx - 8, (lo + hi) / 2 + 3.5, lab, size=10.5, color="looped" if lab == "core" else "muted", anchor="end",
               weight=600 if lab == "core" else None)

    # (b) recurrent transformer: a middle-layer hidden state at token t is fed into an earlier layer at t+1
    x0 = 262
    s.text(x0, 20, "Recurrent transformer", size=14, weight=600)
    s.text(x0, 35, "a middle layer's hidden state at one token is fed into", size=10.5, color="muted")
    s.text(x0, 48, "an earlier layer at the next token (as in T²MLR and our models)", size=10.5, color="muted")
    cols = [x0 + 70, x0 + 70 + 150, x0 + 70 + 300]
    bw2, bh = 104, 26
    # rows top to bottom: (label, y); "⋮" rows are gaps between boxes
    rows = [("layer L", 92), ("⋮", 128), ("layer j", 148), ("layer i", 196), ("⋮", 232), ("layer 1", 252)]
    boxes = [(lab, y) for lab, y in rows if lab != "⋮"]
    for k, c in enumerate(cols):
        s.text(c, 70, "output", size=10.5, color="muted", anchor="middle")
        s.path(f"M{c} {boxes[0][1]} L{c} 76")
        for lab, y in rows:
            if lab == "⋮":
                s.text(c, y + 6, "⋮", size=13, anchor="middle", color="muted")
            else:
                s.box(c - bw2 / 2, y, bw2, bh, lab)
        # vertical flow inside the column, bottom to top
        s.path(f"M{c} 312 L{c} {252 + bh + 2}")
        s.path(f"M{c} 196 L{c} {148 + bh + 2}", color="muted", width=1)  # the "⋮" gaps stand for more layers
        s.text(c + 8, 308, ["token t−1", "token t", "token t+1"][k], size=10.5, color="muted")
    for a, b in zip(cols, cols[1:]):  # state arrows: layer j of one column into layer i of the next
        x1, y1, x2, y2 = a + bw2 / 2, 148 + bh / 2, b - bw2 / 2 - 2, 196 + bh / 2
        s.path(f"M{x1} {y1} C{x1 + 26} {y1}, {x2 - 26} {y2}, {x2} {y2}", width=1.6)
    gx = (cols[0] + cols[1]) / 2
    s.text(gx, 145, "state", size=10.5, italic=True, anchor="middle")
    s.save(name)


# ---------------------------------------------------------------- Figure 2: the compute-matched pairs
MODELS = [  # name, series, layer label per layer pass (bottom to top), parameters, width
    ("d6loop", "looped", [1, 2, 3, 4, 3, 4, 5, 6], "36M", 512),
    ("d8", "plain", [1, 2, 3, 4, 5, 6, 7, 8], "42M", 512),
    ("d7loop", "looped", [1, 2, 3, 4, 5, 3, 4, 5, 6, 7], "55M", 640),
    ("d10", "plain", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "70M", 640),
]


def compute_matched(theme, name):
    t = THEMES[theme]
    bh, gap = 19, 3
    n_max = 10
    base = 72 + n_max * (bh + gap)  # y of the bottom edge of the lowest box
    s = Svg(t, 690, base + 4)
    bw = 78
    xs = [108, 258, 452, 602]  # column centers: pair 1 on the left, pair 2 on the right
    s.text(xs[0] - bw / 2 - 10, 18, "Pair 1: width 512, 2-layer core", size=12, weight=600)
    s.text(xs[2] - bw / 2 - 10, 18, "Pair 2: width 640, 3-layer core", size=12, weight=600)
    for (name_, series, layers, params, width), cx in zip(MODELS, xs):
        n = len(layers)
        core = (2, n - 2)  # layer passes [2, n-2) are the two core passes
        half = (n - 4) // 2
        s.text(cx, 42, name_, size=13, weight=700, anchor="middle", color=series)
        s.text(cx, 56, f"{n} layer passes, {params} params", size=10, color="muted", anchor="middle")
        for i, lab in enumerate(layers):
            y = base - (i + 1) * (bh + gap) + gap
            in_core = core[0] <= i < core[1]
            s.box(cx - bw / 2, y, bw, bh, f"layer {lab}", tint=series if in_core else None, size=10)
        y_core_bot = base - core[0] * (bh + gap)
        y_core_top = base - core[1] * (bh + gap) + gap
        y_pass2 = base - (core[0] + half) * (bh + gap) + gap  # top edge of core pass 1
        # brackets on the right of the core passes: "pass 1", "pass 2"
        for k, (lo, hi) in enumerate(((y_pass2, y_core_bot), (y_core_top, y_pass2 - gap))):
            bx = cx + bw / 2 + 5
            s.out.append(f'<path d="M{bx} {lo + 2} L{bx + 4} {lo + 2} L{bx + 4} {hi - 2} L{bx} {hi - 2}" fill="none" '
                         f'stroke="{t["muted"]}" stroke-width="1"/>')
            s.text(bx + 7, (lo + hi) / 2 + 3.5, ("pass 1", "pass 2")[k], size=9.5, color="muted")
        # carried state: in from token t-1 at the bottom of the core, out to token t+1 at its top (left side)
        lx = cx - bw / 2
        s.path(f"M{lx - 26} {y_core_bot - 10} L{lx - 2} {y_core_bot - 10}", width=1.4)
        s.path(f"M{lx} {y_core_top + 10} L{lx - 24} {y_core_top + 10}", width=1.4)
        if name_ in ("d6loop", "d7loop"):  # label the state arrows once per pair
            s.text(lx - 27, y_core_top + 4, "to t+1", size=9.5, color="muted", anchor="end")
            s.text(lx - 29, y_core_bot - 6, "from t−1", size=9.5, color="muted", anchor="end")
    # pair separator
    s.out.append(f'<line x1="{(xs[1] + xs[2]) / 2 + 6}" y1="8" x2="{(xs[1] + xs[2]) / 2 + 6}" y2="{base}" '
                 f'stroke="{t["border"]}" stroke-dasharray="2 3"/>')
    s.save(name)


for theme, suffix in (("light", ""), ("dark", ".dark")):
    architecture(theme, f"architecture{suffix}.svg")
    compute_matched(theme, f"compute_matched{suffix}.svg")
print("wrote", HERE)
