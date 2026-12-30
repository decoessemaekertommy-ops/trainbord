import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as assessment from './assessment.ts';

// The forms a coach fills in with a client: every question and choice exists in Dutch and in French.
test('every text of the coach forms is translated', () => {
  const words = new Set<string>();
  const walk = (o: unknown): void => { if (typeof o === 'string') { if (/[a-z]{3}/.test(o) && /[ A-Z]/.test(o)) words.add(o); } else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk(assessment.FORM);
  assert.ok(words.size > 100);
  for (const lang of ['nl', 'fr']) {
    const file = readFileSync(new URL(`../../../apps/web/src/lib/i18n/${lang}.ts`, import.meta.url), 'utf8');
    const has = new Set([...file.matchAll(/^\s*(["'])((?:\\.|(?!\1).)*)\1\s*:/gm)].map((m) => m[2].replace(/\\(["'])/g, '$1')));
    assert.deepEqual([...words].filter((w) => !has.has(w)), [], lang);
  }
});
