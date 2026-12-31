// Reads the original tracker (never changes it) and writes content/library.json.
// Usage: node scripts/extract-library.mjs "/path/to/affirmation-tracker.html"
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(process.argv[2], 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error(`Marker not found: ${a} / ${b}`);
  return src.slice(i, j);
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(between('  var CAT_ORDER =', '  var WEEKS =') + '\nthis.out = { TOPICS: TOPICS, MORE: MORE, THEMES: THEMES };', ctx);
const { TOPICS, MORE, THEMES } = JSON.parse(JSON.stringify(ctx.out));
const topics = {};
for (const [k, t] of Object.entries(TOPICS)) topics[k] = { name: t.name, color: t.color, lines: t.lines, more: MORE[k] };
for (const [k, t] of Object.entries(topics))
  for (const set of [t.lines, t.more])
    if (set.length !== 30 || set.some((d) => d.length !== 3)) throw new Error(`Bad shape: ${k}`);
fs.writeFileSync('content/library.json', JSON.stringify({ topics, themes: THEMES }, null, 1) + '\n');
console.log(Object.keys(topics), THEMES.length);
