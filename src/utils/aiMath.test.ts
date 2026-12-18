import test from 'node:test';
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
