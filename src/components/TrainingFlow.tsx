import { useState } from 'react';
import { softmax } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import { Calculation, type Beat } from './Calculation';
import './TrainingFlow.css';

const inputScore = -1;
const p = softmax([inputScore, 0])[0];
const loss = -Math.log(p);
const gradient = p - 1;
const pct = (x: number) => (100 * x).toFixed(1) + '%';
const gold = 'var(--accent-secondary)',
  blue = 'var(--accent-primary)',
  mint = 'var(--accent-tertiary)';

function Wire({ path, amount, color }: { path: string; amount: number; color: string }) {
  return (
    <g fill="none" strokeWidth="2.5">
      <path d={path} stroke="var(--fg-dim)" strokeDasharray="4 4" />
      <path d={path} pathLength={1} stroke={color} strokeDasharray="1 1" strokeDashoffset={1 - amount} />
      {amount > 0 && amount < 1 && (
        <path
          d={path}
          pathLength={1}
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray=".001 1"
          strokeDashoffset={-amount}
        />
      )}
    </g>
  );
}

const initialExp = Math.exp(inputScore);
const scoreX = (score: number) => (100 * (score + 1.25)) / 3.5;

// P runs from 0.2 to 1 here; −ln(P) needs only the visible domain of this example.
const xAt = (prob: number) => 10 + (prob - 0.2) * 220;
const yAt = (prob: number) => 86 + Math.log(prob) * 47;
const curve = Array.from({ length: 81 }, (_, i) => {
  const probability = 0.2 + i / 100;
  return (i === 0 ? 'M' : 'L') + xAt(probability) + ' ' + yAt(probability);
}).join('');

function LossCurve({ probability, trace, after }: { probability: number; trace: number; after: boolean }) {
  const x = xAt(probability);
  const y = yAt(probability);
  const color = after ? mint : gold;
  return (
    <svg className="tf-graph" viewBox="0 0 214 106" fill="none" aria-hidden>
      <path d="M10 4V86H192" stroke="var(--hairline-strong)" strokeWidth="1.5" />
      {[0.4, 0.6, 0.8].map((k) => (
        <path key={k} d={'M' + xAt(k) + ' 4V86'} stroke="var(--hairline)" strokeDasharray="2 4" />
      ))}
      <path d={curve} stroke="var(--fg-dim)" strokeWidth="2.5" />
      <path
        d={curve}
        pathLength={1}
        stroke={color}
        strokeDasharray="1 1"
        strokeDashoffset={1 - trace}
        strokeWidth="2.5"
      />
      <path d={'M10 ' + y + 'H' + x + 'V86'} stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
      {after && <circle cx={xAt(p)} cy={yAt(p)} r="4" stroke={gold} strokeWidth="1.5" />}
      <circle cx={x} cy={y} r="8" fill={color} opacity=".22" />
      <circle cx={x} cy={y} r="4" fill={color} />
      <g fill="var(--fg-muted)" fontSize="14">
        <text x="18" y="14">
          L
        </text>
        <text x="198" y="90">
          P
        </text>
        <text x={Math.max(26, Math.min(x, 184))} y="102" textAnchor="middle" fill={color}>
          {pct(probability)}
        </text>
      </g>
    </svg>
  );
}

