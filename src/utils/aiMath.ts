export interface AttentionPreset {
  id: string;
  label: string;
  tokens: string[];
  /** Each token has a 4D semantic Q and K vector so dot products reflect linguistic dependencies */
  qVectors: number[][];
  kVectors: number[][];
  highlightHint: string;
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
    highlightHint: '选中「它」，观察注意力权重如何自动跨距离锁定主语「猫」与状态「饿了」。',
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
    highlightHint: '选中「MLA」或「显存」，查看架构关键词之间的语义强关联。',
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
  temperature = 1.0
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

export interface MoeRoutingResult {
  probabilities: number[];
  selectedIndices: number[];
  totalParamsB: number;
  activeParamsB: number;
  activeRatioPct: number;
  computeSavedPct: number;
}

export function computeMoeRouting(
  logits: number[],
  topK: number,
  useSharedExpert: boolean
): MoeRoutingResult {
  const totalExperts = logits.length;
  const clampedTopK = Math.max(1, Math.min(topK, totalExperts));
  const probs = softmax(logits, 0.85);

  const indexed = probs.map((p, idx) => ({ p, idx }));
  indexed.sort((a, b) => b.p - a.p);
  const selectedIndices = indexed.slice(0, clampedTopK).map((x) => x.idx);

  // Representative scaling modeled after DeepSeek-V3 style sparse MoE (671B scale)
  const baseBackboneB = 15;
  const sharedExpertB = useSharedExpert ? 12 : 0;
  const perRoutedExpertB = 80;
  const totalParamsB = baseBackboneB + sharedExpertB + totalExperts * perRoutedExpertB;
  const activeParamsB = baseBackboneB + sharedExpertB + clampedTopK * (perRoutedExpertB * 0.16);
  const activeRatioPct = Number(((activeParamsB / totalParamsB) * 100).toFixed(1));
  const computeSavedPct = Number((100 - activeRatioPct).toFixed(1));

  return {
    probabilities: probs,
    selectedIndices,
    totalParamsB: Math.round(totalParamsB),
    activeParamsB: Number(activeParamsB.toFixed(1)),
    activeRatioPct,
    computeSavedPct,
  };
}

export type KvCacheMode = 'mha' | 'gqa' | 'mla';

export interface KvCachePoint {
  contextK: number;
  mhaGB: number;
  gqaGB: number;
  mlaGB: number;
}

/**
 * Computes realistic KV Cache footprint (in GB, BF16) for a 60-layer flagship LLM
 * at batch size 1 across MHA, GQA (8 KV groups), and DeepSeek MLA (low-rank latent c_KV).
 */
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
  const gb = totalBytes / (1024 ** 3);
  return Number(gb.toFixed(2));
}

export function generateKvCacheCurve(): KvCachePoint[] {
  const stops = [4, 16, 32, 64, 96, 128];
  return stops.map((contextK) => ({
    contextK,
    mhaGB: computeKvCacheMemoryGB(contextK, 'mha'),
    gqaGB: computeKvCacheMemoryGB(contextK, 'gqa'),
    mlaGB: computeKvCacheMemoryGB(contextK, 'mla'),
  }));
}

export interface RopeState {
  angleMDeg: number;
  angleNDeg: number;
  relativeDeg: number;
  qVec: { x: number; y: number };
  kVec: { x: number; y: number };
  dotScore: number;
}

/**
 * Computes 2D Rotary Position Embedding rotation on complex plane.
 * Base Q and K start at angle 0 and 15 deg so relative distance (m - n) uniquely determines inner product.
 */
export function computeRopeVectors(posM: number, posN: number, stepDeg = 18): RopeState {
  const baseKOffsetRad = (15 * Math.PI) / 180;
  const angleMDeg = posM * stepDeg;
  const angleNDeg = posN * stepDeg;
  const radM = (angleMDeg * Math.PI) / 180;
  const radN = (angleNDeg * Math.PI) / 180 + baseKOffsetRad;

  const qVec = { x: Number(Math.cos(radM).toFixed(4)), y: Number(Math.sin(radM).toFixed(4)) };
  const kVec = { x: Number(Math.cos(radN).toFixed(4)), y: Number(Math.sin(radN).toFixed(4)) };
  const dotScore = Number((qVec.x * kVec.x + qVec.y * kVec.y).toFixed(4));
  const relativeDeg = Math.abs(posM - posN) * stepDeg;

  return {
    angleMDeg,
    angleNDeg,
    relativeDeg,
    qVec,
    kVec,
    dotScore,
  };
}

export interface ScalingPoint {
  budget: number;
  accuracy: number;
}

export function computeTestTimeScaling(budgetMultiplier: number, useGrpo: boolean) {
  const clamped = Math.max(1, Math.min(16, budgetMultiplier));
  const logGain = Math.log2(clamped); // 0 to 4
  // Sigmoid-like diminishing returns curve inspired by o3 / R1 AIME scaling
  const baseAcc = useGrpo ? 42 : 38;
  const maxBonus = useGrpo ? 48 : 44;
  const accuracy = Number((baseAcc + maxBonus * (1 - Math.exp(-0.55 * logGain))).toFixed(1));
  const memoryOverheadPct = useGrpo ? 50 : 100; // GRPO removes Critic value model (~50% RL memory)
  const selfCorrections = Math.min(5, Math.floor(logGain * 1.25));

  const curve: ScalingPoint[] = [1, 2, 4, 8, 12, 16].map((b) => {
    const lg = Math.log2(b);
    return {
      budget: b,
      accuracy: Number((baseAcc + maxBonus * (1 - Math.exp(-0.55 * lg))).toFixed(1)),
    };
  });

  return {
    accuracy,
    memoryOverheadPct,
    selfCorrections,
    curve,
  };
}
