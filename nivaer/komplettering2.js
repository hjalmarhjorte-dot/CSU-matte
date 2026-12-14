/* Operation Rädda Spider-Man – kompletterande delmoment enligt utvecklingsplanen (del 2):
   Empire State (punkt/linje/stråle, parallella & vinkelräta, utvikta kroppar, spegla i rutnät),
   Hamnen (rätblockets volym, tidtabeller, äldre mått), Daily Bugle (simulera försök, chans och risk, rita diagram),
   Wall Street (fyra räknesätten med decimaltal, prefix), Coney Island (graf från tabell),
   Oscorp Tower (vilken fråga passar uträkningen). */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh } = K;
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible,Inter,sans-serif">${body}</svg>`;
  const T = (x, y, s, c, size, anchor) => `<text x="${x}" y="${y}" fill="${c || '#e2e8f0'}" font-size="${size || 12}" font-weight="bold" text-anchor="${anchor || 'middle'}">${s}</text>`;
  const table = (head, rows) => `<table class="mx-auto text-sm font-math border-collapse"><tr>${head.map((h) => `<th class="px-3 py-1 border border-slate-600 bg-slate-800 text-cyan-200">${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td class="px-3 py-1 border border-slate-600 text-center ${c === '?' ? 'text-amber-300 font-black' : 'text-slate-100'}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const r2 = (x) => Math.round(x * 100) / 100;
  const D = (x) => sv(r2(x));
  const arrowDef = '<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8"/></marker></defs>';

  // ===================================================================
  // Empire State: Punkt, linje, sträcka och stråle
  // ===================================================================
  const LT = {
    punkt: () => `<circle cx="150" cy="40" r="6" fill="#fbbf24"/>` + T(150, 24, 'A', '#fbbf24', 14),
    linje: () => arrowDef + `<line x1="60" y1="40" x2="240" y2="40" stroke="#38bdf8" stroke-width="3" marker-end="url(#ah)" marker-start="url(#ah)"/><circle cx="110" cy="40" r="5" fill="#fbbf24"/><circle cx="190" cy="40" r="5" fill="#fbbf24"/>` + T(110, 26, 'A', '#fbbf24', 13) + T(190, 26, 'B', '#fbbf24', 13),
    'sträcka': () => `<line x1="80" y1="40" x2="220" y2="40" stroke="#38bdf8" stroke-width="3"/><circle cx="80" cy="40" r="6" fill="#fbbf24"/><circle cx="220" cy="40" r="6" fill="#fbbf24"/>` + T(80, 26, 'A', '#fbbf24', 13) + T(220, 26, 'B', '#fbbf24', 13),
    'stråle': () => arrowDef + `<line x1="80" y1="40" x2="240" y2="40" stroke="#38bdf8" stroke-width="3" marker-end="url(#ah)"/><circle cx="80" cy="40" r="6" fill="#fbbf24"/><circle cx="160" cy="40" r="5" fill="#fbbf24"/>` + T(80, 26, 'A', '#fbbf24', 13) + T(160, 26, 'B', '#fbbf24', 13)
  };
  const LDEF = { punkt: 'en exakt plats utan längd', linje: 'rak och fortsätter oändligt åt båda håll', 'sträcka': 'rak med två ändpunkter', 'stråle': 'rak med en ändpunkt och fortsätter åt ett håll' };
  function buildLinjer(niva) {
    if (niva === 1) {
      const k = pick(Object.keys(LT));
      return {
        sig: 'n' + k, kind: 'namn',
        task: choiceTask(k, 'Vad heter det som är ritat?', svg(300, 60, LT[k](), 320), shuffle(Object.keys(LT)),
          ['Titta på ändarna: finns det pilar (fortsätter) eller punkter (tar slut)?', `Den här är ${LDEF[k]}.`, `Det är en ${k}.`],
          { linje: 'En linje har pilar åt båda håll – den tar aldrig slut.', 'sträcka': 'En sträcka har två ändpunkter och inga pilar.', 'stråle': 'En stråle har en ändpunkt och en pil.', punkt: 'En punkt är bara en prick.' }),
        steps: [S('Antal ändpunkter (0, 1 eller 2)?', k === 'linje' ? 0 : k === 'stråle' ? 1 : k === 'sträcka' ? 2 : 0)]
      };
    }
    if (niva === 2) {
      const shapes = [
        ['triangel', 3, `<polygon points="150,14 60,110 240,110" fill="none" stroke="#38bdf8" stroke-width="3"/>`],
        ['kvadrat med en diagonal', 5, `<rect x="90" y="14" width="110" height="96" fill="none" stroke="#38bdf8" stroke-width="3"/><line x1="90" y1="14" x2="200" y2="110" stroke="#38bdf8" stroke-width="3"/>`],
        ['rektangel med två diagonaler', 6, `<rect x="60" y="20" width="180" height="90" fill="none" stroke="#38bdf8" stroke-width="3"/><line x1="60" y1="20" x2="240" y2="110" stroke="#38bdf8" stroke-width="3"/><line x1="240" y1="20" x2="60" y2="110" stroke="#38bdf8" stroke-width="3"/>`],
        ['femhörning', 5, `<polygon points="150,10 238,62 204,114 96,114 62,62" fill="none" stroke="#38bdf8" stroke-width="3"/>`]
      ];
      const [name, n, body] = pick(shapes);
      return {
        sig: 's' + name, kind: 'antal',
        task: numTask(n, `Hur många sträckor finns i figuren (${name})? Räkna varje rak bit mellan två hörn.`, svg(300, 124, body, 300),
          ['En sträcka går från ett hörn till ett annat hörn.', 'Räkna sidorna först. Räkna sedan linjerna inuti.', `Det är ${n} sträckor.`],
          name.includes('diagonaler') ? [[4, 'Glömde diagonalerna inuti.'], [8, 'Räknade diagonalernas halvor som egna sträckor.']] : name.includes('diagonal') ? [[4, 'Glömde diagonalen.']] : []),
        steps: [S('Antal sträckor =', n)]
      };
    }
    const q = pick([['Vilken har exakt två ändpunkter?', 'sträcka'], ['Vilken går att mäta längden på?', 'sträcka'], ['Vilken har exakt en ändpunkt?', 'stråle'], ['Vilken fortsätter oändligt åt båda håll?', 'linje']]);
    return {
      sig: 'e' + q[0], kind: 'egensk',
      task: choiceTask(q[1], q[0], '', shuffle(['linje', 'sträcka', 'stråle', 'punkt']),
        ['Tänk på hur de ser ut: pilar betyder att den fortsätter.', `Linje: inga ändpunkter. Stråle: en ändpunkt. Sträcka: två ändpunkter.`, `Svaret är ${q[1]}.`],
        { linje: 'En linje har inga ändpunkter – den kan inte mätas.', 'stråle': 'En stråle har bara en ändpunkt.', punkt: 'En punkt har ingen längd alls.', 'sträcka': 'En sträcka har två ändpunkter.' }),
      steps: [S('Svar:', q[1])]
    };
  }

  // ===================================================================
  // Empire State: Parallella och vinkelräta linjer
  // ===================================================================
  function pairSvg(kind) {
    const rot = rnd(-25, 25);
    let body = '';
    if (kind === 'parallella') body = `<line x1="40" y1="45" x2="260" y2="45" stroke="#38bdf8" stroke-width="4"/><line x1="40" y1="95" x2="260" y2="95" stroke="#fbbf24" stroke-width="4"/>`;
    else if (kind === 'vinkelräta') body = `<line x1="60" y1="110" x2="240" y2="110" stroke="#38bdf8" stroke-width="4"/><line x1="150" y1="20" x2="150" y2="110" stroke="#fbbf24" stroke-width="4"/><path d="M150 96 L164 96 L164 110" fill="none" stroke="#f472b6" stroke-width="2"/>`;
    else body = `<line x1="40" y1="100" x2="260" y2="60" stroke="#38bdf8" stroke-width="4"/><line x1="60" y1="20" x2="200" y2="120" stroke="#fbbf24" stroke-width="4"/>`;
    return svg(300, 130, `<g transform="rotate(${rot} 150 65)">${body}</g>`, 300);
  }
  function buildParallell(niva) {
    if (niva === 1) {
      const k = pick(['parallella', 'vinkelräta', 'varken parallella eller vinkelräta']);
      return {
        sig: 'p' + k + rnd(1, 99), kind: 'par',
        task: choiceTask(k, 'Hur ligger linjerna mot varandra?', pairSvg(k), ['parallella', 'vinkelräta', 'varken parallella eller vinkelräta'],
          ['Parallella linjer har alltid samma avstånd och möts aldrig. Vinkelräta linjer möts i en rät vinkel (90°).', k === 'vinkelräta' ? 'Titta på hörnet där de möts – är det som hörnet på ett papper?' : 'Skulle linjerna mötas om man drog ut dem?', `De är ${k}.`],
          { parallella: 'Parallella linjer möts aldrig – skulle de här mötas om du drog ut dem?', 'vinkelräta': 'Vinkelräta linjer bildar en rät vinkel, som hörnet på ett papper.' }),
        steps: [S('Möts linjerna? (ja/nej)', k === 'parallella' ? 'nej' : 'ja')]
      };
    }
    if (niva === 2) {
      const f = pick([['rektangel', 2, 4], ['kvadrat', 2, 4], ['parallelltrapets (två sidor parallella, inga räta vinklar)', 1, 0], ['parallellogram (inga räta vinklar)', 2, 0], ['rätvinklig triangel', 0, 1]]);
      const askPar = pick([0, 1]);
      return {
        sig: f[0] + askPar, kind: askPar ? 'antpar' : 'antvr',
        task: numTask(askPar ? f[1] : f[2], askPar ? `Hur många par parallella sidor har en ${f[0]}?` : `Hur många räta vinklar har en ${f[0]}?`, '',
          [askPar ? 'Ett par parallella sidor = två sidor som aldrig möts.' : 'En rät vinkel = 90°, där två sidor är vinkelräta.', `Tänk dig eller rita en ${f[0].split(' (')[0]}.`, `Svaret är ${askPar ? f[1] : f[2]}.`],
          askPar ? [[f[1] * 2, 'Räknade sidor i stället för par.']] : []),
        steps: [S('Svar =', askPar ? f[1] : f[2])]
      };
    }
    // Rutnät med linjer a–d. a är vågrät. b vinkelrät, c parallell, d sned.
    const target = pick(['vinkelrät', 'parallell']);
    const names = shuffle(['b', 'c', 'd']);
    const [nb, nc, nd] = names;
    const body = `<line x1="20" y1="30" x2="280" y2="30" stroke="#38bdf8" stroke-width="3"/>${T(290, 34, 'a', '#38bdf8', 14, 'start')}`
      + `<line x1="70" y1="50" x2="70" y2="150" stroke="#fbbf24" stroke-width="3"/>${T(70, 166, nb, '#fbbf24', 14)}`
      + `<line x1="110" y1="120" x2="280" y2="120" stroke="#34d399" stroke-width="3"/>${T(290, 124, nc, '#34d399', 14, 'start')}`
      + `<line x1="140" y1="150" x2="250" y2="50" stroke="#f472b6" stroke-width="3"/>${T(258, 46, nd, '#f472b6', 14, 'start')}`;
    const right = target === 'vinkelrät' ? nb : nc;
    return {
      sig: 'g' + target + names.join(''), kind: 'namn' + target,
      task: choiceTask(right, `Vilken linje är ${target} mot linje a?`, svg(310, 172, body, 320), ['b', 'c', 'd'],
        ['Linje a är vågrät.', target === 'vinkelrät' ? 'En vinkelrät linje mot a går rakt upp och ned.' : 'En parallell linje till a är också vågrät.', `Linje ${right}.`],
        { [nd]: 'Linje ' + nd + ' är sned – den är varken parallell eller vinkelrät mot a.' }),
      steps: [S('Linje:', right)]
    };
  }

  // ===================================================================
  // Empire State: Utvikta kroppar (nät)
  // ===================================================================
  const NET_OK = [[[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], [[2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]]];
  const NET_BAD = [[[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [2, 0]], [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]]];
  function netSvg(cells, s, ox, oy, col) { return cells.map(([x, y]) => `<rect x="${ox + x * s}" y="${oy + y * s}" width="${s}" height="${s}" fill="${col}" stroke="#0f172a" stroke-width="2"/>`).join(''); }
  function shapeNet(kind) {
    const s = 26;
    if (kind === 'kub') return svg(140, 100, netSvg(NET_OK[0], s, 10, 10, 'rgba(56,189,248,0.55)'), 200);
    if (kind === 'rätblock') return svg(220, 130, `<rect x="40" y="10" width="80" height="26" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><rect x="0" y="36" width="40" height="50" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/><rect x="40" y="36" width="80" height="50" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><rect x="120" y="36" width="40" height="50" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/><rect x="160" y="36" width="80" height="50" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><rect x="40" y="86" width="80" height="26" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/>`, 260);
    if (kind === 'pyramid') return svg(160, 160, `<rect x="55" y="55" width="50" height="50" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/><polygon points="55,55 105,55 80,10" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><polygon points="105,55 105,105 150,80" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><polygon points="55,105 105,105 80,150" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><polygon points="55,55 55,105 10,80" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/>`, 170);
    if (kind === 'cylinder') return svg(200, 150, `<circle cx="100" cy="22" r="18" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/><rect x="43" y="40" width="114" height="70" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><circle cx="100" cy="128" r="18" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/>`, 200);
    return svg(220, 120, `<polygon points="10,100 50,30 90,100" fill="rgba(56,189,248,0.55)" stroke="#0f172a" stroke-width="2"/><rect x="90" y="30" width="60" height="70" fill="rgba(251,191,36,0.6)" stroke="#0f172a" stroke-width="2"/><rect x="30" y="100" width="60" height="0" fill="none"/><polygon points="150,100 190,30 150,30" fill="none"/>`, 220);
  }
  const FACES = { kub: 6, 'rätblock': 6, pyramid: 5, cylinder: 3 };
  function buildUtvikt(niva) {
    if (niva < 3) {
      const k = pick(['kub', 'rätblock', 'pyramid', 'cylinder']);
      if (niva === 1) return {
        sig: 'k' + k, kind: 'vilken',
        task: choiceTask(k, 'Nätet viks ihop till en kropp. Vilken kropp blir det?', shapeNet(k), ['kub', 'rätblock', 'pyramid', 'cylinder'],
          ['Titta på formerna i nätet: kvadrater, rektanglar, trianglar eller cirklar?', k === 'cylinder' ? 'Två cirklar och en rektangel som rullas ihop.' : k === 'pyramid' ? 'En kvadrat i botten och trianglar som möts i en topp.' : k === 'kub' ? 'Sex lika stora kvadrater.' : 'Sex rektanglar – motsatta sidor är lika.', `Det blir en ${k}.`],
          { kub: 'En kub har sex LIKA stora kvadrater.', 'rätblock': 'Ett rätblock har rektanglar, inte bara kvadrater.', pyramid: 'En pyramid har trianglar som möts i en spets.', cylinder: 'En cylinder har två cirklar.' }),
        steps: [S('Antal ytor i nätet =', FACES[k])]
      };
      return {
        sig: 'f' + k, kind: 'ytor',
        task: numTask(FACES[k], 'Hur många ytor (sidoytor) får kroppen när nätet viks ihop?', shapeNet(k),
          ['Varje bit i nätet blir en yta på kroppen.', 'Räkna bitarna i nätet.', `${FACES[k]} ytor.`], []),
        steps: [S('Antal ytor =', FACES[k])]
      };
    }
    const good = pick(NET_OK), bads = shuffle(NET_BAD).slice(0, 2);
    const order = shuffle([['ok', good], ['x', bads[0]], ['x', bads[1]]]);
    const labels = ['A', 'B', 'C'];
    const right = labels[order.findIndex((o) => o[0] === 'ok')];
    const s = 18;
    const body = order.map((o, i) => netSvg(o[1], s, 10 + i * 110, 14, 'rgba(56,189,248,0.55)') + T(50 + i * 110, 112, labels[i], '#fbbf24', 15)).join('');
    return {
      sig: 'n' + JSON.stringify(order.map((o) => o[1])), kind: 'kubnat',
      task: choiceTask(right, 'Bara ett av näten kan vikas ihop till en kub. Vilket?', svg(340, 120, body, 420), labels,
        ['En kub har 6 ytor: botten, lock och 4 sidor runt om.', 'Om fyra rutor bildar en kvadrat (2 × 2) går det inte. Inte heller om fem rutor ligger på rad.', `Nät ${right} blir en kub.`],
        Object.fromEntries(labels.filter((l) => l !== right).map((l) => [l, 'Försök vika i tanken: två ytor hamnar på samma ställe och en sida blir öppen.']))),
      steps: [S('Nät:', right)]
    };
  }

  // ===================================================================
  // Empire State: Spegla i rutnät
  // ===================================================================
  function mirrorGrid(n, line, pts, ask) {
    const c = 26, o = 24, W = o + n * c + 12;
    let b = '';
    for (let i = 0; i <= n; i++) b += `<line x1="${o + i * c}" y1="${o}" x2="${o + i * c}" y2="${o + n * c}" stroke="#334155"/><line x1="${o}" y1="${o + i * c}" x2="${o + n * c}" y2="${o + i * c}" stroke="#334155"/>`;
    for (let i = 0; i < n; i++) { b += T(o + i * c + c / 2, o - 8, i + 1, '#94a3b8', 10); b += T(o - 10, o + i * c + c / 2 + 4, i + 1, '#94a3b8', 10); }
    if (line.dir === 'v') b += `<line x1="${o + line.at * c}" y1="${o - 4}" x2="${o + line.at * c}" y2="${o + n * c + 4}" stroke="#f472b6" stroke-width="4" stroke-dasharray="8 5"/>`;
    else b += `<line x1="${o - 4}" y1="${o + line.at * c}" x2="${o + n * c + 4}" y2="${o + line.at * c}" stroke="#f472b6" stroke-width="4" stroke-dasharray="8 5"/>`;
    pts.forEach((p, i) => { b += `<rect x="${o + (p[0] - 1) * c + 3}" y="${o + (p[1] - 1) * c + 3}" width="${c - 6}" height="${c - 6}" rx="4" fill="${i === ask ? '#fbbf24' : '#38bdf8'}"/>`; });
    return svg(W, W, b, 300);
  }
  function buildSpegla(niva) {
    const n = 10;
    const dir = niva === 1 ? 'v' : pick(['v', 'h']);
    const at = rnd(4, 6);
    const cnt = niva === 3 ? 3 : 1;
    const pts = [];
    while (pts.length < cnt) {
      const a = rnd(Math.max(1, at - 4, 2 * at - 9), at), b = rnd(2, 9);
      const p = dir === 'v' ? [a, b] : [b, a];
      if (!pts.some((q) => q[0] === p[0] && q[1] === p[1])) pts.push(p);
    }
    const ask = cnt === 1 ? 0 : rnd(0, cnt - 1);
    const p = pts[ask];
    // ruta k (1-index) spänner [k-1, k]; spegelbild över linjen vid "at": k' = 2·at − k + 1
    const mir = dir === 'v' ? [2 * at - p[0] + 1, p[1]] : [p[0], 2 * at - p[1] + 1];
    const askCol = dir === 'v';
    const ans = askCol ? mir[0] : mir[1];
    const dist = askCol ? at - p[0] + 1 : at - p[1] + 1;
    return {
      sig: dir + at + JSON.stringify(pts) + ask, kind: 'm' + dir + niva,
      task: numTask(ans, `Spegla den gula rutan i den rosa spegellinjen. I vilken ${askCol ? 'kolumn (nummer upptill)' : 'rad (nummer till vänster)'} hamnar spegelbilden?`, mirrorGrid(n, { dir, at }, pts, ask),
        ['Spegelbilden ligger lika långt från spegellinjen – fast på andra sidan.', `Den gula rutan ligger ${dist} ${dist === 1 ? 'ruta' : 'rutor'} från linjen. Räkna lika många rutor på andra sidan.`, `${askCol ? 'Kolumn' : 'Rad'} ${ans}.`],
        [[askCol ? p[0] : p[1], 'Spegelbilden ligger på andra sidan linjen.'], [ans + 1, 'Räknade en ruta för mycket – börja räkna direkt vid linjen.'], [ans - 1, 'Räknade en ruta för lite.']]),
      steps: [S('Rutor till linjen =', dist), S(askCol ? 'Kolumn =' : 'Rad =', ans)]
    };
  }

  // ===================================================================
  // Hamnen: Rätblockets volym
  // ===================================================================
  function boxSvg(l, b, h, unit, cubes) {
    const s = cubes ? 22 : Math.min(26, 160 / Math.max(l, h, b)), dx = 0.5 * s, dy = 0.4 * s;
    const ox = 30, oy = 20 + b * dy;
    let body = '';
    const face = (pts, col) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${col}" stroke="#0f172a" stroke-width="${cubes ? 1.5 : 2}"/>`;
    if (cubes) {
      for (let z = 0; z < h; z++) for (let y = b - 1; y >= 0; y--) for (let x = 0; x < l; x++) {
        const X = ox + x * s + y * dx, Y = oy + (h - 1 - z) * s - y * dy;
        if (y === 0) body += face([[X, Y], [X + s, Y], [X + s, Y + s], [X, Y + s]], 'rgba(56,189,248,0.75)');
        if (z === h - 1) body += face([[X, Y], [X + dx, Y - dy], [X + s + dx, Y - dy], [X + s, Y]], 'rgba(125,211,252,0.85)');
        if (x === l - 1) body += face([[X + s, Y], [X + s + dx, Y - dy], [X + s + dx, Y + s - dy], [X + s, Y + s]], 'rgba(14,116,144,0.85)');
      }
    } else {
      const W = l * s, H = h * s, Bx = b * dx, By = b * dy;
      body += face([[ox, oy], [ox + W, oy], [ox + W, oy + H], [ox, oy + H]], 'rgba(56,189,248,0.6)');
      body += face([[ox, oy], [ox + Bx, oy - By], [ox + W + Bx, oy - By], [ox + W, oy]], 'rgba(125,211,252,0.7)');
      body += face([[ox + W, oy], [ox + W + Bx, oy - By], [ox + W + Bx, oy + H - By], [ox + W, oy + H]], 'rgba(14,116,144,0.8)');
      body += T(ox + W / 2, oy + H + 16, `${sv(l)} ${unit}`, '#fbbf24', 13) + T(ox + W + Bx + 6, oy + H / 2 - By / 2, `${sv(h)} ${unit}`, '#fbbf24', 13, 'start') + T(ox + W + Bx / 2 + 4, oy + H - By / 2 + 18, `${sv(b)} ${unit}`, '#fbbf24', 13, 'start');
    }
    const W = ox + l * s + b * dx + 70, Hh = oy + h * s + 30;
    return svg(W, Hh, body, Math.min(360, W * 1.2));
  }
  function buildRatblock(niva) {
    if (niva === 1) {
      const l = rnd(2, 4), b = rnd(1, 3), h = rnd(1, 3), V = l * b * h;
      return {
        sig: 'c' + l + b + h, kind: 'kuber',
        task: numTask(V, `Lådan är byggd av lika stora kuber: ${l} i varje rad, ${b} ${b === 1 ? 'rad' : 'rader'} bakåt och ${h} ${h === 1 ? 'lager' : 'lager'}. Hur många kuber är det?`, boxSvg(l, b, h, '', true),
          ['Räkna kuberna i ett lager först.', `Ett lager: ${l} · ${b} = ${l * b} kuber.`, `${h} lager · ${l * b} = ${V} kuber.`],
          [[l + b + h, 'Lade ihop – det ska multipliceras.'], [l * h, 'Glömde raderna bakåt.']]),
        steps: [S('Kuber i ett lager =', l * b), S('Totalt =', V)],
        model: model('rutnat', { w: l, h: b, caption: `ett lager: ${l} · ${b}` })
      };
    }
    const l = rnd(2, 9), b = rnd(2, 6), h = rnd(2, 8), V = l * b * h;
    if (niva === 2) return {
      sig: 'v' + l + b + h, kind: 'vol',
      task: numTask(V, 'Hur stor är rätblockets volym? (cm³)', boxSvg(l, b, h, 'cm'),
        ['Volym = längd · bredd · höjd.', `${l} · ${b} = ${l * b} (bottenytan). Gånger höjden.`, `${l * b} · ${h} = ${V} cm³.`],
        [[l + b + h, 'Lade ihop sidorna.'], [l * b, 'Räknade bara bottenytan.'], [2 * (l * b + l * h + b * h), 'Räknade ytornas area – volym är längd · bredd · höjd.']], 'cm³'),
      steps: [S('Bottenyta =', l * b), S('Volym =', V)]
    };
    const ask = pick(['liter', 'hojd']);
    if (ask === 'liter') return {
      sig: 'l' + l + b + h, kind: 'liter',
      task: numTask(V, `Ett akvarium är ${l} dm långt, ${b} dm brett och ${h} dm högt. Hur många liter rymmer det? (1 dm³ = 1 liter)`, boxSvg(l, b, h, 'dm'),
        ['Räkna volymen i dm³ först.', `${l} · ${b} · ${h} dm³.`, `${V} dm³ = ${V} liter.`],
        [[V / 10, 'Delade med 10 – 1 dm³ är precis 1 liter.'], [V * 10, 'Multiplicerade med 10 – 1 dm³ är precis 1 liter.']], 'l'),
      steps: [S('Volym (dm³) =', V)]
    };
    return {
      sig: 'h' + l + b + h, kind: 'hojd',
      task: numTask(h, `En låda har volymen ${V} cm³. Den är ${l} cm lång och ${b} cm bred. Hur hög är den?`, '',
        ['Volym = bottenyta · höjd.', `Bottenyta = ${l} · ${b} = ${l * b} cm².`, `Höjd = ${V} / ${l * b} = ${h} cm.`],
        [[V / l, 'Delade bara med längden.'], [V - l * b, 'Drog ifrån – det ska delas.']], 'cm'),
      steps: [S('Bottenyta =', l * b), S('Höjd =', h)]
    };
  }

  // ===================================================================
  // Hamnen: Tidtabeller
  // ===================================================================
  const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  function buildTidtabell(niva) {
    const stops = shuffle(['Hamnen', 'Torget', 'Parken', 'Museet', 'Stationen', 'Bron']).slice(0, 4);
    const gaps = [rnd(3, 9), rnd(4, 12), rnd(5, 15)];
    const deps = [], first = 7 * 60 + rnd(0, 5) * 5, every = pick([15, 20, 30]);
    for (let k = 0; k < 4; k++) deps.push(first + k * every);
    const at = (d, s) => d + gaps.slice(0, s).reduce((a, b) => a + b, 0);
    const tbl = table(['Hållplats'].concat(deps.map((_, k) => 'Tur ' + (k + 1))), stops.map((s, i) => [s].concat(deps.map((d) => hm(at(d, i))))));
    const pre = 'Färjebolagets tidtabell:';
    if (niva === 1) {
      const k = rnd(0, 3), s = rnd(1, 3);
      const right = hm(at(deps[k], s));
      const opts = shuffle([right, hm(at(deps[k], s - 1)), hm(at(deps[k === 3 ? 2 : k + 1], s)), hm(at(deps[k], s) + 10)].filter((v, i, a) => a.indexOf(v) === i));
      return {
        sig: 'r' + stops.join() + deps[0] + k + s, kind: 'las',
        task: choiceTask(right, `Båten som går från ${stops[0]} kl. ${hm(deps[k])}. När kommer den till ${stops[s]}?`, pre + tbl, opts,
          ['Leta upp kolumnen där båten går från ' + stops[0] + ' kl. ' + hm(deps[k]) + '.', 'Följ samma kolumn nedåt till raden ' + stops[s] + '.', `Kl. ${right}.`], {}),
        steps: [S('Tur nummer =', k + 1)]
      };
    }
    if (niva === 2) {
      const s1 = rnd(0, 1), s2 = rnd(s1 + 1, 3), k = rnd(0, 3);
      const mins = at(deps[k], s2) - at(deps[k], s1);
      return {
        sig: 't' + stops.join() + gaps.join() + s1 + s2, kind: 'tid',
        task: numTask(mins, `Hur många minuter tar resan från ${stops[s1]} till ${stops[s2]}?`, pre + tbl,
          ['Välj en tur och läs av båda tiderna i samma kolumn.', `${hm(at(deps[k], s1))} till ${hm(at(deps[k], s2))}.`, `Det tar ${mins} minuter.`],
          [], 'min'),
        steps: [S('Avgång kl.', hm(at(deps[k], s1))), S('Minuter =', mins)]
      };
    }
    const s = rnd(1, 3), k = rnd(1, 3), latest = at(deps[k], s) + rnd(0, every - 1);
    const right = hm(deps[k]);
    return {
      sig: 'l' + stops.join() + deps[0] + latest + s, kind: 'senast',
      task: choiceTask(right, `Du måste vara vid ${stops[s]} senast kl. ${hm(latest)}. Vilken är den senaste båten du kan ta från ${stops[0]}?`, pre + tbl, deps.map(hm),
        [`Titta på raden ${stops[s]}. Vilka turer kommer fram kl. ${hm(latest)} eller tidigare?`, 'Av dem: välj den som går sist.', `Båten kl. ${right}.`],
        Object.fromEntries(deps.filter((d) => hm(d) !== right).map((d) => [hm(d), at(d, s) > latest ? 'Den båten kommer fram för sent.' : 'Den hinner fram – men det finns en senare båt som också hinner.']))),
      steps: [S('Ankomst med rätt båt kl.', hm(at(deps[k], s)))]
    };
  }

  // ===================================================================
  // Hamnen: Äldre mått
  // ===================================================================
  function buildAldre(niva) {
    if (niva === 1) {
      const q = pick([['fot', 'tum', 12, 'fot', 'tum'], ['aln', 'fot', 2, 'alnar', 'fot'], ['famn', 'alnar', 3, 'famnar', 'alnar']]);
      const n = rnd(2, 6);
      return {
        sig: 'a' + q[0] + n, kind: q[0],
        task: numTask(n * q[2], `Förr mätte man med kroppen. 1 ${q[0]} = ${q[2]} ${q[1]}. Hur många ${q[1]} är ${n} ${q[3]}?`, '',
          [`Varje ${q[0]} är ${q[2]} ${q[1]}.`, `${n} · ${q[2]}`, `${n * q[2]} ${q[1]}.`],
          [[n + q[2], 'Lade ihop – det ska multipliceras.']]),
        steps: [S(`${n} · ${q[2]} =`, n * q[2])]
      };
    }
    if (niva === 2) {
      const q = pick([['fot', 30], ['aln', 60], ['tum', 2.5]]);
      const n = q[0] === 'tum' ? pick([4, 6, 8, 10, 12]) : rnd(2, 8);
      const ans = r2(n * q[1]);
      return {
        sig: 'c' + q[0] + n, kind: 'cm' + q[0],
        task: numTask(sv(ans), `1 ${q[0]} är ungefär ${sv(q[1])} cm. Ungefär hur många cm är ${n} ${q[0] === 'aln' ? 'alnar' : q[0]}?`, '',
          [`Varje ${q[0]} är ungefär ${sv(q[1])} cm.`, `${n} · ${sv(q[1])}`, `Ungefär ${sv(ans)} cm.`],
          [[n + q[1], 'Lade ihop – det ska multipliceras.']], 'cm'),
        steps: [S(`${n} · ${sv(q[1])} =`, sv(ans))]
      };
    }
    const right = 'Kroppsmått var olika långa för olika människor';
    return {
      sig: 'h' + rnd(1, 3), kind: 'hist',
      task: choiceTask(right, 'En aln var ungefär längden från armbågen till fingertopparna. Varför bytte Sverige till meter år 1889?', '',
        shuffle([right, 'Meter är kortare än aln', 'Kungen tyckte inte om tum', 'Man kunde inte mäta med aln']),
        ['Tänk på två personer som mäter samma bräda med sina egna armar.', 'Har alla lika långa armar?', 'Kroppsmått var olika för olika personer. Med meter mäter alla exakt lika.'],
        { 'Meter är kortare än aln': 'En meter är faktiskt längre än en aln (ca 60 cm).', 'Man kunde inte mäta med aln': 'Man mätte med aln i hundratals år – men alla fick inte samma svar.' }),
      steps: [S('Ungefär hur många cm var en aln?', 60)]
    };
  }

  // ===================================================================
  // Daily Bugle: Simulera försök (relativ frekvens)
  // ===================================================================
  function buildSimulera(niva) {
    if (niva === 1) {
      const n = pick([20, 30, 40, 50]), k = rnd(Math.round(n * 0.35), Math.round(n * 0.65));
      return {
        sig: 'm' + n + k, kind: 'mynt',
        task: numTask(n - k, `Ned singlade slant ${n} gånger. Det blev krona ${k} gånger. Hur många gånger blev det klave?`, table(['Utfall', 'Antal'], [['Krona', String(k)], ['Klave', '?'], ['Totalt', String(n)]]),
          ['Krona + klave = alla kast.', `${n} − ${k}`, `${n - k} gånger klave.`], [[n + k, 'Lade ihop – klave är det som är kvar.']]),
        steps: [S(`${n} − ${k} =`, n - k)]
      };
    }
    if (niva === 2) {
      const n = pick([20, 25, 50, 100]), k = Math.round(n * pick([0.1, 0.12, 0.16, 0.2, 0.24, 0.3]));
      const pct = Math.round(k / n * 100);
      return {
        sig: 'r' + n + k, kind: 'relf',
        task: numTask(pct, `Gwen kastade en tärning ${n} gånger. Sexan kom ${k} gånger. Hur många procent av kasten blev en sexa (relativ frekvens)?`, '',
          ['Relativ frekvens = antal gånger / antal försök.', `${k}/${n} = ? / 100`, `${k} av ${n} = ${pct} %.`],
          [[k, 'Svarade med antalet – frågan gäller procent av alla kast.']], '%'),
        steps: [S(`${k}/${n} i procent =`, pct)]
      };
    }
    const sides = pick([6, 4, 10]), tot = pick([60, 120, 300, 600].filter((t) => t % sides === 0));
    return {
      sig: 'v' + sides + tot, kind: 'vant',
      task: numTask(tot / sides, `Ett snurrhjul har ${sides} lika stora fält. Ett av dem är rött. Ungefär hur många gånger väntar du dig rött om du snurrar ${tot} gånger?`, '',
        [`Chansen för rött är 1 av ${sides}.`, `${tot} / ${sides}`, `Ungefär ${tot / sides} gånger.`],
        [[sides, 'Svarade med antalet fält.'], [tot - tot / sides, 'Räknade gångerna det INTE blir rött.']]),
      steps: [S(`${tot} / ${sides} =`, tot / sides)]
    };
  }

  // ===================================================================
  // Daily Bugle: Chans och risk i vardagen
  // ===================================================================
  function buildRisk(niva) {
    if (niva === 1) {
      const p = pick([10, 20, 30, 40, 60, 70, 80]);
      return {
        sig: 'r' + p, kind: 'mot',
        task: numTask(100 - p, `Väderappen säger att risken för regn i morgon är ${p} %. Hur stor är chansen att det INTE regnar?`, '',
          ['Regn och inte regn är tillsammans 100 %.', `100 − ${p}`, `${100 - p} %.`], [[p, 'Det är risken för regn – frågan gäller att det inte regnar.']], '%'),
        steps: [S(`100 − ${p} =`, 100 - p)],
        model: model('stapelmodell', { parts: [{ value: p, label: p + ' % regn' }, { value: 100 - p, label: '?', shade: true }], totalLabel: '100 %' })
      };
    }
    if (niva === 2) {
      const n = pick([4, 5, 10, 20, 25, 50]), pct = 100 - 100 / n;
      return {
        sig: 'l' + n, kind: 'lott',
        task: numTask(pct, `1 lott av ${n} vinner. Hur många procent är risken att INTE vinna?`, '',
          [`Chansen att vinna är 1 av ${n} = ${100 / n} %.`, `100 − ${100 / n}`, `${pct} %.`], [[100 / n, 'Det är chansen att vinna.']], '%'),
        steps: [S('Chans att vinna (%) =', 100 / n), S('Risk att inte vinna (%) =', pct)]
      };
    }
    const a = pick([20, 25, 50]), b = pick([2, 3, 5, 10]), c = pick([1, 2, 4]);
    const vals = { A: 100 / a, B: b, C: c * 10 };
    const opts = [['A', `1 av ${a}`], ['B', `${b} %`], ['C', `0,${c}`]];
    const min = Object.keys(vals).reduce((m, k) => vals[k] < vals[m] ? k : m, 'A');
    if (Object.values(vals).filter((v) => v === vals[min]).length > 1) return buildRisk(niva);
    return {
      sig: 'j' + a + b + c, kind: 'jmf',
      task: choiceTask(min, `Tre cykelvägar har olika risk för punktering: A: 1 av ${a}, B: ${b} %, C: 0,${c}. Vilken väg har MINST risk?`, '', ['A', 'B', 'C'],
        ['Skriv om alla risker i procent så går de att jämföra.', `A: 1 av ${a} = ${vals.A} %. C: 0,${c} = ${vals.C} %.`, `Minst risk: ${min} (${vals[min]} %).`],
        Object.fromEntries(['A', 'B', 'C'].filter((k) => k !== min).map((k) => [k, `${k} är ${vals[k]} % – skriv om alla i procent och jämför.`]))),
      steps: [S('A i procent =', vals.A), S('C i procent =', vals.C)]
    };
  }

  // ===================================================================
  // Daily Bugle: Rita eget diagram
  // ===================================================================
  function barSvg(cats, vals, step, label) {
    const max = step * 10, H = 120, ox = 34, bw = 30, gap = 18, W = ox + cats.length * (bw + gap) + 10;
    let b = '';
    for (let i = 0; i <= 10; i += 2) { const y = 14 + H - i / 10 * H; b += `<line x1="${ox}" y1="${y}" x2="${W - 6}" y2="${y}" stroke="#334155"/>` + T(ox - 4, y + 4, i * step, '#94a3b8', 9, 'end'); }
    cats.forEach((c, i) => { const h = vals[i] / max * H; b += `<rect x="${ox + 8 + i * (bw + gap)}" y="${14 + H - h}" width="${bw}" height="${h}" fill="#38bdf8"/>` + T(ox + 8 + i * (bw + gap) + bw / 2, 14 + H + 14, c, '#cbd5e1', 10); });
    if (label) b += T(W / 2, 166, label, '#fbbf24', 14);
    return svg(W, label ? 172 : 152, b, 220);
  }
  function buildRita(niva) {
    const cats = shuffle(['Fotboll', 'Simning', 'Dans', 'Gaming', 'Ridning']).slice(0, 4).map((c) => c.slice(0, 6));
    if (niva === 1) {
      const step = 2, vals = cats.map(() => rnd(1, 9) * 2);
      if (new Set(vals).size < 4) return buildRita(niva);
      const w1 = vals.slice(); [w1[0], w1[1]] = [w1[1], w1[0]];
      const w2 = vals.map((v, i) => i === 2 ? Math.min(20, v + 4) : v);
      const charts = shuffle([['ok', vals], ['x', w1], ['x', w2]]);
      const L = ['A', 'B', 'C'];
      const right = L[charts.findIndex((c) => c[0] === 'ok')];
      return {
        sig: 'v' + vals.join(), kind: 'valj',
        task: choiceTask(right, 'Klassen röstade om favoritaktivitet. Vilket stapeldiagram visar tabellen rätt?', table(cats, [vals.map(String)]) + `<div class="grid grid-cols-3 gap-1 mt-2">${charts.map((c, i) => barSvg(cats, c[1], step, L[i])).join('')}</div>`, L,
          ['Jämför stapel för stapel med tabellen.', `${cats[0]} ska vara ${vals[0]} och ${cats[2]} ska vara ${vals[2]}.`, `Diagram ${right}.`],
          Object.fromEntries(L.filter((l) => l !== right).map((l) => [l, 'Kolla varje stapel mot tabellen – en stapel har fel höjd.']))),
        steps: [S(`Höjd på stapeln för ${cats[0]} =`, vals[0])]
      };
    }
    if (niva === 2) {
      const step = pick([2, 5, 10]), v = step * rnd(2, 10);
      return {
        sig: 'h' + step + v, kind: 'rutor',
        task: numTask(v / step, `Du ritar ett stapeldiagram där varje ruta på y-axeln är värd ${step}. Hur många rutor hög ska stapeln vara för värdet ${v}?`, '',
          [`En ruta = ${step}.`, `${v} / ${step}`, `${v / step} rutor.`], [[v, 'Svarade med värdet – frågan gäller antal rutor.'], [v * step, 'Multiplicerade – det ska delas.']]),
        steps: [S(`${v} / ${step} =`, v / step)]
      };
    }
    const max = rnd(36, 190), right = max <= 50 ? '5' : max <= 100 ? '10' : '20';
    return {
      sig: 'g' + max, kind: 'grad',
      task: choiceTask(right, `Det största värdet i tabellen är ${max}. Y-axeln har 10 rutor. Vilken gradering (värde per ruta) passar bäst?`, '', ['1', '5', '10', '20'],
        ['Hela axeln (10 rutor) måste räcka till det största värdet – men inte vara alldeles för lång.', `Med gradering g blir axeln 10 · g lång. Den ska vara minst ${max}.`, `${right} per ruta → axeln går till ${10 * Number(right)}.`],
        { 1: 'Axeln räcker bara till 10.', 20: max <= 100 ? 'Det räcker men staplarna blir väldigt låga.' : '', 5: max > 50 ? 'Axeln räcker bara till 50.' : '', 10: max > 100 ? 'Axeln räcker bara till 100.' : 'Det räcker – men staplarna blir låga. Finns det en mindre gradering som räcker?' }),
      steps: [S('Axeln går till =', 10 * Number(right))]
    };
  }

  // ===================================================================
  // Wall Street: De fyra räknesätten med decimaltal
  // ===================================================================
  function buildDecFyra(niva) {
    if (niva === 1) {
      const a = rnd(11, 89) / 10, b = rnd(11, 89) / 10, plus = pick([0, 1]);
      const [x, y] = plus ? [a, b] : [Math.max(a, b), Math.min(a, b)];
      const ans = r2(plus ? x + y : x - y);
      return {
        sig: (plus ? 'p' : 'm') + x + y, kind: plus ? 'p1' : 'm1',
        task: numTask(sv(ans), `${D(x)} ${plus ? '+' : '−'} ${D(y)} = ?`, big(`${D(x)} ${plus ? '+' : '−'} ${D(y)}`),
          ['Räkna heltal för sig och tiondelar för sig.', `Tiondelar: ${Math.round(x * 10) % 10} ${plus ? '+' : '−'} ${Math.round(y * 10) % 10}. Växla om det behövs.`, `${D(x)} ${plus ? '+' : '−'} ${D(y)} = ${D(ans)}.`],
          [[r2(plus ? x - y : x + y), plus ? 'Subtraherade.' : 'Adderade.']]),
        steps: [S('Svar =', D(ans))],
        model: model('positionstavla', { rows: [String(x), String(y)], decimals: 1, op: plus ? '+' : '−' })
      };
    }
    if (niva === 2) {
      const a = rnd(21, 95) / 10, b = rnd(105, 995) / 100, plus = pick([0, 1]);
      const [x, y] = plus ? [a, b] : (a > b ? [a, b] : [b, a]);
      const ans = r2(plus ? x + y : x - y);
      const naive = plus ? r2(Math.round(x * 10) / 100 + y) : null;
      return {
        sig: (plus ? 'P' : 'M') + x + y, kind: plus ? 'p2' : 'm2',
        task: numTask(sv(ans), `${D(x)} ${plus ? '+' : '−'} ${D(y)} = ?`, big(`${D(x)} ${plus ? '+' : '−'} ${D(y)}`),
          ['Ställ upp med kommatecknen under varandra. Fyll på med nolla där det fattas en siffra.', `${sv(x.toFixed(2))} ${plus ? '+' : '−'} ${sv(y.toFixed(2))}`, `= ${D(ans)}.`],
          [[naive, 'Ställde upp siffrorna längst till höger – kommatecknen ska stå under varandra.'], [r2(plus ? x - y : x + y), plus ? 'Subtraherade.' : 'Adderade.']]),
        steps: [S(`${sv(x.toFixed(2))} ${plus ? '+' : '−'} ${sv(y.toFixed(2))} =`, D(ans))],
        model: model('positionstavla', { rows: [x.toFixed(2), y.toFixed(2)], decimals: 2, op: plus ? '+' : '−' })
      };
    }
    const d = rnd(2, 6), q = rnd(11, 99) / 10, n = r2(q * d);
    if (Number.isInteger(n)) return buildDecFyra(niva);
    return {
      sig: 'd' + n + d, kind: 'div',
      task: numTask(sv(q), `${D(n)} / ${d} = ?`, big(`${D(n)} / ${d}`),
        ['Dela heltalet först, sedan tiondelarna.', `Tänk i tiondelar: ${D(n)} = ${Math.round(n * 10)} tiondelar. ${Math.round(n * 10)} / ${d} = ${Math.round(q * 10)} tiondelar.`, `= ${D(q)}.`],
        [[Math.round(q * 10), 'Glömde decimaltecknet – svaret är i tiondelar.'], [r2(n * d), 'Multiplicerade.']]),
      steps: [S(`${Math.round(n * 10)} tiondelar / ${d} =`, Math.round(q * 10) + ' tiondelar'), S('Svar =', D(q))]
    };
  }

  // ===================================================================
  // Wall Street: Prefix (kilo, hekto, deci, centi, milli)
  // ===================================================================
  const PREF = [['kilo', 1000, 'tusen'], ['hekto', 100, 'hundra'], ['deci', 0.1, 'tiondel'], ['centi', 0.01, 'hundradel'], ['milli', 0.001, 'tusendel']];
  function buildPrefix(niva) {
    if (niva === 1) {
      const p = pick(PREF);
      const right = p[2];
      return {
        sig: 'b' + p[0], kind: 'bet',
        task: choiceTask(right, `Vad betyder förstavelsen "${p[0]}" i till exempel ${p[0]}meter?`, '', shuffle(PREF.map((x) => x[2])),
          ['Kilo och hekto gör enheten större. Deci, centi och milli gör den mindre.', `1 ${p[0]}meter = ${sv(p[1])} meter.`, `${p[0]} betyder ${right}.`],
          {}),
        steps: [S(`1 ${p[0]}gram = ? gram`, sv(p[1]))]
      };
    }
    const unit = pick([['m', 'meter'], ['g', 'gram'], ['l', 'liter']]);
    const pool = unit[0] === 'l' ? PREF.filter((p) => p[1] < 1) : unit[0] === 'g' ? PREF.filter((p) => p[0] !== 'deci' && p[0] !== 'centi') : PREF.filter((p) => p[0] !== 'hekto');
    const p = pick(pool);
    const sym = { kilo: 'k', hekto: 'h', deci: 'd', centi: 'c', milli: 'm' }[p[0]];
    const n = niva === 2 ? (p[1] > 1 ? rnd(2, 9) : pick([100, 200, 500, 1000, 50])) : (p[1] > 1 ? rnd(12, 95) / 10 : rnd(3, 950));
    const ans = r2(n * p[1] * 1000) / 1000;
    const ansStr = sv(Math.round(ans * 1000) / 1000);
    return {
      sig: p[0] + unit[0] + n, kind: p[1] > 1 ? 'upp' : 'ned',
      task: numTask(ansStr, `${sv(n)} ${sym}${unit[0]} = ? ${unit[0]}`, big(`${sv(n)} ${sym}${unit[0]} = ? ${unit[0]}`),
        [`${p[0]} betyder ${p[2]}: 1 ${sym}${unit[0]} = ${sv(p[1])} ${unit[0]}.`, p[1] > 1 ? `${sv(n)} · ${p[1]}` : `${sv(n)} / ${Math.round(1 / p[1])}`, `${ansStr} ${unit[0]}.`],
        [[r2(p[1] > 1 ? n / p[1] : n * Math.round(1 / p[1])), 'Gick åt fel håll – blir enheten större eller mindre?']], unit[0]),
      steps: [S('Svar =', ansStr)],
      model: model('enhetstrappa', { units: [{ u: 'k' + unit[0] }, { u: 'h' + unit[0], f: 10 }, { u: unit[0], f: 100 }, { u: 'd' + unit[0], f: 10 }, { u: 'c' + unit[0], f: 10 }, { u: 'm' + unit[0], f: 10 }], from: sym + unit[0], to: unit[0] })
    };
  }

  // ===================================================================
  // Coney Island: Graf från tabell
  // ===================================================================
  function miniGraph(pts, step, n, label, line) {
    const c = 16, x0 = 26, y0 = 8, W = x0 + n * c + 10, H = y0 + n * c + 30;
    const X = (v) => x0 + v * c, Y = (v) => y0 + n * c - v / step * c;
    let b = '';
    for (let i = 0; i <= n; i++) { b += `<line x1="${X(i)}" y1="${y0}" x2="${X(i)}" y2="${y0 + n * c}" stroke="#1e293b"/><line x1="${x0}" y1="${y0 + i * c}" x2="${x0 + n * c}" y2="${y0 + i * c}" stroke="#1e293b"/>`; }
    for (let i = 0; i <= n; i += 2) { b += T(X(i), y0 + n * c + 12, i, '#94a3b8', 9) + T(x0 - 4, Y(i * step) + 3, i * step, '#94a3b8', 9, 'end'); }
    b += `<line x1="${x0}" y1="${y0 + n * c}" x2="${x0 + n * c}" y2="${y0 + n * c}" stroke="#e2e8f0" stroke-width="1.5"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 + n * c}" stroke="#e2e8f0" stroke-width="1.5"/>`;
    if (line) b += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(pts[pts.length - 1][0])}" y2="${Y(pts[pts.length - 1][1])}" stroke="#38bdf8" stroke-width="2"/>`;
    pts.forEach((p) => { b += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="#fbbf24"/>`; });
    if (label) b += T(W / 2, H - 2, label, '#fbbf24', 13);
    return svg(W, H, b, 220);
  }
  function buildGrafTabell(niva) {
    const k = pick([1, 2, 3, 4, 5]), step = k <= 2 ? 2 : 5;
    const xs = [1, 2, 3, 4];
    const tbl = table(['Antal (x)'].concat(xs.map(String)), [['Pris (y)'].concat(xs.map((x) => String(k * x)))]);
    if (niva === 1) {
      const x = rnd(5, 7);
      return {
        sig: 'p' + k + x, kind: 'punkt',
        task: numTask(k * x, `Tabellen visar ett proportionellt samband. Du ska rita punkten för x = ${x} i grafen. Vilket y-värde har punkten?`, tbl,
          ['Hur mycket ökar y när x ökar med 1?', `y = ${k} · x.`, `${k} · ${x} = ${k * x}.`], [[k * 4 + 1, 'Lade till 1 – y ökar med ' + k + ' för varje steg.']]),
        steps: [S('y ökar per steg med', k), S(`y för x = ${x} =`, k * x)]
      };
    }
    if (niva === 2) {
      const pts = xs.map((x) => [x, k * x]);
      const w1 = xs.map((x) => [x, k * x + step]), w2 = xs.map((x) => [x, Math.max(0, k * x + (x % 2 ? step : -step))]);
      const opts = shuffle([['ok', pts], ['x', w1], ['x', w2]]);
      const L = ['A', 'B', 'C'];
      const right = L[opts.findIndex((o) => o[0] === 'ok')];
      return {
        sig: 'g' + k + opts.map((o) => o[0]).join(''), kind: 'valj',
        task: choiceTask(right, 'Vilken graf visar tabellen?', tbl + `<div class="grid grid-cols-3 gap-1 mt-2">${opts.map((o, i) => miniGraph(o[1], step, 10, L[i])).join('')}</div>`, L,
          ['Kontrollera en punkt i taget: gå till x och läs av y.', `Punkten (1, ${k}) och punkten (4, ${4 * k}) ska finnas.`, `Graf ${right}.`],
          Object.fromEntries(L.filter((l) => l !== right).map((l) => [l, 'Läs av punkterna – stämmer de med tabellen?']))),
        steps: [S('y när x = 4:', 4 * k)]
      };
    }
    const x = pick([8, 9, 10, 12]);
    const pts = [[0, 0], [2, 2 * k], [4, 4 * k]];
    return {
      sig: 'f' + k + x, kind: 'fortsatt',
      task: numTask(k * x, `Grafen är en rät linje genom origo och fortsätter likadant. Vilket y-värde har den när x = ${x}?`, miniGraph(pts, step, 10, '', true),
        ['Läs av en punkt på linjen, till exempel x = 2.', `När x = 2 är y = ${2 * k}. Alltså y = ${k} · x.`, `${k} · ${x} = ${k * x}.`],
        [[2 * k + x, 'Lade till – i ett proportionellt samband multiplicerar man.']]),
      steps: [S('y när x = 2:', 2 * k), S(`y när x = ${x}:`, k * x)]
    };
  }

  // ===================================================================
  // Oscorp Tower: Vilken fråga passar uträkningen?
  // ===================================================================
  function buildEgenFraga(niva) {
    const sc = pick([
      () => { const n = rnd(3, 8), p = rnd(12, 45); return { ctx: `En biljett till Oscorps museum kostar ${p} kr. ${n} kompisar ska gå dit.`, calc: `${n} · ${p} = ${n * p}`, right: 'Hur mycket kostar biljetterna tillsammans?', wrong: ['Hur många kompisar ska gå till museet?', `Hur mycket mer kostar ${n} biljetter än 1 biljett?`, 'Hur mycket kostar en biljett?'] }; },
      () => { const t = rnd(40, 90), u = rnd(5, 30); return { ctx: `Spider-Man har ${t} meter nät. Han använder ${u} meter.`, calc: `${t} − ${u} = ${t - u}`, right: 'Hur mycket nät har han kvar?', wrong: ['Hur mycket nät har han totalt?', 'Hur mycket nät använder han?', `Hur många gånger kan han använda ${u} meter?`] }; },
      () => { const n = rnd(3, 6), k = rnd(4, 9); return { ctx: `${n * k} drönare ska delas lika på ${n} lag.`, calc: `${n * k} / ${n} = ${k}`, right: 'Hur många drönare får varje lag?', wrong: ['Hur många lag finns det?', 'Hur många drönare finns det totalt?', `Hur många drönare blir över?`] }; },
      () => { const a = rnd(120, 300), b = rnd(80, 200); return { ctx: `Taket på Oscorp Tower är ${a} m högt. Daily Bugle är ${b} m högt.`, calc: `${a} − ${b} = ${a - b}`, right: 'Hur mycket högre är Oscorp Tower?', wrong: ['Hur höga är husen tillsammans?', 'Hur högt är Daily Bugle?', 'Hur många hus finns det?'] }; },
      () => { const s = rnd(2, 5), t = rnd(10, 30); return { ctx: `Miles springer ${s} km varje dag i ${t} dagar.`, calc: `${s} · ${t} = ${s * t}`, right: 'Hur långt springer han totalt?', wrong: ['Hur många dagar springer han?', 'Hur långt springer han per dag?', 'Hur långt har han kvar?'] }; }
    ])();
    const nOpts = niva === 1 ? 2 : niva === 2 ? 3 : 4;
    const opts = shuffle([sc.right].concat(shuffle(sc.wrong).slice(0, nOpts - 1)));
    return {
      sig: sc.ctx, kind: 'f' + niva,
      task: choiceTask(sc.right, `${sc.ctx} Någon räknade så här: ${sc.calc}. Vilken fråga besvarar uträkningen?`, big(sc.calc, 'text-cyan-300'), opts,
        ['Titta på räknesättet: plus = tillsammans, minus = skillnad eller kvar, gånger = flera lika, delat = dela lika.', `Uträkningen är ${sc.calc}. Vad betyder svaret i berättelsen?`, `Frågan är: ${sc.right}`],
        Object.fromEntries(sc.wrong.map((w) => [w, 'Svaret på den frågan står redan i texten eller kräver en annan uträkning.']))),
      steps: [S('Svaret på uträkningen =', sc.calc.split('= ')[1])]
    };
  }

  const HB = (a, b) => `<p>${a}</p><p class="mt-2">${b}</p>`;
  K.district({ id: 'level2', skills: [
    { skillId: 'geo_linjer', name: 'Punkt, linje, sträcka och stråle', lgrCategory: 'Geometri', generate: fresh(buildLinjer), handbookHtml: HB('<b>Linje</b>: oändlig åt båda håll. <b>Stråle</b>: en ändpunkt. <b>Sträcka</b>: två ändpunkter – kan mätas.', 'En <b>punkt</b> är en exakt plats och har ingen längd.') },
    { skillId: 'geo_parallell', name: 'Parallella och vinkelräta linjer', lgrCategory: 'Geometri', generate: fresh(buildParallell), handbookHtml: HB('<b>Parallella</b> linjer möts aldrig – samma avstånd hela vägen.', '<b>Vinkelräta</b> linjer möts i en rät vinkel (90°), som hörnet på ett papper.') },
    { skillId: 'geo_utvikt', name: 'Utvikta kroppar (nät)', lgrCategory: 'Geometri', generate: fresh(buildUtvikt), handbookHtml: HB('Ett <b>nät</b> är en kropp som klippts upp och vikts ut platt. Varje bit blir en yta.', 'Kub: 6 lika kvadrater. Pyramid: botten + trianglar. Cylinder: 2 cirklar + 1 rektangel.') },
    { skillId: 'geo_spegla', name: 'Spegla i rutnät', lgrCategory: 'Geometri', generate: fresh(buildSpegla), handbookHtml: HB('Spegelbilden ligger <b>lika långt</b> från spegellinjen, fast på andra sidan.', 'Räkna rutorna till linjen – och lika många rutor på andra sidan.') }
  ] });
  K.district({ id: 'd7_hamnen', skills: [
    { skillId: 'mt_ratblock', name: 'Rätblockets volym', lgrCategory: 'Geometri', generate: fresh(buildRatblock), handbookHtml: HB('Volym = längd · bredd · höjd.', '1 dm³ = 1 liter. En låda 5 dm · 4 dm · 3 dm rymmer 60 liter.') },
    { skillId: 'mt_tidtabell', name: 'Tidtabeller', lgrCategory: 'Geometri', generate: fresh(buildTidtabell), handbookHtml: HB('Varje <b>kolumn</b> är en tur. Följ kolumnen nedåt för att se när den kommer till varje hållplats.', 'Restid = ankomst − avgång, i samma kolumn.') },
    { skillId: 'mt_aldre', name: 'Äldre mått', lgrCategory: 'Geometri', generate: fresh(buildAldre), handbookHtml: HB('1 fot = 12 tum ≈ 30 cm. 1 aln = 2 fot ≈ 60 cm. 1 famn = 3 alnar ≈ 1,8 m.', 'Kroppsmått var olika för olika personer. Därför infördes metern i Sverige 1889.') }
  ] });
  K.district({ id: 'level4', skills: [
    { skillId: 'prob_simulera', name: 'Simulera försök', lgrCategory: 'Sannolikhet och statistik', generate: fresh(buildSimulera), handbookHtml: HB('<b>Relativ frekvens</b> = hur ofta något hände / antal försök.', 'Ju fler försök, desto närmare kommer den relativa frekvensen sannolikheten.') },
    { skillId: 'prob_risk', name: 'Chans och risk i vardagen', lgrCategory: 'Sannolikhet och statistik', generate: fresh(buildRisk), handbookHtml: HB('Chans + risk = 100 %. 30 % risk för regn → 70 % chans för uppehåll.', 'Jämför risker genom att skriva dem i samma form, t.ex. procent.') },
    { skillId: 'stat_rita', name: 'Rita eget diagram', lgrCategory: 'Sannolikhet och statistik', generate: fresh(buildRita), handbookHtml: HB('Välj en <b>gradering</b> så att den största stapeln får plats.', 'Varje ruta är värd lika mycket. Värde / gradering = antal rutor.') }
  ] });
  K.district({ id: 'd9_wallstreet', skills: [
    { skillId: 'dec_fyra', name: 'Räkna med decimaltal', lgrCategory: 'Taluppfattning', generate: fresh(buildDecFyra), handbookHtml: HB('Kommatecken under kommatecken! Fyll på med 0: 4,5 = 4,50.', 'Division: 7,2 / 3 = 72 tiondelar / 3 = 24 tiondelar = 2,4.') },
    { skillId: 'dec_prefix', name: 'Prefix: kilo, hekto, deci, centi, milli', lgrCategory: 'Taluppfattning', generate: fresh(buildPrefix), handbookHtml: HB('kilo = 1000, hekto = 100, deci = 1/10, centi = 1/100, milli = 1/1000.', '250 ml = 0,25 l. 3 km = 3000 m.') }
  ] });
  K.district({ id: 'level5', skills: [
    { skillId: 'rel_graf_tabell', name: 'Graf från tabell', lgrCategory: 'Samband och förändring', generate: fresh(buildGrafTabell), handbookHtml: HB('Varje kolumn i tabellen blir en punkt (x, y).', 'Ett proportionellt samband blir en rät linje genom origo.') }
  ] });
  K.district({ id: 'level6', skills: [
    { skillId: 'ps_egen_fraga', name: 'Vilken fråga passar uträkningen?', lgrCategory: 'Problemlösning', generate: fresh(buildEgenFraga), handbookHtml: HB('Räknesättet avslöjar frågan: + tillsammans, − skillnad eller kvar, · flera lika, / dela lika.', 'Fråga dig: vad betyder svaret i berättelsen?') }
  ] });
})();
