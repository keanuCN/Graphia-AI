import { dotProduct, softmax } from '../utils/aiMath';
import type { Lang } from '../data/i18n';

// A deliberately tiny, inspectable decoder: three features, three output rows.
// The word list is constrained by context so the two examples stay grammatical.
const vocabulary = {
  zh: [
    {
      input: ['小猫', '喜欢'],
      verbs: ['吃', '玩', '追'],
      modifiers: [
        ['新鲜的', '美味的', '香喷喷的'],
        ['彩色的', '柔软的', '小小的'],
        ['飞舞的', '移动的', '空中的'],
      ],
      objects: [
        ['小鱼', '鸡肉', '罐头'],
        ['毛球', '玩具', '布偶'],
        ['蝴蝶', '羽毛', '纸片'],
      ],
    },
    {
      input: ['我', '想', '去'],
      verbs: ['北京', '海边', '公园'],
      modifiers: [
        ['参观', '游览', '探访'],
        ['看', '拍', '欣赏'],
        ['看', '拍', '欣赏'],
      ],
      objects: [
        ['故宫', '长城', '天坛'],
        ['日落', '海浪', '帆船'],
        ['花朵', '小鸟', '风景'],
      ],
    },
  ],
  en: [
    {
      input: ['Cats', 'love'],
      verbs: ['eating', 'playing', 'chasing'],
      modifiers: [
        ['fresh', 'tasty', 'warm'],
        ['with', 'with two', 'with new'],
        ['tiny', 'flying', 'bright'],
      ],
      objects: [
        ['fish', 'chicken', 'treats'],
        ['balls', 'toys', 'strings'],
        ['moths', 'birds', 'leaves'],
      ],
    },
    {
      input: ['I', 'want', 'to'],
      verbs: ['visit', 'see', 'explore'],
      modifiers: [
        ['the', 'some', 'new'],
        ['the', 'some', 'local'],
        ['the', 'some', 'nearby'],
      ],
      objects: [
        ['cities', 'parks', 'museums'],
        ['sights', 'beaches', 'islands'],
        ['gardens', 'lakes', 'hills'],
      ],
    },
  ],
};
const vectors = [
  [0.8, 0.2, 0.4],
  [0.3, 0.9, 0.5],
  [0.6, 0.3, 0.7],
  [0.2, 0.8, 0.6],
  [0.9, 0.4, 0.2],
  [0.4, 0.3, 0.9],
];
export const weights = [
  [2.4, 0.8, 0.3],
  [0.5, 1.8, 0.6],
  [0.3, 0.4, 2.1],
];

export function decode(lang: Lang, example: number, round: number, temperatures: number[], draws: number[]) {
  if (!Number.isInteger(round) || round < 0 || round >= Math.min(temperatures.length, draws.length)) {
    throw new RangeError('Missing sampling data for this round');
  }
  const prompt = vocabulary[lang][example];
  const tokens = [...prompt.input];
  const embeddings = tokens.map((_, i) => vectors[example + i]);
  let branch = 0;
  // Replaying earlier rounds from their stored draws makes seeking reversible.
  for (let r = 0; ; r++) {
    const words = r === 0 ? prompt.verbs : r === 1 ? prompt.modifiers[branch] : prompt.objects[branch];
    const hidden = [0, 1, 2].map((j) => embeddings.reduce((sum, v) => sum + v[j], 0) / tokens.length);
    const logits = weights.map((row) => dotProduct(row, hidden));
    const probabilities = softmax(logits, temperatures[r]);
    const pointer = draws[r];
    const choice = pointer < probabilities[0] ? 0 : pointer < probabilities[0] + probabilities[1] ? 1 : 2;
    if (r === round)
      return {
        tokens,
        embeddings,
        words,
        hidden,
        logits,
        probabilities,
        choice,
        pointer,
        promptSize: prompt.input.length,
      };
    if (r === 0) branch = choice;
    tokens.push(words[choice]);
    embeddings.push(vectors[(3 + choice + r) % vectors.length]);
  }
}
