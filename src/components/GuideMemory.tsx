import { MapPin, NotebookText } from 'lucide-react';
import { computeKvCacheMemoryGB } from '../utils/aiMath';
import type { Guide } from './guide';
import { type Frame, phase, ease, mix } from './motion';

export const memoryGuide: Guide = {
  zh: {
    question: '同一段对话，怎么让模型少占点显存？',
    steps: [
      [
        '给前文做笔记',
        '这里一个字算一个片段。每读一字记一张，蓝色标签帮忙找回绿色内容。',
        '读到“猫”时，前面的笔记还在。下次用到前文，就不用从头重算。',
      ],
      [
        '放大一个字',
        '只看一层里的“猫”。想象很多读者从不同角度读这个字，各记一份。',
        '这里有 128 位读者。各记各的，光一个“猫”字就要存 32,768 个数。',
      ],
      [
        '共用一份提要',
        '换种记法：让模型从同一个“猫”字提取一份要点，供大家共用。',
        '再记下它在句中的位置。这份提要只需 576 个数。',
      ],
      [
        '看看能省多少',
        '还有一种折中办法：把读者分成几组，每组共用一份笔记。',
        '对话越长，笔记越多。看最短的那条：共享提要占用的显存最少。',
      ],
    ],
    quiz: {
      prompt: '为什么共享提要能少占显存？',
      choices: ['每个片段少存一些数', '跳过了前面的片段'],
      answer: 0,
      why: '同一段对话，一个片段也没少。变化的是每个片段要存多少信息。',
    },
  },
  en: {
    question: 'Can a model keep track of the same chat using less memory?',
    steps: [
      [
        'Take notes',
        'Treat each word as one piece. The model keeps a note for each. Blue tags help it find the green details.',
        'At “cat”, the earlier notes are still there. The model can reuse them instead of starting over.',
      ],
      [
        'Zoom in on “cat”',
        'Look at one layer. Imagine readers who each study “cat” from a different angle and keep their own notes.',
        'This example has 128 readers. Their separate notes for “cat” alone take 32,768 numbers.',
      ],
      [
        'Share a summary',
        'Try a different design. The model makes one compact summary of “cat” for all readers to use.',
        'It also records where “cat” appears. The shared note takes just 576 numbers in all.',
      ],
      [
        'Compare storage',
        'There is a middle option: split the readers into groups and share one note per group.',
        'Longer chats need more notes. The shortest bar shows that a shared summary needs the least memory.',
      ],
    ],
    quiz: {
      prompt: 'Why does the shared summary use less memory?',
      choices: ['Fewer numbers per piece', 'It skips earlier words'],
      answer: 0,
      why: 'The chat stays the same length. Only the amount stored for each piece changes.',
    },
  },
};

const words = {
  zh: Array.from('我养了一只小白猫'),
  en: 'I have a tiny and very shy cat'.split(' '),
};
const blue = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
const muted = 'var(--fg-muted)';
const line = 'var(--hairline-strong)';
const format = (n: number) => n.toLocaleString('en-US');
const readers = Array.from({ length: 128 }, (_, i) => i);
const modes = ['mha', 'gqa', 'mla'] as const;

