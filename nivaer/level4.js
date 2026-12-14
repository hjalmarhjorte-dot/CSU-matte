/* =====================================================================
   Operation Rädda Spider-Man – LEVEL 4: Daily Bugle
   Sannolikhet & Statistik (Lgr22 åk 4–6)
   Fristående modul utan beroenden.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Hjälpfunktioner (lokala för modulen) ---------- */
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // --- Stödtrappa v2 ---
  const model = (fn, o) => (window.SPIDER_MODELS && window.SPIDER_MODELS[fn]) ? window.SPIDER_MODELS[fn](o) : undefined;
  const S = (label, answer) => ({ label: String(label).replace(/(\d)\.(\d)/g, '$1,$2'), answer: String(answer) });
  const kindOf = (o) => o.kind || String(o.sig).replace(/[\d_.\-].*$/, '');
  function exampleOf(t) {
    if (!window.SPIDER_MODELS) return undefined;
    const h = Array.isArray(t.hints) ? t.hints : [];
    return window.SPIDER_MODELS.exempel({
      title: 'Liknande exempel (andra tal)',
      task: t.prompt,
      model: t.visualHtml ? '<div style="max-width:300px;margin:4px auto">' + t.visualHtml + '</div>' : '',
      steps: h.slice(1),
      answer: t.correctAnswer + (t.unit ? ' ' + t.unit : '')
    });
  }
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const sumOf = (arr) => arr.reduce((s, v) => s + v, 0);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hl = (txt, color) => '<span style="color:' + color + ';font-weight:700">' + txt + '</span>';
  const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

  function toNum(v) {
    if (v === null || v === undefined) return NaN;
    const s = String(v).trim().replace(/[\s %]+/g, '').replace(/[−–]/g, '-').replace(',', '.');
    if (s === '') return NaN;
    return parseFloat(s);
  }

  function makeDetector(correct, rules) {
    const c = Number(correct);
    const list = rules.filter((r) => typeof r[0] === 'number' && isFinite(r[0]) && Math.abs(r[0] - c) > 1e-9);
    return function detectMisconception(userAnswer) {
      const num = toNum(userAnswer);
      if (!isFinite(num) || Math.abs(num - c) < 1e-9) return null;
      for (let i = 0; i < list.length; i++) {
        if (Math.abs(num - list[i][0]) < 1e-6) return list[i][1];
      }
      return null;
    };
  }

  // För flervalsfrågor: map från alternativtext till beskrivning
  function makeChoiceDetector(correct, map) {
    const norm = (s) => String(s === null || s === undefined ? '' : s).trim().replace(/\s+/g, '').toLowerCase();
    return function detectMisconception(userAnswer) {
      const u = norm(userAnswer);
      if (u === '' || u === norm(correct)) return null;
      for (const key in map) {
        if (Object.prototype.hasOwnProperty.call(map, key) && norm(key) === u) return map[key];
      }
      return null;
    };
  }

  function fresh(build) {
    let lastSig = null;
    return function generate() {
      let out = build();
      for (let i = 0; i < 15 && out.sig === lastSig; i++) out = build();
      lastSig = out.sig;
      const task = out.task;
      if (out.steps && !task.steps) task.steps = out.steps;
      if (out.model && !task.modelStep) task.modelStep = out.model;
      if (!task.workedExample) {
        const k = kindOf(out);
        for (let i = 0; i < 150; i++) {
          const o = build();
          if (o.sig !== out.sig && kindOf(o) === k) { task.workedExample = exampleOf(o.task); break; }
        }
      }
      return task;
    };
  }

  function numTask(ans, prompt, visualHtml, hints, rules, unit) {
    return {
      prompt: prompt,
      visualHtml: visualHtml || '',
      inputType: 'number',
      choices: null,
      correctAnswer: String(ans),
      unit: unit || '',
      hints: hints,
      detectMisconception: makeDetector(ans, rules)
    };
  }

  const C = {
    text: '#f8fafc', soft: '#cbd5e1', muted: '#94a3b8', sky: '#38bdf8', amber: '#fbbf24',
    green: '#34d399', red: '#f87171', pink: '#f472b6', violet: '#a78bfa', line: '#334155', panel: '#1e293b', bg: '#0f172a'
  };
  const FONT = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

  function svgOpen(w, h, maxW, label) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="w-full mx-auto" ' +
      'style="width:100%;max-width:' + maxW + 'px;height:auto;display:block;margin:0 auto" role="img" aria-label="' +
      esc(label) + '" font-family="' + FONT + '">';
  }

  /* =====================================================================
     SKILL 1 – Läsa och tolka stapeldiagram & tabeller
     ===================================================================== */
  const BAR_COLORS = [C.sky, C.green, C.amber, C.pink, C.violet];
  const SCALES = [
    { grid: 2, unit: 1, top: 14 },
    { grid: 10, unit: 5, top: 70 },
    { grid: 20, unit: 10, top: 140 },
    { grid: 50, unit: 25, top: 300 }
  ];
  const BAR_CONTEXTS = [
    {
      title: 'Tips om Spider-Man till Daily Bugle', yLabel: 'Antal tips', scales: [0, 1],
      cats: ['Mån', 'Tis', 'Ons', 'Tor', 'Fre'],
      longs: ['måndagen', 'tisdagen', 'onsdagen', 'torsdagen', 'fredagen'],
      read: (c) => 'Hur många tips kom in på ' + c + '?',
      diff: (a, b) => 'Hur många fler tips kom in på ' + a + ' än på ' + b + '?',
      total: () => 'Hur många tips kom in sammanlagt under veckan?',
      max: () => 'Vilken dag kom flest tips in?', col1: 'Dag', col2: 'Tips'
    },
    {
      title: 'Sålda tidningar per kiosk', yLabel: 'Antal tidningar', scales: [2, 3],
      cats: ['Kiosk A', 'Kiosk B', 'Kiosk C', 'Kiosk D'],
      longs: ['Kiosk A', 'Kiosk B', 'Kiosk C', 'Kiosk D'],
      read: (c) => 'Hur många tidningar sålde ' + c + '?',
      diff: (a, b) => 'Hur många fler tidningar sålde ' + a + ' än ' + b + '?',
      total: () => 'Hur många tidningar såldes sammanlagt?',
      max: () => 'Vilken kiosk sålde flest tidningar?', col1: 'Kiosk', col2: 'Tidningar'
    },
    {
      title: 'Bilder per fotograf', yLabel: 'Antal bilder', scales: [0, 1, 2],
      cats: ['Peter', 'Betty', 'Robbie', 'Ned'],
      longs: ['Peter', 'Betty', 'Robbie', 'Ned'],
      read: (c) => 'Hur många bilder tog ' + c + '?',
      diff: (a, b) => 'Hur många fler bilder tog ' + a + ' än ' + b + '?',
      total: () => 'Hur många bilder tog fotograferna sammanlagt?',
      max: () => 'Vem tog flest bilder?', col1: 'Fotograf', col2: 'Bilder'
    },
    {
      title: 'Spindelsiktningar per stadsdel', yLabel: 'Antal siktningar', scales: [0, 1],
      cats: ['Queens', 'Bronx', 'Harlem', 'SoHo', 'Midtown'],
      longs: ['Queens', 'Bronx', 'Harlem', 'SoHo', 'Midtown'],
      read: (c) => 'Hur många gånger sågs Spider-Man i ' + c + '?',
      diff: (a, b) => 'Hur många fler gånger sågs Spider-Man i ' + a + ' än i ' + b + '?',
      total: () => 'Hur många siktningar blev det sammanlagt?',
      max: () => 'I vilken stadsdel sågs Spider-Man flest gånger?', col1: 'Stadsdel', col2: 'Siktningar'
    }
  ];

  function barChartSvg(title, yLabel, cats, vals, grid) {
    const W = 340, H = 232, x0 = 50, x1 = 328, yTop = 42, yBot = 190;
    const maxV = Math.max(grid * 2, Math.ceil(Math.max.apply(null, vals) / grid) * grid);
    const sc = (yBot - yTop) / maxV;
    let s = svgOpen(W, H, 380, title);
    s += '<text x="' + ((x0 + x1) / 2) + '" y="22" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.text + '">' + esc(title) + '</text>';
    for (let v = 0; v <= maxV; v += grid) {
      const y = yBot - v * sc;
      s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + (v === 0 ? C.muted : C.line) + '" stroke-width="' + (v === 0 ? 1.8 : 1) + '"/>';
      s += '<text x="' + (x0 - 7) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="' + C.text + '">' + v + '</text>';
    }
    s += '<line x1="' + x0 + '" y1="' + (yTop - 6) + '" x2="' + x0 + '" y2="' + yBot + '" stroke="' + C.muted + '" stroke-width="1.8"/>';
    s += '<text transform="translate(14 ' + ((yTop + yBot) / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="' + C.soft + '">' + esc(yLabel) + '</text>';
    const slot = (x1 - x0) / cats.length, bw = Math.min(40, slot * 0.58);
    cats.forEach((c, i) => {
      const cx = x0 + slot * (i + 0.5), h = vals[i] * sc;
      s += '<rect x="' + (cx - bw / 2) + '" y="' + (yBot - h) + '" width="' + bw + '" height="' + h + '" rx="3" fill="' + BAR_COLORS[i % BAR_COLORS.length] + '" fill-opacity="0.9"/>';
      s += '<text x="' + cx + '" y="' + (yBot + 17) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="' + C.text + '">' + esc(c) + '</text>';
    });
    return s + '</svg>';
  }

  function tableSvg(title, h1, h2, cats, vals) {
    const W = 300, rowH = 28, top = 36, H = top + rowH * (cats.length + 1) + 8;
    let s = svgOpen(W, H, 320, title);
    s += '<text x="' + (W / 2) + '" y="22" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.text + '">' + esc(title) + '</text>';
    s += '<rect x="20" y="' + top + '" width="260" height="' + (rowH * (cats.length + 1)) + '" rx="8" fill="' + C.panel + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    s += '<rect x="20" y="' + top + '" width="260" height="' + rowH + '" rx="8" fill="' + C.sky + '" fill-opacity="0.18"/>';
    s += '<text x="36" y="' + (top + 19) + '" font-size="12.5" font-weight="700" fill="' + C.sky + '">' + esc(h1) + '</text>';
    s += '<text x="264" y="' + (top + 19) + '" text-anchor="end" font-size="12.5" font-weight="700" fill="' + C.sky + '">' + esc(h2) + '</text>';
    s += '<line x1="190" y1="' + top + '" x2="190" y2="' + (top + rowH * (cats.length + 1)) + '" stroke="' + C.line + '"/>';
    cats.forEach((c, i) => {
      const y = top + rowH * (i + 1);
      s += '<line x1="20" y1="' + y + '" x2="280" y2="' + y + '" stroke="' + C.line + '"/>';
      s += '<text x="36" y="' + (y + 19) + '" font-size="12.5" fill="' + C.text + '">' + esc(c) + '</text>';
      s += '<text x="264" y="' + (y + 19) + '" text-anchor="end" font-size="13" font-weight="700" fill="' + C.amber + '">' + vals[i] + '</text>';
    });
    return s + '</svg>';
  }

  function buildDiagram() {
    const ctx = pick(BAR_CONTEXTS);
    const sc = SCALES[pick(ctx.scales)];
    const n = ctx.cats.length;
    const useTable = Math.random() < 0.25;
    let vals;
    if (useTable) {
      vals = shuffle(Array.from({ length: 80 }, (_, i) => i + 12)).slice(0, n);
    } else {
      const cand = [];
      for (let v = sc.unit * 2; v <= sc.top; v += sc.unit) cand.push(v);
      vals = shuffle(cand).slice(0, n);
    }
    const grid = useTable ? 1 : sc.grid;
    const visual = useTable
      ? tableSvg(ctx.title, ctx.col1, ctx.col2, ctx.cats, vals)
      : barChartSvg(ctx.title, ctx.yLabel, ctx.cats, vals, grid);
    const readWord = useTable ? 'tabellen' : 'diagrammet';
    const types = useTable ? ['diff', 'total'] : ['read', 'read', 'diff', 'total', 'max'];
    const type = pick(types);
    const sig = ctx.title + vals.join('-') + type;

    if (type === 'read') {
      const i = rnd(0, n - 1), val = vals[i];
      const rules = [];
      if (val % grid !== 0) {
        const lo = Math.floor(val / grid) * grid, hi = Math.ceil(val / grid) * grid;
        rules.push([lo, 'Avrundade till närmaste stödlinje – stapeln slutar mitt emellan ' + lo + ' och ' + hi + '.']);
        rules.push([hi, 'Avrundade till närmaste stödlinje – stapeln slutar mitt emellan ' + lo + ' och ' + hi + '.']);
      }
      if (grid > 1) {
        const msg = 'Räknade antalet rutor/stödlinjer i stället för att läsa av skalan – varje linje är värd ' + grid + '.';
        rules.push([val / grid, msg], [Math.floor(val / grid), msg], [Math.ceil(val / grid), msg]);
      }
      if (i > 0) rules.push([vals[i - 1], 'Läste av fel stapel (grannstapeln ' + ctx.cats[i - 1] + ').']);
      if (i < n - 1) rules.push([vals[i + 1], 'Läste av fel stapel (grannstapeln ' + ctx.cats[i + 1] + ').']);
      const half = val % grid !== 0;
      return {
        sig: sig + i,
        kind: 'read', steps: [S('Hur mycket är varje stödlinje värd?', grid), S('Värdet för ' + ctx.cats[i] + ':', val)],
        task: numTask(val,
          'Titta på ' + readWord + '. ' + ctx.read(ctx.longs[i]),
          visual,
          [
            'Läs först av skalan på den lodräta axeln: hur mycket är varje stödlinje värd?',
            'Varje linje är värd ' + grid + '. Följ toppen av stapeln för ' + ctx.cats[i] + ' rakt åt vänster till skalan.' + (half ? ' Stapeln slutar mitt emellan två linjer!' : ''),
            half
              ? 'Stapeln slutar mitt emellan ' + (Math.floor(val / grid) * grid) + ' och ' + (Math.ceil(val / grid) * grid) + '. Mitt emellan är ' + val + '. Svar: ' + val + '.'
              : 'Stapeln slutar precis vid linjen ' + val + '. Svar: ' + val + '.'
          ],
          rules)
      };
    }

    if (type === 'diff') {
      let i = rnd(0, n - 1), j = rnd(0, n - 1);
      while (j === i) j = rnd(0, n - 1);
      if (vals[i] < vals[j]) { const t = i; i = j; j = t; }
      const A = vals[i], B = vals[j], ans = A - B;
      const rules = [
        [A + B, 'Adderade värdena i stället för att räkna ut skillnaden.'],
        [A, 'Svarade bara värdet för ' + ctx.cats[i] + ' – räknade inte ut skillnaden.'],
        [B, 'Svarade bara värdet för ' + ctx.cats[j] + ' – räknade inte ut skillnaden.']
      ];
      if (grid > 1) rules.push([ans / grid, 'Räknade rutor mellan staplarna i stället för att använda skalan (varje linje är ' + grid + ').']);
      rules.push([ans + grid, 'Läste av en av staplarna fel med en stödlinje.'], [ans - grid, 'Läste av en av staplarna fel med en stödlinje.']);
      return {
        sig: sig + i + j,
        kind: 'diff', steps: [S(ctx.cats[i] + ':', A), S(ctx.cats[j] + ':', B), S(A + ' − ' + B + ' =', ans)],
        task: numTask(ans,
          'Titta på ' + readWord + '. ' + ctx.diff(ctx.longs[i], ctx.longs[j]),
          visual,
          [
            '"Hur många fler" betyder att du ska räkna ut skillnaden – alltså subtrahera.',
            ctx.cats[i] + ': ' + A + '. ' + ctx.cats[j] + ': ' + B + '. Räkna ' + A + ' − ' + B + '.',
            A + ' − ' + B + ' = ' + ans + '. Svar: ' + ans + ' fler.'
          ],
          rules)
      };
    }

    if (type === 'total') {
      const total = sumOf(vals);
      const rules = [[Math.max.apply(null, vals), 'Svarade bara den högsta stapeln/raden i stället för summan.']];
      vals.forEach((v, i) => rules.push([total - v, 'Glömde räkna med ' + ctx.cats[i] + ' (' + v + ').']));
      rules.push([n, 'Räknade antalet kategorier i stället för att summera värdena.']);
      return {
        sig: sig,
        kind: 'total', steps: vals.slice(1).map((v, i) => { const before = sumOf(vals.slice(0, i + 1)); return S((i === 0 ? vals[0] : before) + ' + ' + v + ' =', before + v); }),
        task: numTask(total,
          'Titta på ' + readWord + '. ' + ctx.total(),
          visual,
          [
            '"Sammanlagt" betyder att du ska addera alla värden.',
            'Läs av varje värde: ' + ctx.cats.map((c, i) => c + ' ' + vals[i]).join(', ') + '.',
            vals.join(' + ') + ' = ' + total + '.'
          ],
          rules)
      };
    }

    // max – flerval
    const order = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]);
    const best = ctx.longs[order[0]];
    const choices = shuffle(ctx.longs.slice());
    const map = {};
    map[ctx.longs[order[n - 1]]] = 'Förväxlade högsta och lägsta stapeln.';
    map[ctx.longs[order[1]]] = 'Valde en stapel som är hög men inte högst – jämför stapeltopparna noga mot skalan.';
    return {
      sig: sig,
      kind: 'max', steps: [S('Vilket är det högsta värdet?', vals[order[0]])],
      task: {
        prompt: 'Titta på diagrammet. ' + ctx.max(),
        visualHtml: visual,
        inputType: 'choice',
        choices: choices,
        correctAnswer: best,
        unit: '',
        hints: [
          'Leta efter den stapel som når högst upp.',
          'Jämför de två högsta staplarna: ' + ctx.cats[order[0]] + ' och ' + ctx.cats[order[1]] + '. Vilken når högst på skalan?',
          ctx.cats[order[0]] + ' når ' + vals[order[0]] + ' och ' + ctx.cats[order[1]] + ' når ' + vals[order[1]] + '. Svar: ' + best + '.'
        ],
        detectMisconception: makeChoiceDetector(best, map)
      }
    };
  }

  /* =====================================================================
     SKILL 2 – Lägesmått: medelvärde, median, typvärde
     ===================================================================== */
  const STAT_CONTEXTS = [
    { text: 'Antal skurkar som Spider-Man stoppade varje kväll', lo: 1, hi: 12 },
    { text: 'Antal bilder som Peter sålde till Daily Bugle per dag', lo: 2, hi: 15 },
    { text: 'Antal minuter som tryckpressen stod still per dag', lo: 3, hi: 20 },
    { text: 'Poäng på redaktionens mattequiz', lo: 4, hi: 20 }
  ];

  function makeDataset(n, lo, hi) {
    for (let t = 0; t < 400; t++) {
      const modeVal = rnd(lo, hi);
      const modeCount = n >= 7 ? pick([2, 3]) : 2;
      const pool = [];
      for (let v = lo; v <= hi; v++) if (v !== modeVal) pool.push(v);
      const others = shuffle(pool).slice(0, n - modeCount);
      if (others.length < n - modeCount) continue;
      const data = others.concat(Array(modeCount).fill(modeVal));
      const rem = sumOf(data) % n;
      if (rem !== 0) {
        let fixed = false;
        for (let i = 0; i < n - modeCount && !fixed; i++) {
          for (const delta of [-rem, n - rem]) {
            const nv = data[i] + delta;
            if (nv >= lo && nv <= hi && nv !== modeVal && data.indexOf(nv) === -1) { data[i] = nv; fixed = true; break; }
          }
        }
        if (!fixed) continue;
      }
      const sorted = data.slice().sort((a, b) => a - b);
      if (n % 2 === 0 && (sorted[n / 2 - 1] + sorted[n / 2]) % 2 !== 0) continue;
      return { data: data, sorted: sorted, modeVal: modeVal, modeCount: modeCount };
    }
    return null;
  }

  function cardsSvg(title, values) {
    const n = values.length, cw = 36, ch = 42, gap = 8;
    const W = 340, rowW = n * cw + (n - 1) * gap, H = 92;
    let s = svgOpen(W, H, 360, title + ': ' + values.join(', '));
    s += '<text x="' + (W / 2) + '" y="18" text-anchor="middle" font-size="12" font-weight="600" fill="' + C.soft + '">' + esc(title) + '</text>';
    let x = (W - rowW) / 2;
    values.forEach((v) => {
      s += '<rect x="' + x + '" y="32" width="' + cw + '" height="' + ch + '" rx="7" fill="' + C.sky + '" fill-opacity="0.13" stroke="' + C.sky + '" stroke-width="1.6"/>';
      s += '<text x="' + (x + cw / 2) + '" y="59" text-anchor="middle" font-size="16" font-weight="700" fill="' + C.text + '">' + v + '</text>';
      x += cw + gap;
    });
    return s + '</svg>';
  }

  function buildCentral() {
    const measure = pick(['mean', 'median', 'mode']);
    const ctx = pick(STAT_CONTEXTS);
    let ds = null, disp = null, mean, median, unsortedMid, n;
    for (let t = 0; t < 300; t++) {
      n = pick([5, 6, 7]);
      ds = makeDataset(n, ctx.lo, ctx.hi);
      if (!ds) continue;
      mean = sumOf(ds.data) / n;
      median = n % 2 ? ds.sorted[(n - 1) / 2] : (ds.sorted[n / 2 - 1] + ds.sorted[n / 2]) / 2;
      if (mean === median || mean === ds.modeVal || median === ds.modeVal) continue;
      let ok = false;
      for (let k = 0; k < 30 && !ok; k++) {
        disp = shuffle(ds.data);
        unsortedMid = n % 2 ? disp[(n - 1) / 2] : (disp[n / 2 - 1] + disp[n / 2]) / 2;
        const isSorted = disp.every((v, i) => i === 0 || disp[i - 1] <= v);
        ok = !isSorted && (measure !== 'median' || unsortedMid !== median);
      }
      if (ok) break;
      ds = null;
    }
    if (!ds) return buildCentralFixed(ctx, [8, 3, 12, 4, 8]);
    const sum = sumOf(ds.data);
    const sorted = ds.sorted;
    const mode = ds.modeVal;
    const title = ctx.text;
    const listText = disp.join(', ');
    const visual = cardsSvg(title, disp);
    const sig = measure + disp.join('-');

    if (measure === 'mean') {
      return {
        sig: sig,
        kind: 'mean', steps: [S('Summan av alla värden =', sum), S('Antal värden =', n), S(sum + ' / ' + n + ' =', mean)],
        task: numTask(mean,
          ctx.text + ': ' + listText + '. Vad är medelvärdet?',
          visual,
          [
            'Medelvärde = summan av alla värden delat med antalet värden.',
            'Summa: ' + disp.join(' + ') + ' = ' + sum + '. Antal värden: ' + n + '.',
            'Medelvärde = ' + sum + ' / ' + n + ' = ' + mean + '.'
          ],
          [
            [median, 'Förväxlade medelvärde och median – tog mittvärdet i stället för att dela summan med antalet.'],
            [mode, 'Förväxlade medelvärde och typvärde – valde det vanligaste talet.'],
            [sum, 'Glömde dividera summan (' + sum + ') med antalet värden (' + n + ').'],
            [sum / (n - 1), 'Delade med fel antal värden (' + (n - 1) + ' i stället för ' + n + ').'],
            [sum / (n + 1), 'Delade med fel antal värden (' + (n + 1) + ' i stället för ' + n + ').'],
            [sorted[n - 1] - sorted[0], 'Räknade skillnaden mellan största och minsta värdet (variationsbredd) i stället för medelvärdet.'],
            [Math.round(sum / (n - 1)), 'Delade med fel antal värden (' + (n - 1) + ' i stället för ' + n + ') och avrundade.']
          ])
      };
    }

    if (measure === 'median') {
      const odd = n % 2 === 1;
      const m1 = sorted[n / 2 - 1], m2 = sorted[n / 2];
      const rules = [
        [unsortedMid, 'Glömde sortera talen i storleksordning innan mittvärdet togs ut.'],
        [mean, 'Förväxlade median och medelvärde.'],
        [mode, 'Förväxlade median och typvärde.'],
        [(n + 1) / 2, 'Svarade platsnumret för mitten i stället för talet som står där.']
      ];
      if (!odd) {
        rules.push([m1, 'Tog bara ett av de två mittersta talen – vid jämnt antal är medianen medelvärdet av de två mittersta.']);
        rules.push([m2, 'Tog bara ett av de två mittersta talen – vid jämnt antal är medianen medelvärdet av de två mittersta.']);
        rules.push([m1 + m2, 'Adderade de två mittersta talen men glömde dela med 2.']);
      }
      return {
        sig: sig,
        kind: 'median', model: model('delrad', { op: ',', items: sorted.map((v, i) => ({ top: String(v), bottom: String(i + 1), unknown: odd ? i === (n - 1) / 2 : (i === n / 2 - 1 || i === n / 2) })), caption: 'Sorterat från minst till störst. Siffran under = plats. Grönt = mitten.' }), steps: odd ? [S('Hur många tal finns det?', n), S('Vilken plats är i mitten?', (n + 1) / 2), S('Talet på den platsen =', median)] : [S('Första mittersta talet =', m1), S('Andra mittersta talet =', m2), S('(' + m1 + ' + ' + m2 + ') / 2 =', median)],
        task: numTask(median,
          ctx.text + ': ' + listText + '. Vad är medianen?',
          visual,
          [
            'Sortera först talen i storleksordning. Medianen är talet i mitten.',
            'Sorterat: ' + sorted.join(', ') + '. ' + (odd
              ? 'Det finns ' + n + ' tal, så talet på plats ' + ((n + 1) / 2) + ' står i mitten.'
              : 'Det finns ' + n + ' tal (jämnt antal), så det finns två tal i mitten: ' + m1 + ' och ' + m2 + '.'),
            odd
              ? 'Mittersta talet (plats ' + ((n + 1) / 2) + ') är ' + median + '. Medianen = ' + median + '.'
              : 'Medianen = (' + m1 + ' + ' + m2 + ') / 2 = ' + (m1 + m2) + ' / 2 = ' + median + '.'
          ],
          rules)
      };
    }

    // mode
    return {
      sig: sig,
      kind: 'mode', steps: [S('Hur många gånger finns det vanligaste talet?', ds.modeCount), S('Vilket tal är det?', mode)],
      task: numTask(mode,
        ctx.text + ': ' + listText + '. Vad är typvärdet?',
        visual,
        [
          'Typvärdet är det värde som förekommer flest gånger.',
          'Räkna hur många gånger varje tal finns. Leta efter ett tal som finns mer än en gång.',
          'Talet ' + mode + ' finns ' + ds.modeCount + ' gånger – alla andra tal finns bara en gång. Typvärdet = ' + mode + '.'
        ],
        [
          [ds.modeCount, 'Angav hur många gånger typvärdet förekommer i stället för själva talet.'],
          [sorted[n - 1], 'Valde det största talet i stället för det vanligaste.'],
          [mean, 'Förväxlade typvärde och medelvärde.'],
          [median, 'Förväxlade typvärde och median.']
        ])
    };
  }

  function buildCentralFixed(ctx, disp) {
    const data = [3, 4, 8, 8, 12];
    return {
      sig: 'fixed',
      task: numTask(7,
        ctx.text + ': ' + disp.join(', ') + '. Vad är medelvärdet?',
        cardsSvg(ctx.text, disp),
        [
          'Medelvärde = summan av alla värden delat med antalet värden.',
          'Summa: ' + disp.join(' + ') + ' = ' + sumOf(data) + '. Antal värden: 5.',
          'Medelvärde = 35 / 5 = 7.'
        ],
        [
          [35, 'Glömde dividera summan (35) med antalet värden (5).'],
          [8, 'Förväxlade medelvärde med median eller typvärde.'],
          [9, 'Räknade skillnaden mellan största och minsta värdet (variationsbredd) i stället för medelvärdet.']
        ])
    };
  }

  /* =====================================================================
     SKILL 3 – Sannolikhet (bråk och procent)
     ===================================================================== */
  const COLORS = [
    { en: 'röd', pl: 'röda', ett: 'rött', hex: '#f87171' },
    { en: 'blå', pl: 'blå', ett: 'blått', hex: '#38bdf8' },
    { en: 'gul', pl: 'gula', ett: 'gult', hex: '#fbbf24' },
    { en: 'grön', pl: 'gröna', ett: 'grönt', hex: '#34d399' },
    { en: 'lila', pl: 'lila', ett: 'lila', hex: '#a78bfa' }
  ];

  function partition(total, parts) {
    for (let t = 0; t < 200; t++) {
      const cuts = shuffle(Array.from({ length: total - 1 }, (_, i) => i + 1)).slice(0, parts - 1).sort((a, b) => a - b);
      const res = [];
      let prev = 0;
      cuts.concat([total]).forEach((c) => { res.push(c - prev); prev = c; });
      if (res.every((v) => v > 0)) return res;
    }
    return [total - parts + 1].concat(Array(parts - 1).fill(1));
  }

  function listCounts(cols, counts, noun) {
    const parts = cols.map((c, i) => counts[i] + ' ' + (counts[i] === 1 ? c.en : c.pl));
    const txt = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' och ' + parts[parts.length - 1] : parts[0];
    return txt + ' ' + noun;
  }

  function bagSvg(cols, counts, label) {
    const W = 360, H = 196;
    let s = svgOpen(W, H, 380, label);
    s += '<path d="M92 36 C70 62, 36 82, 40 130 C42 172, 72 184, 130 184 C188 184, 218 172, 220 130 C224 82, 190 62, 168 36 Z" fill="' + C.panel + '" stroke="' + C.muted + '" stroke-width="2"/>';
    s += '<rect x="86" y="24" width="88" height="12" rx="6" fill="' + C.amber + '" fill-opacity="0.85"/>';
    const marbles = [];
    cols.forEach((c, i) => { for (let k = 0; k < counts[i]; k++) marbles.push(c.hex); });
    const mix = shuffle(marbles);
    const total = mix.length, perRow = total <= 12 ? 4 : 5, sp = 23;
    mix.forEach((hex, idx) => {
      const row = Math.floor(idx / perRow), col = idx % perRow;
      const inRow = Math.min(perRow, total - row * perRow);
      const x = 130 - ((inRow - 1) * sp) / 2 + col * sp, y = 162 - row * 22;
      s += '<circle cx="' + x + '" cy="' + y + '" r="9.5" fill="' + hex + '" stroke="' + C.bg + '" stroke-width="1.5"/>';
      s += '<circle cx="' + (x - 3) + '" cy="' + (y - 3) + '" r="2.4" fill="#ffffff" fill-opacity="0.55"/>';
    });
    cols.forEach((c, i) => {
      const y = 62 + i * 30;
      s += '<circle cx="252" cy="' + y + '" r="8" fill="' + c.hex + '"/>';
      s += '<text x="268" y="' + (y + 5) + '" font-size="13" font-weight="600" fill="' + C.text + '">' + counts[i] + ' ' + esc(counts[i] === 1 ? c.en : c.pl) + '</text>';
    });
    s += '<text x="252" y="' + (62 + cols.length * 30 + 8) + '" font-size="12" fill="' + C.muted + '">Totalt: ' + total + '</text>';
    return s + '</svg>';
  }

  function spinnerSvg(sectorCols, cols, label) {
    const W = 340, H = 216, cx = 108, cy = 116, R = 86, n = sectorCols.length;
    let s = svgOpen(W, H, 360, label);
    const ang = (i) => (-90 + 360 * i / n) * Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const a0 = ang(i), a1 = ang(i + 1);
      const p0 = (cx + R * Math.cos(a0)).toFixed(2) + ' ' + (cy + R * Math.sin(a0)).toFixed(2);
      const p1 = (cx + R * Math.cos(a1)).toFixed(2) + ' ' + (cy + R * Math.sin(a1)).toFixed(2);
      s += '<path d="M' + cx + ' ' + cy + ' L' + p0 + ' A' + R + ' ' + R + ' 0 0 1 ' + p1 + ' Z" fill="' + sectorCols[i].hex + '" fill-opacity="0.88" stroke="' + C.bg + '" stroke-width="2.5"/>';
    }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + C.text + '" stroke-width="2"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + C.bg + '" stroke="' + C.text + '" stroke-width="2"/>';
    s += '<polygon points="' + (cx - 10) + ',' + (cy - R - 16) + ' ' + (cx + 10) + ',' + (cy - R - 16) + ' ' + cx + ',' + (cy - R + 6) + '" fill="' + C.text + '" stroke="' + C.bg + '" stroke-width="1.5"/>';
    cols.forEach((c, i) => {
      const cnt = sectorCols.filter((x) => x === c).length;
      const y = 70 + i * 30;
      s += '<rect x="222" y="' + (y - 9) + '" width="16" height="16" rx="3" fill="' + c.hex + '"/>';
      s += '<text x="246" y="' + (y + 4) + '" font-size="13" font-weight="600" fill="' + C.text + '">' + cnt + ' ' + esc(cnt === 1 ? c.ett : c.pl) + ' fält</text>';
    });
    s += '<text x="222" y="' + (70 + cols.length * 30 + 4) + '" font-size="12" fill="' + C.muted + '">Totalt: ' + n + ' lika stora fält</text>';
    return s + '</svg>';
  }

  function buildProbability() {
    const type = pick(['bag_pct', 'bag_pct', 'spinner', 'not_pct', 'bag_frac']);

    if (type === 'spinner') {
      const n = pick([4, 5, 10]);
      const k = n === 4 ? 2 : pick([2, 3]);
      const cols = shuffle(COLORS).slice(0, k);
      const counts = partition(n, k);
      const ti = rnd(0, k - 1), fav = counts[ti], tc = cols[ti];
      const sectors = [];
      cols.forEach((c, i) => { for (let j = 0; j < counts[i]; j++) sectors.push(c); });
      const ans = fav * 100 / n;
      return {
        sig: 'spin' + n + counts.join('') + ti,
        model: model('brakstapel', { num: fav, den: n, percent: true, endsOnly: true }), steps: [S('Antal fält med rätt färg:', fav), S('Antal fält totalt:', n), S(fav + '/' + n + ' i procent =', ans)],
        task: numTask(ans,
          'Redaktionens lyckohjul har ' + n + ' lika stora fält. Hur stor är sannolikheten att pilen stannar på ett ' + tc.ett + ' fält? Svara i procent.',
          spinnerSvg(shuffle(sectors), cols, 'Lyckohjul med ' + n + ' fält'),
          [
            'Sannolikhet = antal gynnsamma fält / antal fält totalt. Alla fält är lika stora.',
            'Det finns ' + fav + ' ' + tc.ett + ' av totalt ' + n + ' fält: ' + fav + '/' + n + '.',
            fav + '/' + n + ' = ' + (fav * 100 / n) + '/100 = ' + ans + ' %. (Förläng med ' + (100 / n) + ' så att nämnaren blir 100.)'
          ],
          [
            [fav, 'Angav antalet fält i stället för sannolikheten i procent.'],
            [100 - ans, 'Räknade sannolikheten för de andra färgerna (motsatt händelse).'],
            [100 / k, 'Antog att alla färger är lika sannolika – räknade färger i stället för fält.'],
            [Math.round(100 / k), 'Antog att alla färger är lika sannolika – räknade färger i stället för fält.'],
            [Math.floor(100 / k), 'Antog att alla färger är lika sannolika – räknade färger i stället för fält.'],
            [fav * 100 / (n - fav), 'Jämförde gynnsamma med ogynnsamma fält (' + fav + ' mot ' + (n - fav) + ') i stället för med alla fält.'],
            [n !== 10 ? fav * 10 : NaN, 'Antog att varje fält är värt 10 % – men det finns ' + n + ' fält, inte 10.']
          ], '%')
      };
    }

    const k = pick([2, 3, 3]);
    const cols = shuffle(COLORS).slice(0, k);

    if (type === 'bag_frac') {
      let total, counts, ti, fav;
      do {
        total = rnd(6, 12); counts = partition(total, k); ti = rnd(0, k - 1); fav = counts[ti];
      } while (fav * 2 === total);
      const tc = cols[ti];
      const correct = fav + '/' + total;
      const odds = fav + '/' + (total - fav);
      const comp = (total - fav) + '/' + total;
      const flip = total + '/' + fav;
      const choices = shuffle([correct, odds, comp, flip]);
      const map = {};
      map[odds] = 'Jämförde gynnsamma med ogynnsamma kulor (' + fav + ' mot ' + (total - fav) + ') – nämnaren ska vara alla kulor.';
      map[comp] = 'Räknade sannolikheten att kulan INTE är ' + tc.en + ' (motsatt händelse).';
      map[flip] = 'Vände på bråket – täljare och nämnare bytte plats.';
      return {
        sig: 'frac' + counts.join('') + ti,
        steps: [S('Gynnsamma kulor:', fav), S('Alla kulor:', total)],
        task: {
          prompt: 'I prisdragningen ligger ' + listCounts(cols, counts, 'kulor') + ' i en påse. Du drar en kula utan att titta. Vilket bråk visar sannolikheten att kulan är ' + tc.en + '?',
          visualHtml: bagSvg(cols, counts, 'Påse med ' + total + ' kulor'),
          inputType: 'choice',
          choices: choices,
          correctAnswer: correct,
          unit: '',
          hints: [
            'Sannolikhet = antal gynnsamma utfall / antal möjliga utfall.',
            'Gynnsamma: de ' + fav + ' ' + (fav === 1 ? tc.en : tc.pl) + ' kulorna. Möjliga: alla ' + total + ' kulor.',
            'Sannolikheten = ' + fav + '/' + total + ' (täljare: ' + fav + ' ' + (fav === 1 ? tc.en : tc.pl) + ', nämnare: ' + total + ' kulor totalt).'
          ],
          detectMisconception: makeChoiceDetector(correct, map)
        }
      };
    }

    const total = pick([4, 5, 10, 10, 20, 20, 25]);
    const kk = total === 4 ? 2 : k;
    const cols2 = cols.slice(0, kk);
    const counts = partition(total, kk);
    const ti = rnd(0, kk - 1), fav = counts[ti], tc = cols2[ti];
    const pct = fav * 100 / total;
    const per = 100 / total;
    const visual = bagSvg(cols2, counts, 'Påse med ' + total + ' kulor');

    if (type === 'not_pct') {
      const ans = 100 - pct, other = total - fav;
      return {
        sig: 'not' + total + counts.join('') + ti,
        model: model('brakstapel', { num: other, den: total, percent: true, endsOnly: true }), steps: [S('Kulor som inte är ' + tc.pl + ': ' + total + ' − ' + fav + ' =', other), S('En kula är värd 100 / ' + total + ' =', per), S(other + ' · ' + per + ' =', ans)],
        task: numTask(ans,
          'I prisdragningen ligger ' + listCounts(cols2, counts, 'kulor') + ' i en påse. Du drar en kula utan att titta. Hur stor är sannolikheten att kulan INTE är ' + tc.en + '? Svara i procent.',
          visual,
          [
            'Räkna hur många kulor som INTE är ' + tc.pl + '. Sannolikhet = gynnsamma / alla.',
            'Kulor som inte är ' + tc.pl + ': ' + total + ' − ' + fav + ' = ' + other + '. Sannolikheten blir ' + other + '/' + total + '.',
            other + '/' + total + ' = ' + (other * per) + '/100 = ' + ans + ' %. (Eller: 100 % − ' + pct + ' % = ' + ans + ' %.)'
          ],
          [
            [pct, 'Räknade sannolikheten att kulan ÄR ' + tc.en + ' – missade ordet INTE.'],
            [other, 'Angav antalet kulor i stället för sannolikheten i procent.'],
            [fav, 'Angav antalet ' + tc.pl + ' kulor i stället för sannolikheten.'],
            [total !== 10 ? other * 10 : NaN, 'Antog att varje kula är värd 10 % – men det finns ' + total + ' kulor, inte 10.'],
            [other * 100 / fav, 'Jämförde kulorna med varandra (' + other + ' mot ' + fav + ') i stället för med alla ' + total + ' kulor.']
          ], '%')
      };
    }

    // bag_pct
    return {
      sig: 'pct' + total + counts.join('') + ti,
      model: model('brakstapel', { num: fav, den: total, percent: true, endsOnly: true }), steps: [S('Kulor med rätt färg:', fav), S('En kula är värd 100 / ' + total + ' =', per), S(fav + ' · ' + per + ' =', pct)],
      task: numTask(pct,
        'I prisdragningen ligger ' + listCounts(cols2, counts, 'kulor') + ' i en påse. Du drar en kula utan att titta. Hur stor är sannolikheten att kulan är ' + tc.en + '? Svara i procent.',
        visual,
        [
          'Sannolikhet = antal gynnsamma utfall / antal möjliga utfall. Gör sedan om bråket till hundradelar.',
          'Det finns ' + fav + ' ' + (fav === 1 ? tc.en : tc.pl) + ' av totalt ' + total + ' kulor: ' + fav + '/' + total + '.',
          fav + '/' + total + ' = ' + pct + '/100 = ' + pct + ' %. (Förläng med ' + per + ' så att nämnaren blir 100.)'
        ],
        [
          [fav, 'Angav antalet ' + tc.pl + ' kulor i stället för sannolikheten i procent.'],
          [100 - pct, 'Räknade sannolikheten för de andra färgerna (motsatt händelse).'],
          [fav * 100 / (total - fav), 'Jämförde ' + tc.pl + ' med övriga kulor (' + fav + ' mot ' + (total - fav) + ') i stället för med alla ' + total + '.'],
          [Math.round(fav * 100 / (total - fav)), 'Jämförde ' + tc.pl + ' med övriga kulor (' + fav + ' mot ' + (total - fav) + ') i stället för med alla ' + total + '.'],
          [total !== 10 ? fav * 10 : NaN, 'Antog att varje kula är värd 10 % – men det finns ' + total + ' kulor, inte 10.'],
          [100 / kk, 'Antog att alla färger är lika sannolika – räknade färger i stället för kulor.'],
          [Math.round(100 / kk), 'Antog att alla färger är lika sannolika – räknade färger i stället för kulor.'],
          [Math.floor(100 / kk), 'Antog att alla färger är lika sannolika – räknade färger i stället för kulor.'],
          [total, 'Angav totala antalet kulor.']
        ], '%')
    };
  }

  /* =====================================================================
     SKILL 4 – Enkel kombinatorik
     ===================================================================== */
  function columnsSvg(cats, label) {
    const colW = 104, W = Math.max(300, cats.length * colW + 20);
    const maxItems = Math.max.apply(null, cats.map((c) => c.items.length));
    const H = 46 + maxItems * 30 + 6;
    const x0 = (W - cats.length * colW) / 2;
    const palette = [C.sky, C.green, C.amber];
    let s = svgOpen(W, H, 360, label);
    cats.forEach((cat, ci) => {
      const x = x0 + ci * colW + 6, col = palette[ci % palette.length];
      s += '<text x="' + (x + 46) + '" y="22" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + col + '">' + esc(cat.title) + '</text>';
      cat.items.forEach((it, i) => {
        const y = 34 + i * 30;
        s += '<rect x="' + x + '" y="' + y + '" width="92" height="24" rx="12" fill="' + col + '" fill-opacity="0.14" stroke="' + col + '" stroke-width="1.5"/>';
        s += '<text x="' + (x + 46) + '" y="' + (y + 16) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="' + C.text + '">' + esc(it) + '</text>';
      });
    });
    return s + '</svg>';
  }

  function codeSvg(L, d, norep, label) {
    const W = 320, H = 128, bw = 46, gap = 14;
    const total = L * bw + (L - 1) * gap;
    let x = (W - total) / 2;
    let s = svgOpen(W, H, 340, label);
    s += '<rect x="' + (x - 16) + '" y="10" width="' + (total + 32) + '" height="74" rx="12" fill="' + C.panel + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    for (let i = 0; i < L; i++) {
      s += '<rect x="' + x + '" y="22" width="' + bw + '" height="50" rx="8" fill="' + C.amber + '" fill-opacity="0.12" stroke="' + C.amber + '" stroke-width="2"/>';
      s += '<text x="' + (x + bw / 2) + '" y="55" text-anchor="middle" font-size="22" font-weight="700" fill="' + C.amber + '">?</text>';
      x += bw + gap;
    }
    const digits = Array.from({ length: d }, (_, i) => i + 1).join('  ');
    s += '<text x="' + (W / 2) + '" y="104" text-anchor="middle" font-size="13" font-weight="600" fill="' + C.text + '">Siffror: ' + digits + '</text>';
    s += '<text x="' + (W / 2) + '" y="121" text-anchor="middle" font-size="11.5" fill="' + (norep ? C.red : C.green) + '">' + (norep ? 'alla siffror måste vara olika' : 'samma siffra får upprepas') + '</text>';
    return s + '</svg>';
  }

  function heroesCircleSvg(names, label) {
    const n = names.length, W = 300, H = 200, cx = 150, cy = 100, R = 72;
    let s = svgOpen(W, H, 320, label);
    names.forEach((nm, i) => {
      const a = -Math.PI / 2 + 2 * Math.PI * i / n;
      const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="19" fill="' + C.sky + '" fill-opacity="0.15" stroke="' + C.sky + '" stroke-width="1.8"/>';
      s += '<text x="' + x.toFixed(1) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + C.text + '">' + esc(nm.charAt(0)) + '</text>';
    });
    s += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="11" fill="' + C.muted + '">Rita strecken!</text>';
    return s + '</svg>';
  }

  function lineupSvg(names, label) {
    const n = names.length, W = 320, H = 130, bw = 58, gap = 12;
    const total = n * bw + (n - 1) * gap;
    let s = svgOpen(W, H, 340, label);
    let x = (W - total) / 2;
    names.forEach((nm) => {
      s += '<rect x="' + x + '" y="12" width="' + bw + '" height="26" rx="13" fill="' + C.green + '" fill-opacity="0.14" stroke="' + C.green + '" stroke-width="1.5"/>';
      s += '<text x="' + (x + bw / 2) + '" y="29" text-anchor="middle" font-size="11.5" font-weight="600" fill="' + C.text + '">' + esc(nm) + '</text>';
      x += bw + gap;
    });
    x = (W - total) / 2;
    for (let i = 0; i < n; i++) {
      s += '<rect x="' + x + '" y="58" width="' + bw + '" height="44" rx="8" fill="' + C.amber + '" fill-opacity="0.1" stroke="' + C.amber + '" stroke-width="1.8" stroke-dasharray="5 4"/>';
      s += '<text x="' + (x + bw / 2) + '" y="86" text-anchor="middle" font-size="18" font-weight="700" fill="' + C.amber + '">?</text>';
      s += '<text x="' + (x + bw / 2) + '" y="120" text-anchor="middle" font-size="10.5" fill="' + C.muted + '">plats ' + (i + 1) + '</text>';
      x += bw + gap;
    }
    return s + '</svg>';
  }

  const HERO_NAMES = ['Peter', 'Miles', 'Gwen', 'Cindy', 'Jessica', 'Ben', 'Anya'];

  function buildCombinatorics() {
    const type = pick(['outfit', 'outfit', 'code_rep', 'code_norep', 'handshake', 'order']);

    if (type === 'outfit') {
      const three = Math.random() < 0.4;
      const a = rnd(2, 5), b = rnd(2, 5), c = three ? rnd(2, 3) : 1;
      const ans = a * b * c;
      const masks = shuffle(['Röd', 'Svart', 'Blå', 'Vit', 'Guld']).slice(0, a);
      const suits = shuffle(['Klassisk', 'Stealth', 'Arktisk', 'Rustning', 'Neon']).slice(0, b);
      const gloves = shuffle(['Nät', 'Grepp', 'Lätta']).slice(0, c);
      const cats = [{ title: 'Masker', items: masks }, { title: 'Dräkter', items: suits }];
      if (three) cats.push({ title: 'Handskar', items: gloves });
      const rules = [
        [a + b + c * (three ? 1 : 0), 'Adderade antalet alternativ i stället för att multiplicera.'],
        [three ? a * b : NaN, 'Glömde handskarna – räknade bara masker och dräkter.'],
        [three ? a * c : NaN, 'Glömde dräkterna i beräkningen.'],
        [three ? b * c : NaN, 'Glömde maskerna i beräkningen.'],
        [three ? a * b + c : NaN, 'Multiplicerade två kategorier men adderade den tredje.'],
        [Math.max(a, b, c), 'Räknade bara den största gruppen.']
      ];
      return {
        sig: 'outfit' + a + b + c,
        model: model('rutnat', { w: b, h: a, caption: 'Varje ruta är en kombination: ' + a + ' masker (rader) · ' + b + ' dräkter (kolumner)' + (three ? ', sedan · ' + c + ' handskar' : '') }), steps: [S(a + ' masker · ' + b + ' dräkter =', a * b)].concat(three ? [S((a * b) + ' · ' + c + ' handskar =', ans)] : []),
        task: numTask(ans,
          'Spider-Man ska välja utrustning till kvällens patrull. Han har ' + a + ' masker och ' + b + ' dräkter' + (three ? ' och ' + c + ' par handskar' : '') + '. Han tar en av varje sort. Hur många olika kombinationer kan han välja mellan?',
          columnsSvg(cats, 'Utrustning att kombinera'),
          [
            'Tänk dig ett träddiagram: varje mask kan kombineras med varje dräkt' + (three ? ', och varje sådan kombination med varje par handskar.' : '.'),
            'Mask 1 kan ha ' + b + ' olika dräkter, mask 2 kan också ha ' + b + ' … Det blir ' + a + ' grupper med ' + b + ' i varje' + (three ? ', och varje kombination kan ha ' + c + ' olika handskar.' : '.'),
            a + ' · ' + b + (three ? ' · ' + c : '') + ' = ' + ans + ' kombinationer.'
          ],
          rules)
      };
    }

    if (type === 'code_rep' || type === 'code_norep') {
      const norep = type === 'code_norep';
      const L = pick([2, 2, 3]);
      const d = norep ? rnd(L === 3 ? 4 : 3, 6) : rnd(3, L === 3 ? 4 : 6);
      const pow = Math.pow(d, L);
      const perm = L === 2 ? d * (d - 1) : d * (d - 1) * (d - 2);
      const ans = norep ? perm : pow;
      const digitsTxt = '1–' + d;
      const factors = norep ? (L === 2 ? d + ' · ' + (d - 1) : d + ' · ' + (d - 1) + ' · ' + (d - 2)) : Array(L).fill(d).join(' · ');
      const rules = norep
        ? [
          [pow, 'Glömde att siffrorna måste vara olika – räknade med upprepning (' + Array(L).fill(d).join(' · ') + ').'],
          [d * L, 'Multiplicerade antalet siffror med antalet platser i stället för att räkna val per plats.'],
          [L === 2 ? d + (d - 1) : d + (d - 1) + (d - 2), 'Adderade antalet val per plats i stället för att multiplicera.'],
          [L === 2 ? d * (d - 1) / 2 : d * (d - 1) * (d - 2) / 6, 'Räknade bara vilka siffror som ingår – men ordningen spelar roll i en kod.']
        ]
        : [
          [d * L, 'Multiplicerade antalet siffror med antalet platser (' + d + ' · ' + L + ') i stället för ' + Array(L).fill(d).join(' · ') + '.'],
          [perm, 'Antog att siffrorna inte får upprepas – men här får samma siffra användas flera gånger.'],
          [L === 3 ? d * d : NaN, 'Räknade bara med två av de tre platserna.']
        ];
      return {
        sig: type + L + d,
        kind: type, steps: [S('Val för siffra 1:', d), S('Val för siffra 2:', norep ? d - 1 : d)].concat(L === 3 ? [S('Val för siffra 3:', norep ? d - 2 : d)] : []).concat([S(factors + ' =', ans)]),
        task: numTask(ans,
          'Låset till Daily Bugles fotoarkiv har en kod med ' + L + ' siffror. Varje siffra kan vara ' + digitsTxt + (norep ? ', men alla siffror i koden måste vara olika.' : ', och samma siffra får användas flera gånger.') + ' Hur många olika koder finns det?',
          codeSvg(L, d, norep, 'Kodlås med ' + L + ' platser'),
          [
            'Hur många val finns det för den första siffran? Och för den andra' + (L === 3 ? ' och tredje' : '') + '?',
            norep
              ? 'Första siffran: ' + d + ' val. Andra: bara ' + (d - 1) + ' kvar (den första får inte användas igen)' + (L === 3 ? '. Tredje: ' + (d - 2) + ' kvar.' : '.')
              : 'Första siffran: ' + d + ' val. Andra: ' + d + ' val' + (L === 3 ? '. Tredje: ' + d + ' val' : '') + ' (upprepning är tillåten).',
            factors + ' = ' + ans + ' koder.'
          ],
          rules)
      };
    }

    if (type === 'handshake') {
      const n = rnd(3, 7), ans = n * (n - 1) / 2;
      const names = HERO_NAMES.slice(0, n);
      const seq = Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ');
      return {
        sig: 'hand' + n,
        steps: [S('Hur många skakar varje hjälte hand med?', n - 1), S(n + ' · ' + (n - 1) + ' =', n * (n - 1)), S('Varje handskakning räknades två gånger: ' + (n * (n - 1)) + ' / 2 =', ans)],
        task: numTask(ans,
          n + ' spindelhjältar möts på Daily Bugles tak. Alla ska skaka hand med alla andra exakt en gång. Hur många handskakningar blir det?',
          heroesCircleSvg(names, n + ' hjältar i en ring'),
          [
            'Rita en prick för varje hjälte och dra ett streck för varje handskakning. Eller: hur många skakar varje hjälte hand med?',
            'Varje hjälte skakar hand med ' + (n - 1) + ' andra: ' + n + ' · ' + (n - 1) + ' = ' + (n * (n - 1)) + '. Men då har varje handskakning räknats två gånger (A–B och B–A).',
            (n * (n - 1)) + ' / 2 = ' + ans + ' handskakningar. (Kontroll: ' + seq + ' = ' + ans + '.)'
          ],
          [
            [n * (n - 1), 'Räknade varje handskakning två gånger – A–B och B–A är samma handskakning.'],
            [n * n, 'Lät varje hjälte skaka hand med sig själv och dubbelräknade.'],
            [n, 'Svarade antalet hjältar i stället för antalet handskakningar.'],
            [n - 1, 'Räknade bara handskakningarna för en enda hjälte.'],
            [n * (n + 1) / 2, 'Räknade ett steg för mycket (' + n + ' + ' + (n - 1) + ' + … i stället för ' + (n - 1) + ' + ' + (n - 2) + ' + …).']
          ])
      };
    }

    // order
    const n = pick([3, 4, 4]);
    const names = shuffle(HERO_NAMES).slice(0, n);
    const fact = n === 3 ? 6 : 24;
    const chain = n === 3 ? '3 · 2 · 1' : '4 · 3 · 2 · 1';
    return {
      sig: 'order' + n + names.join(''),
      steps: [S('Val för plats 1:', n), S('Val för plats 2:', n - 1), S('Val för plats 3:', n - 2)].concat(n === 4 ? [S('Val för plats 4:', 1)] : []).concat([S(chain + ' =', fact)]),
      task: numTask(fact,
        n + ' hjältar (' + names.join(', ') + ') ska ställa sig på rad för ett foto till förstasidan. På hur många olika sätt kan de ställa sig?',
        lineupSvg(names, n + ' hjältar och ' + n + ' platser'),
        [
          'Hur många kan stå på plats 1? När någon står där – hur många finns kvar till plats 2?',
          'Plats 1: ' + n + ' val. Plats 2: ' + (n - 1) + ' val. Plats 3: ' + (n - 2) + ' val' + (n === 4 ? '. Plats 4: 1 val.' : '.'),
          chain + ' = ' + fact + ' olika sätt.'
        ],
        [
          [n * n, 'Räknade ' + n + ' · ' + n + ' – glömde att en hjälte inte kan stå på två platser samtidigt.'],
          [n === 4 ? 10 : NaN, 'Adderade i stället för att multiplicera (4 + 3 + 2 + 1).'],
          [n, 'Svarade antalet hjältar i stället för antalet ordningar.'],
          [n === 4 ? 12 : NaN, 'Stannade för tidigt – räknade bara 4 · 3.']
        ])
    };
  }

  /* =====================================================================
     LEVEL-DEFINITION
     ===================================================================== */
  window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];
  window.SPIDER_LEVELS.push({
    id: 'level4',
    order: 4,
    districtName: 'Daily Bugle',
    lgrTopic: 'Sannolikhet & Statistik',
    accentColor: 0xf59e0b,
    storyIntro: 'Generatorn till nästa energibarriär sitter gömd i Daily Bugles tryckeri – men dörrkoden är inbakad i tidningens statistik. Läs av diagrammen, räkna ut lägesmått och chanser, och lista ut hur många kombinationer koden kan ha. Varje rätt svar för dig närmare Spider-Man!',
    storyOutro: 'Siffrorna stämde! Tryckpressarna stannar, generatorn slocknar och energibarriären runt Spider-Man fladdrar och försvinner. Morgondagens förstasida: "Mattehjälte räddar Spider-Man!"',

    clues: [
      {
        id: 'c4_1',
        title: 'Fotografens anteckning',
        pos: { x: -16, z: -18 },
        text: 'Läs alltid skalan på diagrammets lodräta axel först! Om varje stödlinje är värd 10 är en stapel som slutar mitt emellan 20 och 30 värd 25.'
      },
      {
        id: 'c4_2',
        title: 'Redaktörens lapp',
        pos: { x: 20, z: -10 },
        text: 'Medelvärde: summan delat med antalet. Median: talet i mitten när talen är SORTERADE. Typvärde: talet som finns flest gånger.'
      },
      {
        id: 'c4_3',
        title: 'Chansberäkning på whiteboarden',
        pos: { x: -24, z: 20 },
        text: 'Sannolikhet = gynnsamma utfall / alla möjliga utfall. 3 röda kulor av 10 ger 3/10 = 30 %. Räkna kulor eller fält – inte färger!'
      },
      {
        id: 'c4_4',
        title: 'Låskodens hemlighet',
        pos: { x: 14, z: 25 },
        text: 'Med 3 masker och 4 dräkter kan varje mask kombineras med varje dräkt: 3 · 4 = 12 kombinationer. Multiplicera – addera inte!'
      }
    ],

    skills: [
      {
        skillId: 'stat_diagram_read',
        name: 'Läsa stapeldiagram & tabeller',
        lgrCategory: 'Statistik',
        handbookHtml:
          '<p><b>1. Läs skalan först:</b> hur mycket är varje ' + hl('stödlinje', C.sky) + ' värd? (t.ex. 0, 10, 20, 30 …)</p>' +
          '<p><b>2. Följ stapelns topp</b> rakt åt vänster till skalan. Slutar den ' + hl('mitt emellan', C.amber) + ' 20 och 30 är värdet ' + hl('25', C.amber) + '.</p>' +
          '<p><b>"Hur många fler"</b> = skillnad: ' + hl('stora − lilla', C.green) + '. &nbsp; <b>"Sammanlagt"</b> = ' + hl('addera alla', C.green) + '.</p>' +
          '<p>Exempel: Tis 35, Ons 20 &nbsp;→&nbsp; 35 − 20 = ' + hl('15 fler', C.sky) + '</p>',
        generate: fresh(buildDiagram)
      },
      {
        skillId: 'stat_central_tendency',
        name: 'Lägesmått: medelvärde, median, typvärde',
        lgrCategory: 'Statistik',
        handbookHtml:
          '<p>Data: 4, 9, 2, 9, 6</p>' +
          '<p>' + hl('Medelvärde', C.sky) + ' = summan / antalet = (4 + 9 + 2 + 9 + 6) / 5 = 30 / 5 = ' + hl('6', C.sky) + '</p>' +
          '<p>' + hl('Median', C.green) + ': <b>sortera först!</b> 2, 4, ' + hl('6', C.green) + ', 9, 9 → mittersta talet = ' + hl('6', C.green) + '. Vid jämnt antal: medelvärdet av de två mittersta.</p>' +
          '<p>' + hl('Typvärde', C.amber) + ' = talet som finns flest gånger = ' + hl('9', C.amber) + ' (inte hur många gånger!)</p>',
        generate: fresh(buildCentral)
      },
      {
        skillId: 'prob_basic',
        name: 'Sannolikhet i bråk- och procentform',
        lgrCategory: 'Sannolikhet',
        handbookHtml:
          '<p><b>Sannolikhet</b> = ' + hl('antal gynnsamma utfall', C.green) + ' / ' + hl('antal möjliga utfall', C.sky) + '</p>' +
          '<p>3 röda och 7 blå kulor: P(röd) = ' + hl('3', C.green) + '/' + hl('10', C.sky) + ' = 30/100 = ' + hl('30 %', C.amber) + '</p>' +
          '<p>Nämnaren är <b>alla</b> kulor (eller fält) – inte bara de andra färgerna.</p>' +
          '<p><b>INTE röd:</b> 100 % − 30 % = ' + hl('70 %', C.amber) + '</p>' +
          '<p>Två färger betyder <b>inte</b> automatiskt 50 % – räkna kulorna!</p>',
        generate: fresh(buildProbability)
      },
      {
        skillId: 'comb_counting',
        name: 'Enkel kombinatorik',
        lgrCategory: 'Sannolikhet',
        handbookHtml:
          '<p><b>Multiplikationsprincipen:</b> antal val för första sak · antal val för andra sak …</p>' +
          '<p>' + hl('3 masker', C.sky) + ' och ' + hl('4 dräkter', C.green) + ' → 3 · 4 = ' + hl('12 kombinationer', C.amber) + '</p>' +
          '<p>Kod med 2 siffror (1–4), upprepning OK → 4 · 4 = ' + hl('16', C.amber) + '. Alla olika → 4 · 3 = ' + hl('12', C.amber) + '</p>' +
          '<p>4 personer i rad → 4 · 3 · 2 · 1 = ' + hl('24', C.amber) + '</p>' +
          '<p>Alla skakar hand med alla (5 st) → 5 · 4 / 2 = ' + hl('10', C.amber) + ' (dela med 2 – annars räknas varje handslag två gånger)</p>',
        generate: fresh(buildCombinatorics)
      }
    ]
  });
})();
