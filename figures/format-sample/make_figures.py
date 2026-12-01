"""Figures for posts/format-sample.md. Writes learned_by_seed.svg (light theme) and
learned_by_seed.dark.svg (dark theme) next to this script, from data.json.
Run: python figures/format-sample/make_figures.py"""
import json
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, "data.json")))

# Colors follow the site's light/dark tokens in css/style.css
THEMES = {
    "light": dict(text="#171717", muted="#737373", grid="#e5e5e0", base="#d4d4ce",
                  series={"d7loop": "#2563eb", "d10": "#d97706"}),
    "dark": dict(text="#ededef", muted="#a1a1aa", grid="#26262b", base="#34343c",
                 series={"d7loop": "#60a5fa", "d10": "#f59e0b"}),
}
LABELS = {"d7loop": "d7loop (looped, 55M)", "d10": "d10 (untied, 70M)"}

plt.rcParams.update({
    "svg.fonttype": "none",  # keep text as text so the page's Inter font renders it
    "font.family": ["Inter", "DejaVu Sans"],
    "font.size": 10.5,
})


def learned_by_seed(theme, name):
    t = THEMES[theme]
    seeds = [f"p{i}" for i in range(10)]
    fig, ax = plt.subplots(figsize=(6.8, 2.9))
    fig.patch.set_alpha(0)
    ax.set_facecolor("none")
    w = 0.36
    for k, (m, off) in enumerate([("d7loop", -w / 2 - 0.02), ("d10", w / 2 + 0.02)]):
        counts = [sum(h is not None for h in DATA["models"][m][p]) for p in seeds]
        total = sum(counts)
        xs = [i + off for i in range(10)]
        # a zero still gets a thin stub so it reads as "0", not "missing"
        ax.bar(xs, [max(c, 0.06) for c in counts], width=w, color=t["series"][m], linewidth=0,
               label=f"{LABELS[m]}: {total}/50 runs")
    ax.set_xticks(range(10), seeds)
    ax.set_yticks(range(6))
    ax.set_ylim(0, 5.4)
    ax.set_xlim(-0.6, 9.6)
    ax.set_xlabel("Pretraining seed", color=t["muted"], labelpad=6)
    ax.set_ylabel("SFT seeds that learned", color=t["muted"], labelpad=6)
    ax.grid(axis="y", color=t["grid"], linewidth=0.8)
    ax.set_axisbelow(True)
    for s in ["top", "right", "left"]:
        ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color(t["base"])
    ax.tick_params(colors=t["muted"], length=0, pad=5)
    leg = ax.legend(loc="lower left", bbox_to_anchor=(0, 1.02), ncol=2, frameon=False,
                    handlelength=1.0, handleheight=0.8, borderaxespad=0, fontsize=10)
    for txt in leg.get_texts():
        txt.set_color(t["text"])
    fig.tight_layout(pad=0.4)
    path = os.path.join(HERE, name)
    fig.savefig(path, transparent=True)
    plt.close(fig)
    # An SVG shown via <img> cannot use the page's web fonts: give it system fallbacks
    svg = open(path, encoding="utf-8").read().replace(
        "font-family: 'Inter', 'DejaVu Sans'",
        "font-family: Inter, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif")
    open(path, "w", encoding="utf-8").write(svg)


learned_by_seed("light", "learned_by_seed.svg")
learned_by_seed("dark", "learned_by_seed.dark.svg")
print("wrote", HERE)
