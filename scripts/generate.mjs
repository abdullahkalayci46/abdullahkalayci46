// Draws the profile pictures in assets/ from live GitHub data. No dependencies, Node 20+.
//   GITHUB_TOKEN=... node scripts/generate.mjs
// GitHub strips scripts from READMEs but plays CSS animations inside SVG images, so all motion is CSS.
import { mkdirSync, writeFileSync } from 'node:fs';

/* ---------- edit here ---------- */
const LOGIN = 'abdullahkalayci46';
const NAME = ['ABDULLAH', 'KALAYCI'];
const TITLE = 'Computer Engineer · Full-Stack Developer';
const SUB = 'Building MigraAgent in Warsaw';
// [title, place, dates, still going]
const WORK = [
  ['Founder', 'Kalayci Consulting', 'Feb 2025 – now', true],
  ['Immigration Specialist', 'Kalayci Consulting', 'Mar 2026 – now', true],
  ['Consultant', 'Star Education', 'Oct 2020 – Feb 2026'],
  ['Web Programmer, internship', "Poland-Turkey Businessmen's Association", 'Mar 2020 – Sep 2020'],
];
const EDUCATION = [
  ['Master of Laws (LLM)', 'Uniwersytet VIZJA, Warsaw', 'Mar 2025 – Mar 2030', true],
  ["Bachelor's degree, Computer Science", 'Uniwersytet VIZJA, Warsaw', 'Oct 2019 – Jul 2023'],
];
const LANGUAGES = [['Turkish', 'Native'], ['Polish', 'Full professional'], ['English', 'Professional']];
const STACK = [
  ['Frontend', ['TypeScript', 'React', 'Next.js', 'Vite', 'Tailwind']],
  ['Backend', ['Node.js', 'Express', 'PostgreSQL', 'Supabase']],
  ['Data & AI', ['MongoDB', 'Firebase', 'Sanity', 'Gemini']],
  ['Quality', ['Playwright', 'Vitest', 'Docker', 'GH Actions']],
];
const FEATURE = {
  name: 'MigraAgent', site: 'migraagent.com', tech: 'TypeScript · React · Supabase · PostgreSQL',
  lines: ['The CRM I build for immigration and', 'legal offices, with an AI assistant.'],
  stops: ['Documents', 'Filed', 'Fingerprints', 'Decision'],
};
const PROJECTS = [
  { id: 'kalayci', name: 'Kalayci Consulting', site: 'kalayciconsulting.pl', tech: 'Next.js · Sanity',
    lines: ['Multilingual website', 'of a consulting', 'company in Poland.'],
    icon: ['...####...', '...#..#...', '##########', '#........#', '#........#', '####..####', '#..####..#', '#........#', '#........#', '##########'] },
  { id: 'dronla', name: 'dronla', site: 'dronla.pl', tech: 'Next.js · Tailwind',
    lines: ['Professional drone', 'filming services all', 'over Poland.'],
    icon: ['###....###', '.#......#.', '.##....##.', '..######..', '...####...', '...####...', '..######..', '.##....##.', '.#......#.', '###....###'] },
  { id: 'polonyauzmanim', name: 'Polonya Uzmanım', site: 'polonyauzmanim.pl', tech: 'WordPress',
    lines: ['Residence and company', 'setup advice for', 'Turks in Poland.'],
    icon: ['...####...', '..######..', '.###..###.', '.##....##.', '.##....##.', '.###..###.', '..######..', '...####...', '....##....', '....##....'] },
];

/* ---------- data ---------- */
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is missing');
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
  body: JSON.stringify({
    query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date weekday contributionCount}}}}}}`,
    variables: { login: LOGIN },
  }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(json.errors ?? json.message)}`);
const cal = json.data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays);
// Nearly everything here is private work. If the profile hides it, keep the old pictures rather than draw an empty city.
if (cal.totalContributions < 50) throw new Error('Too few visible contributions: turn on "Include private contributions on my profile" in GitHub settings');
const active = days.filter((d) => d.contributionCount).length;
const best = Math.max(...days.map((d) => d.contributionCount));
let run = 0, streak = 0;
for (const d of days) { run = d.contributionCount ? run + 1 : 0; streak = Math.max(streak, run); }

