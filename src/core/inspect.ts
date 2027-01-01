// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// A tiny page made of boxes, the two checks that find what is wrong with it, and
// the repair for each. Contrast is the real WCAG 2 formula.

export interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Background and text colour, as #rrggbb. */
  fill: string;
  ink: string;
}

export interface Page {
  width: number;
  boxes: readonly Box[];
}

export type Kind = 'contrast' | 'overflow';

export interface Bug {
  box: string;
  kind: Kind;
  /** Contrast ratio, or pixels past the right edge. */
  amount: number;
}

export const MIN_CONTRAST = 4.5;
export const MARGIN = 20;
/** Tried in this order. Off-black can miss on mid greys; there, black always passes if white does not. */
const INKS = ['#15130f', '#ffffff', '#000000'];

function luminance(hex: string): number {
  const channel = (at: number) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function inspect(page: Page): Bug[] {
  return page.boxes.flatMap((b): Bug[] => {
    const bugs: Bug[] = [];
    const past = b.x + b.w - page.width;
    if (past > 0) bugs.push({ box: b.id, kind: 'overflow', amount: past });
    const ratio = contrast(b.fill, b.ink);
    if (ratio < MIN_CONTRAST) bugs.push({ box: b.id, kind: 'contrast', amount: ratio });
    return bugs;
  });
}

export function repair(page: Page, bug: Bug): Page {
  const mend = (b: Box): Box => {
    if (bug.kind === 'contrast') {
      return { ...b, ink: INKS.find((ink) => contrast(b.fill, ink) >= MIN_CONTRAST)! };
    }
    // Keep the box where it is and narrow it; move it only if it starts too far right.
    const x = Math.max(0, Math.min(b.x, page.width - MARGIN * 2));
    return { ...b, x, w: Math.min(b.w, page.width - MARGIN - x) };
  };
  return { ...page, boxes: page.boxes.map((b) => (b.id === bug.box ? mend(b) : b)) };
}
