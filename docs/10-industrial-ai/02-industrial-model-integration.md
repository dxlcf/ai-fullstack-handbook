---
read_date: null
is_read: false
mastery: null
---

# 工业算法与工具服务化

- **教程 ID：** IND-02
- **所属模块：** 智能制造与工业 AI（`11-industrial-ai`）
- **学习优先级：** P1（进阶）
- **前置知识：** [IND-01《工业业务系统与数据体系》](01-industrial-systems-and-data.md)、[AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md)、[BE-08《SQLAlchemy 与数据库访问》](../03-backend/08-orm-and-migrations.md)、[LM-10《大模型应用评测基础》](../05-llm/10-llm-evaluation.md)
- **参考资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

工业 AI 应用不仅需要大语言模型（LLM）提供自然语言理解、知识问答和任务规划能力，还需要传统工业算法提供专业的数据分析、预测、诊断、优化和仿真能力。

例如：

- 使用信号处理与机器学习算法进行设备故障诊断；
- 使用回归模型预测产品质量；
- 使用运筹优化算法生成生产调度方案；
- 使用计算机视觉模型检测产品缺陷；
- 使用仿真模型评估生产方案。

这些算法通常以科研代码、Python 脚本、模型文件、专业软件或独立计算程序的形式存在。

AI 全栈开发工程师需要解决的问题，是如何将这些专业算法转化为能够被 Web 应用、业务系统和 Agent 可靠调用的软件能力。

| 知识内容 | 掌握要求 |
|---|---|
| 常见工业算法及其应用 | 理解输入、输出及适用范围 |
| 工业算法服务化 | 重点掌握 |
| 算法输入输出契约 | 重点掌握 |
| 时序数据与特征处理 | 重点掌握工程方法 |
| 同步推理与异步计算 | 掌握选型 |
| 算法与模型版本管理 | 重点掌握 |
| 算法置信度与结果验证 | 重点掌握 |
| Agent Tool 与 MCP 接入 | 掌握集成方式 |

本篇不深入信号处理、机器学习、运筹优化、数字孪生等领域的数学推导，也不重复 FastAPI、MCP 和 Agent 工具的通用 API，而是重点讲解工业算法与 AI 全栈应用之间的工程衔接。

## 2. 工业算法与大语言模型的关系

### 2.1 常见工业算法

工业算法并不局限于深度学习模型，还包括统计分析、规则判断、数学优化和机理仿真等计算方法。

| 应用领域 | 常见算法或技术 | 主要目标 |
|---|---|---|
| 故障诊断 | FFT、特征提取、SVM、CNN | 判断设备故障类型 |
| 异常检测 | 统计阈值、Isolation Forest、自编码器 | 发现异常运行状态 |
| 预测性维护 | 时序预测、生存分析、剩余寿命预测 | 评估维护需求 |
| 质量预测 | 线性回归、随机森林、XGBoost、神经网络 | 预测质量指标或不合格风险 |
| 生产调度 | MILP、CP-SAT、遗传算法 | 优化任务与资源分配 |
| 工业视觉 | 图像分类、目标检测、图像分割 | 识别产品缺陷 |
| 工艺优化 | 贝叶斯优化、多目标优化 | 寻找合适的工艺参数 |
| 工业仿真 | 离散事件仿真、物理机理模型 | 评估生产或工程方案 |

其中：

- FFT（Fast Fourier Transform）：快速傅里叶变换。
- SVM（Support Vector Machine）：支持向量机。
- CNN（Convolutional Neural Network）：卷积神经网络。
- MILP（Mixed-Integer Linear Programming）：混合整数线性规划。
- CP-SAT：基于约束规划与 SAT 求解技术的求解器。

对于 AI 全栈开发岗位，不要求重新研究所有工业算法，但需要理解它们能够解决什么问题、需要什么数据，以及计算结果具有什么含义。

### 2.2 工业算法与 LLM 的职责划分

传统工业算法与大语言模型具有不同的能力特点。

| 对比维度 | 专业工业算法 | 大语言模型 |
|---|---|---|
| 主要输入 | 数值、信号、图像、约束条件 | 文本、多模态内容、工具结果 |
| 主要输出 | 数值、分类、预测、优化方案 | 自然语言、结构化内容、工具调用请求 |
| 核心优势 | 专业计算、定量分析、约束求解 | 语义理解、知识整合、任务协调 |
| 结果验证 | 数值误差、领域规则、约束检查 | 事实一致性、任务完成度、证据支持 |
| 适用范围 | 明确的计算任务 | 灵活的语言与综合分析任务 |

例如，当用户提出：

> 分析 MOTOR-001 最近一小时的振动数据，判断是否存在轴承故障，并给出检查建议。

合理的职责划分是：

1. LLM 理解用户意图，确定设备和时间范围。
2. 数据查询服务获取设备振动数据。
3. 信号处理算法提取时域和频域特征。
4. 故障诊断模型识别可能的故障类型。
5. RAG 检索设备手册和维修规程。
6. LLM 综合算法结果与文档证据，生成分析报告。

![图 1　LLM、工业算法与知识检索的职责分工（逻辑关系，不代表并行执行顺序）](assets/02-industrial-model-integration/01-llm-algorithm-roles.svg)

*图 1　LLM、工业算法与知识检索的职责分工（逻辑关系，不代表并行执行顺序）*

**专业算法负责计算，LLM 负责理解、协调与解释，业务规则和专业人员负责必要的验证与确认。**

不应让 LLM 直接替代经过验证的数值计算、故障识别、数学优化或工业控制程序。

## 3. 工业算法的服务化

### 3.1 什么是算法服务化

算法服务化（Algorithm Serving）是指将原本独立运行的算法封装为具有明确输入输出契约、可通过程序调用、可独立管理和验证的软件能力。

