---
read_date: null
is_read: false
mastery: null
---

# Embedding 与语义相似度

- **教程 ID：** LM-07
- **所属模块：** 大模型与 LLM 应用开发
- **学习优先级：** P0（核心）
- **前置知识：** [LM-02《Transformer 与大语言模型原理》](02-transformer-and-llm.md)
- **适用范围：** AI 全栈开发、LLM 应用开发、RAG、Agent 开发及工业 AI 应用。
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

Embedding 是连接自然语言与向量计算的重要技术，也是语义搜索、RAG 知识库、Agent 长期记忆和智能推荐系统的重要基础。

传统搜索主要依赖关键词匹配，而基于 Embedding 的语义搜索能够在文本措辞不同的情况下发现具有相关含义的内容。

对于 AI 全栈开发工程师，需要重点掌握以下知识：

- Embedding 的基本概念、向量表示及生成原理。
- 余弦相似度、点积、欧氏距离及向量归一化。
- Embedding 模型的调用、选择与适配。
- Embedding 在 AI 应用中的作用及能力边界。
- 向量质量判断与常见工程问题。

本篇主要讲解文本向量表示与相似度计算，不深入讨论 Embedding 模型训练、向量数据库索引算法以及完整的 RAG 检索流程。

## 2. Embedding 的基本概念

### 2.1 什么是 Embedding

嵌入表示（Embedding）是指将文本、图像、音频等数据映射到向量空间中的数值表示。在大模型应用开发中，Embedding 通常特指由模型生成、用于语义匹配的文本向量。

假设存在一个文本 Embedding 模型：

$$
f_\theta:\mathcal{T}\rightarrow\mathbb{R}^{d}
$$

其中，$\mathcal{T}$ 表示文本输入空间，$\theta$ 表示模型参数，$d$ 表示输出向量的维度。

对于输入文本 $x$，模型生成对应向量：

$$
\mathbf{v}=f_\theta(x)
=[v_1,v_2,\ldots,v_d]
$$

例如：

```text
输入文本：
设备主轴运行温度过高

输出向量：
[0.023, -0.156, 0.087, ..., 0.042]
```

以上向量仅为格式示意。实际 Embedding 通常包含数百至数千个浮点数，其维度取决于模型及输出配置。

Embedding 的核心价值不是简单地将文本转换成数字，而是使文本之间的语义关系能够通过向量之间的数学关系进行近似度量。

### 2.2 语义空间

语义空间（Semantic Space）可以理解为由 Embedding 模型构建的向量空间。模型通过训练，使语义相近或任务相关的文本在该空间中具有较高的相似度。

例如，以下文本可以形成不同的语义聚集区域。

![图 1　文本语义空间的二维概念示意，非真实模型输出或降维实验结果](assets/07-embeddings/01-semantic-space.svg)

*图 1　文本语义空间的二维概念示意，非真实模型输出或降维实验结果*

实际语义空间通常具有很高的维度。向量中的单个维度一般没有明确、独立且固定的人类可解释含义，而是由多个维度共同表达文本特征。

### 2.3 Token Embedding 与 Text Embedding

在 Transformer 中，同样存在 Embedding 的概念，但其用途与语义检索中的 Embedding 不完全相同。

| 表示类型 | 表示对象 | 主要用途 |
|---|---|---|
| Token Embedding | 单个 Token | 模型的初始输入表示 |
| Hidden State | 上下文相关的 Token | 模型内部的信息处理 |
| Text Embedding | 句子、段落或文档片段 | 语义匹配与向量检索 |

Token Embedding 是 Transformer 内部的基础表示，而 Text Embedding 通常是针对语义匹配、信息检索等任务训练或适配得到的文本级表示。

**不能简单地将生成式 LLM 的任意隐藏状态或 Token Embedding 当作高质量的文本检索向量。**

Token Embedding 的具体原理参见 [LM-02《Transformer 与大语言模型原理》](02-transformer-and-llm.md)。

### 2.4 Embedding 与关键词匹配

