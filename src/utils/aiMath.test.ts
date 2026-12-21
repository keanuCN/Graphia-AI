import test from 'node:test';
import { decode } from '../components/decoder';
import { chapterPlay, makeTimeline, replayRange } from '../components/motion';
import assert from 'node:assert/strict';
import {
  ATTENTION_PRESETS,
  MOE_TOKEN_SAMPLES,
  computeAttentionMatrix,
  computeKvCacheMemoryGB,
  computeMoeRouting,
  computeRopeVectors,
  softmax,
} from './aiMath';

test('computeAttentionMatrix produces valid probability rows summing to 1', () => {
  const preset = ATTENTION_PRESETS[0];
  const { weights } = computeAttentionMatrix(preset.qVectors, preset.kVectors, 1.0);
  assert.equal(weights.length, preset.tokens.length);

  for (const row of weights) {
    const sum = row.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-6, `Row sum should be 1, got ${sum}`);
  }
});

test('lower Softmax temperature sharpens attention focus', () => {
  const preset = ATTENTION_PRESETS[0];
  const sharp = computeAttentionMatrix(preset.qVectors, preset.kVectors, 0.35);
  const flat = computeAttentionMatrix(preset.qVectors, preset.kVectors, 1.8);
  // Token index 4 is "它"
  const maxSharp = Math.max(...sharp.weights[4]);
  const maxFlat = Math.max(...flat.weights[4]);
  assert.ok(maxSharp > maxFlat, 'Lower temperature must produce a sharper peak weight');
});

test('Top-K routes normalize to one and leave all other experts inactive', () => {
  for (const sample of MOE_TOKEN_SAMPLES) {
    for (const k of [1, 2, 3, 4]) {
      const { selectedIndices, weights } = computeMoeRouting(sample.logits, k);
      assert.equal(selectedIndices.length, k);
      assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-10);
      weights.forEach((weight, i) => assert.equal(weight > 0, selectedIndices.includes(i)));
    }
  }
});

test('MLA KV cache footprint is dramatically smaller than GQA and MHA', () => {
  const mha = computeKvCacheMemoryGB(128, 'mha');
  const gqa = computeKvCacheMemoryGB(128, 'gqa');
  const mla = computeKvCacheMemoryGB(128, 'mla');

  assert.ok(mla < gqa && gqa < mha, `Expected MLA (${mla}) < GQA (${gqa}) < MHA (${mha})`);
  assert.ok(mla / mha < 0.05, 'MLA should compress KV cache by >95% vs MHA');
});

test('RoPE dot product is strictly invariant to absolute position shifts', () => {
  const pairA = computeRopeVectors(2, 5);
  const pairB = computeRopeVectors(10, 13);

  assert.equal(pairA.angleNDeg - pairA.angleMDeg, pairB.angleNDeg - pairB.angleMDeg);
  assert.ok(
    Math.abs(pairA.dotScore - pairB.dotScore) < 1e-3,
    `Expected identical dot score for same relative offset: ${pairA.dotScore} vs ${pairB.dotScore}`,
  );
});

test('RoPE rotation frequency changes the score for a nonzero distance', () => {
  assert.notEqual(computeRopeVectors(2, 5, 3).dotScore, computeRopeVectors(2, 5, 30).dotScore);
});

test('Softmax on only the visible prefix assigns all mass to that prefix', () => {
  const { qVectors, kVectors } = ATTENTION_PRESETS[1];
  const { rawScores } = computeAttentionMatrix(qVectors, kVectors);
  const weights = softmax(rawScores[2].slice(0, 3));
  assert.equal(weights.length, 3);
  assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-10);
});

test('Doubling the context doubles the KV cache within rounding tolerance', () => {
  for (const mode of ['mha', 'gqa', 'mla'] as const) {
    assert.ok(Math.abs(computeKvCacheMemoryGB(32, mode) - 2 * computeKvCacheMemoryGB(16, mode)) < 0.02);
  }
});

