"""Task figures for the post, from one small example of each task:
  task_examples(.dark).svg  the task: input and answer, no hints (Figure 3)
  sft_examples(.dark).svg   the same examples as SFT targets: the model's turn restates each line, a
                            random subset of lines carries a hint, and the turn ends with the answer (Figure 4)

Every hint and answer is computed by running the task's rules on the example, so editing a line
updates the figure, and a wrong hand-written answer fails loudly. Formats follow the generators
(cups.py, gifts.py with --mix trades_ind --ind-form item, codeexec2.py); in the task figure the Cups
swaps are shown one per line for readability (the real prompt writes them on one line).
Run: python figures/looped-recurrent/make_task_examples.py"""
import os
import re
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- the examples
CUPS_START, CUPS_SWAPS = 2, ["34", "25", "23", "15", "35"]
CUPS_ANSWER = "1"
CUPS_HINTED = {1, 3}  # swap lines that carry a hint in the SFT figure

GIFT_PEOPLE = {"Ann": "kite", "Ben": "lamp", "Cal": "drum", "Dan": "vase", "Tom": "bell"}
GIFT_LINES = ["Ann and Cal trade.",
              "The holders of the kite and the bell trade.",
              "Ben trades with Tom.",
              "The lamp and the drum swap owners."]
GIFT_QUERY, GIFT_ANSWER = "Ann", "lamp"
GIFT_HINTED = {0, 2}

CODE_LINES = ["x=4", "v=7", "v+=x", "if v<5:x-=3", "y=2", "y-=v", "x+=8", "print y"]
CODE_ANSWER = "1"
CODE_HINTED = {2, 3}  # indices into CODE_LINES; initializations and the print never get hints


# ---------------------------------------------------------------- the task rules
def run_cups():
    """Hint per swap: '>' + the ball's cup after it."""
    ball, hints = CUPS_START, []
    for s in CUPS_SWAPS:
        a, b = int(s[0]), int(s[1])
        ball = b if ball == a else a if ball == b else ball
        hints.append(f">{ball}")
    assert str(ball) == CUPS_ANSWER, ball
    return hints


def run_gifts():
    """Hint per line: ' -> ' + the new gift of each person the line changed (gifts.py's order)."""
    hold, hints = dict(GIFT_PEOPLE), []
    owner = lambda item: next(p for p, it in hold.items() if it == item)
    for line in GIFT_LINES:
        m = (re.fullmatch(r"(\w+) and (\w+) trade\.", line) or re.fullmatch(r"(\w+) trades with (\w+)\.", line))
        if m:
            a, b = m.groups()
        else:
            m = (re.fullmatch(r"The holders of the (\w+) and the (\w+) trade\.", line)
                 or re.fullmatch(r"The (\w+) and the (\w+) swap owners\.", line))
            assert m, line
            a, b = owner(m.group(1)), owner(m.group(2))
        hold[a], hold[b] = hold[b], hold[a]
        hints.append(f" -> {a} {hold[a]}, {b} {hold[b]}")
    assert hold[GIFT_QUERY] == GIFT_ANSWER, hold
    return hints


def run_code():
    """Hint per update (None for initializations and the print): '#' + the updated variable's new value.
    A conditional whose test fails still gets one, with the value unchanged."""
    val, hints, out = {}, [], None
    upd = lambda t, op, rhs: (val[t] + (1 if op == "+=" else -1) * (val[rhs] if rhs in val else int(rhs))) % 10
    for line in CODE_LINES:
        if line.startswith("print "):
            out = val[line[6:]]
            hints.append(None)
        elif m := re.fullmatch(r"if (\w)([<>]|==)(\w):(\w)(\+=|-=)(\w)", line):
            a, op, b, t, uop, rhs = m.groups()
            bv = val[b] if b in val else int(b)
            if (val[a] < bv) if op == "<" else (val[a] > bv) if op == ">" else (val[a] == bv):
                val[t] = upd(t, uop, rhs)
            hints.append(f"#{val[t]}")
        elif m := re.fullmatch(r"(\w)(\+=|-=)(\w)", line):
            t, op, rhs = m.groups()
            val[t] = upd(t, op, rhs)
            hints.append(f"#{val[t]}")
        else:
            t, v = line.split("=")
            val[t] = int(v)
            hints.append(None)
    assert str(out) == CODE_ANSWER, out
    return hints


