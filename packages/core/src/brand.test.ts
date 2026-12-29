import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRAND_COLOURS, brandColours, contrast } from './brand.ts';

test('every colour, also white, black and yellow, gives text that can be read', () => {
  for (const h of ['#FFFFFF', '#000000', '#FFFF00', '#FF0000', '#00FF00', ...BRAND_COLOURS.map((c) => c.hex)]) {
    const b = brandColours(h)!;
    assert.ok(contrast(b.light.goldInk, '#F3F1EC') >= 4.5, `${h} light`);
    assert.ok(contrast(b.dark.goldInk, '#1C1C1B') >= 4.5, `${h} dark`);
    assert.ok(contrast(b.dark.gold, '#111111') >= 3, `${h} mark on dark`);
  }
});
test('only a colour is a colour', () => { for (const x of ['red', '#12', '#12345g', '#112233;}', '']) assert.equal(brandColours(x), null); });
