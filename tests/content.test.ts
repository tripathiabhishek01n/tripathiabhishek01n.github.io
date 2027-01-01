// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { person, projects } from '../src/content.ts';

const file = (path: string) => readFileSync(new URL(`../public${path}`, import.meta.url));
const pngSize = (png: Buffer) => {
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

test('there are five projects, tiltpage first, with distinct ids', () => {
  expect(projects.map((p) => p.id)).toEqual(['tiltpage', 'syncline', 'pagewise', 'relayq', 'citewell']);
});

test.each(projects)('$id has working-format links, a full-size shot and complete text', (p) => {
  expect(p.live).toBe(`https://tripathiabhishek01n.github.io/${p.id}/`);
  expect(p.source).toBe(`https://github.com/tripathiabhishek01n/${p.id}`);
  expect(pngSize(file(p.shot))).toEqual([1440, 900]);
  for (const text of [p.short, p.what, p.hardTitle, p.hard, p.shotAlt]) expect(text.trim().length).toBeGreaterThan(5);
  expect(p.stack.length).toBeGreaterThan(2);
  expect(file('/sitemap.xml').toString()).toContain(`<loc>${p.live}</loc>`);
});

test('contact details are well formed, and unknown ones stay empty', () => {
  expect(person.email).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]+$/);
  expect(new URL(person.github).pathname).toBe(`/${person.handle}`);
  expect([person.linkedin, person.cv, person.location]).toEqual(['', '', '']);
});

test('the share image is 1200 by 630', () => {
  expect(pngSize(file('/og.png'))).toEqual([1200, 630]);
});