cups_h, gift_h, code_h = run_cups(), run_gifts(), run_code()
assert all(code_h[i] is not None for i in CODE_HINTED)

# Each figure line is a list of (text, role) segments; role is text, muted, hint or answer
T = lambda s: [(s, "text")]
M = lambda s: [(s, "muted")]
gift_setup = ["Ann has the kite, Ben the lamp,", "Cal the drum, Dan the vase,", "and Tom the bell."]

TASK = [  # (title, note, lines, answer shown below the box)
    ("S5-cups", "start cup, then swaps", [T("ball 2")] + [T(s) for s in CUPS_SWAPS], "=" + CUPS_ANSWER),
    ("S5-gifts", "who holds what, exchanges, question",
     [T(s) for s in gift_setup + GIFT_LINES + [f"What does {GIFT_QUERY} have?"]], "= " + GIFT_ANSWER),
    ("S5-code", "a program, mod 10", [T(s) for s in CODE_LINES], "=" + CODE_ANSWER),
]
SFT = [  # the model's turn: every line restated, hints on some, then the answer (no separate answer row)
    ("S5-cups", "hint: the ball's cup now",
     [T(s) + ([(cups_h[i], "hint")] if i in CUPS_HINTED else []) for i, s in enumerate(CUPS_SWAPS)]
     + [[("=" + CUPS_ANSWER, "answer")]], None),
    ("S5-gifts", "hint: the pair's new gifts",
     [T(s) + ([(gift_h[i], "hint")] if i in GIFT_HINTED else []) for i, s in enumerate(GIFT_LINES)]
     + [[("= " + GIFT_ANSWER, "answer")]], None),
    ("S5-code", "hint: the new value",
     [T(s) + ([(code_h[i], "hint")] if i in CODE_HINTED else []) for i, s in enumerate(CODE_LINES[:-1])]
     + [[("=" + CODE_ANSWER, "answer")]], None),
]
G = lambda s: [(s, "given")]
PRED = lambda eq, ans: [[(eq, "given"), (ans, "pred"), ("  ← model's answer", "note")]]
EVAL = [  # evaluation: the model's turn is prefilled (every line, no hints, then "="); only the answer is generated
    ("S5-cups", "prefilled: the swaps, no hints", [G(s) for s in CUPS_SWAPS] + PRED("=", CUPS_ANSWER), None),
    ("S5-gifts", "prefilled: the exchanges, no hints", [G(s) for s in GIFT_LINES] + PRED("= ", GIFT_ANSWER), None),
    ("S5-code", "prefilled: the program, no hints", [G(s) for s in CODE_LINES[:-1]] + PRED("=", CODE_ANSWER), None),
]
EVAL_LEGEND = [("gray", "given"), (": prefilled, the model writes none of it      ", "plain"),
               ("blue", "pred"), (": the only token the model generates, graded right or wrong", "plain")]

# ---------------------------------------------------------------- drawing
THEMES = {  # the site's tokens in css/style.css
    "light": dict(text="#171717", muted="#737373", box="#f4f4f1", border="#e5e5e0", accent="#1d4ed8"),
    "dark": dict(text="#ededef", muted="#a1a1aa", box="#18181b", border="#26262b", accent="#60a5fa"),
}
SANS = "Inter, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif"
MONO = "'JetBrains Mono', Consolas, 'SFMono-Regular', Menlo, monospace"
FS, LH, CW = 12.5, 19, 7.2  # mono font size, line height, generous char width (px)
PAD, GAP, TOP = 14, 16, 24

