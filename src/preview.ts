// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// Click-to-load demos. Nothing is requested from the four projects until asked.

const SLOW = 12_000;

export function setUpPreviews(): void {
  for (const figure of document.querySelectorAll<HTMLElement>('.preview')) {
    const button = figure.querySelector<HTMLButtonElement>('.load')!;
    button.addEventListener('click', () => void toggle(figure, button));
  }
}

async function toggle(figure: HTMLElement, button: HTMLButtonElement): Promise<void> {
  const { live, name } = figure.dataset as { live: string; name: string };
  const frame = figure.querySelector('.frame')!;
  const status = figure.querySelector('[role=status]')!;

  if (figure.classList.contains('running')) {
    frame.querySelector('iframe')?.remove();
    figure.classList.remove('running');
    button.textContent = `Run ${name} here`;
    status.textContent = 'Closed.';
    return;
  }

  button.disabled = true;
  button.textContent = `Loading ${name}`;
  status.textContent = 'Fetching the live demo.';
  try {
    // An iframe reports success even for an error page, so ask for the page first.
    const reply = await fetch(live, { signal: AbortSignal.timeout(SLOW) });
    if (!reply.ok) throw new Error(String(reply.status));
    const iframe = document.createElement('iframe');
    iframe.title = `${name}, live demo`;
    iframe.src = live;
    const loaded = new Promise<void>((done, fail) => {
      iframe.onload = () => done();
      setTimeout(() => fail(new Error('slow')), SLOW);
    });
    frame.append(iframe);
    await loaded;
    figure.classList.add('running');
    button.textContent = `Close ${name}`;
    status.textContent = 'This is the real demo, running in your browser.';
    iframe.focus();
  } catch {
    frame.querySelector('iframe')?.remove();
    button.textContent = `Try ${name} again`;
    status.textContent = 'The demo did not load in this frame.';
  } finally {
    button.disabled = false;
  }
}
