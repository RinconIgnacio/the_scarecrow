import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { stamp } from '../tools/stamp.mjs';

const root = path.resolve(import.meta.dirname, '..'), { html, css } = stamp(root), map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;

test('a changed script always gets a new address, and the page and the other scripts ask for the same one', () => {
  for (const f of fs.readdirSync(path.join(root, 'src'))) assert.match(map[`./src/${f}`] ?? '', /\?v=[0-9a-f]{8}$/, f);
  for (const [, f] of html.matchAll(/<script type="module" src="([^"]+)"/g)) assert.equal(`./${f}`, map[`./${f.split('?')[0]}`]);
});

test('no picture, font or sound is asked for without its stamp', () => {
  for (const s of [html.replace(/window\.stamps = .*/, ''), css]) for (const [f] of s.matchAll(/assets\/[^"')\s]+/g)) assert.match(f, /\?v=[0-9a-f]{8}$/);
  for (const f of ['load.js', 'sound.js']) assert.doesNotMatch(fs.readFileSync(path.join(root, 'src', f), 'utf8'), /(fetch|loadAsync)\(`assets\//);
});
