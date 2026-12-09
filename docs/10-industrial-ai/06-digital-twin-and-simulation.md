---
doc_id: IND-06
read_date: null
is_read: false
mastery: null
---

# IND-06 数字孪生与工业仿真

- **教程 ID：** IND-06
- **所属模块：** 10. 智能制造与工业 AI
- **学习优先级：** P1（进阶）
- **前置知识：** [IND-01《工业业务系统与数据体系》](01-industrial-systems-and-data.md)、[IND-02《工业算法与工具服务化》](02-industrial-model-integration.md)、[IND-03《工业知识库与工业 Agent 架构》](03-industrial-ai-applications.md)
- **参考资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. 学习目标与适用范围

数字孪生（Digital Twin）是连接物理工业系统与数字化应用的重要技术。它通过对设备、产品、生产线和制造过程进行数字化建模，并结合实际运行数据，使软件系统能够感知、分析、预测和评估物理系统的运行行为。

随着大语言模型和 Agent 技术的发展，数字孪生还可以作为工业智能体的环境表示、知识来源、仿真工具和决策验证环境，使智能体具备超越文本理解的空间认知与工业系统分析能力。

对于 AI 全栈开发工程师，本篇主要学习以下内容。

| 知识内容 | 掌握要求 |
|---|---|
| 数字孪生的基本概念 | 重点掌握 |
| 数字孪生系统架构 | 重点掌握 |
| 工业资产与对象建模 | 重点掌握 |
| 三维几何与场景组织 | 掌握基本机制 |
| 设备行为与接口建模 | 重点掌握 |
| 物理系统与数字系统状态同步 | 重点掌握 |
| 工业仿真类型与运行机制 | 掌握基本原理 |
| 数字孪生自动构建 | 掌握架构设计 |
| 数字孪生与 Agent 集成 | 重点掌握 |
| 虚拟调试与仿真验证 | 理解工程机制 |
| 数字孪生标准与开源软件 | 了解与选型 |

本篇以离散制造场景为主要讲解对象，不深入 CAD 几何内核、有限元分析、物理求解器和机器人运动控制等专业领域的数学推导。

## 2. 数字孪生的基本概念

### 2.1 什么是数字孪生

数字孪生是面向特定用途建立的物理对象、过程或系统的数字化表示，并通过适当的数据连接和同步机制，使数字表示能够反映对应对象的状态及行为。

例如，对于一台数控机床，其数字孪生可以包含设备型号、三维结构、主轴运行状态、加工参数、历史故障记录、运动行为以及加工过程模型。

一个完整的数字孪生应用通常涉及以下组成部分。

![数字孪生的基本组成及信息交互关系](assets/06-digital-twin-and-simulation/digital-twin-overview.svg)

数字孪生并不要求所有场景都具有三维模型，也不要求必须自动控制真实设备。其模型精度、同步频率和功能范围应当由具体应用需求决定。

### 2.2 数字模型、数字影子与数字孪生

在相关研究中，经常根据物理实体与数字系统之间的数据集成程度，将数字化表示划分为三类。

![数字模型、数字影子与数字孪生的自动信息交换程度](assets/06-digital-twin-and-simulation/digital-model-shadow-twin.svg)

| 类型 | 特点 |
|---|---|
| 数字模型（Digital Model） | 物理实体与数字模型之间主要通过人工方式交换信息。 |
| 数字影子（Digital Shadow） | 物理实体的状态能够自动同步至数字系统。 |
| 数字孪生（Digital Twin） | 在较严格的双向集成分类中，支持物理与数字系统之间的自动信息交互。 |

这一分类有助于理解系统集成程度，但不是所有数字孪生标准与应用都采用完全一致的定义。只读监测型数字孪生同样具有实际工程价值，不能为了实现双向连接而放宽工业设备的安全控制要求。

### 2.3 数字孪生与其他工业技术的区别

| 技术 | 核心职责 |
|---|---|
| CAD | 产品与设备的几何设计 |
| CAE | 工程物理性能分析 |
| 工业仿真 | 模拟设备、过程或系统的行为 |
| SCADA | 工业数据采集、监视与控制 |
| MES | 生产任务与制造过程管理 |
| 工业物联网（IIoT） | 设备连接与数据交换 |
| 数字孪生 | 组织对象模型、运行状态与分析能力，建立物理与数字系统之间的关联 |

数字孪生通常不是对这些技术的替代，而是根据应用需求集成这些能力。

例如，CAD 提供设备几何模型，SCADA 提供设备运行数据，MES 提供生产任务，仿真引擎提供行为分析能力。数字孪生系统则将这些信息关联到统一的工业对象上。

### 2.4 数字孪生的建模层级

![数字孪生的五个建模层级](assets/06-digital-twin-and-simulation/modeling-levels.svg)

| 层级 | 描述 |
|---|---|
| 工厂级 | 多个车间、生产计划、物流与能源协同 |
| 产线级 | 设备布局、工艺流程、生产节拍 |
| 工作单元级 | 机器人、机床、传送带与协同任务 |
| 设备级 | 设备结构、状态、功能与接口 |
| 零部件级 | 轴承、电机、关节、传感器 |

不同建模层级需要关注不同的信息。零部件级孪生可能重点研究温度、应力和疲劳寿命；产线级孪生则更加关注工艺流程、设备协同、物料流动及生产效率。

模型越精细并不一定越好，关键是模型能够满足目标任务的分析和验证需求。

### 2.5 ISO 23247 制造业数字孪生框架

