// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import type { ProjectId } from './content.ts';
import { minis, type Frame, type Player } from './minis/index.ts';
import { createPatcher } from './minis/scene.ts';
import { setUpPreviews } from './preview.ts';

interface Stage {
  root: HTMLElement;
  player: Player;
  frame: Frame;
  visible: boolean;
  busy: boolean;
  /** Leave the drawing alone until this time: the visitor has just used it. */
  heldUntil: number;
  timer: number;
  draw(): void;
}

const live = document.getElementById('live')!;
const motionButton = document.getElementById('motion') as HTMLButtonElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const stages = [...document.querySelectorAll<HTMLElement>('[data-mini]')].map(setUpStage);
let playing = !calm.matches;
let current = 0;
let stepsLeft = stages[0]?.player.turn ?? 0;
let beatTimer = 0;

function setUpStage(root: HTMLElement): Stage {
  const player = minis[root.dataset.mini as ProjectId];
  const box = root.querySelector<HTMLElement>('.stage')!;
  const svg = box.querySelector('svg')!;
  const patch = createPatcher(svg);
  svg.removeAttribute('viewBox');

  const stage: Stage = {
    root,
    player,
    frame: player.start(),
    visible: false,
    busy: false,
    heldUntil: 0,
    timer: 0,
    draw: () => patch(stage.frame.draw(box.clientWidth, box.clientHeight)),
  };

  // While a field is being resized the drawing follows it exactly, without easing.
  let settle = 0;
  new ResizeObserver(() => {
    root.classList.add('resizing');
    stage.draw();
    clearTimeout(settle);
    settle = window.setTimeout(() => root.classList.remove('resizing'), 120);
  }).observe(box);

  const input = root.querySelector('input');
  input?.addEventListener('focus', () => input.select());
  const act = (action: string, announce = true) => {
    if (stage.busy) clearTimeout(stage.timer);
    stage.heldUntil = Date.now() + 5000;
    const inside = root.contains(document.activeElement);
    show(stage, stage.frame.act(action, input?.value ?? ''), announce);
    // A mark that was just fixed is gone; keep a keyboard visitor in the same field.
    if (inside && !root.contains(document.activeElement)) root.querySelector<HTMLElement>('.controls button')?.focus();
  };
  // A slider already speaks its own value, so its changes are not announced twice.
  if (input?.type === 'range') input.addEventListener('input', () => act('tilt', false));
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    act((e.submitter as HTMLElement | null)?.dataset.act ?? '');
  });
  root.addEventListener('click', (e) => {
    const target = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (target && !target.closest('form')) act(target.dataset.act!);
  });
  root.addEventListener('keydown', (e) => {
    const target = (e.target as Element).closest<SVGElement>('g[data-act]');
    if (target && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      act(target.dataset.act!);
    }
  });
  root.addEventListener('pointerenter', () => {
    current = stages.indexOf(stage);
    stepsLeft = player.turn;
  });
  return stage;
}

function show(stage: Stage, frame: Frame, byVisitor: boolean): void {
  stage.frame = frame;
  stage.draw();
  stage.root.querySelector('.say')!.textContent = frame.say;
  const step = frame.after();
  stage.busy = step !== null;
  if (step) {
    stage.timer = window.setTimeout(() => show(stage, step.next, byVisitor), step.wait);
    return;
  }
  // Only what the visitor started is announced; the self-running demo stays quiet.
  if (byVisitor) live.textContent = frame.say;
  if (stages[current] === stage) nextBeat(stage.player.rest);
}

function nextBeat(wait: number): void {
  clearTimeout(beatTimer);
  beatTimer = window.setTimeout(beat, wait);
}

/** One field moves at a time, so the poster reads left to right and never swarms. */
function beat(): void {
  if (!playing || document.hidden || !stages.some((s) => s.visible)) return;
  if (stepsLeft <= 0 || !stages[current]!.visible) {
    const hovered = stages.findIndex((s) => s.visible && s.root.matches(':hover'));
    do current = (current + 1) % stages.length;
    while (!stages[current]!.visible);
    if (hovered >= 0) current = hovered;
    stepsLeft = stages[current]!.player.turn;
  }
  const stage = stages[current]!;
  const inUse =
    stage.busy ||
    Date.now() < stage.heldUntil ||
    stage.root.matches(':has([data-act]:hover, input:focus, :focus-visible)');
  if (inUse) return nextBeat(500);
  stepsLeft--;
  show(stage, stage.frame.auto(), false);
  const input = stage.root.querySelector('input');
  if (input && stage.frame.value !== undefined) input.value = stage.frame.value;
}

const seen = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const stage = stages.find((s) => s.root === e.target);
      if (stage) stage.visible = e.isIntersecting;
    }
    nextBeat(1800);
  },
  { threshold: 0.5 },
);
for (const s of stages) seen.observe(s.root);
document.addEventListener('visibilitychange', () => nextBeat(600));

function setPlaying(on: boolean): void {
  playing = on;
  motionButton.textContent = on ? 'Pause motion' : 'Play motion';
  if (on) nextBeat(200);
}
motionButton.removeAttribute('aria-pressed');
motionButton.addEventListener('click', () => setPlaying(!playing));
calm.addEventListener('change', () => setPlaying(!calm.matches));
setPlaying(playing);

const copyButton = document.getElementById('copy');
copyButton?.addEventListener('click', async () => {
  const idle = 'Copy email address';
  let result = 'Copied';
  try {
    await navigator.clipboard.writeText(copyButton.dataset.copy!);
  } catch {
    // Clipboard access can be refused; select the address so a normal copy works.
    getSelection()?.selectAllChildren(document.querySelector('.mail')!);
    result = 'Selected, now press copy';
  }
  copyButton.textContent = result;
  live.textContent = result;
  setTimeout(() => (copyButton.textContent = idle), 2500);
});

setUpPreviews();
