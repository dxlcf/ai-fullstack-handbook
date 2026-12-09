---
read_date: null
is_read: false
mastery: null
---

# Agentic RL 与智能体策略学习

- **教程 ID：** AG-14
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P2（拓展）
- **前置知识：** [AG-01《Agent 基本原理》](01-agent-fundamentals.md)、[AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)、[LM-12《模型训练与微调概览》](../05-llm/12-training-and-finetuning.md)
- **资料查阅日期：** 2026-12-07
- **最后更新日期：** 2026-12-07

## 1. 学习目标与适用范围

传统 Agent 通过提示词、工具、记忆、工作流及 Harness 等机制完成复杂任务，但其底层模型的参数通常保持不变。Agentic RL（智能体强化学习）则通过环境交互与奖励反馈，进一步优化模型的行动策略，使其更善于完成多步骤、长周期的交互任务。

本篇重点掌握以下知识：

- Agentic RL 的基本概念、核心组成与训练闭环。
- 交互环境、轨迹采样、奖励函数与信用分配。
- PPO、GRPO、GiGPO 等策略优化算法。
- 多轮工具调用的强化学习训练机制。
- 智能体训练评价、故障诊断及能力扩展。
- Agentic RL 框架、训练架构与工程选型。

本篇以理解技术原理和工程应用为目标，不展开复杂数学推导、分布式训练实现及完整训练实验。

## 2. Agentic RL 的基本原理

### 2.1 什么是 Agentic RL

Agentic RL（Agentic Reinforcement Learning）是指通过智能体与环境的持续交互，利用奖励信号优化智能体决策策略的强化学习方法。在大语言模型智能体中，通常以 LLM 作为可训练的策略模型，学习何时调用工具、选择什么工具、如何构造参数、如何根据反馈继续执行，以及何时结束任务。

与普通大模型问答相比，Agentic RL 更关注模型在动态环境中的连续决策能力。

| 对比维度 | 普通大模型强化学习 | Agentic RL |
| --- | --- | --- |
| 典型任务 | 数学推理、文本生成 | 编程、网页操作、业务办理 |
| 交互方式 | 常见为单次生成 | 多轮环境交互 |
| 优化对象 | 回答或推理序列 | 连续行动策略 |
| 奖励依据 | 答案正确性、偏好 | 任务结果、环境状态、执行过程 |
| 核心难点 | 输出质量优化 | 长程决策、信用分配 |

两者并不存在绝对的算法边界，PPO、GRPO 等方法均可用于智能体训练，但多轮交互会带来额外的训练和工程问题。

### 2.2 核心概念

| 术语 | 英文 | 含义 |
| --- | --- | --- |
| 策略 | Policy | 根据当前信息选择行动的概率分布 |
| 智能体 | Agent | 根据策略与环境交互的执行主体 |
| 环境 | Environment | 执行动作、维护状态并返回反馈的外部系统 |
| 状态 | State | 环境在某一时刻的实际状态 |
| 观察 | Observation | 智能体当前能够获得的环境信息 |
| 行动 | Action | 模型生成的工具请求、回复或其他决策 |
| 奖励 | Reward | 对任务结果或行动效果的数值评价 |
| 回报 | Return | 当前或后续多个奖励的累计值 |
| 轨迹 | Trajectory | 一次任务中的观察、行动与反馈序列 |
| 采样 | Rollout | 使用当前策略实际执行任务并收集轨迹 |
| 回合 | Episode | 从环境初始化到任务终止的一次完整交互 |
| 价值函数 | Value Function | 估计某一状态下的预期未来回报 |
| 优势 | Advantage | 某个行动或轨迹相对于参照水平的优劣 |
| 信用分配 | Credit Assignment | 确定不同中间行动应承担多少最终结果的奖惩 |

在真实 Agent 系统中，模型通常无法直接访问环境的完整状态，只能根据历史消息和工具返回进行决策，因此可以使用部分可观测马尔可夫决策过程（POMDP）描述此类任务。

设模型参数为 $\theta$，第 $t$ 步的可见交互历史为 $h_t$，模型生成行动的过程可以表示为：

$$
a_t \sim \pi_\theta(\cdot \mid h_t)
$$

训练目标是最大化策略在任务分布上的期望回报：

