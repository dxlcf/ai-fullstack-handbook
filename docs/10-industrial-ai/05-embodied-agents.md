---
read_date: null
is_read: false
mastery: null
---

# 具身智能体与视觉语言动作模型

- **教程 ID：** IND-05
- **所属模块：** 智能制造与工业 AI
- **学习优先级：** P2（拓展）
- **前置知识：** [AG-01《Agent 基本原理》](../07-agent/01-agent-fundamentals.md)、[LM-09《多模态模型应用》](../05-llm/09-multimodal-models.md)、[LM-12《模型训练与微调概览》](../05-llm/12-training-and-finetuning.md)
- **技术路线：** VLM、VLA、Imitation Learning、LeRobot、机器人仿真与闭环控制
- **参考资料查阅日期：** 2026-12-07
- **最后更新日期：** 2026-12-07

## 1. 学习目标与适用范围

传统大语言模型智能体主要通过调用软件工具、访问数据库、执行代码和操作业务系统完成任务。当智能体进一步进入物理世界，需要控制机器人进行物体抓取、设备操作、移动导航和工业装配时，就需要将语言理解、视觉感知、动作决策与物理执行相结合。

**具身智能（Embodied AI）**研究的正是智能体如何通过身体感知环境、与环境交互，并根据环境反馈完成任务。其中，视觉语言动作模型（Vision-Language-Action Model，VLA）是实现通用机器人操作的重要技术路线之一。

本篇主要学习以下内容。

| 知识内容 | 掌握要求 |
|---|---|
| 具身智能与具身智能体 | 理解基本概念 |
| 感知、决策、执行与反馈 | 重点掌握 |
| LLM、VLM 与 VLA 的区别 | 重点掌握 |
| 机器人观察空间与动作空间 | 重点掌握 |
| 模仿学习与示范数据 | 理解基本机制 |
| 动作块预测（Action Chunking） | 重点掌握 |
| Flow Matching 动作生成 | 理解基本原理 |
| VLA 预训练与微调 | 理解技术流程 |
| 闭环执行与异步推理 | 重点掌握 |
| 机器人仿真与 Sim-to-Real | 理解工程机制 |
| 任务评测与异常恢复 | 重点掌握 |
| 主流模型与开发框架 | 掌握技术选型 |

本篇以 AI 全栈开发、具身智能应用开发和工业 AI 系统集成为目标，重点介绍机器人操作任务中的模型与系统设计，不深入展开机器人动力学推导、硬件制造、底层电机控制及大规模模型训练。

## 2. 具身智能体的基本概念

### 2.1 什么是具身智能

具身智能强调智能的形成与应用不仅依赖信息处理，还依赖智能体的身体结构、感知能力、行动能力以及与环境的持续交互。

具身智能体（Embodied Agent）通常包含以下五个部分。

| 核心组成 | 英文 | 主要职责 |
|---|---|---|
| 身体 | Embodiment | 机械臂、移动底盘、夹爪等物理机构 |
| 感知 | Perception | 通过相机、编码器、力觉等传感器获取信息 |
| 决策 | Decision-making | 理解任务目标，根据观察选择下一步行动 |
| 控制 | Control | 将动作目标转化为实际机械运动 |
| 环境 | Environment | 智能体所处的物理环境或仿真环境 |

具身智能体不一定具有真实的物理身体，也可以在物理仿真环境中运行。其关键在于身体、动作和环境之间存在交互关系，而不仅仅是生成文字描述。

![具身智能体的感知、决策、执行与反馈闭环](assets/05-embodied-agents/01-embodied-agent-loop.svg)

*图 1　具身智能体的感知、决策、执行与反馈闭环*

与普通软件 Agent 类似，具身智能体也具有 Agent Loop。但其行动会产生物理变化，而物理变化往往具有连续性、不确定性和安全风险。

例如，机器人向目标物体发出抓取指令，并不代表物体一定被成功抓取。物体可能发生滑动、变形、碰撞或掉落，系统必须根据执行后的实际状态判断是否继续。

### 2.2 具身智能的主要任务类型

| 任务类型 | 英文 | 典型应用 |
|---|---|---|
| 机器人操作 | Manipulation | 抓取、搬运、装配、分拣 |
| 视觉语言导航 | VLN | 根据自然语言指令寻找目标位置 |
| 移动操作 | Mobile Manipulation | 移动至目标区域后进行物体操作 |
| 运动控制 | Locomotion | 四足行走、双足行走、越障 |
| 人机交互 | Human-Robot Interaction | 协作机器人、服务机器人 |
| 长程任务 | Long-horizon Task | 多工序装配、整理工作台 |

具身智能不等同于人形机器人。工业机械臂、移动机器人、四足机器人和人形机器人都可以成为具身智能体的载体。

本篇主要研究视觉驱动的机器人操作（Visuomotor Manipulation）。

![双臂机器人操作、移动操作机器人、工业机器人和仿真具身智能体的示意](assets/05-embodied-agents/robot-application-examples.svg)

*应用示意：原聊天检索照片无法取得原始文件，此处以原创示意图替代；实物及仿真图像可参考下列项目。*

