"""Runs learned vs SFT data, for the three tasks (columns) and the two model pairs (rows).

Reads learning.json (made by extract_learning.py) and writes learned_vs_data.svg (light theme) and
learned_vs_data.dark.svg (dark theme) next to this script, with step curves. Each curve counts, out of 50 runs
(10 pretraining seeds x 5 SFT seeds), how many have reached the learned bar (exact >= 0.9 on the
task's long bin, see extract_learning.py) after a given number of SFT examples.
Run: python figures/looped-recurrent/make_learned_vs_data.py"""
import json
import logging
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.lines import Line2D

logging.getLogger("matplotlib.font_manager").setLevel(logging.ERROR)  # Inter is only named for the SVG
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, "learning.json")))
END = DATA["max_chats"] / 1e6

# Colors follow the site's light/dark tokens in css/style.css; looped = blue, plain = orange
THEMES = {
    "light": dict(text="#171717", muted="#737373", grid="#e5e5e0", base="#d4d4ce", surface="#ffffff",
                  looped="#2563eb", plain="#d97706"),
    "dark": dict(text="#ededef", muted="#a1a1aa", grid="#26262b", base="#34343c", surface="#111113",
                 looped="#60a5fa", plain="#f59e0b"),
}
TASKS = [("cups", "S5-cups", "≥ 0.9 on 33–64 swaps"),
         ("gifts", "S5-gifts", "≥ 0.9 on 17–32 lines"),
         ("code", "S5-code", "≥ 0.9 on 51–100 lines")]
PAIRS = [("d6loop", "d8"), ("d7loop", "d10")]

plt.rcParams.update({
    "svg.fonttype": "none",  # keep text as text so it renders in a sans font, not as paths
    "font.family": ["Inter", "DejaVu Sans"],
    "font.size": 9.5,
})




def step_curve(runs, every=None):
    """x (millions of SFT examples) and y (runs learned) for a post-step curve from 0 to END: the count
    goes up by one at each run's first eval >= 0.9."""
    hits = sorted(r["first_hit"] / 1e6 for r in runs if r["first_hit"] is not None)
    xs, ys = [0.0], [0]
    for k, h in enumerate(hits, 1):
        xs.append(h); ys.append(k)
    xs.append(END); ys.append(len(hits))
    return xs, ys, len(hits)


def draw(theme, name):
    t = THEMES[theme]
    fig, axs = plt.subplots(2, 3, figsize=(7.4, 4.5), sharex=True, sharey=True)
    fig.patch.set_alpha(0)
    for ci, (task, title, bar) in enumerate(TASKS):
        runs = DATA["tasks"][task]["runs"]
        for ri, (loop, plain) in enumerate(PAIRS):
            ax = axs[ri, ci]
            ax.set_facecolor("none")
            ends = {}
            for m, kind in ((plain, "plain"), (loop, "looped")):
                xs, ys, total = step_curve(runs[m])
                ax.step(xs, ys, where="post", color=t[kind], lw=2, zorder=3, solid_joinstyle="miter")
                ax.plot(END, total, "o", ms=5.5, color=t[kind], mec=t["surface"], mew=1.5, zorder=4, clip_on=False)
                ends[kind] = total
            # end labels, nudged apart when the two counts are close
            ly = dict(ends)
            if abs(ly["looped"] - ly["plain"]) < 6:
                hi, lo = ("looped", "plain") if ly["looped"] >= ly["plain"] else ("plain", "looped")
                mid = (ly[hi] + ly[lo]) / 2
                ly[hi], ly[lo] = mid + 3, mid - 3
            for kind in ("looped", "plain"):
                ax.text(END + 0.09, ly[kind], str(ends[kind]), color=t["text"], fontsize=9,
                        va="center", ha="left", fontweight=600)
            ax.set_xlim(0, END)
            ax.set_ylim(0, 50)
            ax.set_yticks([0, 10, 20, 30, 40, 50])
            ax.set_xticks([0, 0.5, 1, 1.5, 2], ["0", "0.5", "1", "1.5", "2"])
            ax.grid(axis="y", color=t["grid"], linewidth=0.8)
            ax.set_axisbelow(True)
            for s in ("top", "right", "left"):
                ax.spines[s].set_visible(False)
            ax.spines["bottom"].set_color(t["base"])
            ax.tick_params(colors=t["muted"], length=0, pad=4)
            if ri == 0:
                ax.set_title(f"{title}\n", loc="left", color=t["text"], fontsize=10.5, fontweight=600, pad=2)
                ax.text(0, 1.04, bar, transform=ax.transAxes, color=t["muted"], fontsize=8.5, va="bottom")
            if ci == 0:
                ax.set_ylabel(f"{loop} vs {plain}\nruns learned (of 50)", color=t["muted"], labelpad=6)
            if ri == 1:
                ax.set_xlabel("SFT examples (M)", color=t["muted"], labelpad=5)
    handles = [Line2D([], [], color=t["looped"], lw=2), Line2D([], [], color=t["plain"], lw=2)]
    leg = fig.legend(handles, ["looped (d6loop, d7loop)", "plain (d8, d10)"], loc="upper left",
                     bbox_to_anchor=(0.085, 1.0), ncol=2, frameon=False, handlelength=1.6, fontsize=9.5)
    for txt in leg.get_texts():
        txt.set_color(t["text"])
    fig.subplots_adjust(left=0.115, right=0.955, top=0.835, bottom=0.11, wspace=0.28, hspace=0.42)
    path = os.path.join(HERE, name)
    fig.savefig(path, transparent=True)
    plt.close(fig)
    # An SVG shown via <img> cannot use the page's web fonts: give it system fallbacks
    svg = open(path, encoding="utf-8").read().replace(
        "font-family: 'Inter', 'DejaVu Sans'",
        "font-family: Inter, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif")
    open(path, "w", encoding="utf-8").write(svg)


draw("light", "learned_vs_data.svg")
draw("dark", "learned_vs_data.dark.svg")
print("wrote", HERE)