/* ---------- drawing helpers ---------- */
const C = { bg: '#0b1026', line: '#263056', far: '#1a2450', mid: '#121a3c', text: '#f1f3ff', dim: '#9aa5d1', lamp: '#ffc75f', glow: '#ff8f5a' };
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
const n = (v) => +v.toFixed(1);
const fmt = (v) => v.toLocaleString('en-US');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let seed = 46;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ramp = (t) => (t < 0.5 ? mix('#5b4bb5', C.glow, t * 2) : mix(C.glow, C.lamp, t * 2 - 1));
const delay = (s) => `style="animation-delay:${n(s)}s"`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const text = (s, x, y, size, fill, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}"${o.b ? ' font-weight="700"' : ''}${o.end ? ' text-anchor="end"' : ''} textLength="${n([...String(s)].length * size * 0.6)}" lengthAdjust="spacingAndGlyphs"${o.t != null ? ` class="in" ${delay(o.t)}` : ''}>${esc(s)}</text>`;
// Every element rests in its finished state, so without animation the picture is simply complete.
const CSS = `text{font-family:${MONO}}
.in{animation:in .6s ease-out backwards}.drop{animation:drop .5s cubic-bezier(.2,1.3,.4,1) backwards}
.grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow .7s cubic-bezier(.2,1.2,.4,1) backwards}
.tw{animation:tw 5s ease-in-out infinite}.tram{animation:tram 16s linear infinite}
.case{animation:case 12s ease-in-out infinite}
.met{opacity:0;animation:met 9s ease-in infinite}
@keyframes in{from{opacity:0}}@keyframes drop{from{opacity:0;transform:translateY(-22px)}}
@keyframes grow{from{transform:scaleY(0)}}@keyframes tw{50%{opacity:.25}}
@keyframes tram{from{transform:translateX(-460px)}to{transform:translateX(620px)}}
@keyframes case{0%{transform:translateX(-492px);opacity:0}6%{transform:translateX(-492px);opacity:1}24%,34%{transform:translateX(-246px)}52%,64%{transform:none}84%,94%{transform:translateX(246px);opacity:1}100%{transform:translateX(246px);opacity:0}}
@keyframes met{0%,86%{opacity:0;transform:none}88%{opacity:1}96%,100%{opacity:0;transform:translate(-190px,95px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
const card = (w, h, alt, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}"><title>${esc(alt)}</title><style>${CSS}</style><defs><clipPath id="r"><rect width="${w}" height="${h}" rx="14"/></clipPath></defs><g clip-path="url(#r)">${rect(0, 0, w, h, C.bg)}${body}</g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="none" stroke="${C.line}"/></svg>\n`;
const out = {};

