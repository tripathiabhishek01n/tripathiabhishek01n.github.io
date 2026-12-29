// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// Two copies of a card stack that can be edited apart and merged in any order.
// Every field is a last-writer-wins register stamped with a Lamport clock, so a
// move made in one copy and a tick made in the other both survive on the same card.

export interface Register<T> {
  value: T;
  at: number;
  by: string;
}

export interface Card {
  title: string;
  pos: Register<number>;
  done: Register<boolean>;
}

export interface Replica {
  id: string;
  clock: number;
  cards: Readonly<Record<string, Card>>;
}

export function newer<T>(a: Register<T>, b: Register<T>): Register<T> {
  if (a.at !== b.at) return a.at > b.at ? a : b;
  return a.by >= b.by ? a : b;
}

export function createReplica(id: string, titles: readonly string[]): Replica {
  const cards: Record<string, Card> = {};
  titles.forEach((title, i) => {
    cards[`c${i}`] = {
      title,
      pos: { value: i, at: 0, by: '' },
      done: { value: false, at: 0, by: '' },
    };
  });
  return { id, clock: 0, cards };
}

export function order(replica: Replica): string[] {
  return Object.keys(replica.cards).sort((a, b) => {
    const gap = replica.cards[a]!.pos.value - replica.cards[b]!.pos.value;
    return gap !== 0 ? gap : a < b ? -1 : 1;
  });
}

function edit(replica: Replica, card: string, change: (c: Card, at: number) => Card): Replica {
  const current = replica.cards[card];
  if (!current) return replica;
  const clock = replica.clock + 1;
  return { ...replica, clock, cards: { ...replica.cards, [card]: change(current, clock) } };
}

export function moveToTop(replica: Replica, card: string): Replica {
  const top = Math.min(...Object.values(replica.cards).map((c) => c.pos.value));
  return edit(replica, card, (c, at) => ({ ...c, pos: { value: top - 1, at, by: replica.id } }));
}

export function toggleDone(replica: Replica, card: string): Replica {
  return edit(replica, card, (c, at) => ({
    ...c,
    done: { value: !c.done.value, at, by: replica.id },
  }));
}

export function merge(into: Replica, from: Replica): Replica {
  const cards: Record<string, Card> = { ...into.cards };
  for (const [id, theirs] of Object.entries(from.cards)) {
    const ours = cards[id];
    cards[id] = ours
      ? { ...ours, pos: newer(ours.pos, theirs.pos), done: newer(ours.done, theirs.done) }
      : theirs;
  }
  return { id: into.id, clock: Math.max(into.clock, from.clock), cards };
}

export function sameView(a: Replica, b: Replica): boolean {
  const view = (r: Replica) => order(r).map((id) => `${id}:${r.cards[id]!.done.value}`).join();
  return view(a) === view(b);
}
