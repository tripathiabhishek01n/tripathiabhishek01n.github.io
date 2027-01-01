// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// Everything personal or project-specific on the page lives in this file.

export type ProjectId = 'tiltpage' | 'syncline' | 'pagewise' | 'relayq' | 'citewell';

export interface Project {
  id: ProjectId;
  /** Two or three words under the name on the poster. */
  short: string;
  what: string;
  hardTitle: string;
  hard: string;
  stack: readonly string[];
  live: string;
  source: string;
  shot: string;
  shotAlt: string;
}

export interface Person {
  name: string;
  role: string;
  intro: string;
  site: string;
  github: string;
  handle: string;
  // Optional. Fill one in and it appears in the contact section; leave it empty and it does not.
  email?: string;
  linkedin?: string;
  cv?: string;
  location?: string;
}

export const person: Person = {
  name: 'Abhishek Tripathi',
  role: 'Full-stack developer',
  intro:
    'I build websites and fix their bugs, down to the database. All five projects run here, so press things.',
  site: 'https://tripathiabhishek01n.github.io/',
  github: 'https://github.com/tripathiabhishek01n',
  handle: 'tripathiabhishek01n',
  email: 'tripathiabhishek01n@gmail.com',
  linkedin: '',
  cv: '',
  location: '',
};

const links = (id: ProjectId) => ({
  id,
  live: `${person.site}${id}/`,
  source: `${person.github}/${id}`,
  shot: `/shots/${id}.png`,
});

export const projects: readonly Project[] = [
  {
    ...links('tiltpage'),
    short: 'Websites, flat and in 3D',
    what: 'A visual website builder. Lay a page out flat, then tilt it into separate 3D layers to see what sits on top of what. Bugs are marked on the element that causes them, with a one-click fix, and the result exports as clean HTML and CSS.',
    hardTitle: 'One page, seen two ways',
    hard: 'The flat canvas, the 3D layers and the exported files must never disagree about the page. The bug checker has the same duty: it has to name the exact element at fault, and its fix must hold in every view.',
    stack: ['TypeScript', 'React', 'Three.js', 'Node.js', 'SQLite'],
    shotAlt: 'The tiltpage builder with a sample web page tilted into 3D layers',
  },
  {
    ...links('syncline'),
    short: 'Offline edits that merge',
    what: 'A shared planning board that keeps working without a connection. Go offline, move cards, edit text, come back, and every copy ends up the same.',
    hardTitle: 'Two people change the same card while apart',
    hard: 'A server that takes the last save would throw one edit away. I wrote the conflict-free data types by hand, so changes can arrive late, twice or out of order and every copy still settles on the same board.',
    stack: ['TypeScript', 'React', 'Hand-written CRDT', 'WebSocket', 'Node.js'],
    shotAlt: 'The syncline board open with sample cards in several columns',
  },
  {
    ...links('pagewise'),
    short: 'SQL from scratch',
    what: 'A SQL database engine with nothing borrowed underneath: parser, planner, B+ tree storage and an explainer that draws how each query runs.',
    hardTitle: 'Finding one row without reading them all',
    hard: 'Rows live on fixed-size pages in a B+ tree that has to stay balanced through every insert and split. The planner then has to choose between walking that tree and scanning the table, and show why it chose.',
    stack: ['TypeScript', 'React', 'B+ tree', 'SQL parser', 'Query planner'],
    shotAlt: 'The pagewise editor with a SQL query, its results and a drawn query plan',
  },
  {
    ...links('relayq'),
    short: 'Jobs that survive failure',
    what: 'A background job queue with an HTTP API and a live dashboard. Work that fails is retried with growing pauses, and work that keeps failing is set aside to inspect.',
    hardTitle: 'A worker dies halfway through a job',
    hard: 'The job must not vanish, and it must not stay locked forever. Each worker holds a lease that expires, so an abandoned job goes back in line, and a late answer from the old worker is refused.',
    stack: ['TypeScript', 'Node.js', 'SQLite', 'React', 'HTTP API'],
    shotAlt: 'The relayq dashboard with queues, running jobs and a list of failures',
  },
  {
    ...links('citewell'),
    short: 'Answers with the source',
    what: 'Ask a question about a set of documents and get an answer that points at the exact sentences it came from.',
    hardTitle: 'An answer you cannot check is worth little',
    hard: 'I wrote both a keyword index and a vector index, combine their rankings, and measured each one on a labelled question set. Every citation keeps its position in the original text, so it opens on the sentence itself.',
    stack: ['TypeScript', 'React', 'BM25', 'Vector search', 'Node.js', 'SQLite'],
    shotAlt: 'The citewell reader with a question, its answer and a highlighted passage',
  },
];

export const practice: readonly { title: string; text: string }[] = [
  {
    title: 'The core has no screen',
    text: 'In every repository the difficult logic is plain TypeScript with no interface code in it. The live demo in your browser runs that same code.',
  },
  {
    title: 'Tests try to break it',
    text: 'Alongside ordinary unit tests there are randomised ones with a fixed seed, so a failure found once can be found again.',
  },
  {
    title: 'Nothing ships red',
    text: 'GitHub Actions runs the type check, the tests and the build on every pull request and every push to main. A site only deploys if all three pass.',
  },
  {
    title: 'The limits are written down',
    text: 'Each README has a section on trade-offs: what I chose, what it costs, and what the project does not do.',
  },
];
