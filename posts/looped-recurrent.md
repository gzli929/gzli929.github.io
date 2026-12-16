---
title: On Latent Reasoning: Combining Looped and Recurrent Transformers
date: 2026-12-16
---

**Acknowledgements**: We thank [Ying Feng](https://yinggggfeng.github.io/) for providing feedback on an early draft and [BlueDot Impact](https://bluedot.org/) for a grant supporting the compute in this work. LLMs were used for discussion, implementing experiments, and generating figures; all writing in this blog is typed using my fingers.

## 1. Introduction

There has been recent interest in improving the reasoning efficiency of LLMs by thinking in latent space instead of chain-of-thought. This blog studies the combination of two classes of architectures, looped transformers and recurrent transformers, which were introduced for improved latent reasoning. In looped transformers, a subset of the layers are applied multiple times to increase the effective depth of the transformer without increasing the number of parameters. In recurrent transformers, a subset of the hidden layer activations for generating token $t$ are passed forward as input for generating token $t+1$. See the figure below for an illustration. 

![](figures/looped-recurrent/architecture.svg "**Figure 1.** Left: a looped transformer runs its core layers (layers $i$ to $j$) multiple times per token; the layers before and after the core run once. Right: a recurrent transformer feeds a later layer's hidden state at token $t$ into an earlier layer at token $t+1$.")

In a recent [blogpost](https://waxhn.com/posts/fbt-chain/), it was shown that recurrent transformers are able to solve a basic reasoning task without using any chain-of-thought. The task is simple: you have five cups, one cup has a ball in it, and you want to keep track of which cup contains the ball after a sequence of $n$ swaps. There are some [hardness results](https://arxiv.org/abs/2404.08819) showing that this task can't be computed in one forward pass using a low-depth transformer, which suggests that the recurrent transformer learned to use the recurrent hidden state for reasoning. Specifically, their experiments used the [Full-Bandwidth Transformer](https://arxiv.org/abs/2608.08888) architecture, where the final hidden state is passed as input to the first transformer layer.



In this post, we show that looped transformers learn to use the recurrent hidden state more efficiently than plain transformers under matched compute. [^-core] Our looped transformers follow the design of [Geiping et al. (2025)](https://arxiv.org/abs/2502.05171) which loops only the middle subset of layers, called the core layers, and our recurrent transformers feed the final hidden state of the core layers at token $t$ as input to the core layers at token $t+1$, which is similar to [$\text{T}^2\text{MLR}$](https://arxiv.org/abs/2607.15178). Since both the looped and recurrent transformers pass the final hidden state of the core layers as input to the first core layer, we believed that it would be easier to learn how to use the hidden states in the recurrence.

[^-core]: The design choice is partly influenced by the [J-Space](https://www.anthropic.com/research/global-workspace), which gives evidence that the middle layers serve as a workspace whereas the early and late layers are for encoding and decoding.


## 2. Experimental Setup

We compare looped transformers with compute-matched plain transformers, both with a recurrent state. Specifically, we compare the following two model pairs:
* a 6-layer model with 2 middle layers run twice vs. an 8-layer model.
* a 7-layer model with 3 middle layers run twice vs. a 10-layer model.

[^-RL] The architecture is shown in the figure below; we describe the details, including how the recurrent state is used, in Appendix A. We pre-train each model on 50 tokens/parameter on a subset of [ClimbMix](https://arxiv.org/abs/2504.13161), where parameter counts are based on the plain transformer. Then we post-train each of these models on solving three synthetic tasks without using chain-of-thought, as described below. 

[^-RL]: In our experiments, RL only helps after SFT already learns to use latent state. This may be a limitation of how we are doing RL, but because our main focus is testing how fast the models learn to use the latent state, we don't show any experiments with RL.

![](figures/looped-recurrent/compute_matched.svg "**Figure 2.** The two compute-matched pairs, unrolled into layer applications for one token. Each box is a transformer block, so both models in a pair use the same compute per token. In the looped models (blue), repeated layer numbers are shared weights; the plain models (orange) give each core pass its own layers. In all four models, the state at the end of core pass 2 at token $t$ is fed into the start of core pass 1 at token $t+1$.")

We use the following three simple tasks to test our model's reasoning abilities without chain-of-thought. 
1. **S5-cups:** A ball starts under one of five cups and pairs of cups are swapped $n$ times. The cups are numbered and each line specifies the pair of cups by number. The model needs to track which cup the ball is under.
2. **S5-gifts:** Five people start with gifts and they exchange these gifts in pairs $n$ times. The gift exchanges are specified in two ways: direct ("Ann and Cal trade.") and indirect ("The lamp and the drum swap owners."). The model needs to track which person has which gift. 
3. **S5-code:** A program initializes five variables and there are $n$ lines of code updating the variables. Variables are updated in three ways: constant updates `x+=3`, variable updates `x-=y`, and conditional updates `if x>z:y-=2` or `if x>y:z+=y`. The model needs to track the variable values (mod 10).

The first is the standard S5 task and the other two are more complex generalizations of the task. As mentioned before, this task is provably unsolvable in low-depth transformers, so they force latent reasoning. Small examples are shown below.

![](figures/looped-recurrent/task_examples.svg "**Figure 3.** A small example of each task. These examples have $n$ = 5, 4 and 7; training uses up to 64 swaps, 32 exchanges and 100 lines of code.")

In order to teach the models to use the latent state for these tasks, we post-train them on 2M SFT examples with hints. For S5-cups, there is a hint after a random [^-random] subset of the lines stating which cup currently contains the ball. For S5-gifts, there is a hint after a random subset of the lines stating which gift the pair has after the exchange. For S5-code, there is a hint after a random subset of the lines stating the value of the variable which was updated. Crucially, only a random sample of the lines have the hint: this teaches the model not only to predict the hint but also to store it in the latent state in case it is not written down. See below for what the example reasoning traces which the model is post-trained on look like.

[^-random]: For each SFT example, $p$ is sampled uniformly in $[0,1]$; each line is then given a hint independently with probability $p$.

![](figures/looped-recurrent/sft_examples.svg "**Figure 4.** An SFT reasoning trace for each example in Figure 3. The model restates every line, and a random subset of lines are followed by a hint giving the state it just changed (shown in color).")

## 3. Evaluation and Results

To evaluate the models' ability to reason without chain-of-thought, we prefill the reasoning trace by restating every line just like in the SFT examples, but with $p=0$ so there are no hints. We then force the model to answer right after, so that the model can't use any chain-of-thought. Since there is no way to write hints after each line, the only way to answer correctly is to use the recurrent state to track the task objectives while processing the prefilled reasoning trace. Indeed, the post-trained models stayed at near-chance when not using the recurrent state.



![](figures/looped-recurrent/eval_examples.svg "**Figure 5.** Evaluation on the examples in Figure 3. The model's turn is prefilled with every line restated with no hints followed by \"=\"; this is marked in gray. The model only generates the answer token, which is marked in blue.")

For each of our looped vs. plain model comparisons, we use many random seeds[^-seed]. We use 10 random seeds for pre-training the models; these 10 pre-trained models are reused across our 3 tasks. For each task, we use 5 random seeds for post-training each pre-trained model on the 2M reasoning traces. We then evaluate these 50 post-trained models, as described above, on a test set consisting of the longer problems in each of the three tasks. We say a model "learns" a task if they achieve at least 90% accuracy on the test set, and we compare below how often and how fast the 50 post-trained models learn each task.


[^-seed]: Even with the random seed fixed, we found that the randomness from GPUs can change whether or not a given run learns to use the latent state within 2M examples.

Across the three tasks and two model sizes, we found that the looped models learned to use the latent state for reasoning faster and more consistently. For the two easier tasks, S5-cups and S5-gifts, both the looped and plain models are able to solve the tasks using only latent reasoning, but the looped models learned it with significantly fewer SFT examples. For the more difficult task, S5-code, the plain models are barely able to learn within the 2M SFT examples while the looped models can. If given more SFT examples, we believe the plain models would also learn this task and the pattern would be similar to S5-cups and S5-gifts.

![](figures/looped-recurrent/learned_vs_data.svg "**Figure 6.** Number of runs that have learned each task after a given number of SFT examples, out of 50 per model. A run has learned once its accuracy with no hints reaches 0.9 on the longer problems: 33–64 swaps (S5-cups), 17–32 lines (S5-gifts) or 51–100 lines (S5-code).")

## 4. Discussion and Related Work

We showed that recurrent transformers are able to solve a variety of synthetic reasoning tasks using only their latent states and that looped transformers learn to use latent states more easily, even with matched compute. The post-training procedure which taught the models to use latent states is non-standard and specialized to the synthetic tasks, so our results don't immediately generalize to standard training. It is an interesting open question to develop a generic approach for improving latent reasoning in standard reasoning tasks. 

There has been a lot of recent work on looped transformers, especially with the release of Inkling 2 Mini and the rumors about frontier models. Our main observation is that recently introduced architectures for recurrent transformers share a lot of similarities with looped transformers in terms of how their hidden states are used. Given these similarities, we think these two architectural advances should be studied alongside each other for maximum benefit.


## Appendix A: Architecture Details

In this section, we provide the detailed architecture for our experiments, which is illustrated in Figure 2. The plain transformers (d8 and d10) we use follow nanochat-style transformers, with the following parameter settings:

| Model | Width | Depth | Effective depth | Parameters |
|---|---|---|---|---|
| d8 | 512 | 8 | 8 | 41.9M |
| d10 | 640 | 10 | 10 | 70.1M |

The looped transformers (d6loop and d7loop) use the same width as the plain transformers, but run the core layers twice. The prelude layers (before the core) and coda layers (after the core) are exactly the same as in the plain transformer. In particular, the forward and backward passes for both models have matched FLOPs. 

| Model | Width | Depth | Effective depth | Parameters |
|---|---|---|---|---|
| d6loop | 512 | 6 | 8 | 35.7M |
| d7loop | 640 | 7 | 10 | 55.4M |

One important detail is how the models combine states between blocks of layers. Let $e$ denote the hidden state after the prelude layers, $h$ denote the hidden state after the first core pass, and $m$ denote the hidden state after the second core pass. The input to each block of layers is as follows:
* Core block 1: $e$
* Core block 2: $\text{RMSNorm}(h) + e$
* Coda block: $\text{RMSNorm}(m) + e$.

Note that in the looped transformer, the two core blocks have the same parameters whereas in the plain transformer, the two core blocks have different parameters. This follows the architecture choices made in [Chen et al. (2026)](https://arxiv.org/abs/2609.19107) for comparing looped models and compute-matched plain models.

Next, we detail how the recurrent state is incorporated into both models. We let $e_t$, $h_t$, and $m_t$ denote $e$, $h$, and $m$ when processing the $t$-th token. The only difference for recurrent models is the input to the first core block: in addition to $e_t$, it takes as input $m_{t-1}$, where implicitly $m_0=0$:
* Core block 1: $\text{RMSNorm}(m_{t-1}) + e_t$
* Core block 2: $\text{RMSNorm}(h_t) + e_t$
* Coda block: $\text{RMSNorm}(m_t) + e_t$.

In order to train recurrent models exactly, the forward pass needs to know $m_{t-1}$ from the previous token to process token $t$. This requires processing the tokens sequentially and is extremely inefficient. Instead, we can approximate this by doing $K$ forward passes, where each pass processes all tokens in parallel and token $t$ uses $m_{t-1}$ from the previous pass (zero in the first pass). Our pre-training uses a mix of $K=1,2,3$, following a similar setup to the [Full-Bandwidth Transformer](https://arxiv.org/abs/2608.08888), and our fine-tuning uses $K=3$ throughout.