假设用户搜索：

> 如何解决设备异常发热的问题？

知识库中存在以下内容：

| 文档内容 | 语义相关性判断 |
|---|---|
| 主轴过热故障的原因及处理方法 | 高 |
| 电机温升异常与故障排查 | 高 |
| 设备年度采购计划 | 低 |
| 工厂员工考勤管理制度 | 低 |

虽然前两条文档并未完整包含用户输入的关键词，但它们在语义上与问题相关。

| 对比维度 | 关键词检索 | Embedding 语义检索 |
|---|---|---|
| 匹配依据 | 词项及其统计特征 | 学习得到的向量表示 |
| 同义表达 | 依赖分词、同义词等机制 | 通常具有较好的匹配能力 |
| 精确编号匹配 | 擅长 | 不一定可靠 |
| 语义理解能力 | 相对有限 | 相对较强 |
| 典型技术 | BM25 | 稠密向量检索 |

二者并非替代关系，而是具有互补性。完整的混合检索策略在 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)中介绍。

## 3. Embedding 模型的基本原理

### 3.1 文本向量的生成过程

现代文本 Embedding 模型通常基于 Transformer，也可以采用其他神经网络架构。以常见的单向量文本 Embedding 模型为例，其处理过程如下。

![图 2　典型文本 Embedding 模型的处理流程，具体结构因模型而异](assets/07-embeddings/02-embedding-generation.svg)

*图 2　典型文本 Embedding 模型的处理流程，具体结构因模型而异*

Transformer 首先生成输入序列中各个 Token 的上下文相关隐藏状态，然后通过池化（Pooling）、投影（Projection）等操作获得固定维度的文本表示。

因此，即使两段文本包含不同数量的 Token，在相同模型和输出配置下，也可以获得相同维度的文本向量，从而进行相似度计算。

### 3.2 Pooling：文本表示聚合

假设 Transformer 的输出为：

$$
\mathbf{H}\in\mathbb{R}^{n\times h}
$$

其中，$n$ 为 Token 数量，$h$ 为隐藏状态维度。

Pooling 的作用是将多个 Token 的隐藏状态聚合为一个文本级向量。

| Pooling 方法 | 基本原理 |
|---|---|
| Mean Pooling | 对有效 Token 的隐藏状态求平均 |
| CLS Pooling | 使用特殊分类 Token 对应的隐藏状态 |
| Max Pooling | 对每个特征维度取最大值 |
| Last Token Pooling | 使用最后一个有效 Token 的隐藏状态 |

以 Mean Pooling 为例：

$$
\mathbf{v}=\frac{1}{n}\sum_{i=1}^{n}\mathbf{h}_i
$$

这里假设 $n$ 只统计有效 Token，实际批量计算时通常需要利用 Attention Mask 排除 Padding Token。

不同模型采用的 Pooling 方法不同。使用成熟 Embedding 模型时，应遵循其官方推理配置，而不是自行改变 Pooling 方法。

### 3.3 Embedding 模型如何学习语义关系

许多现代 Embedding 模型采用对比学习（Contrastive Learning）或其他基于文本匹配的训练方法，使相关文本获得较高的相似度，使不相关文本获得较低的相似度。

例如：

![图 3　Embedding 模型学习相关性表示的基本思想](assets/07-embeddings/03-contrastive-learning.svg)

*图 3　Embedding 模型学习相关性表示的基本思想*

实际训练还可能使用难负样本（Hard Negative），即表面上与查询高度相关、但实际上不符合目标语义的文本，以增强模型的区分能力。

Embedding 的语义表达能力主要来自训练数据、训练目标和模型结构，而不是相似度计算公式本身。

对于 AI 全栈开发岗位，理解上述训练思想即可，通常不需要深入推导对比学习损失函数或实现模型训练过程。

## 4. 向量相似度与距离度量

Embedding 模型负责将文本映射为向量，而相似度计算负责衡量向量之间的相关程度。两者共同构成语义匹配的基础。

