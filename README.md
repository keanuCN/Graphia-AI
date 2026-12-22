<div align="center">

# Graphia AI

**Interactive Visual Lab for Understanding Large Language Models**

[Live Demo](https://keanucn.github.io/Graphia-AI/) · [English](./README.md) · [简体中文](./README.zh-CN.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-4FD1B0?style=flat-square&logo=githubpages&logoColor=0A0E17)](https://keanucn.github.io/Graphia-AI/)
![React](https://img.shields.io/badge/React-19-0A0E17?style=flat-square&logo=react&logoColor=C8D3E6)
![TypeScript](https://img.shields.io/badge/TypeScript-7-0A0E17?style=flat-square&logo=typescript&logoColor=5E87E8)
![Vite](https://img.shields.io/badge/Vite-8-0A0E17?style=flat-square&logo=vite&logoColor=C8D3E6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0A0E17?style=flat-square&logo=tailwindcss&logoColor=4FD1B0)
![Client-Only](https://img.shields.io/badge/Runtime-100%25_Browser-2246A6?style=flat-square)

</div>

---

**Graphia AI** (`图解大语言模型`) is a browser-based interactive learning studio that breaks down the core mechanisms of modern Large Language Models—from autoregressive token sampling and causal self-attention to MoE routing, MLA KV-cache compression, RoPE rotary embeddings, and GRPO-style reinforcement reasoning.

Every simulation, animation, and mathematical computation runs **100% locally in the browser** with no backend or API keys required.

> **Live Demo:** [https://keanucn.github.io/Graphia-AI/](https://keanucn.github.io/Graphia-AI/) — open directly in your browser, zero setup required.

<p align="center">
  <img src="./assets/readme/promo-preview.webp" width="100%" alt="Graphia AI interactive LLM lab preview" />
</p>

## Screenshots

| Text Generation · Math Mode | Frontier Models · A/B Diagrams |
| :---: | :---: |
| ![Text Generation Math Mode](./assets/readme/03-lab-generation.png) | ![Frontier Models A/B Diagrams](./assets/readme/05-models-ab.png) |
| **AI Glossary · 70 Bilingual Terms** | **AI History Timeline · 1943–2026** |
| ![AI Glossary](./assets/readme/07-glossary.png) | ![AI History Timeline](./assets/readme/08-timeline-2017.png) |

---

## Features

- **7 Interactive Step-by-Step Labs (`#course/:id`)** — Manipulate live parameters (temperature, causal mask, learning rate, Top-K, context length, rotation angle, verification budget) with animated calculation walkthroughs, focused step replay, and synchronized reading guides.
- **Frontier Model Comparisons (`#models`)** — Side-by-side animated A/B comparison and overview matrix covering **10 frontier releases** (`GPT-6.3 Astra`, `Claude Fable 5.2`, `Gemini 4 Neon`, `Kimi K3.1 Pro`, `Mistral 5 Flash`, `MiniMax M4`, `Muse Ember 1.1`, `Grok 4.7`, `Step-5`, `DeepSeek V4.1 Flash (1214)`) with reasoning effort tiers, release dates, specs, and primary source links.
- **AI Glossary (`#glossary`)** — **70 bilingual terms** grouped across fundamentals, generative AI & LLMs, and training/engineering, with cross-links to related concepts and matching interactive labs.
- **AI History Timeline (`#timeline`)** — Full-bleed immersive starfield chronicle featuring **17 milestones (`1943–2026`)**, morphing particle silhouettes, architectural year watermarks, speed controls (`0.5×`–`2×`), and a diamond milestone navigation rail.
- **Deep Sapphire & Titanium Silver Design System** — Dual polarity themes (**Carbon** dark mode `#0A0E17` with `#2246A6` sapphire & `#C8D3E6` titanium silver accents, and **Paper** light mode `#F2F4F9`), flowing silk hero canvas, particle prism scroll interlude, unified custom `<Select>` dropdowns, sharp rectangular sliders/scrubbers, and bilingual **ZH / EN** UI switching.
- **Keyboard-First Navigation** — `Space` to play/pause, `←` / `→` to step through frames or milestones, `ArrowUp` / `ArrowDown` / `Home` / `End` inside custom dropdowns, and `Esc` to close menus/drawers or return to the catalog.
- **Tested Math & Data Integrity** — Deterministic LLM math utilities (`src/utils/aiMath.ts`) and atlas data integrity checks (`src/data/atlas.test.ts`), covered by 16 unit tests.

---

## Interactive Curriculum (07 Modules)

| # | Module | Category | Steps | Key Interactive Controls |
| :-: | :--- | :--- | :-: | :--- |
| `01` | **Text Generation Basics** (`generation`) | Text Generation | 5 | Prompt selector, Softmax temperature slider, stochastic pointer re-sampling, autoregressive append |
| `02` | **Transformer Attention** (`attention`) | Text Generation | 4 | Sentence preset selector, causal mask toggle, clickable query tokens, attention temperature slider |
| `03` | **LLM Pretraining Basics** (`training`) | Model Training | 5 | Cross-entropy loss calculation, learning rate slider, single-step gradient update comparison |
| `04` | **MoE Expert Routing** (`moe`) | Advanced Architecture | 4 | Input token selector, `Top-K` slider (`1–4`), shared expert toggle |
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
| `npm test` | Run math engine & atlas data unit tests (`tsx --test src/utils/aiMath.test.ts src/data/atlas.test.ts`) |

---

## Project Structure

```text
Graphia-AI/
├── index.html                        # Entry HTML, custom SVG favicon & Google Fonts
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Hash routing (#courses / #course/:id / #models / #glossary / #timeline)
    ├── index.css                     # Base reset, scrollbar polarity & film-grain layer
    ├── styles/
    │   └── tokens.css                # Deep Sapphire + Titanium Silver Carbon / Paper design tokens
    ├── data/
    │   ├── courses.ts                # Curriculum metadata and step scripts (7 modules)
    │   ├── models.ts                 # Frontier model specs, mechanisms & sources (10 models)
    │   ├── glossary.ts               # Bilingual AI lexicon (70 terms)
    │   ├── history.ts                # AI history milestones (17 events, 1943–2026)
    │   ├── i18n.ts                   # Bilingual ZH / EN interface copy
    │   └── atlas.test.ts             # Data integrity tests for glossary, models & timeline
    ├── utils/
    │   ├── aiMath.ts                 # Attention, Softmax, MoE, KV-cache & RoPE math engine
    │   └── aiMath.test.ts            # Unit tests for math engine and playback timeline
    └── components/
        ├── TopNav.tsx                # Floating HUD with ZH/EN switch, theme toggle & Lab Index trigger
        ├── AtlasNav.tsx              # Section navigation across Courses, Models, Glossary & Timeline
        ├── IndexDrawer.tsx           # Slide-over curriculum manifest & completion tracker
        ├── CourseHub.tsx             # Home editorial flow & 60/40 LabStage player
        ├── CourseArt.tsx             # Technical SVG schematics for each module
        ├── TensorHeroCanvas.tsx      # Flowing silk hero canvas
        ├── HarmonicInterlude.tsx     # Particle prism scroll interlude
        ├── LabPrimitives.tsx         # Pivot emblem, viewfinder brackets, odometer & trace border
        ├── Select.tsx                # Accessible unified custom dropdown component
        ├── Calculation.tsx           # Animated step-by-step calculation walkthrough bar
        ├── Scene.tsx                 # Interactive lesson scene dispatcher
        ├── *Flow.tsx / ReasoningScene.tsx  # Interactive simulations for modules 01–07
        ├── Guide*.tsx                # Synchronized interactive reading guides
        ├── Models.tsx                # Frontier model A/B animated comparison & 10-model matrix
        ├── Glossary.tsx              # Searchable bilingual AI glossary
        ├── Timeline.tsx              # Full-bleed immersive AI history chronicle
        ├── HistorySky.tsx / historyArt.ts  # Particle-morphing milestone illustrations
        └── *.css                     # Component & theme stylesheets
```

---

## Contributing

Contributions, bug reports, and new interactive module ideas are welcome!

1. Fork the repository and create a feature branch (`git checkout -b feat/your-module`).
2. Ensure tests, type checks, and production builds pass:
   ```bash
   npm test && npm run lint && npm run build
   ```
3. Open a Pull Request describing your changes.
