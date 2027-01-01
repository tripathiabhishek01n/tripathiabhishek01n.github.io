// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import type { ProjectId } from '../content.ts';
import { citewell } from './citewell.ts';
import { pagewise } from './pagewise.ts';
import { relayq } from './relayq.ts';
import { renderScene, type Mini } from './scene.ts';
import { syncline } from './syncline.ts';
import { tiltpage } from './tiltpage.ts';

/** A mini whose state type has been closed over, so five different ones fit in one list. */
export interface Player {
  readonly turn: number;
  readonly rest: number;
  start(): Frame;
}

export interface Frame {
  say: string;
  value: string | undefined;
  draw(w: number, h: number): ReturnType<Mini<unknown>['scene']>;
  act(action: string, input: string): Frame;
  after(): { wait: number; next: Frame } | null;
  auto(): Frame;
}

function player<S>(mini: Mini<S>): Player & { still: string; size: readonly [number, number] } {
  const frame = (s: S): Frame => ({
    say: mini.say(s),
    value: mini.value?.(s),
    draw: (w, h) => mini.scene(s, w, h),
    act: (action, input) => frame(mini.act(s, action, input)),
    after: () => {
      const step = mini.after(s);
      return step && { wait: step.wait, next: frame(step.next) };
    },
    auto: () => frame(mini.auto(s)),
  });
  return {
    turn: mini.turn,
    rest: mini.rest,
    size: mini.size,
    start: () => frame(mini.start),
    get still() {
      return renderScene(mini.scene(mini.start, ...mini.size));
    },
  };
}

export const minis = {
  tiltpage: player(tiltpage),
  syncline: player(syncline),
  pagewise: player(pagewise),
  relayq: player(relayq),
  citewell: player(citewell),
} satisfies Record<ProjectId, Player>;
