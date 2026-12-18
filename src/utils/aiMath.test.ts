import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTENTION_PRESETS,
  MOE_TOKEN_SAMPLES,
  computeAttentionMatrix,
  computeKvCacheMemoryGB,
  computeMoeRouting,
  computeRopeVectors,
  computeTestTimeScaling,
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

test('computeMoeRouting activates exact Top-K experts and reduces active ratio', () => {
  const sample = MOE_TOKEN_SAMPLES[0];
  const res2 = computeMoeRouting(sample.logits, 2, true);
  const res4 = computeMoeRouting(sample.logits, 4, true);

  assert.equal(res2.selectedIndices.length, 2);
  assert.equal(res4.selectedIndices.length, 4);
  assert.ok(res2.activeParamsB < res4.activeParamsB);
  assert.ok(res2.computeSavedPct > 70, 'Sparse MoE should save >70% active compute');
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

  assert.equal(pairA.relativeDeg, pairB.relativeDeg);
  assert.ok(
    Math.abs(pairA.dotScore - pairB.dotScore) < 1e-3,
    `Expected identical dot score for same relative offset: ${pairA.dotScore} vs ${pairB.dotScore}`
  );
});

test('Test-Time Scaling accuracy increases monotonically with thinking budget', () => {
  const low = computeTestTimeScaling(1, true);
  const high = computeTestTimeScaling(16, true);
  assert.ok(high.accuracy > low.accuracy);
  assert.equal(high.memoryOverheadPct, 50);
});
