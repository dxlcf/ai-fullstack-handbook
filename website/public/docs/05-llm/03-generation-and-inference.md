---
read_date: null
is_read: false
mastery: null
---

# 文本生成与模型推理

- **教程 ID：** LM-03
- **所属模块：** 大模型与 LLM 应用开发
- **学习优先级：** P0
- **前置知识：** [LM-02《Transformer 与大语言模型原理》](02-transformer-and-llm.md)
- **适用范围：** AI 全栈开发、LLM 应用开发、RAG、Agent 开发及工业 AI 应用。
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

大语言模型通过预测下一个 Token 实现文本生成，但模型计算得到的预测分数并不直接等于最终输出。从预测分数到完整文本，还需要经历概率转换、解码、采样、终止判断等过程，并利用缓存机制提高推理效率。

对于 AI 全栈开发工程师，理解这些机制有助于合理配置模型参数、控制输出长度、分析生成结果的不确定性，以及优化 AI 应用的响应速度和资源开销。

学习完成后，应当能够：

- 理解自回归文本生成的完整流程。
- 理解 Logits、Softmax 和 Token 概率分布的关系。
- 掌握 Temperature、Top-k、Top-p 等生成参数。
- 理解模型生成的终止条件及输出截断问题。
- 理解 Prefill、Decode 和 KV Cache 的基本原理。
- 理解模型推理的性能指标、幻觉与非确定性。

本文以主流 Decoder-only 大语言模型为例，不深入讨论底层 GPU 算子、分布式推理、推理框架部署和模型训练算法。

## 2. 文本生成的基本原理

### 2.1 模型训练与模型推理

模型推理（Inference）是使用已经训练完成的模型，根据输入计算预测结果的过程。

| 对比维度 | 模型训练（Training） | 模型推理（Inference） |
|---|---|---|
| 核心目标 | 学习模型参数 | 使用模型生成结果 |
| 模型权重 | 持续更新 | 通常保持不变 |
| 前向传播 | 需要 | 需要 |
| 反向传播 | 通常需要 | 通常不需要 |
| 主要关注点 | 损失函数、泛化能力、训练效率 | 输出质量、延迟、吞吐量、成本 |

普通的大模型 API 调用属于模型推理，不会因为用户输入新的知识而直接更新模型权重。

### 2.2 自回归生成

自回归生成（Autoregressive Generation）是指模型根据输入序列及已经生成的 Token，逐步预测下一个 Token。

假设输入序列为 $x$，生成的序列为 $y_1,y_2,\ldots,y_T$，则输出序列的条件概率可以表示为：

$$
P(y_1,\ldots,y_T\mid x)
=
\prod_{t=1}^{T}P(y_t\mid x,y_{<t})
$$

其中，$y_{<t}$ 表示当前生成位置之前已经生成的 Token。

![图 1 自回归生成的逐步依赖关系，Token 切分仅为示意](assets/03-generation-and-inference/01-autoregressive-generation.svg)

*图 1　自回归生成的逐步依赖关系，Token 切分仅为示意*

每次生成的 Token 都会成为后续生成的条件。因此，即使只有某一步选择的 Token 不同，后续生成的内容也可能出现明显差异。

这也是普通自回归模型无法一次性并行生成全部输出 Token 的原因。

### 2.3 完整文本生成流程

![图 2 典型的大语言模型生成流程；流式模式也可以在循环过程中增量返回文本](assets/03-generation-and-inference/02-generation-flow.svg)

*图 2　典型的大语言模型生成流程；流式模式也可以在循环过程中增量返回文本*

其中，Transformer 负责计算候选 Token 的预测分数，解码策略负责决定选择哪个 Token，Tokenizer 则负责文本与 Token ID 之间的转换。

**模型的预测能力与文本生成策略是两个不同层次的概念。** 即使使用相同的模型权重和输入，采用不同的解码策略，也可能得到不同的输出。

## 3. Logits 与概率分布

### 3.1 Logits

Logits 是模型输出头为词表中各个候选 Token 计算的原始预测分数。

假设模型词表大小为 $V$，则当前生成位置的 Logits 为：

