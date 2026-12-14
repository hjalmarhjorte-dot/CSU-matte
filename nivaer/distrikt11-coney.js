/* Operation Rädda Spider-Man – Distrikt 11 Coney Island: fler delmoment i proportionalitet, grafer och koordinatsystem (Säsong 3).
   Läggs till i det befintliga distriktet level5. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh, hl } = K;
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible,Inter,sans-serif">${body}</svg>`;
  const T = (x, y, s, c, size, anchor) => `<text x="${x}" y="${y}" fill="${c || '#e2e8f0'}" font-size="${size || 12}" font-weight="bold" text-anchor="${anchor || 'middle'}">${s}</text>`;
  const r2 = (x) => Math.round(x * 100) / 100;

  // Koordinatsystem med valfri gradering
  function plane(step, n, pts, opts) {
    const c = 32, x0 = 40, y0 = 14, W = x0 + n * c + 20, H = y0 + n * c + 36;
    const X = (v) => x0 + v / step * c, Y = (v) => y0 + n * c - v / step * c;
    let b = '';
    for (let i = 0; i <= n; i++) {
      b += `<line x1="${X(i * step)}" y1="${y0}" x2="${X(i * step)}" y2="${y0 + n * c}" stroke="#334155"/><line x1="${x0}" y1="${Y(i * step)}" x2="${x0 + n * c}" y2="${Y(i * step)}" stroke="#334155"/>`;
      if (!(opts && opts.noX)) b += T(X(i * step), y0 + n * c + 16, i * step, '#94a3b8', 11);
      if (!(opts && opts.noY)) b += T(x0 - 8, Y(i * step) + 4, i * step, '#94a3b8', 11, 'end');
    }
    b += `<line x1="${x0}" y1="${y0 + n * c}" x2="${x0 + n * c + 10}" y2="${y0 + n * c}" stroke="#e2e8f0" stroke-width="2"/><line x1="${x0}" y1="${y0 + n * c}" x2="${x0}" y2="${y0 - 6}" stroke="#e2e8f0" stroke-width="2"/>`;
    b += T(x0 + n * c + 14, y0 + n * c + 4, 'x', '#e2e8f0', 12, 'start') + T(x0, y0 - 6 + 2, '', '#e2e8f0');
    (pts || []).forEach((p) => { b += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="${p.c || '#fbbf24'}" stroke="#0f172a" stroke-width="2"/>` + T(X(p.x) + 10, Y(p.y) - 8, p.l, p.c || '#fbbf24', 13, 'start'); });
    if (opts && opts.line) b += `<line x1="${X(opts.line[0][0])}" y1="${Y(opts.line[0][1])}" x2="${X(opts.line[1][0])}" y2="${Y(opts.line[1][1])}" stroke="#38bdf8" stroke-width="3"/>`;
    return svg(W, H, b, 300);
  }

  // ===================================================================
  // 1. Axlar med olika gradering
  // ===================================================================
  function buildGradering(niva) {
    const step = niva === 1 ? 2 : niva === 2 ? 5 : 10, n = 6;
    let px = rnd(1, n - 1) * step, py = rnd(1, n - 1) * step;
    if (niva === 3) { if (pick([0, 1])) px += step / 2; else py += step / 2; }
    const ask = niva === 1 ? 'x' : pick(['x', 'y']);
    const ans = ask === 'x' ? px : py, other = ask === 'x' ? py : px;
    const half = niva === 3 && (ans % step !== 0);
    return {
      sig: px + ',' + py + ask, kind: 'g' + step,
      task: numTask(ans, `Var står berg-och-dalbanans vagn (punkten A)? Läs av ${ask}-koordinaten.`, plane(step, n, [{ x: px, y: py, l: 'A' }]),
        [`Kolla först graderingen: varje ruta är ${step} steg på axeln, inte 1.`, `${ask === 'x' ? 'Gå rakt ned från A till x-axeln.' : 'Gå rakt åt vänster från A till y-axeln.'}${half ? ` A ligger mitt emellan två linjer – det är ett halvt steg (${step / 2}).` : ''}`, `${ask}-koordinaten är ${ans}.`],
        [[ans / step, 'Räknade rutor – varje ruta är ' + step + ' steg.'], [other, `Läste av ${ask === 'x' ? 'y' : 'x'}-axeln i stället.`]]),
      steps: [S('Hur mycket är en ruta värd?', step), S(`${ask} =`, ans)]
    };
  }

  // ===================================================================
  // 2. Förflyttning och avstånd
  // ===================================================================
  function buildForflyttning(niva) {
    const x = rnd(1, niva === 3 ? 4 : 6), y = rnd(1, niva === 3 ? 4 : 6);
    if (niva === 3) {
      const horiz = pick([0, 1]), d = rnd(2, 6);
      const B = horiz ? { x: x + d, y } : { x, y: y + d };
      return {
        sig: 'd' + x + y + d + horiz, kind: 'avst',
        task: numTask(d, `Karusellen står i (${x}, ${y}) och glasskiosken i (${B.x}, ${B.y}). Hur många steg är det mellan dem längs rutnätet?`, plane(1, 10, [{ x, y, l: 'K' }, { x: B.x, y: B.y, l: 'G', c: '#34d399' }]),
          ['Punkterna ligger på samma ' + (horiz ? 'vågräta' : 'lodräta') + ' linje. Jämför den koordinat som skiljer sig.', horiz ? `x-koordinaterna: ${B.x} och ${x}.` : `y-koordinaterna: ${B.y} och ${y}.`, `${horiz ? B.x : B.y} − ${horiz ? x : y} = ${d} steg.`],
          [[horiz ? B.x + x : B.y + y, 'Adderade koordinaterna – avståndet är skillnaden.']]),
        steps: [S('Avstånd =', d)]
      };
    }
    const dx = rnd(niva === 1 ? 1 : -3, 4) || 2, dy = niva === 1 ? 0 : rnd(-3, 3);
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0) return buildForflyttning(niva);
    const desc = [dx ? `${Math.abs(dx)} steg ${dx > 0 ? 'åt höger' : 'åt vänster'}` : null, dy ? `${Math.abs(dy)} steg ${dy > 0 ? 'uppåt' : 'nedåt'}` : null].filter(Boolean).join(' och ');
    const right = `(${nx}, ${ny})`;
    const cands = [`(${ny}, ${nx})`, `(${x - dx}, ${y - dy})`, `(${nx}, ${y})`, `(${x}, ${ny})`, `(${nx + 1}, ${ny})`].filter((c, i, a) => c !== right && a.indexOf(c) === i && !/-/.test(c));
    const choices = shuffle([right].concat(shuffle(cands).slice(0, 3)));
    const map = {}; map[`(${ny}, ${nx})`] = 'Bytte plats på x och y – x skrivs alltid först.'; map[`(${x - dx}, ${y - dy})`] = 'Flyttade åt fel håll.';
    return {
      sig: x + ',' + y + dx + dy, kind: 'flytt' + niva,
      task: choiceTask(right, `Spider-Man står i punkten (${x}, ${y}). Han svingar sig ${desc}. Var hamnar han?`, plane(1, 10, [{ x, y, l: 'S' }]), choices,
        ['x-koordinaten ändras när man går åt höger/vänster. y-koordinaten ändras när man går upp/ned.', `x: ${x} ${dx >= 0 ? '+' : '−'} ${Math.abs(dx)} = ${nx}. y: ${y} ${dy >= 0 ? '+' : '−'} ${Math.abs(dy)} = ${ny}.`, `Han hamnar i ${right}.`], map),
      steps: [S('Ny x-koordinat =', nx), S('Ny y-koordinat =', ny)]
    };
  }

  // ===================================================================
  // 3. Värdetabell
  // ===================================================================
  const ITEMS = [['åkband', 'kr', [25, 30, 35, 40, 45]], ['spökhusbiljetter', 'kr', [15, 20, 24, 35]], ['sockervaddar', 'kr', [12, 15, 18, 25]], ['varv i karusellen', 'minuter', [2, 3, 4, 5]]];
  function buildVardetabell(niva) {
    const [what, unit, prices] = pick(ITEMS), k = pick(prices);
    const xs = niva === 1 ? [1, 2, 3, 4] : niva === 2 ? [1, 2, 5, 10] : shuffle([2, 3, 5, 7, 8, 12]).slice(0, 4).sort((a, b) => a - b);
    const miss = rnd(niva === 1 ? 1 : 2, 3);
    const reverse = niva === 3 && pick([0, 1]);
    const cell = (i, isX) => (i === miss && (reverse ? isX : !isX)) ? '<b class="text-amber-300">?</b>' : (isX ? xs[i] : xs[i] * k);
    const table = `<table class="mx-auto text-sm border border-white/20"><tr><th class="px-3 py-1 text-left text-slate-300">Antal ${what}</th>${xs.map((_, i) => `<td class="px-3 py-1 text-center border-l border-white/10">${cell(i, true)}</td>`).join('')}</tr><tr class="border-t border-white/20"><th class="px-3 py-1 text-left text-slate-300">${unit === 'kr' ? 'Pris (kr)' : 'Tid (min)'}</th>${xs.map((_, i) => `<td class="px-3 py-1 text-center border-l border-white/10">${cell(i, false)}</td>`).join('')}</tr></table>`;
    const ans = reverse ? xs[miss] : xs[miss] * k;
    return {
      sig: what + k + xs.join('') + miss + reverse, kind: reverse ? 'bak' : 'fram',
      task: numTask(ans, reverse ? `Värdetabellen är proportionell. Hur många ${what} motsvarar ${xs[miss] * k} ${unit}?` : `Värdetabellen är proportionell. Vilket tal ska stå där frågetecknet är?`, table,
        [`Ta reda på hur mycket 1 ${what.replace(/ar$|er$/, '')} motsvarar: dela ${unit === 'kr' ? 'priset' : 'tiden'} med antalet i en kolumn du känner.`, `1 st = ${k} ${unit}.`, reverse ? `${xs[miss] * k} / ${k} = ${xs[miss]}.` : `${xs[miss]} · ${k} = ${ans} ${unit}.`],
        reverse ? [[xs[miss] * k * k, 'Multiplicerade – dela med priset per styck.']] : [[xs[miss] + k, 'Adderade – i en proportionell tabell multiplicerar man.']]),
      steps: [S(`1 st motsvarar (${unit}) =`, k), S('Svar =', ans)]
    };
  }

  // ===================================================================
  // 4. Proportionellt eller inte?
  // ===================================================================
  function buildPropEllerInte(niva) {
    const k = rnd(2, 9), fee = rnd(5, 20), prop = pick([true, false]);
    if (niva === 3) {
      const yEnd = prop ? 5 * k : fee + 5 * k;
      const step = 5 * Math.ceil(yEnd / 30);
      return {
        sig: 'g' + k + fee + prop, kind: 'graf',
        task: choiceTask(prop ? 'Ja' : 'Nej', 'Grafen visar priset för olika antal åk. Är sambandet proportionellt?', plane(1, 6, [], { noY: true, line: [[0, prop ? 0 : fee / step], [5, yEnd / step]] }) + `<div class="text-[11px] text-slate-400 text-center">Linjen ${prop ? 'börjar i origo (0, 0)' : 'börjar en bit upp på y-axeln'}</div>`, ['Ja', 'Nej'],
          ['En graf för ett proportionellt samband är en rak linje som går genom origo (0, 0).', prop ? 'Linjen är rak och börjar i (0, 0).' : 'Linjen är rak men börjar inte i (0, 0) – man betalar något redan för 0 åk (en entréavgift).', prop ? 'Ja, sambandet är proportionellt.' : 'Nej, sambandet är inte proportionellt.'],
          { [prop ? 'Nej' : 'Ja']: prop ? 'En rak linje genom origo är proportionell.' : 'Rak linje räcker inte – den måste gå genom origo.' }),
        steps: [S('Går linjen genom (0, 0)? (ja/nej)', prop ? 'ja' : 'nej')]
      };
    }
    const xs = [1, 2, 3, 4];
    const ys = xs.map((x) => (prop ? k * x : (niva === 1 ? k * x + rnd(1, 3) * (x % 2) : fee + k * x)));
    const table = `<table class="mx-auto text-sm border border-white/20"><tr><th class="px-3 py-1 text-left text-slate-300">Antal åk</th>${xs.map((x) => `<td class="px-3 text-center border-l border-white/10">${x}</td>`).join('')}</tr><tr class="border-t border-white/20"><th class="px-3 py-1 text-left text-slate-300">Pris (kr)</th>${ys.map((y) => `<td class="px-3 text-center border-l border-white/10">${y}</td>`).join('')}</tr></table>`;
    const ratios = xs.map((x, i) => r2(ys[i] / x));
    return {
      sig: 't' + ys.join('|'), kind: 'tab' + niva,
      task: choiceTask(prop ? 'Ja' : 'Nej', 'Är priset proportionellt mot antalet åk?', table, ['Ja', 'Nej'],
        ['Proportionellt betyder: dubbelt så många åk kostar dubbelt så mycket. Priset per åk är alltid detsamma.', `Pris per åk: ${ratios.map(sv).join(', ')}.`, prop ? `Alltid ${k} kr per åk → proportionellt.` : 'Priset per åk ändras → inte proportionellt.'],
        { [prop ? 'Nej' : 'Ja']: prop ? 'Priset per åk är lika i alla kolumner – då är det proportionellt.' : 'Priset ökar, men inte lika mycket per åk – då är det inte proportionellt.' }),
      steps: [S('Pris per åk för 1 åk =', ys[0]), S('Pris per åk för 2 åk =', sv(ratios[1]))]
    };
  }

  // ===================================================================
  // 5. Jämförpris
  // ===================================================================
  function buildJamforpris(niva) {
    if (niva === 3) {
      const a = pick([[0.5, 40], [0.25, 22], [2, 150], [1.5, 99]]), b = pick([[1, 70], [0.75, 60], [3, 210], [0.4, 30]]);
      const pa = r2(a[1] / a[0]), pb = r2(b[1] / b[0]);
      if (pa === pb) return buildJamforpris(niva);
      const A = `Påse A: ${sv(a[0])} kg för ${a[1]} kr`, B = `Påse B: ${sv(b[0])} kg för ${b[1]} kr`;
      const best = pa < pb ? 'Påse A' : 'Påse B';
      return {
        sig: a.join() + b.join(), kind: 'val',
        task: choiceTask(best, 'Vilken påse popcorn har lägst jämförpris (kr/kg)?', `<div class="text-sm space-y-1 text-center"><div>🍿 ${A}</div><div>🍿 ${B}</div></div>`, ['Påse A', 'Påse B'],
          ['Räkna ut priset för 1 kg för båda påsarna: pris / vikt.', `A: ${a[1]} / ${sv(a[0])} = ${sv(pa)} kr/kg. B: ${b[1]} / ${sv(b[0])} = ${sv(pb)} kr/kg.`, `${best} är billigast per kilo.`],
          { [best === 'Påse A' ? 'Påse B' : 'Påse A']: 'Jämförde bara priserna – räkna pris per kilo.' }),
        steps: [S('Jämförpris A (kr/kg) =', sv(pa)), S('Jämförpris B (kr/kg) =', sv(pb))]
      };
    }
    const per = niva === 1 ? pick([20, 30, 40, 50, 60]) : pick([24, 36, 45, 64, 80, 90]);
    const w = niva === 1 ? pick([2, 3, 4, 5]) : pick([0.5, 1.5, 2.5, 0.25]);
    const price = r2(per * w);
    return {
      sig: per + '_' + w, kind: 'kg' + niva,
      task: numTask(per, `${sv(w)} kg godis kostar ${sv(price)} kr. Vad är jämförpriset (kr per kg)?`, big(`${sv(price)} kr / ${sv(w)} kg`),
        ['Jämförpris = priset för 1 kg. Dela priset med vikten.', w < 1 ? `${sv(w)} kg är mindre än 1 kg – priset för 1 kg blir högre än ${sv(price)} kr.` : `${sv(price)} / ${sv(w)}`, `${sv(price)} / ${sv(w)} = ${per} kr/kg.`],
        [[r2(price * w), 'Multiplicerade – dela priset med vikten.']], 'kr/kg'),
      steps: [S('Jämförpris =', per)]
    };
  }

  // ===================================================================
  // 6. Skala upp recept
  // ===================================================================
  const RECEPT = [['våffelsmet', 'dl mjöl', [2, 3, 4]], ['pannkakor', 'dl mjölk', [4, 6, 8]], ['sockervadd', 'g socker', [50, 100, 150]], ['churros', 'dl vatten', [2, 3]], ['glass', 'dl grädde', [3, 4, 5]]];
  function buildRecept(niva) {
    const [dish, ing, amts] = pick(RECEPT);
    const base = 4, amt = pick(amts);
    const to = niva === 1 ? pick([8, 12, 2]) : niva === 2 ? pick([2, 8, 12, 16, 20]) : pick([6, 10, 14]);
    const ans = r2(amt * to / base);
    const per1 = r2(amt / base);
    return {
      sig: dish + base + to + amt, kind: 'r' + niva,
      task: numTask(sv(ans), `Ett recept på ${dish} för ${base} personer behöver ${amt} ${ing}. Hur mycket behövs för ${to} personer?`, '',
        [niva === 3 ? 'Räkna först ut hur mycket som behövs för 1 person, eller för en grupp som passar båda talen.' : `Hur många gånger fler (eller färre) personer är ${to} än ${base}?`, niva === 3 ? `1 person: ${amt} / ${base} = ${sv(per1)} ${ing.split(' ')[0]}.` : `${to} / ${base} = ${sv(r2(to / base))} gånger så mycket.`, `${sv(ans)} ${ing}.`],
        [[amt + (to - base), 'Lade till skillnaden i personer – man ska multiplicera.'], [amt * to, 'Multiplicerade med antalet personer utan att dela med ' + base + ' först.']], ing.split(' ')[0]),
      steps: niva === 3 ? [S('För 1 person =', sv(per1)), S(`För ${to} personer =`, sv(ans))] : [S('Hur många gånger så mycket?', sv(r2(to / base))), S('Mängd =', sv(ans))],
      model: model('stapelmodell', { parts: Array.from({ length: Math.min(base, 6) }, () => ({ value: 1, label: '' })), equal: true, totalLabel: `${base} personer = ${amt} ${ing}` })
    };
  }

  // ===================================================================
  // 7. Fart, sträcka och tid
  // ===================================================================
  function buildFart(niva) {
    const ask = niva === 1 ? 's' : niva === 2 ? pick(['s', 'v']) : pick(['s', 'v', 't']);
    const kmh = niva >= 2 && pick([0, 1]);
    const v = kmh ? pick([20, 30, 40, 50, 60, 80]) : rnd(5, 25), t = kmh ? pick([2, 3, 0.5, 1.5]) : rnd(2, 12);
    const s = r2(v * t);
    const vu = kmh ? 'km/h' : 'm/s', tu = kmh ? 'timmar' : 'sekunder', su = kmh ? 'km' : 'm';
    const who = kmh ? 'Färjan' : 'Berg-och-dalbanan';
    if (ask === 's') return {
      sig: 's' + v + t + kmh, kind: 's' + kmh,
      task: numTask(sv(s), `${who} håller farten ${v} ${vu} i ${sv(t)} ${tu}. Hur långt hinner den?`, '',
        [`Farten ${v} ${vu} betyder ${v} ${su} varje ${kmh ? 'timme' : 'sekund'}.`, `Sträcka = fart · tid = ${v} · ${sv(t)}`, `${v} · ${sv(t)} = ${sv(s)} ${su}.`],
        [[v + t, 'Adderade – sträcka är fart gånger tid.']], su),
      steps: [S(`${v} · ${sv(t)} =`, sv(s))]
    };
    if (ask === 'v') return {
      sig: 'v' + v + t + kmh, kind: 'v' + kmh,
      task: numTask(v, `${who} åker ${sv(s)} ${su} på ${sv(t)} ${tu}. Vilken fart har den (${vu})?`, '',
        [`Fart = hur långt per ${kmh ? 'timme' : 'sekund'}. Dela sträckan med tiden.`, `${sv(s)} / ${sv(t)}`, `${v} ${vu}.`],
        [[r2(s * t), 'Multiplicerade – dela sträckan med tiden.']], vu),
      steps: [S(`${sv(s)} / ${sv(t)} =`, v)]
    };
    return {
      sig: 't' + v + t + kmh, kind: 't' + kmh,
      task: numTask(sv(t), `${who} åker ${sv(s)} ${su} med farten ${v} ${vu}. Hur lång tid tar det (${tu})?`, '',
        [`Tid = sträcka / fart.`, `${sv(s)} / ${v}`, `${sv(t)} ${tu}.`],
        [[r2(s * v), 'Multiplicerade – dela sträckan med farten.']], kmh ? 'h' : 's'),
      steps: [S(`${sv(s)} / ${v} =`, sv(t))]
    };
  }

  K.district({
    id: 'level5',
    skills: [
      { skillId: 'rel_gradering', name: 'Axlar med olika gradering', lgrCategory: 'Samband och förändring', generate: fresh(buildGradering), handbookHtml: '<p>Kolla alltid <b>graderingen</b> först: hur mycket är en ruta värd?</p><p class="mt-2">Står det 0, 5, 10, 15 på axeln är varje ruta 5. Mitt emellan två linjer = ett halvt steg.</p>' },
      { skillId: 'rel_forflyttning', name: 'Förflyttning i koordinatsystem', lgrCategory: 'Samband och förändring', generate: fresh(buildForflyttning), handbookHtml: '<p>Höger/vänster ändrar <b>x</b>. Upp/ned ändrar <b>y</b>. x skrivs först: (x, y).</p><p class="mt-2">(3, 4) → 2 höger och 1 ned → <b>(5, 3)</b>.</p>' },
      { skillId: 'rel_vardetabell', name: 'Värdetabell', lgrCategory: 'Samband och förändring', generate: fresh(buildVardetabell), handbookHtml: '<p>I en proportionell tabell är <b>priset per styck</b> alltid detsamma.</p><p class="mt-2">2 st = 50 kr → 1 st = 25 kr → 7 st = 7 · 25 = <b>175 kr</b>.</p>' },
      { skillId: 'rel_prop_eller_inte', name: 'Proportionellt eller inte?', lgrCategory: 'Samband och förändring', generate: fresh(buildPropEllerInte), handbookHtml: '<p><b>Proportionellt</b>: dubbelt så mycket av det ena → dubbelt så mycket av det andra.</p><p class="mt-2">Grafen är en rak linje <b>genom origo (0, 0)</b>. En entréavgift gör att det inte blir proportionellt.</p>' },
      { skillId: 'rel_jamforpris', name: 'Jämförpris', lgrCategory: 'Samband och förändring', generate: fresh(buildJamforpris), handbookHtml: '<p>Jämförpris = priset för <b>1 kg</b> (eller 1 liter). Pris / vikt.</p><p class="mt-2">2,5 kg för 90 kr → 90 / 2,5 = <b>36 kr/kg</b>.</p>' },
      { skillId: 'rel_recept', name: 'Skala upp recept', lgrCategory: 'Samband och förändring', generate: fresh(buildRecept), handbookHtml: '<p>Räkna ut hur många gånger fler personer det är – eller hur mycket <b>1 person</b> behöver.</p><p class="mt-2">4 pers: 3 dl → 1 pers: 0,75 dl → 6 pers: <b>4,5 dl</b>.</p>' },
      { skillId: 'rel_fart', name: 'Fart, sträcka och tid', lgrCategory: 'Samband och förändring', generate: fresh(buildFart), handbookHtml: '<p><b>Sträcka</b> = fart · tid. <b>Fart</b> = sträcka / tid. <b>Tid</b> = sträcka / fart.</p><p class="mt-2">60 km/h i 2,5 h → 60 · 2,5 = <b>150 km</b>.</p>' }
    ]
  });
})();
