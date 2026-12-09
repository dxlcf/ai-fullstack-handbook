---
read_date: null
is_read: false
mastery: null
---

# 数据可视化与 ECharts

- **教程 ID：** FE-09
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P1（进阶）
- **前置知识：** [FE-05 React 核心机制](05-react.md)
- **技术路线：** React + TypeScript + Apache ECharts
- **适用版本：** ECharts 6.x，兼顾与 5.x 共有的核心 API
- **参考资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

数据可视化（Data Visualization）是将数据转换为图形、图表及交互式界面，使用户能够直观理解数据分布、变化趋势、关联关系和异常情况的技术。

在 AI 全栈开发中，除了常见的对话界面、知识库管理和 Agent 任务界面，还经常需要构建模型监控、数据分析、评测结果展示以及工业设备监控等功能。

| 应用场景 | 可视化内容 |
|---|---|
| LLM 应用 | Token 消耗、调用成本、响应延迟 |
| RAG 系统 | 检索耗时、召回率、评测结果 |
| Agent 系统 | 任务成功率、工具调用次数、执行耗时 |
| AI 数据分析助手 | 用户查询结果、业务统计、趋势分析 |
| 工业设备监控 | 温度、压力、振动、转速 |
| 智能制造 | 生产效率、产品质量、设备健康状态 |
| 算法应用 | 模型预测结果、异常检测结果、分类分布 |

对于 AI 全栈开发工程师，本篇的学习重点如下。

| 知识模块 | 掌握要求 |
|---|---|
| 数据可视化基本思想与图表选择 | 熟练掌握 |
| ECharts 核心配置与工作机制 | 重点掌握 |
| 坐标系与数据映射 | 熟练掌握 |
| React 图表组件封装 | 重点掌握 |
| 图表交互与联动 | 熟练掌握 |
| 时序数据与实时图表 | 重点掌握 |
| 大数据量图表性能优化 | 掌握常用方法 |
| AI 生成式图表 | 理解实现机制 |
| 工业数据看板 | 掌握设计思路 |

本篇聚焦数据展示与前端可视化工程，不深入计算机图形学、复杂统计分析、工业数据采集协议、信号处理或设备故障诊断算法。

## 2. 数据可视化基础

### 2.1 数据可视化的基本过程

数据可视化并不是简单地将数据绘制成图形，而是将数据中的信息映射为具有明确含义的视觉元素。

例如，对于设备温度数据：

| 时间 | 温度（℃） |
|---|---:|
| 10:00 | 45 |
| 10:01 | 48 |
| 10:02 | 52 |
| 10:03 | 51 |
| 10:04 | 58 |

可以将时间映射到横坐标，将温度映射到纵坐标，并使用折线连接各个数据点，从而展示温度的变化趋势。

数据可视化的基本处理过程为：

```text
原始数据
   ↓
数据清洗、筛选与聚合
   ↓
结构化数据
   ↓
视觉映射（位置、长度、颜色、大小等）
   ↓
图表渲染
   ↓
用户观察、分析与交互
```

常见的视觉编码（Visual Encoding）包括：

| 视觉编码 | 表达的信息 | 应用示例 |
|---|---|---|
| 位置 Position | 数值、时间、空间位置 | 折线图、散点图 |
| 长度 Length | 数值大小 | 柱状图 |
| 面积 Area | 数量或规模 | 矩形树图 |
| 颜色 Color | 类别、状态或数值大小 | 热力图、异常告警 |
| 大小 Size | 数据权重 | 气泡图 |
| 形状 Shape | 不同数据类别 | 多类别散点图 |
| 连线 Connection | 关联关系 | 关系图、拓扑图 |

图表设计的核心是选择合适的视觉编码，使用户能够快速、准确地理解数据，而不是追求复杂的视觉效果。

### 2.2 常见图表及其适用场景

![常见图表的视觉结构与应用场景](assets/09-data-visualization/01-chart-types.svg)

*图 1：常见图表的视觉结构与应用场景（示意数据）*

### 2.3 如何选择图表

应当根据需要回答的问题选择图表，而不是先选择图表，再寻找可以填入的数据。

| 分析目标 | 推荐图表 |
|---|---|
| 当前指标是多少 | KPI 指标卡 |
| 哪个类别更大 | 柱状图 |
| 数值如何随时间变化 | 折线图、面积图 |
| 各部分占整体多少 | 堆叠柱状图、环形图 |
| 数据如何分布 | 直方图、箱线图 |
| 两个变量是否相关 | 散点图 |
| 二维空间中哪里存在异常 | 热力图 |
| 实体之间如何连接 | 关系图 |
| 需要查看准确数值和明细 | 数据表格 |

在实际工程中，还应遵循以下基本原则：