$$
\mathbf z=[z_1,z_2,\ldots,z_V]
$$

Logits 可以为正数、负数或零，并不直接表示概率。其数值越大，通常意味着模型对相应 Token 的预测倾向越强。

### 3.2 Softmax

Softmax 可以将 Logits 转换为概率分布：

$$
p_i=\frac{e^{z_i}}{\sum_{j=1}^{V}e^{z_j}}
$$

转换后的概率均为非负数，且所有候选 Token 的概率之和为 1。

例如，假设模型只有四个候选 Token：

![图 3 示例 Logits 与 Softmax 概率分布（近似值）](assets/03-generation-and-inference/03-logits-softmax.svg)

*图 3　Logits 经 Softmax 转换为概率分布，非真实模型预测结果*

获得概率分布后，模型可以选择概率最高的 Token，也可以根据概率进行随机采样。

需要注意，**Token 的预测概率不等于事实正确的概率**。模型对某个 Token 具有较高的预测倾向，并不意味着该 Token 所表达的信息一定真实。

## 4. 文本生成与解码策略

解码（Decoding）是根据模型输出的 Logits 或概率分布选择 Token，并逐步构建输出序列的过程。

不同解码策略主要在输出稳定性、多样性和计算开销之间进行权衡。

### 4.1 Greedy Decoding：贪心解码

贪心解码（Greedy Decoding）在每一步都选择概率最高的 Token。

$$
y_t=\arg\max_i P(i\mid x,y_{<t})
$$

例如，候选 Token 的概率分别为：

| Token | 概率 |
|---|---:|
| 异常 | 50% |
| 故障 | 30% |
| 报警 | 15% |
| 停机 | 5% |

贪心解码会直接选择“异常”。

这种方法简单、稳定，但每一步的局部最优选择并不一定构成全局概率最高的序列，而且在长文本生成中可能出现内容重复等问题。

### 4.2 Random Sampling：随机采样

随机采样（Random Sampling）根据候选 Token 的概率分布随机选择下一个 Token，而不是始终选择概率最高的 Token。

以上表为例，“异常”有 50% 的概率被选中，“故障”有 30% 的概率被选中，其他 Token 同样存在被选中的可能性。

随机采样能够提高生成内容的多样性，但也会增加输出的不确定性。Temperature、Top-k 和 Top-p 是控制采样行为的常见参数。

### 4.3 Temperature：温度参数

Temperature（温度）用于调整 Token 概率分布的集中程度。

引入温度参数后，Softmax 公式变为：

$$
\boxed{
p_i=\frac{e^{z_i/T}}{\sum_{j=1}^{V}e^{z_j/T}}
}
$$

其中，$T>0$ 为 Temperature。

| Temperature | 概率分布变化 | 生成特点 |
|---|---|---|
| 趋近于 0 | 高度集中 | 接近贪心解码 |
| 0 到 1 之间 | 更集中 | 随机性较低 |
| 等于 1 | 保持原始分布 | 按原始概率采样 |
| 大于 1 | 更平坦 | 随机性较高 |

![图 4 不同 Temperature 对概率分布的影响，原始 Logits 固定为 2、1、0、-1](assets/03-generation-and-inference/04-temperature.svg)

*图 4　不同温度下的概率分布变化，原始 Logits 固定为 [2, 1, 0, -1]（交互式示意的静态对比）*

降低 Temperature 会扩大高概率 Token 相对于低概率 Token 的优势；提高 Temperature 则会缩小这种差距。

部分模型 API 允许设置 `temperature=0`，通常表示采用贪心或接近确定性的生成方式，而不是直接在上述公式中令分母为零。

需要注意，Temperature 控制的是采样随机性，而不是模型的知识水平、推理能力或事实准确率。

### 4.4 Top-k Sampling

Top-k 采样只保留概率最高的 $k$ 个候选 Token，对保留的候选项重新归一化后进行采样。

假设设置 `top_k=2`：

![图 5 Top-k 候选 Token 筛选及归一化过程](assets/03-generation-and-inference/05-top-k.svg)

