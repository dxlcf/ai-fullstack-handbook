---
read_date: null
is_read: false
mastery: null
---

# Transformer 与大语言模型原理

- **教程 ID：** LM-02
- **所属模块：** 大模型与 LLM 应用开发
- **学习优先级：** P0
- **前置知识：** [LM-01《机器学习与深度学习知识衔接》](01-ml-dl-foundations.md)
- **适用范围：** AI 全栈开发、LLM 应用开发、RAG、Agent 开发及工业 AI 应用。
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

Transformer 是现代大语言模型的核心架构之一。对于 AI 全栈开发工程师而言，理解 Transformer 的目的不是从零训练大模型，而是理解模型如何处理输入、建立上下文关联、学习语言知识以及生成输出，从而更合理地设计 AI 应用系统。

学习完成后，应当能够：

- 理解 Tokenization、Token Embedding 和位置编码。
- 掌握 Attention、Self-Attention 和 Multi-Head Attention 的基本原理。
- 理解 Transformer 的网络结构及三种主要架构。
- 理解大语言模型的预训练与自回归生成机制。
- 理解上下文窗口及其对应用性能、成本和信息处理能力的影响。

本文重点介绍模型的核心计算机制，不展开 Attention 的梯度推导、大规模分布式训练、底层算子实现和模型推理框架部署。

## 2. Transformer 的基本概念

### 2.1 为什么需要 Transformer

在 Transformer 出现之前，自然语言处理广泛使用循环神经网络（Recurrent Neural Network，RNN）及其改进架构 LSTM、GRU。

RNN 按照序列顺序处理数据，将历史信息通过隐藏状态传递到后续位置。这种结构存在两个主要问题：序列计算具有较强的顺序依赖，不利于训练时的并行计算；随着序列长度增加，远距离信息的传递和关联变得更加困难。