$$
J(\theta)=\mathbb{E}_{\tau\sim\pi_\theta}[R(\tau)]
$$

其中，$\tau$ 表示完整交互轨迹，$R(\tau)$ 表示该轨迹获得的回报。

### 2.3 与其他智能体优化方式的区别

| 优化方式 | 优化对象 | 是否更新模型权重 |
| --- | --- | --- |
| Prompt Engineering | 提示词与指令 | 否 |
| Context Engineering | 模型可见的上下文 | 否 |
| Harness Engineering | 外部运行机制与约束 | 否 |
| 基于记忆的自进化 | 经验、知识、技能 | 通常否 |
| SFT 监督微调 | 对示范行为的学习 | 是 |
| DPO 偏好优化 | 对偏好数据的学习 | 是 |
| Agentic RL | 基于环境反馈的行动策略 | 是 |

例如，Agent 调用工具失败后，根据错误提示修改参数，这是当前任务中的推理与纠错；如果将执行轨迹及奖励送入训练程序，更新模型权重，使其以后更容易选择正确参数，才属于这里讨论的 Agentic RL。

---

## 3. Agentic RL 的训练体系

### 3.1 完整训练闭环

Agentic RL 包含两个相互关联的循环：任务执行循环和模型训练循环。

![Agentic RL 的执行与训练双循环](assets/14-agentic-rl/01-dual-loop.svg)

*图 1　Agentic RL 的执行与训练双循环*

| 阶段 | 核心工作 |
| --- | --- |
| 任务准备 | 定义任务、工具、环境、业务规则及验收标准 |
| Rollout | 当前模型自主执行任务，采集多条交互轨迹 |
| Reward | 根据执行结果计算奖励 |
| Advantage | 估计轨迹或行动的相对价值 |
| Policy Update | 计算损失，通过反向传播更新模型权重 |
| Weight Synchronization | 将更新后的权重同步至采样端 |
| Evaluation | 在独立任务集合中验证训练效果 |
| Deployment | 保存并重新加载模型，接入 Agent 运行系统 |

工具反馈改变的是当前任务中的上下文，而参数更新改变的是模型在未来任务中的行为倾向。

### 3.2 交互环境设计

交互环境是 Agentic RL 的基础。它不仅提供工具，还负责维护业务状态、执行规则和反馈结果。

以 How-Agentic 中的退货智能体为例：

![具有业务状态的智能体训练环境](assets/14-agentic-rl/02-return-environment.svg)

*图 2　具有业务状态的智能体训练环境*

环境设计需要遵循以下原则：

| 设计原则 | 说明 |
| --- | --- |
| 信息隔离 | 隐藏用户真实意图、参考答案及验收目标 |
| 状态隔离 | 每条轨迹使用独立的初始环境 |
| 确定性约束 | 权限、审批和业务规则由程序强制执行 |
| 幂等性 | 重复提交不得产生重复业务记录 |
| 可复现性 | 环境初始化、模拟用户与验收规则可复现 |
| 终止机制 | 明确成功、拒绝、等待、超时及预算耗尽等状态 |
| 独立验收 | 检查实际业务结果，而非仅检查模型回复 |
| 环境验证 | 训练前使用固定动作序列测试工具及评分器 |

