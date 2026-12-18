import { useState } from 'react';
import type { Lang } from '../data/i18n';
import './reasoning.css';

const candidates = [4, 5, 6].map((answer) => {
  const result = 3 * answer + 2;
  return { answer, result, reward: Number(result === 17) };
});
const total = candidates.reduce((sum, c) => sum + c.reward, 0);
const mean = total / candidates.length;

export function ReasoningScene({ step, lang = 'zh' }: { step: number; lang?: Lang }) {
  const [first, setFirst] = useState(candidates[0]);
  const [budget, setBudget] = useState(2);
  const order = [first, ...candidates.filter((c) => c !== first)];
  const training = step === 3;
  const checked = order.slice(0, training ? order.length : step === 2 ? budget : 0);
  const match = checked.find((c) => c.reward);
  const branches = candidates.map((candidate) => {
    const rank = order.indexOf(candidate);
    const status = checked.includes(candidate)
      ? candidate.reward
        ? 'pass'
        : 'fail'
      : step === 1 && rank === 0
        ? 'first'
        : 'idle';
    return { ...candidate, rank, status, candidate };
  });

  return (
    <div className="rl-tree">
      <div className="rl-root">
        3 × <b>?</b> + 2 = 17
      </div>
      {step > 0 && (
        <>
          <svg className="rl-fork" viewBox="0 0 600 62" preserveAspectRatio="none" aria-hidden>
            {branches.map(({ answer, rank, status }, index) => {
              const x = (index + 0.5) * (600 / branches.length);
              return (
                <path
                  key={answer + status}
                  data-state={status}
                  pathLength="1"
                  d={`M300 0 C300 30 ${x} 22 ${x} 62`}
                  style={{ animationDelay: rank * 90 + 'ms' }}
                />
              );
            })}
          </svg>
          <div className="rl-leaves">
            {branches.map(({ answer, result, reward, rank, status, candidate }) => {
              const delta = reward - mean;
              return (
                <div key={answer} data-state={status}>
                  {training ? (
                    <div className="rl-node">
                      <strong>{answer}</strong>
                      {lang === 'en' ? `Reward ${reward}` : `奖励 ${reward}`}
                      <div className="rl-scale" aria-hidden>
                        <i style={{ width: 50 * Math.abs(delta) + '%' }} />
                      </div>
                      <b>
                        {delta > 0 ? '+' : '−'}
                        {Math.abs(reward * candidates.length - total)}/{candidates.length}
                      </b>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="rl-node"
                      onClick={() => setFirst(candidate)}
                      aria-label={lang === 'en' ? `Verify ${answer} first` : `优先验证 ${answer}`}
                      aria-pressed={candidate === first}
                    >
                      <strong>{answer}</strong>
                      {step === 1 ? (
                        rank === 0 ? (
                          lang === 'en' ? 'First Check' : '优先验证'
                        ) : (
                          lang === 'en' ? 'Candidate' : '候选'
                        )
                      ) : (
                        <span key={status} className="rl-result">
                          {status === 'idle'
                            ? lang === 'en'
                              ? 'Pending'
                              : '待验证'
                            : `${result} ${reward ? '=' : '≠'} 17`}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      {step === 2 && (
        <label className="rl-budget">
          {lang === 'en' ? 'Budget' : '验证预算'}
          <input
            type="range"
            min={1}
            max={candidates.length}
            value={budget}
            aria-label={lang === 'en' ? 'Verification budget' : '验证预算'}
            onChange={(e) => setBudget(e.target.valueAsNumber)}
          />
          {lang === 'en' ? `${budget} checks` : `${budget} 次`}
        </label>
      )}
      <p aria-live="polite">
        {step === 0 && (lang === 'en' ? 'Which number solves the equation?' : '哪个数能让等式成立？')}
        {step === 1 &&
          (lang === 'en' ? 'Click a candidate to choose which branch to verify first.' : '点击一个候选，决定先验证哪个数。')}
        {step === 2 &&
          (match
            ? lang === 'en'
              ? `Keep ${match.answer}: 3 × ${match.answer} + 2 = 17`
              : `保留 ${match.answer}：3 × ${match.answer} + 2 = 17`
            : lang === 'en'
              ? 'No match yet — try increasing the verification budget.'
              : '还没有正确答案，试着增加一次验证。')}
        {training &&
          (lang === 'en'
            ? `Group mean reward = ${total}/${candidates.length} · Bars show relative advantage`
            : `组内平均奖励 = ${total}/${candidates.length}　·　色条表示相对均值的偏差`)}
      </p>
    </div>
  );
}
