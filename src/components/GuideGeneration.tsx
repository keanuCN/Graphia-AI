import type { Guide } from './guide';
import type { decode } from './decoder';
import { ease, mix, phase, tokenRounds, type Frame } from './motion';

export const generationGuide: Guide = {
  zh: {
    question: 'AI 是怎么把半句话接下去的？',
    steps: [
      [
        '留一个空',
        '你会在问号处填什么？试着点一个词，再按播放。',
        '这里把一句话切成小块。模型读完前面的内容，先只猜下一块。',
      ],
      [
        '给选项打分',
        '看三个词下面的短条。模型根据前文，给每个接法打分。',
        '条越长，模型觉得这个词接在这里越合适。它还没做选择。',
      ],
      [
        '分成三段',
        '把分数换成被抽中的机会，也就是概率。三个词加起来是 100%。',
        '现在把三段拼成一把尺子。机会越大，占的位置就越宽。',
      ],
      [
        '抽一个词',
        '指针会随机停在尺子上。猜猜它会落在哪种颜色里？',
        '看亮起的词。哪怕只占一小段，也有机会被选中。',
      ],
      ['接到句尾', '跟着亮起的词，看它飞回刚才的空格。', '新词也成了前文。再留一个空，就能接着往下写。'],
    ],
    quiz: {
      prompt: '如果「吃」占了一半，下次一定抽到它吗？',
      choices: ['一定会', '不一定'],
      answer: 1,
      why: '占一半，就像抛硬币猜正反面。指针还有一半的机会落在别的词上。',
    },
  },
  en: {
    question: 'How does AI finish a sentence?',
    steps: [
      [
        'Leave a blank',
        'What would you put in the blank? Pick a word, then press Play.',
        'The sentence splits into pieces. Using what came before, the model guesses just one more.',
      ],
      [
        'Score the options',
        'Watch the bars grow as the model scores each possible next word.',
        'A longer bar means a better fit. No word has been picked yet.',
      ],
      [
        'Share the space',
        'Turn scores into chances, or probabilities. Together they make 100%.',
        'Join the three strips into one ruler. A larger chance gets a wider strip.',
      ],
      [
        'Pick one word',
        'The pointer will stop at a random spot. Which color will it land on?',
        'The word in that color lights up. Even a narrow strip can win.',
      ],
      [
        'Fill the blank',
        'Follow the chosen word as it flies back to the blank.',
        'It now counts as part of the input. Leave a new blank to keep writing.',
      ],
    ],
    quiz: {
      prompt: 'If “eating” takes up half the ruler, must it win?',
      choices: ['Yes', 'Not necessarily'],
      answer: 1,
      why: 'Half the ruler is like a coin flip. The pointer can still land on another word.',
    },
  },
};

// The fast follow-up rounds revisit the same operations with a longer input.
export function generationCue(
  lang: Frame['lang'],
  round: number,
  step: number,
): Guide['zh']['steps'][number] {
  const title = generationGuide[lang].steps[step][0];
  const final = round === tokenRounds - 1;
  const cues =
    lang === 'zh'
      ? [
          ['句子变长了。', '还是只填一格。'],
          ['前文变了。', '新选项也要重新打分。'],
          ['换成被抽中的机会。', '再拼成一整条。'],
          ['重新抽一次。', '看哪一段亮起来。'],
          ['把这个词接上去。', final ? '只填一格，重复三次，就写出了这句话。' : '再来最后一轮。'],
        ]
      : [
          ['More words now.', 'Still just one blank.'],
          ['The input changed.', 'Score the new options.'],
          ['Find the chances.', 'Join the strips again.'],
          ['Draw again.', 'Which strip lights up?'],
          ['Add this word.', final ? 'One blank at a time, three times. A sentence!' : 'One final round.'],
        ];
  return [title, cues[step][0], cues[step][1]];
}

const tones = ['var(--guide-blue)', 'var(--accent-tertiary)', 'var(--signal-warn)'];
const ground = 'var(--bg-ground)';
const ink = 'var(--fg-primary)';

