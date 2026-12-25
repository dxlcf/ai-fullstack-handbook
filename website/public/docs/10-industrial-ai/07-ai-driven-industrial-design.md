---
doc_id: IND-07
read_date: null
is_read: false
mastery: null
---

# IND-07 AI 驱动的工业设计

- **教程 ID：** IND-07
- **所属模块：** 10. 智能制造与工业 AI
- **学习优先级：** P2（拓展）
- **前置知识：** [IND-02《工业算法与工具服务化》](02-industrial-model-integration.md)、[IND-03《工业知识库与工业 Agent 架构》](03-industrial-ai-applications.md)、[IND-06《数字孪生与工业仿真》](06-digital-twin-and-simulation.md)
- **参考资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. 学习目标与适用范围

传统工业设计主要依赖工程师使用 CAD、CAE 和 CAM 等专业软件完成产品建模、工程分析与制造工艺设计。随着大语言模型、多模态模型、生成式 AI 和 Agent 技术的发展，工业设计正在逐步引入自然语言交互、自动几何建模、设计方案生成、工程知识检索和设计结果验证等能力。

AI 驱动的工业设计并不是简单地使用生成式 AI 创建具有视觉效果的三维模型，而是将用户需求转换为具有明确尺寸、结构、参数和工程约束的设计结果，并通过专业软件及算法进行计算和验证。

对于 AI 全栈开发工程师，本篇主要学习以下内容。

| 知识内容 | 掌握要求 |
|---|---|
| CAD、CAE、CAM 与 PLM 的关系 | 理解 |
| CAD 几何表示与数据格式 | 掌握基本原理 |
| 参数化建模与特征建模 | 重点掌握 |
| 程序化 CAD 与 Python 建模 | 重点掌握 |
| Text-to-CAD 与多模态 CAD 生成 | 掌握技术路线 |
| 工业设计 Agent | 重点掌握系统架构 |
| CAD 生成结果的工程验证 | 重点掌握 |
| AI 工业设计应用的前后端架构 | 掌握 |
| 几何内核与工程求解算法 | 了解 |

本篇以机械零部件及离散制造装备设计为主要应用场景，关注如何将已有 CAD 软件、几何建模库和工程分析工具集成到 AI 应用中，而非从零开发 CAD 内核或训练专用三维生成模型。

## 2. 工业设计的基本技术体系

### 2.1 CAD、CAE、CAM 与 PLM

工业产品从需求提出到实际制造，通常涉及几类不同的专业软件系统。

| 技术 | 中文名称 | 核心职责 | 代表性软件 |
|---|---|---|---|
| CAD | 计算机辅助设计 | 几何建模、参数化设计、装配设计 | SolidWorks、Creo、FreeCAD |
| CAE | 计算机辅助工程 | 力学分析、热分析、流体分析 | ANSYS、Abaqus、CalculiX |
| CAM | 计算机辅助制造 | 加工工艺、刀具路径、数控程序生成 | Mastercam、Fusion |
| PDM | 产品数据管理 | 工程文件、图纸、版本与权限管理 | Windchill、SOLIDWORKS PDM |
| PLM | 产品生命周期管理 | 产品研发、变更、制造与维护管理 | Teamcenter、Windchill |

这些技术共同构成工业产品的数字化研发体系。

![工业产品数字化研发流程](assets/07-ai-driven-industrial-design/01-product-development.svg)

*工业产品数字化研发流程。PLM/PDM 贯穿生命周期、数据管理、版本管理与工程变更。*

AI 可以参与上述多个环节。例如，通过自然语言生成 CAD 模型，通过调用 CAE 软件评估结构性能，通过优化算法搜索设计参数，以及通过 PLM 系统检索已有设计方案。

但是，大语言模型主要负责需求理解、任务规划、工具调用与结果解释，具体的几何计算、物理求解和制造工艺计算仍应由专业软件完成。

### 2.2 AI 工业设计的主要应用方向

| 应用方向 | 输入 | 输出 |
|---|---|---|
| Text-to-CAD | 自然语言描述 | CAD 程序或几何模型 |
| Image-to-CAD | 草图、参考图像 | CAD 模型 |
| Drawing-to-CAD | 工程图纸 | 三维 CAD 模型 |
| CAD Retrieval | 文本、图像、几何模型 | 已有零部件或设计方案 |
| CAD Editing | 现有模型、修改指令 | 修改后的 CAD 模型 |
| Generative Design | 设计空间与工程约束 | 候选设计方案 |
| Design Optimization | 设计变量、目标函数 | 优化后的设计参数 |
| Design Agent | 综合工程设计需求 | 设计方案、模型及验证报告 |

其中，CAD 检索侧重已有设计的复用，CAD 生成侧重创建新模型，设计优化侧重搜索满足约束的参数，而设计 Agent 则可以将这些能力组织成完整的任务执行流程。

### 2.3 生成式三维模型与工业 CAD 模型的区别

![生成式三维模型与工业 CAD 模型](assets/07-ai-driven-industrial-design/02-mesh-vs-cad.svg)

*生成式三维模型强调外观、纹理与视觉表现；工业 CAD 模型强调精确几何、尺寸与工程约束。概念示意。*

| 对比维度 | 通用三维生成 | 工业 CAD 生成 |
|---|---|---|
| 核心目标 | 视觉真实或外观合理 | 工程设计正确 |
| 常见表示 | Mesh、点云、隐式场 | B-Rep、参数化特征、CAD 程序 |
| 几何精度 | 通常为近似表示 | 基于明确的几何定义和建模容差 |
| 可编辑性 | 顶点、网格或外观编辑 | 尺寸、特征、约束及结构编辑 |
| 验证方式 | 视觉质量、形状相似度 | 尺寸、拓扑、装配及工程性能 |
| 典型用途 | 游戏、影视、可视化 | 产品设计、加工制造、工程分析 |

需要注意，网格模型同样可以用于增材制造等工业场景。但如果应用需要精确尺寸修改、曲面编辑、装配约束和工程设计历史，仅生成网格通常是不够的。

## 3. CAD 几何表示与参数化建模

### 3.1 常见三维几何表示

工业设计涉及多种不同的几何表示方式。

| 几何表示 | 基本原理 | 主要用途 |
|---|---|---|
| Point Cloud | 使用离散三维点描述物体 | 三维扫描、逆向工程 |
| Mesh | 使用顶点、边和多边形描述表面 | 三维渲染、可视化 |
| B-Rep | 使用顶点、边、环、面和壳描述物体边界 | 精确 CAD 建模 |
| CSG | 通过基本几何体及布尔运算描述物体 | 程序化实体建模 |
| Voxel | 将三维空间划分为体素 | 三维学习、空间分析 |
| SDF | 使用带符号距离函数表示形状 | 隐式建模、形状生成 |

![四种典型三维几何表示](assets/07-ai-driven-industrial-design/03-geometric-representations.svg)

*四种典型三维几何表示的概念示意。*

