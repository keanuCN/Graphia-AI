import { useState } from 'react';
import { Calculation, type Beat } from './Calculation';
import { GuideCanvas } from './GuideCanvas';
import type { Guide } from './guide';
import { ease, mix, phase, type Frame } from './motion';

export const tokenGuide: Guide = {
  zh: {
    question: '六个字，模型会切成几块？',
    steps: [
      ['先数一数', '读一遍“小猫喜欢吃鱼”。一共有几个字？', '我们数出六个字。再看看模型怎么切。'],
      ['切成小块', '从左往右找词表里最长的匹配。', '切出的一小块，就叫一个词元。'],
      ['换成编号', '每一块都有自己的编号，像书架上的索引。', '把编号按顺序排好，模型就能逐个查表。'],
      ['换份词表', '上下两排是同一句话。哪排格子更少？', '换份词表，字没变，词元数量却变了。'],
    ],
    quiz: {
      prompt: '六个字，为什么能只占四个词元？',
      choices: ['词表能把几个字合成一块', '模型漏掉了两个字'],
      answer: 0,
      why: '“小猫”和“喜欢”各占一块，“吃”和“鱼”各占一块。六个字都还在。',
    },
  },
  en: {
    question: 'Do six letters always mean six tokens?',
    steps: [
      [
        'Count the letters',
        'Read “catnap”. How many letters are there?',
        'Six letters. Now let’s see how the model splits them.',
      ],
      [
        'Split into pieces',
        'From the left, take the longest match in our list.',
        'Each matched piece is called a token.',
      ],
      [
        'Find each ID',
        'Each piece has an ID, like a library reference.',
        'Keep the IDs in order for the next lookup.',
      ],
      [
        'Switch lists',
        'Both rows spell “catnap”. Which uses fewer slots?',
        'Same text, different vocabulary, different token count.',
      ],
    ],
    quiz: {
      prompt: 'How can “catnap” fit into just two tokens?',
      choices: ['The list includes longer pieces', 'Four letters go missing'],
      answer: 0,
      why: 'One token holds “cat”, the other holds “nap”. All six letters are still there.',
    },
  },
};

// Deliberately small, made-up vocabularies. We split only these two fixed examples.
const samples = {
  zh: {
    text: '小猫喜欢吃鱼',
    units: { 小: 61, 猫: 24, 喜: 8, 欢: 17, 吃: 35, 鱼: 9 },
    extra: { 小猫: 42, 喜欢: 13 },
  },
  en: { text: 'catnap', units: { c: 12, a: 7, t: 6, n: 4, p: 57 }, extra: { cat: 24, nap: 13 } },
};

function split(lang: Frame['lang'], longer: boolean) {
  const { text, units, extra } = samples[lang];
  const list: Record<string, number> = longer ? { ...units, ...extra } : units;
  const keys = Object.keys(list).sort((a, b) => b.length - a.length);
  const pieces: { start: number; word: string; id: number }[] = [];
  for (let start = 0; start < text.length;) {
    const word = keys.find((k) => text.startsWith(k, start))!;
    pieces.push({ start, word, id: list[word] });
    start += word.length;
  }
  return pieces;
}

const lists = {
  zh: { short: split('zh', false), full: split('zh', true) },
  en: { short: split('en', false), full: split('en', true) },
};

const blue = 'var(--guide-blue)';
const mint = 'var(--accent-tertiary)';
const muted = 'var(--fg-muted)';
const line = 'var(--hairline-strong)';
const board = 'var(--bg-elevated)';

