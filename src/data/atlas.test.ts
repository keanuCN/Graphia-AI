import assert from 'node:assert/strict';
import test from 'node:test';
import { lessons } from './courses';
import { glossary, groups } from './glossary';
import { milestones } from './history';
import { models } from './models';

const terms = new Set(glossary.map((term) => term.slug));

test('glossary: unique URLs, bilingual explanations and valid links', () => {
  assert.equal(terms.size, glossary.length);
  for (const entry of glossary) {
    assert.ok(groups[entry.group], entry.slug);
    for (const lang of ['zh', 'en'] as const) {
      for (const field of [entry.name, entry.definition, entry.example]) {
        assert.ok(field[lang].trim(), entry.slug);
      }
    }
    for (const related of entry.related) {
      assert.ok(related !== entry.slug && terms.has(related), entry.slug + ' → ' + related);
    }
    if (entry.lesson) assert.ok(lessons.some((lesson) => lesson.id === entry.lesson), entry.slug);
  }
});

test('model comparisons: unique selections, cited steps and valid terms', () => {
  assert.equal(new Set(models.map((m) => m.id)).size, models.length);
  for (const model of models) {
    assert.ok(terms.has(model.glossary[0]), model.id);
    assert.ok(model.steps.every((step) => step.zh.trim() && step.en.trim()), model.id);
    assert.ok(model.sources.length && model.sources.every(([, url]) => url.startsWith('https://')), model.id);
  }
});

test('timeline: chronological, sourced, and linked to the glossary', () => {
  for (const [i, event] of milestones.entries()) {
    if (i > 0) assert.ok(event.year > milestones[i - 1].year);
    assert.ok(event.source.trim() && event.url.startsWith('https://'));
    assert.ok(terms.has(event.topic), event.topic);
    for (const pair of [event.title, event.story, event.impact]) {
      assert.ok(pair.every((value) => value.trim()));
    }
  }
});
