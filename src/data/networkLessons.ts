import type { Lesson } from './courses';
import { softmax } from '../utils/aiMath';

export function nightLight(dark: number, steps: number, darkWeight = 2) {
  const sum = darkWeight * dark + steps;
  const biased = sum - 2;
  const boost = Math.max(0, biased);
  const base = Math.max(0, dark);
  return { sum, biased, boost, base, brightness: 25 * base + 75 * boost };
}

// One scalar value channel of a toy decoder. +1: cats, −1: rabbits.
// 'attention' is the first token's raw match score, not a probability.
export function transformFood(animal: number, attention = 1) {
  const shares = softmax([attention, 0]);
  const h = shares[0] * animal;
  const positive = Math.max(0, h);
  const negative = Math.max(0, -h);
  const delta = (positive - negative) / 2;
  const processed = h + delta;
  const probabilities = softmax([processed, -processed]);
  return { shares, h, positive, negative, delta, processed, probabilities };
}

export const neuronLesson: Record<'zh' | 'en', Lesson> = {
  zh: {
    id: 'neuron',
    title: '神经网络入门',
    category: '基础入门',
    summary: '让一盏小夜灯根据光线和脚步调节亮度，沿途认识权重、偏置和激活。',
    steps: [
      [
        '把线索变成输入',
        '天黑记为 D = 1，否则为 0；有脚步记为 F = 1，否则为 0。两个数的顺序固定。切换场景，看看哪一位变了。',
      ],
      [
        '给线索加权',
        '加亮神经元把 D 和 F 分别乘以权重 2 和 1，再把结果相加。这些权重是为演示选的；训练网络时可以从样本中学到它们。',
      ],
      [
        '偏置与激活',
        '把加权和加上偏置 −2，再通过激活函数 ReLU。它保留正数，把负数变成 0。这里两条线索同时出现才会触发加亮。',
      ],
      [
        '连接下一层',
        '另一颗神经元取 ReLU(D)，负责底光。输出层把底光乘 25、加亮乘 75 再相加。这个示例的亮度只有 0%、25% 和 100% 三档。',
      ],
    ],
  },
  en: {
    id: 'neuron',
    title: 'Neural Networks',
    category: 'Foundations',
    summary: 'Let a night-light respond to darkness and footsteps. See weights, bias and activation at work.',
    steps: [
      [
        'Encode the inputs',
        'D is 1 in the dark and 0 in daylight. F is 1 for footsteps and 0 for silence. Switch scenes to see which input changes.',
      ],
      [
        'Weight the clues',
        'The boost neuron multiplies D by 2 and F by 1, then adds the products. These are example weights. Training can learn weights from data.',
      ],
      [
        'Bias and activation',
        'Add a bias of −2, then apply ReLU. It keeps positive numbers and replaces negative ones with zero. Here only two active inputs together trigger a boost.',
      ],
      [
        'Connect the layers',
        'Another neuron computes ReLU(D) for base light. The output layer adds 25 times the base and 75 times the boost. The three possible levels here are 0%, 25% and 100%.',
      ],
    ],
  },
};

export const transformerLesson: Record<'zh' | 'en', Lesson> = {
  zh: {
    id: 'transformer',
    title: 'Transformer 如何接话',
    category: '基础入门',
    summary: '跟着「小猫爱吃」走过一层简化的解码器，看模型如何选出下一个词。',
    steps: [
      [
        '把词和位置放在一起',
        '这个解码器只演示一层、一个注意力头，省略归一化。示例向量有三列：内容、位置、查询。动物的内容值是人为指定的，并非真实词向量。',
      ],
      [
        '从前文提取线索',
        '只看「爱吃」这个位置。它发出的查询是 1，两个位置的键分别是 1 和 0。对匹配分做 Softmax，再按比例混合两个词的内容。不能看未来。',
      ],
      [
        '前馈加工，再加回',
        '先把注意力结果加回原内容，得到 h。前馈网络用 ReLU 分别提取 h 和 −h 的正值，把差的一半加回 h。这种保留原输入的连接叫残差连接。',
      ],
      [
        '从分数到下一个词',
        '输出层用加工后的值和它的相反数给两个候选词打分。Softmax 将分数转成概率。这里总选概率最大的词，也可以按概率抽取。计算使用未舍入的数值。',
      ],
    ],
  },
  en: {
    id: 'transformer',
    title: 'Inside a Transformer',
    category: 'Foundations',
    summary: 'Follow “Cats love” through one decoder block to see how it picks the next word.',
    steps: [
      [
        'Add position information',
        'This toy decoder has one layer, one attention head and no normalization. Its three entries stand for content, position and query. The animal values are illustrative, not actual embeddings.',
      ],
      [
        'Collect context',
        'Focus on the last token, “love”. Its query is 1 and the two keys are 1 and 0. Apply softmax to the scores, then blend the content values. Future tokens are hidden.',
      ],
      [
        'Process and add back',
        'Add the attention result to the original content to get h. A feed-forward network applies ReLU to h and −h. Add half their difference back to h. This shortcut is a residual connection.',
      ],
      [
        'Pick the next token',
        'The output layer scores the candidates using the processed value and its negative. Softmax gives probabilities. We pick the most likely word here; sampling is also possible. We use unrounded numbers internally.',
      ],
    ],
  },
};
