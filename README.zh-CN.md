<div align="center">

# Graphia AI

**图解大语言模型 · 交互式原理可视化实验室**

[在线体验](https://keanucn.github.io/Graphia-AI/) · [English](./README.md) · [简体中文](./README.zh-CN.md)

[![在线体验](https://img.shields.io/badge/在线体验-GitHub_Pages-4FD1B0?style=flat-square&logo=githubpages&logoColor=0A0E17)](https://keanucn.github.io/Graphia-AI/)
![React](https://img.shields.io/badge/React-19-0A0E17?style=flat-square&logo=react&logoColor=C8D3E6)
![TypeScript](https://img.shields.io/badge/TypeScript-7-0A0E17?style=flat-square&logo=typescript&logoColor=5E87E8)
![Vite](https://img.shields.io/badge/Vite-8-0A0E17?style=flat-square&logo=vite&logoColor=C8D3E6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0A0E17?style=flat-square&logo=tailwindcss&logoColor=4FD1B0)
![纯前端运行](https://img.shields.io/badge/运行环境-100%25_浏览器本地-2246A6?style=flat-square)

</div>

---

**Graphia AI**（图解大语言模型）是一个面向大语言模型底层原理的**交互式可视化学习实验室**。通过可实时调节参数的分步动画，直观拆解从自回归 Token 采样、因果注意力机制，到 MoE 专家路由、MLA 显存压缩、RoPE 旋转位置编码与强化学习思考树（GRPO）的核心机制。

所有实验动画、图表与数学计算均 **100% 在浏览器本地运行**，无需后端服务或任何模型 API 密钥。

> **在线体验：** [https://keanucn.github.io/Graphia-AI/](https://keanucn.github.io/Graphia-AI/) — 打开浏览器即可直接使用，无需本地安装或配置。

<p align="center">
  <img src="./assets/readme/promo-preview.webp" width="100%" alt="Graphia AI 图解大语言模型交互实验室预览" />
</p>

## 界面预览

| 文本生成 · 看计算 | 前沿模型 · 双图解 A/B |
| :---: | :---: |
| ![文本生成看计算](./assets/readme/03-lab-generation.png) | ![前沿模型双图解](./assets/readme/05-models-ab.png) |
| **AI 词典 · 70 双语词条** | **发展时间轴 · 1943–2026** |
| ![AI 词典](./assets/readme/07-glossary.png) | ![发展时间轴](./assets/readme/08-timeline-2017.png) |

---

## 核心特性

- **7 大交互式分步实验（`#course/:id`）**：实时拖动温度、学习率、Top-K、上下文长度、旋转角度、验证预算等滑块，支持动态算式推演、单步聚焦回放与同步伴读引导。
- **前沿模型对照（`#models`）**：支持双模型同步动画图解与 **10 款前沿大模型**总览对比（`GPT-6.3 Astra`、`Claude Fable 5.2`、`Gemini 4 Neon`、`Kimi K3.1 Pro`、`Mistral 5 Flash`、`MiniMax M4`、`Muse Ember 1.1`、`Grok 4.7`、`Step-5`、`DeepSeek V4.1 Flash (1214)`），展示排名、推理档位、发布日期、参数规格与官方来源链接。
- **AI 词典（`#glossary`）**：收录 **70 个中英双语词条**，涵盖基础概念、生成式 AI 与大模型、模型训练与工程，支持检索与关联词条/实验课程互跳。
- **AI 发展时间轴（`#timeline`）**：全宽沉浸式星空舞台，完整串联 **17 个里程碑（`1943–2026`）**，支持粒子塑像变形过渡、巨型镂空年份水印、`0.5×`–`2×` 倍速播放与菱形年代导航轴。
- **深宝石蓝 + 冷钛银视觉系统**：支持 **CARBON（海军碳暗色 `#0A0E17` + 深宝石蓝 `#2246A6` + 冷钛银 `#C8D3E6`）** 与 **PAPER（浅色纸面 `#F2F4F9`）** 双极性切换；内置丝绸流光首屏、粒子棱镜滚动间奏、全站统一的自定义 `<Select>` 下拉框、硬边矩形滑块/进度条及 **中 / EN** 双语切换。
- **完整键盘快捷键**：支持 `Space` 播放/暂停、`←` / `→` 切换步骤或里程碑、下拉框内支持方向键 / `Home` / `End` 选择、`Esc` 关闭菜单/抽屉或返回课程目录。
- **可验证的纯数学与数据内核**：核心计算集中在 `src/utils/aiMath.ts`，配合 `src/data/atlas.test.ts` 对词典、模型与时间轴数据进行一致性校验（共 16 项单元测试）。

---

## 课程矩阵（07 个交互实验）

| 编号 | 课程名称 | 分类 | 步骤数 | 核心交互控件 |
| :-: | :--- | :--- | :-: | :--- |
| `01` | **文本生成基础** (`generation`) | 文本生成 | 5 | 提示词切换、Softmax 温度滑块、随机采样指针重抽、自回归拼接续写 |
| `02` | **注意力机制原理** (`attention`) | 文本生成 | 4 | 示例语句切换、因果遮挡开关、点击切换 Query Token、注意力温度滑块 |
| `03` | **模型预训练基础** (`training`) | 模型训练 | 5 | 交叉熵损失计算、学习率滑块、梯度更新前后概率与损失对比 |
| `04` | **混合专家路由** (`moe`) | 进阶架构 | 4 | 输入片段切换、Top-K 滑块（`1–4`）、共享专家开关 |
| `05` | **低秩缓存压缩** (`mla`) | 进阶架构 | 4 | 上下文长度滑块（`4K–128K`）、MHA / GQA / MLA 显存占用（GiB）实时对比 |
| `06` | **旋转位置编码** (`rope`) | 进阶架构 | 4 | 每步转角（`°`）、位置间距、共同平移不变性验证（点积实时读数） |
| `07` | **强化学习思考树** (`rl`) | 模型训练 | 4 | 点选优先验证候选、验证预算滑块、GRPO 组内相对均值偏差奖励条 |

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
| `npm test` | 运行核心数学引擎与数据完整性单元测试（`tsx --test src/utils/aiMath.test.ts src/data/atlas.test.ts`） |

---

## 目录结构

```text
Graphia-AI/
├── index.html                        # 页面入口、定制 SVG 图标与字体加载
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Hash 路由（#courses / #course/:id / #models / #glossary / #timeline）
    ├── index.css                     # 基础样式重置、滚动条极性与胶片颗粒层
    ├── styles/
    │   └── tokens.css                # 深宝石蓝 + 冷钛银 Carbon / Paper 双主题设计令牌
    ├── data/
    │   ├── courses.ts                # 7 门课程的元信息与分步脚本
    │   ├── models.ts                 # 10 款前沿模型的规格、机制与官方资料
    │   ├── glossary.ts               # 70 个中英双语 AI 词条
    │   ├── history.ts                # 17 个 AI 发展里程碑（1943–2026）
    │   ├── i18n.ts                   # 中 / EN 界面文案
    │   └── atlas.test.ts             # 词典、模型与时间轴数据校验测试
    ├── utils/
    │   ├── aiMath.ts                 # Attention、Softmax、MoE、KV 缓存与 RoPE 计算引擎
    │   └── aiMath.test.ts            # 数学引擎与播放时间线单元测试
    └── components/
        ├── TopNav.tsx                # 顶部浮动 HUD（中/EN 切换、主题切换与实验目录入口）
        ├── AtlasNav.tsx              # 课程 / 前沿模型 / 词典 / 时间轴板块导航
        ├── IndexDrawer.tsx           # 右侧滑出式实验目录与学习进度抽屉
        ├── CourseHub.tsx             # 首页编排与 60/40 分栏实验台（LabStage）
        ├── CourseArt.tsx             # 各课程的工程图板 SVG 插画
        ├── TensorHeroCanvas.tsx      # 丝绸流光首屏画布
        ├── HarmonicInterlude.tsx     # 粒子棱镜滚动分隔画布
        ├── LabPrimitives.tsx         # 原创徽标、L 型取景角标、滚动数字表盘与边框轨迹
        ├── Select.tsx                # 全站统一的自定义下拉选择组件
        ├── Calculation.tsx           # 分步动态算式推演条
        ├── Scene.tsx                 # 交互实验场景调度组件
        ├── *Flow.tsx / ReasoningScene.tsx  # 01–07 课程交互可视化场景
        ├── Guide*.tsx                # 课程同步伴读引导组件
        ├── Models.tsx                # 前沿模型双栏动画对比与 10 款总览表
        ├── Glossary.tsx              # 可检索中英双语 AI 词典
        ├── Timeline.tsx              # 全宽沉浸式 AI 发展时间轴
        ├── HistorySky.tsx / historyArt.ts  # 粒子变形里程碑插画引擎
        └── *.css                     # 各模块样式表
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
