import type { Lang } from './i18n';

import { tokenLesson, embeddingLesson } from './wordLessons';
import { neuronLesson, transformerLesson } from './networkLessons';

export type LessonId = 'token' | 'embedding' | 'neuron' | 'transformer' | 'generation' | 'attention' | 'training' | 'moe' | 'mla' | 'rope' | 'rl';

export interface Lesson {
  id: LessonId;
  title: string;
  category: string;
  summary: string;
  steps: [string, string][];
}

export const lessons: Lesson[] = [
  tokenLesson.zh,
  embeddingLesson.zh,
  neuronLesson.zh,
  {
    id: 'generation',
    title: '文本生成基础',
    category: '文本生成',
    summary: '从一句提示词出发，看模型如何一步步预测下一个词元，生成完整的句子。',
    steps: [
      [
        '输入一句话',
        '输入先切成词元，每个词元对应一组数。看同色的数字：这个简化示例逐列取平均，用三维向量 h 表示上下文。',
      ],
      [
        '给候选词打分',
        '每个候选词有一行权重。沿着彩色连线，把 h 的三个数和对应的权重分别相乘，再加起来，就得到这个词的分数 z。',
      ],
      [
        '把分数变成概率',
        '归一化指数函数把分数转成总和为 1 的概率。拖动温度，看看最高分的词在低温下如何占据更大的区间。',
      ],
      [
        '抽取一个词',
        '像在彩色尺子上随机落下一根指针。指针落在哪个区间，就选哪个词。试着再抽一次，概率较小的词也可能被选中。',
      ],
      [
        '把结果接回输入',
        '选中的词回到句尾，下一轮会把它也算进去。这里连续生成三个词元；实际模型通常在生成结束标记或达到长度上限时停止。',
      ],
    ],
  },
  {
    id: 'attention',
    title: '注意力机制原理',
    category: '文本生成',
    summary: '跟随词与词之间的连线，理解注意力机制如何从上下文中提取信息。',
    steps: [
      [
        '选择一个观察点',
        '点击一个词，观察它能看到哪些位置。因果遮挡开启时，它只能看自己和左边的词。关掉遮挡，比较连线有什么变化。',
      ],
      [
        '匹配查询与键',
        '当前位置发出查询向量，和每个可见位置的键向量做点积，再除以维度的平方根。分数越高，匹配越强。',
      ],
      [
        '分配注意力',
        '对可见位置的分数做归一化转换。线越粗，权重越高。试着降低温度，观察权重是否更集中在高分词上。',
      ],
      [
        '汇总上下文',
        '用这些权重对各位置的值向量加权求和。这里用一个数字代表每个值的一个分量，得到输出的对应分量。',
      ],
    ],
  },
  transformerLesson.zh,
  {
    id: 'training',
    title: '模型预训练基础',
    category: '模型训练',
    summary: '看模型怎样对照真实文本计算误差，再通过梯度下降修正自己的预测。',
    steps: [
      [
        '从文本构造样本',
        '把“春天来了”切成两段。前半段交给模型，后半段是目标。训练信号来自文本本身，不需要手工标注。',
      ],
      ['做出预测', '把词表简化成两个候选词。当前模型更偏向错误答案，目标词“来了”只拿到较小的概率。'],
      ['衡量预测误差', '交叉熵损失等于目标概率的负自然对数。模型越不相信正确答案，损失越大。'],
      [
        '沿梯度更新',
        '这个小模型只有一个可调分数。损失对它的梯度是预测概率减 1，所以按学习率向上调整，就能提高目标词的概率。',
      ],
      [
        '再次预测',
        '比较同一样本更新前后的概率与损失。当前样本的损失下降了，但还要用未参与训练的文本检验泛化能力。',
      ],
    ],
  },
  {
    id: 'moe',
    title: '混合专家路由',
    category: '进阶架构',
    summary: '切换输入，看路由器如何从多个专家中选出少数几个参与计算。',
    steps: [
      ['输入一个片段', '模型里有多个前馈网络，称为专家。试着切换文本，观察同一路由器对不同输入的响应。'],
      ['计算路由分数', '路由器为每个专家打分。这里把预设分数转成概率；专家名称只是帮助理解的示意标签。'],
      [
        '选出前几名',
        '调节激活数量，只让排名前列的路由专家参与计算。若启用共享专家，它会处理每个输入，不占用名额。',
      ],
      [
        '合并专家输出',
        '把入选路由专家的权重重新归一化，再按权重汇总它们的输出。共享专家的输出单独相加。换个输入，看看哪些专家会被选中。',
      ],
    ],
  },
  {
    id: 'mla',
    title: '低秩缓存压缩',
    category: '进阶架构',
    summary: '对比不同上下文长度下的缓存占用，理解低维表示为何能节省显存。',
    steps: [
      [
        '缓存过去的信息',
        '生成下一个词时，模型还要访问前文。把每个位置的键和值缓存下来，就不用每一步都重算前文。',
      ],
      [
        '多头缓存的开销',
        '假设有 128 个头，每个头的键和值各有 128 个数。标准多头注意力每层每个词元要存 32,768 个数。',
      ],
      [
        '换成紧凑表示',
        '在这个压缩示例里，每层只缓存 512 维潜向量和 64 维位置相关的键，共 576 个数。计算时再利用学习到的投影。',
      ],
      [
        '比较显存占用',
        '再看分组查询机制：它让多个头共用一组键和值。拖动长度比较三种缓存。这里按 61 层、单条序列、每个数 2 字节估算，不包含模型权重。',
      ],
    ],
  },
  {
    id: 'rope',
    title: '旋转位置编码',
    category: '进阶架构',
    summary: '旋转查询和键向量，观察词与词的相对距离怎样影响注意力分数。',
    steps: [
      ['从两个方向开始', '选取查询和键中的一对维度，用平面上的两个单位向量表示。它们最初相差 15°。'],
      [
        '按位置旋转',
        '每前进一个位置就逆时针转过固定角度，默认是 18°。试着改变这个角度。真实模型中，不同维度对使用不同的旋转频率。',
      ],
      [
        '观察相对距离',
        '拖动位置间距改变夹角。两个单位向量点积等于夹角的余弦，因此它们的位置差会影响注意力分数。',
      ],
      [
        '一起向后移动',
        '保持间距不变，同时移动两个位置。两个向量多转了相同的角度，所以它们的夹角和点积都不变。',
      ],
    ],
  },
  {
    id: 'rl',
    title: '强化学习思考树',
    category: '模型训练',
    summary: '尝试不同解法，观察推理预算如何影响答案筛选，再看强化学习如何利用奖励。',
    steps: [
      [
        '先确定怎样验证答案',
        '把一个数填进方框，乘以 3 再加 2。如果结果等于 17，就找到了正确答案。这个规则可以自动检查每一次尝试。',
      ],
      [
        '展开候选分支',
        '同一道题可以生成多个候选答案。每个分支代表一次尝试。点选一个数，决定先验证哪个答案。',
      ],
      [
        '分配验证预算',
        '拖动预算，看看多检查几个候选能不能找到正确答案。如果第一次就选对了，增加预算也不会改变结果。筛选答案不会更新模型参数。',
      ],
      [
        '用组内奖励指导训练',
        '现在换到训练阶段，给整组候选打分。正确得 1 分，错误得 0 分。奖励减去组内均值后，正负号能提示哪些答案更值得鼓励。这是组相对策略优化的简化示意。',
      ],
    ],
  },
];

