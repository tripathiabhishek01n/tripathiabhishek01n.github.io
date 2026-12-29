// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { expect, test } from 'vitest';
import { add, breakJob, emptyQueue, LANES, MAX_ATTEMPTS, tick, type Queue } from '../src/core/queue.ts';
import { seeded } from './random.ts';

const run = (q: Queue, n: number) => Array.from({ length: n }).reduce<Queue>((x) => tick(x), q);
const job = (q: Queue, id = 1) => q.jobs.find((j) => j.id === id)!;

test('a job that fails once waits, retries and gets through', () => {
  const seen: string[] = [];
  let q = add(emptyQueue(), 1);
  for (let i = 0; i < 20; i++) {
    q = tick(q);
    if (seen.at(-1) !== job(q).state) seen.push(job(q).state);
  }
  expect(seen).toEqual(['running', 'waiting', 'running', 'done']);
  expect(job(q).attempt).toBe(2);
});

test('each failure doubles the wait, and the last one sets the job aside', () => {
  let q = add(emptyQueue());
  const waits: number[] = [];
  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
    while (job(q).state !== 'running') q = tick(q);
    q = breakJob(q, 1);
    if (job(q).state === 'waiting') waits.push(job(q).at - q.tick);
  }
  expect(waits).toEqual([2, 4]);
  expect(job(q).state).toBe('dead');
  expect(job(run(q, 20)).state).toBe('dead');
});

test('breaking a job that is not running does nothing', () => {
  const q = add(emptyQueue());
  expect(breakJob(q, 1)).toEqual(q);
});

test('no lane ever holds two jobs and every job ends', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const next = seeded(seed);
    let q = emptyQueue();
    for (let i = 0; i < 60; i++) {
      if (next(3) === 0) q = add(q, next(4));
      const busy = q.jobs.filter((j) => j.state === 'running');
      if (busy.length > 0 && next(5) === 0) q = breakJob(q, busy[next(busy.length)]!.id);
      q = tick(q);
      const lanes = q.jobs.filter((j) => j.state === 'running').map((j) => j.lane);
      expect(new Set(lanes).size).toBe(lanes.length);
      expect(lanes.length).toBeLessThanOrEqual(LANES);
    }
    q = run(q, 400);
    expect(q.jobs.every((j) => j.state === 'done' || j.state === 'dead')).toBe(true);
    expect(q.jobs.every((j) => j.attempt <= MAX_ATTEMPTS)).toBe(true);
  }
});