例如，在科研环境中，一个故障诊断程序可能需要人工完成以下操作：

```text
读取 CSV 文件
    ↓
数据预处理
    ↓
特征提取
    ↓
加载训练好的模型
    ↓
执行故障诊断
    ↓
输出结果和图表
```

完成服务化后，业务系统只需要提交设备标识和分析时间范围，算法服务负责执行内部计算，并返回标准化的诊断结果。

| 对比维度 | 科研算法代码 | 工程化算法服务 |
|---|---|---|
| 使用方式 | 人工运行脚本 | 函数、API 或工具调用 |
| 输入 | 本地文件、手动变量 | 标准化数据契约 |
| 输出 | 控制台、图表、文件 | 结构化结果及资源引用 |
| 参数管理 | 修改代码 | 配置与请求参数 |
| 模型管理 | 本地模型文件 | 明确的模型版本 |
| 异常处理 | 人工排查 | 标准化异常与状态 |
| 执行环境 | 个人计算机 | 可部署的运行环境 |
| 结果追溯 | 实验记录 | 持久化运行记录 |
| 使用者 | 算法研究人员 | Web 应用、业务系统、Agent |

算法服务化并不意味着必须使用微服务架构。它首先是一种**计算能力封装与工程化交付方式**。

### 3.2 算法服务的内部结构

一个具有代表性的工业算法服务可以划分为以下几个部分。

![图 2　工业算法服务的内部逻辑结构](assets/02-industrial-model-integration/02-algorithm-service-architecture.svg)

*图 2　工业算法服务的内部逻辑结构*

其中，算法核心应尽可能独立于 Web 框架、数据库和 Agent 框架，以便进行单元测试、算法替换以及多场景复用。

### 3.3 不同的算法封装方式

| 封装方式 | 主要特点 | 适用场景 |
|---|---|---|
| Python 函数或模块 | 直接调用，开发成本低 | 小型算法、同一应用内部使用 |
| REST API | 跨进程、跨语言、接口明确 | 独立算法服务 |
| gRPC | 强类型契约，支持高效的二进制通信 | 有明确性能需求的内部服务 |
| 消息队列与 Worker | 支持耗时任务和资源隔离 | 调度优化、复杂仿真 |
| 专用模型推理服务 | 面向模型推理和计算资源管理 | 深度学习、工业视觉 |
| MCP Server | 向 AI 应用提供标准化工具接入 | Agent 和 Copilot 集成 |

这些方式可以组合使用。例如，MCP Server 可以调用 REST API，而 REST API 可以将耗时任务提交给后台 Worker。

对于规模适中的工业 AI 应用，优先采用 **Python 算法模块 + FastAPI + 按需引入的后台 Worker**，不必从一开始就建设复杂的算法服务平台。

## 4. 常见工业算法的服务接口

工业算法服务设计的第一步，是明确算法能够接收什么数据、完成什么计算，以及返回什么结果。

### 4.1 设备故障诊断

设备故障诊断（Fault Diagnosis）主要用于识别设备是否存在异常及可能的故障类型。

典型计算流程为：

![图 3　基于特征提取的典型设备故障诊断流程（示意信号，非真实测量数据）](assets/02-industrial-model-integration/03-fault-diagnosis-flow.svg)

*图 3　基于特征提取的典型设备故障诊断流程（示意信号，非真实测量数据）*

部分深度学习模型也可以直接使用原始信号或信号转换后的表示，不一定需要人工构造全部特征。

| 输入 | 输出 |
|---|---|
| 设备标识 | 异常状态 |
| 分析时间窗口 | 候选故障类型 |
| 振动、温度、电流等数据 | 模型评分或概率估计 |
| 采样频率、传感器信息 | 关键特征 |
| 设备转速、负载等工况 | 数据质量与适用性说明 |

接口示例：`POST /api/v1/diagnoses`

需要注意，异常检测与故障诊断并不完全相同。发现设备偏离正常状态，不代表已经确定具体故障原因。

### 4.2 产品质量预测

质量预测（Quality Prediction）主要根据生产条件和过程数据，预测产品质量指标或不合格风险。

| 输入 | 输出 |
|---|---|
| 产品、批次或工单标识 | 预测质量指标 |
| 工艺参数 | 不合格概率估计 |
| 设备运行数据 | 预测区间（若模型支持） |
| 原材料属性 | 模型适用性说明 |
| 工艺版本 | 相关影响因素 |

接口示例：`POST /api/v1/quality-predictions`

例如，利用加工温度、压力、速度和原材料特征预测产品尺寸偏差。

工程实现中需要特别关注预测时点：如果目标是在产品加工结束前预测质量，就不能使用该时点之后才产生的质量检测结果作为输入特征。

### 4.3 生产调度与优化

生产调度（Production Scheduling）需要在资源和业务约束下，寻找合理的任务执行方案。

| 输入 | 输出 |
|---|---|
| 生产订单 | 任务执行顺序 |
| 设备与人员资源 | 设备分配结果 |
| 工序依赖关系 | 计划开始和结束时间 |
| 加工时长及交付期限 | 目标函数值 |
| 调度约束及优化目标 | 求解状态、最优性信息 |

例如，最小化所有生产任务的最大完工时间（Makespan）：

$$
\min C_{\max}
$$

其中：

$$
C_{\max}=\max_i C_i
$$

$C_i$ 表示第 $i$ 个任务的完成时间。

实际求解还需要考虑设备容量、工序顺序、资源冲突、维护计划等约束。

![图 4　生产调度算法返回的甘特图示例（虚构任务及计算结果）](assets/02-industrial-model-integration/04-scheduling-gantt.svg)

*图 4　生产调度算法返回的甘特图示例（虚构任务及计算结果）*

