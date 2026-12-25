// Says which names the game's files use without having them: a function that was never imported only fails when somebody walks into that scene.
// Run by tests/names.test.mjs as: node --expose-internals tools/names.cjs
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../src/');
const KNOWN = new Set('undefined NaN Infinity globalThis window document location localStorage navigator innerWidth innerHeight devicePixelRatio console performance fetch matchMedia addEventListener removeEventListener requestAnimationFrame setTimeout clearTimeout MessageChannel URLSearchParams URL Math JSON Object Array Set Map WeakMap Promise Error Date Number String Boolean Symbol Float32Array Float64Array Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array DataView ArrayBuffer AudioContext OffscreenCanvas Image ImageData createImageBitmap isNaN isFinite parseInt parseFloat structuredClone arguments'.split(' '));
const names = p => !p ? [] : { Identifier: () => [p.name], ObjectPattern: () => p.properties.flatMap(q => names(q.value ?? q.argument)), ArrayPattern: () => p.elements.flatMap(names), AssignmentPattern: () => names(p.left), RestElement: () => names(p.argument) }[p.type]?.() ?? [];
const own = n => n.type === 'VariableDeclaration' ? n.declarations.flatMap(d => names(d.id)) : /^(Function|Class)Declaration$/.test(n.type) ? [n.id?.name] : n.type === 'ImportDeclaration' ? n.specifiers.map(s => s.local.name) : n.type.startsWith('Export') && n.declaration?.type ? own(n.declaration) : [];
/** var and inner functions belong to the whole function, wherever they stand. */
const hoisted = n => { const out = []; const go = (n, top) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclaration' && n.kind === 'var') out.push(...own(n)); if (!top && /Function|Class/.test(n.type)) return; for (const k in n) for (const v of [n[k]].flat()) if (v && typeof v.type === 'string') go(v); }; go(n, true); return out; };
const files = {}; for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) files[f] = acorn.parse(fs.readFileSync(dir + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true });
const gives = f => new Set(files[f].body.flatMap(n => n.type === 'ExportNamedDeclaration' ? [...n.specifiers.map(s => s.exported.name), ...(n.declaration ? own(n.declaration) : [])] : n.type === 'ExportDefaultDeclaration' ? ['default'] : []));
let bad = 0; const say = (f, n, what) => { bad++; console.log(`${f}:${n.loc.start.line}:${n.loc.start.column + 1} ${what}`); };
for (const f in files) {
  const go = (n, scopes) => {
    if (!n || typeof n.type !== 'string') return; const all = v => [v].flat().forEach(x => go(x, scopes));
    if (n.type === 'Identifier') { if (!KNOWN.has(n.name) && !scopes.some(s => s.has(n.name))) say(f, n, `${n.name} is unknown`); return; }
    if (n.type === 'MemberExpression') { go(n.object, scopes); if (n.computed) go(n.property, scopes); return; }
    if (n.type === 'Property' || n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') { if (n.computed) go(n.key, scopes); go(n.value, scopes); return; }
    if (n.type === 'ImportDeclaration') { const g = n.source.value.startsWith('./') && files[n.source.value.slice(2)] && gives(n.source.value.slice(2)); if (g) for (const s of n.specifiers) if (s.type === 'ImportSpecifier' && !g.has(s.imported.name)) say(f, s, `${n.source.value} has no ${s.imported.name}`); return; }
    if (n.type === 'ExportNamedDeclaration') { if (n.declaration) go(n.declaration, scopes); else if (!n.source) n.specifiers.forEach(s => go(s.local, scopes)); return; }
    if (/Function/.test(n.type)) { const s = [...scopes, new Set([...n.params.flatMap(names), ...(n.id ? [n.id.name] : []), ...hoisted(n.body)])]; n.params.forEach(p => go(p, s)); go(n.body, s); return; }
    if (/^Class(Declaration|Expression)$/.test(n.type)) { go(n.superClass, scopes); go(n.body, n.id ? [...scopes, new Set([n.id.name])] : scopes); return; }
    if (n.type === 'BlockStatement' || n.type === 'Program' || n.type === 'StaticBlock') { const s = [...scopes, new Set(n.body.flatMap(own))]; n.body.forEach(x => go(x, s)); return; }
    if (n.type === 'SwitchStatement') { go(n.discriminant, scopes); const s = [...scopes, new Set(n.cases.flatMap(c => c.consequent.flatMap(own)))]; n.cases.forEach(c => { go(c.test, s); c.consequent.forEach(x => go(x, s)); }); return; }
    if (/^For/.test(n.type)) { const l = n.init ?? n.left, s = [...scopes, new Set(l?.type === 'VariableDeclaration' ? own(l) : [])]; for (const k of ['init', 'left', 'right', 'test', 'update', 'body']) go(n[k], s); return; }
    if (n.type === 'CatchClause') { const s = [...scopes, new Set(names(n.param))]; go(n.body, s); return; }
    if (n.type === 'LabeledStatement') return go(n.body, scopes); if (/^(Break|Continue)Statement|MetaProperty$/.test(n.type)) return;
    for (const k in n) if (k !== 'loc' && n[k] && typeof n[k] === 'object') all(n[k]);
  };
  go(files[f], [new Set(files[f].body.flatMap(own))]);
}
process.exit(bad ? 1 : 0);
