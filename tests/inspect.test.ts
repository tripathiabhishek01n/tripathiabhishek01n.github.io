// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { expect, test } from 'vitest';
import { contrast, inspect, MIN_CONTRAST, repair, type Page } from '../src/core/inspect.ts';
import { minis } from '../src/minis/index.ts';
import { seeded } from './random.ts';

const box = { id: 'a', x: 20, y: 0, w: 100, h: 40, fill: '#ffffff', ink: '#000000' };

test('contrast matches known WCAG values', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  expect(contrast('#123456', '#123456')).toBe(1);
});

test('a bug names its own box and nothing else', () => {
  const page: Page = { width: 200, boxes: [box, { ...box, id: 'b', w: 230 }, { ...box, id: 'c', ink: '#eeeeee' }] };
  expect(inspect(page).map((b) => [b.box, b.kind])).toEqual([['b', 'overflow'], ['c', 'contrast']]);
  expect(inspect(page)[0]!.amount).toBe(50);
});

test('repairing every bug leaves a clean page and touches only the broken boxes', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const next = seeded(seed);
    const colour = () => `#${next(0x1000000).toString(16).padStart(6, '0')}`;
    const page: Page = {
      width: 320,
      boxes: Array.from({ length: 5 }, (_, i) => ({ id: `b${i}`, x: next(400), y: 0, w: 1 + next(400), h: 10, fill: colour(), ink: colour() })),
    };
    const bugs = inspect(page);
    const fixed = bugs.reduce(repair, page);
    expect(inspect(fixed)).toEqual([]);
    fixed.boxes.forEach((b, i) => {
      expect(b.w).toBeGreaterThan(0);
      expect(contrast(b.fill, b.ink)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      if (!bugs.some((bug) => bug.box === b.id)) expect(b).toBe(page.boxes[i]);
    });
  }
});

test('the poster page breaks, reports and mends', () => {
  const start = minis.tiltpage.start();
  expect(start.say).toMatch(/button text has 1\.\d to 1 contrast/);
  const mended = start.act('fix:contrast', '');
  expect(mended.say).toMatch(/readable again/);
  expect(mended.act('fix', '').say).toMatch(/Nothing is broken/);
  expect(mended.act('spoil', '').say).toMatch(/past the edge|contrast/);
  expect(start.act('tilt', '0').value).toBe('0');
  expect(start.act('tilt', 'x').value).toBe('100');
});
