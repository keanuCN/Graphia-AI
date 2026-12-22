import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FlaskConical, RotateCcw } from 'lucide-react';
import type { LessonId } from '../data/courses';
import type { Lang } from '../data/i18n';
import {
  ATTENTION_PRESETS,
  MOE_TOKEN_SAMPLES,
  computeAttentionMatrix,
  computeKvCacheMemoryGB,
  computeMoeRouting,
  computeRopeVectors,
  softmax,
} from '../utils/aiMath';
import { decode } from './decoder';
import { nightLight, transformFood } from '../data/networkLessons';
import './practice.css';

type Exercise = {
  ask: string;
  choices: [string, string];
  answer: 0 | 1;
  explain: string;
  replayStep: number;
  variable: string;
  metric: string;
  // The prediction compares the two endpoints. Only this variable changes.
  range: [start: number, goal: number, step: number];
  valueLabel?: (x: number) => string;
  measure: (x: number) => number;
  format?: (n: number) => string;
  ceiling?: number;
};

const percent = (n: number) => (n * 100).toFixed(1) + '%';
const { qVectors, kVectors } = ATTENTION_PRESETS[0];
const itScores = computeAttentionMatrix(qVectors, kVectors).rawScores[4];
const targetBefore = softmax([-1, 0])[0];

