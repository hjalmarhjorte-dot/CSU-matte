/* =====================================================================
   Operation Rädda Spider-Man – LEVEL 3: Central Park Lab
   Algebra & Programmering (Lgr22 åk 4–6)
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
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const concatNum = (a, b) => Number(String(a) + String(b));
  const rutor = (n) => n + (n === 1 ? ' ruta' : ' rutor');
  const hl = (txt, color) => '<span style="color:' + color + ';font-weight:700">' + txt + '</span>';

  function toNum(v) {
    if (v === null || v === undefined) return NaN;
    const s = String(v).trim().replace(/[\s ]+/g, '').replace(/[−–]/g, '-').replace(',', '.');
    if (s === '') return NaN;
    return parseFloat(s);
  }

  // rules: [[värde, 'beskrivning'], ...] – första träffen vinner. Värden som råkar vara lika med rätt svar ignoreras.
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

  // Undviker att exakt samma uppgift kommer två gånger i rad.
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
    green: '#34d399', red: '#f87171', violet: '#a78bfa', line: '#334155', panel: '#1e293b', bg: '#0f172a'
  };
  const FONT = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  function svgOpen(w, h, maxW, label) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="w-full mx-auto" ' +
      'style="width:100%;max-width:' + maxW + 'px;height:auto;display:block;margin:0 auto" role="img" aria-label="' +
      esc(label) + '" font-family="' + FONT + '">';
  }
  function arrowRight(x1, y, x2, color) {
    return '<line x1="' + x1 + '" y1="' + y + '" x2="' + (x2 - 9) + '" y2="' + y + '" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="' + x2 + ',' + y + ' ' + (x2 - 11) + ',' + (y - 6) + ' ' + (x2 - 11) + ',' + (y + 6) + '" fill="' + color + '"/>';
  }

  /* =====================================================================
     SKILL 1 – Likhetstecknet & enkla ekvationer (balansvåg)
     ===================================================================== */
  function itemWidth(it) {
    const len = String(it.label).length;
    return it.kind === 'x' ? Math.max(26, 12 + 9 * len) : Math.max(32, 14 + 9 * len);
  }
  function drawItem(it, x, y, w) {
    const h = 26, cx = x + w / 2;
    if (it.kind === 'x') {
      const q = it.label === '?';
      const col = q ? C.sky : C.green;
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + col + '" fill-opacity="0.16" stroke="' + col + '" stroke-width="1.8"' + (q ? ' stroke-dasharray="4 3"' : '') + '/>' +
        '<text x="' + cx + '" y="' + (y + 18) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + C.text + '"' + (q ? '' : ' font-style="italic"') + '>' + esc(it.label) + '</text>';
    }
    return '<rect x="' + (cx - 5) + '" y="' + (y - 4) + '" width="10" height="7" rx="3" fill="none" stroke="' + C.amber + '" stroke-width="1.6"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + C.amber + '" fill-opacity="0.18" stroke="' + C.amber + '" stroke-width="1.8"/>' +
      '<text x="' + cx + '" y="' + (y + 18) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + C.amber + '">' + esc(it.label) + '</text>';
  }
  function layoutItems(items, cx, baseY) {
    const maxW = 124, gap = 4, h = 26, rowGap = 7;
    const rows = [];
    let cur = [], curW = 0;
    items.forEach((it) => {
      const w = itemWidth(it);
      const needed = cur.length ? curW + gap + w : w;
      if (cur.length && needed > maxW) { rows.push({ items: cur, w: curW }); cur = [{ it: it, w: w }]; curW = w; }
      else { cur.push({ it: it, w: w }); curW = needed; }
    });
    if (cur.length) rows.push({ items: cur, w: curW });
    let out = '';
    rows.forEach((row, ri) => {
      const y = baseY - 1 - h - ri * (h + rowGap);
      let x = cx - row.w / 2;
      row.items.forEach((o) => { out += drawItem(o.it, x, y, o.w); x += o.w + gap; });
    });
    return out;
  }
  function balanceSvg(left, right, label) {
    const W = 320, H = 172, beamY = 118;
    let s = svgOpen(W, H, 340, label);
    s += '<polygon points="160,' + (beamY + 6) + ' 140,' + (beamY + 40) + ' 180,' + (beamY + 40) + '" fill="' + C.line + '" stroke="' + C.muted + '" stroke-width="1.5"/>';
    s += '<rect x="118" y="' + (beamY + 40) + '" width="84" height="6" rx="3" fill="#475569"/>';
    s += '<rect x="12" y="' + beamY + '" width="296" height="7" rx="3.5" fill="' + C.sky + '" fill-opacity="0.85"/>';
    s += '<circle cx="160" cy="' + (beamY - 20) + '" r="13" fill="' + C.bg + '" stroke="' + C.green + '" stroke-width="2"/>';
    s += '<text x="160" y="' + (beamY - 14) + '" text-anchor="middle" font-size="18" font-weight="700" fill="' + C.green + '">=</text>';
    s += layoutItems(left, 82, beamY);
    s += layoutItems(right, 238, beamY);
    s += '<text x="70" y="' + (beamY + 30) + '" text-anchor="middle" font-size="11" fill="' + C.muted + '">vänster sida</text>';
    s += '<text x="250" y="' + (beamY + 30) + '" text-anchor="middle" font-size="11" fill="' + C.muted + '">höger sida</text>';
    return s + '</svg>';
  }
  // Stapelmodell för x − a = b
  function barModelSvg(a, b, label) {
    const W = 320, H = 118, x0 = 20, x1 = 300;
    const split = x0 + (x1 - x0) * (b / (a + b));
    let s = svgOpen(W, H, 340, label);
    s += '<rect x="' + x0 + '" y="12" width="' + (x1 - x0) + '" height="32" rx="6" fill="' + C.green + '" fill-opacity="0.16" stroke="' + C.green + '" stroke-width="1.8"/>';
    s += '<text x="' + ((x0 + x1) / 2) + '" y="34" text-anchor="middle" font-size="17" font-weight="700" font-style="italic" fill="' + C.text + '">x</text>';
    s += '<rect x="' + x0 + '" y="56" width="' + (split - x0 - 2) + '" height="32" rx="6" fill="' + C.sky + '" fill-opacity="0.16" stroke="' + C.sky + '" stroke-width="1.8"/>';
    s += '<text x="' + ((x0 + split) / 2) + '" y="78" text-anchor="middle" font-size="15" font-weight="700" fill="' + C.sky + '">' + b + '</text>';
    s += '<rect x="' + (split + 2) + '" y="56" width="' + (x1 - split - 2) + '" height="32" rx="6" fill="' + C.amber + '" fill-opacity="0.12" stroke="' + C.amber + '" stroke-width="1.8" stroke-dasharray="5 4"/>';
    s += '<text x="' + ((split + x1) / 2) + '" y="78" text-anchor="middle" font-size="15" font-weight="700" fill="' + C.amber + '">' + a + '</text>';
    s += '<text x="' + ((x0 + split) / 2) + '" y="106" text-anchor="middle" font-size="11" fill="' + C.muted + '">kvar</text>';
    s += '<text x="' + ((split + x1) / 2) + '" y="106" text-anchor="middle" font-size="11" fill="' + C.muted + '">togs bort</text>';
    return s + '</svg>';
  }

  function buildEquation() {
    const type = pick(['add', 'sub', 'mul', 'two', 'eq']);
    const W = (v) => ({ kind: 'w', label: v });
    const X = (v) => ({ kind: 'x', label: v || 'x' });
    const Xs = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(X()); return a; };

    if (type === 'add') {
      const x = rnd(3, 30), a = rnd(2, 19), b = x + a;
      const flip = Math.random() < 0.5;
      const eq = flip ? a + ' + x = ' + b : 'x + ' + a + ' = ' + b;
      return {
        sig: 'add' + x + '_' + a + flip,
        kind: 'add', steps: [S('Vilket tal ska bort från båda sidor?', a), S('x = ' + b + ' − ' + a + ' =', x)],
        task: numTask(x,
          'Labbvågen måste vara i balans för att dörren ska öppnas. Lös ekvationen: ' + eq + '. Vad är x?',
          balanceSvg(flip ? [W(a), X()] : [X(), W(a)], [W(b)], 'Balansvåg: ' + eq),
          [
            'Likhetstecknet betyder att båda sidor väger lika mycket. Hur får du x ensamt – och vad måste du då göra med den andra sidan?',
            'Ta bort ' + a + ' från båda sidor av vågen: ' + eq + '  →  x = ' + b + ' − ' + a,
            'x = ' + b + ' − ' + a + ' = ' + x + '. Kontroll: ' + (flip ? a + ' + ' + x : x + ' + ' + a) + ' = ' + b + ' ✓'
          ],
          [
            [b + a, 'Adderade ' + a + ' i stället för att subtrahera – för att få x ensamt ska ' + a + ' tas bort från båda sidor.'],
            [b, 'Skrev bara högerledet (' + b + ') – tog inte bort ' + a + ' från båda sidor.'],
            [x + 1, 'Rätt metod (subtrahera från båda sidor) men räknefel med 1.'],
            [x - 1, 'Rätt metod (subtrahera från båda sidor) men räknefel med 1.']
          ])
      };
    }

    if (type === 'sub') {
      const a = rnd(2, 15), b = rnd(2, 25), x = a + b;
      const eq = 'x − ' + a + ' = ' + b;
      return {
        sig: 'sub' + x + '_' + a,
        kind: 'sub', steps: [S('Vilket tal ska läggas tillbaka på båda sidor?', a), S('x = ' + b + ' + ' + a + ' =', x)],
        task: numTask(x,
          'En del av energin (' + a + ' enheter) har läckt ut ur labbets batteri. Kvar finns ' + b + ' enheter. Lös ekvationen: ' + eq + '. Vad är x?',
          barModelSvg(a, b, 'Stapelmodell: ' + eq),
          [
            'Tänk baklänges: x minskade med ' + a + ' och blev ' + b + '. Vad var x innan något togs bort?',
            'Gör motsatsen på båda sidor: ' + eq + '  →  x = ' + b + ' + ' + a,
            'x = ' + b + ' + ' + a + ' = ' + x + '. Kontroll: ' + x + ' − ' + a + ' = ' + b + ' ✓'
          ],
          [
            [b - a, 'Subtraherade ' + a + ' igen i stället för att addera – motsatsen till "minus ' + a + '" är "plus ' + a + '".'],
            [b, 'Skrev bara högerledet (' + b + ') – lade inte tillbaka ' + a + '.'],
            [x + 1, 'Rätt metod (addera ' + a + ' på båda sidor) men räknefel med 1.'],
            [x - 1, 'Rätt metod (addera ' + a + ' på båda sidor) men räknefel med 1.']
          ])
      };
    }

    if (type === 'mul') {
      const a = rnd(2, 6), x = rnd(2, 12), c = a * x;
      const eq = a + 'x = ' + c;
      return {
        sig: 'mul' + a + '_' + x,
        kind: 'mul', steps: [S('Hur många x-paket ligger på vågen?', a), S('x = ' + c + ' / ' + a + ' =', x)],
        task: numTask(x,
          'Lös ekvationen: ' + eq + '  (' + a + 'x betyder ' + a + ' · x). Vad är x?',
          balanceSvg(Xs(a), [W(c)], 'Balansvåg: ' + eq),
          [
            a + 'x betyder att det ligger ' + a + ' lika tunga x-paket på vågen. Hur tungt är ETT paket?',
            'Dela båda sidor med ' + a + ':  ' + a + 'x / ' + a + ' = ' + c + ' / ' + a,
            'x = ' + c + ' / ' + a + ' = ' + x + '. Kontroll: ' + a + ' · ' + x + ' = ' + c + ' ✓'
          ],
          [
            [c - a, 'Subtraherade koefficienten ' + a + ' i stället för att dividera – ' + a + 'x betyder ' + a + ' · x.'],
            [c * a, 'Multiplicerade med ' + a + ' i stället för att dividera.'],
            [c, 'Glömde dela bort koefficienten – svarade ' + c + ' i stället för ' + c + ' / ' + a + '.'],
            [c + a, 'Adderade koefficienten i stället för att dividera.']
          ])
      };
    }

    if (type === 'two') {
      const a = rnd(2, 5), x = rnd(2, 12), b = rnd(1, 20), c = a * x + b;
      const eq = a + 'x + ' + b + ' = ' + c;
      const rules = [
        [c - b, 'Glömde dela bort koefficienten ' + a + ' – stannade vid ' + a + 'x = ' + (c - b) + '.'],
        [(c + b) / a, 'Adderade ' + b + ' i stället för att subtrahera innan divisionen.'],
        [c - b - a, 'Subtraherade koefficienten ' + a + ' i stället för att dividera med den.'],
        [c / a - b, 'Gjorde stegen i fel ordning – delade med ' + a + ' innan ' + b + ' togs bort från båda sidor.'],
        [c / a, 'Glömde ta bort ' + b + ' från båda sidor – delade bara ' + c + ' med ' + a + '.'],
        [x + 1, 'Rätt metod men räknefel med 1.'],
        [x - 1, 'Rätt metod men räknefel med 1.']
      ];
      return {
        sig: 'two' + a + '_' + x + '_' + b,
        kind: 'two', steps: [S('Ta bort ' + b + ' från båda sidor: ' + c + ' − ' + b + ' =', c - b), S('Nu är ' + a + 'x = ' + (c - b) + '. x = ' + (c - b) + ' / ' + a + ' =', x)],
        task: numTask(x,
          'Vågen vid generatorns lucka måste balansera. Lös ekvationen: ' + eq + '. Vad är x?',
          balanceSvg(Xs(a).concat([W(b)]), [W(c)], 'Balansvåg: ' + eq),
          [
            'Arbeta baklänges: ta först bort det ensamma talet från båda sidor, dela sedan bort koefficienten.',
            'Steg 1: ta bort ' + b + ' från båda sidor  →  ' + a + 'x = ' + (c - b) + '. Steg 2: dela båda sidor med ' + a + '.',
            a + 'x = ' + c + ' − ' + b + ' = ' + (c - b) + '  →  x = ' + (c - b) + ' / ' + a + ' = ' + x + '. Kontroll: ' + a + ' · ' + x + ' + ' + b + ' = ' + (a * x) + ' + ' + b + ' = ' + c + ' ✓'
          ],
          rules)
      };
    }

    // type === 'eq' – likhetstecknets betydelse
    let p, q, r, ans;
    do {
      p = rnd(5, 20); q = rnd(3, 15); r = rnd(2, p + q - 2); ans = p + q - r;
    } while (r === p || r === q || ans < 2);
    const eq = p + ' + ' + q + ' = ? + ' + r;
    return {
      sig: 'eq' + p + '_' + q + '_' + r,
      kind: 'eq', steps: [S('Vänster sida: ' + p + ' + ' + q + ' =', p + q), S('? + ' + r + ' = ' + (p + q) + '. Då är ? =', ans)],
      task: numTask(ans,
        'Vilket tal ska stå på frågetecknets plats för att likheten ska stämma?   ' + eq,
        balanceSvg([W(p), W(q)], [X('?'), W(r)], 'Balansvåg: ' + eq),
        [
          'Likhetstecknet betyder "är lika mycket som". Räkna först ut vad vänster sida är värd.',
          'Vänster sida: ' + p + ' + ' + q + ' = ' + (p + q) + '. Då måste höger sida också bli ' + (p + q) + ':  ? + ' + r + ' = ' + (p + q),
          '? = ' + (p + q) + ' − ' + r + ' = ' + ans + '. Kontroll: ' + p + ' + ' + q + ' = ' + (p + q) + ' och ' + ans + ' + ' + r + ' = ' + (p + q) + ' ✓'
        ],
        [
          [p + q, 'Tolkade likhetstecknet som "svaret blir" och skrev summan av vänster sida – men båda sidor ska vara lika mycket värda.'],
          [p + q + r, 'Räknade ihop alla tal – tolkade = som en uppmaning att räkna i stället för "lika mycket som".'],
          [ans + 1, 'Förstod likhetstecknet men räknade fel med 1.'],
          [ans - 1, 'Förstod likhetstecknet men räknade fel med 1.']
        ])
    };
  }

  /* =====================================================================
     SKILL 2 – Algebraiska uttryck: sätta in värden
     ===================================================================== */
  function machineSvg(inputText, exprText, label) {
    const W = 340, H = 120;
    let s = svgOpen(W, H, 360, label);
    s += '<rect x="6" y="38" width="96" height="44" rx="10" fill="' + C.sky + '" fill-opacity="0.12" stroke="' + C.sky + '" stroke-width="1.8"/>';
    s += '<text x="54" y="65" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.sky + '">' + esc(inputText) + '</text>';
    s += '<text x="54" y="30" text-anchor="middle" font-size="10" fill="' + C.muted + '">IN</text>';
    s += arrowRight(106, 60, 128, C.muted);
    s += '<rect x="132" y="20" width="124" height="80" rx="14" fill="' + C.green + '" fill-opacity="0.14" stroke="' + C.green + '" stroke-width="2"/>';
    s += '<circle cx="148" cy="34" r="4" fill="' + C.green + '"/><circle cx="160" cy="34" r="4" fill="' + C.amber + '"/><circle cx="172" cy="34" r="4" fill="' + C.red + '"/>';
    s += '<text x="194" y="70" text-anchor="middle" font-size="18" font-weight="700" fill="' + C.text + '">' + esc(exprText) + '</text>';
    s += arrowRight(260, 60, 282, C.muted);
    s += '<rect x="286" y="38" width="48" height="44" rx="10" fill="' + C.amber + '" fill-opacity="0.1" stroke="' + C.amber + '" stroke-width="1.8" stroke-dasharray="5 4"/>';
    s += '<text x="310" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="' + C.amber + '">?</text>';
    s += '<text x="310" y="30" text-anchor="middle" font-size="10" fill="' + C.muted + '">UT</text>';
    return s + '</svg>';
  }

  function buildExpression() {
    const type = pick(['lin', 'sub', 'par', 'story', 'two']);

    if (type === 'lin') {
      const a = rnd(2, 9), x = rnd(2, 9), b = rnd(1, 15), ans = a * x + b;
      const ex = a + 'x + ' + b;
      return {
        sig: 'lin' + a + x + b,
        kind: 'lin', model: model('delrad', { items: [{ top: a + 'x', bottom: a + ' · ' + x }, { top: String(b), bottom: String(b) }], result: '?', caption: 'Byt ut x mot ' + x + '. Räkna · före +.' }), steps: [S(a + ' · ' + x + ' =', a * x), S((a * x) + ' + ' + b + ' =', ans)],
        task: numTask(ans,
          'Labbets talmaskin räknar ut ' + ex + '. Vad kommer ut om x = ' + x + '?',
          machineSvg('x = ' + x, ex, 'Talmaskin: ' + ex + ' med x = ' + x),
          [
            'Byt ut x mot ' + x + '. Kom ihåg: ' + a + 'x betyder ' + a + ' · x, och multiplikation räknas före addition.',
            ex + '  →  ' + a + ' · ' + x + ' + ' + b,
            a + ' · ' + x + ' = ' + (a * x) + '. Sedan ' + (a * x) + ' + ' + b + ' = ' + ans + '.'
          ],
          [
            [concatNum(a, x) + b, 'Tolkade ' + a + 'x som talet ' + concatNum(a, x) + ' – skrev siffrorna bredvid varandra i stället för att multiplicera.'],
            [a + x + b, 'Adderade ' + a + ' och x i stället för att multiplicera dem.'],
            [a * (x + b), 'Räknade additionen före multiplikationen – fel prioriteringsordning.'],
            [a * x, 'Glömde lägga till ' + b + '.']
          ])
      };
    }

    if (type === 'sub') {
      const a = rnd(2, 5), x = rnd(2, 8), c = rnd(a * x + 5, 60), ans = c - a * x;
      const ex = c + ' − ' + a + 'x';
      return {
        sig: 'sub' + a + x + c,
        kind: 'esub', model: model('delrad', { op: '−', items: [{ top: String(c), bottom: String(c) }, { top: a + 'x', bottom: a + ' · ' + x }], result: '?', caption: 'Byt ut x mot ' + x + '. Räkna · före −.' }), steps: [S(a + ' · ' + x + ' =', a * x), S(c + ' − ' + (a * x) + ' =', ans)],
        task: numTask(ans,
          'Vad blir ' + ex + ' om x = ' + x + '?',
          machineSvg('x = ' + x, ex, 'Talmaskin: ' + ex + ' med x = ' + x),
          [
            'Byt ut x mot ' + x + '. ' + a + 'x betyder ' + a + ' · x – räkna multiplikationen först.',
            ex + '  →  ' + c + ' − ' + a + ' · ' + x,
            a + ' · ' + x + ' = ' + (a * x) + '. Sedan ' + c + ' − ' + (a * x) + ' = ' + ans + '.'
          ],
          [
            [(c - a) * x, 'Räknade subtraktionen före multiplikationen (' + c + ' − ' + a + ' först) – fel prioriteringsordning.'],
            [c - a - x, 'Subtraherade ' + a + ' och x var för sig i stället för att räkna ' + a + ' · x.'],
            [c + a * x, 'Adderade i stället för att subtrahera.'],
            [c - concatNum(a, x), 'Tolkade ' + a + 'x som talet ' + concatNum(a, x) + ' i stället för ' + a + ' · x.']
          ])
      };
    }

    if (type === 'par') {
      const a = rnd(2, 5), x = rnd(2, 9), b = rnd(1, 9), ans = a * (x + b);
      const ex = a + '(x + ' + b + ')';
      return {
        sig: 'par' + a + x + b,
        kind: 'par', model: model('delrad', { op: '·', items: [{ top: String(a), bottom: String(a) }, { top: '(x + ' + b + ')', bottom: '(' + x + ' + ' + b + ')' }], result: '?', caption: 'Parentesen först.' }), steps: [S('Parentesen: ' + x + ' + ' + b + ' =', x + b), S(a + ' · ' + (x + b) + ' =', ans)],
        task: numTask(ans,
          'Vad blir ' + ex + ' om x = ' + x + '?',
          machineSvg('x = ' + x, ex, 'Talmaskin: ' + ex + ' med x = ' + x),
          [
            'Räkna ut det som står inom parentesen först. Talet framför parentesen betyder "gånger".',
            ex + '  →  ' + a + ' · (' + x + ' + ' + b + ')',
            x + ' + ' + b + ' = ' + (x + b) + '. Sedan ' + a + ' · ' + (x + b) + ' = ' + ans + '.'
          ],
          [
            [a * x + b, 'Multiplicerade bara x med ' + a + ' – glömde att hela parentesen (x + ' + b + ') ska multipliceras.'],
            [a + x + b, 'Adderade ' + a + ' i stället för att multiplicera parentesen med ' + a + '.'],
            [concatNum(a, x) + b, 'Tolkade ' + a + '(x …) som att siffrorna skrivs ihop till ' + concatNum(a, x) + '.']
          ])
      };
    }

    if (type === 'story') {
      const a = rnd(2, 6), x = 5 * rnd(2, 12), b = 5 * rnd(1, 5), ans = a * x + b;
      const ex = a + 'x + ' + b;
      return {
        sig: 'story' + a + x + b,
        kind: 'story', model: model('delrad', { items: [{ top: a + 'x', bottom: a + ' · ' + x + ' kr' }, { top: String(b), bottom: b + ' kr' }], result: '? kr', caption: 'x = priset för en patron = ' + x + ' kr' }), steps: [S(a + ' · ' + x + ' =', a * x), S((a * x) + ' + ' + b + ' =', ans)],
        task: numTask(ans,
          'En patron med spindelnät kostar x kr. Priset för ' + a + ' patroner plus ' + b + ' kr i frakt skrivs ' + ex + '. Vad blir priset om x = ' + x + '?',
          machineSvg('x = ' + x, ex, 'Prismaskin: ' + ex + ' med x = ' + x),
          [
            'x är priset för EN patron. ' + a + 'x betyder priset för ' + a + ' patroner.',
            ex + '  →  ' + a + ' · ' + x + ' + ' + b,
            a + ' · ' + x + ' = ' + (a * x) + ' kr. Sedan ' + (a * x) + ' + ' + b + ' = ' + ans + ' kr.'
          ],
          [
            [concatNum(a, x) + b, 'Tolkade ' + a + 'x som talet ' + concatNum(a, x) + ' – skrev siffrorna bredvid varandra i stället för att multiplicera.'],
            [a * x, 'Glömde lägga till frakten (' + b + ' kr).'],
            [a + x + b, 'Adderade antalet patroner och priset i stället för att multiplicera.'],
            [x + b, 'Räknade bara med en patron – glömde multiplicera med ' + a + '.'],
            [a * (x + b), 'Räknade additionen före multiplikationen – fel prioriteringsordning.']
          ], 'kr')
      };
    }

    // two variabler
    const A = rnd(2, 12), k = rnd(2, 5), B = rnd(2, 9), ans = A + k * B;
    const ex = 'a + ' + k + 'b';
    return {
      sig: 'two' + A + k + B,
      kind: 'etwo', model: model('delrad', { items: [{ top: 'a', bottom: String(A) }, { top: k + 'b', bottom: k + ' · ' + B }], result: '?', caption: 'Byt ut a och b mot talen. Räkna · före +.' }), steps: [S(k + ' · ' + B + ' =', k * B), S(A + ' + ' + (k * B) + ' =', ans)],
      task: numTask(ans,
        'Vad blir ' + ex + ' om a = ' + A + ' och b = ' + B + '?',
        machineSvg('a = ' + A + ', b = ' + B, ex, 'Talmaskin: ' + ex + ' med a = ' + A + ' och b = ' + B),
        [
          'Byt ut båda bokstäverna mot sina värden. ' + k + 'b betyder ' + k + ' · b. Multiplikation före addition!',
          ex + '  →  ' + A + ' + ' + k + ' · ' + B,
          k + ' · ' + B + ' = ' + (k * B) + '. Sedan ' + A + ' + ' + (k * B) + ' = ' + ans + '.'
        ],
        [
          [(A + k) * B, 'Räknade a + ' + k + ' först – addition före multiplikation.'],
          [A + k + B, 'Tolkade ' + k + 'b som ' + k + ' + b i stället för ' + k + ' · b.'],
          [A + concatNum(k, B), 'Tolkade ' + k + 'b som talet ' + concatNum(k, B) + ' – skrev siffrorna bredvid varandra.'],
          [k * A + B, 'Multiplicerade fel variabel – räknade ' + k + ' · a i stället för ' + k + ' · b.']
        ])
    };
  }

  /* =====================================================================
     SKILL 3 – Talföljder och geometriska mönster
     ===================================================================== */
  function sequenceSvg(items, label) {
    const W = 340, H = 124, r = 20, y = 70, x0 = 30;
    const n = items.length;
    const step = (W - 2 * x0) / (n - 1);
    let s = svgOpen(W, H, 360, label);
    items.forEach((it, i) => {
      const x = x0 + i * step;
      if (i > 0 && it.kind !== 'gap' && items[i - 1].kind !== 'gap') {
        const px = x0 + (i - 1) * step;
        s += '<path d="M' + (px + 8) + ' ' + (y - r - 2) + ' Q' + ((px + x) / 2) + ' ' + (y - r - 30) + ' ' + (x - 8) + ' ' + (y - r - 2) + '" fill="none" stroke="' + C.sky + '" stroke-width="1.6" stroke-dasharray="3 3"/>';
        s += '<text x="' + ((px + x) / 2) + '" y="' + (y - r - 20) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + C.sky + '">?</text>';
      }
      if (it.kind === 'gap') {
        s += '<text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="22" font-weight="700" fill="' + C.muted + '">…</text>';
      } else if (it.kind === 'q') {
        s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + C.amber + '" fill-opacity="0.12" stroke="' + C.amber + '" stroke-width="2" stroke-dasharray="5 4"/>';
        s += '<text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" font-size="19" font-weight="700" fill="' + C.amber + '">?</text>';
      } else {
        s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + C.sky + '" fill-opacity="0.14" stroke="' + C.sky + '" stroke-width="2"/>';
        s += '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="' + (String(it.text).length > 2 ? 12 : 14) + '" font-weight="700" fill="' + C.text + '">' + esc(it.text) + '</text>';
      }
      if (it.sub) s += '<text x="' + x + '" y="' + (y + r + 18) + '" text-anchor="middle" font-size="10" fill="' + C.muted + '">' + esc(it.sub) + '</text>';
    });
    return s + '</svg>';
  }

  function tilesSvg(a, b, label) {
    const W = 320, H = 132, t = 15, gap = 34, bottom = 96;
    const widths = [1, 2, 3].map((n) => (1 + n) * t);
    const total = widths[0] + widths[1] + widths[2] + gap * 2;
    let x = (W - total) / 2;
    let s = svgOpen(W, H, 340, label);
    const tile = (tx, ty, col) => '<rect x="' + tx + '" y="' + ty + '" width="' + t + '" height="' + t + '" rx="2" fill="' + col + '" fill-opacity="0.85" stroke="' + C.bg + '" stroke-width="1.5"/>';
    for (let n = 1; n <= 3; n++) {
      for (let i = 0; i < b; i++) s += tile(x, bottom - (i + 1) * t, C.amber);
      for (let col = 0; col < n; col++) {
        for (let i = 0; i < a; i++) s += tile(x + (1 + col) * t, bottom - (i + 1) * t, C.green);
      }
      s += '<text x="' + (x + widths[n - 1] / 2) + '" y="' + (bottom + 20) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + C.text + '">Figur ' + n + '</text>';
      x += widths[n - 1] + gap;
    }
    return s + '</svg>';
  }

  function buildPattern() {
    const type = pick(['next', 'nth', 'tiles', 'mult']);

    if (type === 'next') {
      const d = pick([-1, 1, 1]) * rnd(2, 12);
      const s0 = d > 0 ? rnd(1, 40) : rnd(5 * -d + 2, 5 * -d + 40);
      const terms = [0, 1, 2, 3, 4].map((i) => s0 + i * d);
      const last = terms[4], ans = last + d;
      const items = terms.map((v, i) => ({ kind: 'num', text: v, sub: 'tal ' + (i + 1) })).concat([{ kind: 'q', sub: 'tal 6' }]);
      const word = d > 0 ? 'ökar' : 'minskar';
      return {
        sig: 'next' + s0 + '_' + d,
        kind: 'next', model: model('tallinje', { min: Math.min(terms[0], ans) - 1, max: Math.max(terms[0], ans) + 1, jumps: terms.slice(1).map((v, i) => ({ from: terms[i], to: v, label: (d > 0 ? '+' : '−') + Math.abs(d) })).concat([{ from: last, to: ans, label: '?' }]), marks: terms.map((v) => ({ value: v })).concat([{ value: ans, label: '?', color: '#34d399' }]) }), steps: [S(terms[1] + ' − ' + terms[0] + ' =', d), S(last + (d > 0 ? ' + ' : ' − ') + Math.abs(d) + ' =', ans)],
        task: numTask(ans,
          'Låskoden på labbdörren följer ett mönster: ' + terms.join(', ') + ', … Vilket tal kommer härnäst?',
          sequenceSvg(items, 'Talföljd: ' + terms.join(', ') + ', ?'),
          [
            'Jämför två tal som står bredvid varandra. Hur mycket ändras talet varje steg?',
            terms[1] + ' − ' + terms[0] + ' = ' + d + '. Talen ' + word + ' med ' + Math.abs(d) + ' varje gång.',
            'Regel: ' + (d > 0 ? '+' : '−') + Math.abs(d) + '. Nästa tal: ' + last + (d > 0 ? ' + ' : ' − ') + Math.abs(d) + ' = ' + ans + '.'
          ],
          [
            [last - d, 'Vände på regeln – gick åt fel håll (' + (d > 0 ? 'minus i stället för plus' : 'plus i stället för minus') + ').'],
            [last + 2 * d, 'Hoppade över ett tal – räknade två steg framåt.'],
            [last + 1, 'Antog att talen ökar med 1 – letade inte efter den riktiga regeln.'],
            [last + terms[0], 'Adderade första talet i stället för att hitta skillnaden mellan talen.'],
            [ans + 1, 'Hittade regeln men räknade fel med 1.'],
            [ans - 1, 'Hittade regeln men räknade fel med 1.']
          ])
      };
    }

    if (type === 'nth') {
      const d = rnd(2, 9), s0 = rnd(1, 20), n = pick([8, 10, 12, 15, 20]);
      const terms = [0, 1, 2, 3].map((i) => s0 + i * d);
      const ans = s0 + (n - 1) * d;
      const items = terms.map((v, i) => ({ kind: 'num', text: v, sub: 'nr ' + (i + 1) })).concat([{ kind: 'gap' }, { kind: 'q', sub: 'nr ' + n }]);
      return {
        sig: 'nth' + s0 + '_' + d + '_' + n,
        kind: 'nth', model: model('stapelmodell', { parts: [{ value: Math.max(s0, (n - 1) * d / 4), label: 'start ' + s0 }, { value: (n - 1) * d, label: (n - 1) + ' hopp à ' + d, shade: true }], totalLabel: 'Tal nummer ' + n + ' = ?' }), steps: [S('Hur mycket ökar talet varje gång?', d), S('Hur många hopp från nr 1 till nr ' + n + '?', n - 1), S((n - 1) + ' · ' + d + ' =', (n - 1) * d), S(s0 + ' + ' + ((n - 1) * d) + ' =', ans)],
        task: numTask(ans,
          'Talföljden fortsätter med samma regel: ' + terms.join(', ') + ', … Vilket tal står på plats nummer ' + n + '?',
          sequenceSvg(items, 'Talföljd: ' + terms.join(', ') + ' … tal nummer ' + n),
          [
            'Hitta regeln först. Hur många "hopp" är det från tal nummer 1 till tal nummer ' + n + '?',
            'Regeln är +' + d + '. Från tal 1 till tal ' + n + ' är det ' + (n - 1) + ' hopp:  ' + s0 + ' + ' + (n - 1) + ' · ' + d,
            (n - 1) + ' · ' + d + ' = ' + ((n - 1) * d) + '. Sedan ' + s0 + ' + ' + ((n - 1) * d) + ' = ' + ans + '.'
          ],
          [
            [s0 + n * d, 'Räknade ' + n + ' hopp i stället för ' + (n - 1) + ' – från tal 1 till tal ' + n + ' är det bara ' + (n - 1) + ' hopp.'],
            [n * d, 'Glömde starttalet – räknade bara ' + n + ' · ' + d + '.'],
            [terms[3] + d, 'Svarade nästa tal i följden (tal 5) i stället för tal nummer ' + n + '.'],
            [s0 * n, 'Multiplicerade starttalet med platsnumret i stället för att använda regeln.'],
            [(n % 4 === 0) ? terms[3] * (n / 4) : NaN, 'Antog att följden är proportionell och multiplicerade tal 4 med ' + (n / 4) + '.']
          ])
      };
    }

    if (type === 'tiles') {
      const a = rnd(2, 3), b = rnd(1, 3), m = pick([5, 6, 8, 10]);
      const f = (n) => a * n + b;
      const ans = f(m);
      return {
        sig: 'tiles' + a + b + m,
        kind: 'tiles', steps: [S('Hur många nya plattor kommer till varje gång?', a), S('Hur många gula plattor finns alltid?', b), S(a + ' · ' + m + ' =', a * m), S((a * m) + ' + ' + b + ' =', ans)],
        task: numTask(ans,
          'Spindelrobotarna bygger torn av plattor enligt ett mönster. Hur många plattor behövs till figur ' + m + '?',
          tilesSvg(a, b, 'Mönster med plattor: figur 1 till 3'),
          [
            'Räkna plattorna i figur 1, 2 och 3. Hur många nya plattor tillkommer varje gång – och vilka finns alltid kvar?',
            'Figur 1: ' + f(1) + ', figur 2: ' + f(2) + ', figur 3: ' + f(3) + '. Det tillkommer ' + a + ' gröna plattor per figur. De ' + b + ' gula finns alltid.',
            'Regel: antal = ' + a + ' · figurnummer + ' + b + '. Figur ' + m + ': ' + a + ' · ' + m + ' + ' + b + ' = ' + (a * m) + ' + ' + b + ' = ' + ans + '.'
          ],
          [
            [a * m, 'Glömde de ' + b + ' gula plattorna som finns i varje figur.'],
            [f(1) * m, 'Tog figur 1 gånger ' + m + ' – mönstret växer inte så, de gula plattorna finns bara en gång.'],
            [(m === 6) ? f(3) * 2 : NaN, 'Dubblade figur 3 för att få figur 6 – men mönstret är inte proportionellt.'],
            [f(4), 'Räknade ut nästa figur (figur 4) i stället för figur ' + m + '.'],
            [f(m) + a, 'Räknade ett steg för mycket (fick figur ' + (m + 1) + ').'],
            [f(m) - a, 'Räknade ett steg för lite (fick figur ' + (m - 1) + ').']
          ])
      };
    }

    // mult – fördubbling/tredubbling
    const r = pick([2, 2, 3]);
    const s0 = r === 2 ? rnd(1, 6) : rnd(1, 3);
    const terms = [0, 1, 2, 3].map((i) => s0 * Math.pow(r, i));
    const last = terms[3], ans = last * r;
    const items = terms.map((v, i) => ({ kind: 'num', text: v, sub: 'tal ' + (i + 1) })).concat([{ kind: 'q', sub: 'tal 5' }]);
    const word = r === 2 ? 'fördubblas' : 'tredubblas';
    return {
      sig: 'mult' + s0 + '_' + r,
      kind: 'mult', steps: [S(terms[1] + ' / ' + terms[0] + ' =', r), S(last + ' · ' + r + ' =', ans)],
      task: numTask(ans,
        'En spindelrobot kopierar sig själv. Antalet robotar växer så här: ' + terms.join(', ') + ', … Hur många robotar blir det härnäst?',
        sequenceSvg(items, 'Talföljd: ' + terms.join(', ') + ', ?'),
        [
          'Ökar talen med lika mycket varje gång? Prova i stället om du kan multiplicera med något.',
          terms[0] + ' · ' + r + ' = ' + terms[1] + ', ' + terms[1] + ' · ' + r + ' = ' + terms[2] + '. Talen ' + word + ' varje gång.',
          'Regel: · ' + r + '. Nästa tal: ' + last + ' · ' + r + ' = ' + ans + '.'
        ],
        [
          [last + (last - terms[2]), 'Antog att talen ökar med samma tal varje gång (+' + (last - terms[2]) + ') – men här ' + word + ' talen.'],
          [r === 3 ? last * 2 : NaN, 'Använde fel faktor – multiplicerade med 2 i stället för 3.'],
          [last + r, 'Adderade ' + r + ' i stället för att multiplicera med ' + r + '.'],
          [last * r * r, 'Hoppade över ett steg – multiplicerade två gånger.']
        ])
    };
  }

  /* =====================================================================
     SKILL 4 – Algoritmer & programmering (Spindel-drönare i rutnät)
     ===================================================================== */
  const N = 6;
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
  const DIR = ['uppåt', 'åt höger', 'nedåt', 'åt vänster'];
  const cellNo = (r, c) => r * N + c + 1;
  const TURN = { R: 'höger', L: 'vänster' };

  function runProgram(start, k, body, after, opt) {
    opt = opt || {};
    let r = start.r, c = start.c, d = start.d, ok = true;
    const visited = [[r, c]];
    const log = [];
    const exec = (cmd) => {
      if (cmd.op === 'F') {
        const steps = Math.max(0, cmd.n + (opt.stepDelta || 0));
        for (let i = 0; i < steps; i++) {
          r += DR[d]; c += DC[d];
          if (r < 0 || r >= N || c < 0 || c >= N) ok = false;
          visited.push([r, c]);
        }
      } else {
        let t = cmd.op === 'R' ? 1 : 3;
        if (opt.swap) t = 4 - t;
        d = (d + t) % 4;
      }
    };
    for (let i = 0; i < k; i++) { body.forEach(exec); log.push({ r: r, c: c, d: d }); }
    const afterLog = [];
    if (!opt.skipAfter) after.forEach((cmd) => { exec(cmd); afterLog.push({ r: r, c: c, d: d }); });
    return { ok: ok, r: r, c: c, d: d, visited: visited, log: log, afterLog: afterLog };
  }

  function cmdText(cmd) {
    return cmd.op === 'F' ? 'Gå ' + cmd.n + ' steg fram' : 'Sväng ' + TURN[cmd.op];
  }
  function programText(kText, body, after) {
    let t = 'Upprepa ' + kText + ' gånger: [' + body.map(cmdText).join(', ') + ']';
    if (after.length) t += ', sedan ' + after.map(cmdText).join(', ');
    return t;
  }
  function programLines(kText, body, after) {
    return [{ t: 'Upprepa ' + kText + ' gånger:', type: 'loop' }]
      .concat(body.map((c) => ({ t: cmdText(c), type: 'in' })))
      .concat(after.map((c) => ({ t: cmdText(c), type: 'cmd' })));
  }

  function star(cx, cy, R, r, col) {
    let pts = '';
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? R : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      pts += (cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1) + ' ';
    }
    return '<polygon points="' + pts.trim() + '" fill="' + col + '" stroke="' + C.bg + '" stroke-width="1"/>';
  }
  function droneSvg(cx, cy, d) {
    let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (d * 90) + ') scale(0.9)">';
    [-4, -1, 2, 5].forEach((y, i) => {
      const spread = 10 + (i === 1 || i === 2 ? 2 : 0);
      s += '<path d="M-5 ' + y + ' L-' + spread + ' ' + (y - 4) + ' L-' + (spread + 3) + ' ' + (y + 2) + '" stroke="' + C.sky + '" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
      s += '<path d="M5 ' + y + ' L' + spread + ' ' + (y - 4) + ' L' + (spread + 3) + ' ' + (y + 2) + '" stroke="' + C.sky + '" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
    });
    s += '<ellipse cx="0" cy="2" rx="6.5" ry="8" fill="' + C.panel + '" stroke="' + C.sky + '" stroke-width="1.8"/>';
    s += '<circle cx="0" cy="-8" r="4.5" fill="' + C.panel + '" stroke="' + C.sky + '" stroke-width="1.6"/>';
    s += '<circle cx="-1.8" cy="-8.5" r="1.2" fill="' + C.amber + '"/><circle cx="1.8" cy="-8.5" r="1.2" fill="' + C.amber + '"/>';
    s += '<polygon points="0,-21 -6.5,-13.5 6.5,-13.5" fill="' + C.amber + '" stroke="' + C.bg + '" stroke-width="1"/>';
    return s + '</g>';
  }

  function codePanel(lines, w, h, legend) {
    let s = '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="10" fill="' + C.panel + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    s += '<text x="12" y="22" font-size="11" font-weight="700" letter-spacing="1.5" fill="' + C.sky + '">PROGRAM</text>';
    let y = 48, loopStart = null, loopEnd = null;
    lines.forEach((ln) => {
      if (ln.type === 'loop') {
        s += '<text x="12" y="' + y + '" font-family="' + MONO + '" font-size="12" font-weight="700" fill="' + C.amber + '">' + esc(ln.t) + '</text>';
        loopStart = y + 6;
      } else if (ln.type === 'in') {
        s += '<text x="30" y="' + y + '" font-family="' + MONO + '" font-size="12" fill="' + C.green + '">' + esc(ln.t) + '</text>';
        loopEnd = y;
      } else {
        s += '<text x="12" y="' + y + '" font-family="' + MONO + '" font-size="12" fill="' + C.text + '">' + esc(ln.t) + '</text>';
      }
      y += 24;
    });
    if (loopStart !== null && loopEnd !== null) {
      s += '<path d="M19 ' + loopStart + ' L19 ' + (loopEnd + 5) + ' L25 ' + (loopEnd + 5) + '" stroke="' + C.amber + '" stroke-width="1.6" fill="none"/>';
    }
    if (legend) {
      const ly = h - 44;
      s += '<rect x="12" y="' + ly + '" width="14" height="14" rx="2" fill="#ef4444" fill-opacity="0.3" stroke="' + C.red + '"/>';
      s += '<text x="32" y="' + (ly + 11) + '" font-size="11" fill="' + C.soft + '">laserfält</text>';
      if (legend === 'target') {
        s += star(102, ly + 7, 8, 3.5, C.amber);
        s += '<text x="114" y="' + (ly + 11) + '" font-size="11" fill="' + C.soft + '">mål</text>';
      }
      s += '<text x="12" y="' + (ly + 34) + '" font-size="10.5" fill="' + C.muted + '">Pilen visar åt vilket håll drönaren tittar.</text>';
    }
    return s;
  }

  function gridSvg(o) {
    const cs = 38, ox = 8, oy = 8, gw = cs * N;
    const pw = 200, W = ox + gw + 12 + pw + 6, H = gw + 16;
    let s = svgOpen(W, H, 480, o.label);
    s += '<rect x="' + ox + '" y="' + oy + '" width="' + gw + '" height="' + gw + '" rx="6" fill="#111c33" stroke="' + C.line + '" stroke-width="1.5"/>';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const x = ox + c * cs, y = oy + r * cs;
        if (o.lasers.has(r + ',' + c)) {
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (cs - 4) + '" height="' + (cs - 4) + '" rx="4" fill="#ef4444" fill-opacity="0.22" stroke="' + C.red + '" stroke-width="1.2"/>';
          [0.38, 0.6, 0.82].forEach((f) => {
            s += '<line x1="' + (x + 5) + '" y1="' + (y + cs * f) + '" x2="' + (x + cs - 5) + '" y2="' + (y + cs * f) + '" stroke="' + C.red + '" stroke-width="1.6" stroke-linecap="round"/>';
          });
        }
        s += '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" fill="none" stroke="' + C.line + '" stroke-width="1"/>';
        s += '<text x="' + (x + 3) + '" y="' + (y + 11) + '" font-size="9.5" font-weight="600" fill="' + C.soft + '">' + cellNo(r, c) + '</text>';
      }
    }
    if (o.target) s += star(ox + o.target.c * cs + cs / 2, oy + o.target.r * cs + cs / 2 + 2, 13, 5.5, C.amber);
    s += droneSvg(ox + o.drone.c * cs + cs / 2 + 2, oy + o.drone.r * cs + cs / 2 + 4, o.drone.d);
    s += '<g transform="translate(' + (ox + gw + 12) + ' ' + oy + ')">' + codePanel(o.code, pw, gw, o.target ? 'target' : 'laser') + '</g>';
    return s + '</svg>';
  }

  function pickLasers(visitedSet, count, mustInclude) {
    const lasers = new Set();
    (mustInclude || []).forEach((key) => { if (!visitedSet.has(key)) lasers.add(key); });
    const free = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const key = r + ',' + c; if (!visitedSet.has(key) && !lasers.has(key)) free.push(key); }
    shuffle(free).slice(0, Math.max(0, count - lasers.size)).forEach((key) => lasers.add(key));
    return lasers;
  }

  function buildFinalCell() {
    let start, k, n, turn, body, after, res;
    let found = false;
    for (let t = 0; t < 400 && !found; t++) {
      k = rnd(2, 3); n = rnd(1, 3); turn = pick(['R', 'L']);
      after = Math.random() < 0.5 ? [{ op: 'F', n: rnd(1, 2) }] : [];
      start = { r: rnd(0, N - 1), c: rnd(0, N - 1), d: rnd(0, 3) };
      body = [{ op: 'F', n: n }, { op: turn }];
      res = runProgram(start, k, body, after);
      if (res.ok && !(res.r === start.r && res.c === start.c)) found = true;
    }
    if (!found) {
      start = { r: 4, c: 1, d: 0 }; k = 2; n = 2; turn = 'R'; after = [{ op: 'F', n: 1 }];
      body = [{ op: 'F', n: 2 }, { op: 'R' }];
      res = runProgram(start, k, body, after);
    }
    const ans = cellNo(res.r, res.c);
    const alt = (kk, opt) => { const r2 = runProgram(start, kk, body, after, opt); return r2.ok ? cellNo(r2.r, r2.c) : NaN; };
    const rules = [
      [alt(1), 'Körde bara loopens innehåll en gång – missade "Upprepa ' + k + ' gånger".'],
      [alt(k, { swap: true }), 'Svängde åt fel håll – förväxlade höger och vänster.'],
      [n >= 2 ? alt(k, { stepDelta: -1 }) : NaN, 'Räknade startrutan som ett steg – gick ett steg för lite vid varje "Gå".'],
      [alt(k, { stepDelta: 1 }), 'Räknade ett steg för mycket vid varje "Gå".'],
      [after.length ? alt(k, { skipAfter: true }) : NaN, 'Glömde det sista kommandot efter loopen.'],
      [alt(k - 1), 'Räknade fel antal varv i loopen (ett varv för lite).'],
      [alt(k + 1), 'Räknade fel antal varv i loopen (ett varv för mycket).'],
      [cellNo(start.r, start.c), 'Svarade startrutan – följde inte programmet.']
    ];
    const visitedSet = new Set(res.visited.map((p) => p[0] + ',' + p[1]));
    const lasers = pickLasers(visitedSet, rnd(4, 6));
    const startNo = cellNo(start.r, start.c);
    let trace = 'Start: ruta ' + startNo + ', tittar ' + DIR[start.d] + '. ';
    res.log.forEach((p, i) => {
      trace += 'Varv ' + (i + 1) + ': går ' + n + ' steg till ruta ' + cellNo(p.r, p.c) + ' och svänger ' + TURN[turn] + ' (tittar nu ' + DIR[p.d] + '). ';
    });
    res.afterLog.forEach((p, i) => { trace += 'Efter loopen: ' + cmdText(after[i]).toLowerCase() + ' till ruta ' + cellNo(p.r, p.c) + '. '; });
    trace += 'Slutruta: ' + ans + '.';
    return {
      sig: 'fin' + startNo + start.d + k + n + turn + after.length,
      kind: 'fin', steps: res.log.map((p, i) => S('Efter varv ' + (i + 1) + ': vilken ruta?', cellNo(p.r, p.c))).concat(res.afterLog.length ? [S('Efter loopen: vilken ruta?', ans)] : []),
      task: numTask(ans,
        'Spindel-drönaren startar på ruta ' + startNo + ' och tittar ' + DIR[start.d] + '. Den kör programmet: ' + programText(String(k), body, after) + '. På vilken ruta stannar drönaren?',
        gridSvg({ lasers: lasers, drone: start, target: null, code: programLines(String(k), body, after), label: 'Rutnät 6 gånger 6 med drönare på ruta ' + startNo }),
        [
          'Följ programmet kommando för kommando med fingret. Håll koll på åt vilket håll drönaren tittar – "Sväng" flyttar den inte, den vrider sig bara.',
          'Loopen körs ' + k + ' gånger. Varje varv: gå ' + n + ' steg fram, sväng ' + TURN[turn] + '.' + (after.length ? ' Efter loopen: ' + cmdText(after[0]).toLowerCase() + '.' : '') + ' Skriv upp rutnumret efter varje varv.',
          trace
        ],
        rules)
    };
  }

  function buildTotalSteps() {
    const k = rnd(3, 6), n = rnd(2, 5), two = Math.random() < 0.5, p = two ? rnd(1, 4) : 0, m = rnd(1, 4);
    const body = two ? [{ op: 'F', n: n }, { op: 'L' }, { op: 'F', n: p }] : [{ op: 'F', n: n }, { op: 'R' }];
    const after = [{ op: 'F', n: m }];
    const per = n + p, ans = k * per + m;
    const lines = programLines(String(k), body, after);
    const h = 48 + lines.length * 24 + 4;
    const visual = svgOpen(240, h, 260, 'Program: ' + programText(String(k), body, after)) + codePanel(lines, 240, h, null) + '</svg>';
    const rules = [
      [per + m, 'Räknade bara loopens innehåll en gång – missade att den upprepas ' + k + ' gånger.'],
      [k * (per + m), 'Lade in det sista kommandot i loopen – räknade de ' + m + ' stegen ' + k + ' gånger.'],
      [k + per + m, 'Adderade antalet upprepningar i stället för att multiplicera.'],
      [k * per, 'Glömde kommandot efter loopen (' + m + ' steg).'],
      [two ? k * n + m : NaN, 'Glömde ett av "Gå"-kommandona inne i loopen.'],
      [(k - 1) * per + m, 'Räknade ett varv för lite i loopen.'],
      [(k + 1) * per + m, 'Räknade ett varv för mycket i loopen.'],
      [k * (per + 1) + m, 'Räknade "Sväng" som ett steg – svängar flyttar inte drönaren.']
    ];
    return {
      sig: 'steps' + k + n + p + m,
      kind: 'steps', steps: [S('Steg i ett varv:', per), S(k + ' varv · ' + per + ' steg =', k * per), S((k * per) + ' + ' + m + ' steg efter loopen =', ans)],
      task: numTask(ans,
        'Hur många steg går Spindel-drönaren totalt när den kör programmet? ' + programText(String(k), body, after) + '.',
        visual,
        [
          'Räkna först hur många steg drönaren går under ETT varv i loopen. "Sväng" är inga steg.',
          'Ett varv: ' + (two ? n + ' + ' + p + ' = ' + per : String(n)) + ' steg. Loopen körs ' + k + ' gånger. Efter loopen kommer ' + m + ' steg till.',
          k + ' · ' + per + ' = ' + (k * per) + ' steg i loopen. ' + (k * per) + ' + ' + m + ' = ' + ans + ' steg totalt.'
        ],
        rules, 'steg')
    };
  }

  function buildLoopCount() {
    let a, b, k, r0, c0, found = false;
    for (let t = 0; t < 300 && !found; t++) {
      a = rnd(1, 2); b = rnd(1, 2); k = rnd(2, 4);
      if (a * k > 5 || b * k > 5) continue;
      r0 = rnd(b * k, N - 1); c0 = rnd(0, N - 1 - a * k);
      found = true;
    }
    if (!found) { a = 1; b = 1; k = 3; r0 = 5; c0 = 1; }
    const start = { r: r0, c: c0, d: 1 };
    const body = [{ op: 'F', n: a }, { op: 'L' }, { op: 'F', n: b }, { op: 'R' }];
    const res = runProgram(start, k, body, []);
    const target = { r: res.r, c: res.c };
    const visitedSet = new Set(res.visited.map((p) => p[0] + ',' + p[1]));
    const blocks = [];
    if (c0 + a + 1 < N) blocks.push(r0 + ',' + (c0 + a + 1));
    if (r0 - 1 >= 0) blocks.push((r0 - 1) + ',' + c0);
    const lasers = pickLasers(visitedSet, rnd(4, 6), blocks);
    const startNo = cellNo(r0, c0), tNo = cellNo(target.r, target.c);
    let trace = 'Start: ruta ' + startNo + '. ';
    res.log.forEach((p, i) => { trace += 'Varv ' + (i + 1) + ' → ruta ' + cellNo(p.r, p.c) + '. '; });
    const rules = [
      [k * (a + b), 'Räknade antalet steg i stället för antalet varv i loopen.'],
      [k * a, 'Räknade bara rutorna åt höger – inte hur många varv som behövs.'],
      [k * b, 'Räknade bara rutorna uppåt – inte hur många varv som behövs.'],
      [k + 1, 'Räknade ett varv för mycket – drönaren skulle passera målet.'],
      [k - 1, 'Räknade ett varv för lite – drönaren når inte ända fram.'],
      [k * 4, 'Räknade antalet kommandon i stället för antalet varv.']
    ];
    return {
      sig: 'loop' + startNo + a + b + k,
      kind: 'loop', steps: [S('Rutor åt höger på ett varv:', a), S('Rutor åt höger till stjärnan:', a * k), S((a * k) + ' / ' + a + ' =', k)],
      task: numTask(k,
        'Spindel-drönaren på ruta ' + startNo + ' tittar åt höger och ska nå stjärnan på ruta ' + tNo + ' utan att röra laserfälten. Programmet är: Upprepa ? gånger: [' + body.map(cmdText).join(', ') + ']. Hur många gånger måste loopen upprepas?',
        gridSvg({ lasers: lasers, drone: start, target: target, code: programLines('?', body, []), label: 'Rutnät med drönare på ruta ' + startNo + ' och mål på ruta ' + tNo }),
        [
          'Ett varv i loopen flyttar drönaren som ett trappsteg. Ta reda på hur långt den kommer på ETT varv.',
          'Ett varv: ' + rutor(a) + ' åt höger och ' + rutor(b) + ' uppåt. Stjärnan ligger ' + rutor(a * k) + ' åt höger och ' + rutor(b * k) + ' uppåt från starten.',
          (a * k) + ' / ' + a + ' = ' + k + ' varv (och ' + (b * k) + ' / ' + b + ' = ' + k + '). ' + trace + 'Svar: ' + k + ' gånger.'
        ],
        rules)
    };
  }

  function buildProgramming() {
    const t = pick(['final', 'final', 'steps', 'loops']);
    if (t === 'final') return buildFinalCell();
    if (t === 'steps') return buildTotalSteps();
    return buildLoopCount();
  }

  /* =====================================================================
     LEVEL-DEFINITION
     ===================================================================== */
  window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];
  window.SPIDER_LEVELS.push({
    id: 'level3',
    order: 3,
    districtName: 'Central Park Lab',
    lgrTopic: 'Algebra & Programmering',
    accentColor: 0x10b981,
    storyIntro: 'Under Central Park har skurkarna byggt ett hemligt labb, och generatorn där inne driver laserbarriären som håller Spider-Man fången. Labbets dörrar låses bara upp med algebra – och Peters gamla Spindel-drönare väntar på dina programkommandon. Balansera vågarna, knäck mönsterkoderna och styr drönaren rätt!',
    storyOutro: 'Vågen står i balans, koden är knäckt och drönaren landade exakt på rätt ruta! Generatorn under Central Park tystnar och laserbarriären slocknar. Spåret leder vidare till Daily Bugle …',

    clues: [
      {
        id: 'c3_1',
        title: 'Peters anteckning #1',
        pos: { x: -14, z: -12 },
        text: 'Likhetstecknet (=) betyder inte "svaret blir". Det betyder "är lika mycket som" – som en våg i balans. Gör du något på ena sidan måste du göra exakt samma sak på den andra!'
      },
      {
        id: 'c3_2',
        title: 'Labbjournal: Variabeln x',
        pos: { x: 18, z: -20 },
        text: '3x betyder 3 · x. Om x = 5 blir 3x alltså 15 – inte 35! Och kom ihåg: multiplikation räknas före addition.'
      },
      {
        id: 'c3_3',
        title: 'Mönsterkoden på muren',
        pos: { x: -22, z: 17 },
        text: 'Hitta regeln genom att jämföra tal som står bredvid varandra. Från tal nummer 1 till tal nummer 10 är det bara 9 hopp!'
      },
      {
        id: 'c3_4',
        title: 'Drönarens manual',
        pos: { x: 24, z: 14 },
        text: '"Upprepa 3 gånger" betyder att allt inom hakparentesen körs 3 gånger i rad. "Sväng höger" flyttar inte drönaren – den vrider sig bara på samma ruta.'
      }
    ],

    skills: [
      {
        skillId: 'alg_eq_balance',
        name: 'Likhetstecknet & enkla ekvationer',
        lgrCategory: 'Algebra',
        handbookHtml:
          '<p><b>Likhetstecknet</b> betyder att båda sidor är ' + hl('lika mycket värda', C.green) + ' – som en balansvåg.</p>' +
          '<p><b>Regel:</b> Gör samma sak på båda sidor tills ' + hl('x', C.green) + ' står ensamt.</p>' +
          '<p>' + hl('x', C.green) + ' + ' + hl('7', C.amber) + ' = 19 &nbsp;→&nbsp; ta bort ' + hl('7', C.amber) + ' från båda sidor &nbsp;→&nbsp; x = ' + hl('12', C.sky) + '</p>' +
          '<p>' + hl('4', C.amber) + hl('x', C.green) + ' = 28 &nbsp;→&nbsp; dela båda sidor med ' + hl('4', C.amber) + ' &nbsp;→&nbsp; x = ' + hl('7', C.sky) + '</p>' +
          '<p>' + hl('3', C.amber) + hl('x', C.green) + ' + ' + hl('5', C.amber) + ' = 20 &nbsp;→&nbsp; först −5: 3x = 15 &nbsp;→&nbsp; sedan /3: x = ' + hl('5', C.sky) + '</p>' +
          '<p><b>Kolla alltid:</b> sätt in svaret och se om vågen väger jämnt!</p>',
        generate: fresh(buildEquation)
      },
      {
        skillId: 'alg_expr_substitute',
        name: 'Algebraiska uttryck & variabler',
        lgrCategory: 'Algebra',
        handbookHtml:
          '<p>En <b>variabel</b> (t.ex. ' + hl('x', C.green) + ') är en bokstav som står för ett tal.</p>' +
          '<p>' + hl('3x', C.green) + ' betyder ' + hl('3 · x', C.sky) + '. Siffran och bokstaven ska <b>multipliceras</b> – inte skrivas ihop!</p>' +
          '<p>Exempel: 3x + 4 när x = ' + hl('5', C.amber) + ' &nbsp;→&nbsp; 3 · ' + hl('5', C.amber) + ' + 4 = 15 + 4 = ' + hl('19', C.sky) + '</p>' +
          '<p><b>Ordning:</b> parenteser först, sedan · och /, sist + och −.</p>' +
          '<p>2(x + 3) när x = ' + hl('4', C.amber) + ' &nbsp;→&nbsp; 2 · (' + hl('4', C.amber) + ' + 3) = 2 · 7 = ' + hl('14', C.sky) + '</p>',
        generate: fresh(buildExpression)
      },
      {
        skillId: 'alg_patterns',
        name: 'Talföljder & geometriska mönster',
        lgrCategory: 'Algebra',
        handbookHtml:
          '<p><b>Hitta regeln:</b> jämför tal som står bredvid varandra.</p>' +
          '<p>5, 8, 11, 14 … &nbsp;→&nbsp; regeln är ' + hl('+3', C.green) + ' &nbsp;→&nbsp; nästa tal: ' + hl('17', C.sky) + '</p>' +
          '<p>3, 6, 12, 24 … &nbsp;→&nbsp; regeln är ' + hl('· 2', C.amber) + ' (fördubbling) &nbsp;→&nbsp; nästa tal: ' + hl('48', C.sky) + '</p>' +
          '<p><b>Tal nummer n:</b> starttal + ' + hl('(n − 1)', C.amber) + ' · steg. Tal nr 10 i 5, 8, 11 … är 5 + ' + hl('9', C.amber) + ' · 3 = ' + hl('32', C.sky) + '</p>' +
          '<p><b>Figurmönster:</b> leta efter det som är ' + hl('lika i alla figurer', C.amber) + ' och det som ' + hl('växer', C.green) + ' varje steg.</p>',
        generate: fresh(buildPattern)
      },
      {
        skillId: 'prog_loops_grid',
        name: 'Algoritmer & programmering (loopar)',
        lgrCategory: 'Programmering',
        handbookHtml:
          '<p>En <b>algoritm</b> är en steg-för-steg-instruktion. Datorn följer den <b>exakt</b>.</p>' +
          '<p>' + hl('Upprepa 3 gånger:', C.amber) + ' [' + hl('Gå 2 steg fram, Sväng höger', C.green) + '] betyder att det inom hakparentesen körs ' + hl('3 gånger', C.amber) + ' i rad.</p>' +
          '<p>' + hl('Sväng', C.green) + ' vrider drönaren på samma ruta – den flyttar sig inte.</p>' +
          '<p><b>Antal steg:</b> steg per varv · antal varv. Exempel: 3 · 2 = ' + hl('6 steg', C.sky) + '</p>' +
          '<p><b>Tips:</b> peka med fingret och skriv upp rutnumret efter varje varv.</p>',
        generate: fresh(buildProgramming)
      }
    ]
  });
})();
