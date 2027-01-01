// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { inspect, repair, type Box, type Bug, type Kind, type Page } from '../core/inspect.ts';
import { rect, text, type Mini, type Shape } from './scene.ts';

interface State {
  page: Page;
  /** 0 is flat, 100 is fully tilted. */
  tilt: number;
  step: number;
  say: string;
}

const INK = '#15130f';
const RED = '#f0432a';
const W = 320;
const H = 200;

const sound: Page = {
  width: W,
  boxes: [
    { id: 'photo', x: 184, y: 50, w: 116, h: 130, fill: '#2346ff', ink: '#ffffff' },
    { id: 'words', x: 20, y: 50, w: 150, h: 84, fill: '#ffffff', ink: INK },
    { id: 'menu', x: 0, y: 0, w: W, h: 32, fill: INK, ink: '#ffffff' },
    { id: 'button', x: 20, y: 146, w: 122, h: 36, fill: '#ffc917', ink: INK },
  ],
};

const faults: Record<Kind, { box: string; change: Partial<Box> }> = {
  contrast: { box: 'button', change: { ink: '#fff1c2' } },
  overflow: { box: 'photo', change: { w: 176 } },
};

const spoil = (page: Page, kind: Kind): Page => ({
  ...page,
  boxes: page.boxes.map((b) => (b.id === faults[kind].box ? { ...b, ...faults[kind].change } : b)),
});

const describe = (bug: Bug) =>
  bug.kind === 'contrast'
    ? `The ${bug.box} text has ${bug.amount.toFixed(1)} to 1 contrast. It needs 4.5.`
    : `The ${bug.box} runs ${bug.amount} pixels past the edge of the page.`;

function fix(s: State, kind?: string): State {
  const bug = inspect(s.page).find((b) => !kind || b.kind === kind);
  if (!bug) return { ...s, say: 'Nothing is broken. Press Break first.' };
  const say =
    bug.kind === 'contrast' ? `Fixed. The ${bug.box} text is readable again.` : `Fixed. The ${bug.box} fits the page again.`;
  return { ...s, page: repair(s.page, bug), say };
}

function spoilNext(s: State): State {
  const bugs = inspect(s.page).map((b) => b.kind);
  const order: Kind[] = s.step % 8 < 4 ? ['overflow', 'contrast'] : ['contrast', 'overflow'];
  const kind = order.find((k) => !bugs.includes(k));
  if (!kind) return { ...s, say: 'Both bugs are already on the page. Fix one.' };
  const page = spoil(s.page, kind);
  return { ...s, page, say: describe(inspect(page).find((b) => b.kind === kind)!) };
}

const lean = (s: State, tilt: number): State => ({
  ...s,
  tilt,
  say: tilt === 0 ? 'Flat again, as a visitor would see it.' : 'Tilted. Every part of the page is its own layer.',
});

const first = spoil(sound, 'contrast');

