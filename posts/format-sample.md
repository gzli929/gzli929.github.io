---
title: On Latent Reasoning: Looped and Recurrent Transformers
date: 2026-12-01
---

*This post only sets the blog's format: headings, a figure, side notes, margin comments, a table and math. The numbers are real (Cups runs on pretraining seeds 0–9); the writing is a placeholder.*

## Reasoning in Latent Space

There has been recent interest in improving the reasoning efficiency of LLMs by thinking in latent space instead of chain-of-thought. This post studies the combination of two classes of architectures, looped transformers and recurrent transformers, which were introduced for improved latent reasoning. In looped transformers, a subset of the layers are applied multiple times to increase the effective depth of the transformer without increasing the number of parameters. In recurrent transformers, a subset of the hidden layer activations for generating token $t$ are passed forward as input for generating token $t+1$. See the figure below for an illustration.

[Insert Figure]

In a recent blogpost [blogpost], it was shown that recurrent transformers are able to solve a basic reasoning task without using any chain-of-thought. The task is simple: you have five cups, one cup has a ball in it, and you want to keep track of which cup contains the ball after a sequence of $n$ swaps. This task is provably unsolveable in one forward pass for a low-depth transformer, which implies that the recurrent transformer learned to use the recurrent hidden state for reasoning. Specifically, their experiments used Full-Bandwidth Transformers/Recycler architecture, where the final hidden state was passed as input to the first transformer layer.



In this post, we give some preliminary evidence that looped transformers and recurrent transformers combine well:
we show that looped transformers learn to use the recurrent hidden state more efficiently and consistently than a normal transformer under matched compute. [^-core] Our looped transformers follow the design of [Geiping et al.] which loops only the middle subset of layers, called the core layers and our recurrent transformers feed the final hidden state of the core layers at token $t$ as input to the core layers at token $t+1$. Since looped transformers also feed the final hidden state of the core layers as input to the first core layer during the loop, we believed that it would be easier to learn how to use the hidden states in the recurrence. 

[^-core]: The design choice is partly motivated by the work on the J-Lens, which gives evidence that the middle layers serve as a ... whereas the early and late layers are for encoding and decoding.



[We test this on two pairs of models]

We pre-train each model on 50 tokens/parameter on [dataset].

We test this in the cups task and two more complex variants of it on ten different pre-training seeds.


## Experimental Setup

We use the following three simple tasks to test our model's reasoning abilities without chain-of-thought. 
1. **S5-cups:** A ball starts under one of five cups and pairs of cups are swapped $n$ times. The cups are numbered and each line specifies the pair of cups by number. The model needs to track which cup the ball is under.
2. **S5-code:** A program initializes five variables and there are $n$ lines of code updating the variables. Variables are updated in three ways: constant updates `x+=3`, variable updates `x-=y`, and conditional updates `if x>z:y-=2` or `if x>y:z+=y`. The model needs to track the variable values (mod 10).
3. **S5-gifts:** Five people start with gifts and they exchange these gifts in pairs $n$ times. The gift exchanges are specified in two ways: direct "Alice and Bob swap gifts" and indirect "the kite and the drum swap owners." The model needs to track which person has which gift. 

The first is the standard S5 task and the other two are more complex generalizations of the task. As mentioned before, this task is provably unsolveable in low-depth transformers, so they force latent reasoning.




SFT

[Figure for how the SFT examples look]

How we test latent reasoning.

We do 10 pre-training seeds each. We originally had multiple SFT seeds for each pre-trained model, but found that pre-training seeds mattered much more. With our limited compute, we decided to add more pre-training seeds.

Maybe comment on RL: it only helps after SFT already learns to use latent state. Our main focus is how fast the model learns to use latent state, so we don't spend much time on RL.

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


