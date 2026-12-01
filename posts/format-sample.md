---
title: On Latent Reasoning: Looped and Recurrent Transformers
date: 2026-12-01
---

*This post only sets the blog's format: headings, a figure, side notes, margin comments, a table and math. The numbers are real (Cups runs on pretraining seeds 0–9); the writing is a placeholder.*

## Reasoning in Latent Space

A looped transformer reuses the same block of layers several times per token. We compare a looped model, **d7loop**, with an **untied twin**, **d10**, which has the same layout but separate weights in every layer.[^compute] Both carry a hidden state from one token to the next, so a model can keep track of something without writing it down.[^-why]

## The task

A ball starts under one of five cups, and the prompt lists 1–64 swaps. The model restates each swap and then names the cup the ball ends under. In the evaluation set it never writes the ball's position along the way, so it has to track the ball in its carried state.[^chance]

## Results

Each pretraining seed gets five supervised fine-tuning (SFT) runs of 1M chats with different data orders. A run counts as *learned* when its exact accuracy reaches 0.9.

![Grouped bars: for each of 10 pretraining seeds, how many of 5 SFT runs learned, for d7loop and d10.](figures/format-sample/learned_by_seed.svg "**Figure 1.** SFT runs that learned the cup game, per pretraining seed. d7loop learned in 43 of 50 runs, d10 in 20 of 50.")

The looped model learns on 9 of 10 pretraining seeds (at least 3 of 5 runs), the untied model on 4. When both learn, the looped model also gets there earlier:[^-early]

| Model | Runs that learned | Median chats to reach 0.9 |
| :--- | :---: | :---: |
| d7loop (looped) | 43 / 50 | 550k |
| d10 (untied) | 20 / 50 | 650k |

Accuracy is the fraction of chats whose final answer is exact:

$$
\text{exact} = \frac{1}{N} \sum_{i=1}^{N} \mathbb{1}\left[\hat{y}_i = y_i\right]
$$

## What's next

- Codeexec and Gift runs on the same ten seeds.
- The small pair (d6loop vs. d8).

[^compute]: Both do 10 layer passes per token: 2 prelude layers, a 3-layer core run twice, and 2 coda layers. d7loop shares the core's weights across the two runs (55.4M parameters); d10 does not (70.1M). Both were pretrained on 3.5B tokens.

[^-why]: Margin comment: a looser aside, unnumbered and in italics. Use these for asides that aren't citations.

[^chance]: Runs that don't learn stay near 0.35–0.40 exact on 1–64 swaps, because short swap lists can be solved without the carried state.

[^-early]: The timing gap is significant (Mann-Whitney p = 0.008). It may be an underestimate: runs stop at 1M chats, so a late d10 run counts as "didn't learn".