| 应用 | 场景及图像参考 |
|---|---|
| 双臂机器人操作 | 抓取、搬运与协同装配；[ALOHA](https://tonyzhaozh.github.io/aloha/) |
| 移动操作机器人 | 结合导航和机械臂操作；[Mobile ALOHA](https://mobile-aloha.github.io/) |
| 工业机器人 | 上下料、装配与生产作业；[MoveIt 2](https://moveit.picknik.ai/) |
| 仿真具身智能体 | 数据生成、训练与策略验证；[NVIDIA Isaac Sim](https://developer.nvidia.com/isaac/sim) |

### 2.3 普通 Agent 与具身 Agent 的区别

| 对比维度 | 软件 Agent | 具身 Agent |
|---|---|---|
| 环境 | 软件、文件、数据库 | 物理空间或仿真环境 |
| 输入 | 文本、文档、工具结果 | 图像、语言、传感器数据 |
| 动作 | API、函数、命令 | 关节目标、末端位姿、移动指令 |
| 时间特性 | 主要是离散事件 | 离散决策与连续物理过程结合 |
| 状态反馈 | 工具执行结果 | 视觉、位置、力觉、接触等 |
| 主要风险 | 数据错误、操作越权 | 碰撞、设备损坏及人员安全 |
| 任务验收 | 业务状态或数字产物 | 实际物理任务完成状态 |

两者在系统设计上存在大量共性，例如任务规划、运行状态、异常恢复、人工介入和结果验证。但具身智能体需要额外解决动作表示、空间约束、实时控制和物理安全问题。

## 3. 视觉语言动作模型（VLA）

### 3.1 LLM、VLM 与 VLA

VLA 将大模型的能力从语言理解和视觉感知进一步扩展到机器人动作决策。

![LLM、VLM 与 VLA 的典型输入输出关系](assets/05-embodied-agents/02-llm-vlm-vla.svg)

*图 2　LLM、VLM 与 VLA 的典型输入输出关系*

机器人状态是许多 VLA 的输入，但并非所有模型都必须使用独立的状态向量。

例如，当机器人面对桌面上的红色工件时：

| 模型 | 用户输入 | 模型输出 |
|---|---|---|
| LLM | 如何抓取红色工件？ | 抓取方法的文字说明 |
| VLM | 图像 + 红色工件在哪里？ | 对工件位置的视觉理解结果 |
| VLA | 图像 + 将红色工件放入料盒 | 机器人需要执行的动作序列 |

VLA 的核心并不是让机器人能够对话，而是建立**视觉语义、语言任务与物理动作之间的映射关系**。

### 3.2 两种机器人智能体设计路线

将自然语言指令转换为机器人实际行动，主要有两种技术路线。

**路线一：基于技能调用的分层架构。**

由 LLM 或 VLM 负责理解任务、制定计划和选择已有技能，由传统机器人程序或学习型策略负责执行具体动作。

例如，SayCan 将语言模型对技能的任务相关性判断，与机器人技能在当前环境中的可执行性评价结合，选择合适的操作。参见 [SayCan](https://arxiv.org/abs/2204.01691)。

**路线二：基于 VLA 的端到端动作生成。**

模型根据视觉观察、任务指令及可选的机器人状态，直接预测低层动作，而不是仅仅选择预定义的操作函数。

RT-2 是这一技术路线的代表性工作，它将机器人动作编码为离散 Token，并利用视觉语言模型进行动作预测。参见 [RT-2](https://proceedings.mlr.press/v229/zitkovich23a.html)。

![两种具身智能体技术路线](assets/05-embodied-agents/03-robot-agent-architectures.svg)

*图 3　两种具身智能体技术路线*

| 对比维度 | 分层技能调用 | VLA 动作生成 |
|---|---|---|
| 模型输出 | 技能名称与参数 | 机器人动作 |
| 技能来源 | 预定义程序或学习型策略 | 从机器人数据中学习 |
| 可解释性 | 较强 | 相对较弱 |
| 工程约束 | 容易显式设置 | 需要独立的动作校验 |
| 泛化能力 | 受已有技能集合限制 | 有潜力适应更多操作变化 |
| 数据需求 | 取决于底层技能实现 | 通常需要机器人轨迹数据 |
| 适用场景 | 结构化任务、工业流程 | 非结构化操作、柔性任务 |

两种路线并不互斥。实际系统可以由高层 Agent 完成任务分解，由 VLA 执行抓取等操作技能，再由传统机器人控制器保证运动执行。

### 3.3 VLA 的典型模型架构

VLA 通常以预训练视觉语言模型为基础，增加面向机器人的动作预测能力。不同 VLA 的内部结构存在差异，以下以 SmolVLA、π₀ 等连续动作生成模型为代表介绍通用思想。

![连续动作型 VLA 的概念架构](assets/05-embodied-agents/04-vla-architecture.svg)

*图 4　连续动作型 VLA 的概念架构，具体状态融合方式因模型而异*

其主要组成如下。

| 模块 | 主要职责 |
|---|---|
| Vision Encoder | 将图像转换为视觉特征 |
| Language Backbone | 理解任务指令并融合语义信息 |
| State Projector | 将机器人状态向量映射到模型特征空间 |
| Action Head / Expert | 根据条件信息预测机器人动作 |
| Action Decoder | 将模型输出还原为具有物理含义的控制目标 |

例如，SmolVLA 使用轻量视觉语言主干处理多模态输入，再由动作专家生成连续动作序列。视觉语言模块提供通用语义能力，机器人数据则用于学习与具体本体及任务相关的动作能力。参见 [SmolVLA 论文](https://arxiv.org/abs/2506.01844)及 [LeRobot — SmolVLA](https://huggingface.co/docs/lerobot/main/smolvla)。

### 3.4 VLA 的动作生成方式

机器人动作与自然语言不同，通常包含连续的关节角度、空间坐标、速度或夹爪开合量。因此，如何表示和生成动作是 VLA 的核心技术问题。

| 技术路线 | 基本原理 | 代表模型 |
|---|---|---|
| 离散动作 Token | 将连续数值量化为离散符号，进行自回归预测 | RT-2、OpenVLA |
| 连续动作回归 | 直接预测连续控制数值 | 部分行为克隆策略 |
| 扩散模型 | 从噪声逐步生成条件动作序列 | Diffusion Policy |
| Flow Matching | 学习连续向量场，将噪声变换为动作序列 | π₀、SmolVLA |

离散动作方式容易复用大语言模型的 Token 生成机制，但需要考虑量化精度及自回归推理开销。连续动作生成方式则能够直接对高维动作序列建模，但往往需要额外的生成模块和专门训练。

需要注意，VLA 是一类模型的统称，并不意味着必须采用某一种生成算法。

## 4. 机器人观察空间与动作空间

具身智能体与普通 AI 应用最大的工程区别之一，是需要建立模型与物理环境之间的输入输出契约。

在机器人学习中，通常使用策略（Policy）描述模型的决策过程：

$$
a_t \sim \pi_\theta(\cdot \mid o_t,l)
$$

其中，$o_t$ 表示当前观察，$l$ 表示语言任务指令，$a_t$ 表示模型选择的动作，$\theta$ 表示策略模型参数。

对于动作块生成模型，输出则是一段未来动作序列。

### 4.1 观察空间（Observation Space）

观察空间定义机器人能够获取哪些信息，以及这些信息如何组织为模型输入。

| 观察类型 | 典型内容 | 作用 |
|---|---|---|
| RGB 图像 | 单目或多目相机画面 | 识别物体及空间关系 |
| 深度图像 | 像素对应的深度信息 | 感知空间距离 |
| 关节状态 | 关节角度、角速度 | 判断机器人当前构型 |
| 末端状态 | 夹爪位置、姿态、开合量 | 判断操作部件状态 |
| 力觉与触觉 | 接触力、力矩、触觉信号 | 判断抓取、碰撞及接触 |
| 历史观察 | 前几帧图像和状态 | 辅助判断运动趋势 |
| 任务指令 | 自然语言描述 | 提供任务目标 |

其中，相机等传感器提供外部感知（Exteroception），关节角度、速度等信息提供本体感知（Proprioception）。

机器人通常无法直接获得完整的环境真实状态，而只能通过有限的观察推断当前情况。例如，目标物体可能被机械臂遮挡，物体质量和摩擦系数也未必能够通过图像直接确定。这属于部分可观测（Partial Observability）问题。

### 4.2 多视角视觉感知

机器人操作中经常采用全局相机与腕部相机相结合的感知方式。

![双臂机器人多相机感知示意](assets/05-embodied-agents/05-multi-camera-observation.svg)

*图 5　双臂机器人多相机感知示意，非实际机械结构及精确视场*

| 相机类型 | 安装位置 | 特点 |
|---|---|---|
| 全局相机 | 工作台上方或机器人头部 | 获取整体场景和物体分布 |
| 腕部相机 | 机械臂末端附近 | 获取近距离抓取细节 |
| 外部相机 | 工作区域外围 | 提供补充视角，减少遮挡 |

相机的安装位姿、视场角（FOV）、分辨率、内参、外参及采样频率都会影响模型表现。

训练和部署阶段必须保持观察接口兼容，包括相机命名、图像顺序、分辨率、预处理方式以及时间戳对齐。即使图像数量相同，左右相机互换也可能导致策略失效。

### 4.3 动作空间（Action Space）

动作空间定义机器人可以接受哪些动作指令。

机器人操作中主要使用以下动作表示。

| 动作表示 | 英文 | 典型输出 |
|---|---|---|
| 关节位置控制 | Joint Position | 各关节目标角度 |
| 关节速度控制 | Joint Velocity | 各关节目标速度 |
| 力矩控制 | Torque Control | 各关节目标力矩 |
| 末端位姿控制 | End-effector Pose | 末端位置和姿态 |
| 末端增量控制 | Delta Pose | 相对于参考位姿的变化量 |
| 夹爪控制 | Gripper Control | 开合量、目标位置或开闭状态 |

其中，关节空间（Joint Space）与笛卡尔空间（Cartesian Space）是最常见的两种运动表示。

![关节空间与笛卡尔空间动作表示](assets/05-embodied-agents/06-action-spaces.svg)

*图 6　关节空间与笛卡尔空间动作表示*

关节角度与末端位姿之间存在运动学映射关系：

$$
\mathbf{x}=f(\mathbf{q})
$$

其中，$\mathbf{q}$ 表示关节向量，$\mathbf{x}$ 表示末端位姿。

由关节角度计算末端位姿称为正运动学（Forward Kinematics，FK）；由目标末端位姿求解满足要求的关节角度称为逆运动学（Inverse Kinematics，IK）。

逆运动学可能存在多个解，也可能因目标超出机器人工作空间而无解。即使求得合法的关节角度，也仍需考虑路径碰撞和运动约束。

### 4.4 双臂机器人的动作接口示例

How-Agentic 第9章使用了一个双臂装盘机器人，每条机械臂具有六个关节控制量和一个夹爪控制量，因此其动作向量为14维。

$$
a_t=[
q_1^L,\ldots,q_6^L,g^L,
q_1^R,\ldots,q_6^R,g^R
]
$$

| 数组索引 | 对应部件 |
|---|---|
| 0～5 | 左臂六个关节目标 |
| 6 | 左夹爪目标 |
| 7～12 | 右臂六个关节目标 |
| 13 | 右夹爪目标 |

在该教学项目中，关节动作采用绝对目标角度，单位为弧度，夹爪开合量为0～1，其中0表示闭合目标，1表示张开目标。

特别需要注意的是，该项目按照原示范数据的约定，将**上一条实际下发的控制目标**作为模型状态输入，而不是将真实测量的关节角度直接作为输入。

因此，必须区分：

| 状态类型 | 含义 |
|---|---|
| Commanded State | 已经下发的控制目标 |
| Measured State | 实际测量或仿真计算得到的物理状态 |

例如，夹爪的闭合目标为0，但如果夹爪中间存在一个工件，实际开合量就可能大于0。控制目标不能代替物理反馈，也不能直接证明任务已经完成。

### 4.5 控制周期与物理执行

VLA 输出的动作目标并不会让机器人瞬间到达指定位置。动作需要经过驱动器和控制器执行。

一种常见的关节控制方法是 PD 控制：

$$
\tau=K_p(q_d-q)+K_d(\dot q_d-\dot q)
$$

其中，$q_d$ 为目标角度，$q$ 为实际角度，$K_p$ 为比例增益，$K_d$ 为微分增益，$\tau$ 为控制力矩。

机器人仿真器会根据这些控制作用，以及重力、摩擦和接触等物理条件，逐步计算机构的运动。SAPIEN 提供了关节驱动和 PD/PID 控制相关接口。参见 [SAPIEN — Drive Robot with PID Controller](https://sapien-sim.github.io/docs/user_guide/robotics/pid.html)。

具身智能体通常涉及多个运行频率。

| 时间尺度 | 职责 |
|---|---|
| Physics Frequency | 物理引擎更新动力学和碰撞 |
| Control Frequency | 更新机器人动作目标 |
| Observation Frequency | 获取相机及传感器观察 |
| Policy Frequency | 调用策略模型生成动作 |
| Rendering Frequency | 更新用户看到的画面 |

这些频率不一定相同。

例如，How-Agentic 小食铺中的物理仿真频率为250 Hz，每个动作目标持续15个物理仿真步，因此：

$$
\Delta t_{\text{action}}=\frac{15}{250}=0.06s
$$

对应的动作目标更新频率约为16.7 Hz。这是该项目的具体配置，并非所有机器人都应采用这一频率。

在训练模型之前，应优先通过已知示范动作回放验证接口，包括关节映射、控制周期、坐标系、夹爪响应及实际物体运动。示范回放成功只能说明接口及已知轨迹能够正常执行，并不能证明模型已经学会自主操作。

## 5. 机器人学习与 VLA 模型训练

### 5.1 机器人策略的学习方式

机器人策略的主要学习方法包括：

| 学习方式 | 核心机制 |
|---|---|
| 模仿学习（Imitation Learning） | 从专家操作示范中学习 |
| 行为克隆（Behavior Cloning） | 将专家的观察与动作作为监督学习样本 |
| 强化学习（Reinforcement Learning） | 根据环境交互和奖励优化决策策略 |
| 离线强化学习（Offline RL） | 利用已有交互轨迹学习策略 |
| 混合学习 | 将模仿学习、强化学习及其他优化机制结合 |

行为克隆是模仿学习中最直接的一种方法，也是许多机器人操作模型的重要训练机制。

对于已经完成预训练的 VLA，可以利用特定机器人的操作示范进行微调，而不必从零开始训练完整模型。

### 5.2 示范数据与轨迹

机器人示范数据（Demonstration Data）记录专家完成任务的操作过程。

数据可以来自人工遥操作（Teleoperation）、真实机器人控制程序、物理仿真自动生成，以及经过验证的专家策略。

一次完整的任务执行通常称为一个 Episode，其中包含按时间排序的观察和动作轨迹（Trajectory）。

$$
D=\{(o_t,l,a_t)\}_{t=1}^{T}
$$

其中，$T$ 表示轨迹包含的时间步数。

典型的机器人学习数据结构如下：

```text
Robot Dataset
├── Dataset Metadata
│   ├── Robot Type
│   ├── Camera Configuration
│   ├── Action Space
│   └── Sampling Frequency
├── Episode 001
│   ├── Task Instruction
│   ├── Observation Images
│   ├── Robot States
│   ├── Expert Actions
│   └── Timestamps
├── Episode 002
└── ...
```

**LeRobotDataset** 是 Hugging Face LeRobot 提供的机器人数据组织格式，用于统一管理多视角视频、机器人状态、动作、任务描述和 Episode 元数据，便于模型训练与不同机器人平台之间的数据转换。参见 [LeRobotDataset v3.0](https://huggingface.co/docs/lerobot/main/lerobot-dataset-v3)。

需要注意，普通操作视频与机器人示范数据并不等价。视频能够提供视觉观察，但通常缺少对应时刻的真实控制动作、本体状态和控制周期等信息。

### 5.3 动作块预测（Action Chunking）

传统行为克隆通常根据当前观察预测下一步动作：

$$
a_t=\pi_\theta(o_t,l)
$$

如果机器人每执行一步都需要调用一次模型，会带来较大的推理开销，并可能使逐步动作缺乏整体协调性。

动作块预测则一次性生成未来多个时间步的动作：

$$
A_t=[a_t,a_{t+1},\ldots,a_{t+H-1}]
$$

$$
A_t\sim\pi_\theta(\cdot\mid o_t,l)
$$

其中，$H$ 为动作预测长度（Prediction Horizon）。

ACT（Action Chunking with Transformers）是双臂机器人操作中具有代表性的动作块学习方法，其通过预测连续动作序列缩短有效决策跨度。参见 [ACT](https://tonyzhaozh.github.io/aloha/)。

![从示范轨迹构造动作块训练样本](assets/05-embodied-agents/07-action-chunk-training.svg)

*图 7　从示范轨迹构造动作块训练样本*

例如，双臂机器人的动作维度为14，预测长度为50，则每次模型需要生成：

$$
50\times14=700
$$

个动作数值。

动作块是连续时间序列，不一定与抓取、搬运、放置等语义阶段的边界对应。

在数据集末尾，可能只剩下不足50步的有效动作，此时可以通过 Padding 补齐张量，并使用 Mask 标记有效位置。训练损失应排除无效填充数据。

### 5.4 数据标准化

机器人关节角度、位置和夹爪开合量的单位与数值范围不同。为了避免不同分量的尺度对模型训练产生过大影响，需要进行适当的数值标准化。

常见方法为 Z-score 标准化：

$$
\hat{x}=\frac{x-\mu}{\sigma}
$$

模型预测完成后，再通过反标准化恢复原始数值：

$$
x=\hat{x}\sigma+\mu
$$

**标准化计算示例**

| 原始角度 (rad) | 均值 μ | 标准差 σ | 标准化后的模型输入 |
|---|---|---|---|
| 0.6 | 0.4 | 0.2 | 1 |

$$
\hat{x}=\frac{0.6-(0.4)}{0.2}=1
$$

标准差必须大于0。原交互式计算器转为固定示例，可代入不同数值使用上述公式计算。

实际工程中也可以采用 Min-Max、分位数归一化等方式，具体应遵循模型和数据集的配置。

标准化统计量只能根据训练集计算，并且需要与模型权重一起保存。推理时必须使用相同的统计量，否则即使模型预测值正确，反标准化得到的实际动作也可能发生严重偏差。

### 5.5 Flow Matching：连续动作生成

流匹配（Flow Matching）是 π₀、SmolVLA 等 VLA 使用的重要连续生成方法。参见 [π₀](https://arxiv.org/abs/2410.24164)与 [SmolVLA](https://arxiv.org/abs/2506.01844)。

其基本思想是学习一个随时间变化的向量场，将初始随机噪声逐渐变换为符合当前任务的动作序列。

设专家示范的真实动作块为 $A$，随机噪声为 $Z$，构造从噪声到真实动作的线性插值：

$$
A_\tau=(1-\tau)Z+\tau A
$$

其中，$\tau\in[0,1]$ 表示生成进度，与机器人执行动作的物理时间不同。

对应的目标速度向量为：

$$
v^*=A-Z
$$

模型需要根据观察、任务条件和当前中间状态预测这个速度向量：

$$
v_\theta=v_\theta(A_\tau,\tau,o_t,l)
$$

采用均方误差构建一种简化的条件流匹配训练目标：

$$
\mathcal{L}=
\mathbb{E}
\left[
\|v_\theta-(A-Z)\|^2
\right]
$$

![流匹配动作生成过程概念示意](assets/05-embodied-agents/08-flow-matching.svg)

*图 8　流匹配动作生成过程概念示意*

推理阶段没有真实专家动作可供参考，因此模型需要从随机噪声开始，利用学习得到的向量场逐步积分，生成最终的连续动作块。

训练与推理的简化流程如下，具体模型可能使用不同时间方向约定、噪声采样策略和数值求解方法。

```python
# 概念性伪代码：Flow Matching 训练
observation, target_actions, mask = sample_batch()

noise = random_noise_like(target_actions)
tau = sample_time()

mixed = (1 - tau) * noise + tau * target_actions
target_velocity = target_actions - noise

pred_velocity = model(
    observation, mixed, tau
)

loss = masked_mse(
    pred_velocity,
    target_velocity,
    mask
)

update_parameters(loss)
```

Flow Matching 与机器人强化学习并不是同一个概念。Flow Matching 描述的是动作分布的生成与学习机制，而强化学习描述的是通过奖励优化策略的方式。

### 5.6 VLA 预训练与微调

VLA 的训练一般可以划分为以下阶段。

![VLA 的典型训练与部署流程](assets/05-embodied-agents/09-vla-training-pipeline.svg)

*图 9　VLA 的典型训练与部署流程*

在特定机器人任务的微调过程中，可以选择冻结视觉语言主干，仅训练动作专家和输入输出映射层。这能够降低训练资源消耗，但如果目标场景的视觉分布与预训练差异较大，也可能需要进一步调整视觉相关模块。

模型冻结（Freezing）意味着参数不参与更新，不意味着该模块不参与前向计算。

微调时应特别注意以下事项：

- 按完整 Episode 划分训练集、验证集和测试集，避免同一轨迹的相邻帧泄漏。
- 将标准化统计量、预处理配置、机器人接口和模型权重一起管理。
- 保存训练检查点（Checkpoint），必要时同时保存优化器及训练进度。
- 不仅使用离线验证损失选择模型，还要在统一环境中进行闭环操作测试。

How-Agentic 小食铺使用 SmolVLA 和 LeRobot 进行策略微调，采用550条示范轨迹，划分为440条训练、55条验证和55条预留测试轨迹，并冻结视觉语言主干。这是一个针对具体双臂装盘任务的教学配置，而不是 VLA 训练的通用数据规模要求。

## 6. VLA 推理与闭环执行

### 6.1 开环执行与闭环执行

开环执行（Open-loop Execution）是指系统按照预先确定的动作序列执行，不依据新的环境观察调整后续动作。

闭环执行（Closed-loop Execution）则根据动作执行后的环境反馈，不断更新观察并重新决策。

![开环执行与闭环执行](assets/05-embodied-agents/10-open-closed-loop.svg)

*图 10　开环执行与闭环执行*

这里的开环与闭环主要指策略层是否利用新观察进行决策。即使高层策略采用开环动作序列，底层关节控制器仍然可能使用闭环反馈控制。

### 6.2 滚动时域执行（Receding Horizon Execution）

动作块预测与闭环执行可以结合使用。

假设模型一次性生成50步动作，但实际只执行前10步，然后重新获取观察，并生成下一段50步动作。

这种方式称为滚动时域执行，其思想与模型预测控制（MPC）中的滚动时域机制相似，但并不意味着 VLA 内部一定使用了 MPC 优化算法。

![动作块预测与滚动执行演示](assets/05-embodied-agents/receding-horizon.svg)

*动作块预测与滚动执行演示：预测长度 H = 50 步，实际执行长度 K = 10 步。*

| 参数 | 示例值 |
|---|---|
| 预测长度 H | 50 步 |
| 实际执行长度 K | 10 步 |
| 预测动作覆盖时间 | 3.00 s |
| 重新观察间隔 | 0.60 s |

以每步动作对应0.06秒物理时间为例，不包含模型推理及通信耗时。原交互式演示转为静态图及参数表；任意 H、K 对应的时间分别为 $0.06H$ 和 $0.06K$ 秒。

预测长度 $H$ 与执行长度 $K$ 是两个不同的参数，并且通常满足：

$$
1\leq K\leq H
$$

执行长度越短，系统重新观察环境的频率越高，但推理开销和动作衔接压力也越大。执行长度越长，运动可能更加连贯，但环境变化后不能及时调整的风险也会增加。

### 6.3 同步推理与异步推理

同步推理（Synchronous Inference）按照观察、推理、执行的顺序运行。当一个动作块执行结束后，机器人需要等待新的动作预测结果。

异步推理（Asynchronous Inference）则将模型预测与机器人执行解耦，使机器人执行当前动作块时，策略服务可以提前生成下一段动作。

![同步与异步动作块推理机制](assets/05-embodied-agents/11-sync-async-inference.svg)

*图 11　同步与异步动作块推理机制*

LeRobot 的异步推理架构将策略推理服务（Policy Server）与机器人客户端（Robot Client）分离，通过动作队列支持并行推理和执行。参见 [LeRobot — Asynchronous Inference](https://huggingface.co/docs/lerobot/main/async)。

异步推理需要处理以下工程问题。

| 工程问题 | 解决思路 |
|---|---|
| 推理延迟 | 提前触发下一次预测 |
| 动作队列耗尽 | 设置队列阈值和安全降级策略 |
| 观察数据过时 | 使用时间戳判断有效性 |
| 新旧动作重叠 | 对齐时间步并处理重叠动作 |
| 动作衔接不连续 | 动作融合、平滑及约束校验 |
| 网络或模型服务异常 | 由本地控制系统执行安全处置 |

异步推理可以减少等待时间，但并不能保证硬实时性。当推理速度不足或网络发生故障时，系统仍然可能出现动作队列耗尽。

### 6.4 策略、执行器与检查器

一个完整的具身智能体不应该只有 VLA 模型，还需要独立的执行与验证机制。

| 模块 | 职责 |
|---|---|
| Policy | 根据观察生成动作 |
| Executor | 校验动作并驱动机器人 |
| Checker | 根据物理状态判断完成及异常情况 |
| Runtime | 管理循环、暂停、终止、恢复与预算 |
| Safety Controller | 独立执行安全约束及故障处置 |

在仿真环境中，检查器可以利用物理引擎提供的精确物体坐标、接触状态和速度进行结果判定。但是，如果模型在真实部署中无法获得这些信息，就不能在仿真评测时将其作为模型输入，否则会造成不公平的额外信息泄漏。

同步闭环执行的简化逻辑如下。

```python
# 概念性伪代码，以仿真环境为例

while runtime.can_continue():

    observation = environment.observe()

    action_chunk = policy.predict(
        observation, instruction
    )

    for action in action_chunk[:execution_horizon]:

        validated_action = validator.validate(action)

        feedback = executor.step(validated_action)

        if checker.detect_failure(feedback):
            runtime.pause_or_abort()
            break

        if checker.detect_completion(feedback):
            runtime.request_final_confirmation()
            break

    if runtime.is_terminal():
        break

result = checker.final_evaluate()
```

需要注意，真实工业设备的安全控制不能依赖这一类 Python 循环单独承担，必须由符合设备要求的独立控制与安全系统实现。

### 6.5 分布偏移与异常恢复

机器人模仿学习面临一个重要问题，即分布偏移（Distribution Shift）与累积误差（Compounding Error）。

模型训练时看到的大多是专家操作产生的状态，但实际执行时，模型自身的不准确动作可能改变环境，使之后的观察落入训练数据很少覆盖的区域。

例如，机器人原本需要抓取工件，却在接近过程中将工件碰偏。后续观察与训练中的正常抓取示范不同，模型可能持续在错误位置抓取。

![策略执行逐渐偏离专家示范分布的概念示意](assets/05-embodied-agents/12-distribution-shift.svg)

*图 12　策略执行逐渐偏离专家示范分布的概念示意，非实测数据*

DAgger（Dataset Aggregation）是解决此类问题的经典模仿学习方法。其通过收集当前策略实际访问的状态，由专家提供相应的正确动作标注，并将新增样本加入数据集进行迭代训练。参见 [DAgger](https://proceedings.mlr.press/v15/ross11a.html)。

对于实际具身系统，闭环反馈只是提供纠偏机会，并不代表模型已经具备纠偏能力。可靠的恢复通常需要专门的恢复数据、预定义恢复技能、异常监控和人工介入。

## 7. 机器人仿真、评测与迭代

### 7.1 机器人仿真与数字孪生

物理仿真环境能够模拟机器人关节运动、物体刚体动力学、重力、摩擦、接触及碰撞，为机器人学习提供可控的实验环境。

机器人仿真器通常承担四类职责：生成观察、执行动作、计算环境变化、提供评测所需的状态信息。

| 仿真工具 | 主要定位 |
|---|---|
| MuJoCo | 多关节动力学仿真及机器人学习 |
| SAPIEN | 机器人操作、关节物体与物理交互 |
| NVIDIA Isaac Sim | 高保真机器人仿真、传感器及合成数据 |
| NVIDIA Isaac Lab | 基于 Isaac Sim 的机器人学习与实验框架 |
| Gazebo | 与机器人软件生态集成的仿真环境 |

机器人仿真具有以下价值：

- 在可控条件下采集大量示范轨迹。
- 避免训练和实验过程中直接损坏真实设备。
- 通过固定初始场景实现可复现评测。
- 生成不同物体、光照、空间布局及传感器条件。
- 验证模型部署前的观察、动作和控制接口。

RoboTwin 2.0 是面向双臂机器人操作的数据生成与评测平台，使用仿真生成多样化示范，并提供统一的任务评价机制。其正式发表于 ICML 2026。参见 [RoboTwin 2.0 论文](https://proceedings.mlr.press/v306/chen26j.html)与[官方文档](https://robotwin-platform.github.io/doc/)。

需要区分机器人仿真与数字孪生。仿真环境可以独立于真实设备存在，而数字孪生通常还需要与具体物理对象及其生命周期信息建立关联，并按应用目标保持必要的状态同步。

### 7.2 Sim-to-Real 与域随机化

在仿真环境中训练完成的机器人策略，并不一定能够直接部署到真实机器人。

这是因为仿真与现实之间存在差异，即 Sim-to-Real Gap（仿真到现实的差距）。

| 差异类型 | 典型问题 |
|---|---|
| 视觉差异 | 光照、材质、反射、相机畸变 |
| 几何差异 | 尺寸误差、安装位置误差 |
| 动力学差异 | 质量、惯量、摩擦及柔性变形 |
| 控制差异 | 电机响应、关节间隙、控制延迟 |
| 传感器差异 | 噪声、遮挡、采样频率 |
| 通信差异 | 网络延迟、数据丢失、时间同步误差 |

域随机化（Domain Randomization）通过在训练环境中改变视觉与物理参数，提高策略对不同环境条件的适应能力。

![域随机化的基本思想](assets/05-embodied-agents/13-domain-randomization.svg)

*图 13　域随机化的基本思想*

RoboTwin 2.0 的域随机化设计覆盖环境杂物、背景纹理、光照、桌面高度以及语言指令等维度。参见 [RoboTwin 2.0 论文](https://proceedings.mlr.press/v306/chen26j.html)。

除了域随机化，仿真到现实迁移还可以通过系统辨识（System Identification）、真实设备标定、少量真实示范微调等方法改善。

但无论采用哪种技术，真实设备仍然需要独立验证和安全验收。

### 7.3 具身智能体的评测指标

具身智能体评测必须以真实任务结果为核心，而不能仅依赖模型训练损失或动作预测误差。

| 评测维度 | 典型指标 |
|---|---|
| 任务完成 | Task Success Rate |
| 操作质量 | 抓取成功率、放置精度、装配误差 |
| 执行效率 | 任务完成时间、动作步数 |
| 模型性能 | 推理延迟、推理频率、资源消耗 |
| 安全性 | 碰撞率、约束违反率 |
| 稳定性 | 多次重复执行的成功率波动 |
| 泛化能力 | 未见物体、环境、指令和机器人表现 |
| 恢复能力 | 异常恢复成功率、重试次数 |
| 人工介入 | 人工干预频率、干预耗时 |

任务成功率的计算方式为：

$$
SR=\frac{N_{\text{success}}}{N_{\text{total}}}\times100\%
$$

评测前需要明确失败、超时、服务异常等情况的处理规则，不能只统计成功完成推理的任务。

### 7.4 基于物理状态的任务验收

以双臂机器人将汉堡与薯条放入餐盘为例，不能仅依据俯视图中食物位于餐盘区域就判定成功。

完整的成功条件应同时考虑物体位置、释放状态以及稳定性。

| 验收条件 | 判断依据 |
|---|---|
| 位置正确 | 物体处于目标区域，同时满足高度要求 |
| 已经释放 | 开爪指令、实际夹爪状态与无夹持接触 |
| 运动稳定 | 线速度与角速度处于允许范围 |
| 持续满足 | 上述条件连续成立一定时间 |
| 任务完整 | 所有目标物体均已完成操作 |
| 预算合规 | 未超过规定动作数或时间 |

例如，可以在仿真中要求位置、释放和稳定条件连续满足1秒，再进入1秒的静置确认阶段。如果条件在计时过程中失效，则重新开始计时。

这些时间和阈值应在模型对比实验前确定，而不能在看到实验结果后针对某个模型临时调整。

### 7.5 离线评测与闭环评测

具身策略模型需要区分两类评价。

| 评测方式 | 评价对象 |
|---|---|
| Offline Evaluation | 模型在已有示范数据上的预测表现 |
| Closed-loop Evaluation | 模型接管机器人后的实际任务表现 |

How-Agentic 第9章给出了一个有代表性的实测案例。

![不同训练检查点的闭环装盘结果](assets/05-embodied-agents/checkpoint-evaluation.svg)

*不同训练检查点的闭环装盘结果：How-Agentic 小食铺，相同的5个开发场景。*

| 检查点 | 验证损失 | 闭环装盘成功次数 |
|---|---|---|
| 8,000 步 | 0.0127 | 3/5 |
| 18,000 步 | 0.0094 | 1/5 |

尽管18,000步模型的离线验证损失更低，但在这组开发场景中，8,000步模型的闭环任务表现更好。

选定8,000步检查点后，该项目进一步在20个预留场景中比较预训练模型与微调模型。

![预留场景闭环任务成功率](assets/05-embodied-agents/held-out-evaluation.svg)

*预留场景闭环任务成功率。数据来源：[How-Agentic 第9.5节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter09.md)。*

| 模型 | 成功次数 | 成功率 |
|---|---|---|
| 预训练模型 | 0/20 | 0% |
| 微调模型 | 6/20 | 30% |

这一实验说明，离线损失下降并不保证闭环任务成功率同步提高。因为实际执行时，一个小的动作误差可能改变环境状态，并进一步影响后续动作预测。

同时需要注意，该结果仅对应小食铺的具体机器人接口、仿真适配器与测试配置，测试样本数量有限，不能直接用于判断 SmolVLA 在其他机器人上的整体性能，也不足以证明后期检查点一定发生了过拟合。

### 7.6 异常检测与状态机

具身智能体中的很多异常不能仅通过一个静态阈值判断，而需要结合当前任务阶段。

以抓取操作为例，工件位于桌面上，在接近阶段属于正常现象，在抓取完成后的搬运阶段却可能意味着抓空或掉落。

因此，可以使用有限状态机（Finite State Machine，FSM）维护机器人操作阶段。

![机器人抓取过程中的异常监控状态机](assets/05-embodied-agents/14-grasp-monitoring-fsm.svg)

*图 14　机器人抓取过程中的异常监控状态机*

对于双臂机器人，两条机械臂可能处于不同阶段，因此应分别维护其状态机，并关联各自操作的目标物体。

How-Agentic 的抓空提醒设计还体现了几个重要的工程原则：

- 抓取尝试开始后，预留合理的物理响应时间再判断失败。
- 区分主动释放和搬运途中意外滑落。
- 仿真动作超时应依据物理仿真时间，而非等待模型推理或人工暂停的墙钟时间。
- 对同一次异常进行事件去重，避免恢复后被旧异常反复打断。
- 监控与异常判断由后端执行程序负责，前端只负责展示事件和接收用户操作。

异常监控功能可以通过误报率、漏报率、提醒延迟和减少的无效动作数量进行评价。即使该功能没有提高机器人本身的任务成功率，也可能显著改善运行效率和可控性。

## 8. 主流具身智能模型与开发框架

### 8.1 代表性机器人学习模型

以下选取能够体现不同技术路线的代表性模型，而非按照发布时间或性能进行排名。

| 模型 | 核心技术 | 主要定位 |
|---|---|---|
| [SayCan](https://say-can.github.io/) | LLM + 技能可执行性评价 | 分层任务规划 |
| [RT-1](https://robotics-transformer1.github.io/) | Transformer 机器人策略 | 多任务机器人操作 |
| [RT-2](https://robotics-transformer.github.io/) | VLM + 离散动作 Token | 视觉语义到机器人动作 |
| [ACT](https://tonyzhaozh.github.io/aloha/) | Transformer + 动作块 | 精细双臂操作 |
| [Diffusion Policy](https://diffusion-policy.cs.columbia.edu/) | 条件扩散生成 | 连续动作策略 |
| [OpenVLA](https://openvla.github.io/) | 预训练 VLM + 动作 Token | 开放式通用机器人策略 |
| [π₀](https://www.pi.website/blog/pi0) | VLM + Flow Matching | 通用机器人操作 |
| [π₀.₅](https://www.pi.website/blog/pi05) | 异构数据联合训练 | 开放环境泛化 |
| [SmolVLA](https://huggingface.co/docs/lerobot/main/smolvla) | 轻量 VLM + 动作专家 | 低资源机器人学习 |
| [GR00T](https://github.com/NVIDIA/Isaac-GR00T) | 多模态机器人基础模型 | 通用机器人及人形机器人操作 |

ACT、Diffusion Policy 等属于机器人策略学习的重要方法，但并不必然属于具备语言条件输入的 VLA 模型。

其中值得重点了解的三个模型为：

![OpenVLA、π₀ 和 SmolVLA 代表性模型技术示意](assets/05-embodied-agents/representative-vla-models.svg)

*代表性模型示意：原聊天检索照片无法取得原始文件，替换为原创技术示意图；真实机器人演示见各项目链接。*

**OpenVLA**

基于7B级视觉语言模型，使用约97万条机器人 Episode 进行预训练，是学习动作 Token 及跨机器人策略的重要代表。参见 [OpenVLA](https://openvla.github.io/)。

**π₀ / π₀.₅**

代表连续动作生成和通用机器人策略路线，π₀.₅ 进一步研究不同数据来源的联合训练与开放环境泛化问题。参见 [π₀](https://www.pi.website/blog/pi0)与 [π₀.₅](https://www.pi.website/blog/pi05)。

**SmolVLA**

Hugging Face 推出的轻量化 VLA，适合研究机器人示范学习、模型微调、动作块预测和异步推理，具有较低的训练与部署门槛。参见 [LeRobot — SmolVLA](https://huggingface.co/docs/lerobot/main/smolvla)。

对于人形机器人方向，还可以关注 NVIDIA Isaac GR00T 系列及其训练、仿真和部署生态。NVIDIA 在2026年7月公布了 GR00T 1.7 及相应的端到端开发流程。参见 [NVIDIA — Develop Humanoid Robot Policies End-to-End with NVIDIA Isaac GR00T](https://developer.nvidia.com/blog/develop-humanoid-robot-policies-end-to-end-with-nvidia-isaac-gr00t/)。

### 8.2 具身智能开发工具链

具身智能系统的开发通常需要多个不同层次的软件工具，而不是仅安装一个 Agent 框架。

| 技术工具 | 所属层次 | 主要用途 |
|---|---|---|
| [PyTorch](https://pytorch.org/) | 深度学习 | 模型训练、微调与推理 |
| [LeRobot](https://github.com/huggingface/lerobot) | 机器人学习 | 数据采集、数据集、策略训练和部署 |
| [OpenPI](https://github.com/Physical-Intelligence/openpi) | VLA 模型 | π 系列策略训练及推理 |
| [ROS 2](https://docs.ros.org/) | 机器人中间件 | 机器人模块通信、传感器与控制集成 |
| [MoveIt 2](https://moveit.picknik.ai/) | 运动规划 | 运动学、碰撞检测与路径规划 |
| [ros2_control](https://control.ros.org/) | 控制框架 | 控制器和机器人硬件接口 |
| [SAPIEN](https://sapien-sim.github.io/) | 物理仿真 | 机器人操作及物理交互 |
| [RoboTwin](https://robotwin-platform.github.io/) | 学习与评测 | 双臂任务、示范生成、策略评测 |
| [Isaac Lab](https://isaac-sim.github.io/IsaacLab/) | 机器人学习 | 大规模仿真训练和策略评价 |
| [LIBERO](https://libero-project.github.io/) | 评测基准 | 语言条件下的机器人操作评测 |

其中，ROS 2 和 MoveIt 2 主要解决机器人系统集成与运动规划问题，并不是 VLA 模型本身。LeRobot 则主要解决机器人学习工作流的问题。

![具身智能系统相关技术层次](assets/05-embodied-agents/15-technology-stack.svg)

*图 15　具身智能系统相关技术层次，各层为职责划分，实际实现可以跨层集成*

对于以理解 VLA 原理为目的的学习路线，可以优先选择 SmolVLA、LeRobot 和 RoboTwin，不需要同时深入学习所有机器人框架。

## 9. 具身智能体在 AI 全栈系统中的应用

### 9.1 具身智能系统的总体架构

对于 AI 全栈开发工程师，更重要的能力是理解如何将 VLA、机器人控制程序、任务规划 Agent 和软件应用组织为完整系统。

![具身智能 AI 全栈系统的逻辑架构](assets/05-embodied-agents/16-fullstack-architecture.svg)

*图 16　具身智能 AI 全栈系统的逻辑架构*

这里需要重点区分三种运行循环。

| 运行循环 | 主要职责 |
|---|---|
| Agent Loop | 业务级任务规划、工具及技能选择 |
| Policy Loop | 根据视觉与本体状态预测机器人动作 |
| Control Loop | 按设备要求执行低层运动控制 |

三种循环运行在不同的时间尺度上。

LLM Agent 可以通过 MCP、REST API 等接口发起高级操作任务，但不适合直接承担高频关节控制。

### 9.2 工业制造中的典型应用

| 工业场景 | 传统技术路线 | VLA 的潜在价值 |
|---|---|---|
| 机床上下料 | 固定轨迹、机器人程序 | 适应工件位置与场景变化 |
| 无序抓取 | 工业视觉、位姿估计 | 结合语义理解选择目标 |
| 柔性分拣 | 分类模型、规则控制 | 根据自然语言调整分拣要求 |
| 产品装配 | 运动规划、力控 | 适应复杂操作条件 |
| 仓储搬运 | 调度算法、AGV | 与物体操作及语义任务结合 |
| 工业协作 | 示教与任务程序 | 提供更灵活的人机交互方式 |

对于固定生产节拍、高精度且工艺稳定的任务，传统工业机器人程序往往更加成熟、可预测，并具有明确的验收方法。

VLA 更适合探索环境变化较大、对象多样、需要灵活视觉理解和操作适应性的任务。工程上不应因为引入 VLA 而放弃已有运动规划、控制算法和安全系统。

### 9.3 与工业数字孪生的结合

数字孪生可以为具身智能体提供具有物理语义的虚拟训练与验证环境，而具身智能体则可以为数字孪生环境提供自主操作和任务执行能力。

![工业数字孪生与具身智能体的结合方式](assets/05-embodied-agents/17-digital-twin-integration.svg)

*图 17　工业数字孪生与具身智能体的结合方式（应用架构示例）*

对于工业场景，一个具有机器人学习能力的数字孪生环境需要具备相应的信息基础。

| 资产信息 | 对具身智能的作用 |
|---|---|
| 元数据 | 提供对象类别、名称和任务语义 |
| 几何 | 提供视觉外观、尺寸、关节结构和碰撞几何 |
| 物理 | 支持质量、惯量、摩擦和接触计算 |
| 行为 | 描述设备运动及物理交互规则 |
| 接口 | 定义装配、操作、连接与空间约束 |

仅具备三维可视化能力的数字孪生场景，通常不能直接作为 VLA 的训练环境。还需要补充机器人运动学、物理仿真、控制器、传感器模型以及任务评价接口。

### 9.4 工业具身智能的安全边界

与普通软件智能体相比，工业具身智能体涉及更直接的物理风险。

工业部署中，应当采用分层防御与独立安全控制机制。

| 安全机制 | 主要作用 |
|---|---|
| Joint Limits | 限制关节允许的运动范围 |
| Workspace Limits | 限制允许进入的空间区域 |
| Velocity / Force Limits | 限制速度、力和力矩 |
| Collision Detection | 检测潜在或实际碰撞 |
| Safety Interlock | 依据设备状态禁止不安全操作 |
| Emergency Stop | 紧急停止危险运动 |
| Watchdog | 处理模型、通信或控制程序异常 |
| Human-in-the-Loop | 高风险任务的人为确认与介入 |

关节限位并不等于碰撞保护，模型生成的合法数值也不代表动作满足工艺和安全约束。

对于真实工业机器人，应通过风险评估及符合设备与适用标准要求的安全系统进行验证，不应将大模型判断作为唯一安全依据。工业 AI 的权限、安全与治理机制参见 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 10. 知识自检

### IND-05 知识掌握进度

- [ ] 具身智能、具身智能体及软件 Agent 的区别
- [ ] LLM、VLM、VLA 的输入输出及职责
- [ ] 分层技能调用与端到端动作生成
- [ ] 观察空间、动作空间与本体感知
- [ ] 关节空间、笛卡尔空间、FK 与 IK
- [ ] 控制目标状态与物理实际状态
- [ ] 机器人示范数据、Episode 与 Trajectory
- [ ] 模仿学习、行为克隆与动作块预测
- [ ] Flow Matching 连续动作生成原理
- [ ] VLA 预训练、微调及数据标准化
- [ ] 控制周期、滚动时域执行与闭环反馈
- [ ] 同步推理与异步推理
- [ ] 分布偏移、DAgger 与异常恢复
- [ ] 机器人仿真、域随机化与 Sim-to-Real
- [ ] 离线损失、闭环任务评测与状态机监控
- [ ] 具身智能全栈架构及工业安全边界

学习完成后，应当能够解释以下核心问题：为什么机器人理解语言不代表能够正确执行动作？为什么需要动作块及闭环观察？为什么离线损失更低的模型不一定具有更高的任务成功率？如何将一个 VLA 模型接入真实机器人或仿真系统，并通过独立的执行、检查与安全模块构建可控的具身智能体？

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Datawhale — How-Agentic 第9章：具身智能体](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter09.md) | 双臂机器人、观察与动作接口、示范学习、闭环执行及评测 |
| [Aligning Cyber Space with Physical World: A Comprehensive Survey on Embodied AI](https://arxiv.org/abs/2407.06886) | 具身智能综合综述 |
| [SayCan](https://arxiv.org/abs/2204.01691) | 语言任务规划与机器人技能可执行性 |
| [RT-2](https://proceedings.mlr.press/v229/zitkovich23a.html) | 视觉语言动作模型及动作 Token |
| [OpenVLA](https://openvla.github.io/) | 开源 VLA 模型及机器人策略微调 |
| [π₀: A Vision-Language-Action Flow Model](https://arxiv.org/abs/2410.24164) | Flow Matching 与通用机器人控制 |
| [π₀.₅: Open-World Generalization](https://www.pi.website/blog/pi05) | 开放环境泛化 |
| [SmolVLA](https://arxiv.org/abs/2506.01844) | 轻量 VLA、动作专家与异步推理 |
| [ACT](https://tonyzhaozh.github.io/aloha/) | 动作块预测与双臂模仿学习 |
| [Diffusion Policy](https://diffusion-policy.cs.columbia.edu/) | 基于扩散模型的连续动作生成 |
| [DAgger](https://proceedings.mlr.press/v15/ross11a.html) | 模仿学习中的分布偏移与数据聚合 |
| [LeRobot 官方文档](https://huggingface.co/docs/lerobot/main/index) | 机器人学习工具链 |
| [LeRobot — Asynchronous Inference](https://huggingface.co/docs/lerobot/main/async) | 异步策略推理机制 |
| [LeRobotDataset v3.0](https://huggingface.co/docs/lerobot/main/lerobot-dataset-v3) | 机器人示范数据组织 |
| [RoboTwin 2.0](https://proceedings.mlr.press/v306/chen26j.html) | 双臂数据生成、域随机化与评测 |
| [SAPIEN — Drive Robot with PID Controller](https://sapien-sim.github.io/docs/user_guide/robotics/pid.html) | 机器人关节驱动与仿真控制 |
| [MoveIt 2 Documentation](https://moveit.picknik.ai/main/index.html) | 运动学、运动规划及机器人操作 |
| [Isaac Lab Documentation](https://isaac-sim.github.io/IsaacLab/main/index.html) | 机器人仿真与学习框架 |
| [NVIDIA Isaac GR00T](https://github.com/NVIDIA/Isaac-GR00T) | 机器人基础模型 |
