---
doc_id: IND-01
read_date: null
is_read: false
mastery: null
---

# IND-01 工业业务系统与数据体系

- **教程 ID：** IND-01
- **所属模块：** 10. 智能制造与工业 AI
- **学习优先级：** P1（进阶）
- **前置知识：** [CS-03《计算机网络》](../01-foundations/03-computer-networks.md)、[DB-01《关系数据建模》](../02-data/01-relational-data-modeling.md)、[DB-02《SQL 查询与数据操作》](../02-data/02-sql-and-data-operations.md)
- **参考资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. 工业信息化体系概述

工业 AI 应用与通用 AI 应用的重要区别，在于其服务对象不仅包括用户和数字化信息，还包括真实的工业设备、生产过程、工艺流程和制造业务。

例如，一个制造业 AI Agent 需要查询生产订单、分析设备运行状态、追溯产品质量问题、调用故障诊断算法，并根据实际生产约束提供决策建议。这些能力都建立在工业业务系统和工业数据体系之上。

因此，工业 AI 全栈开发工程师首先需要理解工业企业现有的软件系统、业务流程、数据来源及系统集成机制，而不是直接从大语言模型和 Agent 开始构建应用。

### 1.1 IT 与 OT

工业企业的信息化体系通常涉及 IT 和 OT 两个领域。

IT（Information Technology，信息技术）主要负责企业信息处理、业务管理和软件服务；OT（Operational Technology，运营技术）主要负责物理设备及生产过程的监测与控制。

| 对比维度 | IT | OT |
|---|---|---|
| 管理对象 | 信息、业务流程 | 设备、物理生产过程 |
| 典型系统 | ERP、数据库、Web 应用 | PLC、DCS、SCADA |
| 核心目标 | 业务效率、信息处理 | 安全、稳定、可靠生产 |
| 实时性 | 取决于业务需求 | 部分场景要求确定性实时响应 |
| 软件更新 | 相对灵活 | 通常需要严格验证 |
| 故障影响 | 业务中断、数据丢失 | 停产、设备损坏、人员安全风险 |