export function TrainingFlow({ step, progress, lang }: Frame) {
  const en = lang === 'en';
  const [rate, setRate] = useState(1.5);
  const t = step + progress;
  const context = en ? 'Spring' : '春天',
    target = en ? 'arrives' : '来了',
    other = en ? 'fades' : '走了';
  const source = context + (en ? ' ' : '') + target;
  const split = ease(phase(t, 0, 0.32));
  const assigned = phase(t, 0.32, 0.64);
  const scored = phase(t, 1, 1.32);
  const raised = phase(t, 1.32, 1.64);
  const classified = phase(t, 1.64, 1.92);
  const checked = phase(t, 2, 2.32);
  const traced = phase(t, 2.32, 2.68);
  const measured = phase(t, 2.68, 2.94);
  const update = ease(phase(t, 3.64, 3.96));
  const change = -rate * gradient;
  const newScore = inputScore + change;
  const z = mix(inputScore, newScore, update);
  const nextP = softmax([newScore, 0])[0];
  const nextLoss = -Math.log(nextP);
  // Interpolate logits, never rounded percentages. The cursor and loss use
  // the very same probability, including when the user seeks backwards.
  const revisit = ease(phase(t, 4.12, 4.63));
  const trialScore = mix(inputScore, newScore, revisit);
  const prob = softmax([trialScore, 0])[0];
  const currentLoss = -Math.log(prob);
  const lossDisplayed = measured === 1;
  const passLabel =
    revisit === 0
      ? en
        ? 'Previous'
        : '更新前'
      : revisit < 1
        ? en
          ? 'Recomputing'
          : '重新计算'
        : en
          ? 'Updated'
          : '更新后';
  const compared = ease(phase(t, 4.67, 4.98));
  const deltaP = (nextP - p) * 100;
  const changeP = en ? '+' + deltaP.toFixed(1) + ' pp' : '+' + deltaP.toFixed(1) + ' 个百分点';
  const gain = (loss - nextLoss).toFixed(3);
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: en ? 'Split text' : '切分原文',
        note: en
          ? 'Split a sentence into two tokens for this example.'
          : '把原文切成两个词元。这次只用前一个词元猜后一个。',
        formula: source,
        result: en ? '2 tokens' : '2 个词元',
      },
      {
        at: 0.32,
        title: en ? 'Give a clue' : '给出线索',
        note: en
          ? 'Only the first token goes to the model. Keep the answer separate.'
          : '把前半句送进模型，后半句先留着，不能让模型偷看。',
        formula: context + ' → ?',
        result: en ? 'Predict' : '待预测',
      },
      {
        at: 0.64,
        title: en ? 'Set target' : '保留答案',
        note: en
          ? 'The next token in the text is the label. It needs no manual annotation.'
          : '直接用原文接下来的词作标准答案，不需要人手工打标签。',
        formula: en ? 'Target token' : '正确答案',
        result: target,
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Scores' : '读分数',
        note: en
          ? 'The score for ' + target + ' starts at −1. The other score stays fixed at 0.'
          : '模型给“' + target + '”打了 −1 分，“' + other + '”固定为 0 分。分数还不是概率。',
        formula: target + ' / ' + other,
        result: '−1 / 0',
      },
      {
        at: 0.32,
        title: en ? 'Exponent' : '取指数',
        note: en
          ? 'Convert each score to a positive number, then add both.'
          : '分别取指数：负分也变成正数，零分变成 1。再把两份相加。',
        formula: 'exp(−1) + exp(0)',
        result: (initialExp + 1).toFixed(3),
      },
      {
        at: 0.64,
        title: en ? 'Divide' : '算占比',
        note: en
          ? 'Divide each by their sum. The right answer gets less probability.'
          : '各自除以总量。“' + target + '”的概率更小，说明模型更偏向错误答案。',
        formula: initialExp.toFixed(3) + ' ÷ ' + (initialExp + 1).toFixed(3),
        result: pct(p),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Pick target' : '找到目标',
        note: en
          ? 'Follow the probability assigned to the actual next token, not the largest bar.'
          : '只看模型给正确答案分了多少概率，不是选最长的那根柱子。',
        formula: 'P(' + target + ')',
        result: p.toFixed(3),
      },
      {
        at: 0.32,
        title: en ? 'Loss curve' : '读损失曲线',
        note: en
          ? 'Move right along the curve: a higher probability means a smaller penalty.'
          : '试着把目标概率提高到 100%。沿曲线向右走，损失会降到 0。',
        formula: '−ln(1)',
        result: '0',
      },
      {
        at: 0.68,
        title: en ? 'Measure' : '算出损失',
        note: en
          ? 'At the predicted probability, read the height of the curve: this is the loss.'
          : '找到横轴上的目标概率。曲线上对应的高度，就是这次预测的损失。',
        formula: '−ln(' + p.toFixed(3) + ')',
        result: loss.toFixed(3),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Gradient' : '求梯度',
        note: en
          ? 'For this loss, the slope with respect to the target score is P minus 1.'
          : '这个例子里，目标分数的梯度等于目标概率减 1。负号提示要提高分数。',
        formula: p.toFixed(3) + ' − 1',
        result: gradient.toFixed(3),
      },
      {
        at: 0.32,
        title: en ? 'Step size' : '定步长',
        note: en
          ? 'Multiply the negative gradient by the learning rate. Drag the slider to test it.'
          : '沿梯度反方向走。拖动学习率，看看这一步会迈多远。',
        formula: rate.toFixed(1) + ' × ' + (-gradient).toFixed(3),
        result: '+' + change.toFixed(3),
      },
      {
        at: 0.64,
        title: en ? 'Update' : '更新分数',
        note: en
          ? 'Add the adjustment to the old score. The other score stays at zero.'
          : '把这一步的改变量加到旧分数上。另一个候选词的分数保持不变。',
        formula: '−1 + ' + change.toFixed(3),
        result: newScore.toFixed(3),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Retry' : '重新预测',
        note: en
          ? 'Use the updated score to predict from the same prefix again.'
          : '再输入同一句前缀，用新分数重新计算两个词的概率。细线标出旧值。',
        formula: Math.exp(newScore).toFixed(3) + ' ÷ ' + (Math.exp(newScore) + 1).toFixed(3),
        result: pct(nextP),
      },
      {
        at: 0.34,
        title: en ? 'Measure' : '重算损失',
        note: en
          ? 'The point shifts right and down: the probability goes up and the loss falls.'
          : '看曲线上的点向右下移动：正确答案概率上升，损失随之下降。',
        formula: '−ln(' + nextP.toFixed(3) + ')',
        result: nextLoss.toFixed(3),
      },
      {
        at: 0.67,
        title: en ? 'Compare' : '对照变化',
        note: en
          ? 'The loss dropped on this example. Test on unseen text to assess generalization.'
          : '这条样本的损失减少了。要知道模型能否举一反三，还得用新文本来测。',
        formula: loss.toFixed(3) + ' − ' + nextLoss.toFixed(3),
        result: gain,
      },
    ],
  ];
  // Before committing the measured loss, trace a hypothetical move from the actual confidence to certainty and back.
  const pathProbability = step === 2 ? mix(p, 1, ease(traced) - ease(measured)) : prob;
  const feedback =
    step < 3
      ? en
        ? 'Feedback'
        : '梯度反馈'
      : t < 3.32
        ? '∂L/∂z = ' + gradient.toFixed(3)
        : t < 3.64
          ? 'Δz = +' + change.toFixed(3)
          : 'z = −1 + ' + change.toFixed(3);
  const headlines = [
    [context, en ? 'Predict next' : '预测下一个', target],
    ['−1 / 0', initialExp.toFixed(3) + ' / 1', pct(p) + ' / ' + pct(1 - p)],
  ];
  return (
    <div className="flow-lesson">
      <Calculation beats={beats[step]} />
      <div className="flow-tools">
        <label>
          {en ? 'Learning Rate' : '学习率'}
          <input
            type="range"
            min={0.1}
            max={4}
            step={0.1}
            value={rate}
            aria-label={en ? 'Learning Rate' : '学习率'}
            onChange={(e) => setRate(e.target.valueAsNumber)}
          />
          <b>{rate.toFixed(1)}</b>
        </label>
      </div>
      <div className="tf-flow">
        <div className="tf-circuit">
          <svg viewBox="0 0 600 270" preserveAspectRatio="none" aria-hidden>
            <Wire path="M80 44V85" amount={assigned} color={blue} />
            <Wire path="M520 44V85" amount={phase(t, 0.64, 0.96)} color={gold} />
            <Wire path="M150 141H190" amount={scored} color={blue} />
            <Wire path="M410 141H450" amount={checked} color={gold} />
            <Wire path="M520 197V246H80V197" amount={phase(t, 3, 3.84)} color={mint} />
            {step === 4 && (
              <>
                <Wire path="M150 141H190" amount={phase(t, 4, 4.22)} color={mint} />
                <Wire path="M410 141H450" amount={phase(t, 4.34, 4.63)} color={mint} />
              </>
            )}
          </svg>
          <div className="tf-chip" style={{ left: mix(36.5, 80 / 6, split) + '%' }}>
            <small>{en ? 'Context' : '上下文'}</small>
            {context}
          </div>
          <div className="tf-chip tf-target" style={{ left: mix(63.5, 520 / 6, split) + '%' }}>
            <small>{en ? 'Target' : '目标词'}</small>
            {target}
          </div>
          <div className="tf-readout tf-score" data-active={t >= 3.64 || (t >= 1 && t < 1.32)}>
            <small>{en ? 'Score' : '分数'} z</small>
            <b style={{ opacity: step === 0 ? 0.3 : 1 }}>{step === 0 ? '?' : z.toFixed(3)}</b>
            <div className="tf-axis">
              <span style={{ left: scoreX(inputScore) + '%', width: scoreX(z) - scoreX(inputScore) + '%' }} />
              {step >= 3 && <i className="tf-marker" style={{ left: scoreX(inputScore) + '%' }} />}
              {step > 0 && <i style={{ left: scoreX(z) + '%' }} />}
            </div>
          </div>
          <div className="tf-distribution">
            {step >= 3 && <small className="tf-pass">{passLabel}</small>}
            {[target, other].map((word, i) => {
              const value = i === 0 ? prob : 1 - prob;
              const number =
                step === 0 || scored === 0
                  ? '—'
                  : raised === 0
                    ? i
                      ? '0'
                      : '−1'
                    : classified === 0
                      ? i
                        ? '1'
                        : initialExp.toFixed(3)
                      : pct(value);
              const length =
                raised === 0
                  ? 0
                  : classified === 0
                    ? (i ? 1 : initialExp) * ease(raised)
                    : mix(i ? 1 : initialExp, value, ease(classified));
              return (
                <div key={i} style={{ opacity: step === 2 && i === 1 ? 1 - checked * 0.6 : 1 }}>
                  <div className="tf-label">
                    <span>{word}</span>
                    <b style={{ color: i ? 'var(--fg-primary)' : step === 4 ? mint : gold }}>{number}</b>
                  </div>
                  <div className="tf-meter">
                    <div
                      style={{
                        width: pct(length),
                        background: i ? 'var(--fg-secondary)' : step === 4 ? mint : gold,
                      }}
                    />
                    {step === 4 && <i style={{ left: pct(i ? 1 - p : p) }} />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="tf-readout tf-loss" data-active={step === 2 || step === 4}>
            <small>{en ? 'Loss' : '损失'} L</small>
            <b>{lossDisplayed ? currentLoss.toFixed(3) : '—'}</b>
            <div className="tf-meter">
              <div
                style={{ width: pct((currentLoss / 1.65) * measured), background: step === 4 ? mint : gold }}
              />
              {step === 4 && <i style={{ left: pct(loss / 1.65) }} />}
            </div>
          </div>
          <span className="tf-feedback" style={{ color: step < 3 ? 'var(--fg-muted)' : mint }}>
            {feedback}
            <i style={{ transform: 'scaleX(' + phase(t, 3.16, 3.68) + ')' }} />
          </span>
        </div>
        {step < 2 ? (
          <div className="tf-worked">
            {headlines[step].map((entry, i) => {
              const labels =
                step === 0
                  ? [en ? 'Input' : '输入', en ? 'Task' : '任务', en ? 'Target' : '答案']
                  : [en ? 'Scores' : '分数', en ? 'Exp' : '指数值', en ? 'Probability' : '概率'];
              const part = phase(progress, 0.32 * i, 0.32 * (i + 1));
              return (
                <div
                  key={i}
                  data-active={part > 0 && part < 1}
                  style={{ opacity: 0.32 + 0.68 * phase(part, 0, 0.25) }}
                >
                  <small>{labels[i]}</small>
                  <b>{entry}</b>
                  <i style={{ transform: 'scaleX(' + part + ')' }} />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="tf-worked tf-curve">
            <LossCurve probability={pathProbability} trace={traced} after={step === 4} />
            <div className="tf-comparison">
              {step === 2 && (
                <>
                  <small>
                    {traced > 0 && measured < 1
                      ? en
                        ? 'Try a probability'
                        : '试算：概率 → 损失'
                      : en
                        ? 'Target probability → loss'
                        : '目标概率 → 损失'}
                  </small>
                  <b>−ln({pathProbability.toFixed(3)})</b>
                  <strong>≈ {(-Math.log(pathProbability)).toFixed(3)}</strong>
                </>
              )}
              {step === 3 && (
                <>
                  <small>{en ? 'Previous score → current' : '原分数 → 当前分数'}</small>
                  <b>−1 → {z.toFixed(3)}</b>
                  <strong>
                    {t < 3.32
                      ? p.toFixed(3) + ' − 1 ≈ ' + gradient.toFixed(3)
                      : t < 3.64
                        ? rate.toFixed(1) + ' × ' + (-gradient).toFixed(3) + ' ≈ ' + change.toFixed(3)
                        : 'Δz = +' + (z - inputScore).toFixed(3)}
                  </strong>
                </>
              )}
              {step === 4 && (
                <>
                  <b>
                    P　{pct(p)} → {pct(prob)}
                  </b>
                  <b>
                    L　{loss.toFixed(3)} → {currentLoss.toFixed(3)}
                  </b>
                  <strong style={{ opacity: compared }}>P {changeP}</strong>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
