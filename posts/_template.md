---
title: Example AI Side Project Template
date: 2026-11-12
---

Write a short introduction explaining what motivated this project, what problem you wanted to explore, and the main takeaway.

## Architecture Overview

You can use standard **GitHub-Flavored Markdown** including bold, *italics*, `inline code`, [external links](https://github.com), lists, tables, and blockquotes:

> Small, focused experiments are often the fastest way to build intuition for how models behave in practice.

## Code Snippets

Fenced code blocks automatically gain syntax highlighting and a one-click **Copy** button:

```python
import torch
import torch.nn.functional as F

def scaled_dot_product_attention(q: torch.Tensor, k: torch.Tensor, v: torch.Tensor) -> torch.Tensor:
    d_k = q.size(-1)
    scores = torch.matmul(q, k.transpose(-2, -1)) / (d_k ** 0.5)
    weights = F.softmax(scores, dim=-1)
    return torch.matmul(weights, v)
```

## Math & Equations

Inline math like $d_k = 64$ and display equations render via KaTeX:

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

## Figures & Side Notes

Put this post's figures in `figures/<post-slug>/`. An image on its own line becomes a figure with a caption:

![Alt text](figures/format-sample/learned_by_seed.svg "**Figure 1.** Caption text.")

A numbered footnote sits in the margin beside its line.[^example] A margin comment has no number.[^-example]

[^example]: Footnote text with **Markdown**.
[^-example]: A margin comment, shown in italics.

## Results

| Experiment | Latency (ms) | Accuracy |
| :--- | :---: | :---: |
| Baseline prompt | 420 | 78.4% |
| Few-shot + structured output | 465 | 91.2% |

## What I Learned

- Summarize what worked surprisingly well.
- Note failure modes or rough edges you ran into.
- Link to your repository or follow-up ideas.
