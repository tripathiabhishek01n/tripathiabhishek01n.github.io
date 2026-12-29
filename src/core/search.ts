// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// BM25 over the sentences of one page. The answer is always a slice of the page
// itself, so a quote cannot drift from its source.

export interface Sentence {
  start: number;
  end: number;
  text: string;
}

const STOP = new Set(
  'a an and are at be by do does for how i in is it of on or that the there to what when where which who why with you'.split(' '),
);

export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => !STOP.has(w))
    .map((w) => (w.length > 3 ? w.replace(/(ing|es|ed|s)$/, '') : w));
}

export function sentences(page: string): Sentence[] {
  return [...page.matchAll(/[^\s.!?][^.!?]*[.!?]/g)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
    text: m[0],
  }));
}

/** Index of the best sentence for the question, or -1 when no word matches. */
export function answer(list: readonly Sentence[], question: string): number {
  const docs = list.map((s) => terms(s.text));
  const mean = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
  const query = new Set(terms(question));
  let best = -1;
  let bestScore = 0;
  docs.forEach((doc, i) => {
    let score = 0;
    for (const term of query) {
      const tf = doc.filter((t) => t === term).length;
      if (tf === 0) continue;
      const df = docs.filter((d) => d.includes(term)).length;
      const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
      score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * doc.length) / mean));
    }
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}
