---
doc_id: IND-02
read_date: null
is_read: false
mastery: null
---

# IND-02 工业算法与工具服务化

- **教程 ID：** IND-02
- **所属模块：** 10. 智能制造与工业 AI
- **学习优先级：** P1（进阶）
- **前置知识：** [IND-01《工业业务系统与数据体系》](01-industrial-systems-and-data.md)、[BE-06《数据建模与数据验证》](../03-backend/06-pydantic.md)、[AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md)
- **参考资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. 工业算法体系及其与 LLM 的关系

工业 AI 并不等同于将大语言模型应用于工业场景。一个完整的工业 AI 系统通常需要将传统科学计算、机器学习、深度学习、运筹优化、工业仿真与大语言模型结合起来，共同完成工业数据分析和业务决策任务。

对于 AI 全栈开发工程师而言，除了掌握 LLM、RAG 和 Agent，还需要理解各类专业算法的能力边界，并能够将这些算法转化为业务系统和智能体可以可靠调用的软件服务。

### 1.1 工业算法的技术体系

| 应用方向 | 主要任务 | 代表性算法 | 开源实现 |
|---|---|---|---|
| 工业视觉 | 缺陷识别、尺寸检测、目标定位 | CNN、YOLO、图像分割 | Ultralytics、OpenCV |
| 视觉异常检测 | 未知缺陷检测、异常区域定位 | PatchCore、PaDiM、EfficientAD | Anomalib |
| 设备状态监测 | 运行异常识别 | Isolation Forest、LOF、自编码器 | PyOD |
| 设备故障诊断 | 故障类型及原因分析 | FFT、包络分析、时序分类 | SciPy、Aeon |
| 时序预测 | 温度、能耗、负载趋势预测 | ARIMA、Transformer、时序基础模型 | Chronos、TimesFM |
| 预测性维护 | 退化趋势、剩余使用寿命预测 | 回归模型、生存分析、退化模型 | scikit-learn、PyTorch |
| 产品质量预测 | 质量指标、不合格风险预测 | XGBoost、随机森林、神经网络 | XGBoost、scikit-learn |
| 生产调度 | 任务排序、资源分配 | MILP、CP-SAT、启发式算法 | OR-Tools、frePPLe |
| 工艺优化 | 工艺参数寻优 | 贝叶斯优化、多目标优化 | Optuna、pymoo |
| 工业仿真 | 生产系统及物理过程模拟 | 离散事件仿真、物理仿真 | SimPy 等 |

工业算法既包括需要训练的机器学习模型，也包括不需要训练的信号处理、数学优化、规则判断和机理计算程序。因此，工业算法服务化的范围比一般意义上的模型推理服务更广。

### 1.2 工业算法与 LLM 的职责划分

![图 1　工业算法与 LLM 的能力分工](assets/02-industrial-model-integration/01-industrial-capability-roles.svg)

*图 1　工业算法与 LLM 的能力分工*

例如，用户提出“分析某台电机最近一小时的振动数据，判断是否存在轴承故障，并给出维修建议”。

在合理的系统架构中，LLM 负责理解需求、识别设备、确定分析范围并选择工具；工业数据服务负责获取振动信号；信号处理和诊断算法负责计算频谱、提取特征和识别候选故障；RAG 系统负责检索设备手册与维修规程；最终由 LLM 综合计算结果与知识证据，生成诊断报告。

| 对比维度 | 专业工业算法 | 大语言模型 |
|---|---|---|
| 核心能力 | 数值计算、预测、识别、约束求解 | 语义理解、任务协调、知识整合 |
| 输入 | 数值、图像、信号、约束条件 | 文本、多模态内容、工具结果 |
| 输出 | 数值、类别、预测序列、优化方案 | 自然语言、结构化内容、工具调用请求 |
| 结果评价 | 数值误差、分类指标、约束满足情况 | 事实一致性、任务完成度、证据支持 |
| 主要局限 | 依赖任务定义、数据质量及适用条件 | 幻觉、数值计算不可靠、执行结果不确定 |

**工业算法负责专业计算，LLM 负责理解、协调与解释，业务规则和专业人员负责必要的验证与决策。**

## 2. 工业视觉与异常检测

### 2.1 工业视觉的主要任务

工业视觉（Industrial Vision）主要通过相机、图像处理算法和机器学习模型获取产品或生产环境的信息，应用于表面缺陷检测、装配检查、尺寸测量、机器人定位等场景。

根据任务目标，可以将工业视觉划分为以下几种类型。

![图 2　不同工业视觉任务的输出形式示意](assets/02-industrial-model-integration/02-vision-output-types.svg)

*图 2　不同工业视觉任务的输出形式示意*

| 视觉任务 | 主要输出 | 工业应用 |
|---|---|---|
| 图像分类 | 图像所属类别 | 产品合格与不合格判断 |
| 目标检测 | 类别、检测框、评分 | 裂纹、划痕、零部件缺失检测 |
| 图像分割 | 像素级掩码 | 缺陷面积计算、精细定位 |
| 异常检测 | 异常评分、异常热力图 | 未知类型的表面缺陷识别 |
| 关键点检测 | 特征点坐标 | 装配检查、姿态估计 |
| 传统机器视觉 | 尺寸、距离、轮廓等 | 尺寸测量、几何检测 |

工业视觉不一定需要深度学习。例如，在光照稳定、产品形状固定的检测环境中，OpenCV 提供的阈值分割、边缘检测和轮廓分析可能已经能够满足要求。

### 2.2 Ultralytics：目标检测与图像分割