/* ---------- header: Warsaw at night ---------- */
{
  const FONT = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
    K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  };
  const ground = 342;
  let b = '';
  // dusk, in hard pixel bands
  const sky = ['#0b1026', '#0e1430', '#12193b', '#181f49', '#212657', '#2f2d64', '#45366d', '#653f70'];
  sky.forEach((c, i) => { b += rect(0, i * 43, 900, 44, c); });
  for (let i = 0; i < 70; i++) { const s = rnd() > 0.8 ? 3 : 2; b += rect(rnd() * 900, rnd() * 210, s, s, '#dfe5ff', rnd() > 0.5 ? `class="tw" ${delay(-rnd() * 5)}` : 'opacity=".6"'); }
  b += `<g class="met">${[0, 1, 2, 3, 4, 5].map((i) => rect(620 + i * 6, 40 - i * 3, 6, 3, '#fff', `opacity="${1 - i * 0.16}"`)).join('')}</g>`;
  // moon
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.hypot(x - 4, y - 4) < 4.5) b += rect(822 + x * 6, 34 + y * 6, 6, 6, Math.hypot(x - 6, y - 3) < 3.4 ? '#fff3d0' : '#e8d3a0');
  // two rows of ordinary buildings
  const row = (color, min, max, lit) => {
    for (let x = -6; x < 900;) {
      const w = 6 * (5 + Math.floor(rnd() * 6)), h = 6 * (min + Math.floor(rnd() * (max - min)));
      b += rect(x, ground - h, w, h, color);
      if (rnd() > 0.7) b += rect(x + w / 2 - 3, ground - h - 18, 3, 18, color);
      for (let yy = ground - h + 9; yy < ground - 9; yy += 12) for (let xx = x + 6; xx < x + w - 6; xx += 12) if (rnd() < lit) b += rect(xx, yy, 5, 6, rnd() > 0.3 ? C.lamp : C.glow, rnd() > 0.75 ? `class="tw" ${delay(-rnd() * 5)}` : 'opacity=".85"');
      x += w + (rnd() > 0.7 ? 6 : 0);
    }
  };
  row('#222a5c', 8, 16, 0.12);
  // Palace of Culture and Science: [width, rows], top down, in 6px pixels
  const pal = '#10173a', cx = 735; let y = ground - 49 * 6;
  for (const [w, rows] of [[1, 9], [3, 3], [5, 3], [9, 4], [13, 15], [17, 4], [25, 5], [37, 6]]) {
    b += rect(cx - w * 3, y, w * 6, rows * 6, pal);
    if (w >= 13) for (const s of [-1, 1]) b += rect(cx + s * (w * 3 - 6) - 3, y - 12, 6, 12, pal);
    if (w >= 9) for (let r = 1; r < rows; r += 2) for (let c = 1; c < w - 1; c += 2) if (rnd() < 0.62 && !(w === 13 && r < 5)) b += rect(cx - w * 3 + c * 6 + 1, y + r * 6, 4, 7, C.lamp, rnd() > 0.7 ? `class="tw" ${delay(-rnd() * 5)}` : 'opacity=".9"');
    if (w === 13) b += `<circle cx="${cx}" cy="${y + 17}" r="11" fill="#ffe9b8"/><path d="M${cx} ${y + 10}v7h5" stroke="${pal}" stroke-width="2" fill="none"/>`;
    y += rows * 6;
  }
  b += rect(cx - 2, ground - 49 * 6 - 4, 4, 4, '#ff5a5a', 'class="tw"');
  row('#0d1330', 3, 8, 0.3);
  // street, tram
  b += rect(0, ground, 900, 110, C.bg) + rect(0, ground, 900, 2, C.line);
  b += `<g class="tram">${[0, 1].map((i) => rect(400 + i * 50, ground - 19, 47, 11, '#ffd23f') + rect(400 + i * 50, ground - 8, 47, 6, '#d8343f') + [0, 1, 2, 3].map((k) => rect(404 + i * 50 + k * 11, ground - 16, 7, 6, '#1b2350')).join('')).join('')}${rect(446, ground - 12, 5, 8, '#8a2530')}</g>`;
  NAME.forEach((word, wi) => [...word].forEach((ch, ci) => FONT[ch].forEach((line, r) => [...line].forEach((p, c) => {
    if (p !== '#') return;
    const col = ci * 6 + c;
    b += rect(40 + col * 12, 38 + wi * 102 + r * 12, 11, 11, mix('#ffffff', C.lamp, r / 6), `class="drop" ${delay(0.1 + wi * 0.25 + col * 0.018 + r * 0.025)}`);
  }))));
  b += text(TITLE, 40, 384, 24, C.text, { b: true, t: 0.9 }) + text(SUB, 40, 418, 20, C.dim, { t: 1.1 });
  out.header = card(900, 446, `${NAME.join(' ')}. ${TITLE}. ${SUB}`, b);
}

