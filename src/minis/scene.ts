// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// A drawing is a flat list of keyed shapes. The build turns the list into an SVG
// string, the browser patches the same list into live nodes, and CSS transitions
// carry each keyed shape from its old place to its new one.

export interface Shape {
  key: string;
  x: number;
  y: number;
  svg: string;
  /** Where a shape that has just appeared should travel from. */
  from?: { x: number; y: number };
  /** The a, b, c, d of a CSS matrix, for a shape that leans or turns. */
  matrix?: readonly [number, number, number, number];
  cls?: string;
  opacity?: number;
  /** Makes the shape a button. */
  action?: string;
  label?: string;
  /** A pointer shortcut for something the controls below the drawing already offer. */
  tap?: string;
}

/** One small mechanism: a pure state machine plus a drawing of its state. */
export interface Mini<S> {
  start: S;
  /** Drawing size used at build time, before the real box is known. */
  size: readonly [number, number];
  scene(state: S, w: number, h: number): Shape[];
  say(state: S): string;
  /** What the field's own input should show while the drawing runs by itself. */
  value?(state: S): string;
  /** Something the visitor did. */
  act(state: S, action: string, input: string): S;
  /** The next automatic step of whatever is under way, or null when settled. */
  after(state: S): { wait: number; next: S } | null;
  /** Begins the next self-running step. */
  auto(state: S): S;
  /** Self-running steps before the next poster field gets its turn. */
  turn: number;
  /** Milliseconds of rest between those steps. */
  rest: number;
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escape = (s: string) => s.replace(/[&<>"]/g, (c) => entities[c]!);

const n = (v: number) => String(Math.round(v * 10) / 10);

export const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}" ${extra}/>`;

export const text = (x: number, y: number, size: number, value: string, extra = '') =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" ${extra}>${escape(value)}</text>`;

const place = ({ x, y }: { x: number; y: number }, matrix?: Shape['matrix']) =>
  matrix
    ? `matrix(${matrix.map((v) => Math.round(v * 1000) / 1000).join()},${n(x)},${n(y)})`
    : `translate(${n(x)}px, ${n(y)}px)`;

export function renderScene(shapes: readonly Shape[]): string {
  return shapes
    .map((s) => {
      const style = `transform:${place(s, s.matrix)}${s.opacity === undefined ? '' : `;opacity:${s.opacity}`}`;
      const button = s.action
        ? ` role="button" tabindex="0" data-act="${escape(s.action)}" aria-label="${escape(s.label ?? '')}"`
        : s.tap
          ? ` data-act="${escape(s.tap)}"`
          : '';
      return `<g data-key="${s.key}" class="${s.cls ?? ''}" style="${style}"${button}>${s.svg}</g>`;
    })
    .join('');
}

export function createPatcher(svg: SVGSVGElement): (shapes: readonly Shape[]) => void {
  const live = new Map<string, { node: SVGGElement; svg: string }>();
  svg.replaceChildren();

  return (shapes) => {
    const wanted = new Set(shapes.map((s) => s.key));
    for (const [key, { node }] of live) {
      if (!wanted.has(key)) {
        node.remove();
        live.delete(key);
      }
    }

    const travelling: Shape[] = [];
    let cursor = svg.firstElementChild;
    for (const shape of shapes) {
      let entry = live.get(shape.key);
      if (!entry) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        entry = { node, svg: '' };
        live.set(shape.key, entry);
        if (shape.from) {
          node.style.transform = place(shape.from, shape.matrix);
          travelling.push(shape);
        }
      }
      const { node } = entry;
      // Only touch the order when it is wrong: moving a node restarts its transition.
      if (cursor === node) cursor = node.nextElementSibling;
      else svg.insertBefore(node, cursor);

      if (entry.svg !== shape.svg) {
        node.innerHTML = shape.svg;
        entry.svg = shape.svg;
      }
      node.setAttribute('class', shape.cls ?? '');
      node.style.opacity = String(shape.opacity ?? 1);
      if (shape.action) {
        node.setAttribute('role', 'button');
        node.setAttribute('tabindex', '0');
        node.dataset.act = shape.action;
        node.setAttribute('aria-label', shape.label ?? '');
      } else if (shape.tap) node.dataset.act = shape.tap;
      else delete node.dataset.act;
      if (!travelling.includes(shape)) node.style.transform = place(shape, shape.matrix);
    }

    if (travelling.length > 0) {
      svg.getBoundingClientRect(); // commit the starting places before leaving them
      for (const s of travelling) live.get(s.key)!.node.style.transform = place(s, s.matrix);
    }
  };
}