典型参考是 [τ-bench](https://arxiv.org/abs/2406.12045)，其通过模拟用户、业务 API、领域规则和最终数据库状态评价智能体的交互能力。

### 3.3 奖励设计

奖励函数（Reward Function）决定了模型学习的方向。

| 奖励类型 | 基本原理 | 示例 |
| --- | --- | --- |
| 终局奖励 | 在整个任务结束后评分 | 成功办理退货得 1 分 |
| 过程奖励 | 对中间行动进行评分 | 正确获取必要信息 |
| 稀疏奖励 | 仅少数关键时刻提供反馈 | 最终通过测试 |
| 稠密奖励 | 频繁提供阶段反馈 | 每个子任务完成后评分 |
| 可验证奖励 | 通过确定性程序验证结果 | SQL 校验、代码测试 |
| 模型奖励 | 使用奖励模型或 LLM 评价 | 报告质量、回答合理性 |
| 成本惩罚 | 将执行开销纳入奖励 | 无效调用、过长轨迹 |

例如，一个综合奖励函数可以表示为：

$$
R=R_{\text{success}}-\lambda_1 C_{\text{tool}}
-\lambda_2 C_{\text{invalid}}
$$

其中，任务成功获得正奖励，无效操作和工具使用产生一定成本惩罚。

**RLVR（Reinforcement Learning with Verifiable Rewards，基于可验证奖励的强化学习）** 特别适用于代码生成、数学计算、数据库操作等具有客观验收条件的任务。它描述的是奖励来源，而不是一种独立的策略优化算法，可以与 GRPO 等算法结合使用。

奖励设计需要防止奖励投机（Reward Hacking），即模型利用评分规则漏洞获得高分，却没有真正实现任务目标。例如，对每次提问直接给予奖励，可能导致 Agent 不断提出无意义的问题。

## 4. 智能体策略优化算法

### 4.1 PPO：近端策略优化

PPO（Proximal Policy Optimization）是经典的强化学习策略优化算法，由 OpenAI 等研究者于 2017 年提出。参见 [PPO 原始论文](https://arxiv.org/abs/1707.06347)。

PPO 的核心思想是根据优势信号调整行动的生成概率，同时限制策略更新幅度，避免模型在一次训练中发生过大的行为变化。

典型的 PPO 训练包含以下组成：

| 组件 | 职责 |
| --- | --- |
| Actor | 策略模型，负责生成行动 |
| Critic | 价值模型，估计未来回报 |
| Reward Function / Model | 提供奖励信号 |
| Reference Model | 在典型 LLM 对齐训练中提供参考分布 |

PPO 使用新旧策略的概率比：

$$
\rho_t(\theta)=
\frac{\pi_\theta(a_t\mid h_t)}
{\pi_{\text{old}}(a_t\mid h_t)}
$$

通过裁剪目标（Clipped Objective）限制过度更新的激励：

$$
L^{\text{CLIP}}=
\mathbb{E}_t\left[
\min\left(
\rho_t A_t,
\operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)A_t
\right)
\right]
$$

需要注意，裁剪的是优化目标，并不意味着所有行动的实际概率比都被强制限制在该区间内。

### 4.2 GRPO：组相对策略优化

GRPO（Group Relative Policy Optimization）由 DeepSeekMath 于 2024 年提出，其主要特点是通过同一任务的多次采样估计相对优势，避免额外训练 Critic 模型。参见 [DeepSeekMath 原始论文](https://arxiv.org/abs/2402.03300)。

GRPO 的基本过程如下：

1. 对同一个任务采样多条轨迹。
2. 分别计算每条轨迹的奖励。
3. 根据组内奖励分布计算相对优势。
4. 提高相对优质行动的生成倾向，降低相对劣质行动的生成倾向。
5. 使用裁剪目标更新模型参数。

常见的组相对优势计算方式为：

$$
A_i=\frac{R_i-\mu_R}{\sigma_R+\delta}
$$

其中，$\mu_R$ 为组内奖励均值，$\sigma_R$ 为标准差，$\delta$ 为防止除零的小常数。

![GRPO 同题采样示例：奖励及组相对优势](assets/14-agentic-rl/03-grpo-group-advantage.svg)

*GRPO 同题采样示例：标准化后的相对优势（使用总体标准差，忽略极小常数）*

如果同组轨迹全部成功或全部失败，那么组内任务优势均为零，无法通过相对奖励提供有效的区分信号。

因此，GRPO 要求初始模型具备一定的任务执行能力，并能够通过采样探索出不同质量的行动路径。

### 4.3 多步任务中的信用分配问题

直接将 GRPO 应用于多轮智能体时，可以根据终局奖励为整条轨迹赋予优势。

但这种方法存在局限：成功轨迹可能包含大量无效操作，失败轨迹也可能包含许多正确操作。

例如：

| 轨迹 | 行动过程 | 奖励 |
| --- | --- | ---: |
| A | 查询 → 重复查询 → 确认 → 正确提交 | 1 |
| B | 查询 → 确认 → 错误提交 | 0 |
| C | 查询 → 确认 → 正确提交 | 1 |

如果仅使用轨迹级优势，轨迹 A 中的重复查询也可能得到正向强化，轨迹 B 中的正确操作则可能受到负向更新信号。

如何将终局结果更加合理地分配给中间行动，就是信用分配（Credit Assignment）问题，也是多步 Agentic RL 的核心难点之一。

### 4.4 GiGPO：组中组策略优化

GiGPO（Group-in-Group Policy Optimization）是 NeurIPS 2025 提出的面向多步 LLM Agent 的强化学习算法。

其核心思想是在 GRPO 的轨迹级分组基础上，引入锚点状态分组（Anchor State Grouping），进一步计算步骤级优势。参见 [GiGPO 原始论文](https://arxiv.org/abs/2505.10978)。

![GiGPO 的双层分组机制](assets/14-agentic-rl/04-gigpo-group-in-group.svg)

*图 3　GiGPO 的双层分组机制（示意）*

GiGPO 包含四个核心知识点：

**轨迹级优势（Episode-level Advantage）：** 比较同一任务的完整轨迹，评价整体任务完成效果。

**锚点状态（Anchor State）：** 在已经采集的轨迹中识别重复出现的业务情境，将从相同状态出发的行动归入同一个步骤组，不需要为每个状态额外执行 Rollout。

**步骤级优势（Step-level Advantage）：** 根据每个行动之后获得的累计奖励，计算同一状态下各行动的相对优劣。步骤回报通常采用折扣累计回报：

$$
G_t=\sum_{k=t}^{T}\gamma^{k-t}r_k
$$

其中，$\gamma$ 为折扣因子。当 $\gamma<1$ 时，距离当前行动越远的奖励权重越低。

**合成优势（Combined Advantage）：** 将两层优势加权组合：

$$
A_{i,t}=A_i^{\text{episode}}
+\omega A_{i,t}^{\text{step}}
$$

其中，$\omega$ 控制步骤级优势的权重。得到合成优势后，仍可以使用概率比裁剪目标进行参数更新。参见 [GiGPO 原始论文](https://arxiv.org/abs/2505.10978)及 [How-Agentic 第 8.4 节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter08.md)。

GiGPO 的效果依赖于状态表示质量。状态过于粗糙会错误合并不同决策情境，状态过于细致则很难形成有效步骤组。即使状态相同，步骤优势也只是相对学习信号，并不是对行动因果贡献的精确测量。

### 4.5 主流算法对比

| 对比维度 | PPO | GRPO | GiGPO |
| --- | --- | --- | --- |
| 优势估计 | 价值模型 | 组相对优势 | 轨迹与步骤双层优势 |
| 独立 Critic | 典型实现需要 | 不需要 | 不需要 |
| 同题多次采样 | 非必要 | 需要 | 需要 |
| 多步信用分配 | 基于价值估计 | 基础轨迹级版本较粗粒度 | 基于锚点状态细化 |
| 主要开销 | 策略与价值模型训练 | 多轨迹采样 | 多轨迹采样与步骤分组 |
| 典型应用 | 通用强化学习、RLHF | 推理、可验证任务 | 长程交互、多步工具任务 |

此外，RLOO、DAPO、REINFORCE++ 等也属于值得了解的策略优化方法。对于 AI 应用开发岗位，优先理解 PPO、GRPO 和 GiGPO 的核心差异即可。

## 5. 多轮智能体的训练机制

### 5.1 轨迹数据与损失掩码

智能体训练不能只保存用户输入和最终回答，还需要记录完整的交互过程。

| 轨迹字段 | 含义 |
| --- | --- |
| Task ID | 任务标识 |
| Observation / History | 当前观察和历史上下文 |
| State Key | 行动前的结构化状态标识 |
| Action | 模型生成的行动 |
| Old Log Probability | 采样时的行动对数概率 |
| Tool Result | 工具执行结果 |
| Reward | 奖励信号 |
| Terminal Status | 任务终止状态 |
| Policy Version | 采样使用的模型版本 |

多轮交互中，模型输出与外部工具返回会交替出现在上下文中，因此需要使用损失掩码（Loss Mask），区分哪些 Token 应当直接参与策略优化。

![一次工具调用的训练序列与损失掩码](assets/14-agentic-rl/05-loss-mask.svg)

*Mask=1 表示直接参与策略损失计算；Mask=0 表示作为条件上下文保留。*

用户消息、工具返回以及模拟用户反馈不是策略模型生成的行动，因此通常不直接承担策略损失，但仍会影响后续决策。前面已经生成的回复，也不能因为再次出现在上下文中而被重复计算损失。参见 [How-Agentic 第 8.2.4、8.4.3 节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter08.md)及 [verl Agentic RL 文档](https://verl.readthedocs.io/en/latest/start/agentic_rl.html)。

### 5.2 策略模型与训练稳定性

训练过程中需要区分三个模型角色。

| 模型角色 | 作用 |
| --- | --- |
| Current Policy | 正在更新参数的当前策略 |
| Old Policy | 生成当前批次采样数据时使用的策略 |
| Reference Policy | 通常冻结的参考策略，用于限制长期偏移 |

Old Policy 用于计算新旧策略的概率比，Reference Policy 则可以通过 KL 散度（Kullback–Leibler Divergence）限制模型过度偏离参考分布。

典型的训练目标由策略优化项和可选的 KL 正则项组成：

$$
L_{\text{total}}=L_{\text{policy}}
+\beta L_{\text{KL}}
$$

策略优化阶段通常直接使用已经采集的轨迹重新计算输出概率，不需要重新调用工具，也不需要对外部业务程序进行反向传播。

### 5.3 关键训练参数

| 参数 | 含义 |
| --- | --- |
| Group Size | 每个任务采样的轨迹数量 |
| Batch Size | 一批任务或训练样本的规模 |
| Mini-batch / Micro-batch | 更新阶段划分的小批次 |
| Epoch | 对选定训练数据完成一次完整遍历 |
| Learning Rate | 参数更新幅度 |
| Temperature | 采样随机性与探索程度 |
| Max Steps | 单次智能体任务的最大行动步数 |
| Discount Factor | 后续奖励的时间折扣 |
| Clip Range | 策略裁剪范围 |
| KL Coefficient | 参考策略约束强度 |

例如，每批包含 32 道题，每道题采样 4 条轨迹，则生成 128 条轨迹，但仍然只有 32 个独立任务。训练任务数、轨迹数和优化器更新次数是不同的统计口径。

### 5.4 采样、训练与模型保存

| 知识点 | 说明 |
| --- | --- |
| 同步训练 | 完成当前批次采样后进行参数更新 |
| 异步训练 | 采样与训练部分并行，需要控制策略版本滞后 |
| On-policy | 主要利用当前策略生成的交互数据 |
| Off-policy | 利用其他策略或历史策略产生的数据 |
| Training Checkpoint | 保存模型、优化器状态和训练进度，用于续训 |
| Inference Checkpoint | 保存部署所需的权重或适配器、配置、分词器等 |
| Weight Synchronization | 将训练后的模型参数同步至推理端 |

训练阶段和采样阶段具有不同的资源开销。采样主要消耗推理计算及 KV Cache，参数更新还需要梯度、激活值及优化器状态，因此模型能够正常推理不代表能够直接进行强化学习训练。

## 6. 策略评价与训练诊断

### 6.1 核心评价指标

Agentic RL 训练效果不能仅通过训练损失或平均奖励判断，而应评价实际任务能力。

| 评价指标 | 含义 |
| --- | --- |
| Task Success Rate | 完整任务成功率 |
| Average Return | 平均累计回报 |
| Branch Success Rate | 不同业务分支的成功率 |
| Invalid Action Rate | 无效行动比例 |
| Average Steps | 平均任务执行步数 |
| Tool Call Count | 工具调用次数 |
| Constraint Violation Rate | 规则及约束违反比例 |
| Pass@k | 多次尝试中至少成功一次的能力 |
| Pass^k | 连续多次尝试均成功的可靠性 |
| Generalization | 对未见任务及环境的泛化能力 |
| Regression Rate | 原本成功的任务训练后退化的比例（需明确分母） |
| Total Cost | 训练、推理、重试及维护的综合成本 |

训练集用于参数更新，开发集（Development Set）用于选模和早停，测试集用于最终独立评价。

对于算法之间的对照实验，应尽可能保持初始模型、数据、环境、奖励函数、计算预算和评测条件一致。

### 6.2 常见训练问题

| 问题 | 可能原因 | 优化方向 |
| --- | --- | --- |
| 所有轨迹均失败 | 初始能力不足、任务过难 | SFT 冷启动、降低初始任务难度 |
| 组内奖励完全相同 | 缺乏有效采样差异 | 调整任务分布与探索策略 |
| 工具请求频繁无效 | 接口不明确、模型能力不足 | 完善工具契约、增加示范 |
| 步骤级优势大多为零 | 状态无法匹配或回报无差异 | 优化锚点状态与采样 |
| 奖励提高但业务效果不佳 | 奖励投机、评分器缺陷 | 修订奖励及独立验收机制 |
| 训练集提升、开发集下降 | 过拟合 | 增加任务多样性、提前停止 |
| 原有能力下降 | 灾难性遗忘或策略偏移 | 回归评测、约束更新幅度 |
| 模型训练不稳定 | 学习率、奖励尺度、策略滞后等问题 | 检查优势分布与训练参数 |
| 训练成本过高 | 轨迹过长、采样并发不足 | 优化采样与运行基础设施 |

训练前应先检查环境、工具、输入数据和评分器，再判断是否属于模型策略问题。训练过程中应依据独立开发集选择最佳检查点，而不一定使用最后一次更新的模型。

### 6.3 How-Agentic 中的实验案例

How-Agentic 第8章通过计算器和退货智能体两个实验介绍了从工具调用训练到多步策略训练的完整过程。

![How-Agentic 计算器与模拟退货任务训练前后的成功率](assets/14-agentic-rl/06-training-results.svg)

*数据来源：[How-Agentic 第 8.2.6、8.5.1 节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter08.md)，分别采用 GRPO 和 GiGPO 训练。*

需要注意，计算器任务的提升部分来自输出格式对齐；退货任务采用受控合成数据和规则驱动的模拟客户，因此不能将其 100% 成功率直接推广到真实业务场景，也不能仅凭训练前后的差异证明 GiGPO 优于 GRPO。

### 6.4 新能力扩展与增量训练

当智能体需要支持新的业务情境时，不应直接重新训练模型。

例如，客户在确认退货后、正式提交前突然撤回确认：

1. 修改环境规则，使原有授权立即失效。
2. 将客户撤回信息作为新观察传递给模型。
3. 测试现有模型是否能够主动停止提交。
4. 如果模型持续失败，再增加相关训练任务并开展增量训练。
5. 同时验证正常办理、拒绝、等待等原有能力是否发生退化。

其核心原则是：**业务规则由确定性程序负责，规则范围内的行动选择由模型策略负责。**

## 7. Agentic RL 的工程体系

### 7.1 系统架构

![Agentic RL 工程架构](assets/14-agentic-rl/07-system-architecture.svg)

*图 4　Agentic RL 工程架构*

Agentic RL 系统通常由采样系统、交互环境、数据采集系统、奖励系统、训练引擎和模型评测系统共同组成。

其中，采样与训练解耦是重要的工程设计方向。Agent 在等待工具执行时不应长期占用推理计算资源，可以利用异步调度提高整体资源利用率。参见 [verl Agentic RL Training](https://verl.readthedocs.io/en/latest/start/agentic_rl.html)。

### 7.2 Harnessed Agentic RL

传统 Agentic RL 通常由训练框架组织智能体交互循环，开发者需要将 Agent 的执行逻辑接入或重新实现在训练框架中。这可能导致训练环境与实际部署环境存在差异。

Microsoft Research 在 2026 年提出了 Harnessed Agentic RL（基于真实 Harness 的智能体强化学习）范式，直接利用部署时的 Agent Harness 开展训练。参见 [Agent Lightning v1.0 原始论文](https://arxiv.org/abs/2608.17528)。

![传统 Agentic RL 与 Harnessed Agentic RL 对比](assets/14-agentic-rl/08-harnessed-agentic-rl.svg)

这一范式通过模型 API 代理、交互轨迹采集和独立训练服务，将 Agent 开发与强化学习训练解耦，使训练能够保留真实的上下文管理、工具调用、工作流及多智能体协作机制。

其主要挑战在于多次模型调用的训练样本组织、Token 对齐、优势估计、损失归一化以及推理与训练资源调度。

### 7.3 代表性训练框架

| 框架 | 定位 | 主要特点 |
| --- | --- | --- |
| [Hugging Face TRL](https://github.com/huggingface/trl) | 大模型后训练 | SFT、DPO、GRPO、工具与环境交互 |
| [verl](https://github.com/verl-project/verl) | 强化学习训练基础设施 | 分布式训练、多轮 Rollout、Agent Loop |
| [verl-agent](https://github.com/langfengQ/verl-agent) | 多步智能体强化学习 | GiGPO、交互环境、多步信用分配 |
| [Agent Lightning](https://github.com/microsoft/agent-lightning) | Agent 运行与训练集成 | 真实 Harness、执行采集、训练解耦 |
| [AReaL](https://github.com/inclusionAI/AReaL) | 异步强化学习训练 | 异步采样与训练、智能体强化学习 |

对于 AI 全栈开发工程师，建议重点理解 Agent Lightning 与 verl 的职责区别：前者更关注 Agent 运行系统与训练系统的衔接，后者更关注强化学习训练基础设施和算法执行。参见 [Agent Lightning 官方项目](https://www.microsoft.com/en-us/research/project/agent-lightning/)及 [verl 官方文档](https://verl.readthedocs.io/en/latest/start/agentic_rl.html)。

### 7.4 Agentic RL 的适用场景与技术选型

| 应用场景 | 奖励或验收依据 |
| --- | --- |
| Coding Agent | 单元测试、编译结果、任务验收 |
| Research Agent | 信息准确性、证据完整性 |
| Text-to-SQL Agent | SQL 执行结果、查询正确性 |
| 客服 Agent | 业务状态、规则遵循 |
| Web Agent | 网页操作结果、任务目标 |
| 工业 Agent | 仿真结果、工艺约束、任务完成状态 |
| 多智能体系统 | 整体任务质量、子任务完成及协作成本 |

在实际开发中，应根据问题来源选择优化方法。

| 问题 | 优先采用的方法 |
| --- | --- |
| 模型不知道业务知识 | RAG、上下文工程 |
| 模型不理解工具参数 | 完善工具描述、提供示例 |
| 模型违反强制业务规则 | Harness、Guardrails、权限校验 |
| 模型无法生成有效的工具请求 | SFT、工具调用示范 |
| 模型反复选择低质量行动路径 | Agentic RL |
| Agent 缺乏历史经验复用能力 | 记忆系统、自进化机制 |

Agentic RL 并不是智能体开发的必要步骤。只有当任务可重复执行、结果可可靠评分、初始模型具备基本能力，而且其他工程优化无法充分解决策略问题时，才有必要考虑强化学习。

## 8. 知识自检

| 问题 | 核心知识点 |
| --- | --- |
| Agentic RL 与普通 Agent 纠错有什么区别？ | 是否更新模型权重 |
| Reward 与 Return 有什么区别？ | 即时奖励与累计回报 |
| GRPO 为什么不需要 Critic？ | 使用组内奖励作为参照 |
| 同组轨迹全部失败时会发生什么？ | 缺乏组相对任务优势 |
| GiGPO 如何实现细粒度信用分配？ | 锚点状态、轨迹级与步骤级优势 |
| 为什么工具返回不参与策略损失？ | 外部观察不属于模型生成行动 |
| Old Policy 与 Reference Policy 有什么区别？ | 采样概率基准与长期参考分布 |
| 为什么训练环境需要独立验收器？ | 防止虚假完成、信息泄漏及奖励投机 |
| 如何确定是否应该停止训练？ | 开发集效果、回归评测与综合成本 |
| Harnessed Agentic RL 的主要价值是什么？ | 缩小训练与实际部署之间的差异 |

## 参考资料

**核心教程**

1. Datawhale：[How-Agentic，第8章 Agentic RL](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter08.md)

**代表性论文**

2. Schulman et al., 2017. [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347).
3. Shao et al., 2024. [DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models](https://arxiv.org/abs/2402.03300).
4. Yao et al., 2024. [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045).
5. Feng et al., 2025. [Group-in-Group Policy Optimization for LLM Agent Training](https://arxiv.org/abs/2505.10978).
6. He et al., 2026. [Agent Lightning v1.0: Towards Harnessed Agentic RL](https://arxiv.org/abs/2608.17528).

**官方技术文档**

7. Hugging Face：[GRPO Trainer](https://huggingface.co/docs/trl/grpo_trainer).
8. verl：[Agentic RL Training](https://verl.readthedocs.io/en/latest/start/agentic_rl.html).
9. Microsoft Research：[Agent Lightning](https://www.microsoft.com/en-us/research/project/agent-lightning/).
