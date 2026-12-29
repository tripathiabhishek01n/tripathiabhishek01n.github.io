// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { createReplica, merge, moveToTop, order, sameView, toggleDone, type Replica } from '../core/merge.ts';
import { rect, text, type Mini, type Shape } from './scene.ts';

interface State {
  a: Replica;
  b: Replica;
  touchedA: string;
  touchedB: string;
  meeting: boolean;
  step: number;
  say: string;
}

const INK = '#15130f';
const titles = ['Fix login', 'Write docs', 'Ship beta', 'Test sync'];

const first = createReplica('A', titles);
const second = createReplica('B', titles);

function moveA(s: State, id: string): State {
  const a = moveToTop(s.a, id);
  return { ...s, a, touchedA: id, say: `Copy A moved “${a.cards[id]!.title}” to the top. Copy B has not heard.` };
}

function tickB(s: State, id: string): State {
  const b = toggleDone(s.b, id);
  const verb = b.cards[id]!.done.value ? 'ticked' : 'unticked';
  return { ...s, b, touchedB: id, say: `Copy B ${verb} “${b.cards[id]!.title}”. Copy A has not heard.` };
}

function meet(s: State): State {
  if (sameView(s.a, s.b)) return { ...s, say: 'The copies already match. Edit one first.' };
  return { ...s, a: merge(s.a, s.b), b: merge(s.b, s.a), meeting: true, say: 'Merged. Both copies match and no edit was lost.' };
}

const blank: State = { a: first, b: second, touchedA: 'c2', touchedB: 'c1', meeting: false, step: 0, say: '' };

export const syncline: Mini<State> = {
  start: { ...tickB(moveA(blank, 'c2'), 'c1'), step: 2, say: 'Two offline copies, two different edits.' },
  size: [330, 340],

  scene(s, w, h) {
    const gap = Math.max(14, w * 0.06);
    const col = Math.min(260, (w - gap) / 2);
    const left = (w - col * 2 - gap) / 2;
    const top = 46;
    const row = Math.min(74, (h - top) / titles.length);
    const cardH = row - 7;
    const tight = col < 118;
    const inset = tight ? 7 : 10;
    const size = tight ? 13.5 : Math.min(20, 15 + (col - 118) / 24);
    const shapes: Shape[] = [];

    const draw = (r: Replica, side: 'a' | 'b') => {
      const x = side === 'a' ? left : left + col + gap;
      const shift = s.meeting ? (side === 'a' ? 1 : -1) * ((col + gap) / 2 - 7) : 0;
      const [fill, ink] = side === 'a' ? ['#fff', INK] : [INK, '#fff'];
      const ids = order(r);
      shapes.push({
        key: `head-${side}`,
        x,
        y: 0,
        svg: text(0, 15, 16, side === 'a' ? 'Copy A' : 'Copy B', 'font-weight="700"') + text(0, 34, 14, side === 'a' ? 'tap moves up' : 'tap ticks off'),
      });
      for (const id of Object.keys(r.cards)) {
        const card = r.cards[id]!;
        const done = card.done.value;
        const box = 16;
        const cy = cardH / 2;
        shapes.push({
          key: `${side}-${id}`,
          x: x + shift,
          y: top + ids.indexOf(id) * row + (s.meeting && side === 'b' ? 5 : 0),
          cls: 'card',
          action: `${side}:${id}`,
          label: side === 'a' ? `Copy A: move ${card.title} to the top` : `Copy B: ${done ? 'untick' : 'tick'} ${card.title}`,
          svg:
            rect(0, 0, col, cardH, fill) +
            rect(inset, cy - box / 2, box, box, done ? '#ffc917' : 'none', `stroke="${ink}" stroke-width="2"`) +
            (done ? `<path d="M${inset + 3} ${cy}l4 4 7-8" fill="none" stroke="${INK}" stroke-width="2.5"/>` : '') +
            text(inset + (tight ? 21 : 24), cy + size * 0.35, size, card.title, `fill="${ink}" font-weight="600"`),
        });
      }
    };
    draw(s.a, 'a');
    draw(s.b, 'b');

    const cursor = (side: 'a' | 'b', r: Replica, id: string) => {
      const x = side === 'a' ? left : left + col + gap;
      const [fill, stroke] = side === 'a' ? [INK, '#fff'] : ['#fff', INK];
      shapes.push({
        key: `cursor-${side}`,
        x: x + col - 22,
        y: top + order(r).indexOf(id) * row + cardH * 0.52,
        cls: 'cursor',
        opacity: s.meeting ? 0 : 1,
        svg: `<path d="M0 0v22l6-5 4 9 5-2-4-9h8z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
      });
    };
    cursor('a', s.a, s.touchedA);
    cursor('b', s.b, s.touchedB);
    return shapes;
  },

  say: (s) => s.say,

  act(s, action) {
    if (s.meeting) return s;
    if (action === 'merge') return meet(s);
    const [side, id] = action.split(':');
    if (!id || !(id in s.a.cards)) return s;
    return side === 'a' ? moveA(s, id) : tickB(s, id);
  },

  after: (s) => (s.meeting ? { wait: 1100, next: { ...s, meeting: false } } : null),

  auto(s) {
    const next = { ...s, step: s.step + 1 };
    if (s.step % 3 === 0) return moveA(next, order(s.a).at(-1)!);
    if (s.step % 3 === 1) return tickB(next, order(s.b)[Math.floor(s.step / 3) % titles.length]!);
    return meet(next);
  },

  turn: 3,
  rest: 1500,
};
