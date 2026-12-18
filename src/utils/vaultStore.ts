import type { KnowledgeCategory, KnowledgeItem, LearningStatus } from '../types';

export const VAULT_STORAGE_KEY = 'zhishu_ai_learning_vault_v1';

export interface VaultFilter {
  status: 'all' | LearningStatus;
  category: 'all' | KnowledgeCategory;
  query: string;
}

export interface ProgressStats {
  total: number;
  mastered: number;
  learning: number;
  todo: number;
  masteryPct: number;
}

export interface NewKnowledgeInput {
  title: string;
  subtitle: string;
  category: KnowledgeCategory;
  status: LearningStatus;
  tagsText: string;
  note: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    title?: string;
    subtitle?: string;
  };
}

export function validateNewKnowledge(input: NewKnowledgeInput): ValidationResult {
  const errors: ValidationResult['errors'] = {};
  const trimmedTitle = input.title.trim();
  const trimmedSubtitle = input.subtitle.trim();

  if (!trimmedTitle) {
    errors.title = '请填写知识点或大模型名称';
  } else if (trimmedTitle.length > 60) {
    errors.title = '名称不能超过 60 个字符';
  }

  if (trimmedSubtitle.length > 100) {
    errors.subtitle = '一句话简介不能超过 100 个字符';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createKnowledgeItem(input: NewKnowledgeInput, nowIso = new Date().toISOString()): KnowledgeItem {
  const tags = input.tagsText
    .split(/[,，、\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5);

  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    subtitle: input.subtitle.trim() || '自定义 AI 学习记录',
    category: input.category,
    status: input.status,
    tags: tags.length > 0 ? tags : ['待拆解'],
    note: input.note.trim(),
    updatedAt: nowIso.slice(0, 10),
    isCustom: true,
  };
}

export function cycleLearningStatus(current: LearningStatus): LearningStatus {
  if (current === 'todo') return 'learning';
  if (current === 'learning') return 'mastered';
  return 'todo';
}

export function filterKnowledgeItems(items: KnowledgeItem[], filter: VaultFilter): KnowledgeItem[] {
  const q = filter.query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter.status !== 'all' && item.status !== filter.status) return false;
    if (filter.category !== 'all' && item.category !== filter.category) return false;
    if (!q) return true;
    const haystack = [item.title, item.subtitle, item.note, ...item.tags].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

export function computeProgressStats(items: KnowledgeItem[]): ProgressStats {
  const total = items.length;
  let mastered = 0;
  let learning = 0;
  let todo = 0;

  for (const item of items) {
    if (item.status === 'mastered') mastered += 1;
    else if (item.status === 'learning') learning += 1;
    else todo += 1;
  }

  const masteryPct = total === 0 ? 0 : Math.round((mastered / total) * 100);
  return { total, mastered, learning, todo, masteryPct };
}

export function parseImportedVaultJson(rawJson: string): KnowledgeItem[] | null {
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return null;
    const validStatuses: LearningStatus[] = ['todo', 'learning', 'mastered'];
    const validCategories: KnowledgeCategory[] = ['principle', 'model', 'training', 'custom'];
    const sanitized: KnowledgeItem[] = [];

    for (const row of parsed) {
      if (!row || typeof row !== 'object') continue;
      if (typeof row.id !== 'string' || typeof row.title !== 'string' || !row.title.trim()) continue;
      const status: LearningStatus = validStatuses.includes(row.status) ? row.status : 'todo';
      const category: KnowledgeCategory = validCategories.includes(row.category) ? row.category : 'custom';
      sanitized.push({
        id: row.id,
        title: row.title.trim().slice(0, 60),
        subtitle: typeof row.subtitle === 'string' ? row.subtitle.trim().slice(0, 100) : '',
        category,
        status,
        tags: Array.isArray(row.tags) ? row.tags.filter((t: unknown) => typeof t === 'string').slice(0, 5) : [],
        note: typeof row.note === 'string' ? row.note.slice(0, 500) : '',
        simulatorId: row.simulatorId,
        modelId: row.modelId,
        updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString().slice(0, 10),
        isCustom: Boolean(row.isCustom),
      });
    }

    return sanitized.length > 0 ? sanitized : null;
  } catch {
    return null;
  }
}

export function loadVaultFromStorage(seed: KnowledgeItem[]): KnowledgeItem[] {
  if (typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return seed;
    const parsed = parseImportedVaultJson(raw);
    if (!parsed) return seed;

    // Preserve user's saved status & notes while ensuring new seed items exist
    const byId = new Map<string, KnowledgeItem>(parsed.map((item) => [item.id, item]));
    const merged: KnowledgeItem[] = [...parsed];
    for (const s of seed) {
      if (!byId.has(s.id)) {
        merged.push(s);
      }
    }
    return merged;
  } catch {
    return seed;
  }
}

export function saveVaultToStorage(items: KnowledgeItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
