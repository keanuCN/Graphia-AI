<div align="center">

# Graphia AI

**图解大语言模型 · 交互式原理可视化实验室**

[English](./README.md) · [简体中文](./README.zh-CN.md)

![React](https://img.shields.io/badge/React-19-141413?style=flat-square&logo=react&logoColor=E8B84B)
![TypeScript](https://img.shields.io/badge/TypeScript-7-141413?style=flat-square&logo=typescript&logoColor=E05A33)
![Vite](https://img.shields.io/badge/Vite-8-141413?style=flat-square&logo=vite&logoColor=E8B84B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-141413?style=flat-square&logo=tailwindcss&logoColor=52C49B)
![纯前端运行](https://img.shields.io/badge/运行环境-100%25_浏览器本地-E05A33?style=flat-square)

</div>

---

**Graphia AI**（图解大语言模型）是一个面向大语言模型底层原理的**交互式可视化学习实验室**。通过可实时调节参数的分步动画，直观拆解从自回归 Token 采样、因果注意力机制，到 MoE 专家路由、MLA 显存压缩、RoPE 旋转位置编码与强化学习思考树（GRPO）的核心机制。

所有实验动画与数学计算均 **100% 在浏览器本地运行**，无需后端服务或任何模型 API 密钥。

---

## 核心特性

- **7 大交互式分步实验**：实时拖动温度、学习率、Top-K、上下文长度、旋转角度、验证预算等滑块，或切换因果遮挡与共享专家开关，观察公式、概率分布与向量几何的即时变化。
- **60/40 分栏实验台（Lab Stage）**：左侧为点阵交互实验区与底部平铺步骤条；右侧展示步骤讲解、2×2 实时状态遥测、步骤清单以及支持 `0.5×`–`2×` 倍速的播放控制栏。
- **精密仪器与学术专著视觉系统**：支持 **CARBON（深炭暗色 `#0D0E0D`）** 与 **PAPER（暖纸墨浅色 `#F3F0E8`）** 双极性一键切换；内置 3D 嵌套张量棱柱首屏画布、相位干涉谐波间奏、WAAPI 数字滚动表盘与右侧滑出式课程索引抽屉。
- **完整键盘快捷键**：支持 `Space` 播放/暂停、`←` / `→` 切换步骤、`Esc` 关闭抽屉或返回课程目录。
- **可验证的纯数学内核**：核心计算逻辑集中在 `src/utils/aiMath.ts`，并配有完整的单元测试覆盖。

---

## 课程矩阵（07 个交互实验）

| 编号 | 课程名称 | 分类 | 步骤数 | 核心交互控件 |
| :-: | :--- | :--- | :-: | :--- |
| `01` | **文本生成基础** (`generation`) | 文本生成 | 5 | 提示词切换、Softmax 温度滑块、随机采样指针重抽、自回归拼接续写 |
| `02` | **Transformer 注意力** (`attention`) | 文本生成 | 4 | 示例语句切换、因果遮挡开关、点击切换 Query Token、注意力温度滑块 |
| `03` | **模型预训练基础** (`training`) | 模型训练 | 5 | 交叉熵损失计算、学习率滑块、梯度更新前后概率与损失对比 |
| `04` | **MoE 专家路由** (`moe`) | 进阶架构 | 4 | 输入片段切换（代码/数学/中文/工具调用）、Top-K 滑块（`1–4`）、共享专家开关 |
| `05` | **MLA 缓存压缩** (`mla`) | 进阶架构 | 4 | 上下文长度滑块（`4K–128K`）、MHA / GQA / MLA 显存占用（GiB）实时对比 |
| `06` | **RoPE 旋转位置编码** (`rope`) | 进阶架构 | 4 | 每步转角（`°`）、位置间距、共同平移不变性验证（点积实时读数） |
| `07` | **RL 思考树** (`rl`) | 模型训练 | 4 | 点选优先验证候选、验证预算滑块、GRPO 组内相对均值偏差奖励条 |

---

## 本地运行与开发

### 环境要求

- **Node.js** 20+
- **npm**（或其他兼容包管理器）

### 安装与启动

```bash
# 克隆仓库
git clone https://github.com/keanuCN/Graphia-AI.git
cd Graphia-AI

# 安装依赖
npm install

# 启动本地开发服务器（默认端口 3000）
npm run dev
```

### 常用命令

| 命令 | 说明 |
| :--- | :--- |
| `npm run dev` | 启动 Vite 开发服务器（`http://localhost:3000`） |
| `npm run build` | 构建生产版本至 `dist/` 目录 |
| `npm run preview` | 本地预览构建后的生产产物 |
| `npm run lint` | 执行 TypeScript 静态类型检查（`tsc --noEmit`） |
| `npm test` | 运行核心数学引擎单元测试（`tsx --test src/utils/aiMath.test.ts`） |

---

## 目录结构

```text
Graphia-AI/
├── index.html                        # 页面入口与字体加载
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Hash 路由（#courses / #course/:id）、主题与进度状态
    ├── index.css                     # 基础样式重置与胶片颗粒层
    ├── styles/
    │   └── tokens.css                # Carbon / Paper 双主题设计令牌
    ├── data/
    │   └── courses.ts                # 7 门课程的元信息与分步脚本
    ├── utils/
    │   ├── aiMath.ts                 # Attention、Softmax、MoE、KV 缓存与 RoPE 计算引擎
    │   └── aiMath.test.ts            # 数学引擎单元测试
    └── components/
        ├── TopNav.tsx                # 顶部浮动 HUD（极性切换开关与实验目录入口）
        ├── IndexDrawer.tsx           # 右侧滑出式实验目录与学习进度抽屉
        ├── CourseHub.tsx             # 首页编排与 60/40 分栏实验台（LabStage）
        ├── CourseArt.tsx             # 各课程的工程图板 SVG 插画
        ├── TensorHeroCanvas.tsx      # 3D 嵌套张量棱柱与方位盘交互首屏画布
        ├── HarmonicInterlude.tsx     # 谐波相位干涉滚动分隔画布
        ├── LabPrimitives.tsx         # 原创徽标、L 型取景角标、滚动数字表盘与边框轨迹
        ├── Scene.tsx                 # 01–06 交互实验场景组件
        ├── ReasoningScene.tsx        # 07 RL 思考树与 GRPO 奖励可视化组件
        └── *.css                     # 布局与实验交互样式表
```

---

## 参与贡献

欢迎提交 Issue 或 Pull Request 完善现有实验或新增大模型原理模块：

1. Fork 本仓库并创建你的特性分支（`git checkout -b feat/your-module`）。
2. 提交前请确保测试、类型检查与构建全部通过：
   ```bash
   npm test && npm run lint && npm run build
   ```
3. 提交 Pull Request 并说明改动内容。
