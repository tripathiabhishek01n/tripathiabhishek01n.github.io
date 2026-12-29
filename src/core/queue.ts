// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// A job queue driven by a tick counter. Nothing here reads a clock, so a failing
// job retries at the same moment in a test as it does on the page.

export const LANES = 3;
export const WORK = 4;
export const MAX_ATTEMPTS = 3;

export type JobState = 'queued' | 'running' | 'waiting' | 'done' | 'dead';

export interface Job {
  id: number;
  state: JobState;
  lane: number;
  attempt: number;
  progress: number;
  /** Tick at which a waiting job may be queued again, or at which a job finished. */
  at: number;
  /** How many attempts will fail before one gets through. */
  failures: number;
}

export interface Queue {
  tick: number;
  nextId: number;
  jobs: readonly Job[];
}

export function emptyQueue(): Queue {
  return { tick: 0, nextId: 1, jobs: [] };
}

export function add(queue: Queue, failures = 0): Queue {
  const job: Job = {
    id: queue.nextId,
    state: 'queued',
    lane: -1,
    attempt: 0,
    progress: 0,
    at: 0,
    failures,
  };
  return { ...queue, nextId: queue.nextId + 1, jobs: [...queue.jobs, job] };
}

/** Waits 2, then 4 ticks: each failure doubles the pause. */
export function backoff(attempt: number): number {
  return 2 ** attempt;
}

function failed(job: Job, tick: number): Job {
  const failures = Math.max(0, job.failures - 1);
  if (job.attempt >= MAX_ATTEMPTS) return { ...job, state: 'dead', at: tick, failures };
  return { ...job, state: 'waiting', at: tick + backoff(job.attempt), failures };
}

/** Knock over a running job, as a crashed worker would. */
export function breakJob(queue: Queue, id: number): Queue {
  return {
    ...queue,
    jobs: queue.jobs.map((j) => (j.id === id && j.state === 'running' ? failed(j, queue.tick) : j)),
  };
}

export function tick(queue: Queue): Queue {
  const now = queue.tick + 1;
  const jobs = queue.jobs.map((job): Job => {
    if (job.state === 'waiting' && job.at <= now) return { ...job, state: 'queued', lane: -1 };
    if (job.state !== 'running') return job;
    const progress = job.progress + 1;
    if (job.failures > 0 && progress === WORK - 1) return failed({ ...job, progress }, now);
    if (progress >= WORK) return { ...job, progress, state: 'done', at: now };
    return { ...job, progress };
  });

  const busy = new Set(jobs.filter((j) => j.state === 'running').map((j) => j.lane));
  // Oldest first, so a retried job is not pushed behind work that arrived after it.
  for (const job of jobs.filter((j) => j.state === 'queued').sort((a, b) => a.id - b.id)) {
    const lane = Array.from({ length: LANES }, (_, i) => i).find((i) => !busy.has(i));
    if (lane === undefined) break;
    busy.add(lane);
    const i = jobs.indexOf(job);
    jobs[i] = { ...job, state: 'running', lane, attempt: job.attempt + 1, progress: 0 };
  }
  return { ...queue, tick: now, jobs };
}

/** Drops jobs that finished long enough ago to have left the picture. */
export function prune(queue: Queue, keep = 3): Queue {
  return {
    ...queue,
    jobs: queue.jobs.filter(
      (j) => (j.state !== 'done' && j.state !== 'dead') || queue.tick - j.at < keep,
    ),
  };
}
