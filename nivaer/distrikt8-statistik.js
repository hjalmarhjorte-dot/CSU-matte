/* Operation Rädda Spider-Man – Distrikt 8 Daily Bugle: fler delmoment i statistik, sannolikhet och kombinatorik (Säsong 2).
   Läggs till i det befintliga distriktet level4. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, big, numTask, choiceTask, fresh } = K;
  const C = ['#fbbf24', '#38bdf8', '#f472b6', '#34d399', '#a78bfa'];
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible, Inter, sans-serif">${body}</svg>`;
  const T = (x, y, s, c, size, anchor) => `<text x="${x}" y="${y}" fill="${c || '#e2e8f0'}" font-size="${size || 12}" font-weight="bold" text-anchor="${anchor || 'middle'}">${s}</text>`;
  const HEROES = ['Spider-Man', 'Gwen', 'Miles', 'Black Cat', 'Daredevil'];

  // ===================================================================
  // 1. Frekvenstabell och streckräkning
  // ===================================================================
  const tallyTxt = (n) => '<s class="mr-2 decoration-2">||||</s>'.repeat(Math.floor(n / 5)) + '|'.repeat(n % 5);
  function buildFrekvens(niva) {
    const cats = HEROES.slice(0, niva === 1 ? 3 : 4);
    const counts = cats.map(() => rnd(2, niva === 1 ? 9 : 14));
    const i = rnd(0, cats.length - 1);
    const type = niva === 1 ? 'streck' : niva === 2 ? pick(['lista', 'streck']) : pick(['lista', 'fler', 'totalt']);
    if (type === 'lista') {
      const list = shuffle(cats.flatMap((c, k) => Array(counts[k]).fill(c)));
      return {
        sig: 'l' + counts.join('') + i, kind: 'lista',
        task: numTask(counts[i], `Daily Bugle frågade läsarna om deras favorithjälte. Svaren kom i den här ordningen. Hur många valde ${cats[i]}?`, `<div class="text-xs leading-6 text-slate-200 bg-slate-950/60 rounded-xl p-3">${list.join(', ')}</div>`,
          ['Gör en streckräkning: sätt ett streck för varje svar i rätt rad. Var femte streck dras på tvären.', `Gå igenom listan i ordning och stryk varje svar du har räknat, så att du inte räknar något två gånger.`, `${cats[i]} valdes ${counts[i]} gånger.`],
          [[counts[i] - 1, 'Missade ett svar – stryk varje svar du räknat.'], [counts[i] + 1, 'Räknade ett svar två gånger.']]),
        steps: [S(`Antal ${cats[i]} =`, counts[i])]
      };
    }
    const table = `<table class="mx-auto text-sm"><tr class="text-slate-400 text-xs"><th class="px-3 text-left">Hjälte</th><th class="px-3 text-left">Streck</th>${type === 'streck' ? '' : '<th class="px-3">Antal</th>'}</tr>${cats.map((c, k) => `<tr><td class="px-3 py-1 font-bold">${c}</td><td class="px-3 font-mono text-amber-300 text-lg">${tallyTxt(counts[k])}</td>${type === 'streck' ? '' : `<td class="px-3 text-center">${counts[k]}</td>`}</tr>`).join('')}</table><div class="text-[11px] text-slate-400 text-center mt-1">Fyra streck med ett tvärstreck = 5</div>`;
    if (type === 'streck') {
      return {
        sig: 's' + counts.join('') + i, kind: 'streck',
        task: numTask(counts[i], `Tabellen visar en streckräkning. Hur många valde ${cats[i]}?`, table,
          ['Varje knippe med ett tvärstreck är 5. Räkna knippena först, sedan de lösa strecken.', `${cats[i]}: ${Math.floor(counts[i] / 5)} knippe${Math.floor(counts[i] / 5) === 1 ? '' : 'n'} och ${counts[i] % 5} lösa streck.`, `${Math.floor(counts[i] / 5)} · 5 + ${counts[i] % 5} = ${counts[i]}.`],
          [[Math.floor(counts[i] / 5) + counts[i] % 5, 'Räknade knippet som 1 – ett knippe är 5 streck.']]),
        steps: [S('Antal femknippen · 5 =', Math.floor(counts[i] / 5) * 5), S(`Plus ${counts[i] % 5} lösa streck =`, counts[i])]
      };
    }
    if (type === 'fler') {
      let others = cats.map((_, k) => k).filter((k) => k !== i && counts[k] !== counts[i]);
      if (!others.length) { counts[(i + 1) % cats.length] += 1; others = [(i + 1) % cats.length]; }
      const j = pick(others);
      const [hi, lo] = counts[i] > counts[j] ? [i, j] : [j, i];
      const ans = counts[hi] - counts[lo];
      return {
        sig: 'f' + counts.join('') + hi + lo, kind: 'fler',
        task: numTask(ans, `Hur många fler valde ${cats[hi]} än ${cats[lo]}?`, table,
          ['"Hur många fler" betyder skillnaden – minus.', `${cats[hi]}: ${counts[hi]}. ${cats[lo]}: ${counts[lo]}.`, `${counts[hi]} − ${counts[lo]} = ${ans}.`],
          [[counts[hi] + counts[lo], 'Adderade – "hur många fler" är skillnaden.']]),
        steps: [S(`${counts[hi]} − ${counts[lo]} =`, ans)]
      };
    }
    const tot = counts.reduce((a, b) => a + b, 0);
    return {
      sig: 't' + counts.join(''), kind: 'totalt',
      task: numTask(tot, 'Hur många läsare svarade totalt?', table, ['Lägg ihop antalet för alla hjältar.', counts.join(' + '), `Totalt ${tot}.`], [[counts.length, 'Räknade raderna i stället för svaren.']]),
      steps: [S(`${counts.join(' + ')} =`, tot)]
    };
  }

  // ===================================================================
  // 2. Cirkeldiagram
  // ===================================================================
  const PIES = [[50, 25, 25], [50, 50], [25, 25, 25, 25], [50, 25, 12.5, 12.5], [75, 25], [40, 30, 20, 10], [60, 20, 20], [30, 30, 40]];
  function pie(parts, labels) {
    const cx = 100, cy = 100, r = 80; let a0 = -Math.PI / 2, s = '';
    parts.forEach((p, i) => {
      const a1 = a0 + p / 100 * 2 * Math.PI, large = p > 50 ? 1 : 0;
      s += `<path d="M ${cx} ${cy} L ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z" fill="${C[i]}" fill-opacity="0.75" stroke="#0f172a" stroke-width="2"/>`;
      const am = (a0 + a1) / 2; s += T(cx + r * 0.5 * Math.cos(am), cy + r * 0.5 * Math.sin(am) + 4, labels[i], '#0f172a', 10);
      a0 = a1;
    });
    return svg(200, 200, s, 230);
  }
  function buildCirkeldiagram(niva) {
    const parts = pick(niva === 1 ? PIES.slice(0, 5) : PIES);
    const labels = HEROES.slice(0, parts.length).map((h) => h.split(' ')[0]);
    const i = rnd(0, parts.length - 1);
    const asPct = niva === 1 || Math.random() < 0.4;
    const frac = { 50: 'hälften', 25: 'en fjärdedel', 75: 'tre fjärdedelar', 12.5: 'en åttondel' }[parts[i]];
    if (asPct) {
      return {
        sig: 'p' + parts.join('-') + i, kind: 'pct',
        task: numTask(parts[i], `Cirkeldiagrammet visar vilken hjälte läsarna gillar mest. Hur många procent valde ${labels[i]}?`, pie(parts, labels),
          ['Hela cirkeln är 100 %. En halv cirkel är 50 % och en kvarts cirkel är 25 %.', frac ? `${labels[i]}s del är ${frac} av cirkeln.` : `Jämför med en kvart (25 %) och en halv (50 %). Alla delar blir tillsammans 100 %.`, `${labels[i]}: ${parts[i]} %.`],
          [[100 - parts[i], 'Läste av resten av cirkeln.']], '%'),
        steps: [S(`${labels[i]}s andel i procent =`, parts[i])]
      };
    }
    const total = pick([40, 80, 200, 400, 120]);
    const ans = total * parts[i] / 100;
    if (!Number.isInteger(ans)) return buildCirkeldiagram(niva);
    return {
      sig: 'a' + parts.join('-') + i + total, kind: 'antal',
      task: numTask(ans, `${total} läsare svarade. Cirkeldiagrammet visar deras favoriter. Hur många valde ${labels[i]}?`, pie(parts, labels),
        ['Ta reda på hur stor del av cirkeln det är. Räkna sedan ut så stor del av alla som svarade.', `${labels[i]} har ${parts[i]} % av cirkeln.`, `${parts[i]} % av ${total} = ${ans}.`],
        [[parts[i], 'Svarade med procenten i stället för antalet personer.']]),
      steps: [S(`${labels[i]}s andel (%) =`, parts[i]), S(`${parts[i]} % av ${total} =`, ans)]
    };
  }

  // ===================================================================
  // 3. Variationsbredd
  // ===================================================================
  function buildVariationsbredd(niva) {
    const n = niva === 1 ? 5 : niva === 2 ? 7 : 9;
    const lo = niva === 3 ? -8 : 2;
    const data = Array.from({ length: n }, () => rnd(lo, niva === 1 ? 20 : 40));
    const mx = Math.max(...data), mn = Math.min(...data), ans = mx - mn;
    const T_ = (v) => (v < 0 ? '−' + (-v) : String(v));
    return {
      sig: 'v' + data.join(','), kind: 'range',
      task: numTask(ans, `En reporter mätte ${niva === 3 ? 'temperaturen (°C)' : 'hur många tidningar som såldes per timme'}: ${data.map(T_).join(', ')}. Vad är variationsbredden?`, '',
        ['Variationsbredd = största värdet − minsta värdet. Den visar hur utspridda värdena är.', `Största: ${T_(mx)}. Minsta: ${T_(mn)}.`, `${T_(mx)} − ${mn < 0 ? '(' + T_(mn) + ')' : mn} = ${ans}.`],
        [[mx, 'Svarade med största värdet – dra bort det minsta.'], [mx + mn, 'Adderade – variationsbredd är skillnaden.'], [data[data.length - 1] - data[0], 'Tog sista minus första – det ska vara största minus minsta.'], [mx - Math.abs(mn), mn < 0 ? 'Glömde att minsta värdet är negativt – avståndet går via noll.' : null]].filter((r) => r[1])),
      model: model('tallinje', { min: mn - 1, max: mx + 1, marks: [{ value: mn, label: 'min ' + T_(mn), color: '#38bdf8' }, { value: mx, label: 'max ' + T_(mx), color: '#f472b6' }], jumps: [{ from: mn, to: mx, label: '?' }] }),
      steps: [S('Största värdet =', mx), S('Minsta värdet =', mn), S(`${T_(mx)} − ${T_(mn)} =`, ans)]
    };
  }

  // ===================================================================
  // 4. Välja diagram
  // ===================================================================
  const DIAG = [
    ['Hur temperaturen ändras under ett dygn', 'Linjediagram', 'Förändring över tid visas bäst med en linje.'],
    ['Hur många tidningar som såldes varje månad under ett år', 'Linjediagram', 'Förändring över tid visas bäst med en linje.'],
    ['Hur stor del av klassen som åker buss, cyklar eller går till skolan', 'Cirkeldiagram', 'Delar av en helhet visas bäst i ett cirkeldiagram.'],
    ['Hur Spider-Mans tid fördelas på skola, jobb och hjältejobb', 'Cirkeldiagram', 'Delar av en helhet visas bäst i ett cirkeldiagram.'],
    ['Hur många elever som har olika favoritsporter', 'Stapeldiagram', 'Jämförelser mellan kategorier visas bäst med staplar.'],
    ['Hur många mål fem olika lag gjorde', 'Stapeldiagram', 'Jämförelser mellan kategorier visas bäst med staplar.']
  ];
  function buildValjaDiagram() {
    const [q, ans, why] = pick(DIAG);
    const map = { Linjediagram: 'Ett linjediagram passar när något förändras över tid.', Cirkeldiagram: 'Ett cirkeldiagram passar när man visar delar av en helhet.', Stapeldiagram: 'Ett stapeldiagram passar när man jämför olika kategorier.' };
    delete map[ans];
    return {
      sig: q, kind: 'diagram',
      task: choiceTask(ans, `Daily Bugle ska göra ett diagram som visar: ${q.toLowerCase()}. Vilken diagramtyp passar bäst?`, '', shuffle(['Linjediagram', 'Cirkeldiagram', 'Stapeldiagram']),
        ['Fråga dig: förändras något över tid? Är det delar av en helhet? Eller jämförs olika saker?', why, `${ans} passar bäst.`], map),
      steps: [S('Förändras något över tid? (ja/nej)', ans === 'Linjediagram' ? 'ja' : 'nej')]
    };
  }

  // ===================================================================
  // 5. Vilseledande diagram
  // ===================================================================
  function buildVilseledande(niva) {
    const a = rnd(102, 115), b = rnd(a + 3, a + 12), base = 100;
    const H = (v) => (v - base) / (b - base + 2) * 120;
    const bars = `<line x1="40" y1="20" x2="40" y2="150" stroke="#cbd5e1" stroke-width="2"/><line x1="40" y1="150" x2="240" y2="150" stroke="#cbd5e1" stroke-width="2"/>` +
      `<rect x="70" y="${150 - H(a)}" width="50" height="${H(a)}" fill="#38bdf8" fill-opacity="0.75"/><rect x="160" y="${150 - H(b)}" width="50" height="${H(b)}" fill="#f472b6" fill-opacity="0.75"/>` +
      T(95, 168, 'Bugle', '#e2e8f0', 11) + T(185, 168, 'Ledger', '#e2e8f0', 11) + T(34, 154, String(base), '#cbd5e1', 10, 'end') + T(34, 154 - H(b), String(b), '#cbd5e1', 10, 'end') + T(34, 154 - H(a), String(a), '#cbd5e1', 10, 'end');
    const vis = svg(260, 175, bars, 300);
    if (niva === 3 && Math.random() < 0.6) {
      return {
        sig: 'n' + a + b, kind: 'vilsnum',
        task: numTask(b - a, `Diagrammet visar sålda tidningar (tusental). Ledger-stapeln ser flera gånger högre ut. Hur många tusen fler tidningar sålde Ledger egentligen?`, vis,
          ['Läs av talen på axeln – inte staplarnas höjd.', `Bugle: ${a}. Ledger: ${b}. Axeln börjar på ${base}, inte på 0.`, `${b} − ${a} = ${b - a} tusen. Skillnaden är liten, men diagrammet får den att se stor ut.`],
          [[b, 'Läste bara av Ledger – frågan gäller skillnaden.']]),
        steps: [S(`${b} − ${a} =`, b - a)]
      };
    }
    const ans = `Axeln börjar på ${base}, inte på 0`;
    return {
      sig: 'c' + a + b, kind: 'vilsval',
      task: choiceTask(ans, 'The Daily Ledger säger att de säljer "mycket mer" än Daily Bugle och visar det här diagrammet. Varför är diagrammet vilseledande?', vis, shuffle([ans, 'Staplarna har olika färg', 'Staplarna är för smala', 'Det står inga namn under staplarna']),
        ['Titta på den lodräta axeln. Vilket tal står längst ner?', `Axeln börjar på ${base}. Då ser en liten skillnad (${a} och ${b}) jättestor ut.`, 'Diagrammet är vilseledande eftersom axeln inte börjar på 0.'],
        { 'Staplarna har olika färg': 'Färgen ändrar inte vad diagrammet visar – titta på axeln.', 'Staplarna är för smala': 'Bredden ändrar inte vad diagrammet visar – titta på axeln.' }),
      steps: [S('Vilket tal står längst ner på axeln?', base)]
    };
  }

  // ===================================================================
  // 6. Sannolikhetsskalan
  // ===================================================================
  const SKALA = ['Omöjligt', 'Osannolikt', 'Lika troligt som inte', 'Troligt', 'Säkert'];
  function buildSkala(niva) {
    const total = pick([4, 6, 8, 10]);
    const fav = pick([0, rnd(1, total / 2 - 1), total / 2, rnd(total / 2 + 1, total - 1), total]);
    const p = fav / total;
    const ans = p === 0 ? SKALA[0] : p < 0.5 ? SKALA[1] : p === 0.5 ? SKALA[2] : p < 1 ? SKALA[3] : SKALA[4];
    const col = pick([['röda', 'blå'], ['gröna', 'gula']]);
    const dots = Array.from({ length: total }, (_, k) => `<circle cx="${30 + (k % 5) * 34}" cy="${30 + Math.floor(k / 5) * 34}" r="13" fill="${k < fav ? (col[0] === 'röda' ? '#ef4444' : '#22c55e') : (col[0] === 'röda' ? '#3b82f6' : '#eab308')}"/>`).join('');
    return {
      sig: 's' + total + fav + col[0], kind: 'skala',
      task: choiceTask(ans, `I en påse finns ${fav} ${col[0]} och ${total - fav} ${col[1]} kulor. Du tar en kula utan att titta. Hur troligt är det att den är ${col[0].slice(0, -1)}?`, svg(190, 30 + Math.ceil(total / 5) * 34, dots, 220), SKALA,
        ['Jämför antalet kulor med rätt färg med antalet totalt.', `${fav} av ${total} kulor är ${col[0]}. ${fav === 0 ? 'Det finns inga.' : fav === total ? 'Alla är det.' : fav * 2 === total ? 'Det är precis hälften.' : fav * 2 < total ? 'Det är mindre än hälften.' : 'Det är mer än hälften.'}`, `Det är ${ans.toLowerCase()}.`],
        ans === SKALA[1] ? { Omöjligt: 'Det finns minst en kula med rätt färg – då är det möjligt.' } : ans === SKALA[3] ? { Säkert: 'Alla kulor har inte rätt färg – då är det inte säkert.' } : {}),
      steps: [S('Kulor med rätt färg:', fav), S('Kulor totalt:', total)]
    };
  }

  // ===================================================================
  // 7. Jämföra chanser
  // ===================================================================
  function buildJamforaChans(niva) {
    let bags, best;
    do {
      bags = Array.from({ length: niva === 1 ? 2 : 3 }, () => { const t = pick(niva === 1 ? [4, 6, 10] : [4, 5, 6, 8, 10, 12]); return [rnd(1, t - 1), t]; });
      const ps = bags.map((b) => b[0] / b[1]); const m = Math.max(...ps);
      best = ps.filter((p) => p === m).length === 1 ? ps.indexOf(m) : -1;
    } while (best < 0 || (niva === 1 && bags[0][1] !== bags[1][1] && Math.random() < 0.7));
    const names = ['Påse A', 'Påse B', 'Påse C'].slice(0, bags.length);
    const mostRed = bags.map((b) => b[0]).indexOf(Math.max(...bags.map((b) => b[0])));
    const map = {};
    if (mostRed !== best) map[names[mostRed]] = 'Valde påsen med flest röda – men det är andelen röda av alla kulor som räknas.';
    return {
      sig: 'j' + bags.map((b) => b.join('/')).join('-'), kind: 'jamf',
      task: choiceTask(names[best], `Du vinner om du drar en röd kula. Vilken påse ger störst chans att vinna? ${bags.map((b, k) => `${names[k]}: ${b[0]} röda och ${b[1] - b[0]} blå.`).join(' ')}`, '', names,
        ['Räkna ut chansen för varje påse som ett bråk: röda / alla kulor.', bags.map((b, k) => `${names[k]}: ${b[0]}/${b[1]} = ${Math.round(b[0] / b[1] * 100)} %`).join('. '), `${names[best]} ger störst chans.`],
        map),
      steps: bags.map((b, k) => S(`${names[k]}: chans i procent (avrundat) =`, Math.round(b[0] / b[1] * 100))).concat([S('Bäst är påse (A, B eller C)', names[best].slice(-1))])
    };
  }

  // ===================================================================
  // 8. Förväntat utfall
  // ===================================================================
  function buildForvantat(niva) {
    const type = pick(niva === 1 ? ['mynt', 'tarning'] : ['tarning', 'snurra', 'mynt']);
    if (type === 'mynt') { const n = pick([20, 40, 50, 100]); return { sig: 'm' + n, kind: 'mynt', task: numTask(n / 2, `Peter singlar slant ${n} gånger. Ungefär hur många gånger kan han räkna med att få krona?`, '', ['Chansen för krona är 1 av 2 (en halv).', `Hälften av ${n}.`, `${n} / 2 = ${n / 2} gånger (ungefär – det kan bli lite fler eller färre).`], [[n, 'Glömde att det bara är hälften av gångerna.']]), steps: [S(`${n} / 2 =`, n / 2)] }; }
    if (type === 'tarning') { const n = 6 * rnd(niva === 1 ? 2 : 5, niva === 1 ? 10 : 30), f = pick([1, 1, 2, 3]); const ans = n * f / 6; return { sig: 't' + n + f, kind: 'tarning', task: numTask(ans, `En vanlig tärning kastas ${n} gånger. Ungefär hur många gånger blir det ${f === 1 ? 'en sexa' : f === 2 ? 'en femma eller en sexa' : 'ett jämnt tal'}?`, '', ['En tärning har 6 sidor som är lika troliga.', `Chansen är ${f}/6. Dela ${n} i 6 lika delar: ${n / 6} per sida.`, `${f} · ${n / 6} = ${ans} gånger (ungefär).`], [[n / 6, f > 1 ? `Räknade bara en sida – det är ${f} sidor som ger vinst.` : null], [n / 2, f === 1 ? 'Chansen för en sexa är 1/6, inte 1/2.' : null], [n, 'Glömde att det bara är en del av kasten.']].filter((r) => r[1])), steps: [S(`${n} / 6 =`, n / 6)].concat(f > 1 ? [S(`${f} · ${n / 6} =`, ans)] : []) }; }
    const parts = pick([4, 5, 8, 10]), fav = rnd(1, parts - 1), n = parts * rnd(5, 20), ans = n * fav / parts;
    return { sig: 's' + parts + fav + n, kind: 'snurra', task: numTask(ans, `Ett lyckohjul har ${parts} lika stora fält. ${fav} av dem är röda. Hjulet snurras ${n} gånger. Ungefär hur många gånger stannar det på rött?`, model('brakstapel', { num: fav, den: parts, title: `${fav} av ${parts} fält är röda` }), ['Chansen för rött är röda fält / alla fält.', `Chansen är ${fav}/${parts}. ${n} / ${parts} = ${n / parts}.`, `${fav} · ${n / parts} = ${ans} gånger (ungefär).`], [[n / parts, 'Räknade bara ett fält.'], [fav, 'Svarade med antalet röda fält.']]), steps: [S(`${n} / ${parts} =`, n / parts), S(`${fav} · ${n / parts} =`, ans)] };
  }

  // ===================================================================
  // 9. Systematiska kombinationer
  // ===================================================================
  function buildSystematisk(niva) {
    const type = pick(niva === 1 ? ['upprep2', 'ejupprep2'] : niva === 2 ? ['upprep2', 'ejupprep2', 'ejupprep3'] : ['noll', 'ejupprep3', 'mojliga']);
    if (type === 'upprep2' || type === 'ejupprep2') {
      const d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, niva === 1 ? 3 : rnd(3, 4)).sort();
      const rep = type === 'upprep2', n = d.length, ans = rep ? n * n : n * (n - 1);
      const list = []; d.forEach((x) => d.forEach((y) => { if (rep || x !== y) list.push('' + x + y); }));
      return { sig: type + d.join(''), kind: type, task: numTask(ans, `Hur många olika tvåsiffriga tal kan du bilda med siffrorna ${d.join(', ')}? ${rep ? 'Samma siffra får användas två gånger (t.ex. ' + d[0] + d[0] + ').' : 'Varje siffra får bara användas en gång.'}`, big(d.join('  '), 'text-cyan-300'),
        ['Gör en systematisk lista: börja med alla tal som börjar på den första siffran, sedan nästa …', `Tal som börjar på ${d[0]}: ${list.filter((x) => x[0] === String(d[0])).join(', ')}. Lika många börjar på varje siffra.`, `${n} · ${rep ? n : n - 1} = ${ans} tal.`],
        [[rep ? n * (n - 1) : n * n, rep ? 'Glömde talen med samma siffra två gånger.' : 'Räknade med tal där samma siffra används två gånger.'], [n, 'Räknade bara siffrorna.']]), steps: [S('Val för första siffran:', n), S('Val för andra siffran:', rep ? n : n - 1), S(`${n} · ${rep ? n : n - 1} =`, ans)] };
    }
    if (type === 'ejupprep3') { const d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort(); return { sig: 'e3' + d.join(''), kind: 'e3', task: numTask(6, `Ett kassaskåp på Daily Bugle har en kod med siffrorna ${d.join(', ')}. Varje siffra används exakt en gång. Hur många olika koder går att göra?`, big(d.join('  '), 'text-cyan-300'), ['Gör en lista eller rita ett träddiagram.', `Första siffran: 3 val. Andra: 2 kvar. Tredje: 1 kvar.`, '3 · 2 · 1 = 6 koder.'], [[9, 'Räknade 3 · 3 – men varje siffra får bara användas en gång.'], [27, 'Räknade som om siffrorna fick upprepas.'], [3, 'Räknade bara siffrorna.']]), steps: [S('Val för första siffran:', 3), S('Val för andra:', 2), S('Val för tredje:', 1), S('3 · 2 · 1 =', 6)] }; }
    if (type === 'noll') { const d = [0].concat(shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2)).sort(); return { sig: 'n' + d.join(''), kind: 'noll', task: numTask(4, `Hur många olika tvåsiffriga tal kan du bilda med siffrorna ${d.join(', ')} om varje siffra bara används en gång? (Ett tal kan inte börja med 0.)`, big(d.join('  '), 'text-cyan-300'), ['Gör en lista. Tänk på att 0 inte kan stå först.', `Första siffran kan bara vara ${d[1]} eller ${d[2]} (2 val). Andra siffran: 2 kvar.`, `2 · 2 = 4: ${d[1]}${d[0]}, ${d[1]}${d[2]}, ${d[2]}${d[0]}, ${d[2]}${d[1]}.`], [[6, 'Räknade med tal som börjar på 0 – de är inte tvåsiffriga.']]), steps: [S('Val för första siffran (inte 0):', 2), S('Val för andra siffran:', 2), S('2 · 2 =', 4)] }; }
    const a = rnd(2, 4), b = rnd(2, 4), ans = a * b;
    return { sig: 'm' + a + b, kind: 'meny', task: numTask(ans, `Daily Bugles kafé har ${a} sorters smörgåsar och ${b} sorters drycker. Hur många olika kombinationer av en smörgås och en dryck finns?`, '', ['Varje smörgås kan kombineras med varje dryck.', `Rita ett träd: ${a} grenar för smörgåsar, och från varje gren ${b} grenar för drycker.`, `${a} · ${b} = ${ans} kombinationer.`], [[a + b, 'Adderade – varje smörgås kan kombineras med varje dryck, då blir det gånger.']]), model: model('rutnat', { w: b, h: a, caption: `${a} smörgåsar (rader) · ${b} drycker (kolumner)` }), steps: [S(`${a} · ${b} =`, ans)] };
  }

  K.district({
    id: 'level4',
    skills: [
      { skillId: 'stat_frekvens', name: 'Frekvenstabell och streckräkning', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildFrekvens), handbookHtml: '<p>En <b>streckräkning</b>: ett streck per svar. Var femte streck dras på tvären så att det blir lätt att räkna i femtal.</p><p class="mt-2">En <b>frekvenstabell</b> visar hur många gånger varje svar förekommer.</p>' },
      { skillId: 'stat_cirkeldiagram', name: 'Cirkeldiagram', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildCirkeldiagram), handbookHtml: '<p>Hela cirkeln = 100 %. Halva = 50 %. En kvart = 25 %.</p><p class="mt-2">Om 80 personer svarade och 25 % valde Gwen: 25 % av 80 = <b>20</b> personer.</p>' },
      { skillId: 'stat_variationsbredd', name: 'Variationsbredd', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildVariationsbredd), handbookHtml: '<p><b>Variationsbredd = största värdet − minsta värdet.</b></p><p class="mt-2">4, 9, 2, 12, 7 → 12 − 2 = <b>10</b>. Den visar hur utspridda värdena är.</p>' },
      { skillId: 'stat_valja_diagram', name: 'Välja rätt diagram', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildValjaDiagram), handbookHtml: '<ul class="list-disc pl-4 space-y-1"><li><b>Linjediagram:</b> förändring över tid</li><li><b>Stapeldiagram:</b> jämföra olika saker</li><li><b>Cirkeldiagram:</b> delar av en helhet</li></ul>' },
      { skillId: 'stat_vilseledande', name: 'Vilseledande diagram', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildVilseledande), handbookHtml: '<p>Titta alltid på <b>axeln</b>. Börjar den inte på 0 kan en liten skillnad se jättestor ut.</p><p class="mt-2">Läs av talen – inte bara staplarnas höjd.</p>' },
      { skillId: 'prob_skala', name: 'Sannolikhetsskalan', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildSkala), handbookHtml: '<p><b>Omöjligt</b> (0) – <b>osannolikt</b> – <b>lika troligt som inte</b> (1/2) – <b>troligt</b> – <b>säkert</b> (1).</p><p class="mt-2">Jämför antalet gynnsamma med hälften av alla.</p>' },
      { skillId: 'prob_jamfora', name: 'Jämföra chanser', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildJamforaChans), handbookHtml: '<p>Det är <b>andelen</b> som räknas, inte antalet.</p><p class="mt-2">Påse A: 3 röda av 4 (75 %). Påse B: 5 röda av 10 (50 %). A ger större chans fast B har fler röda.</p>' },
      { skillId: 'prob_forvantat', name: 'Förväntat utfall', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildForvantat), handbookHtml: '<p>Chansen för en sexa är 1/6. Kastar man 60 gånger blir det <b>ungefär</b> 60 / 6 = 10 sexor.</p><p class="mt-2">Det blir sällan exakt – men ju fler försök, desto närmare.</p>' },
      { skillId: 'comb_systematisk', name: 'Systematiska listor och träd', lgrCategory: 'Sannolikhet & statistik', generate: fresh(buildSystematisk), handbookHtml: '<p>Var <b>systematisk</b>: börja med allt som börjar på den första, sedan nästa …</p><p class="mt-2">Siffrorna 1, 2, 3 utan upprepning: 3 · 2 · 1 = <b>6</b> koder. Ett tal kan inte börja med 0.</p>' }
    ]
  });
})();