- 柱状图通常应从零基线开始，避免夸大数值差异。
- 折线图的时间顺序和采样间隔应符合实际情况。
- 饼图适合少量、非负且具有整体占比关系的类别。
- 不应使用过多颜色或不必要的三维效果。
- 应明确标注数值单位、统计范围和时间范围。
- 缺失数据不能直接当作零值处理。
- 告警状态不能仅依靠颜色区分，还应提供文字或图标。

**图表的正确性比美观更重要，图表的可解释性比复杂性更重要。**

## 3. ECharts 核心机制

### 3.1 ECharts 是什么

Apache ECharts 是一个基于 JavaScript 的开源数据可视化库，提供丰富的图表类型、声明式配置、交互组件以及 Canvas 和 SVG 渲染能力。

ECharts 采用以配置为中心的开发方式。开发者主要负责描述数据、图表类型、坐标系和交互行为，由 ECharts 完成图形布局与渲染。

| 技术 | 主要职责 |
|---|---|
| React | 管理页面、组件及业务状态 |
| TypeScript | 提供数据与配置的类型约束 |
| ECharts | 完成数据映射、图表绘制与交互 |
| ZRender | ECharts 底层二维图形渲染库 |
| Canvas / SVG | 浏览器图形渲染技术 |
| FastAPI | 提供业务数据和统计接口 |

ECharts 不是数据分析平台，也不负责数据库查询、模型推理或业务指标计算。

### 3.2 ECharts 的工作原理

![ECharts 图表生成与渲染机制](assets/09-data-visualization/02-rendering-pipeline.svg)

*图 2：ECharts 图表生成与渲染机制（简化示意）*

ECharts 的核心抽象是 `option` 配置对象与图表实例（Chart Instance）。

通过 `echarts.init()` 创建图表实例，通过 `setOption()` 描述或更新图表内容，通过 `dispose()` 销毁实例并释放相关资源。

### 3.3 安装与基本使用

在已有的 React + TypeScript 项目中安装 ECharts：

```bash
npm install echarts
```

假设页面中已经存在一个具有明确宽度和高度的 `chart-container` 元素。

```typescript
import * as echarts from "echarts";

const container = document.getElementById("chart-container")!;
const chart = echarts.init(container);

chart.setOption({
  title: {
    text: "模型平均响应延迟",
  },
  tooltip: {
    trigger: "axis",
  },
  xAxis: {
    type: "category",
    data: ["模型 A", "模型 B", "模型 C"],
  },
  yAxis: {
    type: "value",
    name: "ms",
  },
  series: [
    {
      type: "bar",
      data: [850, 1200, 650],
    },
  ],
});
```

上述配置对应的图表效果如下。

![模型平均响应延迟（单位：ms）](assets/09-data-visualization/03-model-latency-bar.svg)

*图 3：柱状图示例（模拟数据）*

ECharts 自动完成坐标轴刻度计算、柱状图布局、数据映射以及鼠标悬停提示等工作。正式应用中还需要处理容器尺寸变化和实例销毁。

### 3.4 核心配置项 Option

`option` 是学习 ECharts 最重要的内容。

| 配置项 | 主要作用 |
|---|---|
| `title` | 图表标题 |
| `tooltip` | 数据提示框 |
| `legend` | 图例及系列显示控制 |
| `grid` | 直角坐标系绘图区域 |
| `xAxis` | 横坐标轴 |
| `yAxis` | 纵坐标轴 |
| `series` | 数据系列与图表类型 |
| `dataset` | 统一的数据集 |
| `encode` | 数据维度与视觉通道的映射 |
| `dataZoom` | 数据区域缩放与浏览 |
| `visualMap` | 数值与颜色等视觉属性的映射 |
| `toolbox` | 图表工具栏 |
| `animation` | 动画控制 |
| `aria` | 无障碍辅助配置 |

其中，`series` 是图表的核心配置之一，一个系列通常对应一组具有共同图形表达方式的数据。

例如，同一张图中可以包含多个折线系列：

```typescript
series: [
  {
    name: "模型 A",
    type: "line",
    data: [800, 850, 790, 920],
  },
  {
    name: "模型 B",
    type: "line",
    data: [650, 720, 680, 750],
  },
]
```

每个系列可以拥有独立的数据、颜色、图表类型和样式。

## 4. 坐标系与数据映射

### 4.1 常见坐标系

坐标系（Coordinate System）决定数据如何映射到图表空间中。

| 坐标系 | 主要用途 |
|---|---|
| 直角坐标系 Cartesian | 折线图、柱状图、散点图 |
| 极坐标系 Polar | 环形或周期性数据展示 |
| 地理坐标系 Geo | 地理空间数据 |
| 日历坐标系 Calendar | 每日统计、日历热力图 |
| 平行坐标系 Parallel | 多维数据分析 |

