// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build, type Rolldown } from 'vite';
import { beforeAll, expect, test } from 'vitest';
import { person, practice, projects } from '../src/content.ts';
import { Contact } from '../src/page.tsx';

let files: Rolldown.RolldownOutput['output'];
const html = (name: string) => {
  const found = files.find((f) => f.fileName === name);
  if (found?.type !== 'asset') throw new Error(`${name} was not built`);
  return String(found.source);
};
const text = (markup: string) => markup.replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

beforeAll(async () => {
  const result = await build({ logLevel: 'silent', build: { write: false } });
  files = (result as Rolldown.RolldownOutput).output;
});

test('the front page carries all of its content without JavaScript', () => {
  const page = text(html('index.html'));
  expect(page).not.toMatch(/<!--(home|jsonld)-->/);
  expect(page).toContain(`>${person.name}</span>`);
  expect(page).toContain(person.intro);
  for (const p of projects) {
    for (const part of [p.what, p.hardTitle, p.hard, p.shot, `href="${p.live}"`, `href="${p.source}"`]) expect(page).toContain(part);
  }
  for (const x of practice) expect(page).toContain(x.text);
  expect(page.match(/<svg[^>]*><g /g)).toHaveLength(5);
});

test('the email comes first in the contact section and GitHub second', () => {
  const contact = html('index.html').split('class="contact"')[1]!;
  const mail = contact.indexOf(`href="mailto:${person.email}"`);
  const github = contact.indexOf(`href="${person.github}"`);
  expect(mail).toBeGreaterThan(0);
  expect(github).toBeGreaterThan(mail);
  expect(contact).toContain(`data-copy="${person.email}"`);
});

test('empty contact fields render nothing, filled ones render links', () => {
  const show = (extra: object) => renderToStaticMarkup(createElement(Contact, { who: { ...person, ...extra } }));
  expect(show({})).not.toMatch(/LinkedIn|>CV</);
  expect(show({ linkedin: 'https://example.com/in', cv: '/cv.pdf', location: 'Somewhere' })).toMatch(/LinkedIn.*>CV<.*Somewhere/);
  const without = show({ email: '' });
  expect(without).not.toMatch(/mailto|copy/i);
  expect(without).toContain(person.github);
});

test('structured data describes the person', () => {
  const json = html('index.html').match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!;
  expect(JSON.parse(json)).toMatchObject({ '@type': 'Person', name: person.name, email: person.email, sameAs: [person.github] });
});

test('the 404 page is complete, script-free and not indexed', () => {
  const page = html('404.html');
  expect(page).toContain('noindex');
  expect(page).toContain('Page not found');
  expect(page).not.toContain('<script');
  for (const p of projects) expect(page).toContain(`href="${p.live}"`);
});

test('images reserve their space, in-page links resolve and ids are unique', () => {
  const page = html('index.html');
  for (const img of page.match(/<img[^>]*>/g)!) expect(img).toMatch(/width="1440" height="900"/);
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [, target] of page.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(target);
});

test('the browser gets a small script with no React in it, and no third-party files', () => {
  const chunks = files.filter((f) => f.type === 'chunk');
  const size = chunks.reduce((n, c) => n + c.code.length, 0);
  expect(size).toBeLessThan(30_000);
  expect(chunks.every((c) => !Object.keys(c.modules).some((m) => m.includes('react')))).toBe(true);
  const loaded = [...html('index.html').matchAll(/<(?:script|link rel="(?:preload|stylesheet|icon)")[^>]*(?:src|href)="([^"]+)"/g)];
  expect(loaded.length).toBeGreaterThan(3);
  for (const [, url] of loaded) expect(url).toMatch(/^\//);
});
