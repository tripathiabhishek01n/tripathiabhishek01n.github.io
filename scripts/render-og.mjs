// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// Draws public/og.png (1200 x 630) from the same type, colours and drawings as the page.
// Needs Chrome or Edge. Set CHROME to its path if it is not in a usual place.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runnerImport } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chrome) throw new Error('No Chrome or Edge found. Set CHROME to its path.');

const { module } = await runnerImport(join(root, 'src/minis/index.ts'));
const font = (file) => pathToFileURL(join(root, 'node_modules/@fontsource-variable', file)).href;
const fields = [
  ['Abhi', 'syncline', '#f0432a', '#15130f', '60.5%'],
  ['shek', 'pagewise', '#2346ff', '#fff', '52.3%'],
  ['Trip', 'relayq', '#ffc917', '#15130f', '64.6%'],
  ['athi', 'citewell', '#ff8fb8', '#15130f', '65.8%'],
];

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;src:url("${font('anybody/files/anybody-latin-wdth-normal.woff2')}");font-weight:100 900;font-stretch:50% 150%}
@font-face{font-family:B;src:url("${font('instrument-sans/files/instrument-sans-latin-wght-normal.woff2')}");font-weight:400 700}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;display:grid;grid-template:156px 1fr/repeat(4,1fr);background:#fff;color:#15130f;font-family:B}
p{font:800 34px/1.1 A;font-stretch:118%;padding:22px 0 0 20px}
main{grid-column:2/-1;background:#14c38e;display:grid;grid-template-columns:230px 1fr;align-items:center}
main svg{height:148px;padding:0}
div{overflow:hidden;display:grid;grid-template-rows:192px 46px 236px}
b{font:900 180px/1 A;text-align:center;white-space:nowrap;padding-top:4px}
i{font:850 30px/40px A;padding-left:18px}
svg{width:100%;height:226px;padding:0 18px;fill:currentColor}
</style><p>Full-stack developer</p><main><i>tiltpage</i><svg viewBox="0 0 560 180">${module.minis.tiltpage.still}</svg></main>${fields
  .map(
    ([part, id, bg, fg, stretch]) =>
      `<div style="background:${bg};color:${fg}"><b style="font-stretch:${stretch}">${part}</b><i>${id}</i><svg viewBox="0 0 330 340">${module.minis[id].still}</svg></div>`,
  )
  .join('')}`;

const work = mkdtempSync(join(tmpdir(), 'og-'));
const page = join(work, 'og.html');
const out = join(root, 'public/og.png');
writeFileSync(page, html);
spawnSync(
  chrome,
  ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(work, 'profile')}`,
    '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=2000', `--screenshot=${out}`, pathToFileURL(page).href],
  { stdio: 'ignore', timeout: 60_000 },
);
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(existsSync(out) ? `Wrote ${out}` : 'Chrome did not write the image');
