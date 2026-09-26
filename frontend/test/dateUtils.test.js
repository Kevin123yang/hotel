import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMondayOfWeek } from '../src/dateUtils.js';

test('所选日期转换为所在周周一，同时保留日期供页面选中', () => {
  assert.equal(getMondayOfWeek('2026-09-24'), '2026-09-21');
  assert.equal(getMondayOfWeek('2026-09-17'), '2026-09-14');
  assert.equal(getMondayOfWeek('2026-09-27'), '2026-09-21');
});
