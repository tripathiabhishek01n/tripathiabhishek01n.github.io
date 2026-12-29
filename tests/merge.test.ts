// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { expect, test } from 'vitest';
import { createReplica, merge, moveToTop, order, sameView, toggleDone, type Replica } from '../src/core/merge.ts';
import { seeded } from './random.ts';

const titles = ['one', 'two', 'three', 'four'];
const state = (r: Replica) => r.cards;

test('a move in one copy and a tick in the other both survive on the same card', () => {
  const a = moveToTop(createReplica('A', titles), 'c2');
  const b = toggleDone(createReplica('B', titles), 'c2');
  const both = merge(a, b);
  expect(order(both)[0]).toBe('c2');
  expect(both.cards.c2!.done.value).toBe(true);
  expect(sameView(both, merge(b, a))).toBe(true);
});

test('two conflicting moves settle on the same order in both copies', () => {
  const a = moveToTop(createReplica('A', titles), 'c1');
  const b = moveToTop(createReplica('B', titles), 'c3');
  expect(order(merge(a, b))).toEqual(order(merge(b, a)));
});

test('an edit made after a merge beats the value it replaced', () => {
  const b = toggleDone(createReplica('B', titles), 'c0');
  const a = toggleDone(merge(createReplica('A', titles), b), 'c0');
  expect(merge(b, a).cards.c0!.done.value).toBe(false);
});

test('merge is commutative, associative and idempotent for random edits', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const next = seeded(seed);
    const copies = ['A', 'B', 'C'].map((id) => createReplica(id, titles));
    for (let i = 0; i < 25; i++) {
      const at = next(3);
      const card = `c${next(4)}`;
      const kind = next(4);
      if (kind === 0) copies[at] = merge(copies[at]!, copies[next(3)]!);
      else copies[at] = (kind === 1 ? moveToTop : toggleDone)(copies[at]!, card);
    }
    const [a, b, c] = copies as [Replica, Replica, Replica];
    expect(state(merge(a, b))).toEqual(state(merge(b, a)));
    expect(state(merge(merge(a, b), c))).toEqual(state(merge(a, merge(b, c))));
    expect(merge(merge(a, b), b)).toEqual(merge(a, b));
  }
});
