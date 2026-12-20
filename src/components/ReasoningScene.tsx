import { useState } from 'react';
import { type Frame, phase, ease } from './motion';
import { Calculation, type Beat } from './Calculation';
import './reasoning.css';

const target = 17;

function check(answer: number) {
  const product = 3 * answer;
  const result = product + 2;
  return { answer, product, result, reward: Number(result === target) };
}

const trial = check(3);
const candidates = [4, 5, 6].map(check);
const total = candidates.reduce((sum, c) => sum + c.reward, 0);
const mean = total / candidates.length;
const meanLabel = total + '/' + candidates.length;
const comparison = (c: ReturnType<typeof check>) => c.result + (c.reward ? ' = ' : ' ≠ ') + target;

export function ReasoningScene({ step, progress, lang }: Frame) {
  const [firstAnswer, setFirstAnswer] = useState(candidates[0].answer);
  const first = candidates.find((c) => c.answer === firstAnswer) ?? candidates[0];
  const [budget, setBudget] = useState(2);
  const t = step + progress;
  const en = lang === 'en';
  const tr = (zh: string, english: string) => (en ? english : zh);
  const order = [first, ...candidates.filter((c) => c !== first)];
  const allowed = order.slice(0, budget);
  const winner = allowed.find((c) => c.reward);

  // A single check occupies the whole chapter. Multiple checks get a third
  // each; when there are two, use the last third to show the retained answer.
  const checking = phase(t, 2, 3) * (budget === 1 ? 1 : 3);
  const index = Math.min(budget - 1, Math.floor(checking));
  const active = step === 0 ? trial : step === 2 ? allowed[index] : null;
  const run = step === 2 ? Math.min(1, checking - index) : progress;
  const training = step === 3;
  const reached = step === 0 || budget === 1 ? phase(run, 0.05, 0.85) : phase(run, 0.1, 0.82);
  const complete = step >= 2 ? Math.min(budget, Math.floor(checking + 0.1)) : 0;
  const match = allowed.slice(0, complete).find((c) => c.reward);
  const overview = step === 2 && budget === 2 && checking >= 2;
  const focus = overview && match ? match : active;
  const multiply = ease(phase(reached, 0.03, 1 / 3));
  const add = ease(phase(reached, 1 / 3, 2 / 3));
  const compare = ease(phase(reached, 2 / 3, 1));
  const verify = (slot: number): Beat => {
    const c = order[slot];
    return {
      at: slot / 3,
      title: tr('验证 ' + c.answer, 'Test ' + c.answer),
      note: tr(
        `第 ${slot + 1} 次：代入 ${c.answer}，先得到 ${c.product}，再加 2。和 17 比一比。`,
        `Try ${c.answer}: multiply to get ${c.product}, add 2, then compare with 17.`,
      ),
      formula: '3 × ' + c.answer + ' + 2',
      result: String(c.result),
    };
  };
  const verdict: Beat = {
    at: 2 / 3,
    title: tr('保留答案', 'Select'),
    note: winner
      ? tr(
          '结果等于 17，保留通过验证的答案。挑出答案不会训练模型。',
          'Keep the answer that produced 17. Selection does not train the model.',
        )
      : tr(
          '预算用完了，已检查的答案都不对。试着增加一次验证。',
          'No checked answer passed. Increase the budget to try one more.',
        ),
    formula: tr('验证过：', 'Tried: ') + allowed.map((c) => c.answer).join(en ? ', ' : '、'),
    result: winner ? 'x = ' + winner.answer : tr('未找到', 'No match'),
  };
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: tr('代入试算', 'Substitute'),
        note: tr(
          '先用 3 试一下验证规则。把它放进 x 的位置，乘上前面的 3。',
          'Test the rule using x = 3. First, multiply that value by 3.',
        ),
        formula: '3 × 3',
        result: String(trial.product),
      },
      {
        at: 1 / 3,
        title: tr('接着加二', 'Add two'),
        note: tr(
          '刚才的乘积是下一步的输入。在这个数上再加 2。',
          'Carry the product into the next operation and add 2.',
        ),
        formula: trial.product + ' + 2',
        result: String(trial.result),
      },
      {
        at: 2 / 3,
        title: tr('核对目标', 'Check'),
        note: tr(
          '结果和 17 不相等，所以 3 不是答案。其他候选也用同一套规则检查。',
          'This differs from 17, so 3 fails. Use this rule for every candidate.',
        ),
        formula: comparison(trial),
        result: tr('不通过', 'Fail'),
      },
    ],
    [
      {
        at: 0,
        title: tr('第一支', 'Branch 1'),
        note: tr(
          '换一组新候选。每条线代表一种尝试，先不判断对错。',
          'Start a fresh group. A branch is a proposed answer, not yet verified.',
        ),
        formula: tr('第一个候选', 'First candidate'),
        result: 'x = 4',
      },
      {
        at: 1 / 3,
        title: tr('增加候选', 'Branch 2'),
        note: tr(
          '同一题也可以提出不同答案。点击已出现的数字，可把它排到最前。',
          'The same question can yield other guesses. Click a number to try it first.',
        ),
        formula: tr('第二个候选', 'Next candidate'),
        result: 'x = 5',
      },
      {
        at: 2 / 3,
        title: tr('决定顺序', 'Order'),
        note: tr(
          `共三个候选，先试 ${first.answer}。预算为 ${budget}，这次只检查排在前面的 ${budget} 个。`,
          `Try ${first.answer} first. With a budget of ${budget}, only the first ${budget} of three are checked.`,
        ),
        formula: order.map((c) => c.answer).join(' → '),
        result: tr('查 ' + budget + ' 个', 'Test ' + budget),
      },
    ],
    budget === 1
      ? [
          {
            at: 0,
            title: tr('先乘三', 'Multiply'),
            note: tr(
              '只有一次机会，先拿排第一的数乘以 3。',
              'With one check available, multiply your first choice by 3.',
            ),
            formula: '3 × ' + first.answer,
            result: String(first.product),
          },
          {
            at: 1 / 3,
            title: tr('再加二', 'Add two'),
            note: tr('把乘积加上 2，得到等式左侧的结果。', 'Add 2 to get the left side of the equation.'),
            formula: first.product + ' + 2',
            result: String(first.result),
          },
          { ...verdict, formula: comparison(first) },
        ]
      : [verify(0), verify(1), budget === 2 ? verdict : verify(2)],
    [
      {
        at: 0,
        title: tr('给奖励', 'Reward'),
        note: tr(
          '现在进入训练，不再受刚才的预算限制。每个答案答对得 1，答错得 0。',
          'In training, score all candidates regardless of the earlier budget. Correct gets 1.',
        ),
        formula: tr('依次给 4、5、6 打分', 'Score 4, 5, 6'),
        result: candidates.map((c) => c.reward).join(', '),
      },
      {
        at: 1 / 3,
        title: tr('求平均', 'Average'),
        note: tr(
          '把三个奖励加起来，除以候选数。这个平均数就是组内比较的基准。',
          'Divide total reward by group size. Compare each reward with this baseline.',
        ),
        formula: '(' + candidates.map((c) => c.reward).join(' + ') + ') ÷ 3',
        result: meanLabel,
      },
      {
        at: 2 / 3,
        title: tr('减去均值', 'Center'),
        note: tr(
          '答案 5 的奖励高于平均，值得鼓励。另两条低于平均，训练时应减少倾向。',
          'Reward for 5 is above average, so favor that answer. Downweight the other two.',
        ),
        formula: '1 − ' + meanLabel,
        result: '+2/3',
      },
    ],
  ];
  const operations = training
    ? [
        [tr('奖励', 'Rewards'), '0 + 1 + 0'],
        [tr('总和', 'Sum'), total],
        [tr('候选数', 'Count'), '÷ ' + candidates.length],
        [tr('组均值', 'Mean'), meanLabel],
      ]
    : [
        [tr('输入', 'Input'), focus?.answer ?? 'x'],
        ['× 3', focus?.product ?? '3x'],
        ['+ 2', focus?.result ?? '3x + 2'],
        [tr('目标', 'Target'), focus && compare >= 1 ? (focus.reward ? '= ' : '≠ ') + target : target],
      ];
  const rail = training ? phase(progress, 0.32, 0.64) : active ? reached : 1;
  const contribution = ease(phase(t, 3.79, 3.97));
  const summary = overview ? phase(checking, 2, 3) : 0;
  // The value attached to the moving cursor is the last completed operation.
  const carried = focus && (reached < 1 / 3 ? focus.answer : reached < 2 / 3 ? focus.product : focus.result);
  const message = [
    tr('用 x = 3 示范一次验证。', 'Try the rule once with x = 3.'),
    tr('点击数字，选择先验证哪个答案。', 'Click a candidate to verify it first.'),
    match
      ? tr('保留 ', 'Keep ') + match.answer + ' · 3 × ' + match.answer + ' + 2 = 17'
      : complete === budget
        ? tr('还没有正确答案，试着增加一次验证。', 'No match yet. Increase the budget.')
        : tr('正在验证 ', 'Testing ') + active?.answer + ' · ' + (index + 1) + ' / ' + budget,
    progress < 1 / 3
      ? tr('训练阶段：三个候选都要评分。', 'Training: score all three candidates.')
      : progress < 2 / 3
        ? tr('全组奖励相加，除以候选数。', 'Divide the sum of rewards by group size.')
        : tr(
            '奖励减去均值，正数表示鼓励，负数表示抑制。',
            'Subtract the mean. Encourage positive results and discourage negative ones.',
          ),
  ][step];

  return (
    <div className="flow-lesson rl-tree">
      <Calculation beats={beats[step]} />
      <div className="rl-head">
        <strong>
          3 × <b>{focus?.answer ?? 'x'}</b> + 2 {focus ? '?=' : '='} {target}
        </strong>
        <label className="rl-budget">
          {tr('验证预算', 'Budget')}
          <input
            type="range"
            min={1}
            max={candidates.length}
            value={budget}
            disabled={training}
            aria-label={tr('验证预算', 'Verification budget')}
            onChange={(e) => setBudget(e.target.valueAsNumber)}
          />
          <b>{training ? tr('全组', 'All') : budget}</b>
        </label>
      </div>
      <div className="rl-ops">
        <div className="rl-rail" aria-hidden>
          <i style={{ width: rail * 100 + '%' }}>{focus && <b>{carried}</b>}</i>
        </div>
        {operations.map(([label, value], i) => {
          const light = active ? [1, multiply, add, 1][i] : ease(phase(rail * 3, i - 0.75, i));
          return (
            <div
              key={label}
              className="rl-op"
              data-on={i <= rail * 3}
              data-verdict={i === 3 && compare === 1 && focus ? (focus.reward ? 'pass' : 'fail') : undefined}
            >
              <small>{label}</small>
              <span style={{ opacity: light, transform: 'translateY(' + (1 - light) * -10 + 'px)' }}>
                {value}
              </span>
            </div>
          );
        })}
      </div>
      <svg className="rl-fork" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
        {candidates.map((c, i) => {
          const end = 100 + 200 * i;
          const path = 'M300 0C300 32 ' + end + ' 28 ' + end + ' 60';
          const rank = order.indexOf(c);
          const drawn = ease(phase(t - 1, i / 3, i / 3 + 0.27));
          const graded = training && progress > 0.08 + i * 0.08;
          const checked = complete > rank || graded;
          const color = checked
            ? c.reward
              ? 'var(--signal-pass)'
              : 'var(--signal-fail)'
            : 'var(--accent-secondary)';
          const packet =
            step === 1
              ? drawn
              : training
                ? progress < 2 / 3
                  ? 1 - phase(progress, 0.15 + i * 0.055, 0.39 + i * 0.055)
                  : phase(progress, 2 / 3, 0.81)
                : c === active && !overview
                  ? run < 0.5
                    ? 1 - phase(run, 0, 0.26)
                    : phase(run, 0.78, 0.98)
                  : 0;
          return (
            <g key={c.answer}>
              <path d={path} stroke="var(--hairline-strong)" strokeDasharray="4 6" />
              <path
                d={path}
                pathLength="1"
                stroke={color}
                strokeWidth="2"
                strokeDasharray="1"
                strokeDashoffset={1 - drawn}
                opacity={checked || c === active || rank === 0 ? 1 : 0.55}
              />
              {packet > 0 && packet < 1 && (
                <path
                  d={path}
                  stroke="var(--fg-primary)"
                  strokeWidth="5"
                  pathLength="1"
                  strokeLinecap="round"
                  strokeDasharray=".06 1"
                  strokeDashoffset={-packet * 0.94}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="rl-leaves">
        {candidates.map((c, i) => {
          const rank = order.indexOf(c);
          const checked = complete > rank || (training && progress > 0.08 + i * 0.08);
          const show = ease(phase(t - 1, i / 3 + 0.1, i / 3 + 0.31));
          const deviation = c.reward - mean;
          const score = ease(phase(t, 3 + i * 0.08, 3.16 + i * 0.08));
          const filled = Math.max(phase(checking, rank, rank + 1), score);
          const status = checked
            ? c.reward
              ? 'pass'
              : 'fail'
            : c === active || c === first
              ? 'first'
              : 'idle';
          const signed =
            (deviation > 0 ? '+' : '−') +
            Math.abs(c.reward * candidates.length - total) +
            '/' +
            candidates.length;
          return (
            <div data-state={status} key={c.answer}>
              <button
                type="button"
                className="rl-node"
                aria-label={en ? 'Verify ' + c.answer + ' first' : '优先验证 ' + c.answer}
                aria-pressed={c === first}
                disabled={show === 0 || training}
                onClick={() => setFirstAnswer(c.answer)}
              >
                <strong
                  style={{
                    transform: 'translateY(' + (show ? 1 - show : 0) * -10 + 'px)',
                    opacity: show || 0.55,
                  }}
                >
                  {show === 0 ? '?' : c.answer}
                </strong>
                <span>
                  {show === 0
                    ? tr('分支 ', 'Branch ') + (i + 1)
                    : checked
                      ? comparison(c)
                      : c === active
                        ? tr('验证中', 'Testing')
                        : rank >= budget
                          ? tr('预算外', 'Skipped')
                          : tr('顺位 ', 'Order ') + (rank + 1)}
                </span>
                <i style={{ width: 100 * filled + '%' }} />
              </button>
              {training && (
                <div
                  className="rl-reward"
                  style={{ opacity: score, transform: 'translateY(' + (1 - score) * -8 + 'px)' }}
                >
                  {tr('奖励 ', 'Reward ')}
                  {c.reward}
                  <div className="rl-scale" aria-hidden>
                    <i style={{ width: 50 * Math.abs(deviation) * contribution + '%' }} />
                  </div>
                  <b style={{ opacity: phase(progress, 0.68, 0.86) }}>
                    {c.reward} − {meanLabel} = {signed}
                  </b>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!training && (
        <div className="rl-recap" aria-hidden>
          {focus ? (
            <>
              <span>3 × {focus.answer} + 2</span>
              <span style={{ opacity: multiply }}> → {focus.product} + 2</span>
              <span style={{ opacity: add }}> → {focus.result}</span>
              <b
                style={{
                  opacity: compare,
                  color: focus.reward ? 'var(--signal-pass)' : 'var(--signal-fail)',
                }}
              >
                {focus.reward ? ' = ' : ' ≠ '}
                {target}
              </b>
              {overview && (
                <i
                  style={{
                    width: 100 * summary + '%',
                    background: match ? 'var(--signal-pass)' : 'var(--signal-fail)',
                  }}
                />
              )}
            </>
          ) : (
            <span>
              {tr('验证顺序', 'Order')} ·{' '}
              {order.map((c, i) => (
                <b
                  key={c.answer}
                  style={{
                    color: i >= budget ? 'var(--fg-muted)' : 'var(--accent-secondary)',
                    opacity: ease(
                      phase(progress, candidates.indexOf(c) / 3 + 0.15, candidates.indexOf(c) / 3 + 0.33),
                    ),
                  }}
                >
                  {i ? ' → ' : ''}
                  {c.answer}
                </b>
              ))}
            </span>
          )}
        </div>
      )}
      <p aria-live="polite">{message}</p>
    </div>
  );
}
