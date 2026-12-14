// Kodverkstaden – blockprogrammering på rutnät (Lgr22 åk 4–6: algoritmer och programmering
// i visuella programmeringsmiljöer). Ren logik utan DOM: banor, tolk och slumpbanor.
// Fungerar både i webbläsaren (window.SPIDER_CODE) och i node (module.exports) för tester.
(function (root) {
  'use strict';
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const ORDER = ['N', 'E', 'S', 'W'];
  const F = { t: 'F' }, L = { t: 'L' }, R = { t: 'R' };
  const rep = (n, ...body) => ({ t: 'loop', n, body });
  const fs = (n) => Array.from({ length: n }, () => F);

  // Teckenförklaring: . golv  # hus/vägg  S start  G nyckelkort (mål)  * diamant
  const LEVELS = [
    // ---------- Kapitel 1: Sekvenser ----------
    { id: 'k1-1', ch: 1, name: 'Rakt fram', dir: 'E', tools: ['F', 'L', 'R'],
      story: 'Spider-boten ska hämta nyckelkortet 🔑. Lägg block i programmet och tryck ▶ Kör.',
      map: ['......', 'S....G', '......'], sol: fs(5) },
    { id: 'k1-2', ch: 1, name: 'Första svängen', dir: 'E', tools: ['F', 'L', 'R'],
      story: 'Nu måste boten svänga. "Sväng höger" vrider boten på samma ruta – den flyttar sig inte.',
      map: ['S...#.', '###.#.', '....#.', '...G..'], sol: [F, F, F, R, F, F, F] },
    { id: 'k1-3', ch: 1, name: 'Runt huset', dir: 'E', tools: ['F', 'L', 'R'],
      story: 'Ett hus är i vägen. Hitta en väg runt det.',
      map: ['......', '.####.', 'S####G'], sol: [L, F, F, R, ...fs(5), R, F, F] },
    { id: 'k1-4', ch: 1, name: 'Samla diamanten', dir: 'N', tools: ['F', 'L', 'R'],
      story: 'Boten måste plocka diamanten 💎 innan den tar nyckelkortet.',
      map: ['..*...', '..#...', '..#..G', 'S.....'], sol: [F, F, F, R, F, F, F, F, R, F, F, L, F] },
    { id: 'k1-5', ch: 1, name: 'Sicksack', dir: 'E', tools: ['F', 'L', 'R'],
      story: 'Gatorna slingrar sig. Tänk ett steg i taget – peka med fingret på skärmen.',
      map: ['S.#...', '#.#.#.', '#...#G', '######'], sol: [F, R, F, F, L, F, F, L, F, F, R, F, F, R, F, F] },
    // ---------- Kapitel 2: Loopar ----------
    { id: 'k2-1', ch: 2, name: 'Långa gatan', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 3,
      story: 'Du får bara använda 3 block! Använd 🔁 Upprepa – det kör blocken inuti flera gånger.',
      map: ['S........G'], sol: [rep(9, F)] },
    { id: 'k2-2', ch: 2, name: 'Trappan', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 5,
      story: 'Trappan upprepar samma mönster: fram, vänster, fram, höger. Max 5 block.',
      map: ['####G', '###..', '##..#', '#..##', 'S.###'], sol: [rep(4, F, L, F, R)] },
    { id: 'k2-3', ch: 2, name: 'Fyrkanten', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 5,
      story: 'Plocka alla tre diamanterna. Banan är klar när den sista är tagen. Max 5 block.',
      map: ['S..*', '.##.', '.##.', '*..*'], sol: [rep(3, F, F, F, R)] },
    { id: 'k2-4', ch: 2, name: 'Kulverten', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 7,
      story: 'Två steg fram, två steg upp – om och om igen. Max 7 block.',
      map: ['######G', '######.', '####...', '####.##', '##...##', '##.####', 'S..####'], sol: [rep(3, F, F, L, F, F, R)] },
    // ---------- Kapitel 3: Loopar i loopar ----------
    { id: 'k3-1', ch: 3, name: 'Stora fyrkanten', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 4,
      story: 'En loop kan ligga inuti en annan loop! Plocka diamanterna med högst 4 block.',
      map: ['S...*', '.###.', '.###.', '.###.', '*...*'], sol: [rep(3, rep(4, F), R)] },
    { id: 'k3-2', ch: 3, name: 'Gräsklipparen', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 12,
      story: 'Kör fram och tillbaka som en gräsklippare. Max 12 block.',
      map: ['S..*', '*...', '...*', '*...', 'G...'], sol: [rep(2, rep(3, F), R, F, R, rep(3, F), L, F, L)] },
    { id: 'k3-3', ch: 3, name: 'Hoppa över husen', dir: 'E', tools: ['F', 'L', 'R', 'loop'], max: 13,
      story: 'Upp, över och ner – två gånger. Max 13 block.',
      map: ['#......', '#.#..#.', 'S.#..#G'], sol: [rep(2, F, L, rep(2, F), R, rep(2, F), R, rep(2, F), L)] },
    // ---------- Kapitel 4: Hitta buggen ----------
    { id: 'k4-1', ch: 4, name: 'Bugg: fel sväng', dir: 'E', tools: ['F', 'L', 'R', 'loop'], debug: true,
      story: 'Doc Ock har ändrat i programmet! Kör det, se var det går fel och laga buggen 🐞.',
      map: ['S...#.', '###.#.', '....#.', '...G..'], start: [F, F, F, L, F, F, F], sol: [F, F, F, R, F, F, F] },
    { id: 'k4-2', ch: 4, name: 'Bugg: fel antal', dir: 'E', tools: ['F', 'L', 'R', 'loop'], debug: true, max: 3,
      story: 'Boten stannar för tidigt. Hur många gånger ska loopen köras?',
      map: ['S.......G'], start: [rep(6, F)], sol: [rep(8, F)] },
    { id: 'k4-3', ch: 4, name: 'Bugg: trappan', dir: 'E', tools: ['F', 'L', 'R', 'loop'], debug: true, max: 5,
      story: 'Trappan kraschar. Titta på vilket håll boten svänger.',
      map: ['####G', '###..', '##..#', '#..##', 'S.###'], start: [rep(4, F, R, F, L)], sol: [rep(4, F, L, F, R)] },
    { id: 'k4-4', ch: 4, name: 'Bugg: fyrkanten', dir: 'E', tools: ['F', 'L', 'R', 'loop'], debug: true, max: 4,
      story: 'Boten kör ut ur kartan. Laga programmet så att den tar alla diamanter.',
      map: ['S...*', '.###.', '.###.', '.###.', '*...*'], start: [rep(3, rep(4, F), L)], sol: [rep(3, rep(4, F), R)] }
  ];
  const CHAPTERS = { 1: 'Sekvenser', 2: 'Loopar', 3: 'Loopar i loopar', 4: 'Hitta buggen' };

  function count(prog) { return prog.reduce((a, b) => a + 1 + (b.t === 'loop' ? count(b.body) : 0), 0); }
  function clone(prog) { return JSON.parse(JSON.stringify(prog)); }
  function parse(level) {
    const H = level.map.length, W = Math.max(...level.map.map(r => r.length));
    let start = null, goal = null; const gems = [];
    level.map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'S') start = { x, y }; else if (c === 'G') goal = { x, y }; else if (c === '*') gems.push({ x, y });
    }));
    const cell = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? null : (level.map[y][x] || '#'));
    return { W, H, start, goal, gems, cell };
  }
  // Kör programmet. Returnerar spår (en rad per kommando) och resultat.
  function run(level, prog, limit) {
    const P = parse(level), max = limit || 300;
    let x = P.start.x, y = P.start.y, d = level.dir;
    const got = new Set(), trace = [{ x, y, d, path: null, got: [] }];
    let result = null, steps = 0;
    const done = () => (!P.goal || (x === P.goal.x && y === P.goal.y)) && got.size === P.gems.length;
    function exec(list, prefix) {
      for (let i = 0; i < list.length && !result; i++) {
        const node = list[i], path = prefix.concat(i);
        if (node.t === 'loop') {
          for (let k = 0; k < node.n && !result; k++) exec(node.body, path);
          continue;
        }
        if (++steps > max) { result = { ok: false, reason: 'limit', path }; return; }
        if (node.t === 'L' || node.t === 'R') {
          d = ORDER[(ORDER.indexOf(d) + (node.t === 'R' ? 1 : 3)) % 4];
        } else {
          const nx = x + DIRS[d][0], ny = y + DIRS[d][1], c = P.cell(nx, ny);
          if (c === null) { trace.push({ x, y, d, path, got: [...got], crash: { x: nx, y: ny } }); result = { ok: false, reason: 'out', path, step: steps }; return; }
          if (c === '#') { trace.push({ x, y, d, path, got: [...got], crash: { x: nx, y: ny } }); result = { ok: false, reason: 'wall', path, step: steps }; return; }
          x = nx; y = ny;
          P.gems.forEach((g, gi) => { if (g.x === x && g.y === y) got.add(gi); });
        }
        trace.push({ x, y, d, path, got: [...got] });
        if (node.t === 'F' && done()) { result = { ok: true, reason: 'goal', path, step: steps }; return; }
      }
    }
    exec(prog, []);
    if (!result) result = { ok: false, reason: got.size < P.gems.length ? 'gems' : 'short', step: steps };
    return { trace, result, parsed: P };
  }
  function stars(level, prog) {
    const n = count(prog), par = level.par || count(level.sol);
    return n <= par ? 3 : n <= par + 3 ? 2 : 1;
  }
  // ---------- Slumpbanor ----------
  function randomLevel(rng) {
    const r = rng || Math.random, ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    for (let attempt = 0; attempt < 400; attempt++) {
      const W = 7, H = 6;
      let x = ri(0, W - 1), y = ri(0, H - 1), d = ORDER[ri(0, 3)];
      const startDir = d, start = { x, y }, used = new Set([x + ',' + y]), sol = [], segs = [];
      const nSeg = ri(3, 5);
      let ok = true;
      for (let s = 0; s < nSeg && ok; s++) {
        if (s > 0) { const t = r() < 0.5 ? 'L' : 'R'; d = ORDER[(ORDER.indexOf(d) + (t === 'R' ? 1 : 3)) % 4]; sol.push({ t }); }
        const len = ri(1, 4); let moved = 0;
        for (let k = 0; k < len; k++) {
          const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || used.has(nx + ',' + ny)) break;
          x = nx; y = ny; used.add(x + ',' + y); moved++;
        }
        if (!moved) { ok = false; break; }
        segs.push(moved);
        if (moved >= 3) sol.push(rep(moved, F)); else for (let k = 0; k < moved; k++) sol.push(F);
      }
      const cells = [...used];
      if (!ok || cells.length < 7) continue;
      const map = Array.from({ length: H }, (_, yy) => Array.from({ length: W }, (_, xx) => (used.has(xx + ',' + yy) ? '.' : (r() < 0.55 ? '#' : '.'))));
      map[start.y][start.x] = 'S'; map[y][x] = 'G';
      const inner = cells.filter(c => c !== start.x + ',' + start.y && c !== x + ',' + y);
      const nGem = Math.min(inner.length, ri(0, 2));
      for (let g = 0; g < nGem; g++) { const c = inner.splice(ri(0, inner.length - 1), 1)[0].split(',').map(Number); map[c[1]][c[0]] = '*'; }
      const level = { id: 'slump', ch: 5, name: 'Slumpbana', dir: startDir, tools: ['F', 'L', 'R', 'loop'], story: 'En ny bana från Doc Ocks dator. Klarar du den med få block?', map: map.map(row => row.join('')), sol };
      const chk = run(level, sol);
      if (!chk.result.ok) continue;
      level.par = count(sol);
      return level;
    }
    return LEVELS[0];
  }
  const api = { LEVELS, CHAPTERS, run, count, clone, parse, stars, randomLevel, F, L, R, rep };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SPIDER_CODE = api;
})(typeof window !== 'undefined' ? window : null);
