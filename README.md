# tripathiabhishek01n.github.io

My portfolio: one page that shows five projects and lets you try each of them.

Live at https://tripathiabhishek01n.github.io/

![The first screen: my name set across four colour fields with a fifth above it, each with a small working drawing](docs/screenshot.png)

## What is interesting here

- **The name is set by its width axis.** Four letters fill each of four colour fields. When a field grows, its letters widen by changing the font's `wdth` value, not by scaling, and no script is involved. The values come from measured glyph widths and share one unit with the grid, so they hold at any screen size. See the poster part of [src/styles.css](src/styles.css).
- **Each field holds a real mechanism.** The drawings run small, pure implementations: [a page checker that measures contrast and overflow](src/core/inspect.ts), [a mergeable card stack](src/core/merge.ts), [a B+ tree](src/core/bptree.ts), [a retrying job queue](src/core/queue.ts) and [BM25 sentence search](src/core/search.ts). They are teaching-size versions written for this page, not the code of the projects themselves.
- **One drawing format for build and browser.** A state becomes a flat list of keyed shapes. The build turns the list into SVG text; the browser patches the same list into live nodes and lets CSS move them. The page that tilts into layers is the same list with a CSS matrix on each shape, so it needs no 3D library. See [src/minis/scene.ts](src/minis/scene.ts).
- **React stays at build time.** [src/page.tsx](src/page.tsx) is rendered into the HTML by a small Vite plugin in [vite.config.ts](vite.config.ts). The page reads fully with JavaScript off, and a test fails if React or more than 30 kB of script reaches the browser.
- **Demos load on request.** [src/preview.ts](src/preview.ts) checks that a demo answers before it opens the frame, because a frame reports success even for an error page.

```mermaid
flowchart LR
  content[src/content.ts] --> page[src/page.tsx]
  core[src/core: pure logic] --> minis[src/minis: state to shapes]
  minis --> page
  page -- build --> html[index.html and 404.html]
  minis --> client[src/client.ts]
  client -- brings to life --> html
```

## Run it

Needs Node 24.

```
npm ci
npm run dev        # http://localhost:4150
npm test
npm run typecheck
npm run build      # writes dist/
npm run og         # redraws public/og.png, needs Chrome or Edge
```

To change text, links or contact details, edit [src/content.ts](src/content.ts). LinkedIn, CV and location appear on the page once they are filled in. Project screenshots are `public/shots/<project>.png` at 1440 by 900.

## Tests

The logic behind each drawing has unit tests and randomised tests with fixed seeds: tree invariants after every kind of split, merge order never mattering, no lane holding two jobs, every flagged page bug gone after its fix. Other tests build the site and check the finished HTML: content, links, unique ids, image sizes and script weight.

## Trade-offs and limits

- The poster relies on `:has()`, `subgrid` and size container queries. Older browsers get the content without the resizing.
- Animating a width axis repaints the letters on each frame. That is why it only happens on wide screens, where four fields sit side by side.
- Text in the drawings wraps using a stored table of character widths, so the build and browser agree. A different font needs a new table.
- The live previews need the five project sites to be deployed. If one does not answer, the page says so and keeps the direct link.

## Author

Built by [Abhishek Tripathi](https://tripathiabhishek01n.github.io/).