function exercise(id: LessonId, lang: Lang): Exercise {
  const en = lang === 'en';
  const t = (zh: string, english: string) => (en ? english : zh);
  const rise = t('变大', 'Increases');
  const fall = t('变小', 'Decreases');
  switch (id) {
    case 'token': {
      const pairs = en ? ['cat', 'nap'] : ['小猫', '喜欢'];
      // A toy vocabulary with non-overlapping long pieces. Unknown pieces stay split.
      const split = (count: number) => [
        ...pairs.flatMap((word, i) => (i < count ? [word] : [...word])),
        ...(en ? [] : ['吃', '鱼']),
      ];
      return {
        ask: t(
          '逐字切开「小猫喜欢吃鱼」，再依次合并「小猫」和「喜欢」。最后剩几块？',
          'Start with six letters in “catnap”. Merge “cat”, then “nap”. How many pieces remain?',
        ),
        choices: en ? ['2', '3'] : ['4 块', '2 块'],
        answer: 0,
        explain: t(
          '每合并一对字就少一块。句子还是那六个字，词元变成了四个。',
          'Each three-letter merge replaces three pieces with one. The text stays the same, but six pieces become two.',
        ),
        replayStep: 3,
        variable: t('合并次数', 'Merges'),
        metric: t('词元数量', 'Token count'),
        range: [0, 2, 1],
        valueLabel: (n) => n + ' · ' + split(n).join(' / '),
        measure: (n) => split(n).length,
      };
    }
    case 'embedding':
      return {
        ask: t(
          '猫在 (2, 5)，狗在 (3, 4)。把狗向右移到 (5, 4)，它们的距离会怎样？',
          'Cat is at (2, 5), dog at (3, 4). Move dog right to (5, 4). What happens to the distance?',
        ),
        choices: [fall, rise],
        answer: 1,
        explain: t(
          '上下仍差一格，左右从差一格变成差三格。这张示意图上，两点离得更远了。',
          'The vertical gap stays at one. The horizontal gap grows from one to three, so the points end up farther apart.',
        ),
        replayStep: 3,
        variable: t('狗的位置', 'Dog position'),
        metric: t('两点距离', 'Distance'),
        range: [3, 5, 0.1],
        valueLabel: (x) => '(' + x.toFixed(1) + ', 4)',
        measure: (x) => Math.hypot(x - 2, 4 - 5),
        format: (n) => n.toFixed(2),
      };
    case 'neuron':
      return {
        ask: t(
          '夜里有人走过。把“天黑”的权重从 1 调到 2，灯会怎样？',
          'Someone walks by at night. Raise the darkness weight from 1 to 2. What happens to the lamp?',
        ),
        choices: [t('保持微亮', 'Stays dim'), t('变成全亮', 'Full brightness')],
        answer: 1,
        explain: t(
          '起初只有 25% 的底灯。加大权重后，脚步和天黑一起触发了另外 75% 的亮度。',
          'The base light gives 25%. With the higher weight, darkness and footsteps together add the other 75%.',
        ),
        replayStep: 2,
        variable: t('天黑的权重', 'Darkness weight'),
        metric: t('亮度', 'Brightness'),
        range: [1, 2, 0.1],
        measure: (x) => nightLight(1, 1, x).brightness / 100,
        format: percent,
        ceiling: 1,
      };
    case 'transformer':
      return {
        ask: t(
          '读完「小猫爱吃」，提高「小猫」的注意力分数，接「鱼」的机会会怎样？',
          'After “Cats love”, raise the attention score for “Cats”. What happens to the chance of “fish”?',
        ),
        choices: [rise, fall],
        answer: 0,
        explain: t(
          '在这个小模型里，「小猫」提供偏向鱼的线索。线索占比提高，最后选鱼的机会也增加。',
          'In this tiny model “Cats” is a clue for fish. More weight on that clue raises the chance of fish at the output.',
        ),
        replayStep: 1,
        variable: t('小猫的匹配分', 'Match score for “Cats”'),
        metric: t('接「鱼」的概率', 'Chance of “fish”'),
        range: [0, 2, 0.1],
        measure: (x) => transformFood(1, x).probabilities[0],
        format: percent,
        ceiling: 1,
      };
    case 'generation':
      return {
        ask: t(
          '「小猫喜欢」后面，「吃」得分最高。温度从 1 调到 2，它被抽中的机会会怎样？',
          'In “Cats love…” the top score goes to “eating”. If temperature rises from 1 to 2, how does its chance change?',
        ),
        choices: [fall, rise],
        answer: 0,
        explain: t(
          '温度升高，三个词的机会更接近。「吃」仍排第一，但占的那一段变窄了。',
          'Higher temperature evens out the chances. “Eating” still leads, but its strip gets narrower.',
        ),
        replayStep: 2,
        variable: t('温度', 'Temperature'),
        metric: t('抽到「吃」的概率', 'Chance of “eating”'),
        range: [1, 2, 0.1],
        measure: (x) => decode(lang, 0, 0, [x], [0]).probabilities[0],
        format: percent,
        ceiling: 1,
      };
    case 'attention':
      return {
        ask: t(
          '读到「它」时，如果允许它偷看后面的「饿了」，分给「猫」的注意力会怎样？',
          'What happens to the attention given to “Cat” if “it” can peek ahead at “starved”?',
        ),
        choices: [rise, fall],
        answer: 1,
        explain: t(
          '原本五个词分一整份注意力。让第六个词也分一份，「猫」的占比就会下降。',
          'Five words used to share all the attention. Giving some to the sixth leaves a smaller share for “Cat”.',
        ),
        replayStep: 2,
        variable: t('能看到的词', 'Visible words'),
        metric: t('分给「猫」的比例', 'Share for “Cat”'),
        range: [5, 6, 1],
        valueLabel: (n) => (n === 5 ? t('5 · 遮住后文', '5 · masked') : t('6 · 展开后文', '6 · unmasked')),
        measure: (x) => softmax(itScores.slice(0, x))[0],
        format: percent,
        ceiling: 1,
      };
    case 'training':
      return {
        ask: t(
          '拿「春天来了」只训练一次。学习率从 0.1 调到 1.5，再猜「来了」的机会能过半吗？',
          'Train once on “Spring arrives”. Raise the learning rate from 0.1 to 1.5. Will “arrives” get over 50%?',
        ),
        choices: [t('还不到一半', 'Below 50%'), t('超过一半', 'Above 50%')],
        answer: 1,
        explain: t(
          '两次都从同一个起点出发。这里较大的一步刚好让「来了」反超「走了」。这不代表步子越大越好。',
          'Both runs start at the same point. This larger step puts “arrives” just ahead of “fades”. Larger is not always better.',
        ),
        replayStep: 3,
        variable: t('学习率', 'Learning rate'),
        metric: t('更新后「来了」的概率', 'Chance of “arrives” after one update'),
        range: [0.1, 1.5, 0.1],
        measure: (x) => softmax([-1 + x * (1 - targetBefore), 0])[0],
        format: percent,
        ceiling: 1,
      };
    case 'moe':
      return {
        ask: t(
          '同一道代码题，把两位专家增加到四位。排名第一的代码专家占比会怎样？',
          'Give the same coding task to four experts instead of two. What happens to the lead expert’s share?',
        ),
        choices: [fall, rise],
        answer: 0,
        explain: t(
          '总共只有 100% 的份额。多请两位来分，第一位的分数没变，份额却变小了。',
          'Four experts now share the same 100%. The top score stays the same, but its share shrinks.',
        ),
        replayStep: 3,
        variable: t('上场的专家', 'Active experts'),
        metric: t('代码专家的占比', 'Code expert share'),
        range: [2, 4, 1],
        measure: (x) => computeMoeRouting(MOE_TOKEN_SAMPLES[0].logits, x).weights[0],
        format: percent,
        ceiling: 1,
      };
    case 'mla':
      return {
        ask: t(
          '每个词元的笔记大小不变。对话从 16K 加长到 32K，压缩后的缓存会占多少空间？',
          'Each note stays the same size. Double the context from 16K to 32K tokens. How much cache is needed?',
        ),
        choices: [t('和原来一样', 'Same amount'), t('原来的两倍', 'Twice as much')],
        answer: 1,
        explain: t(
          '每个词元一张笔记。压缩让每张更小，但笔记数量翻倍，合起来的大小也翻倍。',
          'Compression makes each note smaller. But twice as many notes still take twice the space.',
        ),
        replayStep: 3,
        variable: t('对话长度', 'Context length'),
        metric: t('压缩缓存占用', 'Compressed cache size'),
        range: [16, 32, 1],
        valueLabel: (x) => x + 'K',
        measure: (x) => computeKvCacheMemoryGB(x, 'mla'),
        format: (n) => n.toFixed(2) + ' GiB',
      };
    case 'rope':
      return {
        ask: t(
          '「猫」和「鱼」原本相隔四格。一起向右移三格，两根指针的夹角会怎样？',
          '“Cat” and “fish” are four places apart. Move both three places right. What happens to the angle between the hands?',
        ),
        choices: [t('不变', 'Same angle'), rise],
        answer: 0,
        explain: t(
          '两根指针各转了 54°。它们指的方向变了，但夹角仍是 87°。',
          'Each hand turns 54°. Both point in new directions, but the angle between them stays at 87°.',
        ),
        replayStep: 3,
        variable: t('猫和鱼的位置', 'Cat and fish positions'),
        metric: t('指针夹角', 'Angle between hands'),
        range: [0, 3, 1],
        valueLabel: (n) => t('猫 ', 'Cat ') + (2 + n) + ' · ' + t('鱼 ', 'Fish ') + (6 + n),
        measure: (n) => {
          const { angleMDeg, angleNDeg } = computeRopeVectors(2 + n, 6 + n);
          return angleNDeg + 15 - angleMDeg;
        },
        format: (n) => n + '°',
        ceiling: 180,
      };
    case 'rl':
      return {
        ask: t(
          '三盒糖加两颗共 17 颗。按每盒 4、5、6 颗的顺序试，查两次够吗？',
          'Three boxes plus two candies make 17. Try 4, 5 and 6 per box in order. Are two checks enough?',
        ),
        choices: [t('够了', 'Yes'), t('还要再查一次', 'Need one more')],
        answer: 0,
        explain: t(
          '第一次共 14 颗，差三颗；第二次共 17 颗，正好。多检查帮这次找到了答案，并没有训练模型。',
          'The first total is 14. The second is 17, an exact match. Extra checking found an answer but did not train the model.',
        ),
        replayStep: 2,
        variable: t('已检查的答案', 'Answers checked'),
        metric: t('离 17 颗最少还差', 'Closest gap to 17'),
        range: [1, 2, 1],
        valueLabel: (n) => [4, 5].slice(0, n).join(' → '),
        measure: (n) => Math.min(...[4, 5].slice(0, n).map((x) => Math.abs(17 - (3 * x + 2)))),
      };
  }
}