*图 5　Top-k 候选 Token 筛选过程*

当 $k=1$ 时，其效果等同于选择概率最高的 Token（忽略并列等特殊情况）。

Top-k 的主要特点是候选数量固定，但不同生成位置的概率分布可能具有很大差异，因此固定数量的候选项不一定适合所有情况。

### 4.5 Top-p Sampling

Top-p 采样又称核采样（Nucleus Sampling），按照概率从高到低排列候选 Token，选择累计概率首次达到或超过阈值 $p$ 的最小候选集合，再进行归一化和采样。

例如，设置 `top_p=0.9`：

![图 6 Top-p 根据累计概率动态选择候选 Token](assets/03-generation-and-inference/06-top-p.svg)

*图 6　Top-p 根据累计概率动态选择候选 Token*

与 Top-k 不同，Top-p 保留的候选数量可以动态变化。当概率集中时，只需要少量 Token 即可达到阈值；当概率分散时，则可能需要更多候选 Token。

### 4.6 三种采样参数的区别

| 参数 | 控制对象 | 核心作用 |
|---|---|---|
| Temperature | 概率分布形状 | 调整概率的集中程度 |
| Top-k | 候选 Token 数量 | 限制候选集合的大小 |
| Top-p | 候选 Token 累计概率 | 动态筛选候选集合 |

三者可以组合使用。典型的采样过程是先进行 Temperature 缩放，再筛选候选 Token，最后归一化并进行随机采样。具体处理顺序取决于推理框架的实现。