设两个 $d$ 维向量分别为：

$$
\mathbf{a}=[a_1,a_2,\ldots,a_d]
$$

$$
\mathbf{b}=[b_1,b_2,\ldots,b_d]
$$

常见的度量方法包括余弦相似度、点积和欧氏距离。

### 4.1 余弦相似度（Cosine Similarity）

余弦相似度通过计算两个向量夹角的余弦值，衡量它们在方向上的一致程度。

$$
\operatorname{cos}(\mathbf{a},\mathbf{b})
=\frac{\mathbf{a}\cdot\mathbf{b}}
{\|\mathbf{a}\|_2\|\mathbf{b}\|_2}
$$

展开后为：

$$
\operatorname{cos}(\mathbf{a},\mathbf{b})
=\frac{\sum_{i=1}^{d}a_ib_i}
{\sqrt{\sum_{i=1}^{d}a_i^2}
\sqrt{\sum_{i=1}^{d}b_i^2}}
$$

对于非零实数向量，余弦相似度的理论取值范围为 $[-1,1]$。

![图 4　余弦相似度的几何含义](assets/07-embeddings/04-cosine-similarity.svg)

*图 4　余弦相似度的几何含义*

余弦相似度只关注向量方向，不关注向量长度，因此广泛应用于文本语义相似度计算。

需要注意，余弦相似度为 0 不代表文本一定毫无关联，为 -1 也不代表文本含义一定相反。这些数值首先描述的是向量之间的数学关系。

### 4.2 点积（Dot Product）

点积是将两个向量对应位置的元素相乘后求和。

$$
\mathbf{a}\cdot\mathbf{b}
=\sum_{i=1}^{d}a_ib_i
$$

从几何角度可以表示为：

$$
\mathbf{a}\cdot\mathbf{b}
=\|\mathbf{a}\|_2\|\mathbf{b}\|_2\cos\theta
$$

与余弦相似度不同，点积同时受到向量方向和向量长度的影响，其取值范围没有固定上下界。

点积计算简单，适合通过矩阵乘法批量计算大量向量之间的匹配分数。部分 Embedding 模型也直接使用点积作为训练和检索的评分依据。

### 4.3 欧氏距离（Euclidean Distance）

欧氏距离又称 L2 距离，用于衡量两个向量在空间中的直线距离。

$$
D(\mathbf{a},\mathbf{b})
=\|\mathbf{a}-\mathbf{b}\|_2
=\sqrt{\sum_{i=1}^{d}(a_i-b_i)^2}
$$

欧氏距离的取值范围为 $[0,+\infty)$，数值越小，表示两个向量在空间中越接近。

欧氏距离与余弦相似度的主要区别是：前者关注空间位置之间的距离，后者关注向量之间的方向差异。

![图 5　余弦相似度关注夹角 θ，欧氏距离关注向量端点之间的距离](assets/07-embeddings/05-angle-and-distance.svg)

*图 5　余弦相似度关注夹角 θ，欧氏距离关注向量端点之间的距离*

### 4.4 向量归一化（Normalization）

L2 归一化是指将非零向量转换为长度等于 1 的单位向量，同时保持其方向不变。

$$
\hat{\mathbf{a}}=
\frac{\mathbf{a}}{\|\mathbf{a}\|_2}
$$

例如，对于向量：

$$
\mathbf{a}=[3,4]
$$

其 L2 范数为：

$$
\|\mathbf{a}\|_2=\sqrt{3^2+4^2}=5
$$

归一化后得到：

$$
\hat{\mathbf{a}}=[0.6,0.8]
$$

此时向量长度为 1。

对于两个经过 L2 归一化的向量，存在以下重要关系：

**（1）余弦相似度等于点积。**

$$
\cos(\hat{\mathbf{a}},\hat{\mathbf{b}})
=\hat{\mathbf{a}}\cdot\hat{\mathbf{b}}
$$

**（2）欧氏距离与余弦相似度具有单调对应关系。**