test('playhead visits every chapter, including all three decoding rounds, without wrapping at the end', () => {
  const clock = makeTimeline(5, true);
  assert.equal(clock.duration, 90);
  assert.deepEqual(clock.read(45), { index: 5, step: 0, round: 1, progress: 0 });
  assert.deepEqual(clock.read(90), { index: 14, step: 4, round: 2, progress: 1 });
  for (const timeline of [clock, makeTimeline(4, false), makeTimeline(5, false)]) {
    for (let i = 0; i < timeline.count; i++) {
      const start = timeline.boundaries[i];
      const half = (start + timeline.boundaries[i + 1]) / 2;
      assert.equal(timeline.read(start).index, i);
      assert.equal(timeline.read(start).progress, 0);
      assert.ok(Math.abs(timeline.read(half).progress - 0.5) < 1e-10);
    }
  }
});

test('decoder appends its actual sample, and seeking back repeats the same calculation', () => {
  const draws = [0.99, 0, 0.61];
  const read = (round: number) => decode('zh', 0, round, [1, 1, 1], draws);
  const first = read(0);
  assert.deepEqual(first.hidden, [0.55, 0.55, 0.45]);
  assert.equal(first.words[first.choice], '追');
  const second = read(1);
  assert.deepEqual(second.tokens, [...first.tokens, first.words[first.choice]]);
  const third = read(2);
  assert.deepEqual(third.tokens, [...second.tokens, second.words[second.choice]]);
  assert.notDeepEqual(third.logits, first.logits);
  assert.deepEqual(first, read(0));
  assert.deepEqual(third, read(2));
  assert.ok(Math.abs(third.probabilities.reduce((a, b) => a + b, 0) - 1) < 1e-10);
});

test('a focused replay stays inside its operation on both decoder tempos and ends at the final frame', () => {
  for (const clock of [makeTimeline(5, true), makeTimeline(4, false), makeTimeline(5, false)]) {
    for (let i = 0; i < clock.count; i++) {
      for (const [from, to] of [
        [0, 1],
        [0, 0.32],
        [0.32, 0.65],
        [0.65, 1],
        [1 / 3, 2 / 3],
      ]) {
        const { start, stop } = replayRange(clock.boundaries, i, from, to);
        assert.ok(stop > start);
        assert.equal(clock.read(start).index, i);
        assert.equal(clock.read(stop).index, i);
        assert.ok(clock.read(start).progress + 1e-9 >= from);
        if (to === 1 && i === clock.count - 1) assert.equal(stop, clock.duration);
        else assert.ok(clock.read(stop).progress < to);
      }
    }
  }
});

test('step-by-step playback holds the result, resumes at the next step and replays after the end', () => {
  for (const clock of [makeTimeline(4, false), makeTimeline(5, true)]) {
    let time = 0;
    for (let index = 0; index < clock.count; index++) {
      const range = chapterPlay(clock, time);
      assert.equal(range.start, clock.boundaries[index]);
      assert.equal(clock.read(range.stop).index, index);
      assert.ok(range.stop > time);
      assert.ok(clock.read(range.stop).progress > 0.99);
      time = range.stop;
    }
    assert.equal(time, clock.duration);
    assert.deepEqual(chapterPlay(clock, time), { start: 0, stop: 8.99 });
  }
});

test('a mid-step pause resumes in place even during accelerated word generation', () => {
  const clock = makeTimeline(5, true);
  assert.deepEqual(chapterPlay(clock, 3.25), { start: 3.25, stop: 8.99 });
  assert.deepEqual(chapterPlay(clock, 44.99), { start: 45, stop: 49.49 });
  assert.deepEqual(chapterPlay(clock, 47.03), { start: 47.03, stop: 49.49 });
  assert.deepEqual(chapterPlay(clock, 89), { start: 89, stop: 90 });
});
