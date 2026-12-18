import type { Lang } from './i18n';

type Text = Record<Lang, string>;
type Model = {
  id: 'kimi' | 'deepseek' | 'astra' | 'fable' | 'neon';
  name: string;
  maker: string;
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

// Compare named releases rather than mutable API aliases. Figures use the original
// model card (open weights) or published API limits, not chat-app subscription caps.
export const models: Model[] = [
  {
    id: 'kimi',
    name: 'Kimi K3',
    maker: 'Moonshot AI',
    context: '1,048,576',
    parameters: '2.8T / 104B',
    experts: '16 / 896',
    inputs: t('文本、图片、视频', 'Text, images, video'),
    technique: t('稀疏专家路由', 'Sparse expert routing'),
    question: t('为什么不让所有专家一起计算？', 'Why not run every expert?'),
    steps: [
      t(
        '每个小方格代表一名路由专家。一个词元进入混合专家层时，路由器根据它的向量给专家打分。',
        'Each square is a routed expert. The router scores experts using the incoming token vector.',
      ),
      t(
        '路由器从 896 名专家中挑出 16 名。亮起的位置仅作示意，换一个词元，选中的专家就可能改变。',
        'The router picks 16 of 896 experts. The highlighted positions are illustrative; a different token can select a different set.',
      ),
      t(
        '把这 16 路结果加权汇总，再加上共享专家的贡献。这样每个词元只需用到全模型的一部分参数。',
        'Combine the 16 weighted results with the shared experts’ contribution. Each token uses only part of the full model.',
      ),
    ],
    details: t(
      'KDA 用门控更新记忆，搭配 Gated MLA。跨层的 AttnRes 决定怎样混合前面各层的信息；这和挑选专家是两件事。',
      'KDA updates memory through gates alongside Gated MLA. AttnRes mixes information from earlier layers, a different decision from routing tokens among experts.',
    ),
    scope: t(
      '开放权重。16 / 896 只数路由专家，不含 2 名共享专家。',
      'Open weights. The 16 / 896 count excludes two shared experts.',
    ),
    glossary: ['moe', t('混合专家', 'Mixture of experts')],
    sources: [
      [card, 'https://huggingface.co/moonshotai/Kimi-K3'],
      [t('技术博客', 'Tech blog'), 'https://www.kimi.com/en/blog/kimi-k3'],
      [t('KDA 论文', 'KDA paper'), 'https://arxiv.org/abs/2510.26692'],
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek-V4-Flash',
    maker: 'DeepSeek',
    context: '1,048,576',
    parameters: '284B / 13B',
    experts: '6 / 256',
    inputs: t('文本（原版）', 'Text (original release)'),
    technique: t('混合压缩注意力', 'Hybrid compressed attention'),
    question: t('长文里的线索怎样找得更快？', 'How can a model search a long text?'),
    steps: [
      t(
        '模型会缓存前文的键和值，方便后续查询。文章越长，逐一检查这些记录的开销就越高。',
        'Keys and values from earlier tokens are cached for later queries. Checking every entry gets expensive as the text grows.',
      ),
      t(
        '两类注意力层都压缩历史记录。CSA 保留较多细节；HCA 压得更紧，只留下更少的记录。',
        'Two attention layer types compress earlier entries. CSA preserves more detail, while HCA compresses more aggressively.',
      ),
      t(
        'CSA 从压缩记录里选出相关项，HCA 则读取全部重压缩记录。上下两行代表不同层，并非先后执行。',
        'CSA selects relevant compressed entries. HCA reads all of its shorter list. These are different layer types, not two steps in sequence.',
      ),
    ],
    details: t(
      '压缩减少需要读取的缓存；专家路由则减少每个词元要经过的计算分支。两者解决的问题不同，V4 Flash 同时使用了这两种方法。',
      'Compression reduces cache reads. Expert routing limits the number of compute branches per token. V4 Flash uses both to solve different problems.',
    ),
    scope: t(
      '原版开放权重。官方 API 已将该版退役，旧名称曾临时转向 V4.1 Flash，不能据此复现原版。',
      'Original open weights. The API retired this release and temporarily redirected its old name to V4.1 Flash; the alias is not a reproducible checkpoint.',
    ),
    glossary: ['attention', t('注意力', 'Attention')],
    sources: [
      [card, 'https://fe-static.deepseek.com/chat/transparency/deepseek-V4-model-card-EN.pdf'],
      [t('权重说明', 'Weights'), 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash'],
      [t('模型配置', 'Config'), 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash/blob/main/config.json'],
      [t('版本变更', 'API changes'), 'https://api-docs.deepseek.com/updates/'],
    ],
  },
  {
    id: 'astra',
    name: 'GPT-6.3 Astra',
    maker: 'OpenAI',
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
];

export type ModelId = Model['id'];