饼图、关系图和矩形树图等也可以采用不依赖传统直角坐标轴的布局方式。

对于普通 AI 应用和工业数据看板，优先掌握直角坐标系即可。

### 4.2 坐标轴类型

ECharts 中常见的坐标轴类型有四种。

| 类型 | 含义 | 典型数据 |
|---|---|---|
| `category` | 类目轴 | 模型名称、设备编号 |
| `value` | 数值轴 | 温度、延迟、成本 |
| `time` | 时间轴 | 时间戳、采样时间 |
| `log` | 对数轴 | 跨越多个数量级的正数数据 |

类目轴通常将不同类别等间距排列，而时间轴根据实际时间间隔确定数据点的位置。

这一差异在工业时序数据中非常重要。

![类目轴与时间轴的区别](assets/09-data-visualization/04-category-vs-time-axis.svg)

*图 4：非均匀采样数据在不同坐标轴上的表现*

如果传感器的采样间隔不固定，却使用类目轴绘制折线，可能导致用户误判信号变化速度。因此，真实时序数据通常应使用 `time` 时间轴。

### 4.3 Series、Dataset 与 Encode

ECharts 支持两种常用的数据组织方式。

第一种是在 `series.data` 中直接提供数据，适合简单图表和单独维护的系列。

第二种是通过 `dataset` 统一组织数据，再使用 `encode` 指定字段映射，适合表格型数据、多系列图表以及多个系列复用同一数据集的场景。（[ECharts Dataset](https://echarts.apache.org/handbook/en/concepts/dataset/)）

例如：

```typescript
const option: echarts.EChartsOption = {
  legend: {},
  tooltip: {
    trigger: "axis",
  },
  dataset: {
    source: [
      ["model", "p50", "p95"],
      ["模型 A", 700, 1500],
      ["模型 B", 500, 1000],
      ["模型 C", 600, 1800],
    ],
  },
  xAxis: {
    type: "category",
  },
  yAxis: {
    type: "value",
    name: "ms",
  },
  series: [
    {
      name: "P50",
      type: "bar",
      encode: { x: "model", y: "p50" },
    },
    {
      name: "P95",
      type: "bar",
      encode: { x: "model", y: "p95" },
    },
  ],
};
```

![不同模型的响应延迟比较](assets/09-data-visualization/05-dataset-encode.svg)

*图 5：使用同一数据集构建多系列柱状图（模拟数据）*

其中，P50 表示第 50 百分位数，即中位数；P95 表示第 95 百分位数，可以帮助观察响应延迟的尾部表现。

`dataset` 与 `encode` 实现了数据和视觉配置的分离，使同一数据集能够以不同方式呈现。

## 5. 图表交互机制

### 5.1 常见交互组件

交互式图表不仅能够展示数据，还允许用户探索数据。

| 交互能力 | ECharts 配置或 API | 应用场景 |
|---|---|---|
| 悬停查看数值 | `tooltip` | 查看具体时间点的温度 |
| 图例筛选 | `legend` | 隐藏某个模型的数据 |
| 区域缩放 | `dataZoom` | 浏览长时间序列 |
| 坐标轴指示 | `axisPointer` | 比较同一时间点的数据 |
| 数据视觉映射 | `visualMap` | 区分异常程度 |
| 阈值参考线 | `markLine` | 标记温度上限 |
| 区域标记 | `markArea` | 标记异常发生时间段 |
| 图表联动 | `echarts.connect()` | 多张时序图同步浏览 |
| 程序化交互 | `dispatchAction()` | 主动高亮指定数据 |

### 5.2 数据缩放与阈值展示

下面以设备温度监控为例，演示缩放交互和告警阈值。

![设备温度监控：24 小时、12 小时、6 小时的时间范围对照及 80 ℃ 告警阈值](assets/09-data-visualization/06-temperature-zoom-threshold.svg)

*图 6：时间范围筛选与告警阈值展示（原交互示意的三种时间范围静态对照）*

ECharts 中对应的核心配置可以写成：

```typescript
dataZoom: [
  { type: "inside" },
  { type: "slider" },
],
series: [
  {
    name: "温度",
    type: "line",
    showSymbol: false,
    markLine: {
      data: [
        { name: "告警阈值", yAxis: 80 },
      ],
    },
  },
],
```

`inside` 支持在绘图区域内进行缩放等操作，`slider` 提供独立的范围滑块。

需要注意，`dataZoom` 主要处理已经进入图表的数据。它不会自动向后端请求更高精度的历史数据。如果需要按时间范围重新查询，应由业务层实现相应逻辑。

### 5.3 图表事件与业务联动

ECharts 提供 `on()` 和 `off()` 用于注册和移除事件监听器。

```typescript
chart.on("click", (params) => {
  if (params.componentType === "series") {
    console.log(params.name);
    console.log(params.value);
  }
});
```

典型的业务联动包括点击设备柱状图查看设备详情、点击异常点查看原始记录，以及选择模型后刷新对应的调用统计。

ECharts 还提供 `dispatchAction()`，允许应用通过代码触发图表交互。（[ECharts Event and Action](https://echarts.apache.org/handbook/en/concepts/event/)）

```typescript
chart.dispatchAction({
  type: "highlight",
  seriesIndex: 0,
  dataIndex: 2,
});
```

多个图表之间可以通过 ECharts 的联动机制同步部分交互，也可以通过 React 共享状态实现业务级联动。

涉及跨组件的时间范围、设备选择、模型选择等业务状态时，建议由 React 统一管理，而不是让图表内部状态成为唯一的数据来源。

## 6. React 与 ECharts 集成

### 6.1 React 与 ECharts 的职责划分

React 采用声明式组件模型，而 ECharts 实例主要通过命令式 API 操作。

因此，集成的关键是使用 React 管理业务数据，并通过 Effect 将数据变化同步到 ECharts 实例。

![React 与 ECharts 的数据流及交互关系](assets/09-data-visualization/07-react-echarts-data-flow.svg)

*图 7：React 与 ECharts 的数据流及交互关系*

图表组件需要正确处理以下生命周期。

| 生命周期阶段 | 操作 |
|---|---|
| 组件挂载 | 初始化 ECharts 实例 |
| 数据或配置变化 | 调用 `setOption()` |
| 容器尺寸变化 | 调用 `resize()` |
| 交互事件发生 | 更新 React 业务状态 |
| 组件卸载 | 清理监听器并销毁实例 |

不应在 React 组件每次执行渲染函数时重新初始化 ECharts。

### 6.2 封装通用图表组件

下面是一个基于 React、TypeScript 和 ECharts 的轻量图表组件。

```tsx
import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { EChartsOption } from "echarts";

interface ChartProps {
  option: EChartsOption;
  height?: number;
}

export function Chart({
  option,
  height = 320,
}: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const chartRef =
    useRef<ReturnType<typeof echarts.init> | null>(null);

  // 初始化与资源清理
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = echarts.init(container);
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      if (
        container.clientWidth > 0 &&
        container.clientHeight > 0
      ) {
        chart.resize();
      }
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  // 同步图表配置
  useEffect(() => {
    chartRef.current?.setOption(option, {
      replaceMerge: ["series"],
    });
  }, [option]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height }}
    />
  );
}
```

该组件的使用方式为：

```tsx
const option: EChartsOption = {
  xAxis: {
    type: "category",
    data: ["周一", "周二", "周三"],
  },
  yAxis: {
    type: "value",
  },
  series: [
    {
      id: "requests",
      type: "line",
      data: [120, 180, 150],
    },
  ],
};

<Chart option={option} height={360} />;
```

这个示例包含三个重要机制：

- `useRef` 保存容器和 ECharts 实例，不需要通过 React State 保存图表对象。
- `useEffect` 将图表初始化、更新及资源清理与 React 生命周期关联。
- `ResizeObserver` 监听容器自身尺寸变化，而不仅仅监听浏览器窗口变化。

以上实现假设组件初次挂载时容器已经可见且具有有效尺寸。如果图表位于隐藏的 Tab 或弹窗中，应在容器可见且尺寸有效后初始化，或在显示后调用 `resize()`。

React Effect 与外部系统同步的原理见 [FE-05 React 核心机制](05-react.md)。ECharts 官方文档也专门说明了图表容器的尺寸管理和资源释放要求。（[React useEffect](https://react.dev/reference/react/useEffect)、[ECharts Chart Container and Size](https://echarts.apache.org/handbook/en/concepts/chart-size/)）

### 6.3 理解 setOption 的更新机制

`setOption()` 默认不是完全替换旧配置，而是将新配置与已有配置进行合并。

```typescript
chart.setOption({
  series: [
    {
      id: "requests",
      data: [180, 220, 260],
    },
  ],
});
```

如果已有系列包含相同的 `id`，就可以在保留其他配置的情况下更新该系列的数据。

常用更新方式如下。

| 更新方式 | 行为 | 适用场景 |
|---|---|---|
| 默认合并 | 更新匹配组件，保留未被替换的配置 | 常规数据刷新 |
| `notMerge: true` | 基于新配置重新建立组件 | 图表结构整体变化 |
| `replaceMerge: ["series"]` | 保留按 ID 匹配的系列并移除未匹配的旧系列 | 系列数量动态变化 |
| `lazyUpdate: true` | 将图表更新推迟至后续动画帧 | 较频繁的配置更新 |

例如，从三个模型切换到一个模型时，如果只是默认合并配置，旧系列可能仍然存在。此时可使用 `replaceMerge`，并为系列设置稳定的 `id`。（[ECharts Instance 文档源码](https://apache.googlesource.com/echarts-doc/+/refs/heads/master/en/api/echarts-instance.md)）

对于图表结构没有变化的场景，不需要频繁调用 `dispose()` 和 `init()`。重复创建实例不仅增加资源开销，也可能导致用户当前的缩放、筛选等交互状态丢失。

## 7. 时序数据与实时图表

### 7.1 时序数据的基本结构

时序数据（Time Series Data）是按照时间记录的观测值序列。

在 AI 全栈和工业应用中，常见的时序数据包括：

- 模型调用延迟、请求数量、Token 消耗量。
- CPU、GPU、内存及服务运行指标。
- 设备温度、振动、压力及生产过程参数。
- 模型预测结果和异常检测得分。

前后端应建立明确的数据契约，例如：

```typescript
interface TimeSeriesPoint {
  timestamp: number; // Unix 毫秒时间戳
  value: number | null;
}
```

使用 `null` 表示缺失观测值，而不是将缺失值转换为零。

ECharts 时间序列通常可以组织为二维数据：

```typescript
const points: TimeSeriesPoint[] = [
  { timestamp: 1796090400000, value: 45 },
  { timestamp: 1796090460000, value: 48 },
  { timestamp: 1796090520000, value: 52 },
];

const option: echarts.EChartsOption = {
  useUTC: true,
  tooltip: {
    trigger: "axis",
  },
  xAxis: {
    type: "time",
  },
  yAxis: {
    type: "value",
    name: "℃",
  },
  series: [
    {
      id: "temperature",
      type: "line",
      showSymbol: false,
      connectNulls: false,
      data: points.map((p) => [
        p.timestamp,
        p.value,
      ]),
    },
  ],
};
```

在实际工程中，应统一时间戳单位、时区、采样时间、数值单位和缺失数据的处理规则。后端通常以统一时间基准存储数据，前端再按照业务要求展示 UTC 或用户所在时区。

### 7.2 实时数据的更新方式

| 方式 | 基本机制 | 适用场景 |
|---|---|---|
| HTTP 请求 | 按需查询历史数据 | 历史分析 |
| Polling 轮询 | 定时查询最新数据 | 低频指标看板 |
| SSE | 服务端持续推送数据 | 模型监控、任务进度 |
| WebSocket | 双向实时通信 | 高频交互或实时设备监控 |

实时通信协议和事件消费机制分别见 [BE-11 流式响应与实时通信](../03-backend/11-streaming-apis.md) 和 [FE-08 AI 产品交互与流式界面](08-ai-product-ui.md)。

这里重点关注数据到达前端后，如何有效地更新图表。

### 7.3 滑动时间窗口

如果实时图表不断追加数据而不删除历史数据，浏览器的内存占用和图表更新开销会持续增加。

滑动窗口（Sliding Window）是指只保留最近一定数量或一定时间范围内的数据。

![固定长度滑动窗口的数据更新机制](assets/09-data-visualization/08-sliding-window.svg)

*图 8：固定长度滑动窗口的数据更新机制*

简单实现如下：

```typescript
const MAX_POINTS = 1000;

function appendPoint(
  current: TimeSeriesPoint[],
  point: TimeSeriesPoint,
): TimeSeriesPoint[] {
  return [...current, point].slice(-MAX_POINTS);
}
```

该示例适合数据已经按照时间顺序到达的低频场景。

实际系统还需要根据业务情况处理乱序事件、重复数据、断线恢复和缺失时间段。对于高频数据，应采用批量更新、环形缓冲区等更加高效的数据结构，而不是每收到一个采样点就复制整个数组。

### 7.4 数据接收频率与渲染频率分离

工业传感器可能具有很高的采样频率，但用户并不需要浏览器对每一个采样点单独执行完整的图表刷新。

因此，应将数据接收和界面刷新分离。

![数据接收、批处理与图表刷新分离](assets/09-data-visualization/09-buffered-rendering.svg)

*图 9：数据接收、批处理与图表刷新分离*

例如，后端持续传送数据，前端先将数据放入缓冲区，再根据业务实时性要求定期批量更新图表。

需要强调，降低前端显示刷新频率不等于降低设备采样频率，也不意味着可以丢弃用于算法分析、历史追溯和告警判断的原始数据。

## 8. 图表性能优化

### 8.1 Canvas 与 SVG

ECharts 支持两种主要的浏览器渲染方式。

| 对比维度 | Canvas | SVG |
|---|---|---|
| 图形表达 | 基于像素的绘制表面 | 矢量图形元素 |
| 大量图形元素 | 通常更适合 | 元素过多时可能开销较大 |
| 缩放清晰度 | 受渲染分辨率影响 | 矢量缩放清晰 |
| 内存占用 | 受画布大小和像素密度影响 | 受图形元素数量影响 |
| 典型场景 | 高频时序、大量散点 | 中小型图表、矢量展示 |

ECharts 默认采用 Canvas 渲染器，也可以在初始化时指定 SVG。

```typescript
const chart = echarts.init(
  container,
  undefined,
  { renderer: "svg" },
);
```

对于高频工业图表和大量数据点，可以优先考虑 Canvas；对于图形元素较少、需要清晰矢量展示的图表，可以考虑 SVG。

实际性能仍需根据数据量、设备性能、图表数量和交互要求进行测试，不存在所有场景下都最优的渲染器。（[ECharts Canvas vs. SVG](https://echarts.apache.org/handbook/zh/best-practices/canvas-vs-svg/)）

### 8.2 数据聚合与降采样

当需要展示数十万甚至更多数据点时，问题往往不只是浏览器绘制速度，还包括数据库查询、网络传输、内存占用和数据处理成本。

因此，应优先从数据层减少不必要的数据传输。

| 优化方式 | 核心思想 |
|---|---|
| 时间分桶 | 按分钟、小时等时间粒度统计 |
| 平均值聚合 | 展示整体变化趋势 |
| 最大值与最小值聚合 | 保留峰值与波动范围 |
| 降采样 Downsampling | 减少用于绘制的数据点 |
| 滑动窗口 | 限制实时图表的数据规模 |
| 按需加载 | 根据当前时间范围查询数据 |

对于设备振动、瞬时温度异常等场景，简单平均值可能掩盖尖峰异常，因此应结合最大值、最小值或其他能够保留关键特征的策略。

可视化降采样只服务于数据展示，不应直接替代算法诊断所需的原始数据。

### 8.3 ECharts 性能优化策略

| 优化手段 | 作用 |
|---|---|
| `showSymbol: false` | 减少大量折线数据点的标记绘制 |
| `animation: false` | 减少高频更新时的动画开销 |
| `sampling: "lttb"` | 折线图降采样，尽量保留视觉趋势 |
| 批量调用 `setOption()` | 降低更新频率 |
| 复用图表实例 | 避免重复初始化 |
| 控制图表数量 | 减少同时渲染的资源开销 |
| 按需引入模块 | 减少前端构建产物体积 |

其中，LTTB（Largest Triangle Three Buckets）是一种面向时序可视化的降采样方法，通过选择具有代表性的数据点尽量保留曲线形状。

它不保证保留每一个异常峰值，也不适合作为业务统计计算的替代方法。

### 8.4 按需引入与 Tree Shaking

直接导入完整 ECharts 便于学习和快速开发，但正式应用可以只引入需要的模块。

```typescript
import * as echarts from "echarts/core";

import {
  LineChart,
  BarChart,
} from "echarts/charts";

import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
} from "echarts/components";

import {
  CanvasRenderer,
} from "echarts/renderers";

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
]);
```

按需引入时必须注册使用的图表类型、相关组件及至少一种适用的渲染器。（[ECharts Import ECharts](https://echarts.apache.org/handbook/en/basics/import/)）

构建优化的通用原理见 [FE-07 前端工具链与样式工程](07-frontend-toolchain.md)。

## 9. AI 应用与工业看板设计

### 9.1 AI 应用监控看板

AI 应用监控看板通常用于展示模型调用、业务运行、质量评测和成本情况。

| 指标 | 推荐展示方式 |
|---|---|
| 请求数量 | 指标卡、折线图 |
| Token 消耗量 | 指标卡、堆叠柱状图 |
| 模型调用成本 | 折线图、柱状图 |
| P50 / P95 响应延迟 | 多系列折线图 |
| 请求成功率 | 指标卡、趋势图 |
| 错误类型分布 | 柱状图 |
| RAG 检索耗时 | 折线图 |
| Agent 任务成功率 | 指标卡、柱状图 |
| 模型评测得分 | 柱状图、箱线图 |

一个典型的 AI 应用看板可以采用以下布局。

![AI 应用运行监控：请求量、成功率、延迟、成本、趋势及错误分布](assets/09-data-visualization/10-ai-monitoring-dashboard.svg)

*图 10：AI 应用运行监控看板示意，全部为模拟数据*

看板设计的关键不是增加图表数量，而是建立清晰的指标层次。

第一层展示核心指标，第二层展示变化趋势，第三层展示分类与异常分布，第四层通过点击、筛选等操作进入详细数据。

指标计算应具有明确的统计口径。例如，Agent 任务成功率和单次模型 API 调用成功率并不是同一个指标；P95 延迟也不能简单通过各时间段 P95 的算术平均得到全局 P95。

### 9.2 AI 生成式图表

生成式图表是 AI 数据分析助手中的常见能力。

用户可以使用自然语言提出分析需求，例如：

> 比较最近七天不同模型的调用成本，并使用柱状图展示。

系统可以通过大语言模型理解用户意图，调用数据查询工具，并根据返回的结构化数据生成图表描述。

![基于结构化输出的 AI 图表生成流程](assets/09-data-visualization/11-ai-generated-chart-flow.svg)

*图 11：基于结构化输出的 AI 图表生成流程*

建议定义受约束的图表描述协议，而不是让模型直接生成任意 JavaScript 代码或完整的 ECharts 配置。

例如：

```typescript
interface ChartSpec {
  type: "line" | "bar" | "scatter";
  title: string;
  datasetId: string;
  xField: string;
  yField: string;
  unit?: string;
}
```

模型负责生成图表描述，实际数据来自已经授权的数据查询结果。应用负责检查字段、类型、数据规模及数据访问权限，再由可信代码将描述转换为 ECharts Option。

结构化输出机制见 [LM-06 结构化输出与工具调用](../05-llm/06-structured-output-and-tool-calling.md)。

这种方式具有以下优势：

- 限制模型能够使用的图表类型和功能。
- 降低模型生成错误代码的风险。
- 保证数据与实际查询结果一致。
- 统一图表视觉风格和交互行为。
- 避免直接执行不可信代码。

尤其需要注意，部分 ECharts 配置允许 HTML、URL 或 JavaScript 回调。未经校验的模型输出可能引入跨站脚本攻击（XSS）等安全问题。因此，不应使用 `eval()` 或 `new Function()` 执行模型生成的图表代码，也不应直接信任模型提供的 `formatter` 回调、HTML 或链接。（[ECharts 安全指南](https://echarts.apache.org/handbook/zh/best-practices/security/)）

### 9.3 工业设备监控看板

工业看板（Industrial Dashboard）主要用于展示生产状态、设备运行状态和算法分析结果。

![工业设备健康监控：设备指标、温度趋势、振动频谱及诊断状态](assets/09-data-visualization/12-industrial-dashboard.svg)

*图 12：工业设备健康监控看板示意，全部为模拟数据与示例诊断结果*

工业场景中常见的数据可视化类型如下。

| 数据类型 | 可视化方式 |
|---|---|
| 实时传感器数据 | 时序折线图 |
| 振动时域信号 | 波形图 |
| 振动频域信号 | 频谱图 |
| 时频分析结果 | 热力图 |
| 设备健康指标 | 趋势图、指标卡 |
| 剩余使用寿命预测 | 折线图、不确定性区间 |
| 产品质量统计 | 直方图、控制图 |
| 设备运行状态 | 状态矩阵、拓扑图 |
| 故障类型及诊断结果 | 柱状图、概率分布 |

工业数据看板应当特别重视数据可信性和业务含义。

实时数值需要标明最后更新时间；设备断线需要明确提示数据失效；测量值、预测值和估计值应当采用不同标识；异常阈值应来自明确的业务规则，而不是由前端自行推断。

ECharts 只负责呈现数据与分析结果，不承担设备故障诊断、控制决策或工业安全保护职责。

## 10. 工程选型与常见问题

### 10.1 常见数据可视化技术选型

| 技术 | 主要特点 | 适用场景 |
|---|---|---|
| ECharts | 图表类型丰富、配置灵活、交互能力强 | 综合看板、AI 应用、工业系统 |
| Chart.js | 常见图表使用相对简单 | 轻量统计页面 |
| Recharts | React 组件式图表 API | React 常规业务图表 |
| Plotly.js | 科学绘图与分析能力丰富 | 科研及算法分析界面 |
| D3.js | 底层数据映射与图形控制灵活 | 高度定制的可视化 |
| Grafana | 完整的监控与看板平台 | 基础设施及服务运维监控 |

对于 AI 全栈开发岗位，ECharts 能够覆盖大量常见的数据可视化需求，没有必要同时深入学习所有图表库。

对于标准运维监控，可优先评估 Grafana 等现成平台；需要将图表嵌入自定义 AI 产品和工业业务系统时，ECharts 通常是更直接的选择。

### 10.2 常见工程问题

| 问题 | 常见原因 | 解决思路 |
|---|---|---|
| 图表无法显示 | 容器宽高为零、缺少模块注册 | 检查 DOM 尺寸和依赖 |
| 页面大小变化后图表变形 | 未更新图表尺寸 | 使用 ResizeObserver |
| 数据更新后旧系列仍存在 | 默认配置合并机制 | 使用稳定 ID 和 replaceMerge |
| 图表频繁闪烁 | 重复初始化或频繁重建配置 | 复用实例、合理更新 |
| 页面运行一段时间后卡顿 | 数据持续增长 | 滑动窗口、降采样 |
| 组件卸载后内存未释放 | 未销毁实例或订阅 | 正确执行 Cleanup |
| 时序图时间显示错误 | 秒与毫秒混用、时区不一致 | 统一数据契约 |
| 异常峰值没有显示 | 聚合或降采样丢失特征 | 保留极值及异常标记 |
| 交互触发重复请求 | 重复注册事件或联动循环 | 清理监听器、统一状态归属 |
| 无数据时显示为正常 | 缺失值被转换为零 | 区分空数据、断线与真实零值 |
| AI 生成的图表存在安全风险 | 直接信任模型输出 | Schema 校验、白名单转换 |

### 10.3 数据可视化的工程质量要求

正式的业务可视化组件除了能够正确绘制图表，还应具备加载状态、空数据状态、错误状态、数据过期提示、响应式布局及必要的无障碍支持。

可以使用 ECharts 的 ARIA 辅助描述和贴花图案，并提供文字摘要或数据表格，避免重要信息仅通过颜色和鼠标交互传达。

通用的异步状态与页面组织见 [FE-06 前端应用组织与状态管理](06-frontend-application.md)。

## 11. 知识自检

学习完成后，应能够独立回答以下问题。

1. 数据可视化中的视觉编码是什么？如何根据分析目标选择图表？
2. ECharts、ZRender、Canvas 和 SVG 之间是什么关系？
3. ECharts 中 `series`、`dataset` 和 `encode` 分别承担什么职责？
4. 类目轴和时间轴有什么区别？为什么工业时序数据通常需要时间轴？
5. 如何在 React 中初始化、更新和销毁 ECharts 实例？
6. `setOption()` 的默认合并、`notMerge` 和 `replaceMerge` 有什么区别？
7. 如何使用 `dataZoom`、`markLine` 和图表事件实现交互？
8. 为什么实时数据接收频率与图表渲染频率应当分离？
9. 如何优化具有大量数据点的实时折线图？
10. 为什么工业图表的降采样策略需要考虑异常峰值？
11. 如何将大语言模型的结构化输出安全地转换为图表？
12. 如何设计一个具有正确统计口径、异常状态和数据来源的 AI 或工业监控看板？

## 12. 本篇教程的知识体系与学习重点

![FE-09 知识体系](assets/09-data-visualization/13-knowledge-map.svg)

*图 13：FE-09 知识体系*

| 学习层次 | 重点内容 |
|---|---|
| 必须掌握 | 图表选型、Option、Series、坐标轴、React 集成、动态更新 |
| 重点理解 | Dataset、Encode、配置合并、时序数据、交互联动、性能优化 |
| 按需掌握 | 工业看板、生成式图表、热力图、频谱展示 |
| 暂不深入 | ZRender 源码、图形学算法、WebGL、复杂自定义图形、三维可视化 |

对于 AI 全栈开发工程师，学习 ECharts 的核心目标是能够将后端业务数据、模型输出和算法分析结果转化为**准确、可靠、可交互、可维护的数据可视化界面**，而不是记忆所有配置项或成为专业的图形渲染引擎开发者。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Apache ECharts 官方网站](https://echarts.apache.org/zh/index.html) | 项目概述及版本信息 |
| [ECharts 官方使用手册](https://echarts.apache.org/handbook/zh/) | 基础概念与工程应用 |
| [ECharts 配置项手册](https://echarts.apache.org/zh/option.html) | 完整 Option 配置 |
| [ECharts API 文档](https://echarts.apache.org/zh/api.html) | 图表实例与交互接口 |
| [ECharts Instance 文档源码](https://apache.googlesource.com/echarts-doc/+/refs/heads/master/en/api/echarts-instance.md) | 实例 API 与配置合并机制 |
| [ECharts Dataset](https://echarts.apache.org/handbook/en/concepts/dataset/) | 数据集与数据映射 |
| [ECharts Chart Container and Size](https://echarts.apache.org/handbook/en/concepts/chart-size/) | 图表尺寸管理 |
| [ECharts Event and Action](https://echarts.apache.org/handbook/en/concepts/event/) | 图表事件与交互 |
| [ECharts Canvas vs. SVG](https://echarts.apache.org/handbook/zh/best-practices/canvas-vs-svg/) | 渲染器选型 |
| [ECharts Web Accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/) | 图表无障碍支持 |
| [ECharts 安全指南](https://echarts.apache.org/handbook/zh/best-practices/security/) | 不可信图表配置的安全风险 |
| [React useEffect](https://react.dev/reference/react/useEffect) | React 与外部系统同步 |
| [Apache ECharts GitHub 源码](https://github.com/apache/echarts) | 官方开源实现 |
