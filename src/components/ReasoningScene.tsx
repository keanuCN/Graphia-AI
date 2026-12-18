import { useState } from 'react';
import { type Frame, phase, ease } from './motion';
import './reasoning.css';

const candidates = [4, 5, 6].map((answer) => {
  const result = 3 * answer + 2;
  return { answer, result, reward: Number(result === 17) };
});
const total = candidates.reduce((sum, c) => sum + c.reward, 0);
const mean = total / candidates.length;

export function ReasoningScene({ step, progress, lang }: Frame) {
  const [first, setFirst] = useState(candidates[0]);
  const [budget, setBudget] = useState(2);
  const en = lang === 'en';
  const t = step + progress;
  const order = [first, ...candidates.filter((c) => c !== first)];
  const checks = phase(t, 2, 2.94) * budget;
  const active = t >= 2 && checks < budget ? order[Math.floor(checks)] : null;
  const match = order.slice(0, Math.floor(checks)).find((c) => c.reward);
  const training = t >= 3;
  const run = active ? checks % 1 : phase(t, 0, 1);
  const signal = active ? phase(run, 0.16, 0.9) : run;
  const x = active?.answer;
  const operations = [
    [en ? 'Input' : '输入', x ?? 'x'],
    ['× 3', x ? 3 * x : '3x'],
    ['+ 2', active?.result ?? '3x + 2'],
    [en ? 'Target' : '目标', active && signal >= 1 ? (active.reward ? '= 17' : '≠ 17') : '17'],
  ];

  return (
    <div className="flow-lesson rl-tree">
      <div className="rl-head">
        <strong>
          3 × <b>{x ?? '?'}</b> + 2 {active ? '?' : ''}= 17
        </strong>
        <label className="rl-budget">
          {en ? 'Budget' : '验证预算'}
          <input
            type="range"
            min={1}
            max={candidates.length}
            value={budget}
            aria-label={en ? 'Verification budget' : '验证预算'}
            onChange={(e) => setBudget(e.target.valueAsNumber)}
          />
          <b>{budget}</b>
        </label>
      </div>
      <div className="rl-ops">
        <div className="rl-rail" aria-hidden>
          <i style={{ width: signal * 100 + '%' }} />
        </div>
        {operations.map(([label, value], i) => (
          <div key={label} className="rl-op" data-on={i <= signal * 3}>
            <small>{label}</small>
            <span>{i > signal * 3 && i < 3 ? '·' : value}</span>
          </div>
        ))}
      </div>
      <svg className="rl-fork" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
        {candidates.map((c, index) => {
          const end = 100 + 200 * index;
          const path = 'M300 0C300 32 ' + end + ' 28 ' + end + ' 60';
          const rank = order.indexOf(c);
          const reach = ease(phase(t, 1 + index * 0.29, 1.39 + index * 0.29));
          const checked = checks >= rank + 1 || t >= 3.3;
          const color = checked
            ? c.reward
              ? 'var(--signal-pass)'
              : 'var(--signal-fail)'
            : 'var(--accent-secondary)';
          return (
            <g key={c.answer}>
              <path d={path} stroke="var(--hairline-strong)" strokeDasharray="4 6" />
              <path
                d={path}
                pathLength="1"
                stroke={color}
                strokeWidth="2"
                strokeDasharray="1"
                strokeDashoffset={1 - reach}
                opacity={checked || rank === 0 ? 1 : 0.6}
              />
              {c === active && (
                <path
                  d={path}
                  stroke="var(--fg-primary)"
                  strokeWidth="5"
                  pathLength="1"
                  strokeDasharray=".12 1"
                  strokeDashoffset={phase(run, 0, 0.2) - 1}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="rl-leaves">
        {candidates.map((c, index) => {
          const rank = order.indexOf(c);
          const checked = checks >= rank + 1 || t >= 3.3;
          const show = ease(phase(t, 1.2 + index * 0.29, 1.42 + index * 0.29));
          const deviation = c.reward - mean;
          const score = ease(phase(t, 3 + index * 0.07, 3.3 + index * 0.07));
          const filled = Math.max(phase(checks, rank, rank + 1), score);
          const bar = ease(phase(t, 3.42, 4));
          const status = checked
            ? c.reward
              ? 'pass'
              : 'fail'
            : c === active || c === first
              ? 'first'
              : 'idle';
          const result = c.result + (c.reward ? ' = 17' : ' ≠ 17');
          return (
            <div data-state={status} key={c.answer}>
              <button
                className="rl-node"
                aria-label={en ? 'Verify ' + c.answer + ' first' : '优先验证 ' + c.answer}
                aria-pressed={c === first}
                disabled={show === 0 || training}
                onClick={() => setFirst(c)}
              >
                <strong style={{ transform: 'translateY(' + (show ? 1 - show : 0) * -10 + 'px)', opacity: show || 0.55 }}>
                  {show === 0 ? '?' : c.answer}
                </strong>
                <span>
                  {show === 0
                    ? (en ? 'Branch ' : '分支 ') + (index + 1)
                    : checked
                      ? result
                      : c === active
                        ? en
                          ? 'Checking'
                          : '验证中'
                        : t < 2 && rank === 0
                          ? en
                            ? 'First check'
                            : '优先验证'
                          : en
                            ? 'Pending'
                            : '待验证'}
                </span>
                <i style={{ width: 100 * filled + '%' }} />
              </button>
              <div
                className="rl-reward"
                style={{ opacity: score, transform: 'translateY(' + (1 - score) * -8 + 'px)' }}
              >
                {en ? 'Reward ' : '奖励 '}
                {c.reward}
                <div className="rl-scale" aria-hidden>
                  <i style={{ width: 50 * Math.abs(deviation) * bar + '%' }} />
                </div>
                <b style={{ opacity: phase(t, 3.42, 3.65) }}>
                  {deviation > 0 ? '+' : '−'}
                  {Math.abs(c.reward * candidates.length - total)}/{candidates.length}
                </b>
              </div>
            </div>
          );
        })}
      </div>
      <p aria-live="polite">
        {step === 0 && (en ? 'Which number solves the equation?' : '哪个数能让等式成立？')}
        {step === 1 && (en ? 'Choose the first branch to verify.' : '点击一个候选，决定先验证哪个数。')}
        {step === 2 &&
          (match
            ? (en ? 'Keep ' : '保留 ') +
              match.answer +
              (en ? ': 3 × ' : '：3 × ') +
              match.answer +
              ' + 2 = 17'
            : active
              ? (en ? 'Checking ' : '正在验证 ') + active.answer
              : en
                ? 'No match yet. Increase the budget.'
                : '还没有正确答案，试着增加一次验证。')}
        {step === 3 &&
          (t < 3.42
            ? en
              ? 'Score every candidate in the group.'
              : '为整组候选分别打分。'
            : (en ? 'Group mean = ' : '组内平均奖励 = ') +
              total +
              '/' +
              candidates.length +
              (en ? ' · Bars show deviation from the mean.' : ' · 色条表示相对均值的偏差'))}
      </p>
    </div>
  );
}