export function GuideMemory({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const write = move(0, 0.24) + 3 * phase(t, 0.24, 0.58) + 4 * phase(t, 0.58, 0.96);
  const zoom = move(1.06, 1.23);
  const copies = 1 + 15 * move(1.25, 1.58) + 112 * move(1.6, 1.95);
  const split = move(2, 2.27);
  const summary = move(2.24, 2.59);
  const position = move(2.6, 2.94);
  const exit = move(3.05, 3.18);
  const compare = move(3.06, 3.22);
  const length = Math.round(mix(1024, 16 * 1024, move(3.29, 3.95)));

  return (
    <g>
      {exit < 1 && (
        <g opacity={1 - exit}>
          {words[lang].map((word, i) => {
            const last = i === 7;
            const entry = phase(write, i, i + 1);
            const x = 54 + 76 * i;
            const focus = last ? zoom : 0;
            return (
              <g key={i} opacity={last ? 1 - move(3, 3.07) : 1 - move(1, 1.07)}>
                <g transform={`translate(${mix(x, 320, focus)},${mix(57, 40, focus)})`}>
                  <rect
                    x={-35}
                    y={-27}
                    width={70}
                    height={54}
                    rx={8}
                    fill="var(--bg-elevated)"
                    stroke={entry > 0 ? mint : line}
                    strokeWidth={2}
                  />
                  <text y={9} fontSize={en ? 22 : 28} fontWeight={600}>
                    {word}
                  </text>
                </g>
                <g opacity={1 - zoom}>
                  <path d={`M${x} 84V150`} stroke={line} strokeWidth={2} strokeDasharray="4 6" />
                  <circle
                    cx={x}
                    cy={mix(84, 150, entry)}
                    r={5}
                    fill={mint}
                    opacity={Math.sin(Math.PI * entry)}
                  />
                  <rect
                    x={x - 28}
                    y={150}
                    width={56}
                    height={84}
                    rx={6}
                    stroke={line}
                    fill="none"
                    strokeDasharray="5 4"
                  />
                </g>
                <g
                  transform={`translate(${mix(x, 96, focus)},${mix(mix(104, 192, ease(entry)), 102, zoom)}) scale(${mix(1, 0.38, zoom)} ${mix(1, 0.22, zoom)})`}
                  opacity={entry * (1 - move(1.18, 1.23))}
                >
                  <rect
                    x={-28}
                    y={-42}
                    width={56}
                    height={84}
                    rx={6}
                    fill="var(--bg-elevated)"
                    stroke={blue}
                    strokeWidth={2}
                  />
                  <rect x={-28} y={-42} width={56} height={22} rx={4} fill={blue} />
                  <path
                    d="M-17 -4H17M-17 11H17M-17 26H6"
                    fill="none"
                    stroke={mint}
                    strokeWidth={5}
                    strokeLinecap="round"
                  />
                </g>
              </g>
            );
          })}
          <g opacity={1 - move(1, 1.09)}>
            <rect x={173} y={292} width={20} height={20} rx={4} fill={blue} />
            <text x={246} y={311}>
              {en ? 'Tag' : '标签'}
            </text>
            <rect x={366} y={292} width={20} height={20} rx={4} fill={mint} />
            <text x={429} y={311}>
              {en ? 'Details' : '内容'}
            </text>
          </g>
          {zoom > 0 && (
            <g opacity={move(1.18, 1.25)}>
              <text x={203} y={48} opacity={1 - move(3, 3.07)}>
                {en ? 'The word' : '只看'}
              </text>
              <text x={474} y={48} opacity={1 - move(3, 3.07)}>
                {en ? 'in one layer' : '在一层里的笔记'}
              </text>
              <g
                transform={`translate(${mix(96, 37, split)} ${mix(102, 149, split)}) scale(${mix(1, 0.59, split)})`}
              >
                {readers.map((i) => {
                  const fill = phase(copies, i, i + 1);
                  const x = (i % 16) * 30;
                  const y = Math.floor(i / 16) * 24;
                  return (
                    <g key={i} transform={`translate(${x},${y})`}>
                      <rect x={-11} y={-9} width={22} height={18} rx={3} fill="var(--hairline)" />
                      <rect x={-11} y={-9} width={22 * fill} height={6} rx={2} fill={blue} />
                      <rect x={-11} y={-1} width={22 * fill} height={10} rx={2} fill={mint} />
                    </g>
                  );
                })}
              </g>
              <text x={175} y={325} opacity={1 - move(2, 2.08)}>
                {Math.floor(copies)}
                {en ? (copies < 2 ? ' note' : ' notes') : ' 份笔记'}
              </text>
              <text x={mix(442, 170, split)} y={325} fontWeight={650} fontSize={27}>
                {format(Math.floor(copies) * 256)}
                {en ? ' numbers' : ' 个数'}
              </text>
            </g>
          )}
          {split > 0 && (
            <g opacity={move(2.15, 2.28)}>
              <text x={170} y={115}>
                {en ? 'Separate notes' : '各记一份'}
              </text>
              <text x={474} y={115}>
                {en ? 'Shared summary' : '共享提要'}
              </text>
              <g transform={`translate(474,${mix(175, 206, summary)})`} opacity={summary}>
                <rect
                  x={-106}
                  y={-68}
                  width={212}
                  height={136}
                  rx={10}
                  fill="var(--bg-elevated)"
                  stroke={mint}
                  strokeWidth={2}
                />
                <NotebookText x={-82} y={-45} size={28} color={mint} />
                <text x={-39} y={-23} textAnchor="start">
                  {en ? 'Info' : '要点'}
                </text>
                <text x={82} y={-23} textAnchor="end">
                  {Math.floor(512 * summary)}
                </text>
                <g opacity={position}>
                  <path d="M-82 0H82" stroke={line} strokeWidth={2} />
                  <MapPin x={-82} y={18} size={28} color={blue} />
                  <text x={-39} y={40} textAnchor="start">
                    {en ? 'Place' : '位置'}
                  </text>
                  <text x={82} y={40} textAnchor="end">
                    {Math.floor(64 * position)}
                  </text>
                </g>
              </g>
              <text x={474} y={325} fontWeight={650} fontSize={27} opacity={summary}>
                {Math.floor(512 * summary) + Math.floor(64 * position)}
                {en ? ' numbers' : ' 个数'}
              </text>
            </g>
          )}
        </g>
      )}
      {compare > 0 && (
        <g opacity={compare} transform={`translate(0,${mix(18, 0, compare)})`}>
          <text x={320} y={43} fontSize={25} fontWeight={600}>
            {en ? 'Chat length: ' + format(length) + ' pieces' : '对话长度：' + format(length) + ' 个片段'}
          </text>
          {modes.map((mode, i) => {
            const label = en
              ? ['Separate notes', 'One per group', 'Shared summary']
              : ['各记一份', '分组共享', '共享提要'];
            const size = computeKvCacheMemoryGB(length / 1024, mode);
            const color = [blue, muted, mint][i];
            return (
              <g key={mode} opacity={move(3.15, 3.28)} transform={`translate(44,${103 + i * 90})`}>
                <text textAnchor="start">{label[i]}</text>
                <text x={552} textAnchor="end" fontWeight={650}>
                  {size.toFixed(2)} GiB
                </text>
                <rect y={15} width={552} height={24} rx={3} fill="var(--hairline)" />
                <rect
                  y={15}
                  width={(552 * size) / computeKvCacheMemoryGB(16, 'mha')}
                  height={24}
                  rx={3}
                  fill={color}
                />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
