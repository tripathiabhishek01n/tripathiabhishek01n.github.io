// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { emptyTree, insert, leaves, lookup, type Tree, type TreeNode } from '../core/bptree.ts';
import { rect, text, type Mini, type Shape } from './scene.ts';

interface State {
  tree: Tree;
  mode: 'find' | 'insert';
  key: number;
  path: number[];
  /** How many pages of the path have been read so far. */
  lit: number;
  settled: boolean;
  step: number;
  say: string;
}

const INK = '#15130f';
const LIT = '#ffc917';
const MOST_LEAVES = 7;
const seedKeys = [12, 47, 30, 8, 61, 75, 21, 54];
const planned = [35, 17, 68, 26, 90, 41, 50, 5, 33];

const seed = seedKeys.reduce((t, k) => insert(t, k).tree, emptyTree());

function begin(s: State, mode: State['mode'], key: number): State {
  const roomy = leaves(s.tree.root).length < MOST_LEAVES;
  const tree = mode === 'insert' && !roomy ? seed : s.tree;
  const { path } = lookup(tree, key);
  const cleared = tree === s.tree ? '' : 'Out of room here, so the tree starts again. ';
  return {
    ...s, tree, mode, key, path, lit: 1, settled: false,
    say: `${cleared}${mode === 'find' ? 'Looking for' : 'Finding the page for'} ${key}, from the root.`,
  };
}

function finish(s: State): State {
  const pages = `${s.path.length} ${s.path.length === 1 ? 'page' : 'pages'}`;
  const { found } = lookup(s.tree, s.key);
  if (s.mode === 'find') {
    const say = found ? `Found ${s.key} after reading ${pages}.` : `${s.key} is not stored. It took ${pages} to be sure.`;
    return { ...s, settled: true, say };
  }
  if (found) return { ...s, settled: true, say: `${s.key} is already in the tree.` };
  const { tree, splits } = insert(s.tree, s.key);
  const { path } = lookup(tree, s.key);
  const say =
    splits === 0 ? `Inserted ${s.key}. Its page had room.`
    : splits === 1 ? `Inserted ${s.key}. The page was full, so it split in two.`
    : `Inserted ${s.key}. ${splits} pages split on the way up.`;
  return { ...s, tree, path, lit: path.length, settled: true, say };
}

const found54 = lookup(seed, 54).path;

export const pagewise: Mini<State> = {
  start: {
    tree: seed, mode: 'find', key: 54, path: found54, lit: found54.length, settled: true, step: 0,
    say: `Found 54 after reading ${found54.length} pages.`,
  },
  size: [330, 340],

  scene(s, w, h) {
    const depth = (node: TreeNode): number => (node.kind === 'leaf' ? 1 : 1 + depth(node.children[0]!));
    const levels = depth(s.tree.root);
    const all = leaves(s.tree.root);
    const row = h / all.length;
    const leafH = Math.min(42, row - 6);
    const cell = Math.max(24, Math.min(46, (w - (levels - 1) * 52) / 3.1));
    const innerW = Math.min(38, cell + 4);
    const innerRow = Math.min(28, leafH);
    const leafX = w - cell * 3;
    const step = levels > 1 ? leafX / (levels - 1) : 0;
    const lit = new Set(s.path.slice(0, s.lit));
    const found = s.settled && lookup(s.tree, s.key).found;

    const edges: Shape[] = [];
    const pages: Shape[] = [];
    const keys: Shape[] = [];
    let slot = 0;

    const walk = (node: TreeNode, level: number): number => {
      const on = lit.has(node.id);
      if (node.kind === 'leaf') {
        const y = (slot++ + 0.5) * row;
        const top = y - leafH / 2;
        pages.push({ key: `p${node.id}`, x: leafX, y: top, from: { x: leafX, y: top - row }, svg: rect(0, 0, cell * 3, leafH, on ? LIT : '#fff') });
        node.keys.forEach((k, i) => {
          const hit = found && k === s.key;
          keys.push({
            key: `k${k}`, x: leafX + i * cell, y: top, from: { x: leafX - 30, y: top }, tap: `find:${k}`,
            svg: rect(0, 0, cell, leafH, hit ? INK : 'transparent') +
              text(cell / 2, leafH / 2 + 5.5, 16, String(k), `text-anchor="middle" font-weight="700" fill="${hit ? '#fff' : INK}"`),
          });
        });
        return y;
      }
      const ys = node.children.map((c) => walk(c, level + 1));
      const y = (ys[0]! + ys.at(-1)!) / 2;
      const x = level * step;
      const height = innerRow * node.keys.length + 8;
      const top = y - height / 2;
      node.children.forEach((c, i) => {
        const hot = on && lit.has(c.id);
        const x1 = x + innerW;
        const x2 = level + 2 === levels ? leafX : x + step;
        const y1 = top + 4 + (i / node.children.length + 0.5 / node.children.length) * (height - 8);
        const mid = (x1 + x2) / 2;
        // Lines are keyed by where they run, so a re-routed line fades in fresh.
        edges.push({
          key: `e${c.id}:${Math.round(y1)}:${Math.round(ys[i]!)}:${Math.round(x1)}:${Math.round(x2)}`, x: 0, y: 0, cls: 'appear',
          svg: `<path d="M${x1} ${y1}H${mid}V${ys[i]}H${x2}" fill="none" stroke="${hot ? LIT : '#fff'}" stroke-width="${hot ? 5 : 2}"/>`,
        });
      });
      pages.push({
        key: `p${node.id}`, x, y: top, from: { x, y: top - 24 },
        svg: rect(0, 0, innerW, height, on ? LIT : '#fff') +
          node.keys.map((k, i) => text(innerW / 2, 4 + innerRow * (i + 0.5) + 5.5, 16, String(k), `text-anchor="middle" font-weight="700" fill="${INK}"`)).join(''),
      });
      return y;
    };
    walk(s.tree.root, 0);
    return [...edges, ...pages, ...keys];
  },

  say: (s) => s.say,

  act(s, action, input) {
    const [verb, tapped] = action.split(':');
    if (tapped !== undefined) return begin(s, 'find', Number(tapped));
    if (verb !== 'find' && verb !== 'insert') return s;
    const key = Number(input);
    if (input.trim() === '' || !Number.isInteger(key) || key < 0 || key > 99) {
      return { ...s, say: 'Give me a whole number from 0 to 99.' };
    }
    return begin(s, verb, key);
  },

  after(s) {
    if (s.settled) return null;
    return { wait: 420, next: s.lit < s.path.length ? { ...s, lit: s.lit + 1 } : finish(s) };
  },

  auto(s) {
    const next = { ...s, step: s.step + 1 };
    const round = Math.floor(s.step / 2);
    if (s.step % 2 === 0) return begin(next, 'insert', planned[round % planned.length]!);
    return begin(next, 'find', seedKeys[(round * 3) % seedKeys.length]!);
  },

  turn: 2,
  rest: 1700,
};