ISO 23247 是面向制造业数字孪生建设的重要国际标准系列。其早期发布的四个部分分别定义了总体原则、参考架构、制造对象的数字表示及信息交换要求。2026 年发布的第 5、6 部分进一步涉及数字线程与数字孪生组合。参见 [ISO 23247-5:2026](https://www.iso.org/standard/87425.html) 和 [ISO 23247-6:2026](https://www.iso.org/standard/87426.html)。

| 标准 | 主要内容 |
|---|---|
| ISO 23247-1 | 综述与基本原理 |
| ISO 23247-2 | 参考架构 |
| ISO 23247-3 | 制造对象的数字表示 |
| ISO 23247-4 | 信息交换 |
| ISO 23247-5 | 数字孪生的数字线程 |
| ISO 23247-6 | 数字孪生组合 |

从工程应用角度，数字孪生系统需要解决四个基本问题：

- 如何获取物理系统的信息？
- 如何组织和表示制造对象？
- 如何维护数字模型与实际系统之间的关联？
- 如何向上层业务应用提供数字孪生能力？

对于 AI 全栈开发岗位，理解这些架构原则即可，不必逐条学习标准规范。

## 3. 工业资产与数字孪生对象建模

### 3.1 数字孪生资产

数字孪生资产（Digital Twin Asset）是用于表示工业对象、能够被组织、管理和复用的数字化资源。

例如，工业机器人、数控机床、传送带、视觉检测设备、夹具和工件都可以组织成可复用的数字孪生资产。

普通三维资产主要描述对象的外观与几何结构，而用于可执行工业仿真的资产还需要描述对象的运动、物理属性、功能行为及交互接口。

一种面向离散制造仿真的工程建模方式，是将数字孪生资产划分为五个维度。该划分属于工程设计方案，并非 ISO 23247 强制规定的数据结构。

![面向可执行工业仿真的数字孪生资产五维建模体系](assets/06-digital-twin-and-simulation/asset-five-dimensions.svg)

| 建模维度 | 主要内容 | 作用 |
|---|---|---|
| 元数据 | 名称、类别、型号、厂家、标签 | 分类、检索与资产管理 |
| 几何 | Mesh、Link、Joint、Frame | 外观、结构与空间关系 |
| 物理 | 质量、惯量、摩擦、碰撞体 | 物理交互与动力学仿真 |
| 行为 | 运动、运输、加工、检测 | 描述设备能够执行的功能 |
| 接口 | 安装点、物料端口、信号端口 | 支持设备连接与系统组合 |

例如，传送带资产不仅需要包含三维模型，还需要定义运输速度、物料运输行为、入口、出口以及与其他设备的连接方式。

其中，可调参数可以根据其职责分别归入对应维度，而不必单独设置一个参数建模维度。例如长度属于几何参数，质量属于物理参数，运输速度属于行为参数。

### 3.2 资产定义与资产实例

资产定义（Asset Definition）描述某类可复用设备的通用结构和功能。

资产实例（Asset Instance）描述该资产在具体场景中的实际使用情况。

![传送带资产定义及三个设备实例](assets/06-digital-twin-and-simulation/asset-definition-instances.svg)

三个传送带实例可以复用同一资产定义，但具有不同的尺寸、位置、速度和运行状态。

这种设计类似于面向对象编程中的 Class 与 Instance，但工业资产实例还涉及资产版本、场景关系和实际设备身份。

在工程系统中，应进一步区分：

| 标识 | 作用 |
|---|---|
| `asset_id` | 标识资产定义 |
| `asset_version` | 标识资产定义的具体版本 |
| `instance_id` | 标识场景中的设备实例 |
| `physical_device_id` | 标识实际工业设备，可为空 |
| `scene_id` | 标识设备实例所属场景 |

仿真场景中的虚拟设备不一定对应真实物理设备。只有建立实际设备标识、数据绑定及同步关系后，才能进一步形成与物理系统关联的数字孪生。

### 3.3 数字孪生资产的数据结构

下面以传送带为例，给出一种简化的资产定义。

```json
{
  "asset_id": "roller-conveyor",
  "version": "1.0.0",
  "metadata": {
    "name": "滚筒传送带",
    "category": "conveyor",
    "manufacturer": "Generic",
    "tags": ["material-transport"]
  },
  "geometry": {
    "model_uri": "models/conveyor.glb",
    "length": 2.0,
    "width": 0.6,
    "height": 0.8
  },
  "physics": {
    "mass_kg": 120,
    "friction": 0.4,
    "collision_type": "compound"
  },
  "behavior": {
    "type": "material_transport",
    "parameters": {
      "speed_mps": 0.3
    }
  },
  "interfaces": [
    {
      "id": "input",
      "type": "material_input",
      "position": [-1.0, 0.8, 0]
    },
    {
      "id": "output",
      "type": "material_output",
      "position": [1.0, 0.8, 0]
    }
  ]
}
```

这里假定长度使用米作为单位，采用 Y-up 坐标系，传送带沿局部 X 轴运输，接口位置相对于设备原点定义。

这是一种自定义示例数据契约，并不对应某个仿真软件的原生资产格式。真实工程中还需要补充坐标系定义、参数约束、接口方向、行为版本及数据类型验证等信息。

### 3.4 资产管理与智能检索

数字孪生资产库可以采用关系数据库、对象存储和向量检索相结合的架构。

![数字孪生资产管理与智能检索架构](assets/06-digital-twin-and-simulation/asset-management-and-search.svg)

用户可以通过自然语言检索满足要求的工业资产，例如：

> 查找长度为 2～3 米、支持物料输送、具有入口和出口接口的滚筒传送带。

系统可以将明确的尺寸和类别要求转换为 SQL 过滤条件，将功能描述转换为语义检索条件，再综合返回候选资产。

需要注意，向量相似度不能替代明确的工程约束。例如，承载能力不足的设备不能仅因为语义相似度较高就被选用。

相关技术参见 [DB-01《关系数据建模》](../02-data/01-relational-data-modeling.md)、[DB-07《向量存储与检索》](../02-data/07-vector-storage-and-retrieval.md) 和 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)。

## 4. 三维场景与工业系统建模

### 4.1 三维数据格式

数字孪生系统经常需要处理 CAD 模型、三维渲染模型、场景描述及机器人模型等不同数据格式。

| 格式 | 主要特点 | 典型用途 |
|---|---|---|
| STEP | 支持精确 CAD 几何与产品数据交换 | 工业设计、工程模型交换 |
| STL | 三角网格表面表示 | 3D 打印、简单几何交换 |
| OBJ | 网格与材质相关数据 | 通用三维模型 |
| glTF / GLB | 面向运行时的三维资产传输与加载 | Web 三维渲染 |
| USD | 层次化场景描述与组合 | 大规模场景、仿真资产组织 |
| URDF | 机器人链接、关节及相关属性描述 | ROS 机器人系统 |
| SDF | 机器人、环境及仿真属性描述 | Gazebo 等仿真系统 |