[Ultralytics](https://github.com/ultralytics/ultralytics) 提供了 YOLO 系列模型的训练、验证、推理和部署接口，适合开发目标检测、图像分割及其他视觉应用。

在工业缺陷检测场景中，如果已经拥有划痕、裂纹、凹坑等类别的标注数据，可以训练相应的检测模型，再将训练完成的权重封装为视觉检测服务。

**安装依赖：**

```bash
uv add ultralytics
```

**调用已训练的工业缺陷检测模型：**

```python
from ultralytics import YOLO

detector = YOLO("weights/industrial-defects.pt")


def detect_defects(image_path: str) -> list[dict]:
    result = detector.predict(
        source=image_path,
        conf=0.5,
        verbose=False
    )[0]

    defects = []

    for box in result.boxes:
        class_id = int(box.cls.item())

        defects.append({
            "category": result.names[class_id],
            "score": float(box.conf.item()),
            "bbox": box.xyxy[0].cpu().tolist()
        })

    return defects
```

其中，`industrial-defects.pt` 是自行训练或获取的、适用于目标工业场景的模型权重，并非 Ultralytics 自带的通用工业缺陷模型。

Ultralytics 的 `Results` 对象提供检测框、类别、评分以及分割掩码等结果，可进一步转换为业务系统需要的 JSON 数据。参见 [Predict Mode](https://docs.ultralytics.com/modes/predict/)。

假设某次检测发现了两个缺陷，可以组织为如下业务结果。以下数值均为示意数据。

```json
{
  "image_id": "IMG-20261209-001",
  "product_id": "PART-001",
  "defects": [
    {
      "category": "scratch",
      "score": 0.92,
      "bbox": [125, 80, 220, 160]
    },
    {
      "category": "dent",
      "score": 0.85,
      "bbox": [310, 210, 350, 260]
    }
  ]
}
```

模型评分不一定等于经过校准的正确概率。产品最终是否合格，还可能需要结合缺陷尺寸、所在区域、产品质量标准等业务规则进行判断。

### 2.3 Anomalib：工业视觉异常检测

传统目标检测通常依赖大量经过标注的缺陷样本。但在工业生产中，正常产品数量往往远大于缺陷产品，而且某些缺陷类型可能从未出现过。

工业视觉异常检测（Visual Anomaly Detection）试图学习正常产品的外观特征，当新图像明显偏离正常模式时，将其识别为异常。

[Anomalib](https://github.com/open-edge-platform/anomalib) 是专门面向异常检测的深度学习框架，集成了 PatchCore、PaDiM、EfficientAD 等多种模型，以及训练、评测和推理工具。

| 代表性方法 | 核心思想 |
|---|---|
| PatchCore | 建立正常图像局部特征库，通过特征距离识别异常 |
| PaDiM | 建模正常图像局部特征的概率分布 |
| EfficientAD | 通过教师与学生网络之间的差异等信息识别异常 |
| DRAEM | 利用合成异常、图像重建和判别模型定位异常区域 |

![图 3　基于正常特征建模的视觉异常检测流程](assets/02-industrial-model-integration/03-visual-anomaly-detection.svg)

*图 3　基于正常特征建模的视觉异常检测流程*

以 PatchCore 为例，使用已经训练完成的 Anomalib 模型进行推理：

```python
from anomalib.data import PredictDataset
from anomalib.engine import Engine
from anomalib.models import Patchcore

dataset = PredictDataset(
    path="images/part-001.jpg",
    image_size=(256, 256)
)

engine = Engine()

results = engine.predict(
    model=Patchcore(),
    dataset=dataset,
    ckpt_path="weights/patchcore.ckpt"
)

for batch in results or []:
    print(batch.pred_score)
    print(batch.pred_label)
    print(batch.anomaly_map.shape)
```

这里使用的是 Anomalib 文档中的 `Engine.predict()` 接口，实际使用时应保持模型结构、图像预处理配置与训练阶段一致。参见 [Anomalib Documentation](https://anomalib.readthedocs.io/)。

主要输出包括：

| 字段 | 含义 |
|---|---|
| `pred_score` | 图像级异常评分 |
| `pred_label` | 根据模型及阈值生成的异常标签 |
| `anomaly_map` | 空间位置对应的异常程度 |
| `pred_mask` | 模型及后处理支持时生成的异常区域掩码 |

异常检测模型能够发现与正常样本不同的区域，但不一定知道该区域究竟属于划痕、裂纹还是污渍。因此，异常检测和缺陷分类可以作为相互补充的能力。

### 2.4 工业视觉系统的工程要求

工业视觉算法的实际效果不仅取决于模型，还受到相机、光照、拍摄角度、工件位置和生产节拍的影响。

![图 4　工业视觉检测系统的典型集成方式](assets/02-industrial-model-integration/04-vision-system-integration.svg)

*图 4　工业视觉检测系统的典型集成方式*

工程开发中应重点关注图像采集一致性、模型推理延迟、缺陷漏检率、检测结果与产品批次的关联，以及图像和检测记录的持久化。

对于需要高速在线检测的产线，视觉模型通常部署在工业边缘节点，LLM 则负责汇总检测结果、分析缺陷分布和生成质量报告，而不是参与每一帧图像的实时检测。

## 3. 工业时序分析与设备故障诊断

### 3.1 设备健康管理的主要任务

设备预测与健康管理（Prognostics and Health Management，PHM）涵盖设备状态监测、异常检测、故障诊断、寿命预测和维护决策等任务。

![图 5　设备健康管理的主要分析层次](assets/02-industrial-model-integration/05-phm-analysis-levels.svg)

*图 5　设备健康管理的主要分析层次*

这些任务之间存在明显区别。例如，发现某台电机的振动幅值异常，不代表已经确定轴承发生故障；即使确定存在轴承故障，也不一定能够可靠估计剩余使用寿命。

### 3.2 工业时序数据与滑动窗口

工业设备通过传感器持续采集振动、温度、压力、电流等数据，形成时间序列。

对于高频振动信号，通常需要将连续的数据划分为多个时间窗口（Window），分别计算特征或执行模型推理。

假设采样频率为 $f_s$、每个窗口包含 $N$ 个采样点，则窗口对应的时间长度为：

$$
T=\frac{N}{f_s}
$$

如果采样频率为 12,800 Hz，窗口包含 2,560 个采样点，则窗口长度为 0.2 秒。

![图 6　不同重叠率下的滑动窗口](assets/02-industrial-model-integration/06-window-overlap.svg)

*图 6　不同重叠率下的滑动窗口*

滑动窗口主要涉及以下参数。

| 参数 | 含义 |
|---|---|
| Sampling Rate | 采样频率 |
| Window Size | 窗口包含的采样点数量 |
| Stride | 窗口每次移动的采样点数量 |
| Overlap | 相邻窗口的重叠比例 |
| Window Function | Hann 等用于频谱分析的窗函数 |

窗口长度影响频率分辨率和分析范围，滑动步长影响检测更新频率与计算开销。这些参数必须与算法的训练和验证配置保持一致。

### 3.3 SciPy：信号分析与特征提取

设备振动分析通常包含时域分析和频域分析。

![图 7　时域信号与频域特征的关系](assets/02-industrial-model-integration/07-time-frequency-features.svg)

*图 7　时域信号与频域特征的关系*

常见的时域特征包括：

| 特征 | 主要用途 |
|---|---|
| Mean | 分析信号平均水平 |
| RMS | 表征信号整体幅值 |
| Standard Deviation | 表征信号波动程度 |
| Peak | 获取信号峰值 |
| Kurtosis | 辅助分析冲击性特征 |

均方根（Root Mean Square，RMS）的计算公式为：

$$
x_{\mathrm{RMS}}=
\sqrt{\frac{1}{N}\sum_{i=1}^{N}x_i^2}
$$

频域分析则利用快速傅里叶变换（FFT）等方法，将时域信号转换到频域，从而分析其主要频率成分。

下面使用 NumPy 和 SciPy 封装一个简化的振动特征计算函数。

```python
import numpy as np
from scipy.fft import rfft, rfftfreq
from scipy.signal.windows import hann
from scipy.stats import kurtosis


def extract_features(
    signal: np.ndarray,
    sampling_rate: float
) -> dict:
    x = np.asarray(signal, dtype=float)

    if (
        x.ndim != 1
        or x.size < 4
        or not np.isfinite(x).all()
        or np.std(x) == 0
        or not np.isfinite(sampling_rate)
        or sampling_rate <= 0
    ):
        raise ValueError("无效的振动信号")

    centered = x - np.mean(x)
    windowed = centered * hann(len(x))

    spectrum = np.abs(rfft(windowed))
    frequencies = rfftfreq(
        len(x),
        d=1 / sampling_rate
    )

    dominant_index = np.argmax(spectrum[1:]) + 1

    return {
        "rms": float(np.sqrt(np.mean(x ** 2))),
        "std": float(np.std(x)),
        "peak": float(np.max(np.abs(x))),
        "kurtosis": float(kurtosis(x, fisher=False)),
        "dominant_frequency_hz": float(
            frequencies[dominant_index]
        )
    }
```

该函数能够为后续异常检测、故障分类和趋势预测提供特征输入，但不构成完整的故障诊断算法。实际轴承和齿轮故障诊断还可能涉及包络分析、阶次分析、频带能量以及与设备结构有关的故障特征频率计算。

### 3.4 PyOD：设备运行异常检测

[PyOD](https://github.com/yzhao062/pyod) 是 Python 异常检测算法库，提供 Isolation Forest、LOF、KNN、自编码器等多种异常检测实现。

对于设备状态监测，可以先通过滑动窗口提取 RMS、温度、峰度、频带能量等特征，再使用异常检测算法判断设备当前状态是否偏离历史正常运行状态。

Isolation Forest（孤立森林）的核心思想是，异常样本通常更加稀疏且容易通过随机划分与其他样本隔离。

**使用 PyOD 进行异常检测：**

```python
import numpy as np
from pyod.models.iforest import IForest

# 示例特征：振动 RMS、温度、峰度
healthy_features = np.array([
    [0.21, 42.0, 2.9],
    [0.24, 43.1, 3.0],
    [0.22, 41.8, 2.8],
    [0.25, 42.5, 3.2],
    [0.23, 42.2, 3.1]
])

detector = IForest(
    contamination=0.05,
    random_state=42
)

detector.fit(healthy_features)

current = np.array([
    [0.65, 58.0, 6.2]
])

score = detector.decision_function(current)
label = detector.predict(current)
```

其中：

| 接口 | 作用 |
|---|---|
| `fit()` | 使用历史特征拟合异常检测器 |
| `decision_function()` | 获取异常评分 |
| `predict()` | 获取异常标签，通常 0 表示正常，1 表示异常 |
| `threshold_` | 已拟合检测器的判别阈值 |

PyOD 提供相对统一的算法调用接口，因此更换不同异常检测算法时，通常不需要完全重写业务服务。参见 [PyOD Documentation](https://pyod.readthedocs.io/)。

上述数据仅用于说明 API 调用形式。实际训练需要足够且具有代表性的历史样本，并在不同转速、负载和环境条件下验证阈值。`contamination` 也不是设备真实故障概率。

### 3.5 Aeon：时序分类与故障识别

与基于统计特征的异常检测不同，时序分类（Time Series Classification）可以直接以一段时间序列作为输入，识别其所属类别。

[Aeon](https://github.com/aeon-toolkit/aeon) 提供专门面向时序数据的机器学习工具，包含 ROCKET、InceptionTime 等分类算法，以及时序回归、聚类和变换等能力。

Aeon 中常见的等长多变量时间序列输入形式为：

```text
(n_samples, n_channels, n_timepoints)
```

例如，100 个振动信号窗口，每个窗口包含三个方向的传感器数据，每个方向有 2,560 个采样点，则输入形状为：

```text
(100, 3, 2560)
```

使用 ROCKET 分类器的基本方式如下：

```python
from aeon.classification.convolution_based import (
    RocketClassifier
)

classifier = RocketClassifier(
    n_kernels=2000,
    random_state=42
)

# X_train: 振动信号窗口
# y_train: 对应的故障类别标签
classifier.fit(X_train, y_train)

predicted_labels = classifier.predict(X_test)
```

其中 `X_train`、`X_test` 和 `y_train` 需要来自实际准备的数据集。不同分类器对多通道、变长序列等输入形式的支持并不完全一致。参见 [Aeon Documentation](https://www.aeon-toolkit.org/)。

异常检测与故障分类的主要区别如下。

| 对比维度 | 异常检测 | 故障分类 |
|---|---|---|
| 主要目标 | 判断是否异常 | 判断属于哪种已知故障 |
| 典型训练数据 | 正常数据或未标注数据 | 带故障类别标签的数据 |
| 代表项目 | PyOD | Aeon |
| 主要输出 | 异常评分、异常标签 | 故障类别 |
| 局限 | 不一定能确定故障原因 | 可能无法识别训练范围外的新故障 |

两类模型可以组合使用：首先识别设备是否存在异常，再使用故障分类模型或机理算法分析具体原因。

## 4. 工业时序基础模型与预测

### 4.1 时间序列预测

时间序列预测（Time Series Forecasting）是利用历史观测值及其他可用信息，预测未来一段时间内的数值变化。

在工业场景中，主要应用包括：

| 预测对象 | 应用价值 |
|---|---|
| 设备温度 | 识别未来过热风险 |
| 振动健康指标 | 监测设备退化趋势 |
| 生产线能耗 | 能源管理与成本分析 |
| 产品质量指标 | 提前识别不合格风险 |
| 订单需求 | 支持库存与生产计划 |
| 设备负载 | 支持资源分配与维护计划 |

对于历史长度为 $L$、预测长度为 $H$ 的任务，可以表示为：

$$
(\hat y_{t+1},\ldots,\hat y_{t+H})
=f(y_{t-L+1},\ldots,y_t)
$$

模型也可以结合生产负载、环境温度、产品类别等协变量进行预测。

### 4.2 时序基础模型

传统时序模型通常需要针对某一类数据单独建立和训练模型。时序基础模型（Time Series Foundation Model，TSFM）则通过在大量时间序列数据上进行预训练，获得可迁移的预测能力。

这类模型可以在部分场景中直接执行零样本预测（Zero-shot Forecasting），降低为每一种设备或业务场景单独训练模型的成本。

| 对比维度 | 传统时序模型 | 时序基础模型 |
|---|---|---|
| 代表技术 | ARIMA、LSTM | Chronos、TimesFM |
| 模型建立 | 通常针对具体序列或业务训练 | 大规模数据预训练 |
| 新任务使用 | 通常需要拟合或训练 | 可尝试零样本预测 |
| 计算开销 | 简单模型通常较低 | 取决于模型规模 |
| 领域适应 | 针对目标数据优化 | 可能需要微调或其他适配 |

基础模型并不意味着一定比传统方法更准确。对于规律稳定、历史较短或具有明确物理机制的工业过程，简单统计模型仍然可能具有更好的性价比。

### 4.3 Chronos：预训练时序预测模型

[Chronos](https://github.com/amazon-science/chronos-forecasting) 是 Amazon 推出的预训练时序预测模型系列，其中 Chronos-2 支持通过表格化时间序列接口执行预测，并支持分位数预测及协变量等能力。

下面以预测设备未来 24 个小时的温度为例。

```bash
uv add chronos-forecasting pandas
```

```python
import pandas as pd
from chronos import Chronos2Pipeline

pipeline = Chronos2Pipeline.from_pretrained(
    "amazon/chronos-2",
    device_map="cpu"
)

history = pd.read_csv(
    "motor_temperature.csv",
    parse_dates=["timestamp"]
)

forecast = pipeline.predict_df(
    history,
    id_column="equipment_id",
    timestamp_column="timestamp",
    target="temperature",
    prediction_length=24,
    quantile_levels=[0.1, 0.5, 0.9]
)

print(forecast.head())
```

输入 CSV 可以采用如下形式：

| equipment_id | timestamp | temperature |
|---|---|---:|
| MOTOR-001 | 2026-12-08 08:00:00 | 42.1 |
| MOTOR-001 | 2026-12-08 09:00:00 | 43.2 |
| MOTOR-001 | 2026-12-08 10:00:00 | 43.8 |
| MOTOR-001 | 2026-12-08 11:00:00 | 44.1 |

表格仅展示字段结构，实际预测需要更完整的历史序列。对于上述每小时采样的数据，24 个预测步对应未来 24 小时。

Chronos-2 的官方示例也支持通过 `future_df` 传入未来已知协变量，例如已经确定的生产计划，但不应传入预测时点尚无法获得的真实未来数据。参见 [Chronos 官方仓库](https://github.com/amazon-science/chronos-forecasting)。

### 4.4 TimesFM：Google 时序基础模型

[TimesFM](https://github.com/google-research/timesfm) 是 Google Research 开发的预训练时序预测模型。

以 TimesFM 2.5 的 PyTorch 接口为例：

```python
import numpy as np
import timesfm

model = (
    timesfm.TimesFM_2p5_200M_torch
    .from_pretrained(
        "google/timesfm-2.5-200m-pytorch"
    )
)

model.compile(
    timesfm.ForecastConfig(
        max_context=512,
        max_horizon=48,
        normalize_inputs=True,
        use_continuous_quantile_head=True
    )
)

# 示例：历史温度序列
history = np.load("temperature_history.npy")

point_forecast, quantile_forecast = model.forecast(
    horizon=24,
    inputs=[history]
)
```

TimesFM 2.5 可以返回点预测和分位数预测结果。不同版本的 TimesFM 在模型类、配置参数和预测接口方面存在差异，实际部署时应固定版本并参考对应版本文档。参见 [TimesFM 官方仓库](https://github.com/google-research/timesfm)。

### 4.5 点预测与概率预测

点预测（Point Forecast）只给出某一时刻的预测值，而概率预测（Probabilistic Forecast）可以进一步描述未来结果的不确定性。

![图 8　设备温度概率预测示意，非真实模型运行结果](assets/02-industrial-model-integration/08-probabilistic-forecast.svg)

*图 8　设备温度概率预测示意，非真实模型运行结果*

在上述示意中，P50 表示模型预测的中位数，P10 和 P90 构成名义覆盖率为 80% 的中心预测区间。实际覆盖率是否达到 80%，需要通过历史数据评测进行验证。

预测区间越过预警阈值，说明存在需要关注的潜在风险，但不能直接认定设备必然过热。

对于工业时序预测服务，需要保存预测起点、时间粒度、预测长度、模型版本、预测区间以及使用的输入数据快照。

尤其需要注意，预测设备温度或振动趋势与预测剩余使用寿命（Remaining Useful Life，RUL）不是同一任务。后者还需要合理的退化指标、失效定义以及寿命估计模型。

## 5. 生产调度、运筹优化与质量预测

### 5.1 生产调度的基本问题

生产调度（Production Scheduling）主要研究如何在有限的设备、人员、物料和时间资源条件下，合理安排生产任务。

与机器学习不同，生产调度通常需要显式定义决策变量、约束条件和优化目标。

| 组成 | 工业含义 |
|---|---|
| 决策变量 | 工序开始时间、结束时间、设备分配 |
| 硬约束 | 工序先后顺序、设备互斥、资源容量 |
| 软约束 | 优先生产重要订单、减少换型次数 |
| 目标函数 | 最小化延期、能耗、总完工时间等 |
| 求解结果 | 任务顺序、资源分配、计划时间 |

例如，车间调度中常用最大完工时间（Makespan）作为优化指标：

$$
C_{\max}=\max_i C_i
$$

其中，$C_i$ 表示第 $i$ 个工件的完工时间，优化目标为：

$$
\min C_{\max}
$$

### 5.2 OR-Tools：约束建模与优化求解

[OR-Tools](https://github.com/google/or-tools) 是 Google 开发的运筹优化工具库，提供 CP-SAT、线性优化、路径规划和组合优化等能力。

下面考虑一个简化的作业车间调度问题（Job Shop Scheduling Problem，JSP），包含两个工件与两台设备。

| 工件 | 第一工序 | 第二工序 |
|---|---|---|
| A | 设备 M1，加工 3 分钟 | 设备 M2，加工 2 分钟 |
| B | 设备 M2，加工 4 分钟 | 设备 M1，加工 2 分钟 |

约束条件包括：

- 同一台设备不能同时加工多个工件。
- 每个工件必须按照工序顺序执行。
- 每道工序开始后连续加工至完成。
- 尽可能缩短整体完工时间。

使用 OR-Tools CP-SAT 建立并求解这一问题：

```python
from collections import defaultdict
from ortools.sat.python import cp_model

jobs = [
    [(0, 3), (1, 2)],  # 工件 A
    [(1, 4), (0, 2)]   # 工件 B
]

model = cp_model.CpModel()
horizon = sum(
    duration
    for job in jobs
    for _, duration in job
)

tasks = {}
machine_intervals = defaultdict(list)

for j, job in enumerate(jobs):
    for k, (machine, duration) in enumerate(job):
        name = f"job_{j}_task_{k}"

        start = model.new_int_var(
            0, horizon, f"{name}_start"
        )
        end = model.new_int_var(
            0, horizon, f"{name}_end"
        )

        interval = model.new_interval_var(
            start, duration, end, name
        )

        tasks[j, k] = (start, end)
        machine_intervals[machine].append(interval)

# 设备互斥约束
for intervals in machine_intervals.values():
    model.add_no_overlap(intervals)

# 工序顺序约束
for j, job in enumerate(jobs):
    for k in range(1, len(job)):
        model.add(
            tasks[j, k][0] >= tasks[j, k - 1][1]
        )

# 优化目标
makespan = model.new_int_var(
    0, horizon, "makespan"
)

model.add_max_equality(
    makespan,
    [
        tasks[j, len(job) - 1][1]
        for j, job in enumerate(jobs)
    ]
)

model.minimize(makespan)

solver = cp_model.CpSolver()
solver.parameters.max_time_in_seconds = 10

status = solver.solve(model)

if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print("Makespan:", solver.value(makespan))

    for (j, k), (start, end) in tasks.items():
        print(
            j, k,
            solver.value(start),
            solver.value(end)
        )
else:
    print(solver.status_name(status))
```

该示例使用区间变量表示工序的执行时段，并通过 `add_no_overlap()` 保证设备互斥，通过工序间的时间关系建立先后约束。这与 OR-Tools 官方作业车间调度示例采用的建模方法一致。参见 [Job Shop Problem](https://developers.google.com/optimization/scheduling/job_shop)。

一种满足上述约束的最优方案如下。

![图 9　简化的双工件、双设备调度示例](assets/02-industrial-model-integration/09-job-shop-schedule.svg)

*图 9　简化的双工件、双设备调度示例*

此方案的最优性可以直接验证：设备 M2 总计需要加工 6 分钟，因此任何可行方案的完工时间都不可能少于 6 分钟，而图中方案恰好达到了这一界限。

在实际生产调度服务中，需要特别关注求解状态。

| 求解状态 | 含义 |
|---|---|
| `OPTIMAL` | 找到可行解并证明最优 |
| `FEASIBLE` | 找到可行解，但未证明最优 |
| `INFEASIBLE` | 已证明不存在可行解 |
| `UNKNOWN` | 求解结束时尚未确定上述结果 |
| `MODEL_INVALID` | 求解模型无效 |

**求解超时不等于问题无解，得到可行解也不等于得到了最优解。**

### 5.3 frePPLe：生产计划与供应链优化

与 OR-Tools 这样的通用求解工具不同，[frePPLe](https://github.com/frePPLe/frepple) 更接近一个完整的生产与供应链计划系统。

| 对比维度 | OR-Tools | frePPLe |
|---|---|---|
| 技术定位 | 优化算法与求解工具库 | 生产计划与供应链计划软件 |
| 业务模型 | 开发者自行建立 | 提供现成的计划领域模型 |
| 输入 | 决策变量与约束 | 订单、资源、物料、工序等 |
| 输出 | 数学优化结果 | 生产与供应计划 |
| 适用场景 | 自定义复杂优化问题 | 制造企业计划系统集成 |

在 AI 全栈应用中，如果需要开发高度定制的局部车间调度算法，可以优先考虑 OR-Tools；如果需要集成具有完整业务对象的生产计划系统，则可以进一步研究 frePPLe。

Agent 的主要作用是理解用户的调度目标、收集业务信息、调用计划工具以及解释不同方案之间的差异，而不是直接通过自然语言生成未经验证的生产时间表。

### 5.4 产品质量预测

产品质量预测（Quality Prediction）利用工艺参数、设备状态、原材料特征等信息，预测产品加工后的质量指标或不合格风险。

例如，利用加工温度、压力、进给速度等特征，预测产品尺寸偏差。

使用 XGBoost 可以实现此类结构化数据预测任务：

```python
from xgboost import XGBRegressor

features = [
    "temperature",
    "pressure",
    "feed_rate",
    "spindle_speed"
]

model = XGBRegressor(
    n_estimators=200,
    max_depth=4,
    learning_rate=0.05,
    random_state=42
)

model.fit(
    train_df[features],
    train_df["dimension_error_mm"]
)

prediction = model.predict(
    test_df[features]
)
```

这里需要特别关注预测时点。例如，如果需要在加工过程中提前预测质量，就不能使用加工结束后才产生的质量检测结果作为模型输入。

对于质量预测服务，通常需要同时管理产品类别、工艺版本、特征定义、工程单位和模型版本。

## 6. 工业算法的服务化与数据契约

### 6.1 什么是工业算法服务化

算法服务化是指将原本独立运行的计算程序封装为具有明确数据契约、可程序化调用、可部署、可管理及可验证的软件能力。

科研算法往往以 Notebook、Python 脚本、训练权重或专业软件的形式存在。将其接入企业级 AI 系统时，需要进一步补充接口、数据访问、异常处理、执行管理以及结果验证等能力。

| 对比维度 | 科研算法 | 工程化算法服务 |
|---|---|---|
| 使用方式 | 手动运行代码 | 函数、API、Agent Tool |
| 输入 | 本地数据、手动参数 | 标准化输入契约 |
| 输出 | 数值、图表、日志 | 结构化结果与资源引用 |
| 模型管理 | 本地权重文件 | 明确版本与发布流程 |
| 异常处理 | 手动排查 | 标准化错误与状态 |
| 结果复现 | 实验记录 | 输入快照与运行记录 |
| 使用对象 | 算法研究人员 | Web 应用、业务系统、Agent |

算法服务化并不意味着必须构建微服务。对于规模较小的系统，将算法封装为边界清晰的 Python 模块通常已经足够。

### 6.2 算法服务的内部架构

![图 10　工业算法服务的分层架构](assets/02-industrial-model-integration/10-industrial-serving-layers.svg)

*图 10　工业算法服务的分层架构*

其中，专业算法模块应尽可能独立于 FastAPI、数据库和 Agent 框架。业务服务层负责组织数据、权限验证和执行流程，接口层负责接收请求与返回结果。

这种设计能够使同一个算法同时被 Web API、后台任务和 Agent Tool 复用。

### 6.3 输入数据契约

工业算法输入不仅包括模型所需要的数值，还需要包含足够的设备、工况和业务上下文。

例如，一次设备异常分析的请求可以定义为：

```json
{
  "equipment_id": "MOTOR-001",
  "start_time": "2026-12-09T01:00:00Z",
  "end_time": "2026-12-09T02:00:00Z"
}
```

算法服务根据设备标识和时间范围查询实际信号，并从可信配置中获取传感器类型、采样率、工程单位和批准使用的模型版本。

输入验证需要划分为三个层次。

| 验证层次 | 主要内容 |
|---|---|
| Schema 验证 | 字段类型、必填参数、时间格式 |
| 业务验证 | 设备存在性、数据权限、时间范围 |
| 算法验证 | 采样率、信号长度、工况、模型适用性 |

Pydantic 可以完成第一类验证以及部分字段约束，但不能自动完成设备权限检查和模型适用性判断。

### 6.4 输出数据契约

工业算法的结果不应该只包含一个预测值或分类标签，还应提供计算状态、分析状态、证据、模型版本和必要的警告信息。

```json
{
  "run_id": "RUN-000128",
  "status": "succeeded",
  "analysis_status": "anomaly_detected",
  "algorithm": {
    "name": "vibration_anomaly_detection",
    "version": "1.2.0",
    "model_version": "3",
    "preprocessing_version": "2.1.0"
  },
  "input": {
    "equipment_id": "MOTOR-001",
    "snapshot_id": "SNAP-000126"
  },
  "result": {
    "score": 0.67,
    "score_type": "anomaly_score",
    "threshold": 0.52
  },
  "evidence": {
    "features": {
      "rms": 0.65,
      "kurtosis": 6.2
    },
    "signal_unit": "g",
    "spectrum_artifact_id": "ART-000321"
  },
  "warnings": [
    "异常检测结果不能直接确定具体故障原因"
  ]
}
```

上述 JSON 为自定义业务契约示例，不是 PyOD 或其他框架的原生输出格式。

特别需要区分计算任务状态和业务分析状态。

| 场景 | 任务状态 | 分析状态 |
|---|---|---|
| 成功计算，未发现异常 | `succeeded` | `normal` |
| 成功计算，发现异常 | `succeeded` | `anomaly_detected` |
| 输入数据不足 | `succeeded` | `insufficient_data` |
| 超出模型适用范围 | `succeeded` | `out_of_scope` |
| 模型加载失败 | `failed` | 无有效分析结果 |
| 任务被取消 | `cancelled` | 无最终分析结果 |

采用这种设计可以避免 Agent 将“算法成功执行”错误理解为“设备运行正常”。

### 6.5 使用 FastAPI 封装算法服务

下面以前文的 PyOD 异常检测模型为例，演示如何将已经训练好的模型封装为 HTTP API。

```python
from contextlib import asynccontextmanager

import joblib
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.detector = joblib.load(
        "weights/anomaly-detector.joblib"
    )
    yield


app = FastAPI(lifespan=lifespan)


class AnomalyRequest(BaseModel):
    model_config = ConfigDict(
        allow_inf_nan=False
    )

    rms_g: float = Field(ge=0)
    temperature_c: float
    kurtosis: float = Field(ge=0)


class AnomalyResult(BaseModel):
    is_anomaly: bool
    score: float
    threshold: float


@app.post(
    "/api/v1/anomaly-detections",
    response_model=AnomalyResult
)
def detect(request: AnomalyRequest):
    features = np.array([[
        request.rms_g,
        request.temperature_c,
        request.kurtosis
    ]])

    detector = app.state.detector

    score = float(
        detector.decision_function(features)[0]
    )

    label = int(detector.predict(features)[0])

    return AnomalyResult(
        is_anomaly=bool(label),
        score=score,
        threshold=float(detector.threshold_)
    )
```

该示例假设已经存在通过验证的、可信的模型文件。通过应用生命周期加载模型，可以避免每次请求都重新加载权重。

在完整的工业系统中，通常还需要将该接口封装在业务服务后面，由业务服务负责设备数据查询、特征提取、权限控制和结果持久化。不能仅通过字段类型验证，就认为输入满足模型的工业适用条件。

关于 Web 服务开发和数据验证的通用原理，参见 [BE-07《Web 服务开发》](../03-backend/07-fastapi.md) 和 [BE-06《数据建模与数据验证》](../03-backend/06-pydantic.md)。

## 7. 模型推理、任务执行与版本管理

### 7.1 同步计算与异步任务

不同工业算法的运行时间和资源需求存在显著差异。

| 执行方式 | 典型工业场景 |
|---|---|
| 同步调用 | 简单统计、轻量级模型推理 |
| 异步任务 | 批量设备诊断、复杂生产调度 |
| 事件驱动 | 设备异常监测、产线视觉检测 |
| 定时批处理 | 每日质量分析、周期性设备评估 |
| 持续流式计算 | 高频传感器数据处理 |

对于耗时较长的调度优化、仿真和大规模数据处理，不应长期占用 HTTP 请求，而应提交独立计算任务。

![图 11　异步算法任务的执行时序，共享结果存储组件省略](assets/02-industrial-model-integration/11-async-algorithm-sequence.svg)

*图 11　异步算法任务的执行时序，共享结果存储组件省略*

以生产调度服务为例，可以设计以下接口：

| 接口 | 职责 |
|---|---|
| `POST /scheduling-jobs` | 提交调度任务 |
| `GET /scheduling-jobs/{id}` | 查询执行状态 |
| `GET /scheduling-jobs/{id}/result` | 获取调度结果 |
| `POST /scheduling-jobs/{id}/cancel` | 请求取消计算 |

对于 Agent 而言，提交任务与获取结果也应当作为两个不同的工具能力，避免单次工具调用因算法耗时过长而无法完成。

后台任务执行、幂等性、消息确认与异常恢复等机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)。

### 7.2 模型运行时与部署方式

不同算法适合采用不同计算环境。

| 算法类型 | 主要计算资源 | 常见运行方式 |
|---|---|---|
| 信号分析 | CPU | NumPy、SciPy |
| 传统机器学习 | CPU | scikit-learn、PyOD |
| 深度学习视觉 | CPU、GPU、边缘加速器 | PyTorch、ONNX Runtime、OpenVINO |
| 时序基础模型 | CPU 或 GPU | PyTorch |
| 生产调度 | CPU、内存 | OR-Tools |
| 工业仿真 | CPU、内存，部分场景使用 GPU | 专用仿真运行时 |

ONNX 是模型交换格式，ONNX Runtime 是支持执行兼容 ONNX 模型的推理运行时。OpenVINO 则是面向高效模型推理与硬件优化的工具体系。

对于工业视觉，可以考虑将训练模型导出至兼容运行时，在边缘计算节点部署。不过，模型转换后的数值一致性、算子支持、推理延迟和检测精度都需要实际验证。

### 7.3 算法与模型版本管理

工业算法运行版本不仅包含模型权重，还包含算法代码、预处理、配置和运行环境。

| 版本对象 | 管理内容 |
|---|---|
| Algorithm Version | 算法实现与计算逻辑 |
| Model Version | 模型结构与权重 |
| Preprocessing Version | 清洗、标准化、信号处理 |
| Feature Schema Version | 特征名称、顺序、单位 |
| Configuration Version | 阈值、优化参数、工况配置 |
| Dataset Version | 训练与验证数据 |
| Runtime Version | Python、依赖库、运行环境 |
| API Version | 对外数据契约 |

[MLflow](https://mlflow.org/) 提供实验记录、模型制品管理和模型注册表等能力，可用于组织模型版本及其训练来源。

![图 12　基于模型注册表的版本管理示意](assets/02-industrial-model-integration/12-model-registry-workflow.svg)

*图 12　基于模型注册表的版本管理示意*

生产系统可以使用 `champion` 等模型别名选择当前批准的版本，但保存运行记录时，应记录该别名实际解析出的具体模型版本。

此外，Pickle 和 Joblib 等模型持久化格式在反序列化过程中可能执行代码，因此不能直接加载来源不可信的模型文件。

### 7.4 算法运行记录与结果追溯

工业算法服务通常需要保存每次重要计算的输入、参数、版本、状态和结果。

例如，可以建立 `algorithm_runs` 表。

| 字段 | 含义 |
|---|---|
| `id` | 算法运行 ID |
| `algorithm_name` | 算法名称 |
| `algorithm_version` | 算法版本 |
| `model_version` | 模型版本 |
| `preprocessing_version` | 预处理版本 |
| `input_snapshot_id` | 输入数据快照 |
| `parameters` | 运行参数 |
| `status` | 计算状态 |
| `result` | 结构化计算结果 |
| `artifact_id` | 图像、波形等结果资源 |
| `created_by` | 任务发起主体 |
| `created_at` | 创建时间 |
| `finished_at` | 完成时间 |
| `trace_id` | 调用链追踪标识 |

仅仅记录设备 ID 和查询时间范围并不足以保证结果复现，因为历史数据可能发生补传或修正。必要时应保留不可变的输入数据快照及对应的模型、配置和运行环境。

对于工业图像、信号文件、异常热力图和仿真结果，通常采用 PostgreSQL 保存元数据及结构化结果，对象存储保存实际文件。

## 8. 工业算法与 Agent、MCP 集成

### 8.1 工业算法的工具化

算法服务化解决的是计算能力如何被应用程序可靠调用的问题，而工具化则进一步解决计算能力如何被 AI Agent 识别、选择和使用的问题。

| 层次 | 主要职责 |
|---|---|
| Algorithm | 完成专业计算 |
| Service | 组织数据、计算与业务验证 |
| API | 提供跨应用访问接口 |
| Agent Tool | 将业务能力描述为 Agent 可调用的工具 |
| MCP Server | 标准化向 AI 应用暴露外部工具 |

![图 13　工业算法服务与 Agent 工具的集成关系](assets/02-industrial-model-integration/13-agent-algorithm-integration.svg)

*图 13　工业算法服务与 Agent 工具的集成关系*

MCP 不是专业算法，也不是模型推理引擎。它的作用是为 AI 应用提供标准化的工具连接方式。

对于单一 Python 应用，可以直接注册本地函数作为 Agent Tool；对于多个应用需要共享的工业算法，则可以考虑独立 API 服务和 MCP Server。

### 8.2 工业工具的粒度设计

工业工具应该尽量对应具有明确业务语义的计算能力。

| 工具名称 | 工具职责 |
|---|---|
| `inspect_product` | 执行产品视觉检测 |
| `detect_equipment_anomaly` | 分析设备运行异常 |
| `diagnose_equipment` | 分析设备候选故障及证据 |
| `forecast_equipment_temperature` | 预测设备温度变化 |
| `predict_product_quality` | 预测产品质量指标 |
| `submit_scheduling_job` | 提交生产调度任务 |
| `get_algorithm_job_status` | 查询计算任务状态 |
| `get_algorithm_result` | 获取算法结果 |

不建议将每一个底层计算函数都直接暴露给 LLM。

例如，一次设备故障诊断可能需要完成数据读取、信号预处理、FFT、特征计算、模型推理与结果验证。

如果这些步骤具有固定执行顺序，就应当优先将它们封装在 `diagnose_equipment` 工具内部，由确定性的程序保证执行流程，而不是让 LLM 每次重新规划。

当然，对于需要专家自主探索的频谱分析系统，也可以适当提供更细粒度的专业分析工具。工具粒度应根据业务需求和可控性进行选择。

### 8.3 使用 MCP 封装工业算法服务

假设已经部署了一个支持设备温度预测的工业算法 API，可以通过 MCP Server 将其暴露给 Agent。

```python
import os
import httpx

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("industrial-algorithms")

SERVICE_URL = "http://algorithm-service:8000"


@mcp.tool()
async def forecast_equipment_temperature(
    equipment_id: str,
    horizon_hours: int = 24
) -> dict:
    """预测指定设备未来的温度变化。

    返回温度预测、预测区间及数据来源。
    该工具只执行分析，不修改设备参数。
    """

    if not 1 <= horizon_hours <= 168:
        raise ValueError("预测长度超出允许范围")

    token = os.environ["ALGORITHM_API_TOKEN"]

    async with httpx.AsyncClient(
        timeout=30.0
    ) as client:
        response = await client.post(
            f"{SERVICE_URL}/api/v1/temperature-forecasts",
            headers={
                "Authorization": f"Bearer {token}"
            },
            json={
                "equipment_id": equipment_id,
                "horizon_hours": horizon_hours
            }
        )

        response.raise_for_status()
        return response.json()


if __name__ == "__main__":
    mcp.run()
```

该代码演示的是工具适配层，并不包含实际的温度预测 API 实现。

其中，MCP Server 负责工具描述、参数传递和接口调用；算法服务负责历史数据查询、模型推理、结果校验与持久化。

示例中的服务令牌仅用于说明服务间认证。多用户工业系统还需要传递或映射可信的用户身份，并在服务端验证具体设备的数据访问权限，避免 Agent 利用共享服务令牌访问越权资源。

关于 MCP 协议及工具设计的详细原理，参见 [AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md)。

### 8.4 开源案例：Predictive Maintenance MCP

[Predictive Maintenance MCP](https://github.com/LGDiMaggio/predictive-maintenance-mcp) 是一个面向设备状态监测和预测性维护的 MCP Server，具有比较明确的工业专业工具组织方式。

该项目提供振动信号加载、频谱分析、轴承故障特征分析、异常检测、严重程度评估及报告生成等工具。

![图 14　Predictive Maintenance MCP 的能力组织示意，非源码模块逐一映射](assets/02-industrial-model-integration/14-predictive-maintenance-mcp.svg)

*图 14　Predictive Maintenance MCP 的能力组织示意，非源码模块逐一映射*

其代表性的工具能力包括：

| 工具 | 主要用途 |
|---|---|
| `load_signal` | 加载振动信号 |
| `analyze_envelope` | 执行包络频谱分析 |
| `check_bearing_faults` | 检查轴承故障特征频率 |
| `assess_severity` | 在适用条件下评估振动严重程度 |
| `diagnose_vibration` | 综合分析振动信号 |
| `generate_fft_report` | 生成频谱分析报告 |

项目中的工具接口可能随版本演进而变化，具体参数应以已安装版本的工具 Schema 为准。参见 [Predictive Maintenance MCP 官方仓库](https://github.com/LGDiMaggio/predictive-maintenance-mcp)。

这个项目值得借鉴的地方主要有三个。

第一，专业计算由实际的信号处理和诊断算法完成，LLM 负责组织分析过程与解释结果。

第二，使用 `signal_id` 等数据资源标识进行跨工具调用，避免在每次工具调用中重复传输原始信号。

第三，将故障候选、频谱证据、严重程度判断以及报告生成组织为具有明确职责的专业能力，而不是让 LLM 根据有限的统计值直接猜测故障原因。

项目声称的诊断能力与实验结果仍需要结合目标设备、现场工况和独立验证进行评估，不能直接视为适用于所有工业设备的生产级诊断系统。

### 8.5 原始工业数据与 LLM 上下文

假设某个振动传感器以 12,800 Hz 的采样频率连续运行一小时，则单通道采样点数量为：

$$
N=12800\times3600=46\,080\,000
$$

即约 4,608 万个采样点。

显然，不适合将如此大量的数值直接转换成文本放入 LLM 上下文。

![图 15　工业原始数据到 Agent 上下文的转换](assets/02-industrial-model-integration/15-industrial-data-to-context.svg)

*图 15　工业原始数据到 Agent 上下文的转换*

合理的方式是将原始信号保存在时序数据库或对象存储中，通过专业算法计算出关键特征、异常区间和诊断证据，再将这些结构化结果交给 LLM。

前端可以通过资源 ID 独立获取波形图、频谱图、异常热力图和甘特图，不需要由 LLM 重新生成原始计算数据。

完整的工业 Agent 编排、RAG 集成及 Copilot 架构将在 [IND-03《工业知识库与工业 Agent 架构》](03-industrial-ai-applications.md) 中进一步介绍。

## 9. 算法结果验证与系统评测

### 9.1 不同算法的评测指标

工业 AI 系统不能使用统一的准确率指标评价所有专业算法。

| 算法任务 | 常见评测指标 |
|---|---|
| 工业视觉分类 | Precision、Recall、F1 |
| 目标检测 | mAP、漏检率、误检率 |
| 图像分割 | IoU、Dice |
| 视觉异常检测 | Image AUROC、Pixel AUROC、漏检率 |
| 设备异常检测 | 误报率、漏报率、检测延迟 |
| 故障分类 | F1、Recall、混淆矩阵 |
| 时序预测 | MAE、RMSE、分位数损失 |
| 质量预测 | MAE、RMSE、不合格识别率 |
| 生产调度 | 约束满足率、目标函数值、求解时间 |
| 寿命预测 | RUL 误差、预警提前量 |

例如，回归和时序预测常用平均绝对误差（MAE）：

$$
\mathrm{MAE}
=\frac{1}{N}\sum_{i=1}^{N}|y_i-\hat y_i|
$$

其中，$y_i$ 是真实值，$\hat y_i$ 是预测值。

在工业场景中，还需要结合实际业务成本。例如设备故障漏报可能导致设备损坏，而误报过多也可能增加检查成本与报警疲劳。因此，算法阈值通常需要根据业务需求而不是单纯根据数学指标确定。

### 9.2 模型评分、概率与不确定性

不同工业算法返回的评分具有不同含义。

| 输出 | 含义 |
|---|---|
| Classification Score | 模型分类评分 |
| Predicted Probability | 模型估计的类别概率 |
| Anomaly Score | 偏离正常模式的程度 |
| Prediction Interval | 未来观测值的不确定性区间 |
| Optimality Gap | 优化目标与求解界之间的差距度量 |
| Data Quality Score | 对输入数据质量的评价 |

例如，一个异常检测模型返回 `0.95`，不代表设备有 95% 的概率存在故障。模型评分必须结合算法定义、阈值、概率校准及适用范围进行解释。

Agent 工具的输出契约中应明确记录 `score_type`，使 LLM 能够正确理解评分含义。

### 9.3 数据泄漏与训练推理一致性

工业时序数据中常见的数据泄漏问题包括，将相互重叠的信号窗口随机划分至训练集和测试集，使用未来设备状态预测过去故障，以及在划分数据集之前使用全部数据拟合标准化器。

![图 16　工业时序数据划分与信息泄漏示意](assets/02-industrial-model-integration/16-temporal-data-split.svg)

*图 16　工业时序数据划分与信息泄漏示意*

对于需要验证跨设备泛化能力的故障诊断模型，还需要按照设备、实验运行或生产批次进行分组划分。

此外，生产推理阶段必须保持与训练阶段一致的预处理逻辑，包括采样频率、窗口长度、特征顺序、工程单位、归一化参数和缺失值处理方式。

例如，训练模型使用的特征顺序为：

```text
[RMS, Temperature, Kurtosis]
```

而生产服务错误地使用了：

```text
[Temperature, RMS, Kurtosis]
```

即使程序能够正常运行并返回结果，计算结果也可能完全失去实际意义。

### 9.4 结果验证与拒绝判断

算法结果返回给业务系统或 Agent 之前，应当进行必要的验证。

![图 17　工业算法结果验证流程](assets/02-industrial-model-integration/17-industrial-result-validation.svg)

*图 17　工业算法结果验证流程*

例如，对于生产调度算法，即使求解器返回了一个可行解，也可以进一步使用独立的验证程序检查工序顺序、设备互斥及其他业务约束。

对于设备故障诊断，如果数据量不足、工程单位未知或者工况超出训练范围，服务应返回无法判断的原因，而不是输出一个表面上完整的诊断结论。

**拒绝不可靠的判断，本身就是工业算法服务的重要能力。**

### 9.5 模型漂移与持续验证

随着设备老化、工艺调整和生产环境变化，模型性能可能逐渐下降。

| 概念 | 含义 |
|---|---|
| Data Drift | 输入数据分布发生变化 |
| Concept Drift | 输入与目标之间的关系发生变化 |
| Performance Degradation | 模型实际预测效果下降 |

发现数据漂移后，应首先分析原因，收集真实的维修、质量检测等反馈，再决定是否调整阈值、重新训练或替换模型。

不能仅因为输入分布发生变化，就自动更新生产模型。

### 9.6 工业 AI 的分层评测

工业 Agent 系统的评测应区分算法效果、服务可靠性和智能体任务完成质量。

| 评测层次 | 主要评测内容 |
|---|---|
| 算法层 | 检测准确性、预测误差、约束满足情况 |
| 服务层 | 数据契约、异常处理、延迟、吞吐量 |
| 工具层 | 参数正确性、工具调用成功率 |
| Agent 层 | 工具选择、任务完成度、结论证据一致性 |
| 业务层 | 减少误检、降低维护成本、提高生产效率 |

工业算法预测准确，并不代表 Agent 一定能够选择正确的工具；Agent 成功调用工具，也不代表其生成的最终报告准确。因此，各层次需要分别评测。

## 10. 代表性开源项目与技术选型

### 10.1 工业算法开源生态

| 开源项目 | 主要能力 | 学习重点 |
|---|---|---|
| [OpenCV](https://github.com/opencv/opencv) | 图像处理与传统机器视觉 | 图像预处理与特征分析 |
| [Ultralytics](https://github.com/ultralytics/ultralytics) | 目标检测与图像分割 | 视觉模型推理与结果转换 |
| [Anomalib](https://github.com/open-edge-platform/anomalib) | 工业视觉异常检测 | 正常特征建模与异常定位 |
| [SciPy](https://github.com/scipy/scipy) | 科学计算与信号分析 | FFT、滤波、特征计算 |
| [PyOD](https://github.com/yzhao062/pyod) | 异常检测 | 异常评分与模型调用 |
| [Aeon](https://github.com/aeon-toolkit/aeon) | 时序机器学习 | 时序分类与回归 |
| [Chronos](https://github.com/amazon-science/chronos-forecasting) | 预训练时序模型 | 零样本预测与概率预测 |
| [TimesFM](https://github.com/google-research/timesfm) | 预训练时序模型 | 历史序列输入与预测 |
| [XGBoost](https://github.com/dmlc/xgboost) | 结构化数据预测 | 质量预测与回归分析 |
| [OR-Tools](https://github.com/google/or-tools) | 运筹优化 | 约束建模与生产调度 |
| [frePPLe](https://github.com/frePPLe/frepple) | 生产与供应链计划 | 生产计划领域模型 |
| [SimPy](https://simpy.readthedocs.io/) | 离散事件仿真 | 资源、事件与流程模拟 |
| [MLflow](https://github.com/mlflow/mlflow) | 模型生命周期管理 | 模型版本与制品管理 |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | 模型推理 | 跨运行时部署 |
| [Predictive Maintenance MCP](https://github.com/LGDiMaggio/predictive-maintenance-mcp) | 工业诊断工具服务 | 专业算法与 MCP 集成 |

对于企业应用，需要分别检查项目代码、模型权重、训练数据和示例数据的许可证。代码采用开源许可证，并不意味着所有模型制品和数据均可不受限制地商用。

### 10.2 不同工业任务的技术选型

| 工业应用 | 推荐技术组合 |
|---|---|
| 已知类型缺陷识别 | OpenCV + Ultralytics |
| 缺陷样本不足的视觉检测 | Anomalib |
| 设备运行异常识别 | SciPy + PyOD |
| 已知故障类型分类 | SciPy + Aeon |
| 设备状态趋势预测 | Chronos 或 TimesFM |
| 产品质量预测 | scikit-learn 或 XGBoost |
| 自定义生产调度 | OR-Tools |
| 企业生产计划 | frePPLe |
| 工业仿真计算 | SimPy 或专业仿真软件 |
| 工业算法服务化 | FastAPI + Pydantic |
| 模型版本管理 | MLflow |
| Agent 工具接入 | Function Calling / MCP |

这里的推荐组合是技术选型参考，而不是针对特定工业数据集进行性能比较后的排名。

数字孪生及工业仿真的具体建模和系统集成参见 [IND-06《数字孪生与工业仿真》](06-digital-twin-and-simulation.md)。

### 10.3 工业算法服务的综合技术架构

![图 18　面向工业 AI 全栈应用的算法服务参考架构](assets/02-industrial-model-integration/18-industrial-algorithm-architecture.svg)

*图 18　面向工业 AI 全栈应用的算法服务参考架构*

该架构是综合性的逻辑参考架构，不意味着所有工业算法都需要部署为独立微服务，也不要求同时采用表中全部开源技术。

对于中小型工业 AI 应用，建议从 Python 算法模块、FastAPI、数据库及必要的 Agent Tool 开始建设，只有当计算负载、资源隔离、团队协作和跨系统复用提出明确需求时，再引入独立 Worker、模型注册表和专用推理服务。

此外，必须明确区分算法分析与实际生产执行。生成调度候选方案、预测设备状态和提出工艺优化建议属于分析能力，而修改正式生产计划、调整设备控制参数等操作必须经过相应的业务授权和安全验证。

相关安全问题参见 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 11. 知识自检

- [ ] 能够解释工业算法与 LLM 在工业 AI 系统中的职责区别。
- [ ] 能够区分图像分类、目标检测、图像分割和视觉异常检测。
- [ ] 理解 Ultralytics 与 Anomalib 的适用场景及输出形式。
- [ ] 理解工业时序数据的滑动窗口、FFT 和特征提取。
- [ ] 能够区分设备异常检测、故障诊断与剩余寿命预测。
- [ ] 了解 PyOD 和 Aeon 的基本模型调用方式。
- [ ] 理解 Chronos、TimesFM 等时序基础模型的应用价值。
- [ ] 能够解释点预测、分位数预测和预测区间。
- [ ] 理解 OR-Tools 的决策变量、约束、目标函数与求解状态。
- [ ] 能够将专业算法封装为具有明确数据契约的 API。
- [ ] 理解同步推理、异步计算任务与边缘部署的适用场景。
- [ ] 能够区分算法版本、模型版本和预处理版本。
- [ ] 能够将工业算法服务封装为 Agent Tool 或 MCP Tool。
- [ ] 理解工业算法中的数据泄漏、模型漂移及结果验证。
- [ ] 能够设计具有证据溯源和安全边界的工业算法服务。

## 参考资料

| 知识领域 | 官方文档与参考资料 |
|---|---|
| 工业视觉 | [Ultralytics Documentation](https://docs.ultralytics.com/) |
| 视觉模型推理 | [Ultralytics Predict Mode](https://docs.ultralytics.com/modes/predict/) |
| 视觉异常检测 | [Anomalib Documentation](https://anomalib.readthedocs.io/) |
| 异常检测 | [PyOD Documentation](https://pyod.readthedocs.io/) |
| 时序机器学习 | [Aeon Documentation](https://www.aeon-toolkit.org/) |
| 信号处理 | [SciPy Signal Processing](https://docs.scipy.org/doc/scipy/reference/signal.html) |
| 时序预测 | [Amazon Chronos](https://github.com/amazon-science/chronos-forecasting) |
| 时序预测 | [Google TimesFM](https://github.com/google-research/timesfm) |
| 约束求解 | [OR-Tools CP-SAT Solver](https://developers.google.com/optimization/cp/cp_solver) |
| 生产调度 | [OR-Tools Job Shop Problem](https://developers.google.com/optimization/scheduling/job_shop) |
| 生产计划 | [frePPLe](https://github.com/frePPLe/frepple) |
| 质量预测 | [XGBoost Documentation](https://xgboost.readthedocs.io/) |
| 模型管理 | [MLflow Model Registry](https://mlflow.org/docs/latest/ml/model-registry/) |
| 模型推理 | [ONNX Runtime Execution Providers](https://onnxruntime.ai/docs/execution-providers/) |
| 模型评测 | [scikit-learn Common Pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) |
| 工业 MCP | [Predictive Maintenance MCP](https://github.com/LGDiMaggio/predictive-maintenance-mcp) |
| MCP 协议 | [Model Context Protocol](https://modelcontextprotocol.io/) |
