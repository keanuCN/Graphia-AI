<div align="center">

# Graphia AI

**Interactive Visual Lab for Understanding Large Language Models**

[English](./README.md) · [简体中文](./README.zh-CN.md)

![React](https://img.shields.io/badge/React-19-141413?style=flat-square&logo=react&logoColor=E8B84B)
![TypeScript](https://img.shields.io/badge/TypeScript-7-141413?style=flat-square&logo=typescript&logoColor=E05A33)
![Vite](https://img.shields.io/badge/Vite-8-141413?style=flat-square&logo=vite&logoColor=E8B84B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-141413?style=flat-square&logo=tailwindcss&logoColor=52C49B)
![Client-Only](https://img.shields.io/badge/Runtime-100%25_Browser-E05A33?style=flat-square)

</div>

---

**Graphia AI** (`图解大语言模型`) is a browser-based interactive learning studio that breaks down the core mechanisms of modern Large Language Models—from autoregressive token sampling and causal self-attention to MoE routing, MLA KV-cache compression, RoPE rotary embeddings, and GRPO-style reinforcement reasoning.

Every simulation and mathematical computation runs **100% locally in the browser** with no backend or API keys required.

---

## Features

- **7 Interactive Step-by-Step Labs** — Manipulate live parameters (temperature, causal mask, learning rate, Top-K, context length, rotation angle, verification budget) and observe equations, probabilities, and vector geometry update in real time.
- **60/40 Split Interactive Bench** — Left viewport hosts the interactive simulation and flush step-selector strip; right panel presents narrative explanations, live telemetry, step sequence navigation, and playback controls (`0.5×`–`2×`).
- **Precision Instrument Design System** — Dual polarity themes (**Carbon** dark mode `#0D0E0D` and **Paper** monograph light mode `#F3F0E8`), interactive 3D nested tensor lattice hero (`Canvas 2D`), harmonic phase-interference interlude, WAAPI rolling odometer counters, and slide-over Lab Index drawer.
- **Keyboard-First Navigation** — `Space` to play/pause, `←` / `→` to step through frames, and `Esc` to close drawers or return to the module catalog.
- **Zero-Dependency Math Core** — Deterministic, unit-tested LLM math utilities (`src/utils/aiMath.ts`) backing every interactive visualization.

---

## Interactive Curriculum (07 Modules)

| # | Module | Category | Steps | Key Interactive Controls |
| :-: | :--- | :--- | :-: | :--- |
| `01` | **Text Generation Basics** (`generation`) | Text Generation | 5 | Prompt switcher, Softmax temperature slider, stochastic pointer re-sampling, autoregressive append |
| `02` | **Transformer Attention** (`attention`) | Text Generation | 4 | Sentence preset switcher, causal mask toggle, clickable query tokens, attention temperature slider |
| `03` | **LLM Pretraining Basics** (`training`) | Model Training | 5 | Cross-entropy loss calculation, learning rate slider, single-step gradient update comparison |
| `04` | **MoE Expert Routing** (`moe`) | Advanced Architecture | 4 | Token domain switcher (`code` / `math` / `zh` / `agent`), `Top-K` slider (`1–4`), shared expert toggle |
| `05` | **MLA KV-Cache Compression** (`mla`) | Advanced Architecture | 4 | Context length slider (`4K–128K`), real-time `GiB` comparison across MHA, GQA, and MLA |
| `06` | **RoPE Rotary Position Embedding** (`rope`) | Advanced Architecture | 4 | Step rotation angle (`°`), relative distance, common shift invariance check (`Q·K` dot score) |
| `07` | **RL Thinking Tree** (`rl`) | Model Training | 4 | Candidate priority selection, verification budget slider, GRPO group-mean relative advantage bars |

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **npm** (or compatible package manager)

### Installation & Development

```bash
# Clone the repository
git clone https://github.com/keanuCN/Graphia-AI.git
cd Graphia-AI

# Install dependencies
npm install

# Start the local development server (http://localhost:3000)
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run math engine unit tests (`tsx --test src/utils/aiMath.test.ts`) |

---

## Project Structure

```text
Graphia-AI/
├── index.html                        # Entry HTML & Google Fonts stack
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Hash routing (#courses / #course/:id), theme & progress state
    ├── index.css                     # Base reset, typography & film-grain layer
    ├── styles/
    │   └── tokens.css                # Carbon & Paper color/motion design tokens
    ├── data/
    │   └── courses.ts                # Curriculum metadata and step scripts for all 7 modules
    ├── utils/
    │   ├── aiMath.ts                 # Attention, Softmax, MoE, KV-cache & RoPE math engine
    │   └── aiMath.test.ts            # Unit tests for aiMath
    └── components/
        ├── TopNav.tsx                # Floating HUD with theme switch & Lab Index trigger
        ├── IndexDrawer.tsx           # Slide-over curriculum manifest & completion tracker
        ├── CourseHub.tsx             # Home editorial flow & 60/40 LabStage player
        ├── CourseArt.tsx             # Technical SVG schematics for each module
        ├── TensorHeroCanvas.tsx      # Interactive 3D nested tensor lattice hero canvas
        ├── HarmonicInterlude.tsx     # Phase-interference waveform scroll interlude
        ├── LabPrimitives.tsx         # Pivot emblem, viewfinder brackets, odometer & trace border
        ├── Scene.tsx                 # Interactive visualizations (modules 01–06)
        ├── ReasoningScene.tsx        # RL thinking tree & GRPO advantage scene (module 07)
        └── *.css                     # Layout, experiment & reasoning stylesheets
```

---

## Contributing

Contributions, bug reports, and new interactive module ideas are welcome!

1. Fork the repository and create a feature branch (`git checkout -b feat/your-module`).
2. Ensure tests and type checks pass:
   ```bash
   npm test && npm run lint && npm run build
   ```
3. Open a Pull Request describing your changes.