2017 年，Vaswani 等人在论文《[Attention Is All You Need](https://arxiv.org/abs/1706.03762)》中提出 Transformer 架构，利用 Attention 机制建立序列内部的信息关联，不再依赖循环结构进行序列建模。

![图 1　RNN 与全连接式双向 Self-Attention 的信息交互方式对比](assets/02-transformer-and-llm/01-rnn-vs-self-attention.svg)

*图 1　RNN 与全连接式双向 Self-Attention 的信息交互方式对比*

Transformer 的主要优势包括：

| 特点 | 含义 |
|---|---|
| 并行计算 | 训练时能够并行处理序列中的多个位置 |
| 长距离关联 | Attention 能够直接建立远距离 Token 之间的关联 |
| 上下文表示 | 根据上下文动态调整每个 Token 的特征表示 |
| 可扩展性 | 可以通过增加层数、隐藏维度等方式扩展模型规模 |

需要注意，Transformer 在训练时具有良好的序列并行能力，但自回归文本生成仍然存在逐步生成的顺序依赖。

### 2.2 Transformer 与 LLM 的关系

Transformer 是一种神经网络架构，而大语言模型（Large Language Model，LLM）是通过大规模数据训练获得语言建模及相关任务能力的模型。

两者并不是同一个概念。

| 概念 | 含义 |
|---|---|
| Transformer | 神经网络架构 |
| LLM | 大规模训练得到的语言模型 |
| 模型参数（Weights） | 通过训练学习得到的权重 |
| Tokenizer | 文本与 Token ID 之间的转换组件 |
| 模型推理（Inference） | 使用已训练模型处理输入并生成输出 |
| LLM API | 应用程序访问模型能力的服务接口 |

目前许多主流生成式大语言模型采用 Transformer 或其改进架构，但并非所有 Transformer 模型都是大语言模型，也并非所有语言模型都必须采用 Transformer。

## 3. Tokenization 与输入表示

Transformer 无法直接对自然语言字符串进行矩阵计算，因此需要先将文本转换为数值形式。

### 3.1 Token 与 Tokenization

Token 是语言模型处理文本的基本单位。分词（Tokenization）是将原始文本转换为 Token 序列，并进一步映射为整数 ID 的过程。

Token 不一定对应一个完整单词或一个汉字，也可能是子词、字节、标点符号、空格或特殊符号。

![图 2　文本分词与 ID 映射过程，切分方式和 ID 均为示意](assets/02-transformer-and-llm/02-tokenization.svg)

*图 2　文本分词与 ID 映射过程，切分方式和 ID 均为示意*

Tokenizer 主要负责文本编码（Encoding）和解码（Decoding）。词表（Vocabulary）定义了 Token 与整数 ID 的对应关系。

常见分词算法包括：

| 算法 | 核心思想 |
|---|---|
| BPE（Byte Pair Encoding） | 逐步合并频繁出现的相邻符号 |
| WordPiece | 根据统计评分构建子词词表 |
| Unigram | 从较大的候选词表中筛选子词，并基于概率选择切分方式 |

子词分词能够在控制词表大小的同时，提高模型处理罕见词、专业术语及不同语言文本的能力。参见 [Hugging Face — Tokenization Algorithms](https://huggingface.co/docs/transformers/main/en/tokenizer_summary)。

模型还可能使用特殊 Token：

| 特殊 Token | 作用 |
|---|---|
| BOS | 标记序列开始 |
| EOS | 标记序列结束 |
| PAD | 填充序列，使批次内的序列长度一致 |
| UNK | 表示无法识别的内容 |
| Role / Control Token | 标记消息角色、消息边界等控制信息 |

不同模型具有不同的词表、分词规则及特殊 Token 定义，并不一定使用上述全部 Token。

**Token 是大模型应用中衡量输入长度、输出长度、上下文容量及 API 用量的重要单位。** 相同文本经过不同 Tokenizer 处理，得到的 Token 数量可能不同，因此不能简单地按照字符数或单词数判断模型输入长度。

### 3.2 Token Embedding

Token ID 本身只是整数编号，不具备直接的语义信息。

模型通过词嵌入（Token Embedding）将每个 Token ID 映射为一个可学习的稠密向量。

假设模型具有以下配置：

- 词表大小（Vocabulary Size）：32,000。
- 隐藏表示维度（Hidden Size）：4,096。

则词嵌入矩阵为：

$$
E\in\mathbb R^{32000\times4096}
$$

对于 Token ID $i$，其初始向量表示为：

$$
\mathbf e_i=E[i]
$$

![图 3　通过 Token ID 查询词嵌入矩阵，获得对应向量](assets/02-transformer-and-llm/03-token-embedding.svg)

*图 3　通过 Token ID 查询词嵌入矩阵，获得对应向量*

假设输入序列包含 $n$ 个 Token，模型隐藏维度为 $d_{\text{model}}$，经过 Embedding 后得到：

$$
X\in\mathbb R^{n\times d_{\text{model}}}
$$

这些向量随后进入 Transformer 网络进行计算。

需要区分以下三种表示：

| 表示类型 | 含义 |
|---|---|
| Token Embedding | Token 的初始向量表示 |
| Hidden State | 经过网络层处理后的上下文相关表示 |
| Text Embedding | 用于表示整段文本、支持语义相似度计算的向量 |

同一个 Token 在不同句子中通常具有相同的初始 Token Embedding，但经过 Transformer 处理后，其隐藏状态可以不同。

面向语义检索的 Embedding 模型及相似度计算在 [LM-07《Embedding 与语义相似度》](07-embeddings.md)中介绍。

### 3.3 位置编码

Self-Attention 本身不包含充分的序列位置信息，因此 Transformer 需要通过位置编码（Positional Encoding）或其他位置机制感知 Token 的顺序和相对位置。

例如：

> 设备启动后关闭电源。
>
> 关闭电源后启动设备。

两句话使用了相近的词语，但顺序不同，表达的操作含义也不同。

常见位置机制包括：

| 位置机制 | 基本原理 |
|---|---|
| 正弦位置编码 | 利用不同频率的正弦、余弦函数表示位置 |
| 可学习位置编码 | 通过训练学习不同位置对应的向量 |
| RoPE（Rotary Position Embedding） | 通过旋转 Query 和 Key 向量，将位置信息引入 Attention 计算 |

原始 Transformer 使用正弦位置编码，许多现代大语言模型使用旋转位置编码（RoPE）。RoPE 能够使 Attention 分数包含相对位置信息。参见 [RoFormer](https://arxiv.org/abs/2104.09864)。

对于应用开发岗位，理解位置机制的作用即可，不必深入推导旋转矩阵和三角函数性质。

## 4. Attention 注意力机制

### 4.1 Attention 的基本思想

注意力机制（Attention Mechanism）的核心思想是：**根据当前信息的需求，对其他位置的信息进行动态加权和聚合。**

例如：

> 主轴发生异常，因为它的振动幅值持续升高。

模型在处理“它”时，需要结合上下文判断其指代的是“主轴”，而不是其他对象。

![图 4　Attention 对上下文信息进行动态加权，非真实模型测量结果](assets/02-transformer-and-llm/04-attention-weighting.svg)

*图 4　Attention 对上下文信息进行动态加权，非真实模型测量结果*

Attention 并不是简单地选出一个最重要的 Token，而是根据计算得到的权重，对多个位置的向量进行加权聚合。

### 4.2 Query、Key 与 Value

Transformer 使用 Query（Q）、Key（K）和 Value（V）组织 Attention 计算。

| 概念 | 中文含义 | 直观理解 |
|---|---|---|
| Query（Q） | 查询向量 | 当前位置需要什么信息 |
| Key（K） | 键向量 | 各个位置具有怎样的匹配特征 |
| Value（V） | 值向量 | 各个位置实际提供什么信息 |

在 Self-Attention 中，Q、K、V 都由同一个输入隐藏状态矩阵 $X$ 经过不同的线性投影得到：

$$
Q=XW_Q
$$

$$
K=XW_K
$$

$$
V=XW_V
$$

其中 $W_Q$、$W_K$、$W_V$ 是模型通过训练学习得到的参数矩阵。

Query 与 Key 用于计算匹配程度，Value 用于提供需要聚合的信息。

### 4.3 缩放点积注意力

缩放点积注意力（Scaled Dot-Product Attention）是 Transformer 的核心计算机制。

$$
\boxed{
\operatorname{Attention}(Q,K,V)
=
\operatorname{softmax}
\left(\frac{QK^\mathsf T}{\sqrt{d_k}}\right)V
}
$$

其中，$d_k$ 为 Query 和 Key 的向量维度，Softmax 沿 Key 所在的位置维度执行。

整个过程可以分为四个步骤：

![图 5　缩放点积注意力的计算流程，省略 Mask 等操作](assets/02-transformer-and-llm/05-scaled-dot-product-attention.svg)

*图 5　缩放点积注意力的计算流程，省略 Mask 等操作*

1. 通过 $QK^\mathsf T$ 计算各个位置之间的匹配分数。
2. 除以 $\sqrt{d_k}$，避免维度增加时点积尺度过大，使 Softmax 过度饱和。
3. 通过 Softmax 将匹配分数转换为注意力权重。
4. 使用权重对 Value 向量进行加权求和，得到新的表示。

从张量维度理解，假设单个 Attention Head 处理 4 个 Token，每个向量维度为 64，则有：

| 变量 | 形状 | 含义 |
|---|---|---|
| Q | (4, 64) | 查询矩阵 |
| K | (4, 64) | 键矩阵 |
| V | (4, 64) | 值矩阵 |
| QKᵀ | (4, 4) | 位置之间的匹配分数 |
| Attention Weights | (4, 4) | 注意力权重 |
| Attention Output | (4, 64) | 聚合后的表示 |

### 4.4 Self-Attention 与 Cross-Attention

Attention 可以根据 Q、K、V 的来源进行分类。

| 类型 | Q 的来源 | K、V 的来源 | 主要用途 |
|---|---|---|---|
| Self-Attention | 当前序列 | 当前序列 | 建立序列内部关联 |
| Cross-Attention | 一个序列 | 另一个序列 | 建立不同序列之间的关联 |

Self-Attention 用于学习同一序列内部的上下文关系；Cross-Attention 则可以用于机器翻译、部分多模态模型等需要融合不同来源信息的场景。

### 4.5 Attention Mask

注意力掩码（Attention Mask）用于限制哪些位置之间允许进行 Attention 计算。

生成式大语言模型通常使用因果掩码（Causal Mask），使每个位置只能访问当前位置及之前的位置，而不能访问未来位置。

![图 6　自回归语言模型的因果注意力掩码](assets/02-transformer-and-llm/06-causal-mask.svg)

*图 6　自回归语言模型的因果注意力掩码*

包含加性 Mask 的 Attention 公式为：

$$
\operatorname{Attention}(Q,K,V)=
\operatorname{softmax}
\left(\frac{QK^\mathsf T}{\sqrt{d_k}}+M\right)V
$$

允许访问的位置对应 $M_{ij}=0$，禁止访问的位置对应 $M_{ij}=-\infty$。经过 Softmax 后，被屏蔽位置的权重为零。

此外，Padding Mask 可以用于避免模型将填充位置视为有效输入。

因果掩码使语言模型能够在训练时并行计算多个位置的预测结果，同时避免获取未来答案。

### 4.6 Multi-Head Attention

多头注意力（Multi-Head Attention，MHA）通过多组不同的 Q、K、V 投影，并行执行多个 Attention Head，再将结果拼接并进行线性变换。

![图 7　多头注意力的基本结构](assets/02-transformer-and-llm/07-multi-head-attention.svg)

*图 7　多头注意力的基本结构*

不同 Attention Head 可以学习不同特征子空间中的信息关联，例如语法关系、指代关系及局部或长距离依赖。但不能认为每个 Head 都具有固定且可明确解释的语义职责。

现代大语言模型还可能使用以下变体：

| 类型 | 核心区别 |
|---|---|
| MHA | 每个 Query Head 具有对应的 Key、Value Head |
| MQA（Multi-Query Attention） | 多个 Query Head 共享一组 Key、Value Head |
| GQA（Grouped-Query Attention） | 将 Query Head 分组，每组共享 Key、Value Head |

MQA 和 GQA 可以减少 Key、Value 相关的存储需求，降低推理时 KV Cache 的内存开销。参见 [Hugging Face — Llama](https://huggingface.co/docs/transformers/model_doc/llama)。

## 5. Transformer 网络架构

### 5.1 Transformer Block

Transformer 通常由多个重复堆叠的 Transformer Block 构成。

以下以现代 Decoder-only 模型常见的 Pre-Norm 结构为例。

![图 8　Decoder-only Transformer Block 的典型结构](assets/02-transformer-and-llm/08-transformer-block.svg)

*图 8　Decoder-only Transformer Block 的典型结构*

Transformer Block 主要包含以下组件：

| 组件 | 核心作用 |
|---|---|
| Attention | 建立不同 Token 之间的信息关联 |
| FFN（Feed-Forward Network） | 对每个位置的特征进行非线性变换 |
| Residual Connection | 保留输入信息，改善深层网络的训练 |
| Normalization | 调整隐藏状态的数值尺度，提高训练稳定性 |

其中，前馈网络（FFN）通常由线性层和非线性激活函数构成：

$$
\operatorname{FFN}(X)
=
\phi(XW_1+b_1)W_2+b_2
$$

Attention 和 FFN 具有不同的职责：Attention 负责不同 Token 位置之间的信息交互，FFN 则在每个位置内部独立进行特征变换。

残差连接（Residual Connection）的基本形式为：

$$
Y=X+F(X)
$$

归一化操作常见的实现包括 LayerNorm 和 RMSNorm。

原始 Transformer 与现代 LLM 在归一化位置、激活函数、位置编码及 Attention 结构上可能存在差异，但基本计算思想是一致的。

### 5.2 Transformer 的三种主要架构

原始 Transformer 由编码器（Encoder）与解码器（Decoder）组成。在后续发展过程中，形成了三种主要架构。

![图 9　三种 Transformer 架构的简化对比，Encoder-Decoder 的目标序列输入未画出](assets/02-transformer-and-llm/09-transformer-architectures.svg)

*图 9　三种 Transformer 架构的简化对比，Encoder-Decoder 的目标序列输入未画出*

| 架构 | 信息处理特点 | 代表模型 | 典型用途 |
|---|---|---|---|
| Encoder-only | 双向理解输入上下文 | BERT | 分类、信息抽取、文本表示 |
| Decoder-only | 基于因果注意力进行自回归建模 | GPT、Llama | 对话、文本生成、代码生成 |
| Encoder-Decoder | 编码输入序列，再结合编码结果生成目标序列 | T5、BART | 翻译、摘要、序列转换 |

三种架构具有不同的典型用途，但并非严格限制模型能够执行的任务。参见 [Hugging Face — How do Transformers work?](https://huggingface.co/learn/llm-course/chapter1/4)。

对于 AI 全栈开发岗位，应重点掌握 **Decoder-only 架构**，同时理解 Encoder-only 架构在文本表示和检索相关任务中的作用。

### 5.3 Decoder-only 大语言模型的整体结构

![图 10　Decoder-only 大语言模型的输入、计算与输出流程](assets/02-transformer-and-llm/10-decoder-only-llm.svg)

*图 10　Decoder-only 大语言模型的输入、计算与输出流程*

语言模型输出头（Language Model Head，LM Head）负责将隐藏状态映射为词表中各个候选 Token 的预测分数。

假设隐藏维度为 $d_{\text{model}}$，词表大小为 $V$，则输出可以表示为：

$$
Z=HW_{\text{out}}
$$

其中：

$$
W_{\text{out}}\in\mathbb R^{d_{\text{model}}\times V}
$$

对于包含 $n$ 个位置的序列，输出矩阵 $Z$ 的形状为 $(n,V)$。其中每一行表示对应位置对下一个 Token 的预测分数，即 Logits。

## 6. 大语言模型的训练与生成原理

### 6.1 自回归语言建模

自回归（Autoregressive）语言模型的核心任务是根据已有 Token 序列预测下一个 Token。

对于序列：

$$
x_1,x_2,\ldots,x_T
$$

其联合概率可以分解为：

$$
P(x_1,\ldots,x_T)
=
\prod_{t=1}^{T}P(x_t\mid x_{<t})
$$

其中 $x_{<t}$ 表示位置 $t$ 之前的所有 Token，首个位置可以使用序列起始标记作为条件。

例如，输入“设备出现”，模型需要预测后续可能出现的 Token，如“异常”“故障”“报警”等。

这也是因果语言建模（Causal Language Modeling，CLM）的基本思想。

### 6.2 预训练

预训练（Pre-training）是利用大规模训练数据学习模型基础能力的过程。

对于自回归语言模型，训练数据本身就可以构造下一个 Token 的预测目标，因此不需要为每个训练样本人工编写标签。这属于自监督学习（Self-supervised Learning）。

![图 11　自回归预训练中的输入与预测目标错位关系，Token 切分为示意](assets/02-transformer-and-llm/11-next-token-pretraining.svg)

*图 11　自回归预训练中的输入与预测目标错位关系，Token 切分为示意*

训练目标通常采用交叉熵损失：

$$
\mathcal L(\theta)
=
-\frac{1}{T-1}
\sum_{t=2}^{T}
\log P_\theta(x_t\mid x_{<t})
$$

模型通过反向传播和优化器不断调整参数，提高真实后续 Token 的预测概率。

在大规模训练过程中，模型逐步学习语言结构、语义关系、事实关联以及能够迁移到其他任务的表示和能力。

预训练之后，模型还可能经过后训练（Post-training）。

| 阶段 | 主要作用 |
|---|---|
| 预训练（Pre-training） | 学习基础语言建模能力和知识表示 |
| 监督微调（SFT） | 提高指令遵循、问答及特定任务能力 |
| 偏好对齐（Preference Alignment） | 使模型输出更符合预期偏好与行为要求 |

具体训练流程因模型而异。模型训练和微调方法在 [LM-12《模型训练与微调概览》](12-training-and-finetuning.md)中进一步介绍。

### 6.3 自回归生成

训练完成后，模型通过逐步预测下一个 Token 生成文本。

![图 12　自回归文本生成过程，Token 切分为示意](assets/02-transformer-and-llm/12-autoregressive-generation.svg)

*图 12　自回归文本生成过程，Token 切分为示意*

每轮生成通常包括以下过程：模型计算 Logits，根据生成策略选择下一个 Token，将新 Token 追加至序列，然后继续执行下一轮生成，直到满足终止条件。

训练时已有完整目标序列，因此可以并行计算多个位置的预测；推理时未来 Token 尚未确定，因此普通自回归生成必须按照依赖顺序逐步进行。

生成策略、Temperature、Top-k、Top-p、KV Cache 和终止条件在 [LM-03《文本生成与模型推理》](03-generation-and-inference.md)中系统介绍。

## 7. 上下文窗口与模型能力边界

### 7.1 上下文窗口

上下文窗口（Context Window）是模型在一次处理过程中能够容纳的 Token 序列长度上限。

在典型的对话式应用中，上下文可能包含系统指令、历史消息、当前用户问题、检索文档、工具定义、工具返回结果以及生成的 Token。

![图 13　上下文窗口的 Token 预算示例，非具体模型配置](assets/02-transformer-and-llm/13-context-budget.svg)

*图 13　上下文窗口的 Token 预算示例，非具体模型配置*

对于输入与输出共享上下文窗口的生成模型，可以将预算简化表示为：

$$
T_{\text{input}}+T_{\text{output}}
\leq T_{\text{context}}
$$

模型服务还可能单独规定最大输入长度、最大输出长度以及其他 Token 限制，因此实际预算应以具体模型的接口规范为准。

上下文窗口并不等于模型的长期记忆。普通模型推理只能利用当前可访问的上下文及已有模型参数。历史会话、用户信息和外部业务数据通常需要应用系统负责存储、选择与传入，或者由模型服务代为管理。

### 7.2 Attention 的计算复杂度

对于长度为 $n$ 的序列，标准全连接式 Self-Attention 需要计算规模为 $n\times n$ 的注意力关系。

在固定向量维度的条件下，其 Attention 计算复杂度随序列长度呈二次增长：

$$
O(n^2)
$$

![图 14　标准稠密 Attention 的理论矩阵规模随序列长度的增长趋势，K 按 1,000 计算，非实际性能测试](assets/02-transformer-and-llm/14-attention-complexity.svg)

*图 14　标准稠密 Attention 的理论矩阵规模随序列长度的增长趋势，K 按 1,000 计算，非实际性能测试*

例如，序列长度从 4,000 增加到 8,000 时，对应的完整注意力分数矩阵规模增加至原来的四倍。

但这不意味着端到端推理延迟或显存一定增加四倍。实际资源消耗还受到模型结构、因果掩码、KV Cache、计算精度、硬件和 Attention 优化实现等因素影响。部分高效 Attention 实现也不需要显式存储完整注意力矩阵。

对于 AI 应用开发，这意味着不能无限制地向模型传入历史对话和业务文档，而应控制上下文规模。

### 7.3 长上下文不等于有效理解

即使模型支持很长的上下文窗口，也不意味着它能够准确使用其中的全部信息。

研究发现，在部分长文本问答和信息检索任务中，当关键信息位于长上下文中间时，模型表现可能下降，这种现象被称为 Lost in the Middle。参见 [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172)。

因此，上下文容量与上下文利用能力是两个不同的概念。

在 RAG、Agent 和长文档分析系统中，除了关注模型能够接收多少 Token，还需要关注输入信息的相关性、质量及组织方式。

具体的上下文选择、压缩与预算管理在 [LM-08《Context Engineering》](08-context-engineering.md)中介绍。

### 7.4 模型参数、上下文与外部知识

大语言模型通过训练将学习到的规律编码在模型参数中，但模型参数不是可以进行精确查询和更新的传统数据库。

| 信息来源 | 存储位置 | 特点 |
|---|---|---|
| 参数化知识 | 模型权重 | 来自训练过程，不能通过普通 API 调用即时更新 |
| 上下文信息 | 当前模型输入 | 可以动态提供，受上下文窗口限制 |
| 外部知识 | 数据库、文档、业务系统等 | 可以独立更新、检索和验证 |

例如，在工业设备故障诊断场景中，模型可能具备轴承故障、振动分析等通用知识，但并不知道某台设备当前的振动数据和最新维修记录。

应用系统需要通过检索或工具调用获取这些信息，并提供给模型。

这也是 RAG 和 Agent 系统存在的重要原因：**大语言模型负责语言理解、生成及相关推理，应用系统负责提供可信知识、业务状态与外部执行能力。**

由于语言模型优化的是语言建模及后续训练目标，而不是逐条验证事实，因此即使生成结果流畅合理，也不能保证其内容真实准确。

## 8. 面向 AI 全栈开发的掌握要求

| 知识点 | 掌握深度 | 工程价值 |
|---|---|---|
| Tokenization | 掌握 | 输入长度、Token 用量和成本控制 |
| Token Embedding | 掌握 | 理解模型输入与向量表示 |
| 位置编码 | 理解 | 理解序列顺序与位置关系 |
| Q、K、V | 掌握 | 理解 Attention 的信息匹配与聚合 |
| Self-Attention | 掌握核心公式 | 理解上下文信息交互 |
| Causal Mask | 掌握 | 理解自回归建模 |
| Multi-Head Attention | 理解 | 理解模型结构与特征表达 |
| Transformer Block | 掌握 | 理解模型内部计算流程 |
| Encoder 与 Decoder | 掌握区别 | 理解不同模型的适用场景 |
| MQA、GQA | 了解 | 理解推理资源优化方向 |
| 预训练与自回归 | 掌握 | 理解模型能力来源和生成机制 |
| 上下文窗口 | 熟练掌握 | RAG、Agent、多轮对话及成本管理 |
| Attention 复杂度 | 理解 | 理解长上下文的资源开销 |
| Attention 梯度推导 | 暂不要求 | 偏模型算法研究 |
| 底层算子与 CUDA | 暂不要求 | 偏 AI Infra 与推理优化 |

对于 AI 全栈开发工程师，学习 Transformer 的合理深度是能够读懂基本模型架构、解释模型运行机制、分析实际应用限制，并在此基础上进行模型选型与 AI 系统设计，而不是完整复现大模型训练过程。

## 9. 知识自检

| 问题 | 参考答案 |
|---|---|
| Transformer 与 LLM 有什么区别？ | Transformer 是神经网络架构，LLM 是通过大规模训练获得语言能力的模型。 |
| Token 是否等于一个单词或汉字？ | 不一定，也可能是子词、字节、空格、标点或特殊符号。 |
| Token ID 与 Token Embedding 有什么区别？ | 前者是整数编号，后者是模型可计算的向量表示。 |
| 为什么 Transformer 需要位置机制？ | 为 Attention 提供序列顺序和位置关系信息。 |
| Q、K、V 分别有什么作用？ | Q 和 K 用于计算匹配程度，V 用于提供被加权聚合的信息。 |
| 为什么 Attention 要除以根号 dₖ？ | 控制点积分数尺度，缓解 Softmax 饱和问题。 |
| Self-Attention 与 Cross-Attention 有什么区别？ | 前者的 Q、K、V 来自同一序列，后者来自不同序列。 |
| 为什么生成式模型需要 Causal Mask？ | 防止当前位置获取未来 Token，满足自回归建模要求。 |
| Attention 与 FFN 有什么区别？ | Attention 负责位置间信息交互，FFN 负责每个位置内部的特征变换。 |
| BERT 与 GPT 的典型架构有什么区别？ | BERT 采用 Encoder-only 架构，GPT 类模型采用 Decoder-only 架构。 |
| 为什么 Transformer 训练可以并行，而文本生成通常需要逐步进行？ | 训练时完整目标序列已知，推理时下一个 Token 依赖此前生成的结果。 |
| 为什么上下文越长，资源开销通常越大？ | 标准稠密 Attention 的计算量随序列长度呈二次增长，其他模型计算和缓存也会带来开销。 |
| 上下文窗口是否等于模型的长期记忆？ | 不等于。上下文是当前可访问的信息，长期记忆通常需要外部系统管理。 |
| 为什么长上下文不能完全替代 RAG？ | 长上下文仍存在容量、成本和信息利用限制，而 RAG 可以针对任务检索相关外部知识。 |
| 为什么模型生成的内容不一定正确？ | 语言建模与后训练目标不能保证生成结果符合真实事实。 |

## 参考资料

| 资料 | 推荐阅读内容 |
|---|---|
| [Attention Is All You Need（2017）](https://arxiv.org/abs/1706.03762) | Transformer 原始架构、Attention、Multi-Head Attention |
| [Hugging Face — LLM Course: How do Transformers work?](https://huggingface.co/learn/llm-course/chapter1/4) | Transformer 三种架构及基本运行机制 |
| [Hugging Face — Tokenization Algorithms](https://huggingface.co/docs/transformers/main/en/tokenizer_summary) | BPE、WordPiece、Unigram 分词算法 |
| [RoFormer: Enhanced Transformer with Rotary Position Embedding（2021）](https://arxiv.org/abs/2104.09864) | 旋转位置编码 RoPE |
| [Hugging Face — Llama](https://huggingface.co/docs/transformers/model_doc/llama) | 现代 Decoder-only 模型配置及 Attention 变体 |
| [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) | 长上下文的信息利用能力与局限性 |
