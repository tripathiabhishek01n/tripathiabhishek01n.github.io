// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { add, breakJob, LANES, prune, tick, emptyQueue, WORK, type Job, type Queue } from '../core/queue.ts';
import { rect, text, type Mini, type Shape } from './scene.ts';

interface State {
  queue: Queue;
  finished: number;
  /** Ticks left to run before the belt rests. */
  run: number;
  step: number;
  say: string;
}

const INK = '#15130f';

function advance(s: State): State {
  const before = s.queue;
  const queue = prune(tick(before));
  let { finished, say } = s;
  for (const job of queue.jobs) {
    const was = before.jobs.find((j) => j.id === job.id);
    if (was?.state === job.state) continue;
    if (job.state === 'done') {
      finished++;
      if (job.attempt > 1) say = `Job ${job.id} got through on attempt ${job.attempt}.`;
    }
    if (job.state === 'waiting') say = `Job ${job.id} failed. It waits ${job.at - queue.tick} beats, then tries again.`;
    if (job.state === 'dead') say = `Job ${job.id} failed three times and was set aside.`;
  }
  return { ...s, queue, finished, say, run: Math.max(0, s.run - 1) };
}

const busy = (q: Queue) => q.jobs.some((j) => j.state === 'running' || j.state === 'waiting' || j.state === 'queued');

/** The self-running belt: every fourth job is built to fail once. */
const feed = (q: Queue) => add(q, q.nextId % 4 === 2 ? 1 : 0);

function warmUp(): State {
  let s: State = { queue: emptyQueue(), finished: 0, run: 0, step: 0, say: '' };
  for (let i = 0; i < 9; i++) {
    if (i % 2 === 0) s = { ...s, queue: feed(feed(s.queue)) };
    s = advance(s);
  }
  return s;
}

export const relayq: Mini<State> = {
  start: { ...warmUp(), say: 'Job 2 failed once and is on its second try.' },
  size: [330, 340],

  scene(s, w, h) {
    const r = 19;
    const rowY = 46;
    const top = 76;
    const bottom = h - 38;
    const gap = Math.max(8, w * 0.03);
    const lane = (w - gap * (LANES - 1)) / LANES;
    const run = bottom - top - r * 2 - 22;
    const queued = s.queue.jobs.filter((j) => j.state === 'queued');
    const waiting = s.queue.jobs.filter((j) => j.state === 'waiting');

    const at = (j: Job): { x: number; y: number; opacity?: number } => {
      const laneX = Math.max(0, j.lane) * (lane + gap) + lane / 2;
      switch (j.state) {
        case 'queued': {
          const i = queued.indexOf(j);
          return { x: r + i * 42, y: rowY, opacity: r + i * 42 > w / 2 ? 0 : 1 };
        }
        case 'waiting':
          return { x: w - r - waiting.indexOf(j) * 42, y: rowY };
        case 'running':
          return { x: laneX, y: top + r + 6 + (j.progress / WORK) * run };
        case 'done':
          return { x: laneX, y: bottom + r, opacity: s.queue.tick - j.at > 0 ? 0 : 1 };
        case 'dead':
          return { x: laneX, y: bottom + r, opacity: 0 };
      }
    };

    const shapes: Shape[] = [
      { key: 'l-queue', x: 0, y: 0, svg: text(0, 15, 15, 'Queue', 'font-weight="700"') },
      { key: 'l-wait', x: w, y: 0, svg: text(0, 15, 15, 'Retry later', 'font-weight="700" text-anchor="end"') },
      ...Array.from({ length: LANES }, (_, i) => ({
        key: `lane${i}`, x: i * (lane + gap), y: top, svg: rect(0, 0, lane, bottom - top, '#fff'),
      })),
    ];
    for (const j of s.queue.jobs) {
      const bad = j.state === 'waiting' || j.state === 'dead';
      shapes.push({
        key: `j${j.id}`,
        ...at(j),
        from: { x: -r * 2, y: rowY },
        ...(j.state === 'running' ? { tap: `break:${j.id}` } : {}),
        svg:
          `<circle r="${r}" fill="${bad ? '#f0432a' : INK}"/>` +
          text(0, 5.5, 16, String(j.id), `text-anchor="middle" font-weight="700" fill="${bad ? INK : '#fff'}"`) +
          (j.state === 'running' && j.attempt > 1 ? text(0, r + 16, 14, `try ${j.attempt}`, 'text-anchor="middle" font-weight="700"') : ''),
      });
    }
    shapes.push({
      key: 'done', x: 0, y: bottom,
      svg: rect(0, 0, w, h - bottom, INK) + text(14, (h - bottom) / 2 + 5.5, 16, `${s.finished} done`, 'fill="#fff" font-weight="700"'),
    });
    return shapes;
  },

  say: (s) => s.say,

  act(s, action) {
    if (action === 'add') {
      return { ...s, queue: add(s.queue), run: 16, say: `Job ${s.queue.nextId} joined the queue.` };
    }
    const [verb, tapped] = action.split(':');
    if (verb === 'break') {
      const job = s.queue.jobs.find((j) => j.state === 'running' && (!tapped || j.id === Number(tapped)));
      if (!job) return { ...s, say: 'Nothing is running. Add a job first.' };
      const queue = breakJob(s.queue, job.id);
      const now = queue.jobs.find((j) => j.id === job.id)!;
      const say = now.state === 'dead' ? `Job ${job.id} failed three times and was set aside.` : `You broke job ${job.id}. It waits, then tries again.`;
      return { ...s, queue, run: 16, say };
    }
    return s;
  },

  after: (s) => (s.run > 0 && busy(s.queue) ? { wait: 520, next: advance(s) } : null),

  auto(s) {
    const queue = s.queue.jobs.filter((j) => j.state === 'queued').length < 2 ? feed(feed(s.queue)) : s.queue;
    return { ...s, queue, step: s.step + 1, run: 3 };
  },

  turn: 5,
  rest: 520,
};
