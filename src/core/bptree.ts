// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// A small persistent B+ tree. Keys live in the leaves; inner nodes hold separators.
// Inserting copies only the path it touches, so an old tree stays valid while the
// poster animates towards the new one.

export const MAX_KEYS = 3;

export interface Leaf {
  kind: 'leaf';
  id: number;
  keys: readonly number[];
}

export interface Inner {
  kind: 'inner';
  id: number;
  keys: readonly number[];
  children: readonly TreeNode[];
}

export type TreeNode = Leaf | Inner;

export interface Tree {
  root: TreeNode;
  nextId: number;
}

export function emptyTree(): Tree {
  return { root: { kind: 'leaf', id: 0, keys: [] }, nextId: 1 };
}

/** A key equal to a separator lives to the right of it. */
export function childIndex(node: Inner, key: number): number {
  let i = 0;
  while (i < node.keys.length && key >= node.keys[i]!) i++;
  return i;
}

export function lookup(tree: Tree, key: number): { path: number[]; found: boolean } {
  const path: number[] = [];
  let node = tree.root;
  for (;;) {
    path.push(node.id);
    if (node.kind === 'leaf') return { path, found: node.keys.includes(key) };
    node = node.children[childIndex(node, key)]!;
  }
}

interface Split {
  separator: number;
  right: TreeNode;
}

export function insert(tree: Tree, key: number): { tree: Tree; splits: number } {
  if (lookup(tree, key).found) return { tree, splits: 0 };
  let nextId = tree.nextId;
  let splits = 0;

  const visit = (node: TreeNode): { node: TreeNode; split?: Split } => {
    if (node.kind === 'leaf') {
      const keys = [...node.keys, key].sort((a, b) => a - b);
      if (keys.length <= MAX_KEYS) return { node: { ...node, keys } };
      splits++;
      const half = Math.ceil(keys.length / 2);
      const right: Leaf = { kind: 'leaf', id: nextId++, keys: keys.slice(half) };
      // A leaf split copies its separator up: the key itself must stay in a leaf.
      return {
        node: { ...node, keys: keys.slice(0, half) },
        split: { separator: right.keys[0]!, right },
      };
    }

    const at = childIndex(node, key);
    const result = visit(node.children[at]!);
    const children = node.children.with(at, result.node);
    if (!result.split) return { node: { ...node, children } };

    const keys = node.keys.toSpliced(at, 0, result.split.separator);
    children.splice(at + 1, 0, result.split.right);
    if (keys.length <= MAX_KEYS) return { node: { ...node, keys, children } };
    splits++;
    const mid = Math.floor(keys.length / 2);
    // An inner split moves its separator up: it only routes, so one copy is enough.
    return {
      node: { ...node, keys: keys.slice(0, mid), children: children.slice(0, mid + 1) },
      split: {
        separator: keys[mid]!,
        right: {
          kind: 'inner',
          id: nextId++,
          keys: keys.slice(mid + 1),
          children: children.slice(mid + 1),
        },
      },
    };
  };

  const { node, split } = visit(tree.root);
  const root: TreeNode = split
    ? { kind: 'inner', id: nextId++, keys: [split.separator], children: [node, split.right] }
    : node;
  return { tree: { root, nextId }, splits };
}

export function leaves(node: TreeNode): Leaf[] {
  return node.kind === 'leaf' ? [node] : node.children.flatMap(leaves);
}