$$
\|\hat{\mathbf{a}}-\hat{\mathbf{b}}\|_2^2
=2-2\cos(\hat{\mathbf{a}},\hat{\mathbf{b}})
$$

因此，当查询向量和所有候选向量均为单位向量时，按照余弦相似度降序、点积降序或欧氏距离升序进行精确排序，可以得到相同的排序结果（忽略浮点误差和并列处理差异）。

这是向量检索中非常重要的数学性质。

部分模型已经在输出阶段完成归一化。例如，[OpenAI 官方文档](https://developers.openai.com/api/docs/guides/embeddings)说明其文本 Embedding 输出为单位长度向量。

需要注意的是，归一化可能消除向量长度包含的信息，因此不应脱离模型设计随意进行归一化。

### 4.5 三种度量方法对比

| 对比维度 | 余弦相似度 | 点积 | 欧氏距离 |
|---|---|---|---|
| 英文名称 | Cosine Similarity | Dot Product | Euclidean Distance |
| 计算依据 | 向量夹角 | 方向与长度 | 空间距离 |
| 取值范围 | [-1, 1] | 无固定上下界 | [0, +∞) |
| 是否受向量长度影响 | 否 | 是 | 是 |
| 匹配程度较高时 | 数值较大 | 数值较大 | 数值较小 |
| 常见用途 | 文本语义匹配 | 向量评分、推荐 | 空间距离度量 |

部分向量数据库返回的是余弦距离（Cosine Distance），而不是余弦相似度。常见定义为：

$$
D_{\cos}=1-\operatorname{cos}(\mathbf{a},\mathbf{b})
$$

因此，在处理检索结果时，需要明确返回值是相似度还是距离，以及对应的排序方向。

**工程上应优先采用 Embedding 模型官方推荐的度量方式，并使其与向量数据库配置保持一致。**

## 5. Embedding 模型的使用与选型

### 5.1 云端模型与本地模型

Embedding 模型主要有两种使用方式：通过云端 API 调用，以及在本地或自有服务器运行模型。

| 对比维度 | 云端 API | 本地部署 |
|---|---|---|
| 代表模型 | OpenAI text-embedding-3 系列 | BGE 系列 |
| 接入成本 | 较低 | 相对较高 |
| 硬件资源 | 由服务商提供 | 自行管理 |
| 数据隐私 | 需考虑外部数据传输 | 可在内网处理 |
| 使用成本 | 通常按调用量计费 | 硬件与运维成本 |
| 典型场景 | 快速开发、通用 AI 应用 | 私有知识库、工业 AI |

具有代表性的模型包括：

| 模型 | 默认稠密向量维度 | 特点 |
|---|---:|---|
| text-embedding-3-small | 1536 | 云端调用、成本相对较低 |
| text-embedding-3-large | 3072 | 云端调用、较强的通用表示能力 |
| BGE-M3 | 1024 | 多语言、支持本地部署及多种检索表示 |

以上模型用于说明不同的技术路线，并非性能排名。OpenAI 第三代 Embedding 模型还支持通过 `dimensions` 参数调整输出维度。参见 [OpenAI — Vector Embeddings](https://developers.openai.com/api/docs/guides/embeddings) 和 [BAAI — BGE-M3](https://huggingface.co/BAAI/bge-m3)。

### 5.2 Embedding API 调用

以 OpenAI Python SDK 为例，生成文本 Embedding 的基本方式如下：

```python
from openai import OpenAI

client = OpenAI()

response = client.embeddings.create(
    model="text-embedding-3-small",
    input="设备主轴运行温度过高"
)

embedding = response.data[0].embedding
```

其中：

- `model`：指定 Embedding 模型。
- `input`：需要转换为向量的文本，也可以传入文本列表进行批量处理。
- `embedding`：模型返回的浮点数向量。

与生成式模型调用不同，Embedding API 的主要输出是数值向量，而不是自然语言回答。

本示例依赖 `openai` Python SDK，并假设已经配置 `OPENAI_API_KEY` 环境变量。通用 SDK 配置、异常处理与密钥管理参见 [LM-04《模型 API 与 SDK》](04-model-apis-and-sdks.md)。

### 5.3 查询向量与文档向量

语义匹配通常包含两种任务。

| 任务类型 | 特点 | 示例 |
|---|---|---|
| 对称语义匹配 | 两侧文本具有相近的表达粒度 | 判断两个问题是否重复 |
| 非对称语义匹配 | 查询与候选文本的长度、功能不同 | 根据简短问题查找设备维修手册 |

对于非对称语义匹配，一些模型针对查询（Query）和文档（Document）设计了不同的输入指令、前缀或编码机制。

例如，Sentence Transformers 提供了 `encode_query()` 和 `encode_document()`，用于按照模型配置分别处理查询文本和文档文本。参见 [Sentence Transformers — Usage](https://www.sbert.net/docs/sentence_transformer/usage/usage.html)。

因此，使用 Embedding 模型时，不仅要关注模型名称，还需要遵循其规定的输入格式和编码方式。

### 5.4 Embedding 模型的选型依据

| 选型维度 | 重点关注 |
|---|---|
| 任务适配性 | 是否针对语义检索、分类或相似文本匹配进行优化 |
| 语言能力 | 中文、英文及跨语言检索能力 |
| 领域适配性 | 是否能够识别专业术语和行业表达 |
| 输出维度 | 向量存储开销及计算成本 |
| 输入长度 | 单次能够处理的最大 Token 数量 |
| 推理性能 | 延迟、吞吐量、批量处理能力 |
| 部署条件 | API 调用、本地部署、数据隐私 |
| 使用成本 | API 费用、硬件资源及运维成本 |

MTEB（Massive Text Embedding Benchmark）是常见的 Embedding 模型评测基准，覆盖检索、分类、聚类、语义文本相似度等任务，可作为模型选型的参考。

但不同任务之间的表现并不完全一致，综合排行榜排名较高的模型，不一定最适合特定业务场景。参见 [MTEB: Massive Text Embedding Benchmark](https://arxiv.org/abs/2210.07316)。

**模型选型应以实际业务数据上的表现为主要依据，而不是单纯追求更大的模型、更高的维度或更高的排行榜排名。**

## 6. Embedding 在 AI 全栈系统中的应用

### 6.1 典型应用场景

| 应用场景 | Embedding 的作用 |
|---|---|
| 语义搜索 | 查找与用户查询相关的文本 |
| RAG 知识库 | 获取与问题相关的外部知识 |
| Agent 长期记忆 | 查找与当前任务相关的历史信息 |
| 语义缓存 | 识别含义相近的历史请求 |
| 智能推荐 | 匹配具有相似特征的内容 |
| 文本去重 | 识别措辞不同但含义接近的文本 |
| 文本聚类 | 将语义相近的文本划分到相同类别 |

这些应用的共同基础是将数据映射为向量，并通过向量之间的相似度建立关联。

### 6.2 Embedding 在 RAG 中的作用

在检索增强生成（Retrieval-Augmented Generation，RAG）系统中，Embedding 主要负责将用户问题和知识库文本映射到兼容的向量空间。

![图 6　Embedding 在 RAG 语义匹配中的作用](assets/07-embeddings/06-rag-embedding.svg)

*图 6　Embedding 在 RAG 语义匹配中的作用*

文档向量通常可以提前生成并保存，而用户问题的向量则在查询时动态生成。这种方式不需要每次查询都重新对全部文档执行模型推理。

需要区分三个组件的职责：

| 组件 | 核心职责 |
|---|---|
| Embedding 模型 | 将文本转换为向量 |
| 向量数据库 | 存储向量并执行高效检索 |
| 生成式 LLM | 根据提供的知识生成回答 |

Embedding 模型不负责回答用户问题，向量数据库也不负责学习文本语义。

向量存储与索引在 [DB-07《向量存储与检索》](../02-data/07-vector-storage-and-retrieval.md)中介绍，完整的 RAG 系统在 [RAG-01《RAG 原理与系统架构》](../06-rag/01-rag-architecture.md)中介绍。

## 7. 工程应用中的关键问题

### 7.1 向量空间一致性

不同 Embedding 模型通常具有不同的向量空间，即使输出维度完全相同，也不能认为其生成的向量可以直接比较。

例如：

```text
模型 A → 1024 维向量
模型 B → 1024 维向量
```

维度相同只说明两个向量具有相同数量的元素，并不意味着这些元素具有相同的表示含义。

在同一个语义检索系统中，应确保查询向量与文档向量来自相互兼容的编码体系，并保持模型版本、输出维度及相关编码配置的一致性。

更换不兼容的 Embedding 模型后，通常需要重新生成知识库中的文档向量。

### 7.2 向量维度与存储成本

在使用 Float32 存储向量时，每个元素占用 4 字节。

对于 $N$ 个 $d$ 维向量，其原始向量数据大小约为：

$$
S=N\times d\times4\ \text{Bytes}
$$

以 100 万条向量为例：

![图 7　100 万条 Float32 向量的理论存储开销，采用十进制 GB，不包含索引、原文及元数据](assets/07-embeddings/07-vector-storage-cost.svg)

*图 7　100 万条 Float32 向量的理论存储开销，采用十进制 GB，不包含索引、原文及元数据*

更高的维度通常意味着更大的存储空间和更多的相似度计算开销，但不一定能够获得更好的语义匹配效果。

### 7.3 相似度不等于准确率

假设某次语义检索得到余弦相似度：

$$
\operatorname{cos}(\mathbf{q},\mathbf{d})=0.85
$$

这并不意味着文档具有 85% 的正确率，也不意味着文档有 85% 的概率能够回答用户问题。

Embedding 相似度通常是用于衡量匹配程度的分数，而不是经过校准的概率。

例如，以下两句话可能具有较高的语义相似度：

> 该设备允许在高温环境下运行。

> 该设备不允许在高温环境下运行。

两者讨论相同的设备运行条件，但表达的结论完全相反。

因此，**语义相关性不等于事实正确性、逻辑一致性或答案充分性。**

不同模型、业务数据及评分方式具有不同的分数分布，不存在适用于所有系统的通用相似度阈值。

### 7.4 Embedding 质量判断

判断 Embedding 模型是否适合某个业务场景，可以选取具有代表性的查询和文本对进行比较。

| 测试类型 | 示例 | 预期表现 |
|---|---|---|
| 同义表达 | 主轴过热／主轴温升异常 | 较高相似度 |
| 问题与答案 | 主轴为何过热／轴承润滑不足可能导致温升 | 较高相关性 |
| 无关文本 | 主轴过热／员工考勤制度 | 较低相似度 |
| 难负样本 | 主轴过热／冷却液温度过高 | 能够根据任务区分 |
| 专业编号 | E102 故障／E103 故障 | 能够识别关键差异 |
| 跨语言文本 | 主轴故障／Spindle failure | 多语言模型应具有较好的匹配能力 |

通过观察正确匹配结果、错误匹配结果以及相关文本的排序情况，可以初步判断模型的业务适配性。

对于需要区分精确编号、否定关系、数值条件等内容的应用，不能完全依赖 Embedding。

完整的检索质量指标与评测方法在 [RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)中介绍。

### 7.5 常见工程问题与解决思路

| 问题 | 可能原因 | 解决思路 |
|---|---|---|
| 向量维度不匹配 | 模型或输出维度配置不一致 | 统一向量配置 |
| 检索结果明显不相关 | 编码体系不一致、模型不适配 | 检查模型配置及业务数据 |
| 长文本的重要信息丢失 | 输入截断或信息过度压缩 | 控制输入长度，合理切分文本 |
| 设备编号匹配错误 | 稠密向量难以区分精确标识 | 结合关键词检索 |
| 相似度普遍偏高 | 模型分数分布或数据特征 | 使用业务样本进行阈值校准 |
| 向量化成本过高 | 重复计算、模型过大 | 批量编码、缓存、合理选型 |
| 更新模型后效果下降 | 新旧向量空间不兼容 | 重新向量化并进行回归评测 |
| 敏感数据泄露风险 | 外部 API 调用或向量数据暴露 | 数据脱敏、访问控制、本地部署 |

Embedding 是一种有损的语义表示，不应将其视为原始文本的无损压缩形式，也不应将向量化视为数据匿名化或加密措施。

## 8. 面向 AI 全栈开发岗位的掌握要求

| 知识点 | 掌握深度 |
|---|---|
| Embedding 与语义空间 | 熟练掌握 |
| Token Embedding 与 Text Embedding 的区别 | 熟练掌握 |
| Pooling 与对比学习 | 理解基本原理 |
| 余弦相似度、点积、欧氏距离 | 熟练掌握 |
| L2 归一化及度量之间的关系 | 熟练掌握 |
| Embedding API 与模型选型 | 熟练掌握 |
| 查询与文档编码方式 | 熟练掌握 |
| 模型兼容性与向量版本管理 | 熟练掌握 |
| Embedding 质量判断 | 熟练掌握 |
| 对比学习损失函数推导 | 了解即可 |
| Embedding 模型训练与微调 | 按岗位需求拓展 |

对于 AI 全栈开发岗位，重点不是独立研发一个新的 Embedding 模型，而是能够正确使用现有模型、解释相似度计算原理、完成技术选型，并判断语义匹配出现问题的原因。

## 9. 知识自检

| 核心问题 | 参考答案 |
|---|---|
| Embedding 是什么？ | 将数据映射到向量空间中的数值表示，用于描述特征及相关关系。 |
| Token Embedding 与 Text Embedding 有什么区别？ | 前者主要用于模型内部的 Token 表示，后者用于文本级语义匹配。 |
| 不同长度的文本为什么可以进行向量比较？ | 模型通过池化等机制将不同长度的输入转换为固定维度的表示。 |
| 余弦相似度与点积有什么区别？ | 余弦相似度只关注方向，点积还受到向量长度影响。 |
| 为什么归一化后可以使用点积替代余弦相似度？ | 单位向量的 L2 范数为 1，余弦相似度公式的分母为 1。 |
| 不同模型产生的相同维度向量可以直接比较吗？ | 通常不可以，因为它们不一定处于兼容的向量空间。 |
| Embedding 维度是否越高越好？ | 不一定，需要综合考虑质量、存储及计算成本。 |
| 相似度为 0.9 是否代表答案正确率为 90%？ | 不代表，相似度分数通常不是经过校准的概率。 |
| 为什么更换 Embedding 模型通常需要重新向量化？ | 新旧模型可能具有不同的向量空间与输出配置。 |
| Embedding 能否完全替代关键词搜索？ | 不能，两者具有互补性，精确编号、专业术语等场景尤其需要关键词匹配。 |

## 参考资料

| 资料 | 主要参考内容 |
|---|---|
| [OpenAI — Vector Embeddings](https://developers.openai.com/api/docs/guides/embeddings) | Embedding API、模型维度、归一化与应用场景 |
| [Sentence Transformers — Usage](https://www.sbert.net/docs/sentence_transformer/usage/usage.html) | 文本编码及模型使用 |
| [Sentence Transformers — Semantic Search](https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html) | 对称与非对称语义搜索 |
| [Sentence-BERT（2019）](https://arxiv.org/abs/1908.10084) | 文本级向量表示及语义匹配原理 |
| [BAAI — BGE-M3](https://huggingface.co/BAAI/bge-m3) | 多语言 Embedding 模型及模型配置 |
| [MTEB: Massive Text Embedding Benchmark](https://arxiv.org/abs/2210.07316) | Embedding 模型的多任务评测 |
| [MTEB GitHub](https://github.com/embeddings-benchmark/mteb) | 评测框架与公开基准 |