export function FoundationToken({ lang, step, progress, guided }: Frame & { guided: boolean }) {
  const [longer, setLonger] = useState(true);
  const en = lang === 'en';
  const { text, extra } = samples[lang];
  const { short, full } = lists[lang];
  const tokens = longer ? full : short;
  const n = tokens.length;
  const tokenCount = (count: number) =>
    en ? count + (count === 1 ? ' token' : ' tokens') : count + ' 个词元';
  const letters = en ? 'Letters' : '单字词表';
  const groups = en ? 'With chunks' : '加入长片段';
  const first = tokens[0];
  const second = tokens[1];
  const last = tokens[n - 1];
  const ids = tokens.map((p) => p.id).join(' ');
  const beat = (i: number, title: string, formula: string, result: string, note: string): Beat => ({
    at: i / 3,
    title,
    formula,
    result,
    note,
  });
  const beats =
    !guided &&
    [
      [0, 1, 2].map((i) =>
        beat(
          i,
          en ? ['Start', 'Continue', 'Finish'][i] : ['开头', '中间', '末尾'][i],
          text.slice(i * 2, i * 2 + 2),
          i === 0 ? '2' : i * 2 + ' + 2 = ' + (i * 2 + 2),
          en
            ? 'Count two more letters at a time. No token boundaries yet.'
            : '这里每次数两个字。先看原文，还没有划分词元。',
        ),
      ),
      [
        beat(
          0,
          en ? 'First match' : '第一块',
          text,
          first.word,
          en
            ? 'Start at the first letter. Find the longest matching piece in the chosen list.'
            : '从第一个字开始，在所选词表里找开头能匹配的最长一块。',
        ),
        beat(
          1,
          en ? 'Move on' : '移到下一块',
          text.slice(second.start),
          second.word,
          en
            ? 'Start again just after the first match. Do not count any letter twice.'
            : '从上一块结束的地方继续匹配，不能重复使用同一个字。',
        ),
        beat(
          2,
          en ? 'All pieces' : '数完所有块',
          tokens.map((p) => p.word).join('·'),
          tokenCount(n),
          en ? 'Count the pieces, not the letters inside them.' : '数的是切出的块数，而不是每块里面的字数。',
        ),
      ],
      [
        beat(
          0,
          en ? 'First ID' : '首个编号',
          first.word,
          String(first.id),
          en
            ? 'The ID comes from our example table. It is not a weight.'
            : '从示例词表里查出第一块的编号。编号大小不代表权重。',
        ),
        beat(
          1,
          en ? 'Last ID' : '末尾编号',
          last.word,
          String(last.id),
          en
            ? 'Look up the remaining tokens in order, through the last one.'
            : '按顺序逐块查找，直到最后一块。',
        ),
        beat(
          2,
          en ? 'Sequence' : '编号序列',
          en ? 'Input IDs' : '输入编号',
          ids,
          en ? 'One number per token. The order stays the same.' : '每块只记一个编号，顺序和原来的片段一致。',
        ),
      ],
      [
        beat(
          0,
          letters,
          text.split('').join('·'),
          tokenCount(text.length),
          en
            ? 'A letter-only vocabulary needs a slot for every letter.'
            : '只收单字时，每个字都要占一个位置。',
        ),
        beat(
          1,
          groups,
          full.map((p) => p.word).join('·'),
          tokenCount(full.length),
          en ? 'Longer pieces take one slot each, too.' : '几字合成的一块，也只占一个位置。',
        ),
        beat(
          2,
          en ? 'Difference' : '少占几格',
          text.length + ' − ' + full.length,
          String(text.length - full.length),
          en
            ? 'The length changes but the original spelling is intact.'
            : '两种词表占用的位置数不同，但都可以拼回完整的原句。',
        ),
      ],
    ][step];

  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const spread = move(0.01, 0.83);
  const scanned = phase(t, 0, 0.94) * text.length;
  const scan = phase(t, 1, 1.93) * n;
  const lookup = move(2, 2.28);
  const compact = move(2.68, 3.04);
  const compare = move(3, 3.2);
  const row = 162 - 65 * lookup - 15 * compact;
  const pitch = mix(en ? 23 : 41, 90, spread);
  const head = tokens[Math.floor(scan)];
  const matched = head ? head.start + (scan % 1) * head.word.length : text.length;
  const bottom = 239 - 74 * compact;
  const slot = (index: number) => 95 + index * 90;
  const cue = tokenGuide[lang].steps[step][progress < 0.5 ? 1 : 2];
  return (
    <>
      {beats && <Calculation beats={beats} />}
      <div className="foundation-tools" role="group" aria-label={en ? 'Vocabulary' : '分词词表'}>
        {[letters, groups].map((label, i) => (
          <button type="button" key={i} aria-pressed={longer === !!i} onClick={() => setLonger(!!i)}>
            {label}
          </button>
        ))}
      </div>
      <GuideCanvas label={cue + ' ' + text}>
        <text x="320" y={72 - 43 * lookup} fill={muted} fontSize="21">
          {step === 0
            ? en
              ? 'Original spelling'
              : '原句'
            : step === 1
              ? en
                ? 'Longest match'
                : '从左往右，优先取长片段'
              : en
                ? 'Token IDs · example'
                : '词元编号 · 教学示例'}
        </text>
        {tokens.map(({ word, start, id }, i) => {
          const center = slot(start + (word.length - 1) / 2);
          const picked = ease(phase(scan, i, i + 0.94));
          const color = i % 2 ? mint : blue;
          const x = mix(center, 320 + (i - (n - 1) / 2) * Math.min(98, 520 / n), compact);
          const flight = move(2.04 + (0.43 * i) / (n - 1), 2.25 + (0.43 * i) / (n - 1));
          const y = mix(row + 35, bottom - 25, flight);
          return (
            <g key={start}>
              <rect
                x={center - 45 * word.length + 4}
                y={row - 35}
                width={90 * word.length - 8}
                height="70"
                rx="10"
                fill={color}
                fillOpacity=".11"
                stroke={color}
                strokeWidth="2"
                opacity={picked}
              />
              {word.split('').map((ch, j) => {
                const index = start + j;
                const cx = 320 + (index - 2.5) * pitch;
                const place = mix(cx, center + (j - (word.length - 1) / 2) * (en ? 23 : 39), picked);
                const read = ease(phase(scanned, index, index + 1)) * move(0.15, 0.46);
                return (
                  <g key={j}>
                    <rect
                      x={cx - (pitch - 10) / 2}
                      y={row - 35}
                      width={pitch - 10}
                      height="70"
                      rx="10"
                      opacity={read * (1 - picked)}
                      fill={board}
                      stroke={line}
                      strokeWidth="2"
                    />
                    <text x={place} y={row + 12} fontSize="36" fontWeight="650">
                      {ch}
                    </text>
                  </g>
                );
              })}
              <g opacity={lookup}>
                <path
                  d={`M${center} ${row + 35} L${x} ${bottom - 25}`}
                  stroke={color}
                  strokeWidth="2"
                  strokeDasharray={flight === 1 ? undefined : '4 6'}
                  opacity={0.42 + flight * 0.4}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={6 + 4 * Math.sin(Math.PI * flight)}
                  fill={color}
                  opacity={Math.sin(Math.PI * flight)}
                />
                <g transform={`translate(${x} ${bottom})`} opacity={ease(phase(flight, 0.68, 1))}>
                  <rect x="-33" y="-25" width="66" height="50" rx="8" fill={board} stroke={color} />
                  <text y="9" fill={color} fontSize="26" fontWeight="650">
                    {id}
                  </text>
                </g>
              </g>
            </g>
          );
        })}
        <g opacity={1 - move(1.94, 2.03)}>
          <path d="M50 230 H590" stroke={line} strokeWidth="2" />
          <path
            d="M50 230 H590"
            stroke={mint}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray="1 1"
            strokeDashoffset={step === 0 ? 1 - scanned / text.length : 1 - matched / text.length}
          />
          <text x="320" y="278" fill={mint} fontSize="26" fontWeight="650">
            {step === 0
              ? Math.floor(scanned) + (en ? ' / 6 letters' : ' / 6 个字')
              : (en ? 'Found: ' : '已切出 ') + tokenCount(Math.floor(scan))}
          </text>
          <text x="320" y="323" fontSize="20" fill={muted}>
            {longer
              ? (en ? 'Also in the list: ' : '词表还收录了：') + Object.keys(extra).join(' · ')
              : en
                ? 'Single letters only'
                : '词表中只有单字'}
          </text>
        </g>
        <g opacity={compare}>
          {[text.length, full.length].map((count, i) => {
            const amount = phase(t, 3 + i * 0.33, 3.32 + i * 0.33) * count;
            const active = longer === !!i;
            const color = i ? mint : blue;
            return (
              <g key={i} transform={`translate(0 ${242 + i * 68})`} opacity={active ? 1 : 0.75}>
                <text x="109" y="8" fontSize="21" fontWeight={active ? 700 : 500}>
                  {i ? groups : letters}
                </text>
                {text.split('').map((_, j) => (
                  <g key={j}>
                    <rect
                      x={196 + j * 51}
                      y="-15"
                      width="42"
                      height="30"
                      rx="5"
                      stroke={line}
                      fill="none"
                      strokeDasharray="3 3"
                    />
                    <rect
                      x={196 + j * 51}
                      y="-15"
                      width={42 * ease(phase(amount, j, j + 1))}
                      height="30"
                      rx="5"
                      fill={color}
                    />
                  </g>
                ))}
                <text x="558" y="8" fontSize="23" fill={color} fontWeight="650">
                  {tokenCount(Math.floor(amount))}
                </text>
              </g>
            );
          })}
          <path
            d={`M${196 + full.length * 51} 332 v7 H493 v-7`}
            fill="none"
            stroke={mint}
            strokeWidth="3"
            pathLength="1"
            strokeDasharray="1 1"
            strokeDashoffset={1 - move(3.67, 3.97)}
          />
        </g>
      </GuideCanvas>
    </>
  );
}