glTF 适合 Web 应用中的三维资源加载，而 OpenUSD 的组合机制适合复杂场景的资产复用、分层编辑和场景组织。参见 [Khronos glTF](https://www.khronos.org/gltf/) 和 [OpenUSD 文档](https://openusd.org/release/intro.html)。

但没有一种格式天然包含所有工业数字孪生需要的信息。具体业务语义、设备功能和工艺约束仍然需要通过领域数据模型进行补充。

### 4.2 场景图（Scene Graph）

场景图是一种层次化组织三维对象、坐标变换及父子关系的数据结构。

以六轴工业机器人为例，其结构可以组织为多个链接和关节。

![工业机器人几何示意与层次化运动结构（机械结构示意经过简化）](assets/06-digital-twin-and-simulation/robot-scene-graph.svg)

场景图的核心作用是维护对象之间的空间变换关系。当父节点发生平移或旋转时，其子节点的世界坐标也会随之变化。

假设某个子对象相对于父对象的局部变换矩阵为 $\mathbf{T}_{local}$，父对象的世界变换矩阵为 $\mathbf{T}_{parent}$，在采用列向量约定时，子对象的世界变换矩阵为：

$$
\mathbf{T}_{world}
=
\mathbf{T}_{parent}\mathbf{T}_{local}
$$

这一机制广泛应用于机器人关节运动、设备装配、相机定位和工具坐标系计算。

### 4.3 几何模型与碰撞模型

在物理仿真系统中，通常需要将用于视觉显示的几何模型与用于物理计算的碰撞模型分开。

![工业机器人视觉几何模型与简化碰撞模型对比](assets/06-digital-twin-and-simulation/visual-vs-collision.svg)

*原创示意图，替代原聊天中的两张外部检索图片。*

| 模型 | 用途 |
|---|---|
| 视觉几何模型（Visual Mesh） | 用于外观显示，保留较丰富的几何细节。 |
| 碰撞模型（Collision Geometry） | 采用简化几何体，提高物理计算效率。 |

常见碰撞体包括 Box、Sphere、Capsule、Convex Hull 和三角网格等。

视觉模型可以包含复杂的曲面、纹理、螺栓和外观细节，但碰撞模型通常应当尽可能简化，同时保留与实际碰撞行为相关的重要结构。

### 4.4 工业设备接口建模

设备接口（Interface）用于描述设备如何与其他对象建立连接关系。

对于工业数字孪生，接口不仅是软件 API，也可以具有明确的空间位置、方向和工程语义。

![传送带资产的典型语义接口](assets/06-digital-twin-and-simulation/conveyor-interfaces.svg)

| 接口类型 | 功能 |
|---|---|
| Mount | 设备安装与空间吸附 |
| Material Input | 物料进入 |
| Material Output | 物料输出 |
| Tool Mount | 工具安装 |
| Clamp | 工件夹持与定位 |
| Signal Input | 接收控制信号 |
| Signal Output | 输出设备状态或检测信号 |

空间接口通常需要描述位置和方向，也就是局部坐标系；逻辑接口还需要描述信号类型、数据契约及兼容规则。

通过标准化接口，系统可以根据设备连接要求自动计算相对位置，并验证设备之间是否能够形成合理的功能组合。

### 4.5 产线级系统建模

当多个设备资产组合成生产系统时，仅建立三维场景图是不够的，还需要描述物料流、工艺流程、控制关系与资源约束。

![同一工业系统的空间、物料流与控制视图](assets/06-digital-twin-and-simulation/production-system-views.svg)

对于一个生产系统，可以从以下五种关系进行组织。

| 关系 | 描述 |
|---|---|
| 空间关系 | 设备位姿、安装方式、相对位置 |
| 物料流关系 | 工件在设备之间的运输路径 |
| 工艺关系 | 加工、检测、装配等任务顺序 |
| 控制关系 | 设备信号、控制条件及动作触发 |
| 资源关系 | 设备能力、工装、人员及物料约束 |

一个三维场景即使具有正确的设备布局，也可能因为物料路径不连通、机器人不可达或控制逻辑不完整，而无法实际执行生产任务。

因此，工业数字孪生系统构建的关键是实现几何结构、设备行为和生产流程之间的一致性。

## 5. 物理系统与数字孪生的状态同步

### 5.1 静态信息与动态状态

工业数字孪生需要区分相对稳定的对象定义与持续变化的运行状态。

| 数据类型 | 示例 | 更新频率 |
|---|---|---|
| 静态元数据 | 设备型号、厂家 | 低 |
| 结构数据 | 几何结构、资产连接关系 | 低 |
| 配置参数 | 额定速度、报警阈值 | 按需 |
| 动态状态 | 温度、转速、位置 | 周期或事件驱动 |
| 运行事件 | 故障、启停、任务完成 | 事件驱动 |
| 历史数据 | 生产记录、测点序列 | 持续积累 |

通常不需要在每次传感器数据更新时重新加载整个三维模型。设备的动态状态可以独立存储，并通过对象标识映射到场景中的相应实例。

### 5.2 状态同步架构

![物理设备至数字孪生应用的状态同步架构](assets/06-digital-twin-and-simulation/state-synchronization.svg)

数据接入层负责连接物理设备，对象映射层将原始工业数据转换为统一的设备状态，数字孪生服务则向上层应用提供稳定的数据访问接口。

例如：

```json
{
  "device_id": "conveyor-001",
  "timestamp": "2026-12-09T02:00:00Z",
  "sequence": 10428,
  "quality": "good",
  "reported": {
    "running": true,
    "speed_mps": 0.3,
    "motor_temperature_c": 45.2,
    "processed_count": 1280
  }
}
```

除了测量值，还应当保留设备标识、数据采集时间、数据质量及必要的序列信息。

工业通信与设备接入机制参见 [IND-01](01-industrial-systems-and-data.md)。

### 5.3 实际状态、目标状态与仿真状态

数字孪生系统中容易出现的问题，是将不同来源、不同用途的状态混为一谈。

| 状态类型 | 英文 | 含义 |
|---|---|---|
| 上报状态 | Reported State | 物理设备上报的实际状态 |
| 目标状态 | Desired State | 系统期望设备达到的状态 |
| 推断状态 | Estimated State | 根据测量数据和模型估计的状态 |
| 仿真状态 | Simulated State | 仿真引擎计算得到的虚拟状态 |
| 历史状态 | Historical State | 某个历史时刻的记录状态 |

![设备状态示例：实际、目标、仿真速度与跟踪偏差](assets/06-digital-twin-and-simulation/reported-desired-simulated-state.svg)

目标状态的改变不代表实际设备已经完成状态变更。

实际生产系统和仿真系统应当采用明确隔离的状态空间。Agent 修改仿真速度时，不应同时改变真实设备的运行参数。

### 5.4 状态同步的一致性问题

在分布式工业系统中，数字孪生状态不一定能够立即反映物理系统的最新状态。

| 常见问题 | 处理方法 |
|---|---|
| 网络延迟 | 记录采集时间与接收时间 |
| 数据乱序 | 根据序列号、时间戳及数据源判断更新顺序 |
| 重复消息 | 幂等更新与事件去重 |
| 数据丢失 | 断线重连与必要的快照同步 |
| 设备离线 | 标记离线状态 |
| 数据过期 | 设置数据新鲜度阈值 |
| 多源状态冲突 | 明确权威数据来源 |
| 高频数据压力 | 采样、聚合及背压处理 |

例如，可以定义设备状态的时间滞后量：

$$
\Delta t=t_{\mathrm{now}}-t_{\mathrm{event}}
$$

当时间滞后量超过业务允许的阈值时，系统应标记状态可能已过期，而不是继续将其视为实时数据。实际使用该指标时，还需要考虑设备与服务器之间的时钟同步误差。

### 5.5 Eclipse Ditto：设备数字孪生框架

**[Eclipse Ditto](https://github.com/eclipse-ditto/ditto)**：开源物联网数字孪生中间件，面向设备对象表示、状态管理、连接集成及访问控制。

![Eclipse Ditto 设备数字表示的概念结构](assets/06-digital-twin-and-simulation/ditto-thing-model.svg)

*原创概念示意，替代原聊天的项目标志；官方标志与项目资料见上述链接。*

Eclipse Ditto 提供了一种具有代表性的设备数字孪生数据模型。

| 概念 | 作用 |
|---|---|
| Thing | 表示一个数字化对象 |
| Attributes | 保存对象的相对静态信息 |
| Features | 组织对象不同功能方面的动态数据 |
| Properties | 保存功能相关状态 |
| Desired Properties | 保存目标状态 |
| Policy | 管理对象的访问权限 |
| Connectivity | 连接外部消息系统 |

以下是一个简化的 Ditto Thing 表示示例。

```json
{
  "thingId": "factory:conveyor-001",
  "attributes": {
    "manufacturer": "Generic",
    "category": "conveyor"
  },
  "features": {
    "transport": {
      "properties": {
        "running": true,
        "speed": 0.3
      },
      "desiredProperties": {
        "speed": 0.4
      }
    }
  }
}
```

Ditto 能够持久化和查询这些属性，但目标状态与实际设备状态之间的协调逻辑仍需要应用或设备端实现。参见 [Ditto Data Model Overview](https://eclipse.dev/ditto/basic-overview.html) 和 [Features](https://eclipse.dev/ditto/basic-feature.html)。

它主要解决设备数字化表示及状态管理问题，并不是三维工业仿真引擎。

## 6. 工业仿真的基本原理

### 6.1 什么是工业仿真

工业仿真（Industrial Simulation）通过计算模型模拟工业设备、物理过程或生产系统在给定条件下的运行行为。

其核心价值是在不直接影响实际生产的情况下，分析系统行为、评估方案并发现潜在问题。

例如，可以通过仿真分析增加一台设备是否能够提高产量、调整生产节拍是否会造成物料积压，以及机器人与设备之间是否存在空间干涉。

### 6.2 工业仿真的主要类型

| 仿真类型 | 核心对象 | 典型应用 |
|---|---|---|
| 离散事件仿真（DES） | 随事件发生而变化的系统状态 | 生产节拍、物流、排队 |
| 运动学仿真 | 位置、姿态与关节运动 | 机器人可达性、轨迹分析 |
| 动力学仿真 | 力、质量、惯量及运动 | 刚体碰撞、机械运动 |
| 连续系统仿真 | 随时间连续变化的状态变量 | 温度、压力、流体 |
| 基于主体的仿真（ABM） | 具有独立行为规则的主体 | AGV 协作、群体行为 |
| 混合仿真 | 多种模型与运行机制 | 复杂制造系统 |

不同仿真类型可以同时存在于一个数字孪生系统中。

例如，使用刚体动力学计算机器人抓取过程，使用离散事件仿真评估生产线整体吞吐量。

### 6.3 离散事件仿真

离散事件仿真（Discrete Event Simulation，DES）通过一系列在特定时刻发生的事件推动系统状态变化。

例如，一个工件在生产线中经历到达、等待、加工开始、加工完成和运输等事件。

![多个工件共享加工设备时的事件与等待关系示意，假定运输阶段可以并行执行](assets/06-digital-twin-and-simulation/discrete-event-timeline.svg)

离散事件仿真通常由以下机制组成。

| 组成 | 功能 |
|---|---|
| Entity | 工件、订单、车辆等流动对象 |
| Resource | 机床、机器人、人员等有限资源 |
| Queue | 等待使用资源的对象集合 |
| Event | 到达、加工完成、故障等事件 |
| Simulation Clock | 记录当前仿真时间 |
| Event Scheduler | 维护并调度未来事件 |

与固定时间步长的物理仿真不同，离散事件仿真的时钟通常可以直接跳转到下一个事件发生的时刻，因此特别适合生产流程和物流系统分析。

### 6.4 SimPy 离散事件仿真示例

SimPy 是基于 Python 的离散事件仿真框架，可以使用生成器描述仿真过程，并通过资源对象表示有限容量的设备或服务。参见 [SimPy 官方文档](https://simpy.readthedocs.io/)。

假设生产线包含两个串联工位：

- 工位 A 加工时间为 12 秒。
- 工位 B 加工时间为 15 秒。
- 10 个工件同时进入系统，工位之间具有充足的缓冲容量。

```python
import simpy


def process(env, machine_a, machine_b, completed):
    with machine_a.request() as request:
        yield request
        yield env.timeout(12)

    with machine_b.request() as request:
        yield request
        yield env.timeout(15)

    completed.append(env.now)


env = simpy.Environment()

machine_a = simpy.Resource(env, capacity=1)
machine_b = simpy.Resource(env, capacity=1)

completed = []

for _ in range(10):
    env.process(
        process(env, machine_a, machine_b, completed)
    )

env.run()

print("完成数量:", len(completed))
print("总完工时间:", env.now)
```

在上述理想化条件下，可以通过解析计算得到总完工时间为 162 秒。工位 B 的加工时间更长，因此是该系统的瓶颈。

对于具有两个串联工位、确定加工时间、无限中间缓冲且所有工件在初始时刻可用的系统，总完工时间为：

$$
T(N)=t_A+t_B+(N-1)\max(t_A,t_B)
$$

其中，$N$ 为工件数量，$t_A$ 和 $t_B$ 分别为两个工位的加工时间。

![双工位产线仿真：默认参数及计算结果](assets/06-digital-twin-and-simulation/two-station-simulation.svg)

*原交互示例的静态版本。调整工位加工时间和工件数量时，可以根据上式重新计算总完工时间与批次平均小时产出。*

| 工位 A 加工时间 | 工位 B 加工时间 | 工件数量 | 总完工时间 | 批次平均小时产出 | 瓶颈工位 |
|---:|---:|---:|---:|---:|---|
| 12 s | 15 s | 10 | 162 s | 222.2 件/小时 | B |

当两个工位的加工时间相同时，两者加工能力相同。否则，加工时间较长的工位限制了系统的长期生产能力，优先改善瓶颈工位通常更有效。批次平均小时产出可由 $3600N/T(N)$ 计算。

该示例中的批次平均小时产出包含启动阶段的影响，不等同于长期稳态吞吐率。真实工业仿真还需要考虑随机加工时间、设备故障、有限缓冲区、运输延迟和资源竞争。

### 6.5 物理仿真与仿真时间步

物理仿真通常通过数值计算，在时间推进过程中不断更新对象的位置、速度、受力及碰撞状态。

系统状态更新可以抽象为：

$$
\mathbf{x}_{k+1}
=
f_{\Delta t}(\mathbf{x}_k,\mathbf{u}_k)
$$

其中：

- $\mathbf{x}_k$：当前系统状态。
- $\mathbf{u}_k$：当前控制输入。
- $\Delta t$：仿真时间步长。
- $f_{\Delta t}$：物理引擎的状态更新过程。

例如，当仿真频率为 120 Hz 时，固定仿真时间步长为：

$$
\Delta t=\frac{1}{120}\text{ s}
$$

物理仿真频率与画面渲染频率是两个独立的概念。

![固定物理时间步与画面渲染节奏的理想化对比](assets/06-digital-twin-and-simulation/physics-and-render-timestep.svg)

在上述示例中，平均每两次物理更新可以对应一次画面渲染。实际系统中的渲染频率可能波动，物理引擎也可能采用子步长、自适应步长或插值机制。

仿真计算应尽量与渲染逻辑分离，以支持无界面仿真、加速仿真、后台任务及批量实验。

### 6.6 仿真时钟与真实时钟

| 时间类型 | 含义 |
|---|---|
| Wall Clock | 真实世界经过的时间 |
| Simulation Clock | 仿真系统内部经过的时间 |
| Event Time | 某个事件实际发生的时间 |
| Render Time | 界面渲染对应的时间 |

如果仿真系统在 10 秒真实时间内模拟了 100 秒生产过程，则实时因子为：

$$
RTF=\frac{T_{\mathrm{simulation}}}
{T_{\mathrm{wall}}}=10
$$

仿真可以比真实时间更快，也可以更慢。

对于工业决策分析，加速仿真有助于快速评估多个生产方案；对于实时设备交互和虚拟调试，则可能需要仿真时间与外部控制系统保持适当同步。

### 6.7 联合仿真与 FMI

复杂工业系统通常涉及机械、电气、热力学、控制和生产流程等多个领域，不一定能够通过单一仿真引擎完整描述。

联合仿真（Co-Simulation）通过连接多个仿真模型，使不同模型在约定的通信时刻交换输入输出数据。

![FMI 联合仿真协调器与多个领域模型](assets/06-digital-twin-and-simulation/fmi-co-simulation.svg)

FMI（Functional Mock-up Interface）是一种用于动态模型交换及仿真集成的开放标准，其模型交付单元称为 FMU（Functional Mock-up Unit）。

FMI 3.0 定义了三类主要接口。

| 接口类型 | 特点 |
|---|---|
| Model Exchange | 由外部仿真环境负责数值积分 |
| Co-Simulation | FMU 通常具有自身的求解机制 |
| Scheduled Execution | 外部调度器触发模型分区执行 |

FMI 提供模型交互接口，但并不规定完整的联合仿真协调算法。参见 [FMI 3.0 规范](https://fmi-standard.org/docs/3.0/)。

AI 全栈开发工程师主要需要了解如何调用这些模型服务、组织仿真输入输出，以及管理仿真任务及结果。

## 7. 工业数字孪生系统架构

### 7.1 总体架构

工业数字孪生系统通常涉及三维前端、业务后端、资产管理、仿真引擎及工业数据接入等多个部分。

![面向 AI 全栈开发的工业数字孪生参考架构](assets/06-digital-twin-and-simulation/industrial-twin-architecture.svg)

*跨越物理系统边界的写操作需要独立安全控制。*

上述架构中的功能模块不一定都需要独立部署。早期系统可以采用模块化单体架构，随着仿真计算量、数据接入规模及部署要求增长，再将计算密集型服务独立拆分。

### 7.2 前端渲染与仿真引擎的职责划分

| 组件 | 核心职责 |
|---|---|
| React | UI、交互面板、项目管理 |
| Three.js | 三维场景渲染及对象交互 |
| Zustand | 前端场景与交互状态组织 |
| 物理引擎 | 碰撞检测、刚体动力学 |
| 仿真运行时 | 行为执行、时钟、任务与事件 |
| 后端服务 | 持久化、权限、计算任务管理 |

Three.js 是三维渲染库，而不是完整的工业仿真引擎。

它可以显示工业设备模型、处理相机与对象交互，但不能仅凭三维动画证明设备之间符合物理或工艺约束。

### 7.3 场景定义与仿真运行状态分离

工业仿真软件中，场景定义（Scene Definition）与仿真运行状态（Simulation Runtime State）应当明确分离。

![同一场景定义创建独立仿真实验](assets/06-digital-twin-and-simulation/scene-definition-runtime.svg)

这样可以基于同一生产场景运行多个实验，而不会因为某一次仿真的临时状态变化破坏原始模型。

场景定义需要版本管理，仿真运行则需要记录对应的场景版本、参数、仿真引擎版本、输入数据快照及随机种子。

### 7.4 仿真任务服务化

对于耗时较长的工业仿真，可以采用异步任务接口。

```http
POST /api/simulation-jobs
```

请求示例：

```json
{
  "scene_id": "production-line-001",
  "scene_version": 3,
  "duration_seconds": 3600,
  "random_seed": 42,
  "parameters": {
    "conveyor_speed_mps": 0.4,
    "processing_time_seconds": 15
  }
}
```

服务接受任务后返回任务标识，而不是阻塞 HTTP 请求等待整个仿真结束。

| API | 功能 |
|---|---|
| `POST /simulation-jobs` | 创建仿真任务 |
| `GET /simulation-jobs/{id}` | 查询任务状态 |
| `GET /simulation-jobs/{id}/events` | 订阅运行事件 |
| `GET /simulation-jobs/{id}/results` | 获取仿真结果 |
| `POST /simulation-jobs/{id}/cancel` | 请求取消任务 |

具体后台任务、可靠执行及流式事件机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md) 和 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 7.5 Open Industry Project 开源案例

![OIP 工业仿真编辑器与产线场景的概念示意](assets/06-digital-twin-and-simulation/oip-simulation-concept.svg)

*原创概念示意，替代原聊天中的两张外部检索图片，不是实际软件截图。实际界面及项目图片见 [Open Industry Project 官方仓库](https://github.com/Open-Industry-Project/Open-Industry-Project)。*

[Open Industry Project（OIP）](https://github.com/Open-Industry-Project/Open-Industry-Project) 是一个开源工业自动化仿真项目，其当前维护版本采用 TypeScript、Three.js 和 Jolt Physics 等技术，支持浏览器及桌面应用。

该项目对于 AI 全栈开发工程师具有较强的参考价值，因为它将工业资产管理、三维场景编辑、设备行为、物理仿真和 PLC 控制逻辑组织在同一软件系统中。

| 功能 | 学习价值 |
|---|---|
| 工业设备库 | 可复用工业资产组织 |
| 场景编辑 | 设备布局与空间关系 |
| Part SDK | 参数化资产及自定义行为 |
| Snapping | 设备之间的自动连接 |
| Jolt Physics | 物理仿真运行 |
| 内置 PLC | 工业控制逻辑 |
| Project Tests | 控制逻辑的回归验证 |
| MCP Tools | 仿真软件与 AI Agent 集成 |

项目文档还介绍了可移植的仿真核心、浏览器与桌面宿主，以及场景、控制程序和测试用例的项目化管理。当前 README 明确说明，部分外部 PLC 连接能力和 Agent MCP 工具需要桌面版本，且项目仍处于早期开发阶段。参见 [OIP README](https://github.com/Open-Industry-Project/Open-Industry-Project) 和 [技术文档](https://github.com/Open-Industry-Project/Open-Industry-Project/tree/main/docs)。

值得重点研究的不是如何复制其全部功能，而是理解以下架构设计：资产定义与实例分离、场景与运行状态分离、可复用行为抽象、设备连接机制、仿真时钟及面向 Agent 的操作工具。

## 8. 数字孪生自动构建与 AI Agent

### 8.1 传统数字孪生构建的局限

传统数字孪生构建往往需要人工执行设备建模、资产检索、场景搭建、参数配置、控制程序编写和仿真测试。

对于复杂生产系统，这些工作具有较高的时间成本，并且需要同时具备软件开发、机械设计、工业自动化及工艺流程知识。

生成式 AI 可以将自然语言、参考图像、工程文档及结构化需求转换为机器可处理的建模任务，通过 Agent 调用资产库、建模工具和仿真引擎，辅助完成数字孪生的自动构建。

### 8.2 数字孪生自动构建的三个层级

![数字孪生自动构建的三个层级：资产检索、资产生成、系统构建](assets/06-digital-twin-and-simulation/automatic-construction-levels.svg)

| 层级 | 英文 | 职责 |
|---|---|---|
| 第一层：资产检索 | Asset Retrieval | 根据文本、图像及结构化条件，从已有资产库中获取满足要求的设备模型。 |
| 第二层：资产生成 | Asset Generation | 对缺失资产进行参数化建模、几何生成、行为配置及接口定义。 |
| 第三层：系统构建 | System Construction | 组织设备布局、连接拓扑、工艺流程及控制关系，形成可执行工业系统。 |

三个层级不是必须依次完整执行的固定流水线。例如，如果资产库中已经存在满足需求的设备，就可以直接复用，而不需要重新生成。

资产生成涉及的程序化 CAD 和 AI 工业设计技术，将由后续独立专题进一步介绍。

### 8.3 自然语言驱动的数字孪生构建

假设用户提出以下需求：

> 构建一条自动扫码分拣产线。工件由传送带输入，经过扫码器识别后，根据产品类别进入不同的输出路径。

Agent 需要将自然语言需求转换为结构化任务，明确设备、功能、连接关系和执行约束，再通过工具完成场景构建。

![自然语言驱动的数字孪生构建与验证流程](assets/06-digital-twin-and-simulation/language-driven-construction.svg)

大语言模型主要承担需求理解、任务分解、语义匹配及决策组织等职责，而确定性的工程计算应当交给专门的工具。

### 8.4 面向 Agent 的数字孪生工具体系

为了使 Agent 能够操作数字孪生软件，需要将软件能力封装成具有明确输入输出契约的工具。

| 工具名称（示例） | 功能 |
|---|---|
| `search_assets` | 检索设备资产 |
| `get_asset_details` | 获取资产参数与接口 |
| `create_instance` | 创建资产实例 |
| `set_transform` | 设置设备位姿 |
| `connect_interfaces` | 建立设备连接关系 |
| `configure_behavior` | 配置设备功能参数 |
| `validate_scene` | 检查场景约束 |
| `run_simulation` | 执行仿真 |
| `get_simulation_results` | 获取仿真结果 |
| `get_device_state` | 查询实际设备状态 |

下面是一个简化的设备连接工具定义示例。

```json
{
  "name": "connect_interfaces",
  "description": "连接两个虚拟设备的兼容接口",
  "parameters": {
    "type": "object",
    "properties": {
      "source_instance": {
        "type": "string"
      },
      "source_interface": {
        "type": "string"
      },
      "target_instance": {
        "type": "string"
      },
      "target_interface": {
        "type": "string"
      }
    },
    "required": [
      "source_instance",
      "source_interface",
      "target_instance",
      "target_interface"
    ]
  }
}
```

工具内部负责检查对象是否存在、接口是否兼容、连接是否违反空间约束，以及是否需要自动计算设备位姿。

Agent 不应该仅通过语言模型直接猜测复杂设备的精确空间位置。语言模型可以确定需要连接哪些设备，但具体变换计算应由几何工具完成。

相关工具设计与 MCP 集成机制参见 [AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md) 和 [AG-08《Model Context Protocol》](../07-agent/08-mcp.md)。

### 8.5 工业数字孪生与多智能体系统

复杂的数字孪生构建任务可以由多个专业智能体协同完成，也可以由一个主 Agent 调用多个确定性工具完成。

![工业数字孪生构建的多智能体分工与共享状态](assets/06-digital-twin-and-simulation/multi-agent-construction.svg)

是否采用多智能体架构，取决于任务复杂度、专业知识边界及协作成本。

对于简单场景，一个 Agent 加上可靠的工具通常已经足够。只有当任务具有明确的专业分工、独立上下文或复杂并行需求时，多智能体系统才可能具有明显优势。

### 8.6 数字孪生作为 Agent 的交互环境

数字孪生不仅可以作为 Agent 的生成目标，还可以作为 Agent 执行任务和验证决策的环境。

传统工业 Agent 主要通过查询数据库、检索文档及调用算法获得信息。接入数字孪生后，Agent 可以进一步分析设备空间关系、模拟设备行为及比较不同生产方案。

![Agent 与数字孪生环境之间的观察、动作与验证闭环](assets/06-digital-twin-and-simulation/agent-twin-interaction.svg)

例如，Agent 接到提高生产效率的任务后，可以先查询真实产线的当前状态，然后创建独立的仿真实验，调整虚拟设备参数，比较多个方案的生产指标，最终输出带有仿真证据的建议。

这种工作模式通常称为 What-if Analysis，即假设情景分析。

## 9. 仿真验证、虚拟调试与安全边界

### 9.1 数字孪生模型验证

数字孪生的自动构建结果不能仅根据语言模型的输出质量进行判断，而应当根据实际工程约束验证。

| 验证维度 | 典型检查内容 |
|---|---|
| 几何验证 | 尺寸、位姿、干涉与空间布局 |
| 拓扑验证 | 物料路径是否连通 |
| 功能验证 | 设备是否具备要求的功能 |
| 运动验证 | 关节限位、可达性及轨迹 |
| 工艺验证 | 工序顺序与资源约束 |
| 控制验证 | 信号响应、互锁及状态转换 |
| 任务验证 | 是否实际完成生产任务 |
| 性能验证 | 产量、节拍、利用率、等待时间 |

对于一个自动生成的机器人上下料单元，即使场景中存在机器人、机床和传送带，也不能证明该场景有效。系统还需要验证机器人是否能够到达上下料位置、工件是否能够正确放置，以及机床与机器人之间的控制流程是否合理。

### 9.2 仿真验证与模型有效性

仿真领域经常使用 Verification 与 Validation 两个概念。

| 概念 | 核心问题 |
|---|---|
| Verification | 是否正确实现了所设计的模型？ |
| Validation | 模型是否能够满足目标用途对真实系统表示的要求？ |
| Calibration | 如何利用观测数据校准模型参数？ |

假设数字孪生预测某条产线的每小时产量为 100 件，而实际观测为 85 件。

可以使用平均绝对误差（MAE）衡量预测结果与观测数据之间的偏差：

$$
MAE=
\frac{1}{n}
\sum_{i=1}^{n}
\left|\hat{y}_i-y_i\right|
$$

但统计误差只是模型有效性评价的一部分，还需要考虑工况覆盖、输入数据质量、模型假设和不确定性。

### 9.3 虚拟调试（Virtual Commissioning）

虚拟调试通过数字化设备与仿真环境，在实际设备安装或正式运行之前验证工业控制程序和设备协同逻辑。

![软件在环（SIL）与硬件在环（HIL）虚拟调试对比](assets/06-digital-twin-and-simulation/sil-hil.svg)

| 类型 | 控制器 | 被控对象 | 特点 |
|---|---|---|---|
| 软件在环（SIL） | 虚拟 PLC / 控制程序 | 虚拟工业设备 | 控制逻辑与被控对象均在软件环境中运行。 |
| 硬件在环（HIL） | 真实 PLC / 控制器 | 虚拟工业设备 | 使用实际控制硬件与仿真对象交换信号。 |

虚拟调试能够提前发现部分控制逻辑错误、任务顺序问题、设备连接问题和异常状态处理缺陷，但不能完全替代真实设备的调试和功能安全验证。

### 9.4 数字孪生与真实设备的安全隔离

数字孪生与 Agent 集成时，必须严格区分仿真操作、业务操作和真实设备控制操作。

| 操作 | 建议策略 |
|---|---|
| 查询设备状态 | 按权限开放 |
| 检索工业资产 | 按权限开放 |
| 修改虚拟场景 | 在隔离环境中执行 |
| 运行仿真实验 | 在资源配额内执行 |
| 生成生产优化建议 | 附带证据与约束条件 |
| 修改真实生产参数 | 审批及独立规则验证 |
| 控制真实设备 | 通过受控的工业执行系统 |
| 修改安全保护机制 | 不向通用 Agent 开放 |

Agent 可以负责提出方案和调用经过授权的工具，但不能替代工业控制器、安全 PLC 或现场保护机制。

具体安全治理机制参见 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 10. 数字孪生标准与技术选型

### 10.1 常见标准与技术规范

| 标准或规范 | 核心职责 |
|---|---|
| ISO 23247 | 制造业数字孪生框架 |
| AAS | 工业资产的标准化数字表示 |
| OPC UA | 工业信息建模及通信 |
| FMI / FMU | 动态模型交换与仿真集成 |
| STEP | 工程产品数据交换 |
| glTF | 运行时三维资产交换 |
| OpenUSD | 复杂三维场景描述与组合 |
| IEC 61131-3 | 可编程控制器编程语言 |

其中，AAS（Asset Administration Shell，资产管理壳）通过资产管理壳及子模型组织工业资产的信息，为不同企业和软件系统之间的资产信息交换提供标准化基础。参见 [IDTA AAS Specifications](https://industrialdigitaltwin.org/en/content-hub/aasspecifications)。

AAS、Eclipse Ditto、OpenUSD 和 FMI 分别侧重不同的问题，不能简单地将它们视为相互替代的数字孪生框架。

### 10.2 推荐开源项目

![六种数字孪生相关开源项目的能力定位](assets/06-digital-twin-and-simulation/open-source-projects.svg)

*原创能力示意，替代原聊天中的六张外部检索项目配图；软件实际界面与图片可在对应官方项目页面查看。*

| 开源项目 | 定位与学习价值 |
|---|---|
| [Eclipse Ditto](https://github.com/eclipse-ditto/ditto) | 物联网设备数字表示、状态管理与访问控制。适合学习非几何型数字孪生后端架构。 |
| [Open Industry Project](https://github.com/Open-Industry-Project/Open-Industry-Project) | 浏览器端工业自动化仿真。适合学习工业资产、场景组织、行为建模和控制系统集成。 |
| [Eclipse BaSyx](https://github.com/eclipse-basyx) | 面向 AAS 的工业数字化基础设施，适合研究工业资产语义模型与互操作性。 |
| [SimPy](https://simpy.readthedocs.io/) | Python 离散事件仿真框架，适合生产流程、资源竞争和物流仿真。 |
| [NVIDIA Isaac Sim](https://github.com/isaac-sim/IsaacSim) | 开源机器人仿真框架，部分底层依赖具有独立许可。适合机器人仿真、传感器模拟与虚拟环境建设。 |
| [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD) | 三维场景描述与组合技术，适合复杂资产复用、分层编辑与大型场景组织。 |

### 10.3 工业数字孪生推荐技术栈

| 知识领域 | 技术 |
|---|---|
| 前端开发 | React、TypeScript |
| 三维渲染 | Three.js、glTF / GLB |
| 业务后端 | Python、FastAPI、Pydantic |
| 资产管理 | PostgreSQL、pgvector、对象存储 |
| 实时数据 | MQTT、OPC UA、WebSocket |
| 仿真计算 | SimPy、Jolt Physics、MuJoCo（按需） |
| 智能体 | LangGraph、MCP、LLM API |
| 工程部署 | Docker、Redis、任务队列 |

对于不同应用需求，不需要同时引入全部技术。

| 应用目标 | 优先技术 |
|---|---|
| 设备实时监控 | MQTT、状态管理、Web 可视化 |
| 三维设备管理 | Three.js、GLB、资产数据库 |
| 生产效率分析 | SimPy、工业业务数据 |
| 机器人运动仿真 | 物理引擎、机器人模型 |
| 自动化产线构建 | 资产库、场景建模、Agent |
| 工业 AI Copilot | RAG、Agent、数字孪生工具 |
| 工业资产互操作 | AAS、标准化数据模型 |

## 11. 常见工程问题与概念辨析

| 问题 | 核心结论 |
|---|---|
| 数字孪生必须包含三维模型吗？ | 不必须，取决于应用需求。 |
| 三维可视化就是数字孪生吗？ | 不完全是，还需要考虑对象语义、运行状态及物理关联。 |
| 仿真系统就是数字孪生吗？ | 不一定，独立仿真模型可以不连接实际物理系统。 |
| 数字孪生必须实时同步吗？ | 同步频率应当满足目标任务的时效性要求。 |
| Three.js 能否独立实现工业仿真？ | 它主要提供渲染能力，还需要行为逻辑和相应仿真计算机制。 |
| GLB 能否表示完整工业资产？ | 可以作为几何资源，但通常需要额外的行为和工程语义定义。 |
| 场景图能否替代工艺流程图？ | 不能，两者描述的关系不同。 |
| 仿真结果是否等同于真实生产结果？ | 不等同，需要模型校准和有效性验证。 |
| LLM 能否替代工业仿真引擎？ | 不适合作为可靠的确定性工程求解器。 |
| Agent 能否直接控制真实设备？ | 应通过独立授权、规则验证及受控执行系统。 |
| Ditto 与 OIP 有什么区别？ | 前者侧重设备数字表示与状态管理，后者侧重三维工业自动化仿真。 |
| 数字孪生是否必须采用多智能体架构？ | 不必须，根据任务复杂度及专业分工选择。 |

## 12. 知识自检

- [ ] 能够解释数字孪生、数字模型、数字影子与工业仿真的区别
- [ ] 理解 ISO 23247 制造业数字孪生框架的基本职责
- [ ] 能够设计数字孪生资产的五维数据结构
- [ ] 理解资产定义、资产实例与实际物理设备之间的关系
- [ ] 理解场景图、局部坐标系、设备接口及连接拓扑
- [ ] 能够区分实际状态、目标状态与仿真状态
- [ ] 理解工业数据接入及数字孪生状态同步机制
- [ ] 理解离散事件仿真、运动学仿真及动力学仿真的区别
- [ ] 理解仿真时间步、仿真时钟及联合仿真机制
- [ ] 能够设计工业数字孪生的前后端系统架构
- [ ] 能够将资产检索、场景构建及仿真能力封装为 Agent 工具
- [ ] 理解数字孪生模型验证、虚拟调试及工业安全边界
- [ ] 能够解释 Eclipse Ditto、OIP、SimPy 与 OpenUSD 的适用场景

本篇的核心是理解数字孪生如何将工业对象、几何结构、运行状态、设备行为、仿真模型和 AI 应用组织成一个统一的工程系统。

对于 AI 全栈开发工程师，不必独立实现物理引擎或 CAD 内核，但应当能够将现有工业软件、仿真工具和数字孪生能力封装为可管理、可调用、可验证的软件服务，并进一步与 Agent 系统集成。

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [ISO 23247-1:2021](https://www.iso.org/standard/75066.html) | 制造业数字孪生基本原则 |
| [NIST：Use Case Scenarios for Digital Twin Implementation Based on ISO 23247](https://doi.org/10.6028/NIST.AMS.400-2) | 数字孪生实施案例 |
| [NIST：Digital Twins for Advanced Manufacturing](https://www.nist.gov/programs-projects/digital-twins-advanced-manufacturing) | 制造业数字孪生研究与标准 |
| [Eclipse Ditto Documentation](https://eclipse.dev/ditto/) | 设备数字孪生及状态管理 |
| [Eclipse Ditto Data Model](https://eclipse.dev/ditto/basic-overview.html) | Thing、Feature 与 Policy |
| [Open Industry Project](https://github.com/Open-Industry-Project/Open-Industry-Project) | 工业自动化仿真 |
| [OIP Architecture](https://github.com/Open-Industry-Project/Open-Industry-Project/blob/main/docs/architecture.md) | 工业仿真软件架构 |
| [OIP Technical Documentation](https://github.com/Open-Industry-Project/Open-Industry-Project/tree/main/docs) | 资产、场景、控制与 Agent 集成 |
| [IDTA AAS Specifications](https://industrialdigitaltwin.org/en/content-hub/aasspecifications) | 工业资产管理壳规范 |
| [Khronos glTF](https://www.khronos.org/gltf/) | 三维资产运行时交换格式 |
| [OpenUSD Documentation](https://openusd.org/release/intro.html) | 三维场景描述与组合 |
| [SimPy Documentation](https://simpy.readthedocs.io/) | 离散事件仿真 |
| [FMI Standard](https://fmi-standard.org/) | 动态模型交换与联合仿真 |
