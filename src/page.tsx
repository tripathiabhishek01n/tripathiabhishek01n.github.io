// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// The page is written in React but rendered once, at build time. No React reaches
// the browser: src/client.ts adds the moving parts to the finished HTML.
import { renderToStaticMarkup } from 'react-dom/server';
import { person, practice, projects, type Person, type Project, type ProjectId } from './content.ts';
import { minis } from './minis/index.ts';
import { questions } from './minis/citewell.ts';

/** Four letters to a colour. The fifth project has the wide field above the name. */
const nameParts = [['Abhi', 'syncline'], ['shek', 'pagewise'], ['Trip', 'relayq'], ['athi', 'citewell']] as const;
const [lead, ...columns] = projects;

const controls: Record<ProjectId, React.ReactNode> = {
  tiltpage: (
    <>
      <label>Tilt <input type="range" min={0} max={100} step={5} defaultValue={100} /></label>
      <button type="button" data-act="spoil">Break</button>
      <button type="button" data-act="fix">Fix</button>
    </>
  ),
  syncline: (
    <button type="button" data-act="merge">Merge the copies</button>
  ),
  pagewise: (
    <form>
      <input name="q" inputMode="numeric" defaultValue="54" maxLength={2} autoComplete="off" aria-label="Key, 0 to 99" className="short" />
      <button data-act="find">Find</button>
      <button data-act="insert">Insert</button>
    </form>
  ),
  relayq: (
    <>
      <button type="button" data-act="add">Add a job</button>
      <button type="button" data-act="break">Break one</button>
    </>
  ),
  citewell: (
    <form>
      <input name="q" defaultValue={questions[0]} maxLength={80} autoComplete="off" aria-label="Question about the page" />
      <button data-act="ask">Ask</button>
    </form>
  ),
};

const drawings: Record<ProjectId, string> = {
  tiltpage: 'A small web page tilted so its parts separate into layers, with a red mark on a broken one',
  syncline: 'Two copies of a stack of four cards, edited separately and then merged',
  pagewise: 'A small B+ tree with the path from the root to a leaf lit up',
  relayq: 'Numbered jobs moving down three lanes, with failed ones waiting to retry',
  citewell: 'A page of notes with one sentence marked and quoted below',
};

function Field({ project }: { project: Project }) {
  const { id } = project;
  const mini = minis[id];
  return (
    <section className={`field ${id}`} data-mini={id} aria-labelledby={`f-${id}`}>
      <header>
        <h2 id={`f-${id}`}><a href={`#${id}`}>{id}</a></h2>
        <p>{project.short}</p>
      </header>
      <div className="stage">
        <svg
          viewBox={`0 0 ${mini.size.join(' ')}`}
          role={id === 'syncline' || id === 'tiltpage' ? 'group' : 'img'}
          aria-label={drawings[id]}
          dangerouslySetInnerHTML={{ __html: mini.still }}
        />
      </div>
      <p className="say" aria-hidden="true">{mini.start().say}</p>
      <div className="controls">{controls[id]}</div>
    </section>
  );
}

function Preview({ project }: { project: Project }) {
  const { id, live, shot, shotAlt } = project;
  return (
    <figure className="preview" data-live={live} data-name={id}>
      <div className="frame">
        <img src={shot} width={1440} height={900} alt={shotAlt} loading="lazy" decoding="async" />
        <button type="button" className="load">Run {id} here</button>
      </div>
      <figcaption>
        <span role="status">A picture for now. The real demo loads only if you ask.</span>{' '}
        <a href={live}>Open it in its own page</a>
      </figcaption>
    </figure>
  );
}

const What = ({ p }: { p: Project }) => <p className="what">{p.what}</p>;

const Hard = ({ p }: { p: Project }) => (
  <div className="hard">
    <h3>{p.hardTitle}</h3>
    <p>{p.hard}</p>
  </div>
);

const Stack = ({ p }: { p: Project }) => (
  <p className="stack"><b>Built with</b> {p.stack.join(', ')}</p>
);

const Links = ({ p }: { p: Project }) => (
  <p className="links">
    <a className="go" href={p.live}>Open live demo</a>
    <a className="src" href={p.source}>Read the source</a>
  </p>
);

const Title = ({ p }: { p: Project }) => <h2 className="title" id={`t-${p.id}`}><span>{p.id}</span></h2>;

/** Same facts, five different arrangements. The name always comes first in reading order;
    the wide layouts in styles.css move it. */
