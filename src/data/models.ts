import type { Lang } from './i18n';

type Text = Record<Lang, string>;
export type DiagramKind = 'routing' | 'compression' | 'video' | 'team' | 'budget';

type Model = {
  id: 'astra' | 'fable' | 'neon' | 'kimi' | 'mistral' | 'minimax' | 'muse' | 'grok' | 'step' | 'deepseek';
  name: string;
  maker: string;
  rank: string;
  effort: string;
  released: string;
  diagram: DiagramKind;
  context: string;
  parameters?: string;
  experts?: string;
  inputs: Text;
  technique: Text;
  question: Text;
  steps: [Text, Text, Text];
  details: Text;
  scope: Text;
  glossary: [string, Text];
  sources: [Text, string][];
};

const t = (zh: string, en: string): Text => ({ zh, en });
const card = t('模型卡', 'Model card');
const specs = t('接口规格', 'API specs');
const release = t('发布说明', 'Announcement');
const site = t('官方平台', 'Official site');

// Compare named releases rather than mutable API aliases. Figures use the original
// model card (open weights) or published API limits, not chat-app subscription caps.
export const models: Model[] = [
  {
    id: 'astra',
    name: 'GPT-6.3 Astra',
    maker: 'OpenAI',
    rank: '01',
    effort: 'max',
    released: '2026-12-11',
    diagram: 'video',
    context: '1,050,000',
    inputs: t('文本、图片、音频；可用视频理解工具', 'Text, images, audio; video via tool'),
    technique: t('视频联合编码与回看', 'Joint video encoding & review'),
    question: t('如何找到信号灯变色的瞬间？', 'When did the signal change?'),
    steps: [
      t(
        '假设要检查一段路口录像。相邻画面往往几乎相同，把每帧都当作独立图片，会重复表示背景。',
        'Consider a traffic recording. Adjacent frames often look alike; encoding them as independent pictures repeats the background.',
      ),
      t(
        'Astra 可以把多帧放在一起编码，减少表示视频所需的词元。先由粗略画面缩小变色的时间范围。',
        'Astra can encode frames together to use fewer tokens. A first pass narrows down the time span of the change.',
      ),
      t(
        '模型可以提高局部采样帧率，回看疑似变化的片段。例子中的切换时刻是 12 秒，无需全片都用高帧率。',
        'The model can revisit the relevant segment at a higher frame rate. In this example the light changes at 12 seconds, without a detailed pass over the whole recording.',
      ),
    ],
    details: t(
      '联合编码减少重复表示；局部回看把更多计算留给关键片段。两者都能节省资源，但不能保证捕获每个短暂事件。',
      'Joint encoding avoids repetition. Targeted review spends more compute on key segments. Neither guarantees every brief event will be detected.',
    ),
    scope: t(
      'ChatGPT 是应用，GPT-6.3 Astra 是模型。这里讲视频理解能力，不推断内部网络结构。',
      'ChatGPT is an app; GPT-6.3 Astra is a model. The video example illustrates a capability, not an inferred network architecture.',
    ),
    glossary: ['multimodal', t('多模态', 'Multimodality')],
    sources: [
      [release, 'https://openai.com/index/introducing-gpt-6-3-astra/'],
      [specs, 'https://developers.openai.com/api/docs/models/gpt-6.3-astra'],
    ],
  },
  {
    id: 'fable',
    name: 'Claude Fable 5.2',
    maker: 'Anthropic',
    rank: '02',
    effort: 'max',
    released: '2026-11-10',
    diagram: 'team',
    context: '1M',
    inputs: t('文本、图片', 'Text, images'),
    technique: t('多智能体协作', 'Multi-agent coordination'),
    question: t('怎样协作修复一个程序缺陷？', 'How can agents fix a bug together?'),
    steps: [
      t(
        '假设有人反馈搜索框偶尔没有结果。主智能体先明确复现条件和验收标准，再拆出可独立推进的任务。',
        'Suppose a search box occasionally returns no results. The lead agent defines reproduction steps and success criteria, then splits up the investigation.',
      ),
      t(
        '在支持子智能体的环境中，一组任务可以检查界面，另一组检查数据，还有一组编写回归测试。',
        'In a tool environment that supports subagents, one can check the UI, another the data and a third can write a regression test.',
      ),
      t(
        '主智能体整合证据、尝试修改并运行测试。若仍能复现缺陷，就带着失败信息重试。这是工作流，不是模型内部的专家路由。',
        'The lead combines findings, tries a fix and runs tests. Failure sends feedback into another attempt. This is a workflow, not internal MoE routing.',
      ),
    ],
    details: t(
      'Fable 5.2 始终启用自适应思考，可用 effort 调节深度。子智能体依赖运行环境，分工过细也会产生协调成本。',
      'Fable 5.2 always uses adaptive thinking, with effort controlling depth. Subagents depend on the environment; too many handoffs can add overhead.',
    ),
    scope: t(
      'Claude Code 是编程工具，Claude Fable 5.2 是可选模型。图中分工是例子，不代表固定的智能体数量。',
      'Claude Code is a coding tool; Fable 5.2 is a model choice. The number of agents is illustrative, not fixed.',
    ),
    glossary: ['ai-agent', t('智能体', 'AI agent')],
    sources: [
      [t('应用说明', 'Use cases'), 'https://www.anthropic.com/claude/fable'],
      [specs, 'https://platform.claude.com/docs/en/models/fable-5-2/overview'],
    ],
  },
  {
    id: 'neon',
    name: 'Gemini 4 Neon',
    maker: 'Google DeepMind',
    rank: '08',
    effort: 'xhigh',
    released: '2026-11-19',
    diagram: 'budget',
    context: '1,048,576',
    inputs: t('文本、图片、音频、视频、文档', 'Text, images, audio, video, documents'),
    technique: t('统一上下文窗口', 'Unified context window'),
    question: t('读完长报告，还能写下多少字？', 'What fits after a long report?'),
    steps: [
      t(
        '这里用词元计量，不按字数。示例报告占 800,000 个词元，从统一窗口扣除后，还有 248,576 个位置。',
        'The unit is a token, not a character. An example report uses 800,000 tokens, leaving 248,576 slots in the unified window.',
      ),
      t(
        '输入、思考和输出共用一个窗口。假设思考再用 40,000 个词元，就只剩下 208,576 个位置。',
        'Input, thinking and output share the window. If thinking uses another 40,000 tokens, that leaves 208,576 slots.',
      ),
      t(
        '示例回答使用 20,000 个词元，还剩 188,576 个位置。这只是窗口余量，单次生成还受输出上限约束。',
        'A 20,000-token answer leaves 188,576 slots. This is unused context, not an output allowance: generation also has its own cap.',
      ),
    ],
    details: t(
      'Neon 改编自 Gemini 4 Carbon。接口支持四档思考深度；默认同步模式下，思考和回答合计上限为 65,536 个词元。',
      'Neon is adapted from Gemini 4 Carbon. The API offers four thinking levels. By default, synchronous thinking and output together are capped at 65,536 tokens.',
    ),
    scope: t(
      '图示按 Gemini API 计算。输入不等于文件字数，应用内可用窗口也可能不同。',
      'This uses the Gemini API. Input tokens are not a word count, and an app may expose a different window.',
    ),
    glossary: ['context-window', t('上下文窗口', 'Context window')],
    sources: [
      [card, 'https://deepmind.google/models/model-cards/gemini-4-neon/'],
      [specs, 'https://ai.google.dev/gemini-api/docs/models/gemini-4-neon'],
      [t('生成上限', 'Long decode'), 'https://aistudio.google.com/docs/long-decode'],
    ],
  },
  {
    id: 'kimi',
    name: 'Kimi K3.1 Pro',
    maker: 'Moonshot AI',
    rank: '14',
    effort: 'max',
    released: '2026-10-24',
    diagram: 'routing',
    context: '1,048,576',
    parameters: '2.8T / 104B',
    inputs: t('文本、图片', 'Text, images'),
    technique: t('稀疏专家路由', 'Sparse expert routing'),
    question: t('为什么不让所有专家一起计算？', 'Why not run every expert?'),
    steps: [
      t(
        '每个小方格代表一名路由专家。一个词元进入混合专家层时，路由器根据它的向量给专家打分。',
        'Each square is a routed expert. The router scores experts using the incoming token vector.',
      ),
      t(
        '路由器只从海量专家中激活少量分支。图中位置仅作示意，换一个词元，选中的专家集合就会改变。',
        'The router activates only a small subset of experts. Highlighted positions are illustrative; a different token selects a different set.',
      ),
      t(
        '把激活路径的结果加权汇总，这样在 2.8T 总参数规模下，每个词元仅需激活 104B 参数。',
        'Combine the weighted outputs of active paths so each token invokes only 104B active parameters out of 2.8T total.',
      ),
    ],
    details: t(
      'K3.1 Pro 在百万上下文中采用 69 层 KDA 与 24 层 Gated DSA 混合注意力结构，替代前代 K3 的 Gated MLA 全注意力层，并搭配 401M 的 MoonViT-V2 视觉编码器。',
      'K3.1 Pro mixes 69 KDA layers and 24 Gated DSA layers across its 1M context, replacing K3’s full Gated MLA layers, paired with a 401M MoonViT-V2 vision encoder.',
    ),
    scope: t(
      '2026-10-24 发布，榜单标注 max 推理档位；动画仅演示稀疏路由直觉，不对应实际专家编号。',
      'Released 2026-10-24 at max reasoning effort. The diagram illustrates sparse routing intuition rather than exact expert indices.',
    ),
    glossary: ['moe', t('混合专家', 'Mixture of experts')],
    sources: [
      [site, 'https://www.kimi.com/'],
      [t('KDA 论文', 'KDA paper'), 'https://arxiv.org/abs/2510.26692'],
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral 5 Flash',
    maker: 'Mistral',
    rank: '15',
    effort: 'max',
    released: '2026-12-17',
    diagram: 'routing',
    context: '1,000,000',
    parameters: '422.1B / 24.1B',
    inputs: t('文本、图片', 'Text, images'),
    technique: t('稀疏专家路由', 'Sparse expert routing'),
    question: t('轻量激活如何支撑长代码库？', 'How do sparse experts scale to large codebases?'),
    steps: [
      t(
        'Mistral 5 Flash 采用稀疏混合专家结构，面对长文本或代码输入时，先由门控网络为每个词元打分。',
        'Mistral 5 Flash uses a sparse MoE architecture. For long documents or code, a gating router scores experts per token.',
      ),
      t(
        '路由器仅激活一小部分专家分支，其余专家在本步保持休眠，从而显著降低推理算力开销。',
        'Only a small subset of expert branches activates while the rest stay idle, cutting per-token compute cost.',
      ),
      t(
        '输出层汇总激活路径的结果。总参数 422.1B 中每词元仅激活 24.1B，兼顾吞吐速度与长程推理能力。',
        'Outputs combine across active paths: 24.1B active parameters out of 422.1B total balance throughput with reasoning depth.',
      ),
    ],
    details: t(
      'Mistral 5 系列开放权重模型，由 Mistral 与 NVIDIA（Nemotron 联盟）联合预训练并由 Mistral 完成后续训练；最大输出可达 256K 词元，支持 Low / High / Max 推理档位。',
      'An open-weight Mistral 5 release jointly pre-trained with NVIDIA via the Nemotron Coalition and post-trained by Mistral. Supports up to 256K output tokens with Low, High and Max reasoning effort.',
    ),
    scope: t(
      '2026-12-17 发布，榜单标注 max 档位；图示为稀疏路由通用示意。',
      'Released 2026-12-17 at max effort. Diagram illustrates generic sparse MoE routing.',
    ),
    glossary: ['moe', t('混合专家', 'Mixture of experts')],
    sources: [
      [site, 'https://mistral.ai/'],
      [t('开放权重', 'Open weights'), 'https://huggingface.co/mistralai'],
    ],
  },
  {
    id: 'minimax',
    name: 'MiniMax M4',
    maker: 'MiniMax',
    rank: '19',
    effort: 'max',
    released: '2026-12-03',
    diagram: 'compression',
    context: '1,000,000',
    parameters: '~2.74T / 66B',
    inputs: t('文本、图片、视频', 'Text, images, video'),
    technique: t('稀疏注意力与缓存压缩', 'Sparse attention & KV compression'),
    question: t('超长任务如何压低记忆开销？', 'How can long tasks reduce KV memory?'),
    steps: [
      t(
        '处理百万词元和视频输入时，传统注意力会保存庞大历史缓存，显存和带宽压力随长度急剧上升。',
        'Over 1M tokens and video input, dense attention accumulates huge KV caches that strain memory and bandwidth.',
      ),
      t(
        'MiniMax M4 结合 MSA2 稀疏注意力与 MFlashKV 缓存优化，只保留和读取最具信息量的历史记录。',
        'MiniMax M4 combines MiniMax Sparse Attention 2 (MSA2) with MFlashKV to retain and fetch the most relevant history.',
      ),
      t(
        '压缩缓存负责降低内存读写，稀疏 MoE 则将单词元激活参数控制在约 66B，共同支撑长程智能体工作流。',
        'Compressed caches shrink memory reads while sparse MoE keeps active parameters near 66B for long-horizon agents.',
      ),
    ],
    details: t(
      '原生多模态稀疏 MoE，总参数约 2.74T、每词元激活约 66B；支持常驻推理模式与长输出（标准端点最高 262,144 词元）。',
      'Natively multimodal sparse MoE with ~2.74T total / ~66B active parameters, always-on reasoning, and up to 262,144 max output tokens on standard endpoints.',
    ),
    scope: t(
      '2026-12-03 发布，榜单标注 max 档位；图中上下两层用于示意压缩与选择机制。',
      'Released 2026-12-03 at max effort. Dual rows illustrate compression and selection conceptually.',
    ),
    glossary: ['attention', t('注意力', 'Attention')],
    sources: [
      [site, 'https://www.minimax.io/'],
    ],
  },
  {
    id: 'muse',
    name: 'Muse Ember 1.1',
    maker: 'Meta',
    rank: '22',
    effort: 'max',
    released: '2026-12-09',
    diagram: 'budget',
    context: '1,048,576',
    inputs: t('文本、图片、音频、视频、文档', 'Text, images, audio, video, documents'),
    technique: t('统一上下文窗口', 'Unified context window'),
    question: t('高频智能体如何分配百万窗口？', 'How do agent loops budget a 1M window?'),
    steps: [
      t(
        'Muse Ember 1.1 提供 1,048,576 词元窗口，面向高频调用的智能体与多模态文档理解任务。',
        'Muse Ember 1.1 offers a 1,048,576-token window designed for high-volume agentic workflows and multimodal inputs.',
      ),
      t(
        '输入材料、思考过程与生成结果共享同一窗口容量；长输入仍会持续占用剩余可用预算。',
        'Input context, reasoning steps and output share one window, so long inputs reduce remaining capacity.',
      ),
      t(
        '该版本在 Meta Model API 中最高支持 524,288 输出词元，但实际可用额度仍受总窗口余量约束。',
        'Meta Model API supports up to 524,288 output tokens, still bounded by whatever remains inside the 1M window.',
      ),
    ],
    details: t(
      '相较初代 Muse Ember，1.1 版本重点优化长输入处理效率，并在官方 API 中取消了长上下文加价档位。',
      'Compared to the original Muse Ember, v1.1 optimizes long-input processing and removes long-context pricing premiums in the Meta Model API.',
    ),
    scope: t(
      '2026-12-09 发布，榜单标注 max 档位；图示按 API 统一窗口概念示意。',
      'Released 2026-12-09 at max effort. Diagram illustrates the unified window budget.',
    ),
    glossary: ['context-window', t('上下文窗口', 'Context window')],
    sources: [
      [site, 'https://www.meta.ai/'],
    ],
  },
  {
    id: 'grok',
    name: 'Grok 4.7',
    maker: 'xAI',
    rank: '23',
    effort: 'high',
    released: '2026-09-21',
    diagram: 'team',
    context: '500,000',
    inputs: t('文本、图片', 'Text, images'),
    technique: t('多步工具协作', 'Multi-step tool loops'),
    question: t('长程编程任务如何闭环推进？', 'How do long coding tasks iterate?'),
    steps: [
      t(
        '面对复杂工程缺陷或数小时级知识工作，主流程先拆解目标、检查上下文并确定验证步骤。',
        'For complex bugs or multi-hour knowledge work, the loop first decomposes goals, inspects context and sets checks.',
      ),
      t(
        '模型并行调用搜索、代码编辑与测试工具，把各环节结果回传至同一任务状态继续推理。',
        'The model invokes search, edit and test tools across steps, feeding tool outputs back into reasoning.',
      ),
      t(
        '依据测试与校验反馈反复修正，直到满足验收条件。这是外部工具闭环，而非内部专家路由。',
        'Feedback drives further revisions until checks pass. This represents an external tool workflow, not internal MoE routing.',
      ),
    ],
    details: t(
      '支持 low / medium / high（默认）/ xhigh 四档推理深度；上下文窗口 500,000 词元，超过 200K 词元后适用长上下文计费档。',
      'Supports low, medium, high (default) and xhigh reasoning effort with a 500,000-token context window (long-context pricing applies above 200K tokens).',
    ),
    scope: t(
      '2026-09-21 发布，榜单标注 high 档位（与默认档位一致）；图中角色数量仅作工作流示意。',
      'Released 2026-09-21 at high effort (its default). Role count in the diagram is illustrative.',
    ),
    glossary: ['ai-agent', t('智能体', 'AI agent')],
    sources: [
      [site, 'https://x.ai/'],
      [specs, 'https://docs.x.ai/'],
    ],
  },
  {
    id: 'step',
    name: 'Step-5',
    maker: 'StepFun',
    rank: '24',
    effort: 'max',
    released: '2026-12-01',
    diagram: 'routing',
    context: '1,000,000',
    parameters: '~600B / 27B',
    inputs: t('文本、图片、视频', 'Text, images, video'),
    technique: t('稀疏专家路由', 'Sparse expert routing'),
    question: t('多模态智能体如何控制计算量？', 'How do multimodal agents cap compute?'),
    steps: [
      t(
        'Step-5 面向长文档研究、金融分析与软件工程，输入包含文本、图片与视频序列。',
        'Step-5 targets deep research, finance and coding with native text, image and video inputs.',
      ),
      t(
        '进入稀疏 MoE 层后，路由器按当前词元表征挑选少数专家参与前向计算，跳过其余分支。',
        'Inside sparse MoE layers, the router picks a small subset of experts for each token while skipping inactive branches.',
      ),
      t(
        '在约 600B 总参数规模下，每个词元仅激活 27B 参数，使百万上下文内的多步推理保持高效。',
        'With ~600B total parameters and only 27B active per token, multi-step reasoning remains efficient across 1M tokens.',
      ),
    ],
    details: t(
      '支持百万词元上下文与 64K（65,536）最大输出，提供工具调用与结构化 JSON 输出能力。',
      'Supports a 1M context window and 64K (65,536) max output tokens, alongside tool calling and structured JSON outputs.',
    ),
    scope: t(
      '2026-12-01 发布，榜单标注 max 档位；图示为稀疏路由概念示意。',
      'Released 2026-12-01 at max effort. Diagram illustrates sparse MoE routing conceptually.',
    ),
    glossary: ['moe', t('混合专家', 'Mixture of experts')],
    sources: [
      [site, 'https://platform.stepfun.ai/'],
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek V4.1 Flash (1214)',
    maker: 'DeepSeek',
    rank: '25',
    effort: 'max',
    released: '2026-12-14',
    diagram: 'compression',
    context: '1M',
    inputs: t('文本、图片', 'Text, images'),
    technique: t('因果编解码压缩', 'Causal encoder–decoder compression'),
    question: t('长文里的线索怎样找得更快？', 'How can a model search a long text?'),
    steps: [
      t(
        '模型会缓存前文的键和值，方便后续查询。文章越长，逐一检查这些记录的开销就越高。',
        'Keys and values from earlier tokens are cached for later queries. Checking every entry gets expensive as the text grows.',
      ),
      t(
        'V4.1 Flash (1214) 通过优化的因果编解码与压缩注意力大幅缩小 KV 缓存占用，在 1M 上下文中保持紧凑表示。',
        'V4.1 Flash (1214) uses an optimized causal encoder–decoder and compressed attention to sharply shrink KV cache footprints across 1M tokens.',
      ),
      t(
        '在减少缓存读取的同时，结合原生并行工具调用与视觉理解，提升长程智能体任务效率。',
        'Reduced cache reads pair with native parallel tool calling and visual understanding for efficient long-horizon agent workflows.',
      ),
    ],
    details: t(
      '相比早期 V4 Flash，1214 快照升级为原生多模态（文本 + 图片输入），并增强了并行工具调用与长时计算机操作能力。',
      'Compared to early V4 Flash, the 1214 snapshot adds native multimodal (text + image) input, parallel tool calling and long-horizon computer use.',
    ),
    scope: t(
      '2026-12-14 快照，榜单标注 max 档位；图中上下两行仅作压缩与检索层级示意。',
      'Snapshot dated 2026-12-14 at max effort. Dual rows illustrate compression and retrieval conceptually.',
    ),
    glossary: ['attention', t('注意力', 'Attention')],
    sources: [
      [t('官方更新', 'API updates'), 'https://api-docs.deepseek.com/updates/'],
      [site, 'https://www.deepseek.com/'],
    ],
  },
];

export type ModelId = Model['id'];
