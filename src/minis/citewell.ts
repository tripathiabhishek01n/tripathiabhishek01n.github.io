// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { answer, sentences } from '../core/search.ts';
import { rect, text, type Mini, type Shape } from './scene.ts';
import { textWidth } from './widths.ts';

interface State {
  /** Matching sentence, or -1. */
  hit: number;
  /** 0 reading, 1 sentence marked, 2 sentence pulled out. */
  stage: 0 | 1 | 2;
  step: number;
  say: string;
}

export const page =
  'Water the fern every Sunday evening. The cat eats at seven and will remind you. ' +
  'Keep the spare key under the blue pot. Bins go out on Monday night. ' +
  'The heating clicks when it starts, which is normal.';

export const questions = [
  'Where is the spare key?',
  'When do I water the fern?',
  'Why does the heating click?',
  'What time does the cat eat?',
  'When do the bins go out?',
];

const INK = '#15130f';
const PINK = '#ff8fb8';
const list = sentences(page);

interface Word {
  text: string;
  sentence: number;
  x: number;
  line: number;
  width: number;
}

function wrap(source: string, size: number, width: number, heavy: boolean, sentenceOf: (at: number) => number): { words: Word[]; lines: number } {
  const space = textWidth(' ', size, heavy);
  const words: Word[] = [];
  let x = 0;
  let line = 0;
  for (const match of source.matchAll(/\S+/g)) {
    const w = textWidth(match[0], size, heavy);
    if (x > 0 && x + w > width) {
      x = 0;
      line++;
    }
    words.push({ text: match[0], sentence: sentenceOf(match.index), x, line, width: w });
    x += w + space;
  }
  return { words, lines: line + 1 };
}

const longest = list.reduce((a, b) => (b.text.length > a.text.length ? b : a)).text;

function ask(s: State, question: string): State {
  if (question.trim() === '') return { ...s, say: 'Type a question about the page.' };
  return { ...s, hit: answer(list, question), stage: 0, say: 'Reading the page.' };
}

export const citewell: Mini<State> = {
  start: { hit: 2, stage: 2, step: 0, say: 'Quoted word for word from the page.' },
  size: [330, 340],

  scene(s, w, h) {
    const pad = 14;
    const fit = (size: number) => {
      const body = wrap(page, size, w - pad * 2, false, (at) => list.findIndex((x) => at < x.end));
      const lead = size * 1.36;
      const paper = 34 + body.lines * lead + 12;
      const quoteLines = wrap(longest, size + 3, w - 16, true, () => 0).lines;
      return { size, body, lead, paper, total: paper + 14 + quoteLines * (size + 3) * 1.2 };
    };
    let sheet = fit(28);
    for (let size = 27; size >= 14 && sheet.total > h; size--) sheet = fit(size);
    const { size, body, lead, paper } = sheet;
    const at = (word: Word) => ({ x: pad + word.x, y: 34 + (word.line + 0.78) * lead });

    const marked = s.stage > 0 && s.hit >= 0;
    let marks = '';
    let copy = '';
    for (let line = 0; line < body.lines; line++) {
      const words = body.words.filter((o) => o.line === line);
      const hits = marked ? words.filter((o) => o.sentence === s.hit) : [];
      if (hits.length > 0) {
        const x1 = at(hits[0]!).x - 4;
        const x2 = at(hits.at(-1)!).x + hits.at(-1)!.width + 4;
        marks += rect(x1, 34 + line * lead, x2 - x1, lead + 0.5, INK);
      }
      for (const o of words) {
        const p = at(o);
        copy += text(p.x, p.y, size, o.text, `font-weight="500" fill="${marked && o.sentence === s.hit ? PINK : INK}"`);
      }
    }

    const shapes: Shape[] = [
      { key: 'paper', x: 0, y: 0, svg: rect(0, 0, w, paper, '#fff') + text(pad, 23, 15, 'Notes for the house-sitter', 'font-weight="700"') },
      { key: `marks${s.hit}${marked}`, x: 0, y: 0, cls: 'appear', svg: marks },
      { key: 'copy', x: 0, y: 0, svg: copy },
    ];
    if (s.stage === 2 && s.hit >= 0) {
      const origins = body.words.filter((o) => o.sentence === s.hit);
      const big = size + 3;
      const quote = wrap(list[s.hit]!.text, big, w - 16, true, () => s.hit);
      shapes.push({ key: `bar${s.hit}`, x: 0, y: paper + 14, cls: 'appear', svg: rect(0, 0, 5, quote.lines * big * 1.2, INK) });
      quote.words.forEach((o, i) => {
        shapes.push({
          key: `q${s.hit}-${i}`,
          x: 16 + o.x,
          y: paper + 14 + (o.line + 0.82) * big * 1.2,
          from: at(origins[i]!),
          svg: text(0, 0, big, o.text, 'font-weight="700"'),
        });
      });
    }
    return shapes;
  },

  say: (s) => s.say,

  act: (s, action, input) => (action === 'ask' ? ask(s, input) : s),

  after(s) {
    if (s.stage === 2) return null;
    if (s.hit < 0) return { wait: 500, next: { ...s, stage: 2, say: 'Nothing on this page answers that, so there is no quote.' } };
    if (s.stage === 0) return { wait: 500, next: { ...s, stage: 1, say: 'Best sentence found.' } };
    return { wait: 600, next: { ...s, stage: 2, say: 'Quoted word for word from the page.' } };
  },

  auto(s) {
    const step = s.step + 1;
    return ask({ ...s, step }, currentQuestion(step));
  },

  turn: 1,
  rest: 2600,
};

/** The question the self-running demo is on, so the page can show it in the box. */
export const currentQuestion = (step: number) => questions[step % questions.length]!;