/* ---------- the last year as a city: one plot per day, height = contributions ---------- */
{
  const hw = 13.4, hh = 4.6, x0 = 134, y0 = 116;
  let b = text('A year of work, built day by day', 40, 52, 24, C.text, { b: true, t: 0 });
  const plots = cal.weeks.flatMap((w, wi) => w.contributionDays.map((d) => ({ ...d, wi }))).sort((p, q) => p.wi + p.weekday - q.wi - q.weekday);
  for (const d of plots) {
    const x = x0 + (d.wi - d.weekday) * hw, y = y0 + (d.wi + d.weekday) * hh, w = hw - 1, k = hh - 0.4;
    const pts = (a) => a.map(([p, q]) => `${n(p)},${n(q)}`).join(' ');
    const top = (h) => pts([[x, y - k - h], [x + w, y - h], [x, y + k - h], [x - w, y - h]]);
    if (!d.contributionCount) { b += `<polygon points="${top(0)}" fill="${C.far}"/>`; continue; }
    const t = Math.sqrt(d.contributionCount / best), h = 6 + t * 104, c = ramp(t);
    b += `<g class="grow" ${delay(0.2 + d.wi * 0.025)}><polygon points="${pts([[x - w, y - h], [x, y + k - h], [x, y + k], [x - w, y]])}" fill="${mix(c, C.bg, 0.35)}"/><polygon points="${pts([[x + w, y - h], [x, y + k - h], [x, y + k], [x + w, y]])}" fill="${mix(c, C.bg, 0.62)}"/><polygon points="${top(h)}" fill="${c}"/></g>`;
  }
  const big = (v, l, x, y, end) => text(v, x, y, 40, C.lamp, { b: true, end, t: 0.8 }) + text(l, x, y + 28, 18, C.dim, { end, t: 0.9 });
  b += big(fmt(cal.totalContributions), 'contributions', 860, 72, true);
  b += big(active, 'active days', 40, 372) + big(streak, 'longest streak', 200, 372) + big(best, 'best day', 390, 372);
  out.city = card(900, 432, `${fmt(cal.totalContributions)} contributions in the last year, ${active} active days, longest streak ${streak} days, best day ${best}`, b);
}

/* ---------- work, education, languages: tram lines, one stop per entry ---------- */
{
  let b = '', y = 52, t = 0;
  const line = (no, title, stops, color) => {
    b += rect(40, y - 23, 36, 30, color, 'rx="5"') + text(no, 52, y - 1, 20, C.bg, { b: true }) + text(title, 92, y, 24, C.text, { b: true });
    y += 54;
    b += rect(55, y - 7, 6, (stops.length - 1) * 70, color, `opacity=".55" class="in" ${delay(t)}`);
    for (const [role, place, dates, now] of stops) {
      t += 0.12;
      b += `<g class="drop" ${delay(t)}>` + (now ? `<circle cx="58" cy="${y - 7}" r="17" fill="${color}" opacity=".3" class="tw"/>` : '')
        + `<circle cx="58" cy="${y - 7}" r="10" fill="${now ? color : C.bg}" stroke="${color}" stroke-width="4"/>`
        + text(role, 92, y, 20, C.text, { b: true }) + text(place, 92, y + 27, 18, C.dim) + text(dates, 860, y, 18, now ? color : C.dim, { end: true }) + '</g>';
      y += 70;
    }
    y += 22;
  };
  line('1', 'Work', WORK, C.lamp);
  line('2', 'Education', EDUCATION, C.glow);
  // languages run sideways: three stops on one level
  const violet = '#a99bff';
  b += rect(40, y - 23, 36, 30, violet, 'rx="5"') + text('3', 52, y - 1, 20, C.bg, { b: true }) + text('Languages', 92, y, 24, C.text, { b: true });
  y += 48;
  b += rect(102, y - 3, (LANGUAGES.length - 1) * 270, 6, violet, `opacity=".55" class="in" ${delay(t)}`);
  LANGUAGES.forEach(([name, level], i) => {
    const x = 102 + i * 270;
    b += `<g class="drop" ${delay(t + 0.12 * (i + 1))}><circle cx="${x}" cy="${y}" r="10" fill="${i ? C.bg : violet}" stroke="${violet}" stroke-width="4"/>` + text(name, x - 10, y + 40, 20, C.text, { b: true }) + text(level, x - 10, y + 67, 18, C.dim) + '</g>';
  });
  y += 132;
  const say = (l) => l.map(([r, p, d]) => `${r}, ${p}, ${d}`).join('; ');
  out.journey = card(900, y - 38, `Work: ${say(WORK)}. Education: ${say(EDUCATION)}. Languages: ${LANGUAGES.map(([n1, l]) => `${n1} (${l.toLowerCase()})`).join(', ')}`, b);
}

/* ---------- stack ---------- */
{
  let b = text('What I build with', 40, 52, 24, C.text, { b: true, t: 0 });
  STACK.forEach(([group, items], r) => {
    const y = 82 + r * 58; let x = 190;
    b += text(group, 40, y + 27, 19, C.dim, { t: r * 0.12 });
    items.forEach((it, i) => {
      const w = it.length * 11.4 + 30;
      b += `<g class="drop" ${delay(0.15 + r * 0.12 + i * 0.06)}>${rect(x, y, w, 42, C.far, 'rx="6"')}${rect(x, y + 39, w, 3, ramp(0.35 + r * 0.2))}${text(it, x + 15, y + 27, 19, C.text)}</g>`;
      x += w + 12;
    });
  });
  out.stack = card(900, 82 + STACK.length * 58 + 22, `Stack: ${STACK.map(([g, i]) => `${g}: ${i.join(', ')}`).join('; ')}`, b);
}

