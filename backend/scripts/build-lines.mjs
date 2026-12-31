// Turns the text files in content/days into content/plans.json. Run "npm run lines" after editing a file.
// In a file, "= Title" starts a day and the next 9 rows are 3 morning, 3 afternoon and 3 night lines. "= FINAL" starts the closing lines.
import fs from 'node:fs';
const dir = new URL('../content/', import.meta.url);

function read(name) {
  const titles = [], days = [];
  let final = [];
  for (const block of fs.readFileSync(new URL(`days/${name}.txt`, dir), 'utf8').split(/^= /m).slice(1)) {
    const [title, ...rows] = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (title === 'FINAL') { final = rows; continue; }
    if (rows.length !== 9) throw new Error(`${name}.txt: "${title}" needs 9 lines, it has ${rows.length}`);
    titles.push(title); days.push([rows.slice(0, 3), rows.slice(3, 6), rows.slice(6)]);
  }
  if (days.length !== 30 || !final.length) throw new Error(`${name}.txt: needs 30 days and closing lines, it has ${days.length} days`);
  return { titles, final, days };
}

// Most programs are one file. A program with several parts has 3 lines of each part at each time of day.
const single = ['sp', 'attract', 'intimacy', 'money', 'career', 'breakup', 'healing', 'selflove', 'calm'];
// [key, name, colour, file when it is not named after the key]
const several = { complete: [['self', 'Self-Concept', '#7c3aed', 'selflove'], ['love', 'Love', '#d6409f'], ['money', 'Money', '#248a3d'], ['health', 'Health', '#0d9488']] };

const plans = {};
for (const slug of single) { const { titles, final, days } = read(slug); plans[slug] = { parts: [{ titles, final }], days }; }
for (const [slug, list] of Object.entries(several)) {
  const read3 = list.map(([key, name, color, file = key]) => ({ key, name, color, ...read(file) }));
  plans[slug] = {
    parts: read3.map(({ days: _days, ...part }) => part),
    days: read3[0].days.map((_, d) => [0, 1, 2].map((j) => read3.flatMap((p) => p.days[d][j]))),
  };
}
fs.writeFileSync(new URL('plans.json', dir), JSON.stringify(plans));
fs.writeFileSync(new URL('demo.json', dir), JSON.stringify(plans.selflove)); // the sample on the home page
console.log(`${Object.keys(plans).length} programs written`);