const arrangements: Record<ProjectId, (p: Project) => React.ReactNode> = {
  tiltpage: (p) => (
    <>
      <Title p={p} />
      <Preview project={p} />
      <div className="side"><What p={p} /><Links p={p} /></div>
      <Hard p={p} />
      <Stack p={p} />
    </>
  ),
  syncline: (p) => (
    <>
      <Title p={p} />
      <Preview project={p} />
      <div className="side"><What p={p} /><Hard p={p} /><Stack p={p} /><Links p={p} /></div>
    </>
  ),
  pagewise: (p) => (
    <>
      <Title p={p} />
      <div className="side"><What p={p} /><Links p={p} /><Hard p={p} /><Stack p={p} /></div>
      <Preview project={p} />
    </>
  ),
  relayq: (p) => (
    <>
      <Title p={p} />
      <div className="side"><What p={p} /><Stack p={p} /><Links p={p} /></div>
      <Preview project={p} />
      <Hard p={p} />
    </>
  ),
  citewell: (p) => (
    <>
      <Title p={p} />
      <div className="hard">
        <h3><mark>{p.hardTitle}</mark></h3>
      </div>
      <div className="side"><What p={p} /><p>{p.hard}</p><Stack p={p} /><Links p={p} /></div>
      <Preview project={p} />
    </>
  ),
};

/** The first contact given is set large: the email when there is one, else GitHub. */
export function Contact({ who }: { who: Person }) {
  const extra = [
    who.email && { href: who.github, text: `GitHub: ${who.handle}` },
    who.linkedin && { href: who.linkedin, text: 'LinkedIn' },
    who.cv && { href: who.cv, text: 'CV' },
  ].filter((x) => !!x);
  return (
    <section className="contact" aria-labelledby="t-contact">
      <h2 id="t-contact">{who.email ? 'Write to me' : 'Find me on GitHub'}</h2>
      {who.email ? (
        <>
          <p><a className="handle mail" href={`mailto:${who.email}`}>{who.email}</a></p>
          <button type="button" id="copy" data-copy={who.email}>Copy email address</button>
        </>
      ) : (
        <p><a className="handle" href={who.github}>{who.handle}</a></p>
      )}
      {extra.length > 0 && <p className="extra">{extra.map((x) => <a key={x.href} href={x.href}>{x.text}</a>)}</p>}
      {who.location && <p>{who.location}</p>}
    </section>
  );
}

function Home() {
  return (
    <>
      <a className="skip" href="#tiltpage">Skip to the projects</a>
      <main>
        <div className="poster">
          <h1>
            <span className="sr">{person.name}</span>
            {nameParts.map(([part, id]) => (
              <span key={part} className={`part ${id}`} aria-hidden="true">{part}</span>
            ))}
          </h1>
          <div className="top">
            <div className="strip">
              <p className="role">{person.role}</p>
              <p className="intro">{person.intro}</p>
              <p className="tools">
                <a href={person.github}>GitHub</a>
                <button type="button" id="motion" aria-pressed="false">Pause motion</button>
              </p>
            </div>
            <Field project={lead!} />
          </div>
          {columns.map((p) => <Field key={p.id} project={p} />)}
        </div>
        <p className="sr" id="live" role="status" />

        {projects.map((p) => (
          <section key={p.id} id={p.id} className={`project ${p.id}`} aria-labelledby={`t-${p.id}`}>
            <div className="inner">{arrangements[p.id](p)}</div>
          </section>
        ))}

        <section className="practice" aria-labelledby="t-practice">
          <h2 id="t-practice">How I work</h2>
          <dl>
            {practice.map((x) => (
              <div key={x.title}><dt>{x.title}</dt><dd>{x.text}</dd></div>
            ))}
          </dl>
        </section>
        <Contact who={person} />
      </main>
      <footer>
        <p>The five colours are the five projects. <a href={`${person.github}/tripathiabhishek01n.github.io`}>Read the source of this page</a></p>
      </footer>
    </>
  );
}

function Missing() {
  return (
    <main className="missing">
      <h1>
        <span className="sr">Page not found (404)</span>
        <span className="digits" aria-hidden="true">
          <span className="syncline">4</span><span className="pagewise">0</span><span className="relayq">4</span><span className="citewell">?</span>
        </span>
      </h1>
      <div className="help">
        <p className="role">There is no page here</p>
        <p>The address may have a typo, or the page may have moved. The five projects are still where they were.</p>
        <p className="links"><a className="go" href="/">Go to the front page</a></p>
        <ul>{projects.map((p) => <li key={p.id}><a href={p.live}>{p.id}</a>: {p.short}</li>)}</ul>
      </div>
    </main>
  );
}

export const renderHome = () => renderToStaticMarkup(<Home />);
export const renderMissing = () => renderToStaticMarkup(<Missing />);

export function personJsonLd(): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    jobTitle: person.role,
    url: person.site,
    sameAs: [person.github, person.linkedin].filter(Boolean),
    ...(person.email ? { email: person.email } : {}),
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