调度服务不能只返回任务列表，还应明确求解状态。例如，OR-Tools CP-SAT 定义了以下状态。参见 [CP-SAT Solver](https://developers.google.com/optimization/cp/cp_solver)。

| 求解状态 | 含义 |
|---|---|
| `OPTIMAL` | 找到可行解，并证明其最优性 |
| `FEASIBLE` | 找到可行解，但未证明最优 |
| `INFEASIBLE` | 已证明不存在可行解 |
| `UNKNOWN` | 求解终止时尚未确定上述结果 |
| `MODEL_INVALID` | 求解模型未通过验证 |

接口示例：`POST /api/v1/scheduling-jobs`

**求解器超时不等于无解，找到可行解也不等于找到了最优解。**

### 4.4 工业视觉检测

工业视觉服务主要使用图像分类、目标检测和图像分割等模型完成质量检测。

![图 5　三种工业视觉任务的输出差异](assets/02-industrial-model-integration/05-vision-task-types.svg)

*图 5　三种工业视觉任务的输出差异*

| 输入 | 输出 |
|---|---|
| 图像或图像资源 ID | 缺陷类别 |
| 产品型号 | 分类评分 |
| 相机及检测工位信息 | 缺陷位置 Bounding Box |
| 图像尺寸及必要的标定信息 | 分割掩码 Mask |
| 检测模型版本 | 检测结果与图像资源引用 |

接口示例：`POST /api/v1/visual-inspections`

原始图像和分割掩码通常可以存储在对象存储中，算法服务返回资源标识及必要的结构化结果。

相关知识参见 [DB-06《文件与对象存储》](../02-data/06-file-and-object-storage.md) 和 [LM-09《多模态模型应用》](../05-llm/09-multimodal-models.md)。

### 4.5 工业仿真

工业仿真（Industrial Simulation）用于模拟生产系统、设备或物理过程在不同条件下的运行情况。

| 输入 | 输出 |
|---|---|
| 仿真模型及版本 | 仿真过程数据 |
| 初始状态 | 设备利用率 |
| 系统参数 | 生产吞吐量 |
| 仿真时间范围 | 在制品数量、等待时间 |
| 随机种子（若适用） | 统计指标及结果文件 |

接口示例：`POST /api/v1/simulation-jobs`

仿真任务可能需要较长的计算时间，还可能依赖专用软件、计算资源或许可证，因此通常适合通过异步任务执行。

仿真结果反映的是给定模型与假设下的行为，不能直接视为真实生产结果。

## 5. 算法输入输出契约

### 5.1 输入契约设计

工业算法的输入不仅包括计算参数，还需要包含足够的业务和数据上下文。

以下是一个设备故障诊断请求示例。

```json
{
  "equipment_id": "MOTOR-001",
  "start_time": "2026-12-01T01:00:00Z",
  "end_time": "2026-12-01T02:00:00Z",
  "analysis_type": "bearing_diagnosis"
}
```

算法服务根据设备标识、时间窗口和分析类型查询实际数据，并从可信配置或数据元信息中获取传感器类型、采样频率和适用模型。

输入验证可以划分为三个层次。

| 验证层次 | 验证内容 |
|---|---|
| Schema 验证 | 类型、必填字段、枚举、时间格式 |
| 业务验证 | 设备是否存在、是否有访问权限、时间范围是否合理 |
| 算法验证 | 采样率、数据长度、工程单位、工况、模型适用范围 |

Pydantic 可以完成大部分 Schema 验证，但不能代替业务验证和算法验证。

### 5.2 输出契约设计

工业算法结果不应该只包含一个预测值或故障标签，还应包含状态、版本、数据来源和可信度相关信息。

以下为虚构的故障诊断结果示例。

```json
{
  "run_id": "diag-000001",
  "status": "succeeded",
  "analysis_status": "suspected_fault",
  "equipment_id": "MOTOR-001",
  "model_version": "bearing-diagnosis:2.1.0",
  "preprocessing_version": "1.3.0",
  "data_snapshot_id": "snapshot-000128",
  "result": {
    "fault_type": "bearing_outer_race_fault",
    "score": 0.87,
    "score_type": "uncalibrated_model_score"
  },
  "data_quality": {
    "status": "acceptable"
  },
  "warnings": [
    "需要结合设备工况和现场检查确认"
  ]
}
```

这里需要区分：

- `status`：计算任务是否成功执行。
- `analysis_status`：算法得出的业务分析状态。
- `score`：模型提供的分数。
- `score_type`：分数的实际含义。
- `data_snapshot_id`：本次计算使用的数据快照标识。

任务成功执行不代表设备状态正常，也不代表算法结论一定正确。

### 5.3 区分计算状态与业务状态

| 场景 | 任务状态 | 分析结果 |
|---|---|---|
| 成功诊断，未发现已知异常 | `succeeded` | `normal` |
| 成功诊断，发现疑似故障 | `succeeded` | `suspected_fault` |
| 数据不足，无法判断 | `succeeded` | `insufficient_data` |
| 工况超出模型适用范围 | `succeeded` | `out_of_scope` |
| 模型加载失败 | `failed` | 无有效分析结果 |
| 计算过程被取消 | `cancelled` | 无最终分析结果 |

上表中的状态属于应用层自定义契约。

对于数据不足、模型不适用等情况，服务可以正常完成请求处理，但应明确返回无法得出有效结论，而不是将其解释为设备正常。

## 6. 工业时序数据与特征处理

### 6.1 时间窗口与滑动窗口

工业诊断和预测通常不是针对某个孤立的数据点，而是针对一段连续的数据进行计算。

假设设备振动信号的采样频率为 12,800 Hz，每个分析窗口包含 2,560 个采样点，则在均匀采样条件下，窗口对应的时长为：

$$
T=\frac{N}{f_s}
=\frac{2560}{12800}
=0.2\text{ s}
$$

其中：

- $N$：窗口内采样点数量；
- $f_s$：采样频率；
- $T$：窗口覆盖时长。

![图 6　不同重叠率下的滑动窗口示意](assets/02-industrial-model-integration/06-sliding-windows.svg)

*图 6　不同重叠率下的滑动窗口示意*

滑动窗口需要重点关注以下参数。

| 参数 | 含义 |
|---|---|
| Sampling Rate | 采样频率 |
| Window Size | 每个分析窗口的数据长度 |
| Stride / Hop Size | 窗口每次移动的距离 |
| Overlap | 相邻窗口重叠比例 |
| Window Function | 用于信号加权的窗函数，例如 Hann 窗 |

窗口重叠可以增加分析时间分辨率，但也会增加计算量，使相邻样本具有较强相关性。

具体窗口长度与滑动步长应根据设备特性、目标故障和模型训练配置确定。

### 6.2 特征提取

特征提取（Feature Extraction）是将原始数据转换为能够表征系统状态的数值或其他表示的过程。

以设备振动信号为例，常见特征包括：

| 特征 | 主要含义 |
|---|---|
| Mean | 平均值 |
| RMS | 均方根，反映信号整体幅值水平 |
| Standard Deviation | 信号波动程度 |
| Peak | 峰值 |
| Kurtosis | 峰度，反映分布尾部等统计特性 |
| Dominant Frequency | 主导频率 |
| Band Energy | 指定频带内的能量 |

均方根（Root Mean Square，RMS）的计算公式为：

$$
x_{\mathrm{RMS}}=
\sqrt{\frac{1}{N}\sum_{i=1}^{N}x_i^2}
$$

例如，可以使用 NumPy 计算振动信号的 RMS：

```python
import numpy as np

signal = np.array([0.2, -0.4, 0.3, -0.1])
rms = float(np.sqrt(np.mean(signal ** 2)))
```

这里的代码仅用于说明算法能力如何封装为程序函数，不代表完整的振动分析或诊断流程。

### 6.3 训练与推理的一致性

模型服务化过程中最容易被忽略的问题之一，是训练阶段与生产推理阶段的数据处理方式不一致。

![图 7　训练与生产推理共享一致的预处理逻辑及模型制品](assets/02-industrial-model-integration/07-training-serving-consistency.svg)

*图 7　训练与生产推理共享一致的预处理逻辑及模型制品*

需要保持一致的内容包括采样频率、窗口长度、特征顺序、归一化参数、工程单位、缺失值处理方式及类别编码。

例如，训练时使用训练数据的均值和标准差进行标准化，推理时应复用这些参数，而不是任意根据单个生产样本重新拟合标准化器。

训练与推理的不一致可能导致模型性能下降，即使算法接口和程序运行状态都正常。scikit-learn 官方文档也将不一致的预处理和数据泄漏列为常见问题。参见 [Common Pitfalls and Recommended Practices](https://scikit-learn.org/stable/common_pitfalls.html)。

## 7. 算法服务的工程实现与执行方式

### 7.1 Python 算法模块的组织

一个简化的算法服务可以采用以下模块结构。

```text
app/
├── api/
│   └── diagnosis.py
├── schemas/
│   └── diagnosis.py
├── services/
│   └── diagnosis_service.py
├── algorithms/
│   ├── preprocessing.py
│   ├── features.py
│   └── predictor.py
├── repositories/
│   ├── telemetry.py
│   └── analysis_runs.py
├── workers/
│   └── tasks.py
└── main.py
```

各模块的主要职责如下。

| 模块 | 职责 |
|---|---|
| `api` | 对外提供 HTTP 接口 |
| `schemas` | 定义请求与响应契约 |
| `services` | 组织业务流程及算法调用 |
| `algorithms` | 实现专业计算 |
| `repositories` | 数据查询及结果持久化 |
| `workers` | 执行后台计算任务 |

算法模块不应该依赖 FastAPI 路由对象、Agent 消息或数据库 Session。

这使得相同算法可以被 HTTP API、后台任务和 Agent 工具复用。

相关架构知识参见 [BE-12《后端应用架构》](../03-backend/12-backend-architecture.md)。

### 7.2 算法服务的调用逻辑

以下为故障诊断服务层的 Python 风格伪代码：

```python
def diagnose(request, user):
    authorize_equipment(user, request.equipment_id)

    snapshot = load_signal_snapshot(request)

    model = resolve_approved_model(request, snapshot)

    if not validate_input(snapshot, model):
        return create_insufficient_data_result(snapshot, model)

    features = extract_features(
        snapshot,
        model.preprocessing_config
    )

    prediction = model.predict(features)

    result = validate_and_format_result(
        prediction, snapshot, model
    )

    return save_analysis_result(result)
```

其中，数据读取、模型选择、特征构造、结果验证和结果持久化属于服务层组织的完整业务流程；具体的数值计算由独立算法模块负责。

该示例省略了完整的异常分类、资源管理和数据库事务实现。

### 7.3 同步计算与异步任务

| 执行方式 | 典型场景 |
|---|---|
| 同步请求 | 简单统计、小规模质量预测 |
| 后台任务 | 批量诊断、生产调度、复杂仿真 |
| 流式或事件驱动计算 | 连续异常检测、设备数据监测 |
| 定时批处理 | 每日质量分析、周期性健康评估 |

对于耗时较长或需要大量 CPU、GPU 资源的计算任务，不宜长期占用 Web 请求。

FastAPI 官方文档也建议，对于繁重且不要求在同一进程执行的后台计算，可以考虑 Celery 等独立任务执行方案。参见 [Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/)。

![图 8　异步算法服务调用时序。 Worker 通常通过共享持久化存储保存结果，供 API 查询；图中省略该存储组件。](assets/02-industrial-model-integration/08-async-job-sequence.svg)

*图 8　异步算法服务调用时序。\* Worker 通常通过共享持久化存储保存结果，供 API 查询；图中省略该存储组件。*

常见的异步接口设计如下。

| 接口 | 职责 |
|---|---|
| `POST /api/v1/scheduling-jobs` | 创建调度计算任务 |
| `GET /api/v1/scheduling-jobs/{job_id}` | 查询任务状态 |
| `GET /api/v1/scheduling-jobs/{job_id}/result` | 获取计算结果 |
| `POST /api/v1/scheduling-jobs/{job_id}/cancel` | 请求取消计算 |

任务记录通常需要包括任务 ID、输入快照、状态、算法版本、创建时间、执行时间、结果引用以及错误信息。

任务重试、幂等性、消息可靠性和数据库事务等通用机制参见 [BE-10《异步任务与消息队列》](../03-backend/10-background-jobs.md)。

### 7.4 计算资源与部署位置

工业算法具有不同的资源需求。

| 算法类型 | 主要资源需求 |
|---|---|
| 统计分析 | CPU |
| FFT 与特征提取 | CPU、内存 |
| 传统机器学习推理 | 通常为 CPU |
| 深度学习视觉推理 | CPU、GPU 或专用加速器 |
| 数学优化 | CPU、内存 |
| 大规模仿真 | CPU、内存，部分场景需要 GPU |

从部署位置来看：

| 部署方式 | 适用场景 |
|---|---|
| 应用服务器 | 低频、轻量级算法 |
| 独立计算服务器 | 耗时任务和资源隔离 |
| GPU 推理服务器 | 深度学习模型 |
| 工业边缘节点 | 低延迟、本地数据处理、断网运行 |
| 云端计算服务 | 集中分析及弹性计算 |

边缘推理能够减少网络传输和响应延迟，但并不自动满足工业硬实时或安全控制要求。

对于 AI 全栈开发工程师，重点是根据计算负载、网络条件、响应时间和数据安全要求选择合理的部署方式，而不是从一开始就使用复杂的 GPU 调度或分布式计算平台。

## 8. 算法与模型版本管理

### 8.1 为什么需要版本管理

工业算法通常会随着新数据、设备变化、工艺调整和算法优化持续更新。

如果服务只保留一个名为 `model.pkl` 的文件，则难以判断：

- 某个历史诊断结果由哪个模型产生；
- 模型是否使用了正确的预处理参数；
- 新模型是否优于旧模型；
- 出现问题后能否回滚；
- 历史结果能否复现。

因此，工业算法服务必须管理完整的算法运行版本，而不仅是模型权重。

### 8.2 需要管理的版本信息

| 版本对象 | 主要内容 |
|---|---|
| Algorithm Version | 算法实现、规则和求解逻辑 |
| Model Version | 模型权重及模型结构 |
| Preprocessing Version | 数据清洗、标准化与信号处理 |
| Feature Schema Version | 特征名称、顺序、类型及单位 |
| Dataset Version | 训练数据与验证数据版本 |
| Configuration Version | 阈值、求解参数、工况配置 |
| API Schema Version | 对外接口契约 |
| Runtime Version | Python、依赖库、运行环境 |

并非所有算法都有训练模型。例如，规则诊断和数学优化可能主要管理算法、规则、配置及求解器版本。

### 8.3 模型注册表

模型注册表（Model Registry）用于集中管理模型制品、版本、来源以及部署相关信息。

MLflow Model Registry 是一种代表性的实现，可以记录模型版本、训练运行来源、标签及可变别名。参见 [Model Registry Workflows](https://mlflow.org/docs/latest/ml/model-registry/workflow)。

![图 9　基于模型注册表的版本管理与部署关系](assets/02-industrial-model-integration/09-model-registry.svg)

*图 9　基于模型注册表的版本管理与部署关系*

生产服务可以通过 `champion` 等别名选择当前批准的模型版本，但在保存实际运行结果时，应记录解析后的具体版本，而不是仅保存可变别名。

模型切换、发布和回滚还应考虑预处理、特征契约及运行环境之间的兼容性。

### 8.4 模型文件与推理运行时

| 技术 | 主要用途 |
|---|---|
| Joblib / Pickle | Python 对象及部分传统机器学习模型持久化 |
| PyTorch | 深度学习模型训练与推理 |
| ONNX | 跨框架模型交换格式 |
| ONNX Runtime | 加载兼容的 ONNX 模型并执行推理 |
| MLflow | 实验记录、模型管理与版本管理 |
| Docker | 封装软件运行环境 |

ONNX Runtime 可以通过不同的 Execution Provider 使用 CPU、GPU 或其他计算设备，但模型转换和具体算子支持情况需要实际验证。参见 [Execution Providers](https://onnxruntime.ai/docs/execution-providers/)。

此外，基于 Pickle 的模型文件在反序列化时可能执行任意代码，因此不能直接加载来源不可信的模型制品。参见 [Model Persistence](https://scikit-learn.org/stable/model_persistence.html)。

## 9. 算法结果的置信度与验证

### 9.1 模型评分与概率

不同算法可能返回不同含义的评分。

| 输出类型 | 含义 |
|---|---|
| Classification Score | 分类模型的评分 |
| Predicted Probability | 模型对类别概率的估计 |
| Anomaly Score | 样本偏离正常模式的程度 |
| Prediction Interval | 针对未来或未知观测值的预测区间 |
| Optimality Gap | 优化目标与最优界之间的差距度量 |
| Data Quality Score | 输入数据质量的评价 |

这些评分不能统一理解为“结果正确的概率”。

例如，一个故障诊断模型输出 `0.95`，可能是经过概率校准的类别概率估计，也可能只是一个未经校准的分类评分。

概率校准（Probability Calibration）的目标，是使模型给出的概率估计与实际观测频率更加一致。参见 [Probability Calibration](https://scikit-learn.org/stable/modules/calibration.html)。

![图 10　概率校准曲线示意（虚构数据）。曲线低于理想线表示模型在对应区间高估了正类概率。](assets/02-industrial-model-integration/10-probability-calibration.svg)

*图 10　概率校准曲线示意（虚构数据）。曲线低于理想线表示模型在对应区间高估了正类概率。*

即使模型概率经过良好校准，也不能保证某一次诊断结果一定正确。设备工况变化、数据质量问题和分布变化仍然会影响结果可信度。

### 9.2 不同算法的结果评测指标

| 算法任务 | 常见评测指标 |
|---|---|
| 故障分类 | Precision、Recall、F1、混淆矩阵 |
| 异常检测 | 漏报率、误报率、检测延迟 |
| 质量回归预测 | MAE、RMSE |
| 不合格风险预测 | Precision、Recall、概率校准指标 |
| 生产调度 | 约束满足情况、完工时间、延期情况、求解时间 |
| 工业视觉检测 | Precision、Recall、mAP |
| 图像分割 | IoU、Dice |
| 工业仿真 | 与实际系统的偏差、统计指标误差 |

例如，质量回归预测常用平均绝对误差（MAE）：

$$
\mathrm{MAE}=
\frac{1}{N}\sum_{i=1}^{N}|y_i-\hat{y}_i|
$$

其中，$y_i$ 为真实值，$\hat{y}_i$ 为预测值。

对于工业场景，指标选择还需要考虑实际业务损失。例如，故障漏报可能导致设备损坏，而频繁误报也可能增加不必要的维护成本和报警疲劳。

### 9.3 工业数据评测中的数据泄漏

数据泄漏（Data Leakage）是指训练或评测过程使用了实际预测时无法获得的信息，导致评测结果虚高。

工业时序数据中常见的问题包括：

- 将同一段振动信号生成的大量重叠窗口随机分配到训练集和测试集；
- 使用未来的设备状态预测过去的故障；
- 将同一产品或批次的高度相关样本分配到不同数据集；
- 在划分训练集和测试集之前，对全部数据拟合归一化器；
- 使用质量检测结束后才获得的数据进行提前质量预测。

![图 11　工业时序模型的数据集划分示意。实际隔离间隔应覆盖可能产生跨集合信息泄漏的范围。](assets/02-industrial-model-integration/11-time-series-split.svg)

*图 11　工业时序模型的数据集划分示意。实际隔离间隔应覆盖可能产生跨集合信息泄漏的范围。*

对于时序预测，可以使用按时间顺序进行划分的评测方法；对于跨设备泛化评测，还需要按设备、批次或实验运行进行分组。

scikit-learn 的 `TimeSeriesSplit` 提供了面向有序时间数据的交叉验证方法，但它不能自动解决所有业务分组和窗口泄漏问题。参见 [Common Pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) 和 [TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html)。

### 9.4 结果验证与拒绝判断

算法服务在返回结果前，应进行必要的有效性检查。

| 验证维度 | 示例 |
|---|---|
| 输入质量 | 采样点是否充足、数据是否过期 |
| 模型适用性 | 设备型号和工况是否符合训练范围 |
| 数值有效性 | 是否出现 NaN、无穷值或非法数值 |
| 物理合理性 | 预测值是否违反已知物理约束 |
| 业务合理性 | 是否违反生产业务规则 |
| 优化可行性 | 调度方案是否满足所有硬约束 |
| 置信度 | 是否达到经验证的业务判断条件 |

以下是一个简化的结果处理逻辑。

![图 12　工业算法的数据验证、适用性检查及结果验证流程](assets/02-industrial-model-integration/12-result-validation.svg)

*图 12　工业算法的数据验证、适用性检查及结果验证流程*

**能够拒绝不可靠的判断，是工业算法服务的重要能力。**

### 9.5 模型漂移与持续验证

随着设备老化、原材料变化、工艺调整和生产环境变化，模型的实际效果可能逐渐下降。

| 概念 | 含义 |
|---|---|
| Data Drift | 输入数据分布发生变化 |
| Concept Drift | 输入与目标之间的关系发生变化 |
| Performance Degradation | 模型实际预测性能下降 |

数据分布发生变化不一定意味着模型已经失效，但可以作为进一步评估的信号。

常见工程措施包括：

- 监测输入特征分布和数据质量；
- 收集后续实际质量结果及维修确认记录；
- 按设备、产品和工况进行分组评测；
- 对新模型进行历史回放和回归评测；
- 采用影子运行等方式验证新模型；
- 根据验证结果决定是否更新模型。

不应仅因为检测到数据漂移，就自动重新训练并直接替换生产模型。

## 10. 工业算法与 Agent 工具集成

### 10.1 Function、API、Tool 与 MCP

工业算法可以通过多个层次向 AI 应用提供能力。

![图 13　Agent 通过本地工具适配器或 MCP 接入工业算法服务的一种实现方式](assets/02-industrial-model-integration/13-agent-tool-integration.svg)

*图 13　Agent 通过本地工具适配器或 MCP 接入工业算法服务的一种实现方式*

| 层次 | 主要职责 |
|---|---|
| Function | 完成具体计算 |
| Service | 组织数据、计算、验证及业务逻辑 |
| API | 提供跨应用调用接口 |
| Agent Tool | 将业务能力描述为 LLM 可选择的工具 |
| MCP | 标准化 AI 应用与外部工具的连接方式 |

MCP 不是算法执行引擎，也不会自动改善工业算法的准确性。

对于同一 Python 应用中的算法模块，可以直接注册为 Agent Tool。对于需要跨应用复用的算法服务，可以通过 REST API 和 MCP 接入。

相关知识参见 [AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md) 和 [AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md)。

### 10.2 工业工具的粒度设计

一个工业 Agent 可以拥有以下工具。

| 工具名称 | 职责 |
|---|---|
| `get_equipment_status` | 查询设备状态 |
| `query_equipment_history` | 获取设备历史数据 |
| `diagnose_equipment` | 执行设备故障诊断 |
| `predict_product_quality` | 预测产品质量 |
| `submit_scheduling_job` | 提交生产调度任务 |
| `get_algorithm_job_status` | 查询算法任务状态 |
| `get_algorithm_result` | 获取计算结果 |
| `run_production_simulation` | 提交生产仿真任务 |

工具粒度应尽量符合实际业务能力。

例如，与其将 `load_model`、`normalize_signal`、`calculate_fft`、`classify_fault` 全部暴露给 Agent，不如优先提供完整的 `diagnose_equipment` 工具。

这样可以将必须遵循的算法处理顺序封装在确定性的服务代码中，而不是依赖 LLM 每次重新规划计算流程。

### 10.3 工业工具定义示例

以下为一个使用 JSON Schema 表达的通用工具定义示例，并不绑定特定 LLM SDK 或 MCP 版本。

```json
{
  "name": "diagnose_equipment",
  "description": "分析指定设备在给定时间范围内的运行数据，返回候选故障及相关证据。不执行设备控制操作。",
  "inputSchema": {
    "type": "object",
    "properties": {
      "equipment_id": {
        "type": "string",
        "description": "设备唯一标识"
      },
      "start_time": {
        "type": "string",
        "format": "date-time"
      },
      "end_time": {
        "type": "string",
        "format": "date-time"
      }
    },
    "required": [
      "equipment_id",
      "start_time",
      "end_time"
    ],
    "additionalProperties": false
  }
}
```

工具描述有助于 LLM 正确选择工具，但不能替代服务端权限验证、参数验证及安全约束。

设备标识和时间范围可以由模型根据用户意图提出；模型版本、访问权限、采样配置及必要的安全策略应由可信的业务服务决定。

### 10.4 避免将原始工业数据直接传给 LLM

假设设备振动信号以 12,800 Hz 的频率持续采样一小时，则单通道采样点数量为：

$$
N=12800\times3600
=46\,080\,000
$$

即约 4,608 万个采样点。

显然，这类数据不适合直接转换为文本后放入 LLM 的上下文。

合理的数据处理方式是：

![图 14　工业数据经过专业计算后形成适合 LLM 使用的上下文](assets/02-industrial-model-integration/14-data-to-context.svg)

*图 14　工业数据经过专业计算后形成适合 LLM 使用的上下文*

原始信号可以保留在工业历史数据库或对象存储中。LLM 只需要接收必要的统计结果、异常时间范围、诊断结论及证据引用。

前端可以根据数据资源 ID 独立查询并绘制波形、频谱、趋势图和甘特图，无需让 LLM 重新生成原始数值。

### 10.5 工业算法调用的业务闭环

以设备故障诊断为例：

![图 15　工业算法、Agent 与人工验证构成的分析业务闭环](assets/02-industrial-model-integration/15-diagnosis-feedback-loop.svg)

*图 15　工业算法、Agent 与人工验证构成的分析业务闭环*

其中，工程人员确认的维修结果、实际故障和质量检测结果，可以作为后续算法评测与改进的重要数据来源，但不应未经审核直接用于自动更新生产模型。

完整的工业知识库和工业 Agent 应用架构在 [IND-03《工业知识库与工业 Agent 架构》](03-industrial-ai-applications.md)中介绍。

## 11. 工业算法服务的持久化与可追溯性

### 11.1 算法运行记录

工业算法服务通常需要保存每一次重要计算的运行记录。

例如，可以在 PostgreSQL 中建立逻辑上的 `algorithm_runs` 表。

| 字段 | 含义 |
|---|---|
| `id` | 算法运行 ID |
| `algorithm_name` | 算法名称 |
| `algorithm_version` | 算法版本 |
| `model_version` | 模型版本（若适用） |
| `input_snapshot_id` | 输入数据快照 |
| `parameters` | 计算参数及配置 |
| `status` | 执行状态 |
| `result` | 结构化分析结果 |
| `artifact_id` | 结果文件或资源标识 |
| `created_by` | 发起任务的主体 |
| `created_at` | 创建时间 |
| `finished_at` | 完成时间 |
| `error_code` | 执行失败时的错误代码 |
| `trace_id` | 跨组件调用追踪标识 |

对于复杂仿真、视觉检测和大规模波形分析，可以采用数据库保存运行元数据、对象存储保存实际数据文件的组合方式。

### 11.2 输入快照与结果复现

工业数据可能持续更新，也可能由于补传、修正和重新计算而发生变化。

例如，同一个设备、同一个时间窗口的历史数据，在不同时间查询可能得到不同结果。

因此，仅记录设备 ID 和查询时间范围并不足以保证结果复现，还需要保留必要的数据快照或能够定位不可变数据版本的引用。

![图 16　算法运行记录与数据、版本、配置及结果之间的追溯关系](assets/02-industrial-model-integration/16-run-lineage.svg)

*图 16　算法运行记录与数据、版本、配置及结果之间的追溯关系*

结果可追溯性主要依赖：

- 明确的输入数据版本；
- 明确的算法及模型版本；
- 固定的预处理逻辑与参数；
- 必要的随机种子；
- 运行环境与依赖版本；
- 计算结果及证据的持久化。

需要注意，记录随机种子并不必然保证跨硬件、跨运行环境的逐位一致性。对于存在随机性或并行计算的算法，应根据业务需求确定结果复现的合理误差范围。

## 12. 工业算法服务的技术选型

### 12.1 常见 Python 工业算法生态

| 技术 | 主要用途 | 掌握要求 |
|---|---|---|
| NumPy | 数值计算、数组操作 | 重点掌握 |
| Pandas | 表格数据及时序数据处理 | 重点掌握 |
| SciPy | 科学计算、信号处理 | 掌握常见用途 |
| scikit-learn | 传统机器学习、预处理 | 掌握常见用途 |
| PyTorch | 深度学习模型 | 根据岗位选学 |
| XGBoost | 结构化数据预测 | 根据业务选学 |
| OpenCV | 图像处理 | 根据视觉场景选学 |
| OR-Tools | 组合优化、生产调度 | 根据调度场景选学 |
| SimPy | 离散事件仿真 | 了解 |
| ONNX Runtime | 模型推理 | 了解 |
| MLflow | 模型生命周期管理 | 了解工程价值 |

对于 AI 全栈开发岗位，通常不需要同时深入掌握所有算法库。重点应放在 Python 数据处理、算法接口封装、模型调用、结果验证和服务集成方面。

### 12.2 不同规模的算法服务架构

| 应用规模或需求 | 推荐考虑的实现方式 |
|---|---|
| 少量轻量级算法 | FastAPI 内部 Python 模块 |
| 多个耗时计算任务 | FastAPI + 消息队列 + Worker |
| 多应用共享专业算法 | 独立算法 API 服务 |
| 大量深度学习推理请求 | 专用推理服务 |
| 多模型、多版本持续更新 | 模型注册表与模型发布流程 |
| 边缘实时分析 | 工业边缘计算服务 |
| 多种 Agent 客户端共享工具 | MCP Server |

推荐从简单、可维护的结构出发，只有当资源隔离、团队协作、模型管理或计算规模提出明确要求时，再增加系统复杂度。

### 12.3 工业算法服务的安全边界

工业算法服务需要区分分析与执行。

| 操作 | 建议边界 |
|---|---|
| 查询设备历史数据 | 授权范围内只读访问 |
| 执行故障诊断 | 允许在资源和权限约束下运行 |
| 预测产品质量 | 返回预测结果与适用条件 |
| 生成生产调度方案 | 先生成候选方案并验证 |
| 修改正式生产计划 | 经过授权的业务流程 |
| 修改实际工艺参数 | 严格审批和工程验证 |
| 直接控制工业设备 | 不应交由通用 LLM Agent 自主执行 |

即使某个调度算法能够生成可行解，也不代表该方案应该立即写入 MES 并执行。

工业 AI 应用通常应保持分析、建议、审批和实际生产执行之间的明确边界。

相关工业安全与治理问题在 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)中专门介绍。

## 13. 常见工程问题与概念辨析

| 常见问题 | 正确理解 |
|---|---|
| 算法服务是否必须是微服务？ | 不需要，可以从模块化封装开始 |
| 是否可以直接将科研代码作为 API？ | 需要补充数据契约、异常处理、版本和验证机制 |
| `async def` 是否会自动加速 CPU 密集型算法？ | 不会，需要合理安排计算资源 |
| MCP 是否可以替代专业算法？ | 不可以，MCP 负责标准化工具接入 |
| 模型评分 0.95 是否代表 95% 的正确概率？ | 需要确认评分含义及概率校准情况 |
| 没有发现异常是否意味着设备完全正常？ | 不一定，还需要考虑数据质量及模型适用范围 |
| 调度求解器超时是否代表无解？ | 不一定，应检查实际求解状态 |
| 模型版本是否等于完整算法版本？ | 不等于，还需要考虑预处理、配置和运行环境 |
| 是否应该将全部原始信号交给 LLM？ | 通常应通过专业算法提取有效信息 |
| 算法结果是否可以直接转化为生产控制指令？ | 必须经过相应的业务验证与安全控制 |
| 算法效果下降是否必须重新训练？ | 应先分析数据质量、漂移、工况及系统变化 |

## 14. 知识自检

完成本篇学习后，应当能够回答以下问题：

1. 工业算法与 LLM 在工业 AI 应用中分别承担什么职责？
2. 如何将一个科研算法转化为可供业务系统和 Agent 使用的算法服务？
3. 故障诊断、质量预测、生产调度、工业视觉及仿真服务分别需要哪些输入和输出？
4. 为什么工业算法服务需要同时验证 Schema、业务条件和算法适用性？
5. 什么是滑动窗口？窗口长度和重叠率如何影响计算？
6. 为什么训练与推理必须保持预处理一致？
7. 如何为不同工业算法选择同步调用、异步任务和边缘部署？
8. 算法版本、模型版本和预处理版本有什么区别？
9. 如何理解模型评分、预测概率和概率校准？
10. 工业时序模型评测中有哪些常见的数据泄漏问题？
11. 如何将工业算法封装为 Agent Tool 或 MCP Tool？
12. 如何保证工业算法结果具备可追溯性，并避免不可靠的算法结论直接影响实际生产？

## 参考资料

1. FastAPI：[Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/)
2. scikit-learn：[Common Pitfalls and Recommended Practices](https://scikit-learn.org/stable/common_pitfalls.html)
3. scikit-learn：[TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html)
4. scikit-learn：[Probability Calibration](https://scikit-learn.org/stable/modules/calibration.html)
5. scikit-learn：[Model Persistence](https://scikit-learn.org/stable/model_persistence.html)
6. Google OR-Tools：[CP-SAT Solver](https://developers.google.com/optimization/cp/cp_solver)
7. MLflow：[Model Registry](https://mlflow.org/docs/latest/ml/model-registry/)
8. MLflow：[Model Registry Workflows](https://mlflow.org/docs/latest/ml/model-registry/workflow)
9. ONNX Runtime：[Execution Providers](https://onnxruntime.ai/docs/execution-providers/)