export function GuideGeneration({
  state,
  step,
  progress,
  lang,
  round,
  guess,
  onGuess,
}: Frame & {
  guess?: number;
  onGuess: (index: number) => void;
  state: ReturnType<typeof decode>;
  round: number;
}) {
  const { tokens, words, logits, probabilities, choice, pointer } = state;
  const t = step + progress;
  const at = (a: number, b: number) => ease(phase(t, a, b));
  const en = lang === 'en';
  const last = round === tokenRounds - 1;
  const predict = round === 0 && step === 0;
  const guessedWord = guess === undefined ? null : words[guess];
  const split = round ? 1 : at(0.05, 0.46);
  const reveal = at(0.24, 0.98);
  const joined = at(2.35, 2.98);
  const sampled = at(3.77, 3.96);
  const flight = at(4.08, 4.76);
  const next = last ? 0 : at(4.75, 5);
  const spread = 1 - at(3.94, 4.52);
  const mark = pointer * at(3.19, 3.77);
  const pick = words[choice];
  const width = (word: string) => (word ? Math.max(72, (en ? 15 : 28) * word.length + 22) : 94);
  // Keep the existing words on screen as the blank becomes the next word.
  function layout(row: string[]) {
    const total = row.reduce((sum, word) => sum + width(word) + 10, -10);
    const scale = Math.min(1, 600 / total);
    let left = 320 - (total * scale) / 2;
    return row.map((word) => {
      const w = width(word) * scale;
      const x = left + w / 2;
      left += w + 10 * scale;
      return { x, w, scale };
    });
  }
  const before = layout([...tokens, '']);
  const after = layout([...tokens, pick]);
  const more = layout([...tokens, pick, '']);
  const slots = before.map((cell, i) => {
    const track = (key: keyof typeof cell) => mix(mix(cell[key], after[i][key], flight), more[i][key], next);
    return { x: track('x'), w: track('w'), scale: track('scale') };
  });
  const blank = slots[tokens.length];
  const newBlank = more[tokens.length + 1];
  const lineY = 70 + (1 - reveal) * (round ? 50 : 0);
  const tray = (i: number) => 120 + i * 200;
  const wordY = 198;
  const entry = (i: number) => (round ? at(0.35 + i * 0.12, 0.72 + i * 0.12) : 1);
  const largest = Math.max(...logits);
  const pct = at(2.08, 2.38);
  const target = (x: number) => 30 + x * 580;
  return (
    <g fontWeight="600">
      {words.map((word, i) => {
        const start = probabilities.slice(0, i).reduce((a, b) => a + b, 0);
        const color = tones[i];
        const x = tray(i);
        const chosen = i === choice;
        const arrive = entry(i);
        const link = round ? arrive : at(0.15 + i * 0.12, 0.65 + i * 0.12);
        const score = at(1 + i * 0.1, 1.7 + i * 0.1);
        const weight = probabilities[i];
        const width = mix(((160 * logits[i]) / largest) * score, 580 * weight, joined);
        const left = mix(x - 80, target(start), joined);
        const center = left + width / 2;
        const y = mix(261, 281, pct);
        const wire = 'M' + blank.x + ' ' + (lineY + 32) + ' C' + blank.x + ' 132 ' + x + ' 115 ' + x + ' 163';
        return (
          <g key={i} opacity={arrive * spread}>
            <path
              d={wire}
              stroke={color}
              strokeOpacity=".46"
              strokeWidth="2"
              fill="none"
              pathLength="1"
              strokeDasharray="1 1"
              strokeDashoffset={1 - link}
            />
            <path
              d={wire}
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              pathLength="1"
              strokeDasharray=".001 1"
              strokeDashoffset={-score}
              opacity={Math.sin(score * Math.PI)}
            />
            <g opacity={1 - (chosen ? 0 : 0.75) * sampled}>
              <rect
                x={x - 90}
                y={165 + 16 * (1 - arrive)}
                rx="10"
                width="180"
                height="64"
                stroke={color}
                fill={color}
                fillOpacity={0.08 + (chosen ? sampled * 0.18 : 0)}
                strokeWidth={chosen ? 1.6 + sampled * 2 : 1.6}
              />
              <rect
                x={x - 80}
                y={y - 8}
                width="160"
                height="16"
                rx="3"
                fill="var(--hairline)"
                opacity={at(0.91, 1.1) * (1 - joined)}
              />
              <path
                d={`M${x} 229 L${center} ${y - 12}`}
                stroke={color}
                strokeWidth="2"
                opacity={joined * 0.7}
              />
              <rect
                x={left}
                y={y - 8 - joined * 5}
                width={width}
                height={16 + joined * 10}
                fill={color}
                rx={3 * (1 - joined)}
              />
              <text x={x} y="313" fill={color} opacity={score * (1 - pct)}>
                {(score * logits[i]).toFixed(2)}
                {en ? '' : ' 分'}
              </text>
              <text
                x={x}
                y="255"
                fontSize="22"
                stroke={ground}
                strokeWidth="6"
                paintOrder="stroke"
                fill={color}
                opacity={pct}
              >
                {(weight * 100).toFixed(1)}%
              </text>
            </g>
          </g>
        );
      })}
      <g transform={`translate(${target(mark)} 297)`} opacity={at(3.02, 3.2) * spread}>
        <path d="M0 0 L-12 16 H-3 V37 H3 V16 H12 Z" fill={ink} />
      </g>
      {tokens.map((word, i) => {
        const { x, w, scale } = slots[i];
        return (
          <g key={i} transform={`translate(${x} ${lineY})`}>
            <rect
              x={-w / 2}
              y="-31"
              width={w}
              height="62"
              rx="9"
              fill="var(--bg-panel)"
              stroke="var(--hairline-strong)"
              opacity={split}
            />
            <text y="10" fontSize={27 * scale}>
              {word}
            </text>
          </g>
        );
      })}
      {[blank, newBlank].map(({ x, w }, i) => (
        <g key={i} transform={`translate(${x} ${lineY})`} opacity={i ? next : 1 - flight}>
          <rect
            x={-w / 2}
            y="-31"
            width={w}
            height="62"
            rx="9"
            fill="var(--guide-blue)"
            fillOpacity=".1"
            stroke="var(--guide-blue)"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <text y="11" fontSize="32" fill="var(--guide-blue)">
            ?
          </text>
        </g>
      ))}
      {words.map((word, i) => {
        const chosen = i === choice;
        const amount = chosen ? flight : 0;
        const appear = entry(i);
        return (
          <g
            key={i}
            opacity={appear * (chosen ? 1 : spread * (1 - 0.75 * sampled))}
            transform={`translate(${mix(tray(i), blank.x, amount)} ${mix(wordY + 16 * (1 - appear), lineY, amount)})`}
          >
            {chosen && (
              <rect
                x={-blank.w / 2}
                y="-31"
                width={blank.w}
                height="62"
                rx="9"
                stroke={tones[i]}
                fill="var(--bg-panel)"
                opacity={amount}
              />
            )}
            <text y="10" fontSize={mix(29, 27 * blank.scale, amount)} fill={tones[i]}>
              {word}
            </text>
          </g>
        );
      })}
      {round === 0 && (
        <>
          {predict &&
            words.map((word, i) => (
              <g
                key={i}
                className="guide-guess"
                role="button"
                tabIndex={0}
                aria-label={(en ? 'I predict ' : '我猜是') + word}
                aria-pressed={guess === i}
                onClick={() => onGuess(i)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.stopPropagation();
                    onGuess(i);
                  }
                }}
              >
                <rect
                  x={tray(i) - 90}
                  y="165"
                  width="180"
                  height="64"
                  rx="10"
                  stroke={tones[i]}
                  strokeWidth="4"
                  fill={tones[i]}
                />
              </g>
            ))}
          {guess !== undefined && (
            <text
              x={tray(guess)}
              y="152"
              fontSize="20"
              stroke={ground}
              strokeWidth="6"
              paintOrder="stroke"
              opacity={spread}
              fill={ink}
            >
              {en ? 'Your pick' : '你猜的'}
            </text>
          )}
          <text x="320" y="297" fill="var(--fg-muted)" opacity={1 - at(0.8, 1)}>
            {guessedWord
              ? en
                ? 'Watch which word the model picks.'
                : '看看模型会不会和你选得一样。'
              : en
                ? 'Tap a word to make a guess'
                : '点一个词，猜猜模型会选谁'}
          </text>
          {guessedWord && (
            <text x="320" y="238" opacity={at(4.5, 4.76) * (1 - next)} fill="var(--accent-tertiary)">
              {en
                ? (guess === choice ? 'Same pick! ' : 'Different picks. ') +
                  'You: ' +
                  guessedWord +
                  ' · AI: ' +
                  pick
                : (guess === choice ? '猜中啦！' : '这次不一样。') +
                  '你选了「' +
                  guessedWord +
                  '」，模型抽到了「' +
                  pick +
                  '」。'}
            </text>
          )}
        </>
      )}
      <text
        x="320"
        y="222"
        opacity={round ? (1 - reveal) * (1 - next) : 0}
        fontSize="24"
        fill="var(--fg-muted)"
      >
        {en ? 'What could come next?' : '猜猜看，下一个词是什么？'}
      </text>
      {last && (
        <text x="320" y="220" opacity={at(4.68, 4.96)} fontSize="26" fill="var(--accent-tertiary)">
          {en ? 'Three new pieces, one at a time.' : '一次只填一格，已经接了三格。'}
        </text>
      )}
    </g>
  );
}
