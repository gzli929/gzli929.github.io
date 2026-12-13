"""Pull the "learned" curves for learned_vs_data.svg out of the training logs into learning.json.

Run from anywhere, pointing at the experiments folder (the one holding runs/colab):
    python figures/looped-recurrent/extract_learning.py <fbt-loop folder>

For every model (d6loop, d8, d7loop, d10), pretraining seed p0-p9 and SFT seed s0-s4 it records the
eval metric at every logged eval up to 2M SFT chats, and the first point where it reaches 0.9.
A run counts as "learned" once that metric is >= 0.9 (any eval within 2M). Metric per task, all at
p = 0 (no hints), exact token-by-token decoding:
  cups  exact on the 33-64-swap half of eval_1_64_nostate (training covers 1-64 swaps); the log keeps
        16-swap bins, so this is the 33-48 and 49-64 bins weighted by their chat counts
  gifts exact on the 17-32-line bin of eval_1_32_ind25 (training covers 1-32 lines, indirect share 0.25)
  code  exact on eval_51_100 (51-100-statement programs; training covers 1-100)
"""
import json
import os
import sys

import numpy as np

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
C = os.path.join(ROOT, "runs", "colab")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "learning.json")
MODELS = ["d6loop", "d8", "d7loop", "d10"]
MAX_CHATS = 2_000_500
THR = 0.9

n = np.load(os.path.join(ROOT, "data", "cups", "eval_1_64_nostate_meta.npz"))["n_swaps"]
N33, N49 = int(((n >= 33) & (n <= 48)).sum()), int(((n >= 49) & (n <= 64)).sum())


def cups_dir(m, p, s):
    return os.path.join(C, "seeds" if p < 5 else "seeds59", f"sft_{m}t50-p{p}_s{s}")


def gift_dir(m, p, s):
    if s > 0:
        return os.path.join(C, "giftsx", f"sft_{m}t50-p{p}_s{s}")
    if p >= 5:
        return os.path.join(C, "gifts59", f"sft_{m}t50-p{p}_s0")
    d = os.path.join(C, "gifts_ti2m", f"sft_{m}t50-p{p}_s0")
    return d if os.path.exists(d) else os.path.join(C, "gifts_ti", f"sft_{m}t50-p{p}_s0")


def code_dir(m, p, s):
    if s > 0:
        return os.path.join(C, "cex", f"sft_{m}t50-p{p}_s{s}")
    return os.path.join(C, "ce3x" if p <= 4 else "ce59", f"sft_{m}t50-p{p}_s0")


TASKS = {
    "cups": dict(set="eval_1_64_nostate", dir=cups_dir,
                 metric=lambda a: (N33 * a["exact_bins"]["33-48"] + N49 * a["exact_bins"]["49-64"]) / (N33 + N49),
                 desc="exact on the 33-64-swap half of eval_1_64_nostate (bins 33-48 and 49-64 weighted "
                      f"{N33}:{N49})"),
    "gifts": dict(set="eval_1_32_ind25", dir=gift_dir, metric=lambda a: a["exact_bins"]["17-32"],
                  desc="exact on the 17-32-line bin of eval_1_32_ind25"),
    "code": dict(set="eval_51_100", dir=code_dir, metric=lambda a: a["exact"],
                 desc="exact on eval_51_100"),
}


def curve(path, T):
    pts = {}
    for line in open(path):
        try:
            r = json.loads(line)
        except ValueError:
            continue
        a = (r.get("acc") or {}).get(T["set"])
        if a and r.get("chats") is not None and r["chats"] <= MAX_CHATS:
            pts[int(r["chats"])] = round(float(T["metric"](a)), 4)
    return sorted(pts.items())


out = {"threshold": THR, "max_chats": 2_000_000, "tasks": {}}
for task, T in TASKS.items():
    runs = {}
    for m in MODELS:
        runs[m] = []
        for p in range(10):
            for s in range(5):
                pts = curve(os.path.join(T["dir"](m, p, s), "log.jsonl"), T)
                assert pts and pts[-1][0] >= 1_999_000, (task, m, p, s, pts[-1:] if pts else None)
                hit = next((c for c, v in pts if v >= THR), None)
                runs[m].append({"p": p, "s": s, "first_hit": hit, "curve": pts})
        h = [r["first_hit"] for r in runs[m] if r["first_hit"] is not None]
        print(f"{task:5} {m:6} learned {len(h):2}/50" + (f", median first hit {np.median(h) / 1e6:.2f}M" if h else ""))
    out["tasks"][task] = {"metric": T["desc"], "runs": runs}

json.dump(out, open(OUT, "w"), separators=(",", ":"))
print("wrote", OUT, f"{os.path.getsize(OUT) / 1e3:.0f} kB")
