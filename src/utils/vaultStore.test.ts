import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_KNOWLEDGE_ITEMS } from '../data/knowledgeSeed';
import {
  computeProgressStats,
  createKnowledgeItem,
  cycleLearningStatus,
  filterKnowledgeItems,
  parseImportedVaultJson,
  validateNewKnowledge,
} from './vaultStore';

test('validateNewKnowledge rejects empty title and accepts valid input', () => {
  const emptyRes = validateNewKnowledge({
    title: '   ',
    subtitle: '',
    category: 'model',
    status: 'todo',
    tagsText: 'MoE',
    note: '',
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.title);

  const okRes = validateNewKnowledge({
    title: 'Qwen3-235B MoE',
    subtitle: '混合快慢思考开源模型',
    category: 'model',
    status: 'learning',
    tagsText: 'MoE, 思考切换',
    note: '支持单模型切换思考开关',
  });
  assert.equal(okRes.valid, true);
});

test('cycleLearningStatus loops cleanly todo -> learning -> mastered -> todo', () => {
  assert.equal(cycleLearningStatus('todo'), 'learning');
  assert.equal(cycleLearningStatus('learning'), 'mastered');
  assert.equal(cycleLearningStatus('mastered'), 'todo');
});

test('filterKnowledgeItems filters by status, category, and search query', () => {
  const onlyMastered = filterKnowledgeItems(SEED_KNOWLEDGE_ITEMS, {
    status: 'mastered',
    category: 'all',
    query: '',
  });
  assert.ok(onlyMastered.length > 0);
  assert.ok(onlyMastered.every((i) => i.status === 'mastered'));

  const searchDeepSeek = filterKnowledgeItems(SEED_KNOWLEDGE_ITEMS, {
    status: 'all',
    category: 'all',
    query: 'mla',
  });
  assert.ok(searchDeepSeek.some((i) => i.id === 'k-mla-kvcache'));
});

test('computeProgressStats tallies mastered, learning, todo accurately', () => {
  const stats = computeProgressStats(SEED_KNOWLEDGE_ITEMS);
  assert.equal(stats.mastered + stats.learning + stats.todo, stats.total);
  assert.ok(stats.masteryPct >= 0 && stats.masteryPct <= 100);
});

test('createKnowledgeItem and parseImportedVaultJson round-trip safely', () => {
  const created = createKnowledgeItem({
    title: 'FlashAttention-3',
    subtitle: '硬件感知分块 IO 优化注意力',
    category: 'principle',
    status: 'todo',
    tagsText: 'CUDA, SRAM, Attention',
    note: '避免将 N×N 矩阵写回 HBM',
  });
  const serialized = JSON.stringify([created]);
  const restored = parseImportedVaultJson(serialized);
  assert.ok(restored);
  assert.equal(restored?.length, 1);
  assert.equal(restored?.[0].title, 'FlashAttention-3');
  assert.deepEqual(restored?.[0].tags, ['CUDA', 'SRAM', 'Attention']);
  assert.equal(parseImportedVaultJson('not-json'), null);
});
