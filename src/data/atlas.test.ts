import assert from 'node:assert/strict';
import test from 'node:test';
import { nightLight, transformFood } from './networkLessons';
import { commentary } from './commentary';
import { makeTimeline } from '../components/motion';
import { statSync } from 'node:fs';
import { lessonsEn, lessons } from './courses';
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
    if (entry.lesson)
      assert.ok(
        lessons.some((lesson) => lesson.id === entry.lesson),
        entry.slug,
      );
  }
});

test('model comparisons: unique selections, cited steps and valid terms', () => {
  assert.equal(new Set(models.map((m) => m.id)).size, models.length);
  for (const model of models) {
    assert.ok(terms.has(model.glossary[0]), model.id);
    assert.ok(
      model.steps.every((step) => step.zh.trim() && step.en.trim()),
      model.id,
    );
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

test('every language and playhead interval has a matching cue and recorded lesson', () => {
  assert.deepEqual(
    lessons.map((l) => l.id),
    lessonsEn.map((l) => l.id),
  );
  assert.equal(new Set(lessons.map((l) => l.id)).size, 11);
  for (const [index, lesson] of lessons.entries()) {
    assert.equal(lessonsEn[index].steps.length, lesson.steps.length);
    const clock = makeTimeline(lesson.steps.length, lesson.id === 'generation');
    const cues = commentary[lesson.id];
    assert.equal(cues.length, clock.count * 2, lesson.id);
    for (const lang of ['zh', 'en'] as const) {
      const file = new URL('../narration/' + lesson.id + '-' + lang + '.mp3', import.meta.url);
      assert.ok(statSync(file).size > 0, file.pathname);
      for (const cue of cues) {
        assert.ok(cue[lang].trim(), lesson.id);
        assert.ok(cue.x >= 0 && cue.x <= 640 && cue.y >= 0 && cue.y <= 360, lesson.id);
      }
    }
  }
});

test('night light: gate, bypass and the effect of changing a weight', () => {
  assert.equal(nightLight(0, 1).boost, 0);
  assert.equal(nightLight(1, 0).brightness, 25);
  assert.equal(nightLight(1, 1).brightness, 100);
  assert.equal(nightLight(1, 1, 1).brightness, 25);
});

test('toy decoder: attention and residual preserve the subject and switch the prediction', () => {
  const cat = transformFood(1);
  const rabbit = transformFood(-1);
  assert.equal(cat.processed, cat.h + cat.delta);
  assert.ok(cat.probabilities[0] > 0.5 && rabbit.probabilities[0] < 0.5);
  assert.ok(transformFood(1, 3).probabilities[0] > cat.probabilities[0]);
  assert.ok(Math.abs(cat.probabilities[0] + cat.probabilities[1] - 1) < 1e-10);
});
