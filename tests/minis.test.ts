// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { expect, test } from 'vitest';
import { answer, sentences } from '../src/core/search.ts';
import { minis, type Frame, type Player } from '../src/minis/index.ts';
import { page, questions } from '../src/minis/citewell.ts';
import { escape } from '../src/minis/scene.ts';

const settle = (f: Frame) => {
  for (let i = 0; i < 200; i++) {
    const step = f.after();
    if (!step) return f;
    f = step.next;
  }
  throw new Error('never settles');
};

test('every sample question finds its sentence, word for word', () => {
  const list = sentences(page);
  const found = questions.map((q) => list[answer(list, q)]!);
  expect(found.map((s) => s.text.split(' ')[0])).toEqual(['Keep', 'Water', 'The', 'The', 'Bins']);
  expect(found[2]!.text).toContain('heating');
  expect(found[3]!.text).toContain('cat');
  for (const s of list) expect(page.slice(s.start, s.end)).toBe(s.text);
});

test('a question the page cannot answer gets no quote', () => {
  expect(answer(sentences(page), 'Who won the football?')).toBe(-1);
  expect(settle(minis.citewell.start().act('ask', 'Who won the football?')).say).toMatch(/Nothing on this page/);
});

test.each(Object.entries(minis) as [string, Player][])('%s runs by itself without clashing keys or bad numbers', (_, mini) => {
  let frame = mini.start();
  for (let i = 0; i < 60; i++) {
    for (const [w, h] of [[215, 300], [330, 340], [640, 520]] as const) {
      const shapes = frame.draw(w, h);
      expect(new Set(shapes.map((s) => s.key)).size).toBe(shapes.length);
      for (const s of shapes) {
        expect(s.svg).not.toMatch(/NaN|undefined|Infinity/);
        expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
      }
    }
    frame = settle(frame.auto());
  }
});

test('pagewise answers for typed keys and refuses anything else', () => {
  const start = minis.pagewise.start();
  expect(settle(start.act('insert', '35')).say).toMatch(/split in two/);
  expect(settle(start.act('find', '99')).say).toMatch(/not stored/);
  for (const bad of ['', 'abc', '-1', '100', '1.5']) expect(start.act('find', bad).say).toMatch(/whole number/);
});

test('syncline reports a merge only when the copies differ', () => {
  const merged = settle(minis.syncline.start().act('merge', ''));
  expect(merged.say).toMatch(/no edit was lost/);
  expect(merged.act('merge', '').say).toMatch(/already match/);
});

test('relayq retries a job the visitor breaks', () => {
  const broken = minis.relayq.start().act('break', '');
  expect(broken.say).toMatch(/You broke job/);
  expect(settle(broken).say).toMatch(/got through on attempt/);
});

test('text is escaped before it becomes markup', () => {
  expect(escape('<b a="1">&')).toBe('&lt;b a=&quot;1&quot;&gt;&amp;');
});