在应用开发中，通常建议优先调整一个主要采样参数，而不是同时大幅修改多个参数，以便判断参数变化产生的实际影响。参见 [Hugging Face — GenerationConfig](https://huggingface.co/docs/transformers/main/en/main_classes/text_generation) 与 [OpenAI — API Reference](https://developers.openai.com/api/reference/resources/responses/methods/create)。

### 4.7 Beam Search：束搜索

束搜索（Beam Search）与贪心解码不同，它在每一步保留多条候选生成序列，并根据累计序列得分筛选和扩展候选序列。

这种方法能够在一定程度上避免局部最优问题，但需要更多计算资源，也不能保证找到全局最优结果。

| 解码策略 | 主要特点 | 典型适用场景 |
|---|---|---|
| Greedy Decoding | 每步选择最优 Token | 简短、稳定的输出 |
| Random Sampling | 按概率随机选择 | 开放式文本生成 |
| Top-k Sampling | 固定候选数量 | 控制采样范围 |
| Top-p Sampling | 动态候选数量 | 通用文本生成、对话 |
| Beam Search | 保留多条候选序列 | 翻译等序列转换任务 |

对于 AI 全栈开发岗位，重点掌握贪心解码和采样参数即可，束搜索了解其基本思想。参见 [Hugging Face — Generation Strategies](https://huggingface.co/docs/transformers/main/en/generation_strategies)。

## 5. 生成控制与终止条件

### 5.1 模型何时停止生成

大语言模型并不是一直生成到上下文窗口耗尽，而是根据模型和推理服务设置的终止条件结束生成。

| 终止条件 | 含义 |
|---|---|
| EOS Token | 模型生成序列结束标记 |
| Stop Sequence | 输出匹配预设的停止字符串 |
| Max Output Tokens | 达到最大生成 Token 数量 |
| Context Limit | 达到模型允许的序列长度限制 |
| Cancellation | 用户或应用主动取消生成 |
| Timeout | 推理或请求超过允许时间 |

其中，EOS 是模型级的特殊 Token，而 Stop Sequence 通常是推理框架或模型服务定义的停止规则，可以涉及多个 Token。

达到长度限制、取消或超时并不意味着模型已经完整回答问题。不同模型服务也可能选择提前拒绝超出上下文限制的请求。

### 5.2 最大输出长度

常见的输出长度控制参数包括：

| 参数名称 | 含义 |
|---|---|
| `max_new_tokens` | 最大新增 Token 数量 |
| `max_length` | 在 Transformers 的 Decoder-only 生成场景中，通常指输入与输出的总长度上限 |
| `max_output_tokens` | 部分模型 API 使用的最大输出预算参数 |
| `max_tokens` | 部分模型 API 使用的生成长度限制参数 |

这些参数名称及具体统计范围并不是统一标准，应以对应模型或服务的接口文档为准。部分推理模型的输出预算还包含不直接展示给用户的推理 Token。

对于输入与输出共享上下文窗口的模型：

$$
T_{\text{input}}+T_{\text{output}}
\leq T_{\text{context}}
$$

最大输出长度设置的是上限，而不是要求模型必须生成指定数量的 Token。参见 [Hugging Face — GenerationConfig](https://huggingface.co/docs/transformers/main/en/main_classes/text_generation) 与 [OpenAI — API Reference](https://developers.openai.com/api/reference/resources/responses/methods/create)。

### 5.3 重复生成控制

模型生成长文本时，可能出现词语、句子或段落的重复。部分模型接口提供以下参数：

| 参数 | 作用 |
|---|---|
| `repetition_penalty` | 调整已经出现过的 Token 的预测分数 |
| `frequency_penalty` | 根据 Token 已出现的频率进行惩罚 |
| `presence_penalty` | 根据 Token 是否已经出现进行惩罚 |
| `no_repeat_ngram_size` | 限制特定长度的连续 Token 序列重复出现 |

过度惩罚重复内容也可能破坏专业术语、代码变量及必要的上下文关联，因此不宜盲目增大惩罚参数。

### 5.4 生成结束不等于任务成功

在实际 AI 应用中，需要区分模型正常结束生成、输出长度截断、请求失败以及业务任务成功。

例如，模型生成 JSON 时达到最大输出长度，可能导致 JSON 不完整；即使模型正常生成 EOS，也可能输出不符合业务要求的结果。

因此，应用程序除了获取文本内容，还应关注模型返回的结束状态，并对输出结果进行必要的验证。

具体的模型响应字段在 [LM-04《模型 API 与 SDK》](04-model-apis-and-sdks.md)中介绍，结构化结果验证在 [LM-06《结构化输出与 Function Calling》](06-structured-output-and-tool-calling.md)中介绍。

## 6. 模型推理与 KV Cache

### 6.1 Prefill 与 Decode

典型的自回归大语言模型推理可以划分为两个阶段：预填充（Prefill）和解码（Decode）。

![图 7 典型 LLM 推理的 Prefill 与 Decode 阶段](assets/03-generation-and-inference/07-prefill-decode.svg)

*图 7　典型 LLM 推理的 Prefill 与 Decode 阶段*

**Prefill 阶段**负责处理用户输入的全部 Token，计算各层的中间表示，建立 KV Cache，并根据最后一个输入位置的 Logits 获得首个输出 Token。输入序列的多个位置可以并行计算。

**Decode 阶段**利用已有缓存，处理上一轮新生成的 Token，预测下一个 Token，并持续更新缓存。普通自回归解码具有较强的顺序依赖。

| 对比维度 | Prefill | Decode |
|---|---|---|
| 处理对象 | 输入 Token | 新生成的 Token |
| 计算特点 | 输入位置可并行处理 | 通常逐步生成 |
| 主要性能影响 | 首 Token 延迟 | 后续生成速度 |
| 常见资源瓶颈 | 计算能力 | 显存带宽等 |

资源瓶颈会受到模型架构、硬件、序列长度及批处理规模的影响，并不是绝对固定的。参见 [Hugging Face — Caching](https://huggingface.co/docs/transformers/main/en/cache_explanation) 与 [NVIDIA — Benchmarking](https://docs.nvidia.com/nim/large-language-models/latest/benchmarking.html)。

### 6.2 为什么需要 KV Cache

根据 Transformer 的 Attention 机制，每个 Token 都会产生对应的 Query、Key 和 Value 向量。

在因果注意力机制下，历史 Token 的 Key 和 Value 不会因为后续 Token 的追加而改变。因此，如果每次生成都重新计算全部历史 Token，就会造成大量重复计算。

键值缓存（Key-Value Cache，KV Cache）通过保存各个 Attention 层中已经计算完成的 Key 和 Value，避免重复计算历史位置。

![图 8 KV Cache 对历史 Key、Value 计算结果的复用](assets/03-generation-and-inference/08-kv-cache.svg)

*图 8　KV Cache 对历史 Key、Value 计算结果的复用*

在下一轮生成中，只需要计算新位置的 Query、Key 和 Value，并将新产生的 Key、Value 追加至缓存。

模型仍然需要使用当前 Query 与历史 Key、Value 进行 Attention 计算。因此，KV Cache 减少了重复计算，但并没有消除上下文长度带来的计算开销。

### 6.3 KV Cache 的资源开销

KV Cache 本质上是一种以存储空间换取计算效率的优化方式。

对于标准全注意力模型，在固定模型结构和数据精度的条件下，KV Cache 的存储需求通常随以下因素增长：

- Transformer 层数。
- KV Head 数量和维度。
- 已处理的 Token 数量。
- 同时进行推理的序列数量。
- 缓存数据的数值精度。

在推理服务中，长上下文和高并发都可能产生较大的 KV Cache 内存开销。GQA、MQA 等结构可以通过减少 KV Head 数量降低缓存需求；滑动窗口注意力等机制也可以限制部分缓存的增长。参见 [Hugging Face — Cache Strategies](https://huggingface.co/docs/transformers/en/kv_cache)。

### 6.4 KV Cache 与其他缓存的区别

| 缓存类型 | 缓存内容 | 主要目的 |
|---|---|---|
| KV Cache | Attention 层的 Key、Value 张量 | 减少自回归生成中的重复计算 |
| Prefix Cache | 可复用输入前缀的推理中间状态 | 减少相同前缀的重复处理 |
| Response Cache | 模型生成的完整响应 | 避免重复调用模型 |
| Redis 应用缓存 | 会话、业务数据及应用状态等 | 提高应用系统访问效率 |

普通 KV Cache 不是对话记忆系统，也不是知识库。它保存的是模型计算的中间状态，而不是可以直接查询的自然语言知识。

对于 AI 全栈开发工程师，理解 KV Cache 的作用、资源开销及缓存边界即可。具体的模型服务部署、显存管理及批处理优化在 [EN-08《开源模型推理与服务化》](../08-engineering/08-model-serving.md)中介绍。

## 7. 模型推理性能指标

### 7.1 常见性能指标

在 AI 应用中，模型响应速度不能仅通过一个总耗时指标进行衡量。

| 指标 | 英文全称 | 含义 |
|---|---|---|
| TTFT | Time to First Token | 从请求发出到收到首个输出 Token 的时间 |
| ITL | Inter-Token Latency | 相邻输出 Token 之间的时间间隔 |
| TPOT | Time per Output Token | 平均每个后续输出 Token 的生成耗时 |
| Generation Speed | Generation Speed | 单个请求每秒生成的 Token 数量 |
| Throughput | Throughput | 系统单位时间内处理的请求数或 Token 数量 |
| E2E Latency | End-to-End Latency | 从请求开始到完整响应结束的耗时 |

![图 9 模型推理性能指标的时间关系](assets/03-generation-and-inference/09-inference-metrics.svg)

*图 9　模型推理性能指标的时间关系，时间间隔仅为示意*

假设输出包含 $N$ 个 Token，且 TPOT 表示首个 Token 之后的平均生成间隔，则从请求开始到最后一个 Token 到达的耗时可以近似表示为：

$$
T_{\text{total}}
\approx TTFT+(N-1)\times TPOT
$$

不同性能测试工具对指标的统计口径可能存在差异，比较结果时需要保证测量边界一致。参见 [NVIDIA — Benchmarking](https://docs.nvidia.com/nim/large-language-models/latest/benchmarking.html)。

### 7.2 影响推理性能的主要因素

| 因素 | 主要影响 |
|---|---|
| 模型规模与结构 | 计算量、内存开销及推理速度 |
| 输入 Token 数量 | Prefill 开销、KV Cache 占用 |
| 输出 Token 数量 | Decode 开销、总响应时间 |
| 硬件计算能力与带宽 | 模型实际执行速度 |
| 并发请求数量 | 排队时间、资源竞争和吞吐量 |
| 缓存与推理优化 | 重复计算、资源利用率 |
| 网络与代理 | 端到端响应延迟 |

对于应用开发工程师，优先关注输入输出长度控制、合理的模型选择，以及端到端的性能测量，而不必首先深入底层 GPU 优化。

### 7.3 流式生成与非流式生成

![图 10 流式返回与非流式返回的用户响应过程](assets/03-generation-and-inference/10-streaming-vs-non-streaming.svg)

*图 10　流式返回与非流式返回的用户响应过程*

流式生成（Streaming Generation）允许应用在模型生成过程中接收增量结果，而不必等待全部内容生成完毕。

流式返回主要改善用户感知延迟和交互体验，并不必然减少模型的实际计算量或完整生成时间。

此外，API 返回的一个文本片段不一定对应一个 Token，也可能包含多个 Token 或其他类型的模型事件。

服务端流式传输及前端增量渲染机制参见：

[BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)、[FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

## 8. 模型幻觉与非确定性

### 8.1 模型幻觉

模型幻觉（Hallucination）是指大语言模型生成看似合理、但实际上错误、虚构或与给定证据不一致的内容。

例如，在设备故障分析场景中，模型可能生成不存在的故障代码、虚构设备维修记录，或者在缺少传感器数据时直接给出确定性的故障结论。

幻觉产生的主要原因包括：

| 原因 | 说明 |
|---|---|
| 训练目标 | 语言建模目标并不等同于事实验证 |
| 知识限制 | 模型缺少相关知识或知识已经过时 |
| 上下文不足 | 输入没有提供完成任务所需的信息 |
| 错误累积 | 前面生成的错误可能影响后续生成 |
| 训练与评测偏好 | 部分训练和评测方式可能鼓励模型猜测，而不是承认不确定性 |

幻觉并不只是由 Temperature 过高导致的。即使采用贪心解码，模型仍然可能稳定地输出错误信息。参见 [OpenAI — Why Language Models Hallucinate](https://openai.com/index/why-language-models-hallucinate/)。

### 8.2 如何降低幻觉风险

在应用系统层面，可以通过以下方式降低幻觉风险：

| 方法 | 核心思想 |
|---|---|
| RAG | 提供相关外部知识和参考证据 |
| 工具调用 | 获取实时数据或执行确定性计算 |
| 不确定性表达 | 允许模型在证据不足时拒绝给出确定结论 |
| 结果验证 | 检查输出与原始数据、业务规则是否一致 |
| 人工审核 | 对高风险或重要业务结果进行人工确认 |

降低采样随机性可以减少部分不稳定输出，但不能替代知识检索、数据验证和业务安全机制。

### 8.3 模型非确定性

非确定性（Non-determinism）是指相同输入在多次推理时可能产生不同结果。

其主要来源包括随机采样、模型版本变化、推理环境变化以及浮点计算差异。

即使设置 `temperature=0`，也不能保证在所有推理环境中得到完全一致的输出。部分框架和 API 支持通过随机种子（Seed）提高结果的可复现性，但通常仍然存在适用条件。参见 [PyTorch — Reproducibility](https://docs.pytorch.org/docs/stable/notes/randomness.html)。

因此，AI 应用程序不应完全依赖模型输出某个固定字符串，而应通过结构化输出、语义判断、字段校验和业务规则提高系统稳定性。

## 9. 面向实际应用的生成参数选择

不同任务对模型生成结果的要求不同。

| 应用场景 | 生成参数选择倾向 | 额外要求 |
|---|---|---|
| 文本分类 | 贪心或低 Temperature | 标签校验 |
| 信息抽取 | 低 Temperature | 字段完整性验证 |
| JSON 生成 | 低 Temperature | 结构化输出约束 |
| RAG 知识问答 | 较低 Temperature | 证据一致性、引用验证 |
| Agent 工具调用 | 优先稳定性 | 参数校验、权限控制 |
| 通用对话 | 适度随机采样 | 保持自然性与相关性 |
| 创意写作 | 较高 Temperature 或适当放宽采样范围 | 内容多样性 |

上述配置是工程选择倾向，而不是适用于所有模型的固定最优参数。应优先遵循模型官方推荐配置，并根据实际任务效果进行调整。部分模型，尤其是推理模型，可能不开放传统采样参数。

常见问题及处理思路如下：

| 问题 | 优先排查方向 |
|---|---|
| 多次回答差异较大 | 采样参数、模型版本、输入上下文 |
| 输出内容重复 | 解码策略、重复惩罚、模型本身 |
| 回答突然中断 | 输出预算、终止条件、超时 |
| 首个输出出现较慢 | 输入长度、请求排队、Prefill、网络 |
| 后续生成速度较慢 | 模型规模、Decode、服务负载 |
| 模型虚构业务数据 | 外部知识、工具调用、结果验证 |
| JSON 格式错误 | 结构化输出约束、长度限制、数据校验 |

**生成参数只能控制模型输出过程的部分行为，不能替代模型能力和应用系统设计。**

## 10. 知识自检

| 问题 | 参考答案 |
|---|---|
| Logits 与概率有什么区别？ | Logits 是原始预测分数，经过 Softmax 等处理可以转换为概率分布。 |
| 为什么文本生成需要逐步进行？ | 下一个 Token 依赖之前已经生成的 Token。 |
| Greedy Decoding 与 Sampling 有什么区别？ | 前者选择最大概率候选项，后者根据概率进行随机选择。 |
| Temperature 如何影响生成结果？ | 改变概率分布的集中程度，从而影响采样随机性。 |
| Top-k 与 Top-p 有什么区别？ | 前者限制候选数量，后者根据累计概率动态确定候选数量。 |
| 模型为什么会停止生成？ | 可能触发 EOS、停止序列、长度限制或其他终止条件。 |
| Prefill 与 Decode 有什么区别？ | 前者处理输入序列并建立缓存，后者逐步生成后续 Token。 |
| KV Cache 为什么能加速推理？ | 通过复用历史 Key、Value 避免重复计算。 |
| KV Cache 是否等于模型的长期记忆？ | 不等于，它是 Attention 计算中间状态的缓存。 |
| TTFT 与 TPOT 分别衡量什么？ | 首个 Token 的响应延迟与后续 Token 的平均生成间隔。 |
| 流式输出是否一定能提高模型生成速度？ | 不一定，其主要价值是降低用户感知延迟。 |
| Temperature 为 0 是否能消除幻觉？ | 不能，模型仍然可能输出错误信息。 |
| 相同输入能否保证完全相同的输出？ | 不一定，还受到采样、模型版本、推理环境等因素影响。 |

## 参考资料

| 资料 | 推荐阅读内容 |
|---|---|
| [Hugging Face — Generation Strategies](https://huggingface.co/docs/transformers/main/en/generation_strategies) | 贪心解码、随机采样、束搜索 |
| [Hugging Face — GenerationConfig](https://huggingface.co/docs/transformers/main/en/main_classes/text_generation) | 生成参数、长度控制、终止条件 |
| [Hugging Face — Caching](https://huggingface.co/docs/transformers/main/en/cache_explanation) | KV Cache 的基本计算机制 |
| [Hugging Face — Cache Strategies](https://huggingface.co/docs/transformers/en/kv_cache) | KV Cache 的实现及资源权衡 |
| [NVIDIA — LLM Inference Metrics（Benchmarking）](https://docs.nvidia.com/nim/large-language-models/latest/benchmarking.html) | TTFT、ITL、吞吐量与端到端延迟 |
| [OpenAI — API Reference](https://developers.openai.com/api/reference/resources/responses/methods/create) | 模型生成参数及接口定义 |
| [OpenAI — Why Language Models Hallucinate](https://openai.com/index/why-language-models-hallucinate/) | 模型幻觉的成因 |
| [PyTorch — Reproducibility](https://docs.pytorch.org/docs/stable/notes/randomness.html) | 随机性与结果可复现性 |
