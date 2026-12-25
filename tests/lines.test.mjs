import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
// The lines here are long. A // in the middle of one switches off everything behind it, and nothing complains
test('no code hides behind a comment', () => {
  const dir = new URL('../src/', import.meta.url); for (const f of fs.readdirSync(dir)) fs.readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((line, i) => { const c = line.match(/(?:^|\s)\/\/ (.*)$/)?.[1]; if (c && /[;{}]\s*(?:if|for|const|let|return|yield|await|this\.|\w+\()|=>.*[;{]/.test(c)) assert.fail(`${f}:${i + 1}: ${c.slice(0, 160)}`); });
});
// Two lines with one name: the second one wins without a word, and she says something else
test('no line, goal or hint has the name of another one', () => {
  const twice = [], text = fs.readFileSync(new URL('../src/lines.js', import.meta.url), 'utf8'); for (const [, name, body] of text.matchAll(/^export const (\w+) = \{\n(.*?)^\};/gms)) { const seen = new Set(); for (const [, id] of body.replace(/\w+: \{[^}]*\}/g, '') /* the lists inside have names of their own */.matchAll(/(?:^|\], |\}, )\s*(\w+): ?\[/gm)) { if (seen.has(id)) twice.push(`${name}.${id}`); seen.add(id); } assert.ok(seen.size > 3, `${name}: only ${seen.size} read`); }
  assert.deepEqual(twice, []);
});
