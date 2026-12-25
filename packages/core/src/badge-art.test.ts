import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badges } from './badges.ts';
import { badgeArt } from '../../../apps/web/src/lib/badge-art.ts';

test('every badge has its own drawing', () => {
  const art = badges([]).list.map((b) => badgeArt(b.key, b.family, b.tier, String(b.goal), 'x'));
  assert.equal(new Set(art).size, art.length);
  assert.ok(art.every((a) => !/undefined|NaN/.test(a)));
});
