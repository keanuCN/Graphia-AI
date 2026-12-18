export interface AttentionPreset {
  id: string;
  label: string;
  tokens: string[];
  /** Each token has a 4D semantic Q and K vector so dot products reflect linguistic dependencies */
  qVectors: number[][];
  kVectors: number[][];
}

export const ATTENTION_PRESETS: AttentionPreset[] = [
  {
    id: 'cat-mouse',
    label: '指代消解：猫追老鼠',
    tokens: ['猫', '追', '老鼠', '因为', '它', '饿了'],
    qVectors: [
      [1.8, 0.2, 0.1, 0.4],
      [0.9, 1.6, 0.9, 0.1],
      [0.3, 0.4, 1.8, 0.2],
      [0.4, 0.8, 0.4, 1.3],
      [2.1, 0.3, 0.4, 1.4], // "它" queries entity + state -> strongly matches "猫" & "饿了"
      [1.5, 0.4, 0.2, 1.8],
    ],
    kVectors: [
      [2.0, 0.3, 0.2, 0.5],
      [0.6, 1.7, 0.7, 0.2],
      [0.4, 0.5, 1.9, 0.1],
      [0.2, 0.7, 0.2, 1.2],
      [0.8, 0.2, 0.3, 0.9],
      [1.1, 0.3, 0.1, 1.7],
    ],
  },
  {
    id: 'deepseek-mla',
    label: '技术语句：MLA 压缩显存',
    tokens: ['DeepSeek', '用', 'MLA', '大幅', '压缩', '显存'],
    qVectors: [
      [1.9, 0.3, 1.4, 0.2],
      [0.6, 1.4, 0.7, 0.3],
      [1.6, 0.5, 2.1, 1.5], // "MLA" attends strongly to "DeepSeek", "压缩", "显存"
      [0.3, 0.7, 0.5, 1.5],
      [0.5, 0.4, 1.8, 2.0],
      [0.4, 0.3, 1.9, 2.1],
    ],
    kVectors: [
      [1.9, 0.4, 1.1, 0.3],
      [0.4, 1.2, 0.5, 0.2],
      [1.3, 0.4, 2.0, 1.2],
      [0.2, 0.6, 0.4, 1.1],
      [0.4, 0.5, 1.6, 1.9],
      [0.3, 0.3, 1.7, 2.1],
    ],
  },
];

export function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

export function softmax(logits: number[], temperature = 1.0): number[] {
  const safeTemp = Math.max(0.15, temperature);
  const scaled = logits.map((v) => v / safeTemp);
  const maxVal = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - maxVal));
  const sumExp = exps.reduce((acc, v) => acc + v, 0);
  return exps.map((v) => v / (sumExp || 1));
}

export interface AttentionResult {
  rawScores: number[][];
  weights: number[][];
}

export function computeAttentionMatrix(
  qVectors: number[][],
  kVectors: number[][],
  temperature = 1.0,
): AttentionResult {
  const dim = qVectors[0]?.length || 1;
  const scale = Math.sqrt(dim);
  const rawScores: number[][] = [];
  const weights: number[][] = [];

  for (let i = 0; i < qVectors.length; i++) {
    const rowScores: number[] = [];
    for (let j = 0; j < kVectors.length; j++) {
      const score = dotProduct(qVectors[i], kVectors[j]) / scale;
      rowScores.push(Number(score.toFixed(3)));
    }
    rawScores.push(rowScores);
    weights.push(softmax(rowScores, temperature));
  }

  return { rawScores, weights };
}

export interface MoeTokenSample {
  id: string;
  token: string;
  domain: string;
  logits: number[];
}

export const MOE_TOKEN_SAMPLES: MoeTokenSample[] = [
  {
    id: 'code',
    token: 'async def',
    domain: '代码逻辑',
    logits: [2.8, 0.4, 2.1, -0.3, 0.8, 1.6, -0.5, 0.2],
  },
  {
    id: 'math',
    token: '∑ αᵢ·Vᵢ',
    domain: '数学推导',
    logits: [0.3, 2.9, 0.5, 2.3, -0.2, 0.9, 1.4, -0.4],
  },
  {
    id: 'zh',
    token: '桃花潭水',
    domain: '中文语义',
    logits: [-0.2, 0.5, 0.4, 0.2, 2.9, 0.8, 2.2, 1.3],
  },
  {
    id: 'agent',
    token: 'tool_call()',
    domain: '工具调用',
    logits: [1.9, 0.2, 0.7, 1.1, 0.1, 2.8, 0.3, 2.1],
  },
];

export const MOE_EXPERT_LABELS = [
  'E1 代码语法',
  'E2 符号数学',
  'E3 逻辑推理',
  'E4 公式推导',
  'E5 中文语境',
  'E6 工具规划',
  'E7 文学修辞',
  'E8 结构输出',
];

/** Normalize only over the routed experts. The shared path is added separately. */
export function computeMoeRouting(logits: number[], topK: number) {
  const probabilities = softmax(logits, 0.85);
  const count = Math.max(1, Math.min(Math.trunc(topK), logits.length));
  const selectedIndices = probabilities
    .map((_, i) => i)
    .sort((a, b) => probabilities[b] - probabilities[a])
    .slice(0, count);
  const mass = selectedIndices.reduce((sum, i) => sum + probabilities[i], 0);
  const weights = probabilities.map((p, i) => (selectedIndices.includes(i) ? p / mass : 0));
  return { probabilities, selectedIndices, weights };
}

export type KvCacheMode = 'mha' | 'gqa' | 'mla';

/** Illustrative KV cache in GiB: one BF16 sequence, 61 layers, excluding weights. */
export function computeKvCacheMemoryGB(contextLengthK: number, mode: KvCacheMode): number {
  const safeK = Math.max(1, contextLengthK);
  const layers = 61;
  const bytesPerElem = 2; // BF16
  // Effective elements stored per token per layer:
  // MHA: 2 * 128 heads * 128 dim = 32768
  // GQA (8 groups): 2 * 8 * 128 = 2048
  // MLA (latent dim 512 + decoupled RoPE 64): 576
  const elemsPerTokenPerLayer: Record<KvCacheMode, number> = {
    mha: 32768,
    gqa: 2048,
    mla: 576,
  };
  const totalBytes = safeK * 1024 * layers * elemsPerTokenPerLayer[mode] * bytesPerElem;
  const gb = totalBytes / 1024 ** 3;
  return Number(gb.toFixed(2));
}

/** The key starts 15° ahead of the query. A common rotation cancels in their dot product. */
export function computeRopeVectors(posM: number, posN: number, stepDeg = 18) {
  const angleMDeg = posM * stepDeg;
  const angleNDeg = posN * stepDeg;
  const dotScore = Math.cos(((angleNDeg + 15 - angleMDeg) * Math.PI) / 180);
  return { angleMDeg, angleNDeg, dotScore };
}
