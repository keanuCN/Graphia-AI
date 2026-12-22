import type { Lesson } from './courses';

export const tokenLesson: Record<'zh' | 'en', Lesson> = {
  zh: {
    id: 'token',
    title: 'Token · 文字怎么切',
    category: '基础入门',
    summary: '同一句话，换一份词表，模型要读的小块会变多还是变少？',
    steps: [
      ['读入原文', '先把文字按原顺序排好。这里的六个汉字只是计数的起点，不能直接当成六个词元。'],
      [
        '从左向右匹配',
        '这个教学分词器每次取当前开头能匹配的最长片段。切换词表，观察哪些小格可以合并。真实分词器也可能使用其他规则。',
      ],
      ['查词元编号', '词表给每个片段一个唯一编号。编号是用来查表的，不是重要性分数。图中的编号是示例。'],
      ['比较输入长度', '每切出一个词元，输入序列就多占一个位置。这里仅统计原文，不加起始、结束等特殊词元。'],
    ],
  },
  en: {
    id: 'token',
    title: 'Tokens · Splitting text',
    category: 'Foundations',
    summary: 'Can the very same text take up fewer tokens with a different vocabulary?',
    steps: [
      [
        'Read the text',
        'Start with the six letters of “catnap”, in order. Counting letters is not the same as counting tokens.',
      ],
      [
        'Match from the left',
        'Our toy tokenizer takes the longest piece that matches the start of the remaining text. Try switching vocabularies. Real tokenizers may use other rules.',
      ],
      [
        'Look up IDs',
        'Each distinct piece has one ID in the vocabulary. These example IDs are lookup keys, not scores. Repeated pieces have the same ID.',
      ],
      [
        'Compare lengths',
        'Each token takes one position in the input sequence. Here we count only the text, without any special start or end tokens.',
      ],
    ],
  },
};

export const embeddingLesson: Record<'zh' | 'en', Lesson> = {
  zh: {
    id: 'embedding',
    title: 'Embedding · 词的坐标',
    category: '基础入门',
    summary: '用一张小地图，看看模型怎样用一组数表示一个词。',
    steps: [
      [
        '用编号查表',
        '编号指向嵌入表中的一行，取出的那组数叫嵌入向量。图中只用两个手设的数作示范，真实向量通常由训练学得。',
      ],
      ['画出第一个点', '把向量的两个数当成横、纵坐标。从原点先横走，再竖走，就能把“猫”标在图上。'],
      [
        '再放一个词',
        '选“狗”或“汽车”，在同一张表里查出坐标，再按相同的比例画到图上。编号相邻，不代表坐标相近。',
      ],
      [
        '算两点间的距离',
        '分别求横、纵坐标的差，平方相加再开方，得到直线距离。这里用距离演示相似程度，真实模型也会用其他度量。',
      ],
    ],
  },
  en: {
    id: 'embedding',
    title: 'Embeddings · Mapping words',
    category: 'Foundations',
    summary: 'See how a few numbers can place related words near one another.',
    steps: [
      [
        'Look up a row',
        'An ID selects a row in an embedding table. The numbers in the row form a vector. We chose two numbers for this example; real embeddings are usually learned.',
      ],
      [
        'Plot the first point',
        'Treat the two numbers as coordinates. Start at the origin, move right, then up to find the point for “cat”.',
      ],
      [
        'Plot another word',
        'Choose “dog” or “car”. Look up its coordinates and use the same scale. Adjacent IDs need not correspond to nearby points.',
      ],
      [
        'Measure distance',
        'Square the horizontal and vertical differences, add them, then take the square root for straight-line distance. This example uses distance to show similarity; other measures are possible.',
      ],
    ],
  },
};