/* ---------- projects ---------- */
{
  const p = FEATURE;
  // the MigraAgent mark in pixels: a dot over an M, dark half and gold half
  const MARK = ['......oo......', '......oo......', '..............', 'ww..........oo', 'www........ooo', 'wwww......oooo', 'ww.ww....oo.oo', 'ww..ww..oo..oo', 'ww...wwoo...oo', 'ww....wo....oo', 'ww..........oo', 'ww..........oo', 'ww..........oo'];
  let b = '';
  for (let i = 0; i < 40; i++) b += rect(rnd() * 900, rnd() * 230, 2, 2, '#dfe5ff', rnd() > 0.5 ? `class="tw" ${delay(-rnd() * 5)}` : 'opacity=".45"');
  MARK.forEach((line, r) => [...line].forEach((c, i) => { if (c !== '.') b += rect(44 + i * 10, 46 + r * 10, 9, 9, c === 'w' ? C.text : C.lamp, `class="drop" ${delay(r * 0.04 + i * 0.02)}`); }));
  b += text(p.name, 222, 82, 40, C.text, { b: true, t: 0.2 }) + text(p.site, 222, 116, 21, C.lamp, { t: 0.3 });
  p.lines.forEach((l, i) => { b += text(l, 222, 156 + i * 29, 21, '#c9d0ee', { t: 0.4 }); });
  // a client's case as a tram line, from paperwork to decision
  const y = 262, x0 = 60, gap = 246;
  b += rect(x0, y - 3, gap * (p.stops.length - 1), 6, C.line) + rect(x0, y - 3, gap * 2, 6, C.lamp, 'opacity=".6"');
  p.stops.forEach((st, i) => {
    const last = i === p.stops.length - 1;
    b += `<circle cx="${x0 + i * gap}" cy="${y}" r="10" fill="${i < 3 ? C.lamp : C.bg}" stroke="${last ? C.glow : C.lamp}" stroke-width="4"/>` + text(st, last ? 860 : Math.max(44, x0 + i * gap - st.length * 5.4), y + 40, 18, C.dim, { end: last });
  });
  b += `<g class="case">${[0, 1].map((i) => rect(504 + i * 50, y - 25, 47, 13, '#ffd23f') + rect(504 + i * 50, y - 12, 47, 7, '#d8343f') + [0, 1, 2, 3].map((k) => rect(508 + i * 50 + k * 11, y - 22, 7, 7, '#1b2350')).join('')).join('')}${rect(550, y - 18, 5, 9, '#8a2530')}</g>`;
  b += text(p.tech, 44, 350, 18, C.dim);
  out['feature-migraagent'] = card(900, 380, `${p.name} (${p.site}): ${p.lines.join(' ')} ${p.tech}`, b);
}
for (const p of PROJECTS) {
  let b = '';
  p.icon.forEach((line, r) => [...line].forEach((c, i) => { if (c === '#') b += rect(24 + i * 6, 26 + r * 6, 5, 5, ramp(1 - r / 12), `class="drop" ${delay(r * 0.05)}`); }));
  b += text(p.name, 24, 122, 20, C.text, { b: true }) + text(p.site, 24, 148, 18, C.lamp);
  p.lines.forEach((l, i) => { b += text(l, 24, 186 + i * 26, 19, '#c9d0ee'); });
  b += text(p.tech, 24, 278, 18, C.dim);
  out[`card-${p.id}`] = card(290, 304, `${p.name} (${p.site}): ${p.lines.join(' ')} ${p.tech}`, b);
}

mkdirSync('assets', { recursive: true });
for (const [k, v] of Object.entries(out)) writeFileSync(`assets/${k}.svg`, v);
console.log(Object.entries(out).map(([k, v]) => `${k} ${Math.round(v.length / 1024)}KB`).join(', '), '|', cal.totalContributions, 'contributions');