type PracticeProps = {
  id: LessonId;
  lang: Lang;
  close: () => void;
  review: (step: number) => void;
};

export function Practice(props: PracticeProps) {
  return <Experiment key={props.id} {...props} />;
}

function Experiment({ id, lang, close, review }: PracticeProps) {
  const en = lang === 'en';
  const experiment = exercise(id, lang);
  const {
    range: [start, goal, step],
    measure,
    format = String,
    valueLabel = String,
  } = experiment;
  const [pick, setPick] = useState<number>();
  const [setting, setSetting] = useState(start);
  const [tested, setTested] = useState(false);
  const unlocked = pick !== undefined;
  const correct = pick === experiment.answer;
  const baseline = measure(start);
  const current = measure(setting);
  const limit = experiment.ceiling ?? Math.max(baseline, measure(goal));
  const adjust = (n: number) => {
    setSetting(n);
    if (n === goal) setTested(true);
  };
  const reset = () => {
    setPick(undefined);
    setSetting(start);
    setTested(false);
  };
  const hint = !unlocked
    ? en
      ? 'Choose a prediction to unlock the slider.'
      : '先选一个答案，再用滑杆验证。'
    : en
      ? 'Drag all the way right or press Check to test your prediction.'
      : '把滑杆拖到最右，或点「验证」看结果。';
  return (
    <section
      className="practice-panel"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          close();
        }
      }}
      aria-label={en ? 'Hands-on experiment' : '动手实验'}
    >
      <header>
        <h2>
          <FlaskConical size={18} />
          {en ? 'Make a prediction' : '先猜一猜'}
        </h2>
        <button type="button" className="practice-close" onClick={close}>
          <ArrowLeft size={14} />
          {en ? 'Back to lesson' : '返回讲解'}
        </button>
      </header>
      <p className="practice-question">{experiment.ask}</p>
      <div className="practice-prediction" role="group" aria-label={experiment.ask}>
        {experiment.choices.map((choice, index) => (
          <button
            type="button"
            key={index}
            aria-pressed={index === pick}
            disabled={tested}
            onClick={() => setPick(index)}
          >
            {choice}
          </button>
        ))}
      </div>
      <div className="practice-instrument">
        <div className="practice-control">
          <label>
            <span>
              {experiment.variable} <b>{valueLabel(setting)}</b>
            </span>
            <input
              type="range"
              aria-label={experiment.variable}
              aria-valuetext={valueLabel(setting)}
              min={start}
              max={goal}
              step={step}
              value={setting}
              disabled={!unlocked}
              onChange={(event) => adjust(event.currentTarget.valueAsNumber)}
            />
          </label>
          <button type="button" disabled={!unlocked} onClick={() => adjust(setting === goal ? start : goal)}>
            {setting === goal ? (
              <>
                <ArrowLeft size={14} />
                {en ? 'Start' : '起点'}
              </>
            ) : (
              <>
                {en ? 'Check' : '验证'}
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
        <p>{experiment.metric}</p>
        {[baseline, current].map((n, index) => (
          <div key={index} className="practice-meter">
            <span>{index === 0 ? (en ? 'Start' : '起点') : en ? 'Now' : '当前'}</span>
            <span aria-hidden="true">
              <i style={{ transform: 'scaleX(' + n / limit + ')' }} />
            </span>
            <b>{format(n)}</b>
          </div>
        ))}
      </div>
      <div
        className="practice-feedback"
        data-result={tested ? (correct ? 'correct' : 'incorrect') : 'pending'}
        role="status"
      >
        {tested ? (
          <>
            <strong>
              {correct ? (
                <>
                  <Check size={16} />
                  {en ? 'As predicted' : '和你猜的一样'}
                </>
              ) : en ? (
                'Check the difference'
              ) : (
                '和预测不一样'
              )}
            </strong>
            {experiment.explain}
          </>
        ) : (
          hint
        )}
      </div>
      <footer>
        {tested && !correct && (
          <button type="button" className="practice-review" onClick={() => review(experiment.replayStep)}>
            <RotateCcw size={14} />
            {en ? 'Replay step ' : '回看第 '}
            {experiment.replayStep + 1}
            {en ? '' : ' 步'}
          </button>
        )}
        {unlocked && (
          <button type="button" className="practice-retry" onClick={reset}>
            <RotateCcw size={14} />
            {en ? 'Try again' : '再试一次'}
          </button>
        )}
      </footer>
    </section>
  );
}