export const lessonsEn: Lesson[] = [
  tokenLesson.en,
  embeddingLesson.en,
  neuronLesson.en,
  {
    id: 'generation',
    title: 'Text Generation Basics',
    category: 'Text Generation',
    summary: 'Start from a prompt and see how a model predicts and samples the next token step by step.',
    steps: [
      [
        'Input a Prompt',
        'Each token has a vector. In this toy decoder, average each color across tokens to get the three components of the context vector h.',
      ],
      [
        'Score Candidate Tokens',
        'Follow the colored wires. Multiply each component of h by the matching weight, then add the three products to get a score z for each word.',
      ],
      [
        'Convert Scores to Probabilities',
        'Softmax turns raw scores into probabilities summing to 1. Drag temperature to see how lower values sharpen the top candidate.',
      ],
      [
        'Sample a Token',
        'Imagine dropping a random pointer onto a colored probability ruler. Re-sample to see lower-probability tokens still get picked occasionally.',
      ],
      [
        'Append and Loop',
        'The selected token joins the input for the next pass. This example adds three tokens; real models typically stop at an end token or a length limit.',
      ],
    ],
  },
  {
    id: 'attention',
    title: 'Transformer Attention',
    category: 'Text Generation',
    summary: 'Follow connections between tokens to see how self-attention aggregates relevant context.',
    steps: [
      [
        'Pick a Query Token',
        'Click any token to inspect which positions it can attend to. With causal masking enabled, it only sees itself and earlier tokens.',
      ],
      [
        'Match Queries and Keys',
        'The active token emits a Query Q, taking scaled dot products with visible Keys K (divided by √d). Higher scores mean stronger relevance.',
      ],
      [
        'Distribute Attention Weights',
        'Softmax normalizes visible scores into weights. Thicker arcs carry more weight. Lower temperature concentrates focus on top matches.',
      ],
      [
        'Aggregate Context Values',
        'Attention weights compute a weighted sum over Value vectors V. Here a scalar represents one component of V to produce the output component.',
      ],
    ],
  },
  transformerLesson.en,
  {
    id: 'training',
    title: 'LLM Pretraining Basics',
    category: 'Model Training',
    summary: 'Observe how a model measures error against real text and updates weights via gradient descent.',
    steps: [
      [
        'Build a Self-Supervised Sample',
        'Split "Spring arrives" into prefix context and target token. Training signal comes directly from text—no manual labels needed.',
      ],
      [
        'Make a Prediction',
        'With a simplified two-token vocabulary, the untrained model initially favors the wrong answer and assigns low probability to the target.',
      ],
      [
        'Measure Cross-Entropy Loss',
        'Cross-entropy loss equals the negative natural log of the target probability. Lower confidence in the right answer produces higher loss.',
      ],
      [
        'Update Along Gradient',
        'With one tunable logit z, the gradient is p − 1. Adjusting z by learning_rate × (1 − p) increases the target token probability.',
      ],
      [
        'Predict Again',
        'Compare probabilities and loss before vs. after the step. Loss drops on this sample, though unseen text is needed to test generalization.',
      ],
    ],
  },
  {
    id: 'moe',
    title: 'MoE Expert Routing',
    category: 'Advanced Architecture',
    summary: 'Switch input tokens to see how a sparse router activates only a small subset of experts.',
    steps: [
      [
        'Feed an Input Token',
        'An MoE layer contains multiple feed-forward experts. Switch input tokens to watch how the same router responds differently.',
      ],
      [
        'Compute Router Scores',
        'The router scores every expert and converts logits into gating probabilities. Expert labels illustrate specialization.',
      ],
      [
        'Select Top-K Experts',
        'Adjust Top-K so only the highest-scoring routed experts compute. An optional shared expert processes every token outside the Top-K budget.',
      ],
      [
        'Combine Expert Outputs',
        'Renormalize the selected experts’ weights and sum their outputs (plus the shared expert if enabled). Switch inputs to compare routes.',
      ],
    ],
  },
  {
    id: 'mla',
    title: 'MLA KV-Cache Compression',
    category: 'Advanced Architecture',
    summary: 'Compare KV-cache memory across context lengths and see how latent projection saves VRAM.',
    steps: [
      [
        'Cache Past Key-Values',
        'During decoding, the model attends to prior tokens. Caching Keys and Values avoids recomputing the entire prefix every step.',
      ],
      [
        'Standard Multi-Head Cost',
        'With 128 heads and 128 dims each for K and V, standard MHA stores 32,768 numbers per token per layer.',
      ],
      [
        'Switch to Latent Compression',
        'In this MLA setup, each layer caches just a 512-dim latent vector plus a 64-dim decoupled RoPE key (576 values total), projecting at runtime.',
      ],
      [
        'Compare Memory Footprint',
        'Compare MHA, GQA, and MLA across context lengths (estimated at 61 layers, single BF16 sequence, excluding model weights).',
      ],
    ],
  },
  {
    id: 'rope',
    title: 'RoPE Rotary Embedding',
    category: 'Advanced Architecture',
    summary: 'Rotate Query and Key vectors to see how relative distance determines attention scores.',
    steps: [
      [
        'Start with Two Directions',
        'Take a 2D pair from Q and K represented as unit vectors on a plane, initially separated by a 15° offset.',
      ],
      [
        'Rotate by Position',
        'Each token step rotates counter-clockwise by a fixed angle (default 18°). Real models assign different frequencies across dimension pairs.',
      ],
      [
        'Observe Relative Distance',
        'Drag relative distance to change the angle between Q and K. Their dot product equals the cosine of that angle.',
      ],
      [
        'Shift Both Positions Together',
        'Shift both positions equally while keeping distance fixed. Both vectors rotate identically, leaving relative angle and dot score invariant.',
      ],
    ],
  },
  {
    id: 'rl',
    title: 'RL Thinking Tree',
    category: 'Model Training',
    summary: 'Explore candidate branches, test verification budgets, and see GRPO group-mean rewards.',
    steps: [
      [
        'Define a Verifier Rule',
        'Plug a number into the box, multiply by 3 and add 2. If the result equals 17, the answer passes automatic verification.',
      ],
      [
        'Expand Candidate Branches',
        'A model can sample multiple candidate answers for one problem. Click any candidate to prioritize which branch gets verified first.',
      ],
      [
        'Allocate Verification Budget',
        'Drag the verification budget to see how checking more branches finds the solution. Test-time filtering does not update model weights.',
      ],
      [
        'Guide Training with Group Rewards',
        'During RL training, score the whole group (1 for pass, 0 for fail). Subtracting the group mean yields positive/negative GRPO advantages.',
      ],
    ],
  },
];

export function getLessons(lang: Lang): Lesson[] {
  return lang === 'en' ? lessonsEn : lessons;
}