export const tiltpage: Mini<State> = {
  start: { page: first, tilt: 100, step: 0, say: describe(inspect(first)[0]!) },
  size: [560, 180],

  scene(s, w, h) {
    const t = s.tilt / 100;
    const layers = s.page.boxes.length + 1;
    // The page's own axes as they fall on the screen: a turn about its left edge.
    const turn = { ax: 1 - 0.36 * t, ay: 0.2 * t, dy: 1 - 0.06 * t };
    const rise = 6 * t;
    const scale = Math.min(
      1.5,
      (h - 8 - rise * (layers - 1)) / (H * turn.dy + W * turn.ay),
      w / (W * (1.1 + 0.12 * t)),
    );
    const pageW = W * scale * turn.ax;
    const gap = t * Math.min(W * scale * 0.6, (w - pageW - 28) / (layers - 1));
    const left = (w - pageW - gap * (layers - 1)) / 2;
    const top = (h - H * scale * turn.dy - W * scale * turn.ay - rise * (layers - 1)) / 2 + rise * (layers - 1);
    const matrix = [scale * turn.ax, scale * turn.ay, 0, scale * turn.dy] as const;
    const project = (x: number, y: number, layer: number) => ({
      x: left + layer * gap + x * matrix[0],
      y: top - layer * rise + x * matrix[1] + y * matrix[3],
    });

    const bugs = inspect(s.page);
    const outline = `<rect width="${W}" height="${H}" fill="#fff" fill-opacity="${t > 0 ? 0.22 : 0}" stroke="${INK}" stroke-width="2" stroke-opacity="${t > 0 ? 1 : 0}"/>`;
    const inside: Record<string, (b: Box) => string> = {
      photo: (b) => `<circle cx="${b.x + b.w / 2}" cy="${b.y + 52}" r="32" fill="#ffc917"/>` + rect(b.x, b.y + 88, b.w, b.h - 88, '#ff8fb8'),
      words: (b) =>
        text(b.x, b.y + 28, 30, 'Hello', `font-weight="700" fill="${b.ink}"`) +
        rect(b.x, b.y + 44, 140, 8, INK) + rect(b.x, b.y + 58, 122, 8, INK) + rect(b.x, b.y + 72, 88, 8, INK),
      menu: (b) => rect(20, 11, 54, 10, b.ink) + rect(214, 11, 36, 10, b.ink) + rect(262, 11, 36, 10, b.ink),
      button: (b) => text(b.x + b.w / 2, b.y + 24, 18, 'Get in touch', `text-anchor="middle" font-weight="700" fill="${b.ink}"`),
    };

    const shapes: Shape[] = [
      { key: 'sheet', ...project(0, 0, 0), matrix, svg: `<rect width="${W}" height="${H}" fill="#fff" stroke="${INK}" stroke-width="2"/>` },
    ];
    s.page.boxes.forEach((b, i) => {
      const bad = bugs.some((bug) => bug.box === b.id);
      shapes.push({
        key: b.id,
        ...project(0, 0, i + 1),
        matrix,
        svg:
          outline + rect(b.x, b.y, b.w, b.h, b.fill) + inside[b.id]!(b) +
          (bad ? rect(b.x - 4, b.y - 4, b.w + 8, b.h + 8, 'none', `stroke="${RED}" stroke-width="5"`) : ''),
      });
    });
    for (const bug of bugs) {
      const i = s.page.boxes.findIndex((b) => b.id === bug.box);
      const b = s.page.boxes[i]!;
      const at = project(b.x + b.w, b.y, i + 1);
      shapes.push({
        key: `bug-${bug.kind}`,
        x: Math.min(w - 18, at.x),
        y: Math.max(18, at.y),
        cls: 'appear',
        action: `fix:${bug.kind}`,
        label: `Fix: ${describe(bug)}`,
        svg:
          `<circle r="22" fill="transparent"/><circle r="16" fill="${RED}" stroke="${INK}" stroke-width="3"/>` +
          text(0, 7, 20, '!', `text-anchor="middle" font-weight="700" fill="${INK}"`),
      });
    }
    return shapes;
  },

  say: (s) => s.say,
  value: (s) => String(s.tilt),

  act(s, action, input) {
    const [verb, kind] = action.split(':');
    if (verb === 'fix') return fix(s, kind);
    if (verb === 'spoil') return spoilNext({ ...s, step: s.step + 4 });
    const tilt = Number(input);
    if (verb !== 'tilt' || !(tilt >= 0 && tilt <= 100)) return s;
    return lean(s, tilt);
  },

  after: () => null,

  auto(s) {
    const next = { ...s, step: s.step + 1 };
    if (s.step % 4 === 0) return inspect(s.page).length > 0 ? fix(next) : lean(next, 100);
    if (s.step % 4 === 1) return lean(next, 0);
    if (s.step % 4 === 2) return spoilNext(next);
    return { ...next, tilt: 100 };
  },

  turn: 4,
  rest: 1900,
};