# both figures share column widths and box height, so they line up one above the other in the post
line_len = lambda line: sum(len(s) for s, _ in line)
WIDTHS = [max(160, max(line_len(l) for fig in (TASK, SFT) for l in fig[c][2]) * CW + 2 * PAD) for c in range(3)]
N_LINES = max(len(p[2]) for fig in (TASK, SFT) for p in fig)
BOX_H = N_LINES * LH + 2 * PAD - 4


def span(s, role, color):
    """One tspan: hints, answers and the predicted token are bold; the 'note' arrow is set in the sans font."""
    bold = ' font-weight="700"' if role in ("hint", "answer", "pred") else ""
    font = f' font-family="{SANS}" font-size="10.5"' if role == "note" else ""
    return f'<tspan fill="{color[role]}"{bold}{font}>{escape(s)}</tspan>'


def draw(panels, theme, name, legend=None):
    t = THEMES[theme]
    color = {"text": t["text"], "muted": t["muted"], "hint": t["accent"], "answer": t["text"],
             "given": t["muted"], "pred": t["accent"], "note": t["accent"], "plain": t["muted"]}
    by = TOP + 22
    ans_y = by + BOX_H + 22
    W = sum(WIDTHS) + GAP * (len(panels) - 1)
    H = (ans_y + 8) if (legend or any(p[3] for p in panels)) else (by + BOX_H + 2)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" '
           f'width="{W:.0f}" height="{H:.0f}" role="img">']
    x = 0
    for (title, note, lines, answer), w in zip(panels, WIDTHS):
        out.append(f'<text x="{x}" y="{TOP}" font-family="{SANS}" font-size="14" font-weight="600" '
                   f'fill="{t["text"]}">{escape(title)}</text>')
        out.append(f'<text x="{x}" y="{TOP + 15}" font-family="{SANS}" font-size="10.5" '
                   f'fill="{t["muted"]}">{escape(note)}</text>')
        out.append(f'<rect x="{x + 0.5}" y="{by + 0.5}" width="{w - 1}" height="{BOX_H}" rx="6" '
                   f'fill="{t["box"]}" stroke="{t["border"]}"/>')
        for i, segs in enumerate(lines):
            spans = "".join(span(s, r, color) for s, r in segs)
            out.append(f'<text x="{x + PAD}" y="{by + PAD + 10 + i * LH}" font-family="{MONO}" '
                       f'font-size="{FS}" xml:space="preserve">{spans}</text>')
        if answer:
            out.append(f'<text x="{x}" y="{ans_y}" font-family="{SANS}" font-size="11" '
                       f'fill="{t["muted"]}">Answer</text>')
            out.append(f'<text x="{x + 52}" y="{ans_y}" font-family="{MONO}" font-size="{FS}" font-weight="700" '
                       f'fill="{t["accent"]}">{escape(answer)}</text>')
        x += w + GAP
    if legend:
        spans = "".join(span(s, r, color) for s, r in legend)
        out.append(f'<text x="0" y="{ans_y}" font-family="{SANS}" font-size="11" xml:space="preserve">{spans}</text>')
    out.append("</svg>")
    open(os.path.join(HERE, name), "w", encoding="utf-8").write("\n".join(out) + "\n")


for theme, suffix in (("light", ""), ("dark", ".dark")):
    draw(TASK, theme, f"task_examples{suffix}.svg")
    draw(SFT, theme, f"sft_examples{suffix}.svg")
    draw(EVAL, theme, f"eval_examples{suffix}.svg", legend=EVAL_LEGEND)
print("hints:", [cups_h[i] for i in sorted(CUPS_HINTED)], [gift_h[i] for i in sorted(GIFT_HINTED)],
      [code_h[i] for i in sorted(CODE_HINTED)])
print("examples check out; wrote", HERE)