对于机械 CAD 应用，B-Rep 和程序化构造表示尤其重要。前者用于精确描述几何结果，后者用于描述几何模型的构建过程。

### 3.2 B-Rep 边界表示

B-Rep（Boundary Representation）通过物体的边界描述其几何形状与拓扑结构。

B-Rep 需要区分几何（Geometry）和拓扑（Topology）两个概念。

| 概念 | 含义 | 示例 |
|---|---|---|
| 几何 | 数学意义上的形状定义 | 点、直线、圆、平面、圆柱面、NURBS 曲面 |
| 拓扑 | 几何元素的连接与组织关系 | 顶点、边、环、面、壳、实体 |

例如，一个圆柱实体可以由两个平面端面和一个圆柱侧面构成。圆柱侧面由数学曲面描述，而端面、侧面以及它们之间的连接关系由拓扑结构组织。

![圆柱实体的 B-Rep 表示](assets/07-ai-driven-industrial-design/04-brep-cylinder.svg)

*多个边界面及拓扑关系构成封闭实体。*

与三角网格相比，B-Rep 可以直接保存圆柱面、平面等解析几何，以及通过 NURBS 表示的复杂曲面，因此更加适合工程建模、尺寸计算及几何运算。

Open CASCADE Technology（OCCT）是典型的开源几何建模内核，FreeCAD、CadQuery 和 build123d 等工具均基于其几何建模能力。参见 [OCCT 官方文档](https://dev.opencascade.org/doc/overview/html/)、[FreeCAD 文档](https://wiki.freecad.org/)、[CadQuery 文档](https://cadquery.readthedocs.io/en/stable/)及 [build123d 文档](https://build123d.readthedocs.io/en/stable/)。

### 3.3 参数化建模与特征建模

参数化建模（Parametric Modeling）是通过可修改的参数及约束定义模型，使模型能够在参数发生变化后重新计算。

以一个具有四个安装孔的矩形安装板为例，可以定义以下参数。

| 参数 | 含义 | 示例值 |
|---|---|---:|
| length | 安装板长度 | 120 mm |
| width | 安装板宽度 | 80 mm |
| thickness | 安装板厚度 | 10 mm |
| hole_diameter | 安装孔直径 | 8 mm |
| edge_margin | 孔中心至边缘的距离 | 15 mm |

![参数化安装板的俯视图与侧视图](assets/07-ai-driven-industrial-design/05-parametric-plate.svg)

*参数化安装板示例。此处为原交互示例的默认参数静态图，根据解析几何计算，不执行真实 CAD 内核或制造验证。*

原交互示例的参数变化范围及计算方式如下，便于在静态文档中复现。

| 参数 | 可调整范围 | 步长 |
|---|---|---|
| 长度 | 80–150 mm | 1 mm |
| 宽度 | 50–100 mm | 1 mm |
| 厚度 | 3–20 mm | 1 mm |
| 孔径 | 4–24 mm | 1 mm |
| 孔中心边距 | 5–25 mm | 1 mm |

当孔中心边距大于孔半径，且长度、宽度分别减去两倍边距后均大于孔径时，通过基础孔位几何约束检查；否则孔可能超出边界或发生重叠。默认参数下，理论实体体积为 93,989.4 mm³，孔至外边缘最小距离为 11 mm。理论计算公式及进一步的最小间距约束见第 7.2、7.3 节。

特征建模（Feature-based Modeling）则进一步使用具有设计含义的操作组织模型，例如草图、拉伸、旋转、孔、圆角和倒角等。

一个安装板可以由如下特征序列构建。

![基于特征序列的 CAD 建模过程](assets/07-ai-driven-industrial-design/06-feature-sequence.svg)

*矩形草图（Sketch）、拉伸特征（Extrude）、安装孔特征（Hole）。*

参数描述尺寸及可调整属性，特征描述建模操作，约束描述参数和几何元素必须满足的关系。

这三个方面共同体现了设计意图（Design Intent）。例如，四个安装孔并不是四个任意位置的圆柱形切除区域，而是需要始终保持对称分布、相同孔径及指定安装边距的工程特征。

### 3.4 几何结果与设计历史

CAD 模型可以从两个层次理解。

| 层次 | 保存内容 | 主要作用 |
|---|---|---|
| 设计历史 | 参数、约束、草图、特征操作 | 修改、重新计算与设计复用 |
| 几何结果 | 实体、曲面、拓扑关系 | 工程交换、计算与分析 |

同一个几何模型可以通过不同的建模操作序列生成。因此，仅根据最终几何结果，通常无法唯一恢复原始的设计历史。

这也是为什么 AI 工业设计系统不仅应该保存最终的 STEP 文件，还应尽可能保存参数定义、CAD 源程序或特征序列。

### 3.5 常见 CAD 与三维文件格式

| 文件格式 | 主要内容 | 适用场景 |
|---|---|---|
| STEP | 精确几何、拓扑及相关产品数据 | CAD 模型交换 |
| IGES | 曲线、曲面及其他工程几何 | 传统工程模型交换 |
| FCStd | FreeCAD 原生文档 | 保留原生模型及设计信息 |
| DXF | 二维及部分三维工程绘图数据 | 工程图、加工轮廓 |
| STL | 三角网格表面 | 3D 打印、网格交换 |
| OBJ | 多边形网格及材质关联 | 三维模型交换 |
| glTF / GLB | 面向运行时的三维资产 | Web 渲染、数字孪生 |
| Python / SCAD | 程序化建模源代码 | 参数化编辑、模型重新生成 |

其中，STEP 是工程模型交换的常用格式，但普通 STEP 导入导出流程通常不能完整保留原 CAD 软件中的特征历史与参数约束。

GLB 更适合浏览器加载和三维展示，而不应被视为工业 CAD 源模型的替代品。参见 [OCCT 官方文档](https://dev.opencascade.org/doc/overview/html/)与 [Khronos glTF 规范](https://registry.khronos.org/glTF/)。

因此，一个面向 Web 的工业设计应用通常需要同时维护三类产物：

- CAD 源程序或原生文档，用于编辑与重新构建；
- STEP 等工程文件，用于精确几何交换；
- GLB 等可视化文件，用于前端三维展示。

## 4. 程序化 CAD 与几何建模工具

### 4.1 什么是程序化 CAD

程序化 CAD（Programmatic CAD）是通过编程语言描述几何对象、建模操作、参数关系和装配结构，并由几何引擎执行程序生成 CAD 模型。

传统 CAD 软件主要通过图形界面操作，而程序化 CAD 可以将模型构建过程转换为代码。

![传统交互式 CAD 与程序化 CAD](assets/07-ai-driven-industrial-design/07-cad-tool-modes.svg)

*传统交互式 CAD 通过鼠标、菜单、草图与特征工具进行建模；程序化 CAD 通过代码定义参数、几何操作及模型结构。界面为概念示意，非真实软件截图。*

![CQ-editor 程序化 CAD 编辑器](assets/07-ai-driven-industrial-design/cq-editor-screenshot.png)

*程序化 CAD 编辑器实例，来源：[CQ-editor 项目截图](https://github.com/CadQuery/CQ-editor/blob/master/screenshots/screenshot1.png)。*

程序化 CAD 与大语言模型具有较好的技术适配性，因为 LLM 可以生成和修改代码，而 CAD 内核能够将代码转换为确定性的几何结果。

此外，代码具有较好的版本管理、自动化测试、参数复用及批量执行能力，能够自然融入现代软件开发体系。

### 4.2 常见开源 CAD 工具

| 工具 | 类型 | 核心能力 | 推荐用途 |
|---|---|---|---|
| [Open CASCADE](https://github.com/Open-Cascade-SAS/OCCT) | C++ 几何内核 | B-Rep、曲面、布尔运算 | 底层几何计算 |
| [FreeCAD](https://github.com/FreeCAD/FreeCAD) | 桌面 CAD 软件 | 参数化文档、工程建模、Python API | 综合 CAD 自动化 |
| [CadQuery](https://github.com/CadQuery/cadquery) | Python 建模库 | 参数化实体、特征操作、装配 | 后端 CAD 服务 |
| [build123d](https://github.com/gumyr/build123d) | Python 建模库 | 构建器模式、代数建模、B-Rep | 程序化 CAD 与 AI 生成 |
| [OpenSCAD](https://github.com/openscad/openscad) | 脚本化 CAD 软件 | CSG、二维轮廓拉伸 | 脚本建模、3D 打印 |
| [Blender](https://github.com/blender/blender) | 三维创作软件 | 网格编辑、动画与渲染 | 可视化、几何后处理 |

![基于 OCCT 的 CAD 软件技术体系](assets/07-ai-driven-industrial-design/08-occt-stack.svg)

*基于 OCCT 的 CAD 软件技术体系。*

FreeCAD 提供相对完整的交互式 CAD 软件环境，而 CadQuery 与 build123d 更适合以 Python 程序形式嵌入后端服务。OpenSCAD 则采用独立的脚本建模体系，并不依赖上述 OCCT 技术栈。

对于以 Python、FastAPI 和 Agent 为主的 AI 全栈开发工程师，建议优先掌握 CadQuery 或 build123d 中的一种，不需要同时深入学习所有工具。

### 4.3 使用 CadQuery 创建参数化模型

CadQuery 是一个基于 Python 的参数化 CAD 建模库，通过工作平面、几何选择器和建模操作实现三维实体构建。参见 [CadQuery 官方文档](https://cadquery.readthedocs.io/en/stable/)和 [示例](https://cadquery.readthedocs.io/en/stable/examples.html)。

下面以四孔安装板为例。

安装依赖：

```bash
uv add cadquery
```

定义参数化建模函数：

```python
import cadquery as cq


def create_mounting_plate(
    length: float = 120,
    width: float = 80,
    thickness: float = 10,
    hole_diameter: float = 8,
    edge_margin: float = 15,
) -> cq.Workplane:

    hole_positions = [
        (x, y)
        for x in (
            -length / 2 + edge_margin,
            length / 2 - edge_margin,
        )
        for y in (
            -width / 2 + edge_margin,
            width / 2 - edge_margin,
        )
    ]

    plate = (
        cq.Workplane("XY")
        .box(length, width, thickness)
        .faces(">Z")
        .workplane()
        .pushPoints(hole_positions)
        .hole(hole_diameter)
    )

    return plate


plate = create_mounting_plate()

plate.export("mounting_plate.step")
plate.export("mounting_plate.stl")
```

上述代码包含以下几个核心概念。

| API | 作用 |
|---|---|
| `Workplane("XY")` | 定义初始工作平面 |
| `box()` | 创建长方体实体 |
| `faces(">Z")` | 选择顶部面 |
| `workplane()` | 基于选择的面建立工作平面 |
| `pushPoints()` | 设置后续特征操作的位置 |
| `hole()` | 创建孔特征 |
| `export()` | 导出几何模型 |

当需要生成不同尺寸的安装板时，不必重新编写建模程序，只需要修改函数参数。

```python
plate = create_mounting_plate(
    length=160,
    width=100,
    thickness=12,
    hole_diameter=10,
    edge_margin=20,
)
```

这里体现了程序化 CAD 的核心价值：**一个建模程序可以表示一个参数化产品族，而不仅是一个固定的三维模型。**

上述代码假设输入参数已经通过验证，实际应用还需要增加尺寸范围、孔位冲突及几何结果检查。

### 4.4 程序化建模中的布尔运算

布尔运算（Boolean Operations）是实体几何建模中的基础操作，包括并集、差集和交集。

![三种基本实体布尔运算](assets/07-ai-driven-industrial-design/09-boolean-operations.svg)

*以二维截面示意三种基本实体布尔运算。*

在 CadQuery 中，可以通过相应 API 执行布尔运算。

```python
a = cq.Workplane("XY").box(40, 40, 10)

b = (
    cq.Workplane("XY")
    .cylinder(20, 10)
)

union = a.union(b)
difference = a.cut(b)
intersection = a.intersect(b)
```

复杂 CAD 模型可以通过基础几何体、草图、特征操作以及布尔运算组合构建。

需要注意，布尔运算在工程软件中并非总能成功。例如，重合面、极小特征、不合理的建模容差以及退化几何都可能导致计算失败。因此，程序化 CAD 服务必须处理几何内核的执行异常。

### 4.5 CAD 装配建模

工业产品通常不是单一实体，而是由多个零部件组成的装配体。

![CAD 装配模型的爆炸视图与剖面示意](assets/07-ai-driven-industrial-design/10-assembly-model.svg)

CAD 装配模型需要描述：

| 组成内容 | 作用 |
|---|---|
| Part | 零部件几何定义 |
| Instance | 零部件在装配体中的实例 |
| Transform | 零部件的位置与姿态 |
| Mate / Constraint | 装配配合关系及几何约束 |
| Joint | 零部件之间允许的相对运动 |
| BOM | 零部件清单及数量 |

装配设计与简单的三维场景组合不同。仅将多个模型放置在指定位置，并不代表已经建立了正确的装配约束。

对于需要运动能力的机械装置，还需要进一步定义关节类型、运动轴、运动范围等信息。相关场景组织、设备接口及运动行为建模参见 [IND-06《数字孪生与工业仿真》](06-digital-twin-and-simulation.md)。

### 4.6 程序化 CAD 的主要局限

程序化 CAD 虽然适合自动化建模，但仍然存在一些工程问题。

| 问题 | 说明 |
|---|---|
| 拓扑命名问题 | 模型修改后，原有面或边的引用可能失效 |
| 几何运算失败 | 复杂布尔运算及圆角操作可能失败 |
| 参数组合失效 | 单独合理的参数组合后可能导致几何冲突 |
| 复杂自由曲面 | 建模难度可能高于简单机械零部件 |
| 设计意图缺失 | 程序能够执行，但未必符合实际工程目的 |
| 格式转换损失 | 导出后可能丢失原始参数、历史与约束 |

例如，通过 `edges().item(5)` 选取某条边并进行圆角处理，当几何模型改变后，第六条边可能已经不再是原先需要处理的边。

因此，应尽可能采用具有明确几何语义的选择方式、稳定的特征引用，以及参数变化后的自动回归测试。

## 5. Text-to-CAD 与多模态 CAD 生成

### 5.1 Text-to-CAD 的基本原理

Text-to-CAD 是指根据自然语言描述自动生成 CAD 模型的技术。

其核心问题不是简单的文本到三维形状映射，而是如何将自然语言中的设计意图转换为可执行的几何建模操作。

例如，用户提出需求：

> 设计一个长度 120 mm、宽度 80 mm、厚度 10 mm 的矩形安装板，在四角分别设置直径 8 mm 的通孔，孔中心距离相邻边缘均为 15 mm。

系统需要依次完成需求理解、参数提取、建模策略选择、程序构建和几何验证。

![具有执行反馈的 Text-to-CAD 技术流程](assets/07-ai-driven-industrial-design/11-text-to-cad-flow.svg)

*具有执行反馈的 Text-to-CAD 技术流程。*

### 5.2 Text-to-CAD 的主要技术路线

目前可以将 CAD 生成技术归纳为四类主要路线。

| 技术路线 | 生成目标 | 主要特点 |
|---|---|---|
| 直接几何生成 | Mesh、B-Rep 等几何表示 | 直接获得形状，但设计历史可能缺失 |
| CAD 操作序列生成 | 草图、拉伸等结构化操作 | 保留一定程度的建模过程 |
| CAD 代码生成 | Python、OpenSCAD 等程序 | 便于执行、修改和工程集成 |
| 参数与模板生成 | 参数化模板及参数值 | 可控性较高，适用范围相对有限 |

![CAD 生成的四类技术路线](assets/07-ai-driven-industrial-design/12-generation-routes.svg)

**CAD 操作序列生成**主要研究如何将 CAD 建模操作编码为适合深度学习模型处理的序列。

代表性研究 [DeepCAD](https://github.com/ChrisWu1997/DeepCAD)（ICCV 2021）使用 CAD 操作序列描述模型；[Text2CAD](https://github.com/SadilKhan/Text2CAD)（NeurIPS 2024）进一步研究根据不同详细程度的自然语言描述生成参数化 CAD 操作序列。

**CAD 代码生成**更加适合通用大语言模型应用开发。系统可以直接使用 LLM 生成 CadQuery、build123d 或 OpenSCAD 程序，再调用相应几何引擎执行。

**参数与模板生成**适合已有标准产品族的工业场景。例如，企业已经定义了传送带、支架、工作台等参数化模板，AI 只需要根据需求选择模板并填写参数，而不必重新生成完整建模程序。

对于 AI 全栈开发岗位，应重点关注后两种技术路线及其工程组合方式。

### 5.3 参数模板优先与开放式代码生成

模板生成与代码生成并不是互相排斥的方案。

以工业设备资产生成系统为例，可以首先在已有资产库中搜索满足需求的模型，如果没有完全匹配的资产，则尝试修改参数化模板，最后才考虑生成新的 CAD 程序。

![优先复用资产和模板的 CAD 生成策略](assets/07-ai-driven-industrial-design/13-reuse-first.svg)

*从高可控性复用逐步过渡到开放式生成。*

这种分层设计能够减少重复建模、降低生成成本，并提高模型的可预测性。

在标准化产品设计和工业资产管理场景中，优先复用经过验证的已有模型，往往比每次使用 LLM 从头生成模型更加合理。

### 5.4 多模态 CAD 生成

多模态 CAD 生成可以进一步利用参考图像、手绘草图、工程图纸和三维扫描数据辅助建模。

![手绘草图、工程图纸与 CAD 模型](assets/07-ai-driven-industrial-design/14-multimodal-input.svg)

*不同设计信息及模型形态的示意，并非同一零件的实际转换结果。*

不同输入能够提供不同类型的工程信息。

| 输入类型 | 可提供的信息 | 主要局限 |
|---|---|---|
| 自然语言 | 功能、尺寸、设计意图 | 描述可能不完整 |
| 单张参考图像 | 外观及可见结构 | 深度及隐藏结构不明确 |
| 多视角图像 | 更完整的几何外观 | 仍可能缺少精确尺寸 |
| 工程图纸 | 视图、尺寸、公差及技术要求 | 需要图纸解析与视图关联 |
| 点云 | 实际物体的表面几何 | 存在噪声、遮挡及语义缺失 |
| 现有 CAD 模型 | 精确几何及已有设计结构 | 设计历史可能不可用 |

多模态模型能够辅助识别结构和尺寸，但不能直接保证几何重建的正确性。

例如，仅根据一张产品照片通常无法准确确定内部结构、绝对尺寸及材料属性。系统应该区分已明确的工程参数、推断得到的参数和仍需用户确认的参数，而不是无依据地补全设计信息。

多模态模型的通用应用原理参见 [LM-09《多模态模型应用》](../05-llm/09-multimodal-models.md)。

### 5.5 设计修改与增量生成

实际工程设计往往是一个持续迭代的过程，而非一次性生成。

例如：

> 保持安装孔的位置不变，将安装板厚度从 10 mm 修改为 12 mm。

系统应该优先修改已有模型的 `thickness` 参数，而不是重新生成完整的 CAD 代码。

| 修改方式 | 适用情况 |
|---|---|
| 参数修改 | 尺寸、孔径、间距等变化 |
| 特征修改 | 新增孔、删除倒角、改变拉伸方向 |
| 程序修改 | 复杂结构及建模逻辑变化 |
| 完整重新生成 | 产品结构或设计需求发生根本变化 |

增量修改的关键是保留用户没有要求改变的设计内容，并在修改完成后重新检查相关约束。

因此，CAD Agent 的编辑能力不仅取决于模型的代码生成能力，还取决于系统是否维护了可追踪的参数、特征、版本及设计状态。

## 6. 工业设计 Agent

### 6.1 从 CAD 生成模型到设计 Agent

单次 Text-to-CAD 调用通常只负责将需求转换为 CAD 模型。而工业设计 Agent 需要进一步完成复杂任务中的需求分析、工具选择、模型构建、结果检查、异常修复与方案迭代。

例如，用户提出：

> 设计一个用于安装工业传感器的支架，底部需要与现有工作台连接，上方安装传感器，并保证安装位置可调节。

这一任务涉及的不仅是几何生成，还包括传感器尺寸查询、工作台安装接口识别、结构选择、调节机构设计以及装配检查。

![工业设计 Agent 的参考架构](assets/07-ai-driven-industrial-design/15-design-agent.svg)

*工业设计 Agent 的参考架构。*

这里的 Agent 是专业设计工具的组织者，而不是替代几何内核、工程分析软件和工业知识库。

### 6.2 结构化设计需求

工业设计 Agent 不应该始终以原始自然语言作为唯一的任务状态，而应该将需求转换为结构化设计规范（Design Specification）。

例如，四孔安装板的结构化描述可以设计为：

```json
{
  "part_type": "mounting_plate",
  "unit": "mm",
  "parameters": {
    "length": 120,
    "width": 80,
    "thickness": 10,
    "hole_diameter": 8,
    "edge_margin": 15
  },
  "features": [
    {
      "type": "through_hole",
      "count": 4,
      "pattern": "rectangular"
    }
  ],
  "constraints": {
    "min_edge_clearance": 5,
    "symmetric_holes": true
  },
  "material": null,
  "output_formats": [
    "step",
    "glb"
  ]
}
```

结构化设计规范是连接需求理解与几何执行的重要中间表示。

它可以用于参数验证、模板匹配、建模程序生成、结果检查以及设计版本管理。尚未确定的材料参数保留为空，而不是由模型随意指定。

结构化输出和数据契约的实现参见：

[LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)、[BE-06《数据建模与数据验证》](../03-backend/06-pydantic.md)。

### 6.3 面向 Agent 的 CAD 工具体系

工业设计 Agent 需要调用一组职责明确的专业工具。

| 工具 | 核心职责 |
|---|---|
| `search_cad_assets` | 检索已有 CAD 模型 |
| `get_asset_parameters` | 获取参数化模板定义 |
| `build_parametric_model` | 根据模板及参数生成模型 |
| `execute_cad_script` | 在隔离环境中执行 CAD 程序 |
| `inspect_geometry` | 获取尺寸、体积、实体及几何特征 |
| `validate_geometry` | 检查几何有效性 |
| `check_assembly` | 检查装配及干涉 |
| `run_engineering_analysis` | 执行指定工程分析任务 |
| `render_model` | 生成模型预览图 |
| `export_cad_model` | 导出工程模型及可视化文件 |
| `save_design_revision` | 保存设计版本及关联产物 |

工具可以采用 Python Function、REST API 或 MCP Server 的方式对外提供能力。

一般而言，低层 CAD 内核包含大量细粒度几何操作，但不一定需要将每个几何操作都直接封装为 Agent Tool。更合理的方式是提供具有明确任务语义的工具，并在受控的建模程序中组织低层操作。

例如，使用 `build_parametric_model` 完成一次模板实例化，通常比让 Agent 分别调用几十次草图、拉伸和布尔运算工具更加高效。

### 6.4 设计 Agent 的执行流程

工业设计 Agent 可以采用有状态工作流组织任务。

![设计生成与验证闭环](assets/07-ai-driven-industrial-design/16-agent-workflow.svg)

*设计生成与验证闭环。修复次数、时间或成本达到上限时，应终止自动迭代并返回人工处理。*

这种执行机制与一般 Agent 的执行反馈循环一致，但工业设计更加依赖确定性的外部验证工具。

对于较为简单的零件，可以采用单 Agent 加工作流的方式。对于复杂装备设计，可以进一步将任务划分为总体设计、零部件建模、装配设计及工程验证等角色。

多智能体架构并非必需。只有当设计任务确实存在相对独立的专业职责和子任务时，才有必要引入多智能体协作。

相关通用执行机制参见 [AG-02《任务规划与工作流编排》](../07-agent/02-planning-and-workflows.md) 和 [AG-09《多智能体系统》](../07-agent/09-multi-agent.md)。

### 6.5 设计状态与版本管理

一个工业设计任务通常需要维护以下状态。

```python
from typing import TypedDict, Any


class DesignState(TypedDict):
    task_id: str
    requirements: dict[str, Any]
    design_spec: dict[str, Any]
    selected_template: str | None
    cad_script: str | None
    artifact_ids: list[str]
    validation_results: dict[str, Any]
    revision_id: str | None
    iteration: int
    status: str
```

系统应当区分设计任务状态、CAD 执行状态、设计验证状态及工程审批状态。

例如：

- CAD 程序执行成功，不代表几何模型符合设计要求；
- 几何模型通过检查，不代表满足工程性能要求；
- 工程分析通过，不代表已经获得正式制造批准。

设计历史还应该支持版本对比、回滚和重新执行。

如果用户修改某项设计参数，系统需要能够确定此次修改基于哪个版本、改变了哪些内容，以及哪些验证结果需要重新计算。

## 7. CAD 生成结果的验证与设计优化

### 7.1 工业设计结果的分层验证

CAD 生成结果不能仅通过视觉效果评价。

一个看起来合理的机械零件可能存在尺寸错误、实体无效、装配冲突、承载能力不足或不可制造等问题。

![工业设计结果的分层验证体系](assets/07-ai-driven-industrial-design/17-validation-layers.svg)

*工业设计结果的分层验证体系，越往上越接近实际工程交付。*

对于 AI 生成的 CAD 模型，至少需要验证程序能否执行、几何是否有效、尺寸和特征是否满足需求。后续验证深度应根据模型的实际用途和风险确定。

### 7.2 参数约束验证

在执行 CAD 程序之前，应首先检查输入参数是否合法。

对于前文中的安装板，设长度为 $L$，宽度为 $W$，厚度为 $T$，孔径为 $D$，孔中心至边缘的距离为 $M$。

基本尺寸约束为：

$$
L>0,\quad W>0,\quad T>0,\quad D>0
$$

为了保证孔不超出边界：

$$
M>\frac{D}{2}
$$

为了保证相邻孔不发生重叠：

$$
L-2M>D
$$

$$
W-2M>D
$$

如果规定孔的边缘与安装板外边缘之间必须保留最小距离 $C_{\min}$，则还应满足：

$$
M-\frac{D}{2}\geq C_{\min}
$$

使用 Pydantic 可以在数据进入 CAD 执行环境之前进行验证。

```python
from pydantic import BaseModel, Field, model_validator


class PlateSpec(BaseModel):
    length: float = Field(gt=0)
    width: float = Field(gt=0)
    thickness: float = Field(gt=0)
    hole_diameter: float = Field(gt=0)
    edge_margin: float = Field(gt=0)

    min_clearance: float = Field(default=5, gt=0)

    @model_validator(mode="after")
    def validate_geometry_constraints(self):
        d = self.hole_diameter
        m = self.edge_margin

        if m - d / 2 < self.min_clearance:
            raise ValueError("孔至外边缘距离不足")

        if self.length - 2 * m <= d:
            raise ValueError("长度方向安装孔重叠")

        if self.width - 2 * m <= d:
            raise ValueError("宽度方向安装孔重叠")

        return self
```

这里的检查针对特定四孔安装板模板，不能直接用于所有工业零件。

这类确定性约束应当由程序检查，而不应该完全依赖 LLM 判断。

### 7.3 几何有效性与尺寸验证

CAD 内核通常提供实体有效性、拓扑及几何属性检查能力。例如，Open CASCADE 提供 `BRepCheck_Analyzer`，用于检查几何形状及其子结构的有效性。参见 [BRepCheck_Analyzer 类参考](https://dev.opencascade.org/doc/refman/html/class_b_rep_check___analyzer.html)。

通过 CadQuery，可以进一步检查生成模型的实体数量、包围盒和体积。

```python
import math
import cadquery as cq


def validate_plate(
    model: cq.Workplane,
    spec: PlateSpec,
) -> dict:
    shape = model.val()
    bbox = shape.BoundingBox()

    expected_volume = (
        spec.length * spec.width
        - math.pi * spec.hole_diameter ** 2
    ) * spec.thickness

    checks = {
        "valid_shape": shape.isValid(),

        "single_solid": model.solids().size() == 1,

        "correct_length": math.isclose(
            bbox.xlen, spec.length, abs_tol=1e-4
        ),

        "correct_width": math.isclose(
            bbox.ylen, spec.width, abs_tol=1e-4
        ),

        "correct_thickness": math.isclose(
            bbox.zlen, spec.thickness, abs_tol=1e-4
        ),

        "correct_volume": math.isclose(
            shape.Volume(),
            expected_volume,
            rel_tol=1e-6,
        ),
    }

    return {
        "passed": all(checks.values()),
        "checks": checks,
        "actual_volume_mm3": shape.Volume(),
    }
```

此处四个圆形通孔的理论体积计算为：

$$
V=LWT-4\pi\left(\frac{D}{2}\right)^2T
$$

整理得到：

$$
V=(LW-\pi D^2)T
$$

通过理论计算与 CAD 内核计算结果的比较，可以发现某些缺孔、尺寸不一致或额外几何修改问题。

但是，体积正确并不能证明所有孔的位置均正确。因此，完整验证还需要识别孔的几何特征，并检查实际孔径、轴向、中心坐标及贯穿情况。

示例中的计算容差仅用于说明程序验证机制，不代表实际产品的制造公差。

### 7.4 装配验证与可制造性检查

对于多个零部件组成的产品，还需要检查装配关系。

![装配干涉检查与可制造性检查](assets/07-ai-driven-industrial-design/18-assembly-and-dfm.svg)

*装配干涉检查用于识别不允许的实体重叠、运动冲突及安装空间不足；可制造性检查用于检查刀具可达性、最小壁厚、加工特征及工艺约束。*

装配验证可以涉及接口匹配、螺栓孔位、配合间隙、运动范围和碰撞检测等内容。

可制造性验证（Design for Manufacturing，DFM）则需要结合实际加工方式。例如，数控铣削、注塑、钣金加工和增材制造具有不同的设计约束。

即使同一个 CAD 模型在几何上完全有效，也不一定适合指定的制造工艺。

### 7.5 CAE 分析与设计优化

当设计涉及强度、变形、振动或热性能要求时，可以通过 CAE 工具进行进一步验证。

![有限元应力与位移分析示意](assets/07-ai-driven-industrial-design/19-cae-checks.svg)

*有限元应力与位移分析的概念示意，非真实求解结果。*

典型的工程分析过程包括材料定义、网格划分、载荷设置、边界条件设置、数值求解及结果分析。

需要注意，CAE 输出结果的可信性不仅取决于求解器是否成功执行，还取决于材料、载荷、约束、网格和物理模型是否合理。

在此基础上，可以进一步构建设计优化闭环。

设设计变量为：

$$
\mathbf{x}=(x_1,x_2,\ldots,x_n)
$$

优化问题可以表示为：

$$
\min_{\mathbf{x}} f(\mathbf{x})
$$

同时满足：

$$
g_i(\mathbf{x})\leq 0,\quad i=1,\ldots,m
$$

其中，设计变量可以是零件尺寸、壁厚、孔位等参数，目标函数可以是质量、成本或变形量，约束条件可以是强度、空间尺寸及制造要求。

![参数生成、数值分析与优化算法形成闭环](assets/07-ai-driven-industrial-design/20-optimization-loop.svg)

大语言模型可以辅助确定优化目标、组织任务及解释结果，但是具体的数值搜索应交由优化算法执行。

### 7.6 CAD 生成系统的评测指标

工业设计 Agent 的评测应该同时关注模型质量和系统执行过程。

| 指标 | 评价内容 |
|---|---|
| Execution Rate | CAD 程序成功执行的比例 |
| Valid Geometry Rate | 成功生成有效几何的比例 |
| Requirement Satisfaction | 设计需求满足程度 |
| Dimensional Error | 目标尺寸与实际尺寸之间的误差 |
| Feature Accuracy | 孔、槽、倒角等特征的正确性 |
| Assembly Success Rate | 装配约束及功能要求的满足比例 |
| Edit Success Rate | 修改指令的正确完成比例 |
| Parameter Robustness | 参数变化后模型仍能正确构建的比例 |
| Engineering Pass Rate | 通过指定工程分析的比例 |
| Task Cost | 完成任务的时间、Token 与计算成本 |

对于具有参考模型的任务，还可以使用 Chamfer Distance、IoU 等指标比较几何相似度。

但几何相似度不能替代工程要求验证。例如，两个安装板整体外观非常相似，但安装孔的位置偏差可能导致其中一个无法装配。

评测时还需要明确各指标的统计分母、验证条件和适用任务，避免将生成成功率、几何有效率和工程任务成功率混为一谈。

## 8. AI 工业设计全栈系统架构

### 8.1 总体架构

一个面向自然语言 CAD 生成与设计编辑的 Web 应用，可以采用前后端分离架构。

![AI 工业设计全栈应用参考架构](assets/07-ai-driven-industrial-design/21-fullstack-architecture.svg)

*AI 工业设计全栈应用参考架构。*

各层应当具有明确的技术职责，而不是将模型生成、CAD 执行、文件存储和用户管理全部集中到 Agent 内部。

### 8.2 前端交互设计

与传统 AI 对话应用相比，工业设计应用还需要支持三维模型交互及参数编辑。

![CADAM 自然语言 CAD Web 应用界面](assets/07-ai-driven-industrial-design/cadam-screenshot.jpeg)

*以 CADAM 为代表的自然语言 CAD Web 应用界面参考。来源：[CADAM 项目截图](https://github.com/Adam-CAD/CADAM/blob/master/public/screenshot-2.jpeg)。*

典型前端界面包含以下组成部分。

| 功能区域 | 核心功能 |
|---|---|
| AI 对话面板 | 输入设计需求、参考图片及修改指令 |
| 三维视图 | 模型旋转、缩放、选择及预览 |
| 参数面板 | 编辑长度、宽度、孔径等参数 |
| CAD 代码面板 | 查看及修改程序化建模代码 |
| 设计结构面板 | 展示零部件及特征结构 |
| 验证结果面板 | 显示尺寸检查、执行错误及工程分析结果 |
| 历史版本面板 | 查看设计版本、差异及回滚 |
| 文件导出功能 | 下载 STEP、STL、GLB 等文件 |

参数面板中的简单修改应优先直接触发 CAD 程序重新执行，不需要每次重新调用 LLM。只有当修改涉及复杂设计意图、结构变化或新的特征操作时，才交由 Agent 处理。

这也是将 AI 生成与传统软件交互结合的重要工程原则。

### 8.3 CAD 后端服务与任务接口

由于 CAD 构建、复杂布尔运算和工程分析可能耗费较长时间，因此可以将它们设计为异步任务。

| API | 功能 |
|---|---|
| `POST /designs` | 创建设计项目 |
| `POST /designs/{id}/generate` | 提交 CAD 生成任务 |
| `POST /designs/{id}/revise` | 根据修改指令创建候选版本 |
| `PATCH /designs/{id}/parameters` | 更新参数并提交重新构建任务 |
| `GET /jobs/{id}` | 查询任务状态 |
| `GET /jobs/{id}/events` | 订阅 SSE 执行事件 |
| `GET /designs/{id}/revisions` | 获取设计历史版本 |
| `GET /artifacts/{id}` | 获取模型文件信息 |
| `POST /revisions/{id}/validate` | 执行设计验证 |

其中，花费较长时间的生成接口可以返回 HTTP `202 Accepted`，并附带任务 ID。

前端通过 SSE 接收需求解析、CAD 执行、几何验证、模型转换等阶段的进度事件。

一般的 REST API、后台任务和 SSE 实现分别参见 [BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md)、[BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md) 和 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 8.4 工程设计数据管理

CAD 应用不仅需要保存对话记录，还需要保存模型的设计历史及工程文件。

![设计版本与工程产物的数据组织](assets/07-ai-driven-industrial-design/22-design-data.svg)

*设计版本与工程产物的数据组织示意。*

| 数据实体 | 主要内容 |
|---|---|
| `designs` | 设计名称、项目、创建者及当前版本 |
| `design_revisions` | 父版本、设计规范、参数、源代码引用 |
| `artifacts` | 文件类型、存储路径、哈希值及文件大小 |
| `validation_runs` | 验证类型、约束、结果及工具版本 |
| `design_jobs` | 执行状态、运行环境、耗时及错误信息 |

数据库主要保存结构化信息、文件元数据及关联关系，大型 CAD 文件、网格模型和仿真结果通常保存在对象存储中。

为了提高设计结果的可复现性，还应记录建模库版本、CAD 内核版本、执行配置及必要的随机种子。

### 8.5 CAD 执行隔离与安全

AI 生成的 Python CAD 程序本质上仍然是可执行代码，因此不能直接在拥有数据库凭据、业务数据和完整系统权限的后端进程中运行。

![CAD 执行隔离与安全](assets/07-ai-driven-industrial-design/23-execution-isolation.svg)

工程实现中应采用独立 Worker、低权限执行环境、资源限制及输出文件白名单等措施。

静态代码检查可以发现部分危险操作，但不能作为唯一的安全措施。对于开放式代码生成场景，应根据风险选择强化容器隔离、沙箱运行时或虚拟机隔离机制。

同时，设计程序执行权限与设计发布权限应相互独立。生成的设计文件应首先进入候选版本，不应未经验证和授权直接覆盖已经发布的生产设计。

相关机制参见 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)、[AG-12《Agent Infra 与智能体运行平台》](../07-agent/12-agent-infrastructure.md) 和 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 9. 代表性开源项目与技术选型

### 9.1 CADAM

![CADAM 开源 Text-to-CAD Web 应用](assets/07-ai-driven-industrial-design/cadam-screenshot.jpeg)

*来源：[CADAM 项目截图](https://github.com/Adam-CAD/CADAM/blob/master/public/screenshot-2.jpeg)。*

GitHub：[Adam-CAD/CADAM](https://github.com/Adam-CAD/CADAM)

CADAM 是一个开源 Text-to-CAD Web 应用，支持自然语言及参考图像输入、OpenSCAD 程序生成、参数编辑、浏览器三维预览和模型导出。

根据项目公开 [README](https://github.com/Adam-CAD/CADAM)，其技术体系包括 React、TypeScript、Three.js、OpenSCAD WebAssembly 以及 Supabase 等组件。

| 技术组件 | 作用 |
|---|---|
| React / TypeScript | 前端应用 |
| Three.js / React Three Fiber | 三维模型展示 |
| OpenSCAD WASM | 浏览器端 CAD 执行 |
| LLM API | CAD 程序生成与修改 |
| Supabase | 用户、数据及文件管理 |

CADAM 值得重点研究的并不是 OpenSCAD 语法本身，而是如何将 AI 对话、代码生成、参数化建模、实时预览和设计编辑整合到一个完整的 Web 应用中。

其公开版本所列导出格式主要包括 STL、SCAD 和 DXF。因此，如果项目主要面向需要 STEP 和 B-Rep 精确几何的机械设计场景，还需要进一步考虑基于 OCCT 的建模技术。

### 9.2 Text-to-CAD

![Text-to-CAD 项目展示图](assets/07-ai-driven-industrial-design/text-to-cad-preview.png)

*来源：[Text-to-CAD 项目公开展示图](https://github.com/earthtojake/text-to-cad/blob/main/apps/docs/public/social-preview-products.png)。*

GitHub：[earthtojake/text-to-cad](https://github.com/earthtojake/text-to-cad)

该项目采用 Agent 插件、Skills 与本地工具相结合的方式，将程序化 CAD 建模能力接入 AI Coding Agent。

根据当前公开[项目说明](https://github.com/earthtojake/text-to-cad)，其 CAD 模型主要通过 build123d 和 Open CASCADE 构建，并支持工程文件导出、制造检查、应力分析、工程绘图及三维渲染等工作流。

该项目具有较高的 Agent 工程参考价值，尤其适合研究：

- 如何将专业 CAD 建模知识封装为 Agent Skills；
- 如何通过 CLI 组织 CAD 生成、验证与文件转换；
- 如何将模型生成、工程分析和制造检查组合成工作流；
- 如何利用执行错误和工程检查结果驱动 Agent 修复。

需要区分该工程项目与前文 NeurIPS 2024 的 Text2CAD 研究论文，两者名称相似，但采用的技术路线和项目定位不同。

### 9.3 CadQuery 与 build123d

![CadQuery 参数化零件示例](assets/07-ai-driven-industrial-design/cadquery-example.png)

*[CadQuery](https://github.com/CadQuery/cadquery) 以工作平面和链式 API 为主要建模方式。图源：[CadQuery 文档截图](https://github.com/CadQuery/cadquery/blob/master/doc/_static/parametric-pillowblock-screencap.png)。*

![CadQuery 与 build123d 建模风格](assets/07-ai-driven-industrial-design/24-library-styles.svg)

*[build123d](https://github.com/gumyr/build123d) 支持构建器模式与代数建模模式。两种 Python 建模风格的概念示意，非实际执行截图。*

两者均采用 Python 程序化建模方式，适合构建独立 CAD 后端服务。主要差异在于 API 设计及建模操作的组织方式。

例如，build123d 支持通过 `with` 语句组织建模上下文，也支持使用几何对象及运算符表达模型构建过程。参见 [build123d 官方文档](https://build123d.readthedocs.io/en/stable/)。

| 对比维度 | CadQuery | build123d |
|---|---|---|
| 编程语言 | Python | Python |
| 几何内核 | OCCT | OCCT |
| 建模风格 | Workplane、链式调用 | Builder、Algebra |
| 参数化设计 | 支持 | 支持 |
| STEP 导出 | 支持 | 支持 |
| 后端服务集成 | 适合 | 适合 |
| LLM 代码生成 | 可采用 | 可采用 |

两者不必同时作为主力建模库。实际选型时应结合目标零件类型、装配需求、API 易用性以及大语言模型的代码生成效果进行测试。

### 9.4 推荐技术栈

| 技术层 | 推荐技术 |
|---|---|
| 前端框架 | React + TypeScript |
| 三维渲染 | Three.js / React Three Fiber |
| 代码编辑 | Monaco Editor |
| 后端服务 | Python + FastAPI |
| CAD 建模 | CadQuery / build123d |
| 几何内核 | Open CASCADE |
| 桌面 CAD 集成 | FreeCAD Python API |
| Agent 框架 | LangGraph / OpenAI Agents SDK |
| 专业工具接入 | MCP / REST API / CLI |
| 资产检索 | PostgreSQL + pgvector |
| 文件管理 | S3 兼容对象存储 |
| 异步任务 | Celery / Redis |
| 工程分析 | CalculiX 等专业求解器 |
| 运行部署 | Docker + 独立执行 Worker |

对于学习 AI 工业设计全栈开发，建议重点研究以下三个项目。

| 项目 | 学习重点 |
|---|---|
| CADAM | AI 工业设计产品的完整交互体验 |
| Text-to-CAD | Agent、Skills 与专业设计工具的集成 |
| CadQuery / build123d | 参数化 CAD 的后端实现 |

FreeCAD 可以作为复杂 CAD 文件处理、桌面软件自动化和综合工程设计能力的补充。

## 10. 常见工程问题与知识自检

### 10.1 常见工程问题

| 问题 | 核心原因与解决思路 |
|---|---|
| LLM 生成的 CAD 程序无法执行 | 提供准确的 API 文档、建模示例及执行错误反馈 |
| CAD 程序执行成功但结果错误 | 增加结构化需求、尺寸与特征验证 |
| 修改参数后模型构建失败 | 定义参数合法域，避免脆弱的拓扑引用 |
| 前端显示正确但 STEP 模型错误 | 区分显示模型与工程模型，验证导出后的工程几何 |
| AI 修改了用户未要求改变的结构 | 使用增量编辑、版本对比及不变约束 |
| 多次生成得到不同的几何结果 | 保存程序、参数、环境版本及模型调用记录 |
| 模型无法实际加工 | 引入面向指定制造工艺的 DFM 检查 |
| CAD 生成时间过长 | 优先使用模板、参数修改和异步执行 |
| CAD 文件缺少设计历史 | 保存源程序、原生文档及参数定义 |
| AI 输出的 CAE 结论不可靠 | 验证材料、载荷、边界条件和求解设置 |

### 10.2 知识自检

| 自检项目 | 掌握要求 |
|---|---|
| 能够解释 CAD、CAE、CAM 与 PLM 的区别。 | 了解 |
| 能够解释 B-Rep、CSG、Mesh 的区别。 | 熟悉 |
| 能够区分 CAD 几何与拓扑。 | 熟悉 |
| 能够解释参数化建模、特征建模与设计意图。 | 熟悉 |
| 理解 STEP、STL、GLB 及 CAD 源程序的不同用途。 | 熟悉 |
| 能够使用 CadQuery 或 build123d 构建简单参数化零件。 | 熟悉 |
| 理解 Text-to-CAD 的主要技术路线及适用边界。 | 熟悉 |
| 能够设计结构化工业设计需求及 CAD 工具接口。 | 熟悉 |
| 能够设计具有几何验证闭环的工业设计 Agent。 | 熟悉 |
| 理解几何有效性、工程性能与可制造性验证的区别。 | 熟悉 |
| 能够设计 AI 工业设计应用的前后端架构。 | 熟悉 |
| 理解 CAD 代码执行隔离及设计版本管理。 | 熟悉 |

对于 AI 全栈开发工程师，本篇最重要的知识不是独立实现 CAD 内核，也不是训练专门的 CAD 生成模型，而是掌握如何将**设计知识、参数化建模、专业工程工具、大语言模型与 Agent 执行机制**集成为可编辑、可验证、可追溯的工业设计系统。

## 参考资料

**官方文档与技术规范**

| 资料 | 主要内容 |
|---|---|
| [Open CASCADE Technology Documentation](https://dev.opencascade.org/doc/overview/html/) | CAD 几何内核与建模机制 |
| [FreeCAD Documentation](https://wiki.freecad.org/) | 参数化 CAD、Python 自动化 |
| [CadQuery Documentation](https://cadquery.readthedocs.io/en/stable/) | Python 程序化 CAD |
| [build123d Documentation](https://build123d.readthedocs.io/en/stable/) | Python 几何建模 |
| [OpenSCAD Documentation](https://openscad.org/documentation) | CSG 与脚本化 CAD |
| [Khronos glTF Registry](https://registry.khronos.org/glTF/) | 三维资产交换与渲染格式 |

**代表性研究与开源实现**

| 资料 | 主要内容 |
|---|---|
| [DeepCAD](https://github.com/ChrisWu1997/DeepCAD)，ICCV 2021 | CAD 操作序列的生成式建模 |
| [Text2CAD](https://github.com/SadilKhan/Text2CAD)，NeurIPS 2024 | 自然语言驱动的参数化 CAD 生成 |
| [CADAM](https://github.com/Adam-CAD/CADAM) | 开源 Text-to-CAD Web 应用 |
| [Text-to-CAD](https://github.com/earthtojake/text-to-cad) | 基于 Agent Skills 的工程设计工作流 |
| [CalculiX](https://www.calculix.de/) | 开源有限元分析工具 |

**图示与示例说明：** 教程架构图、流程图和概念图为自绘 SVG；原聊天中的部分检索配图无法获取原始文件，已用对应开源项目公开图像及自绘示意图替代，具体外部图像来源见图注。示例代码依据公开 API 文档编写，未在实际 CAD 运行环境中执行测试。配图不代表本教程实际生成或仿真的 CAD 实物结果。
