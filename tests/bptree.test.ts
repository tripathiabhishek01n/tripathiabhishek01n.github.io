// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { expect, test } from 'vitest';
import { emptyTree, insert, leaves, lookup, MAX_KEYS, type Tree, type TreeNode } from '../src/core/bptree.ts';
import { seeded } from './random.ts';

const build = (keys: number[]) => keys.reduce((t, k) => insert(t, k).tree, emptyTree());

/** Checks ordering, separator bounds, fill and equal leaf depth; returns the depth. */
function check(node: TreeNode, low = -Infinity, high = Infinity, isRoot = true): number {
  expect(node.keys.length).toBeLessThanOrEqual(MAX_KEYS);
  if (!isRoot) expect(node.keys.length).toBeGreaterThan(0);
  expect([...node.keys]).toEqual([...node.keys].sort((a, b) => a - b));
  for (const k of node.keys) expect(k >= low && k < high).toBe(true);
  if (node.kind === 'leaf') return 1;
  expect(node.children.length).toBe(node.keys.length + 1);
  const depths = node.children.map((c, i) => check(c, node.keys[i - 1] ?? low, node.keys[i] ?? high, false));
  expect(new Set(depths).size).toBe(1);
  return depths[0]! + 1;
}

test('a full leaf splits and keeps the separator key in the right leaf', () => {
  const { tree, splits } = insert(build([10, 20, 30]), 40);
  expect(splits).toBe(1);
  expect(tree.root).toMatchObject({ kind: 'inner', keys: [30] });
  expect(leaves(tree.root).map((l) => l.keys)).toEqual([[10, 20], [30, 40]]);
});

test('a split can travel to the root and add a level', () => {
  let tree: Tree = emptyTree();
  let most = 0;
  for (let k = 0; k < 12; k++) {
    const r = insert(tree, k);
    tree = r.tree;
    most = Math.max(most, r.splits);
  }
  expect(most).toBeGreaterThanOrEqual(2);
  expect(check(tree.root)).toBe(3);
});

test('inserting an existing key changes nothing', () => {
  const tree = build([5, 6]);
  expect(insert(tree, 5)).toEqual({ tree, splits: 0 });
});

test('inserting leaves the previous tree untouched', () => {
  const before = build([1, 2, 3, 4, 5]);
  const copy = structuredClone(before);
  insert(before, 6);
  expect(before).toEqual(copy);
});

test('random inserts keep every invariant and every key', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const next = seeded(seed);
    const model = new Set<number>();
    let tree = emptyTree();
    for (let i = 0; i < 80; i++) {
      const k = next(200);
      model.add(k);
      tree = insert(tree, k).tree;
    }
    const depth = check(tree.root);
    expect(leaves(tree.root).flatMap((l) => l.keys)).toEqual([...model].sort((a, b) => a - b));
    for (let k = 0; k < 200; k++) {
      const r = lookup(tree, k);
      expect(r.found).toBe(model.has(k));
      expect(r.path.length).toBe(depth);
    }
  }
});