工业 AI 应用通常部署于 IT 侧或经过隔离的边缘计算环境，通过受控接口访问 OT 数据，而不直接承担设备的实时控制任务。参见 [NIST SP 800-82 Rev. 3](https://csrc.nist.gov/pubs/sp/800/82/r3/final)。

### 1.2 ISA-95 工业功能分层

ISA-95（对应 IEC 62264 系列标准）是一套描述企业业务管理与制造控制之间关系的标准体系，为工业软件系统的职责划分、信息建模及系统集成提供参考。

![工业信息化功能分层](assets/01-industrial-systems-and-data/01-isa95-levels.svg)

*基于 ISA-95 的典型系统映射*

ISA-95 尤其关注 Level 3 制造运营管理与 Level 4 企业业务管理之间的信息交换。它描述的是功能和活动层次，而不是严格的软件部署拓扑或网络安全分区。实际工业软件可能跨越多个功能层次，数据也不一定逐层传递。参见 [ISA-95 系列标准](https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard)。

### 1.3 工业软件的主要类别

从制造企业的业务活动出发，可以将工业软件进一步划分为研发设计、经营管理、生产运营、自动化控制和数据基础设施等类别。

| 软件类别 | 典型系统 | 核心职责 |
|---|---|---|
| 研发设计 | CAD、CAE、CAM、PLM | 产品设计、工程分析、工艺设计 |
| 经营管理 | ERP、SCM、CRM | 企业资源、供应链、客户管理 |
| 生产运营 | MES、APS、WMS、QMS | 生产执行、排程、库存、质量 |
| 设备维护 | EAM、CMMS | 资产管理、设备维护 |
| 自动化控制 | PLC、DCS、CNC | 设备与生产过程控制 |
| 生产监控 | SCADA、HMI | 状态监控、报警、过程可视化 |
| 数据基础设施 | IIoT 平台、Historian | 设备接入、数据采集、历史存储 |

工业 AI 并不是独立于这些软件系统存在的新体系，而是通过数据、知识、算法和智能体增强现有工业软件的分析、交互及决策能力。

## 2. 核心工业业务系统

### 2.1 ERP：企业资源计划

ERP（Enterprise Resource Planning，企业资源计划）主要负责企业经营活动与资源管理，将销售、采购、库存、生产计划、财务等业务统一组织起来。

ERP 的核心数据对象包括：

| 数据对象 | 主要内容 |
|---|---|
| 销售订单 | 客户、产品、数量、交付日期 |
| 生产订单 | 产品、计划数量、计划完成时间 |
| 采购订单 | 供应商、采购物料、采购数量 |
| 物料主数据 | 物料编码、名称、规格 |
| BOM | 产品组成及所需物料数量 |
| 库存记录 | 仓库、物料、库存数量 |
| 成本记录 | 材料成本、人工成本、制造成本 |

其中，BOM（Bill of Materials，物料清单）用于描述产品及其组成物料之间的结构关系。

![BOM 产品结构示例](assets/01-industrial-systems-and-data/13-bom-product-structure.svg)

*多级 BOM 描述产品、子装配体及零部件之间的数量关系。*

ERP 主要解决企业需要生产什么、何时生产、需要多少资源以及生产成本如何管理等问题。

与 ERP 密切相关的还有 MRP（Material Requirements Planning，物料需求计划），它根据生产需求、BOM、现有库存、在途物料及采购或生产提前期计算物料需求。

### 2.2 MES：制造执行系统

MES（Manufacturing Execution System，制造执行系统）主要负责生产任务的执行、跟踪和管理，是连接企业生产计划与现场生产过程的重要系统。

MES 通常包括以下业务功能：

- 生产工单、工序与任务管理；
- 生产资源分配与工位管理；
- 生产进度跟踪与报工；
- 物料领用、消耗与流转记录；
- 质量检测与产品追溯；
- 设备状态及生产效率统计。

ERP 与 MES 的主要区别在于计划管理和实际执行。

| 对比维度 | ERP | MES |
|---|---|---|
| 管理范围 | 企业 | 工厂、车间 |
| 关注对象 | 订单、资源、成本 | 工序、设备、生产任务 |
| 数量管理 | 计划生产数量 | 实际生产数量 |
| 时间管理 | 计划开始与完成时间 | 实际开始与完成时间 |
| 物料管理 | 采购、库存、需求计划 | 领用、消耗、生产追溯 |
| 典型问题 | 应该生产什么？ | 当前生产得怎么样？ |

MOM（Manufacturing Operations Management，制造运营管理）是比 MES 更广泛的概念，通常涵盖生产、质量、库存和维护等制造运营活动。MES 是实现其中相关能力的重要软件系统。

### 2.3 PLC：可编程逻辑控制器

PLC（Programmable Logic Controller，可编程逻辑控制器）是一种面向工业自动化控制的计算设备，主要负责采集输入信号、执行控制逻辑并更新输出状态。

![典型 PLC 控制闭环的简化示意](assets/01-industrial-systems-and-data/02-plc-control-loop.svg)

典型 PLC 可以采用周期扫描机制执行控制程序，也可能支持周期任务、事件触发任务等执行方式。

对于 AI 应用开发工程师，重点不是掌握梯形图、结构化文本等 PLC 编程语言，而是理解 PLC 中的设备状态、传感器变量、报警信息和生产计数如何通过工业通信接口被上层应用访问。

### 2.4 SCADA 与 HMI

SCADA（Supervisory Control and Data Acquisition，监控与数据采集系统）负责生产过程监控、数据采集、报警管理、历史趋势展示及监督控制。

HMI（Human-Machine Interface，人机界面）主要负责操作人员与设备或控制系统之间的交互。

[界面参考：FUXA 官方项目及截图](https://github.com/frangoteam/FUXA)

*以开源 Web SCADA 软件 FUXA 为例，工业监控界面通常包含设备状态、工艺流程图、实时变量、报警与历史趋势。*

SCADA 与 PLC 的区别是，PLC 主要执行设备控制逻辑，而 SCADA 主要监视和管理多个设备或生产过程，并提供上层监督控制能力。

### 2.5 其他重要工业系统

| 系统 | 英文全称 | 主要职责 |
|---|---|---|
| APS | Advanced Planning and Scheduling | 高级计划与生产排程 |
| WMS | Warehouse Management System | 仓储与物料管理 |
| QMS | Quality Management System | 质量检测、不合格品管理 |
| PLM | Product Lifecycle Management | 产品数据、版本与生命周期管理 |
| EAM | Enterprise Asset Management | 企业资产全生命周期管理 |
| CMMS | Computerized Maintenance Management System | 设备维修、保养与工单管理 |
| DCS | Distributed Control System | 分布式过程控制 |
| CNC | Computer Numerical Control | 数控加工控制 |
| Historian | Process Historian | 工业过程历史数据存储与查询 |

不同工业软件的功能边界并不绝对。例如，ERP 可能包含生产执行模块，MES 可能包含质量管理模块，SCADA 也可能集成历史数据库。

因此，在实际开发中，应根据系统的业务功能和数据归属判断其职责，而不是仅根据软件名称判断。

## 3. 制造业务流程与领域数据建模

### 3.1 从产品设计到生产交付

以离散制造企业为例，典型制造业务流程包括产品设计、工艺设计、生产计划、物料准备、生产执行、质量检测和产品交付。

![制造业务流程及产生的数据](assets/01-industrial-systems-and-data/03-manufacturing-workflow.svg)

上述流程是典型的简化模型。实际制造过程还可能存在并行工序、外协加工、返工、报废和动态排程等情况。

对于工业 AI 开发而言，理解每个业务环节产生了哪些数据，以及这些数据如何与上下游业务对象关联，比记住工业软件的全部功能更加重要。

### 3.2 核心制造业务对象

工业领域的数据建模通常围绕产品、物料、工艺、生产资源和生产任务展开。

| 业务对象 | 英文名称 | 含义 |
|---|---|---|
| 产品 | Product | 企业生产的产品类型 |
| 物料 | Material | 原材料、零部件、中间产品 |
| 物料清单 | BOM | 产品组成与物料数量关系 |
| 工艺路线 | Routing | 产品生产所需的工序及其组织关系 |
| 工序 | Operation | 加工、装配、检测等生产环节 |
| 工单 | Work Order | 具有明确目标的生产任务 |
| 工位 | Workstation | 执行生产任务的工作位置或资源 |
| 设备 | Equipment | 实际执行生产操作的物理资产 |
| 批次 | Batch / Lot | 按一定规则归组的产品或物料 |
| 序列号 | Serial Number | 单件产品的唯一标识 |
| 生产执行记录 | Production Run | 具体生产活动及其执行上下文 |

其中，BOM 描述产品由什么组成，Routing 描述产品如何被生产，Work Order 描述需要执行什么生产任务，而 Production Run 描述生产任务实际上是如何执行的。

### 3.3 工业业务对象之间的关系

![离散制造领域关系模型](assets/01-industrial-systems-and-data/04-production-data-relations.svg)

*简化的离散制造领域关系模型，连线表示业务关联，实际基数与关联实体根据具体业务确定。*

其中，生产执行记录是连接生产业务数据与设备运行数据的重要实体。

例如，某批产品的孔径检测结果不合格，需要通过生产执行记录确定其加工设备、加工时间、加工工序及实际使用的工艺版本，再进一步查询对应时间段的设备数据。

仅知道设备在某个时刻的振动值，并不能直接判断其对产品质量的影响。必须将设备运行数据放入具体的生产业务上下文中分析。

### 3.4 开源案例：ERPNext 的制造业务模型

**[ERPNext](https://github.com/frappe/erpnext)**

*开源 ERP 与制造业务管理系统*

涵盖销售、采购、库存、生产计划、工单、质量管理等企业业务功能。

[界面参考：Work Order](https://docs.frappe.io/erpnext/work-order) · [Job Card](https://docs.frappe.io/erpnext/job-card)

ERPNext 提供了一套较为完整的制造业务对象，可以作为学习工业业务建模的具体案例。

| ERPNext 对象 | 业务含义 |
|---|---|
| Item | 产品或物料 |
| Bill of Materials | 物料清单 |
| Routing | 工艺路线模板 |
| Operation | 生产工序 |
| Workstation | 生产工作站 |
| Production Plan | 生产计划 |
| Work Order | 生产工单 |
| Job Card | 工序级生产任务与执行记录 |
| Stock Entry | 库存变动与物料转移 |

在 ERPNext 中，生产计划可以生成 Work Order，Work Order 根据 BOM 和相关工序组织制造任务，Job Card 则记录具体工序在工作站上的实际执行情况，包括完成数量、人员和执行时间等。参见 [Work Order](https://docs.frappe.io/erpnext/work-order)、[Job Card](https://docs.frappe.io/erpnext/job-card)、[Routing](https://docs.frappe.io/erpnext/routing)。

![ERPNext 制造业务任务层次](assets/01-industrial-systems-and-data/14-erpnext-work-orders.svg)

通过研究 ERPNext，可以理解传统制造业务如何被组织为软件中的领域对象、业务状态及关联记录，而不必从零设计完整的 ERP 或 MES。

## 4. 工业通信与数据采集

### 4.1 工业数据采集架构

工业设备通常使用不同的通信协议和数据表示方式。为了避免上层应用直接依赖各种设备接口，需要通过工业网关和数据采集服务进行统一接入。

![工业数据采集架构](assets/01-industrial-systems-and-data/05-industrial-data-pipeline.svg)

工业网关的核心作用，是将异构设备接口转换为统一的上层数据接口，使应用开发人员不必为每种设备重新实现完整的数据访问逻辑。

### 4.2 Modbus

Modbus 是一种广泛应用于工业设备通信的协议，主要通过读取或写入线圈、离散输入及寄存器等数据对象访问设备信息。

| 数据对象 | 数据类型 | 协议访问特性 |
|---|---|---|
| Coil | 布尔值 | 可读写 |
| Discrete Input | 布尔值 | 只读 |
| Input Register | 16 位寄存器 | 只读 |
| Holding Register | 16 位寄存器 | 可读写 |

实际设备支持哪些地址和操作，仍由设备本身及其配置决定。

Modbus 常见的通信形式包括：

- Modbus RTU：通常通过 RS-485 等串行通信链路传输。
- Modbus TCP：通过 TCP/IP 网络传输。

Modbus 主要提供相对基础的数据访问机制，寄存器对应的温度、压力、转速等业务含义，通常需要通过设备说明书和应用侧配置确定。参见 [Modbus Specifications](https://www.modbus.org/modbus-specifications)。

Python 开发中，可以参考 [PyModbus](https://github.com/pymodbus-dev/pymodbus) 实现设备数据接入。

### 4.3 OPC UA

OPC UA（Open Platform Communications Unified Architecture）是一套面向工业系统互操作的通信和信息建模标准。

与主要提供寄存器访问的 Modbus 不同，OPC UA 可以使用具有类型、属性和引用关系的节点描述设备及相关数据，并提供浏览、读取、订阅等服务。

其核心概念包括：

| 概念 | 含义 |
|---|---|
| Server | 提供数据对象及服务 |
| Client | 访问 Server 提供的服务 |
| Address Space | 由节点及其关系构成的地址空间 |
| Node | 地址空间中的节点 |
| NodeId | 节点的标识 |
| Object | 表示设备或其他对象 |
| Variable | 表示可访问的数据变量 |
| Subscription | 订阅数据变化与事件的机制 |
| Method | Server 提供的可调用方法 |

例如，一台电机的 OPC UA 信息模型可以简化表示为：

```text
Motor_001
├── Temperature
├── RotationalSpeed
├── Current
├── RunningStatus
└── AlarmStatus
```

OPC UA 的地址空间本质上是由节点和引用构成的图结构，上述树形表示只是便于理解的一种展示方式。

OPC UA 支持 Client/Server 和 PubSub 等通信模型，既可以用于设备对象访问，也可以用于数据分发。参见 [OPC UA Part 1](https://reference.opcfoundation.org/specs/OPC-10000-1/full)。

OPC UA 的另一个重要特点是，测量数据不仅可以包含数值，还可以包含数据质量状态、源时间戳和服务器时间戳。这些信息对于工业数据可靠性判断十分重要。参见 [OPC UA Part 4 — DataValue](https://reference.opcfoundation.org/specs/OPC-10000-4/7.11)。

### 4.4 MQTT

MQTT 是一种轻量级的发布订阅消息协议，广泛用于物联网和工业数据传输。

![MQTT 发布订阅机制](assets/01-industrial-systems-and-data/06-mqtt-pubsub.svg)

设备或网关向指定 Topic 发布消息，Broker 根据订阅关系将消息转发给不同消费者。

例如，可以按照工厂、生产线、设备和数据类型组织 Topic：

```text
factory/plant-01/line-02/motor-001/telemetry
factory/plant-01/line-02/motor-001/status
factory/plant-01/line-02/motor-001/alarm
```

MQTT 提供三个 QoS（Quality of Service）等级。

| QoS | 投递语义 | 特点 |
|---|---|---|
| 0 | 至多一次 | 开销小，可能丢失 |
| 1 | 至少一次 | 可能重复投递 |
| 2 | 恰好一次 | 协议交互开销较高 |

需要注意，QoS 2 不意味着整个工业业务链路实现了恰好一次处理。消息消费、数据库写入及应用重试仍然需要业务幂等机制。

MQTT 本身也不规定业务消息必须采用 JSON，不负责长期历史数据管理。数据契约和持久化机制需要由应用或上层规范定义。参见 [MQTT Version 5.0 Specification](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html)。

### 4.5 工业通信技术对比

| 技术 | 核心定位 | 主要使用场景 |
|---|---|---|
| Modbus | 基础设备数据访问 | 仪表、PLC、传感器 |
| OPC UA | 工业通信与信息建模 | 异构设备及系统互操作 |
| MQTT | 轻量级消息分发 | 遥测数据、物联网平台 |
| EtherCAT | 实时工业通信 | 运动控制、自动化设备 |
| PROFINET | 工业以太网通信 | 工业自动化系统 |
| REST API | 应用服务接口 | ERP、MES、工业数据服务 |
| MCP | AI 工具与上下文接入 | 工业 Agent 调用业务能力 |

这些技术并不是相互替代的关系。

例如，一个工业 AI 系统可以通过 OPC UA 采集设备数据，通过 MQTT 分发数据，通过 REST API 提供历史查询能力，最后通过 MCP 将查询能力提供给 Agent。

### 4.6 开源工业数据接入项目

**[IoT DC3](https://github.com/pnoker/iot-dc3)**

面向工业物联网的设备接入与数据运行平台，支持多种工业通信驱动，并提供 MCP 工具网关等 AI 集成能力。适合研究设备抽象、协议适配、数据采集与上层工具接入。参见 [项目仓库](https://github.com/pnoker/iot-dc3)。

[界面及项目资料参考：IoT DC3](https://github.com/pnoker/iot-dc3)

**[Node-RED](https://github.com/node-red/node-red)**

基于 Node.js 的事件驱动可视化编程工具，通过节点与消息流组织数据接入、转换、路由及服务调用，适合快速构建工业数据集成流程。参见 [官方文档](https://nodered.org/docs/)。

[界面参考：Node-RED 编辑器](https://nodered.org/docs/user-guide/editor/workspace/import-export)

**[FUXA](https://github.com/frangoteam/FUXA)**

开源 Web SCADA/HMI 软件，支持 OPC UA、Modbus、MQTT 等协议，提供工业监控界面编辑、测点绑定、报警及历史数据等功能。参见 [项目仓库](https://github.com/frangoteam/FUXA)。

[界面参考：FUXA 官方项目及截图](https://github.com/frangoteam/FUXA)

对于 AI 全栈开发工程师，这三个项目分别代表了工业数据接入平台、数据流集成工具和工业监控应用三种不同的软件架构。

## 5. 工业数据类型与组织方式

### 5.1 工业数据分类

工业数据具有多源、异构、多模态及时间相关等特点。

| 数据类型 | 典型内容 | 核心特点 |
|---|---|---|
| 主数据 | 设备、产品、物料 | 相对稳定、具有唯一标识 |
| 业务数据 | 订单、工单、库存 | 结构化、具有业务关联 |
| 时序数据 | 温度、压力、振动 | 持续采集、时间相关 |
| 事件数据 | 报警、停机、工序完成 | 离散发生 |
| 工艺数据 | 工艺路线、配方、加工参数 | 具有版本及适用条件 |
| 质量数据 | 检测值、缺陷、合格判定 | 关联产品及生产过程 |
| 图像数据 | 缺陷图像、设备视频 | 数据量较大 |
| 工程模型 | CAD、装配模型、仿真模型 | 几何、结构及工程语义 |
| 知识文档 | SOP、维修手册、技术标准 | 非结构化或半结构化 |

不同类型的数据具有不同的访问模式和业务语义，不能简单地使用一种数据库或一种 AI 模型处理所有工业数据。

### 5.2 工业时序数据

时序数据（Time Series Data）是以时间为重要组织维度的数据，广泛存在于设备状态监测、过程控制、能源管理及故障诊断中。

![设备温度时序数据](assets/01-industrial-systems-and-data/07-temperature-timeseries.svg)

*模拟数据，用于说明工业过程变量的时间变化。实际报警阈值应由设备规范、工艺要求及现场配置确定。*

工业时序数据通常需要理解以下概念。

| 概念 | 含义 |
|---|---|
| 测点（Tag） | 具有明确物理或业务含义的采集变量 |
| 采样频率 | 单位时间内采集的样本数量 |
| 采样间隔 | 相邻采样点之间的时间间隔 |
| 时间窗口 | 用于查询或计算的时间范围 |
| 重采样 | 将数据转换到指定时间网格 |
| 降采样 | 降低时间分辨率与数据规模 |
| 时间对齐 | 按时间关系匹配不同数据来源 |

在均匀采样条件下，采样频率与采样间隔满足：

$$
f_s=\frac{1}{\Delta t}
$$

工业数据的规模与采样频率密切相关。假设有 $N$ 个测点，每个测点的采样频率为 $f_s$，每条记录占用 $b$ 字节，则每天产生的理论数据量为：

$$
V=N\times f_s\times b\times86400
$$

![工业时序数据量估算](assets/01-industrial-systems-and-data/15-telemetry-volume-estimate.svg)

*按照十进制存储单位计算，不包含索引、协议、压缩、副本及其他存储开销。图中为计算器默认参数的静态结果。*

例如，1000 个测点以 1 Hz 采样，每条记录按 32 字节估算，每天约产生 2.76 GB 数据；如果采样频率提高到 100 Hz，每天的数据量则增加到约 276 GB。

因此，工业数据采集系统需要合理选择采样频率、存储策略和数据保留周期。设备采样频率、数据上传频率和前端刷新频率不一定相同。

### 5.3 工业事件与状态数据

事件数据用于描述生产过程中的离散变化，例如设备启动、停机、报警触发、报警恢复及工序完成。

状态描述某个对象当前所处的业务状态，而事件描述状态变化或其他业务事实。

![简化设备业务状态机](assets/01-industrial-systems-and-data/08-equipment-state-model.svg)

*简化设备业务状态机，用于数据分析，不代表实际设备控制逻辑。*

如果完整记录设备状态及状态转换时间，就可以通过确定性的程序计算设备运行时长、停机时长、故障次数和维护时间。

在实际系统中，设备当前状态、报警状态、生产任务状态可能是相互关联但独立的状态维度，不一定适合全部压缩为一个枚举字段。

### 5.4 工艺与质量数据

工艺数据描述产品如何生产，包括工艺路线、加工参数、配方、作业要求及质量标准。

分析工艺参数时，需要区分以下三种数据。

| 参数类型 | 含义 | 示例 |
|---|---|---|
| 规定值 | 工艺文件规定的目标或范围 | 180°C ± 5°C |
| 设定值 | 设备控制系统实际使用的目标值 | 182°C |
| 测量值 | 传感器记录的实际物理量 | 178.6°C |

规定值、设定值和测量值具有不同的业务语义。将设备设定值直接作为实际测量值进行分析，可能产生错误的结论。

质量数据则用于记录产品检测项目、实际测量值、检测标准及判定结果。例如：

```json
{
  "product_serial_no": "P20260001",
  "batch_id": "BATCH-001",
  "production_run_id": "RUN-001",
  "inspection_item": "hole_diameter",
  "measured_value": 10.08,
  "unit": "mm",
  "lower_limit": 9.95,
  "upper_limit": 10.05,
  "result": "FAIL"
}
```

工艺数据与质量标准都需要保留版本信息。分析历史生产结果时，应使用当时实际生效的工艺版本和质量标准，而不能默认使用当前版本。

### 5.5 工业核心业务指标

工业数据的最终价值往往体现为对生产业务指标的计算与分析。

| 指标 | 含义 |
|---|---|
| 产量 | 指定时间范围内实际完成的产品数量 |
| 良率 | 合格产品数量占相关产品总数量的比例 |
| 节拍（Cycle Time） | 完成一个生产周期所需的时间 |
| 吞吐率（Throughput） | 单位时间内完成的产品数量 |
| WIP | 在制品数量 |
| MTBF | 平均故障间隔时间 |
| MTTR | 平均修复时间，具体起止口径需定义 |
| OEE | 设备综合效率 |

OEE（Overall Equipment Effectiveness）是常见的生产设备综合效率指标，由时间开动率、性能开动率和质量率三个因素组成。

$$
OEE=A\times P\times Q
$$

常见计算方式为：

$$
A=\frac{\text{实际运行时间}}{\text{计划生产时间}}
$$

$$
P=\frac{\text{理想单件周期时间}\times\text{总生产数量}}{\text{实际运行时间}}
$$

$$
Q=\frac{\text{合格数量}}{\text{总生产数量}}
$$

![OEE 计算示例](assets/01-industrial-systems-and-data/16-oee-example.svg)

*图中为计算器默认参数的静态结果。性能开动率超过 100% 时，需要检查理想周期时间或统计口径。*

在工业 AI 应用中，OEE、良率、产量等指标应由业务服务或 SQL 按统一口径计算，而不是由大语言模型根据零散数据自行估算。不同企业对停机时间、返工品及计划生产时间的统计口径可能存在差异，因此业务指标还需要明确其定义与适用范围。

## 6. 工业数据建模与存储

### 6.1 工业资产与测点模型

工业设备通常按照企业、工厂、车间、生产线、工位及设备等层级进行管理。

```text
Enterprise
└── Site
    └── Workshop
        └── Production Line
            └── Workstation
                └── Equipment
                    ├── Temperature
                    ├── Vibration
                    ├── Current
                    └── RunningStatus
```

具体资产层级应根据实际制造业务确定。例如，流程制造企业可能采用区域、装置、过程单元和设备等层级。

对于设备数据采集，通常需要建立设备模型和测点模型。

| 实体 | 核心字段 |
|---|---|
| Equipment | 设备 ID、名称、型号、所属生产线 |
| Data Source | 数据源 ID、协议类型、连接配置引用 |
| Sensor Tag | 测点 ID、设备 ID、变量地址、类型、单位 |
| Telemetry | 测点 ID、时间戳、数值、质量状态 |
| Equipment Event | 设备 ID、事件类型、时间戳、事件内容 |

设备中的 OPC UA NodeId、Modbus 寄存器地址以及 MQTT Topic 都属于数据接入层的标识，不宜直接作为全局业务对象的唯一标识。

通过统一设备 ID 和测点 ID，可以在更换设备接口或调整通信配置时，尽量保持上层业务模型稳定。

### 6.2 工业关系数据模型

一个面向工业 AI 应用的简化数据模型可以包含以下数据表。

| 数据表 | 主要字段 |
|---|---|
| `equipment` | id, name, model, line_id |
| `sensor_tags` | id, equipment_id, name, unit, source_address |
| `products` | id, name, model |
| `work_orders` | id, product_id, planned_quantity, status |
| `production_batches` | id, work_order_id, batch_no |
| `process_versions` | id, process_id, version |
| `production_runs` | id, batch_id, equipment_id, operation_id, process_version_id, start_time, end_time |
| `quality_inspections` | id, production_run_id, product_serial_no, measured_value, result |
| `equipment_events` | id, equipment_id, event_type, event_time |
| `telemetry` | tag_id, event_time, value, quality_status |

这里采用 `production_runs` 记录批次、设备、工序、工艺版本及实际加工时间之间的关联。

例如，查询某生产批次在加工期间的设备平均温度：

```sql
SELECT
    pr.id AS run_id,
    pr.equipment_id,
    st.id AS tag_id,
    AVG(t.value) AS avg_temperature,
    MAX(t.value) AS max_temperature,
    COUNT(*) AS sample_count
FROM production_runs pr
JOIN sensor_tags st
    ON st.equipment_id = pr.equipment_id
JOIN telemetry t
    ON t.tag_id = st.id
   AND t.event_time >= pr.start_time
   AND t.event_time < pr.end_time
WHERE pr.batch_id = 'BATCH-001'
  AND st.name = 'temperature'
  AND st.unit = 'Cel'
  AND t.quality_status = 'good'
GROUP BY pr.id, pr.equipment_id, st.id;
```

该示例假设测点已经统一单位、生产执行记录具有完整的开始和结束时间，且 `batch_id` 使用相应的字符串标识。

这里最重要的不是 SQL 语法，而是如何通过业务对象和时间窗口，将生产记录与设备时序数据关联起来。对于并行生产、返工或单件追溯场景，还需要更加精细的产品实例与生产执行关系。

数据库设计的通用原理参见 [DB-01《关系数据建模》](../02-data/01-relational-data-modeling.md)、[DB-02《SQL 查询与数据操作》](../02-data/02-sql-and-data-operations.md)及 [DB-03《数据库索引与查询优化》](../02-data/03-indexes-and-query-optimization.md)。

### 6.3 多类型工业数据存储

工业数据通常采用多种存储技术协同管理。

![多类型工业数据存储](assets/01-industrial-systems-and-data/17-industrial-storage.svg)

对于规模较小的工业 AI 应用，PostgreSQL、对象存储和必要的向量索引通常能够满足基础需求。随着时序数据写入量、历史保留周期及聚合查询负载增加，再引入专门的时序数据库。

工业企业如果已经拥有成熟的 Historian 或工业数据平台，应优先复用现有数据服务，而不是重新采集和存储所有原始数据。

### 6.4 时序数据库与 Historian

工业历史数据库（Process Historian）和通用时序数据库（Time Series Database，TSDB）在存储能力上存在重合，但关注重点有所不同。

| 对比维度 | 工业 Historian | 通用时序数据库 |
|---|---|---|
| 主要场景 | 工业过程历史数据管理 | 通用时序数据管理 |
| 设备集成 | 通常具有工业系统连接能力 | 通常通过采集服务接入 |
| 数据语义 | 工业测点、设备及质量状态 | 时间戳、指标、标签 |
| 查询能力 | 历史趋势、过程分析 | 时间窗口、聚合、降采样 |
| 典型技术 | PI System 等 | TDengine、InfluxDB、TimescaleDB |

以开源时序数据库 [TDengine](https://github.com/taosdata/TDengine) 为例，其数据模型支持使用超级表（Supertable）定义具有相同结构的一类测点或设备数据，并使用标签（Tags）描述相关元数据。

以下为简化的 TDengine SQL 示例：

```sql
CREATE STABLE motor_telemetry (
    ts TIMESTAMP,
    temperature FLOAT,
    vibration FLOAT,
    current FLOAT
) TAGS (
    equipment_id VARCHAR(64),
    line_id VARCHAR(64)
);
```

不同电机可以采用相同的超级表结构，同时具有各自的设备标识和生产线属性。参见 [TDengine Data Modeling](https://docs.tdengine.com/quick-start/data-modeling/) 及 [Supertables](https://docs.tdengine.com/tdengine-sql/ddl/stable/)。

这类模型有利于对大量结构相似的设备进行时序数据组织和跨设备聚合分析。

### 6.5 原始数据、特征数据与分析结果

以设备振动监测为例，数据可以进一步划分为三个层次。

![原始数据、特征数据与分析结果](assets/01-industrial-systems-and-data/18-signal-feature-result.svg)

*数值仅为示意，不代表真实设备检测结果。*

原始数据用于精细分析、算法验证及结果追溯；特征数据用于降低查询和计算成本；分析结果用于业务展示和决策支持。

对于大规模高频波形，可以将原始信号保存为文件，将信号特征存入时序数据库或关系数据库，再将必要的分析结果提供给大语言模型。

具体特征计算及算法服务设计将在 [IND-02《工业算法与工具服务化》](02-industrial-model-integration.md) 中介绍。

## 7. 工业数据集成与数据质量

### 7.1 工业系统集成方式

工业企业的数据通常分散在多个系统中，需要通过数据集成机制实现统一访问。

| 集成方式 | 典型场景 |
|---|---|
| REST API | 实时查询 ERP、MES 业务数据 |
| Webhook | 接收工单状态、质量记录变更通知 |
| CDC | 捕获数据库增量变更 |
| ETL / ELT | 数据清洗、转换与分析型存储 |
| MQTT | 接收设备遥测数据和运行事件 |
| Kafka | 大规模事件流及数据管道 |
| OPC UA | 访问设备数据和工业信息模型 |
| 文件交换 | CSV、Excel、工程文件及历史数据导入 |

实际系统通常同时采用同步查询、异步事件和周期性批量同步等方式。

对于数据归属，需要明确权威数据源（System of Record）。例如，ERP 管理生产订单，MES 管理实际生产执行记录，QMS 管理质量检测结果，工业历史数据库管理设备过程数据。

统一数据平台可以对这些数据建立副本和关联模型，但不应随意改变原有业务系统的权威职责。

### 7.2 统一工业数据契约

不同设备和工业系统的数据格式可能完全不同，需要通过统一数据契约（Data Contract）进行标准化。

例如，某设备的温度测点可以表示为：

```json
{
  "schema_version": "1.0",
  "event_id": "evt-000001",
  "equipment_id": "MOTOR-001",
  "tag_id": "MOTOR-001-TEMP",
  "event_time": "2026-12-09T02:30:00Z",
  "ingested_at": "2026-12-09T02:30:01Z",
  "value": 72.5,
  "unit": "Cel",
  "quality_status": "good",
  "source": "gateway-01"
}
```

这是应用层自定义的数据契约，不是 OPC UA 或 MQTT 规定的标准消息格式。

| 字段 | 作用 |
|---|---|
| schema_version | 数据契约版本管理 |
| event_id | 事件标识及幂等处理 |
| equipment_id | 关联设备业务对象 |
| tag_id | 确定具体测点 |
| event_time | 记录数据产生时间 |
| ingested_at | 记录数据进入平台的时间 |
| value / unit | 表达测量值及工程单位 |
| quality_status | 判断数据是否可信、可用 |
| source | 数据来源追溯 |

对于工业数据而言，数值、单位、时间、对象标识和数据质量通常需要同时存在，才能形成具有明确业务意义的数据记录。

### 7.3 工业数据质量

工业数据质量问题包括数据缺失、重复、乱序、测量异常、单位不一致、时钟偏差及设备标识冲突等。

| 数据质量问题 | 处理方式 |
|---|---|
| 数据缺失 | 标记缺失，按业务条件决定是否插值 |
| 重复消息 | 事件标识、唯一约束与幂等处理 |
| 消息乱序 | 按事件时间组织数据 |
| 测量异常 | 结合质量状态与实际工况分析 |
| 单位不一致 | 统一工程单位 |
| 时钟偏差 | 时间同步、偏差校正 |
| 设备编码不同 | 建立跨系统 ID 映射 |
| 数据过期 | 检查数据新鲜度 |
| 工艺版本不同 | 保存版本及生效时间 |

需要特别注意，异常数据不一定是错误数据。例如，异常振动可能正是真实设备故障的重要证据；缺失数据不等于数值为零；数据质量良好也不意味着设备本身处于健康状态。

### 7.4 时间对齐与业务上下文关联

工业数据往往具有不同的采样频率和产生时间。

![多源工业数据的时间关联](assets/01-industrial-systems-and-data/11-time-alignment.svg)

*质量检测发生在加工之后，但应当关联产品实际加工期间的设备数据，而不是检测时刻附近的数据。*

对于设备时序数据，需要区分事件时间（Event Time）和处理时间（Processing Time）。设备断网后重新上传历史记录时，消息的实际到达时间可能远晚于数据产生时间。

跨系统数据关联一般需要综合使用设备标识、产品标识、工单标识、生产执行记录及时间窗口，而不是仅根据时间戳寻找最近的数据记录。

### 7.5 工业数据语义层

为了使上层应用和 AI Agent 不必理解每个工业系统的内部表结构，可以在数据访问层构建统一的业务语义层（Semantic Layer）。

例如：

| 业务概念 | 底层数据来源 |
|---|---|
| 当前生产任务 | MES 工单与生产执行记录 |
| 设备当前状态 | SCADA、设备事件服务 |
| 生产批次良率 | QMS 检测结果及业务统计口径 |
| 设备历史温度 | 时序数据库、Historian |
| 适用维修规范 | 文档管理系统、知识库 |

语义层负责将底层数据映射为稳定的业务对象、关系、指标和查询接口。

例如，Agent 调用 `get_batch_quality` 获取生产批次质量数据，而不需要自行理解 QMS 的内部数据表、字段名称及良率计算规则。

这种业务语义抽象能够降低 AI 应用与底层工业系统之间的耦合，也是后续工业 Agent 工具设计的重要基础。

## 8. 工业 AI 全栈集成架构

### 8.1 工业 AI 的数据与服务架构

工业 AI 应用通常需要同时访问结构化业务数据、设备时序数据、工业知识文档及专业算法服务。

![工业 AI 的数据与服务架构](assets/01-industrial-systems-and-data/12-industrial-ai-architecture.svg)

*逻辑集成架构，不代表所有层次之间均存在直接网络连接或写入权限。*

在这一架构中，工业业务系统管理生产业务及设备数据，数据集成层负责统一数据组织，业务服务层负责提供确定性的查询和计算能力，Agent 则负责理解用户意图、协调相关工具及组织分析结果。

应特别区分 MCP 与工业通信协议的职责。MCP 是 AI 应用访问外部工具和资源的协议，而 OPC UA、Modbus 和 MQTT 属于工业设备访问及数据传输技术。

相关原理参见 [AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md)。

### 8.2 工业业务工具接口

以工业数据查询为例，可以在已有业务系统之上封装具有明确语义的服务接口。

| 服务接口示例 | 功能 | 数据来源 |
|---|---|---|
| `get_work_order` | 查询生产工单 | ERP、MES |
| `get_batch_production_runs` | 查询批次生产执行记录 | MES |
| `get_equipment_status` | 获取设备状态 | SCADA、IIoT |
| `query_telemetry` | 查询设备历史时序数据 | Historian、TSDB |
| `get_equipment_alarms` | 查询设备报警记录 | SCADA |
| `get_batch_quality` | 查询批次质量结果 | QMS |
| `get_process_version` | 获取生效工艺版本 | MES、PLM |
| `calculate_oee` | 计算设备综合效率 | MES、设备数据 |

上述接口可以首先实现为普通 Python 函数或 REST API，再按需封装为 Agent Tool 或 MCP Tool。

例如，查询设备历史数据的工具输入契约可以设计为：

```json
{
  "equipment_id": "CNC-001",
  "tag_names": [
    "temperature",
    "spindle_current"
  ],
  "start_time": "2026-12-08T00:00:00Z",
  "end_time": "2026-12-08T01:00:00Z",
  "aggregation": "avg",
  "interval": "1m"
}
```

这样的工具接口能够明确查询对象、数据范围、时间窗口和聚合方式，并由后端服务执行权限检查及数据查询。

对于大规模工业数据，工具通常应返回统计结果、异常片段、数据引用及质量信息，而不是直接将所有原始采样点放入 LLM 上下文。

### 8.3 开源案例：Carbon 制造业务平台

**[Carbon](https://github.com/crbnos/carbon)**

*开源制造业 ERP、MES、MRP 与 QMS 平台*

使用 TypeScript、React 和 PostgreSQL 等技术，围绕统一的制造业务模型构建企业资源管理、生产执行、质量管理及外部系统集成能力。

[界面参考：Carbon 官方网站](https://carbon.ms/)

Carbon 与传统工业软件的一个重要区别，是它采用现代 Web 全栈技术构建制造业务系统，并将 REST API、Webhook 和 MCP Server 纳入平台集成体系。

根据其公开仓库，可以重点研究以下工程设计。参见 [Carbon 仓库](https://github.com/crbnos/carbon) 及 [官方技术文档](https://docs.carbon.ms/)。

| 工程设计 | 学习价值 |
|---|---|
| ERP、MES 共享数据库 | 理解统一业务模型及事务一致性 |
| PostgreSQL RLS | 理解制造业务中的行级权限和租户隔离 |
| TypeScript 共享类型 | 理解跨前端、后端及数据层的契约 |
| API 与 MCP 集成 | 理解传统业务能力如何提供给 Agent |
| 事件与后台任务 | 理解业务事件驱动的系统集成 |
| 生产执行与质量管理 | 理解完整制造业务数据链路 |

![Carbon 制造业务平台概念架构](assets/01-industrial-systems-and-data/19-carbon-architecture.svg)

*依据 Carbon 公开能力抽象的概念架构，并非完整源码调用拓扑。*

Carbon 尤其适合作为 AI 全栈开发工程师学习制造业务建模、现代工业 Web 应用以及 AI 工具接入的参考项目。其共享数据库方案是一种架构选择，并不意味着所有工业企业都应将不同业务系统合并到同一个数据库。

### 8.4 综合案例：生产批次质量异常分析

假设生产管理人员向工业 AI 助手提出问题：

> 为什么昨天生产的 BATCH-001 批次出现了较多不合格产品？

系统需要结合多个工业业务系统进行分析。

![生产批次质量异常分析流程](assets/01-industrial-systems-and-data/20-batch-quality-analysis.svg)

假设查询获得以下虚构数据：

| 分析项 | 结果 |
|---|---|
| 生产批次 | BATCH-001 |
| 生产数量 | 100 |
| 不合格数量 | 8 |
| 良率 | 92% |
| 主要缺陷 | 孔径超差 |
| 加工设备 | CNC-001 |
| 设备记录 | 加工期间存在振动异常 |
| 工艺记录 | 部分测量参数偏离规定范围 |

AI 助手可以将设备振动异常和工艺参数偏差识别为需要进一步验证的质量问题候选原因，但不能仅凭统计关联认定其已经证明了质量缺陷的因果机制。

这个案例说明，工业 AI 的关键不仅在于大语言模型的推理能力，还在于底层数据是否完整、业务对象是否能够关联、工具结果是否可靠，以及分析结论是否具有可追溯的证据。

具体的工业 Agent 架构将在 [IND-03《工业知识库与工业 Agent 架构》](03-industrial-ai-applications.md) 中介绍。

## 9. 推荐开源项目与技术选型

### 9.1 值得学习的开源工业软件

| 项目 | 技术定位 | 学习重点 |
|---|---|---|
| [ERPNext](https://github.com/frappe/erpnext) | ERP、制造业务管理 | BOM、工单、生产流程 |
| [Carbon](https://github.com/crbnos/carbon) | ERP、MES、QMS | 制造业全栈架构、API、MCP |
| [IoT DC3](https://github.com/pnoker/iot-dc3) | 工业物联网平台 | 设备接入、协议驱动、工具网关 |
| [FUXA](https://github.com/frangoteam/FUXA) | Web SCADA/HMI | 工业监控、测点、报警 |
| [Node-RED](https://github.com/node-red/node-red) | 数据流集成 | 事件驱动、协议连接 |
| [TDengine](https://github.com/taosdata/TDengine) | 时序数据库 | 工业时序数据存储 |
| [PyModbus](https://github.com/pymodbus-dev/pymodbus) | Python Modbus | 设备通信 |
| [opcua-asyncio](https://github.com/FreeOpcUa/opcua-asyncio) | Python OPC UA | 工业对象访问与订阅 |
| [Apache PLC4X](https://github.com/apache/plc4x) | 工业通信抽象 | 多协议设备访问 |
| [frePPLe](https://github.com/frePPLe/frepple) | 生产计划与排程 | 制造资源、计划约束 |

其中，优先推荐 Carbon、ERPNext、IoT DC3 和 FUXA。这四个项目能够分别帮助开发人员理解制造业务全栈架构、工业业务流程、设备数据接入和现场监控系统。

### 9.2 工业 AI 全栈开发技术栈

结合本知识库的主力技术栈，可以采用以下工业 AI 应用开发方案。

| 技术层次 | 推荐技术 |
|---|---|
| 前端开发 | React、TypeScript、ECharts |
| 后端开发 | Python、FastAPI、Pydantic |
| 工业业务集成 | REST API、Webhook、CDC |
| 设备数据接入 | OPC UA、Modbus、IoT DC3 |
| 数据传输 | MQTT |
| 业务数据库 | PostgreSQL |
| 时序数据库 | TDengine、TimescaleDB，按需选用 |
| 文件与工程模型 | S3 兼容对象存储 |
| 实时状态与缓存 | Redis |
| 工业知识库 | PostgreSQL、pgvector |
| 智能体开发 | LangGraph、MCP |
| 工程部署 | Docker、Docker Compose |

工业 AI 全栈开发工程师不需要同时成为 PLC 工程师、自动控制工程师、ERP 实施工程师和工业算法专家。其核心能力是理解这些领域之间的系统边界、业务对象和数据接口，并将现有工业能力集成为完整的 AI 应用。

在数据访问与执行权限方面，应采用只读优先、最小权限、操作审批及现场控制解耦等原则，具体机制参见 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 10. 知识自检

完成本篇学习后，应当能够回答以下问题。

| 问题 | 掌握要求 |
|---|---|
| IT 与 OT 有什么区别？ | 理解 |
| ISA-95 如何划分工业系统的功能层次？ | 理解 |
| ERP、MES、SCADA 和 PLC 分别负责什么？ | 熟悉 |
| BOM、Routing、Work Order 和 Production Run 有什么区别？ | 熟悉 |
| 制造业务数据如何关联到设备时序数据？ | 熟悉 |
| Modbus、OPC UA 和 MQTT 有什么区别？ | 熟悉 |
| 为什么工业数据需要记录时间、单位和质量状态？ | 熟悉 |
| 工业时序数据如何估算存储规模？ | 熟悉 |
| 如何计算 OEE，为什么需要统一业务指标口径？ | 熟悉 |
| 如何选择工业数据的存储方式？ | 熟悉 |
| 什么是工业数据语义层？ | 熟悉 |
| 如何将现有工业软件的业务能力提供给 AI Agent？ | 熟悉 |

## 参考资料

**工业标准与技术规范**

1. ISA：[ISA-95 Series of Standards](https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard)
2. OPC Foundation：[OPC UA Part 1 — Overview and Concepts](https://reference.opcfoundation.org/specs/OPC-10000-1/full)
3. OPC Foundation：[OPC UA Part 4 — DataValue](https://reference.opcfoundation.org/specs/OPC-10000-4/7.11)
4. OASIS：[MQTT Version 5.0 Specification](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html)
5. Modbus Organization：[Modbus Specifications](https://www.modbus.org/modbus-specifications)
6. NIST：[SP 800-82 Rev. 3 — Guide to Operational Technology Security](https://csrc.nist.gov/pubs/sp/800/82/r3/final)

**工业软件与开源实现**

7. ERPNext：[Work Order](https://docs.frappe.io/erpnext/work-order)、[Job Card](https://docs.frappe.io/erpnext/job-card)、[Routing](https://docs.frappe.io/erpnext/routing)
8. Carbon：[GitHub Repository](https://github.com/crbnos/carbon)
9. IoT DC3：[GitHub Repository](https://github.com/pnoker/iot-dc3)
10. FUXA：[GitHub Repository](https://github.com/frangoteam/FUXA)
11. Node-RED：[Official Documentation](https://nodered.org/docs/)
12. TDengine：[Data Modeling](https://docs.tdengine.com/quick-start/data-modeling/)
