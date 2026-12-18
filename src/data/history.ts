/** Localized text is ordered [简体中文, English]. Each event links to its own historical record. */
export interface Milestone {
  year: number;
  topic: string;
  title: [string, string];
  story: [string, string];
  impact: [string, string];
  source: string;
  url: string;
}

export const milestones: Milestone[] = [
  {
    year: 1943,
    topic: 'neural-network',
    title: ['神经元变成逻辑开关', 'A neuron as a switch'],
    story: [
      '麦卡洛克和皮茨把神经元简化成只会发出或不发出信号的单元。把两个输入接到同一个单元上，设定两者都活跃时才触发，就能模拟逻辑中的“与”。',
      'McCulloch and Pitts modeled a neuron as a unit that either fires or stays silent. Set it to fire only when both inputs are active and it computes a logical AND.',
    ],
    impact: [
      '一群简单的单元只要按不同方式连接，就能完成不同的逻辑运算。',
      'Different wiring let networks of simple units perform different logical operations.',
    ],
    source: 'McCulloch & Pitts · 1943',
    url: 'https://link.springer.com/article/10.1007/BF02478259',
  },
  {
    year: 1950,
    topic: 'intelligence',
    title: ['图灵的模仿游戏', 'The imitation game'],
    story: [
      '怎样判断机器会不会思考？图灵提出一场隔着文字进行的游戏。提问者看不见对方，只能靠一来一回的问答，分辨哪一位是人，哪一位是机器。',
      'How could anyone tell whether a machine thinks? Alan Turing proposed a game: a judge exchanges written questions and answers with two hidden participants and tries to tell the person from the machine.',
    ],
    impact: [
      '人们可以实际测试对话表现，但通过测试并不能证明机器有意识。',
      'Conversation became something one could test, without settling the question of consciousness.',
    ],
    source: 'Alan Turing · Mind',
    url: 'https://academic.oup.com/mind/article/LIX/236/433/986238',
  },
  {
    year: 1956,
    topic: 'ai',
    title: ['人工智能成为研究领域', 'A field takes shape'],
    story: [
      '1955 年，麦卡锡等人在研究提案中用上了“人工智能”这个名称。次年夏天，研究者齐聚达特茅斯学院，讨论怎样让机器使用语言、形成概念、解决问题。',
      'John McCarthy and colleagues used the name “artificial intelligence” in a 1955 proposal. The next summer, researchers met at Dartmouth to explore how machines might use language, form concepts and solve problems.',
    ],
    impact: [
      '这些原本分散的问题有了共同的学科名称。1956 年因此常被视为 AI 的诞生年。',
      'These questions now shared a name. The 1956 workshop is often taken as the birth of AI as a field.',
    ],
    source: 'Dartmouth College',
    url: 'https://home.dartmouth.edu/about/artificial-intelligence-ai-coined-dartmouth',
  },
  {
    year: 1958,
    topic: 'supervised',
    title: ['感知机学会分左右', 'Learning left from right'],
    story: [
      '一张卡片的标记在左边还是右边？在罗森布拉特的感知机演示中，一台占满房间的计算机读入穿孔卡片。经过 50 次试验，它就学会了区分这两类卡片。',
      'Was a mark on the left or right of a card? In a demonstration of Frank Rosenblatt’s perceptron, a room-sized computer learned to tell the two groups of punch cards apart in 50 trials.',
    ],
    impact: [
      '机器可以根据示例调整连接的权重，从而学出一条分类规则。',
      'By adjusting connection weights in response to examples, a machine could learn a classification rule.',
    ],
    source: 'Cornell University',
    url: 'https://news.cornell.edu/stories/2019/09/professors-perceptron-paved-way-ai-60-years-too-soon',
  },
  {
    year: 1966,
    topic: 'nlp',
    title: ['ELIZA 的对话把戏', 'How ELIZA talked'],
    story: [
      '假如你说“我很紧张”，程序可以反问“你为什么紧张？”魏岑鲍姆发表的 ELIZA 会匹配关键词，再按预先写好的规则重组句子，让人感觉它在认真倾听。',
      'Say “I feel nervous” and a program might ask why. Joseph Weizenbaum described ELIZA, a program that matched keywords and rearranged phrases using scripted rules. It could sound like an attentive listener.',
    ],
    impact: [
      '流畅的回应就能让人感到被理解，即使程序只是在替换文字。',
      'Even simple text substitutions can give a person the feeling of being understood.',
    ],
    source: 'MIT CSAIL',
    url: 'https://www.csail.mit.edu/news/eliza-wins-peabody-award',
  },
  {
    year: 1973,
    topic: 'ai',
    title: ['英国 AI 研究遇冷', 'A winter for UK research'],
    story: [
      '机器人能组装一个模型，离胜任各种工作还有多远？英国公布莱特希尔报告，质疑通用机器人的发展前景。研究者在电视上公开辩论，部分实验室随后失去资助。',
      'A robot could assemble a model, but how close was it to handling a range of jobs? Britain published the Lighthill report, which cast doubt on general-purpose robots. A televised debate followed, and some labs lost funding.',
    ],
    impact: [
      '这场争议是“AI 寒冬”的一个缩影：演示成功和实际可用之间还有距离。',
      'The dispute captured a theme of the AI winter: a successful demo can still fall short in practice.',
    ],
    source: 'IEEE Robotics & Automation Society',
    url: 'https://www.ieee-ras.org/news/freddy-the-robot-was-the-fall-guy-for-british-ai/',
  },
  {
    year: 1986,
    topic: 'training',
    title: ['让误差向后传播', 'Learning from error'],
    story: [
      '多层网络猜错了，前面的连接该怎么改？鲁梅尔哈特、辛顿和威廉斯展示了反向传播的用法：从输出端往回算，估计每个权重稍微变化会怎样影响误差。',
      'When a network gets an answer wrong, which connections should change? Rumelhart, Hinton and Williams showed how backpropagation works backward from the output to calculate how changes to each weight affect the error.',
    ],
    impact: [
      '中间层也能得到调整信号，逐渐学会提取有助于完成任务的特征。',
      'Hidden layers could receive a learning signal and discover features useful to the task.',
    ],
    source: 'Rumelhart et al. · Nature',
    url: 'https://www.nature.com/articles/323533a0',
  },
  {
    year: 1997,
    topic: 'inference',
    title: ['深蓝战胜世界棋王', 'Deep Blue wins at chess'],
    story: [
      '在纽约的六局国际象棋重赛中，IBM 的“深蓝”以 3.5 比 2.5 战胜卡斯帕罗夫。它靠专用硬件搜索大量后续走法，再用局面评估函数比较哪一步更有利。',
      'IBM’s Deep Blue beat Garry Kasparov 3.5–2.5 in a six-game chess rematch in New York. Specialized hardware searched possible continuations, and an evaluation function scored the resulting positions.',
    ],
    impact: [
      '在规则清楚的棋盘上，专用系统可以击败冠军，但换个任务就得重新设计。',
      'A specialized system could beat a champion under fixed rules. A different task would need a different design.',
    ],
    source: 'IBM History',
    url: 'https://www.ibm.com/history/deep-blue',
  },
  {
    year: 2012,
    topic: 'cv',
    title: ['AlexNet 赢得图像赛', 'AlexNet wins ImageNet'],
    story: [
      '研究者用 GPU 训练深层卷积网络 AlexNet。在 ImageNet 图像识别比赛中，冠军方案给出的五个候选都没猜中的比例是 15.3%，而亚军是 26.2%。',
      'Researchers trained the deep convolutional network AlexNet on GPUs. In the ImageNet competition, the winning entry missed the right label in all five guesses on 15.3% of images, compared with 26.2% for the runner-up.',
    ],
    impact: [
      '大量标注图片、并行计算和深层网络结合，让机器从像素中学出辨认物体的线索。',
      'Labeled images, parallel computing and deep networks came together to learn visual cues from pixels.',
    ],
    source: 'Krizhevsky et al. · NeurIPS',
    url: 'https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf',
  },
  {
    year: 2016,
    topic: 'rl',
    title: ['AlphaGo 落子围棋', 'AlphaGo takes on Go'],
    story: [
      '围棋每一步的选择太多，很难逐一试完。AlphaGo 用策略网络挑出值得尝试的落点，用价值网络判断局势，再结合树搜索推演，最终以 4 比 1 战胜李世石。',
      'Go has too many possible moves to try them all. AlphaGo used a policy network to narrow the choices, a value network to judge positions and tree search to look ahead. It beat Lee Sedol 4–1.',
    ],
    impact: [
      '从人类棋谱和自我对弈中学到的判断，能帮机器把算力花在更有希望的走法上。',
      'Judgment learned from human games and self-play helped concentrate computation on promising moves.',
    ],
    source: 'Google DeepMind',
    url: 'https://deepmind.google/research/alphago/',
  },
  {
    year: 2017,
    topic: 'transformer',
    title: ['注意力成为主角', 'Attention takes the lead'],
    story: [
      '翻译一句话时，代词指的是谁？Transformer 用自注意力让每个词直接比较上下文中的其他词，再按相关程度汇集信息。距离很远的词也能直接建立联系。',
      'What does a pronoun refer to in a translation? The Transformer uses self-attention to compare each token with others in context and combine their information by relevance, even when they are far apart.',
    ],
    impact: [
      '训练时可以并行处理多个位置，为后来扩大语言模型的规模创造了条件。',
      'Many positions could be processed in parallel during training, making it easier to scale language models.',
    ],
    source: 'Vaswani et al. · Google Research',
    url: 'https://research.google/pubs/attention-is-all-you-need/',
  },
  {
    year: 2018,
    topic: 'pretraining',
    title: ['GPT 先读书再做题', 'GPT reads before training for a task'],
    story: [
      '早期 GPT 先读大量没有人工标签的书籍，反复练习预测下一个词元。研究者随后用带答案的例题微调模型，让它完成阅读理解、判断两句话是否矛盾等任务。',
      'The original GPT practiced predicting the next token on books without manual labels. Researchers then fine-tuned it on labeled examples for tasks such as reading comprehension and spotting contradictions.',
    ],
    impact: [
      '同一份预训练成果可以用在多种任务上，减少了每次从头训练的需要。',
      'One pretrained model could be adapted to several tasks instead of starting each one from scratch.',
    ],
    source: 'OpenAI · GPT',
    url: 'https://openai.com/index/language-unsupervised/',
  },
  {
    year: 2020,
    topic: 'prompt',
    title: ['GPT-3 看例子接着做', 'GPT-3 learns from a prompt'],
    story: [
      '在提示里写上“猫 → cat、狗 → dog、鸟 →”，模型能接出什么？GPT-3 的研究展示了少样本学习：只给几个示例，模型就能尝试同类任务，无需更新权重。',
      'Write “猫 → cat, 狗 → dog, 鸟 →” and ask for a completion. GPT-3 demonstrated few-shot learning: a handful of examples in a prompt could guide it through a new task without changing its weights.',
    ],
    impact: [
      '示例也成了指令的一部分。换一组示例，就可能改变回答的内容和格式。',
      'Examples became part of the instruction. Changing them could alter both content and format.',
    ],
    source: 'OpenAI · GPT-3',
    url: 'https://openai.com/index/language-models-are-few-shot-learners/',
  },
  {
    year: 2022,
    topic: 'rlhf',
    title: ['ChatGPT 开放试用', 'ChatGPT opens to the public'],
    story: [
      'OpenAI 发布 ChatGPT 研究预览版。训练员先示范对话，再给模型的多个回答排序。这些偏好用于训练奖励模型，帮助系统通过强化学习改进回答。',
      'OpenAI released ChatGPT as a research preview. Trainers demonstrated conversations and ranked alternative replies. Those preferences trained a reward model that guided further learning through reinforcement.',
    ],
    impact: [
      '普通用户也能用日常语言连续追问、要求改写，再检查模型有没有答错。',
      'People could ask follow-up questions, request revisions and check answers in everyday language.',
    ],
    source: 'OpenAI · ChatGPT',
    url: 'https://openai.com/index/chatgpt/',
  },
  {
    year: 2023,
    topic: 'multimodal',
    title: ['GPT-4 看图答题', 'GPT-4 takes visual questions'],
    story: [
      '一张图表配一个问题，模型能找出哪条曲线上升最快吗？OpenAI 展示了 GPT-4 的多模态能力：它可以一起接收图片和文字，再用文字给出回答。',
      'Which line on this chart rises fastest? OpenAI demonstrated GPT-4’s multimodal capabilities: the model could take an image and a written question together, then answer in text.',
    ],
    impact: [
      '用户能直接围绕图表、照片或文档提问，不必先把画面逐字描述出来。',
      'A chart, photo or document could be part of the question without a full written description.',
    ],
    source: 'OpenAI · GPT-4',
    url: 'https://openai.com/index/gpt-4-research/',
  },
  {
    year: 2025,
    topic: 'reasoning',
    title: ['R1 开放推理模型', 'Open reasoning with R1'],
    story: [
      'DeepSeek 发布 R1，用示范数据起步，再通过强化学习训练模型解决推理问题。团队还用大模型生成的解题示例训练较小的模型，并发布了六个蒸馏版本。',
      'DeepSeek released R1, combining initial examples with reinforcement learning for reasoning tasks. The team also trained smaller models on solutions generated by R1 and released six distilled versions.',
    ],
    impact: [
      '研究者可以下载不同规模的模型，比较推理能力与运行成本之间的取舍。',
      'Researchers could download different model sizes and compare reasoning quality against the cost of running them.',
    ],
    source: 'DeepSeek AI · R1',
    url: 'https://github.com/deepseek-ai/DeepSeek-R1',
  },
  {
    year: 2026,
    topic: 'context-window',
    title: ['K3 的百万词元窗口', 'K3’s million-token window'],
    story: [
      '月之暗面公布 Kimi K3，支持百万词元的上下文。它用 Kimi Delta Attention 提高长序列处理效率，又用注意力残差有选择地读取模型前面各层的信息。',
      'Moonshot AI introduced Kimi K3 with a one-million-token context window. Kimi Delta Attention helps handle long sequences efficiently, while Attention Residuals selectively retrieve information from earlier layers.',
    ],
    impact: [
      '窗口决定一次能放进多少材料。能否从中准确找到关键细节，还需要单独测试。',
      'Window size tells us how much fits. Finding a crucial detail in that material is a separate test.',
    ],
    source: 'Moonshot AI · Kimi K3',
    url: 'https://www.kimi.com/en/blog/kimi-k3',
  },
];
