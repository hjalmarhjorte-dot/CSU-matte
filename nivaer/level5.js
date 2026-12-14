/* =====================================================================
   Operation Rädda Spider-Man – LEVEL 5: Hamnen & Brooklyn
   Samband & Förändring (Lgr22 åk 4–6)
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
  const hl = (txt, color) => '<span style="color:' + color + ';font-weight:700">' + txt + '</span>';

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
     SKILL 1 – Koordinatsystemet (första kvadranten, 0–8)
     ===================================================================== */
  const PT_COLORS = [C.amber, C.green, C.pink, C.violet, C.sky];
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];

  function coordSvg(points, label) {
    const W = 300, H = 300, ox = 42, oy = 258, u = 26, M = 8;
    let s = svgOpen(W, H, 340, label);
    for (let i = 0; i <= M; i++) {
      s += '<line x1="' + (ox + i * u) + '" y1="' + oy + '" x2="' + (ox + i * u) + '" y2="' + (oy - M * u) + '" stroke="' + C.line + '" stroke-width="1"/>';
      s += '<line x1="' + ox + '" y1="' + (oy - i * u) + '" x2="' + (ox + M * u) + '" y2="' + (oy - i * u) + '" stroke="' + C.line + '" stroke-width="1"/>';
      s += '<text x="' + (ox + i * u) + '" y="' + (oy + 18) + '" text-anchor="middle" font-size="12" font-weight="600" fill="' + C.text + '">' + i + '</text>';
      if (i > 0) s += '<text x="' + (ox - 10) + '" y="' + (oy - i * u + 4) + '" text-anchor="end" font-size="12" font-weight="600" fill="' + C.text + '">' + i + '</text>';
    }
    const xe = ox + M * u + 16, ye = oy - M * u - 16;
    s += '<line x1="' + ox + '" y1="' + oy + '" x2="' + xe + '" y2="' + oy + '" stroke="' + C.muted + '" stroke-width="2"/>';
    s += '<polygon points="' + (xe + 8) + ',' + oy + ' ' + xe + ',' + (oy - 5) + ' ' + xe + ',' + (oy + 5) + '" fill="' + C.muted + '"/>';
    s += '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + ye + '" stroke="' + C.muted + '" stroke-width="2"/>';
    s += '<polygon points="' + ox + ',' + (ye - 8) + ' ' + (ox - 5) + ',' + ye + ' ' + (ox + 5) + ',' + ye + '" fill="' + C.muted + '"/>';
    s += '<text x="' + (xe + 4) + '" y="' + (oy + 20) + '" font-size="13" font-weight="700" font-style="italic" fill="' + C.sky + '">x</text>';
    s += '<text x="' + (ox - 22) + '" y="' + (ye - 2) + '" font-size="13" font-weight="700" font-style="italic" fill="' + C.sky + '">y</text>';
    points.forEach((p) => {
      const px = ox + p.x * u, py = oy - p.y * u;
      s += '<circle cx="' + px + '" cy="' + py + '" r="6.5" fill="' + p.color + '" stroke="' + C.bg + '" stroke-width="2"/>';
      s += '<text x="' + (px + 8) + '" y="' + (py - 8) + '" font-size="14" font-weight="800" fill="' + p.color + '" stroke="' + C.bg + '" stroke-width="3" paint-order="stroke">' + p.name + '</text>';
    });
    return s + '</svg>';
  }

  function randomPoints(n, fixed) {
    const used = new Set();
    const pts = [];
    (fixed || []).forEach((p) => { used.add(p.x + ',' + p.y); pts.push(p); });
    let guard = 0;
    while (pts.length < n && guard++ < 500) {
      const x = rnd(1, 8), y = rnd(1, 8), key = x + ',' + y;
      let close = false;
      pts.forEach((p) => { if (Math.abs(p.x - x) + Math.abs(p.y - y) < 2) close = true; });
      if (used.has(key) || close) continue;
      used.add(key); pts.push({ x: x, y: y });
    }
    return pts;
  }

  function buildCoordinates() {
    const type = pick(['readX', 'readY', 'readX', 'readY', 'which', 'dist', 'move']);

    if (type === 'readX' || type === 'readY') {
      let A;
      do { A = { x: rnd(1, 8), y: rnd(1, 8) }; } while (A.x === A.y);
      const pts = randomPoints(3, [A]).map((p, i) => ({ x: p.x, y: p.y, name: LETTERS[i], color: PT_COLORS[i] }));
      const isX = type === 'readX';
      const ans = isX ? A.x : A.y, other = isX ? A.y : A.x;
      const axis = isX ? 'x' : 'y';
      const rules = [
        [other, 'Förväxlade x och y – läste av ' + (isX ? 'y-koordinaten (uppåt)' : 'x-koordinaten (åt höger)') + ' i stället.'],
        [ans + 1, 'Räknade ett steg fel – började troligen räkna på 1 i stället för på 0.'],
        [ans - 1, 'Räknade ett steg fel på axeln.']
      ];
      pts.slice(1).forEach((p) => rules.push([isX ? p.x : p.y, 'Läste av fel punkt (punkt ' + p.name + ').']));
      return {
        sig: type + A.x + A.y + pts.map((p) => p.x + '' + p.y).join(''),
        kind: type, steps: [S('Hur många steg åt höger ligger A?', A.x), S('Hur många steg uppåt ligger A?', A.y), S(axis + '-koordinaten =', ans)],
        task: numTask(ans,
          'På hamnkartan ligger en container vid punkt A. Vilken ' + axis + '-koordinat har punkt A?',
          coordSvg(pts, 'Koordinatsystem med punkterna A, B och C'),
          [
            'x-koordinaten visar hur långt åt höger punkten ligger. y-koordinaten visar hur högt upp den ligger.',
            isX
              ? 'Gå rakt ned från punkt A till x-axeln (den vågräta) och läs av talet där.'
              : 'Gå rakt åt vänster från punkt A till y-axeln (den lodräta) och läs av talet där.',
            'Punkt A har koordinaterna (' + A.x + ', ' + A.y + '). ' + axis + '-koordinaten är ' + ans + '.'
          ],
          rules)
      };
    }

    if (type === 'which') {
      let T;
      do { T = { x: rnd(1, 8), y: rnd(1, 8) }; } while (Math.abs(T.x - T.y) < 2);
      const swap = { x: T.y, y: T.x };
      const near = [{ x: T.x + 1, y: T.y }, { x: T.x - 1, y: T.y }, { x: T.x, y: T.y + 1 }, { x: T.x, y: T.y - 1 }]
        .filter((p) => p.x >= 1 && p.x <= 8 && p.y >= 1 && p.y <= 8 && !(p.x === swap.x && p.y === swap.y));
      const nearP = pick(near);
      const base = [{ p: T, role: 'T' }, { p: swap, role: 'S' }, { p: nearP, role: 'N' }];
      const extra = randomPoints(5, base.map((b) => b.p)).slice(3).map((p) => ({ p: p, role: 'X' }));
      const all = shuffle(base.concat(extra)).map((o, i) => ({ x: o.p.x, y: o.p.y, name: LETTERS[i], color: PT_COLORS[i], role: o.role }));
      const correct = all.find((p) => p.role === 'T').name;
      const map = {};
      all.forEach((p) => {
        if (p.role === 'S') map[p.name] = 'Förväxlade x och y – gick ' + T.x + ' steg uppåt och ' + T.y + ' åt höger i stället för tvärtom.';
        if (p.role === 'N') map[p.name] = 'Räknade ett steg fel på en av axlarna.';
        if (p.role === 'X') map[p.name] = 'Läste av koordinaterna fel – kontrollera x (åt höger) först, sedan y (uppåt).';
      });
      return {
        sig: 'which' + T.x + T.y,
        steps: [S('Steg åt höger:', T.x), S('Steg uppåt:', T.y), S('Vilken punkt? (bokstav)', correct)],
        task: {
          prompt: 'Spider-Man har gömt en ledtråd i den container som ligger i (' + T.x + ', ' + T.y + '). Vilken punkt är det?',
          visualHtml: coordSvg(all, 'Koordinatsystem med punkterna A till E'),
          inputType: 'choice',
          choices: all.map((p) => p.name),
          correctAnswer: correct,
          unit: '',
          hints: [
            'I (' + T.x + ', ' + T.y + ') kommer x först och y sedan. Gå först åt höger, sedan uppåt – "in i huset, sedan upp för trappan".',
            'Starta i origo (0, 0). Gå ' + T.x + ' steg åt höger längs x-axeln. Gå sedan ' + T.y + ' steg rakt uppåt.',
            'Där hamnar du på punkt ' + correct + '. Svar: ' + correct + '.'
          ],
          detectMisconception: makeChoiceDetector(correct, map)
        }
      };
    }

    if (type === 'dist') {
      const horiz = Math.random() < 0.5;
      const k = rnd(1, 7);
      let a = rnd(1, 7), b = rnd(1, 8);
      while (Math.abs(a - b) < 2) { a = rnd(0, 8); b = rnd(1, 8); }
      const A = horiz ? { x: a, y: k } : { x: k, y: a };
      const B = horiz ? { x: b, y: k } : { x: k, y: b };
      const pts = [
        { x: A.x, y: A.y, name: 'A', color: PT_COLORS[0] },
        { x: B.x, y: B.y, name: 'B', color: PT_COLORS[1] }
      ];
      const d = Math.abs(a - b);
      return {
        sig: 'dist' + A.x + A.y + B.x + B.y,
        model: model('tallinje', { min: 0, max: 8, jumps: [{ from: Math.min(a, b), to: Math.max(a, b), label: '? km' }], marks: [{ value: a, label: 'A' }, { value: b, label: 'B', color: '#38bdf8' }] }), steps: [S('A:s ' + (horiz ? 'x' : 'y') + '-koordinat:', a), S('B:s ' + (horiz ? 'x' : 'y') + '-koordinat:', b), S(Math.max(a, b) + ' − ' + Math.min(a, b) + ' =', d)],
        task: numTask(d,
          'Bryggan A ligger i (' + A.x + ', ' + A.y + ') och bryggan B i (' + B.x + ', ' + B.y + '). Varje ruta är 1 km. Hur många km är det mellan bryggorna?',
          coordSvg(pts, 'Koordinatsystem med bryggorna A och B'),
          [
            'Bryggorna ligger på samma ' + (horiz ? 'vågräta' : 'lodräta') + ' linje. Jämför den koordinat som skiljer sig.',
            (horiz ? 'x-koordinaterna' : 'y-koordinaterna') + ' är ' + a + ' och ' + b + '. Räkna stegen mellan dem – inte prickarna.',
            Math.max(a, b) + ' − ' + Math.min(a, b) + ' = ' + d + ' km.'
          ],
          [
            [a + b, 'Adderade koordinaterna i stället för att räkna skillnaden.'],
            [d + 1, 'Räknade rutlinjerna/prickarna i stället för stegen mellan dem (ett för mycket).'],
            [Math.max(a, b), 'Svarade bara den största koordinaten – räknade inte skillnaden.'],
            [k, 'Använde den koordinat som är lika för båda bryggorna.']
          ], 'km')
      };
    }

    // move
    let A, dx, dy;
    do { A = { x: rnd(0, 5), y: rnd(0, 5) }; dx = rnd(1, 4); dy = rnd(1, 4); } while (A.x + dx > 8 || A.y + dy > 8 || dx === dy);
    const askX = Math.random() < 0.5;
    const ans = askX ? A.x + dx : A.y + dy;
    const pts = [{ x: A.x, y: A.y, name: 'A', color: PT_COLORS[0] }];
    return {
      sig: 'move' + A.x + A.y + dx + dy + askX,
      model: model('tallinje', { min: 0, max: 8, jumps: [{ from: askX ? A.x : A.y, to: ans, label: '+' + (askX ? dx : dy) }], marks: [{ value: askX ? A.x : A.y }, { value: ans, label: '?', color: '#34d399' }] }), steps: [S('Gammal ' + (askX ? 'x' : 'y') + '-koordinat:', askX ? A.x : A.y), S('Steg ' + (askX ? 'åt höger' : 'uppåt') + ':', askX ? dx : dy), S((askX ? A.x : A.y) + ' + ' + (askX ? dx : dy) + ' =', ans)],
      task: numTask(ans,
        'Färjan står vid punkt A (' + A.x + ', ' + A.y + '). Den åker ' + dx + ' steg åt höger och ' + dy + ' steg uppåt. Vilken ' + (askX ? 'x' : 'y') + '-koordinat har färjan nu?',
        coordSvg(pts, 'Koordinatsystem med färjan i punkt A'),
        [
          'Åt höger ändrar x-koordinaten. Uppåt ändrar y-koordinaten.',
          askX ? 'x-koordinaten var ' + A.x + '. Färjan åker ' + dx + ' steg åt höger: ' + A.x + ' + ' + dx : 'y-koordinaten var ' + A.y + '. Färjan åker ' + dy + ' steg uppåt: ' + A.y + ' + ' + dy,
          'Nya koordinater: (' + (A.x + dx) + ', ' + (A.y + dy) + '). ' + (askX ? 'x' : 'y') + '-koordinaten är ' + ans + '.'
        ],
        [
          [askX ? A.x + dy : A.y + dx, 'Förväxlade riktningarna – använde ' + (askX ? 'stegen uppåt för x' : 'stegen åt höger för y') + '.'],
          [askX ? A.y + dy : A.x + dx, 'Svarade den andra koordinaten (' + (askX ? 'y' : 'x') + ').'],
          [askX ? A.x : A.y, 'Svarade startkoordinaten – flyttade inte färjan.'],
          [askX ? dx : dy, 'Svarade bara antalet steg – glömde startpunkten.']
        ])
    };
  }

  /* =====================================================================
     SKILL 2 – Proportionalitet (dubbel tallinje)
     ===================================================================== */
  // pairs: [{top, bot}] i proportion; positionen räknas från ratio
  function doubleLineSvg(topUnit, botUnit, pairs, label) {
    const W = 360, H = 132, x0 = 88, x1 = 340, yT = 48, yB = 98;
    const maxRel = Math.max.apply(null, pairs.map((p) => p.rel));
    let s = svgOpen(W, H, 380, label);
    s += '<text x="' + (x0 - 14) + '" y="' + (yT + 4) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + C.sky + '">' + esc(topUnit) + '</text>';
    s += '<text x="' + (x0 - 14) + '" y="' + (yB + 4) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + C.green + '">' + esc(botUnit) + '</text>';
    s += '<line x1="' + x0 + '" y1="' + yT + '" x2="' + x1 + '" y2="' + yT + '" stroke="' + C.sky + '" stroke-width="2.5"/>';
    s += '<line x1="' + x0 + '" y1="' + yB + '" x2="' + x1 + '" y2="' + yB + '" stroke="' + C.green + '" stroke-width="2.5"/>';
    pairs.forEach((p) => {
      const x = x0 + (x1 - x0 - 16) * (p.rel / maxRel);
      s += '<line x1="' + x + '" y1="' + (yT - 7) + '" x2="' + x + '" y2="' + (yT + 7) + '" stroke="' + C.sky + '" stroke-width="2"/>';
      s += '<line x1="' + x + '" y1="' + (yB - 7) + '" x2="' + x + '" y2="' + (yB + 7) + '" stroke="' + C.green + '" stroke-width="2"/>';
      s += '<line x1="' + x + '" y1="' + (yT + 9) + '" x2="' + x + '" y2="' + (yB - 9) + '" stroke="' + C.line + '" stroke-width="1" stroke-dasharray="3 3"/>';
      const tq = p.top === '?', bq = p.bot === '?';
      s += '<text x="' + x + '" y="' + (yT - 14) + '" text-anchor="middle" font-size="' + (tq ? 17 : 13) + '" font-weight="700" fill="' + (tq ? C.amber : C.text) + '">' + esc(p.top) + '</text>';
      s += '<text x="' + x + '" y="' + (yB + 26) + '" text-anchor="middle" font-size="' + (bq ? 17 : 13) + '" font-weight="700" fill="' + (bq ? C.amber : C.text) + '">' + esc(p.bot) + '</text>';
    });
    return s + '</svg>';
  }

  function buildProportion() {
    const type = pick(['price', 'fuel', 'speed', 'time', 'recipe']);

    if (type === 'price') {
      const item = pick([{ n: 'räkor', u: 'kg' }, { n: 'lax', u: 'kg' }, { n: 'rep', u: 'meter' }]);
      const unitP = 5 * rnd(4, 24), a = rnd(2, 5);
      let b; do { b = rnd(2, 9); } while (b === a);
      const P = unitP * a, ans = unitP * b;
      return {
        sig: 'price' + unitP + a + b,
        steps: [S('Pris för 1 ' + item.u + ': ' + P + ' / ' + a + ' =', unitP), S(unitP + ' · ' + b + ' =', ans)],
        task: numTask(ans,
          'I hamnens fiskhall kostar ' + a + ' ' + item.u + ' ' + item.n + ' ' + P + ' kr. Hur mycket kostar ' + b + ' ' + item.u + '?',
          doubleLineSvg(item.u, 'kr', [{ rel: 0, top: 0, bot: 0 }, { rel: 1, top: 1, bot: '?' }, { rel: a, top: a, bot: P }, { rel: b, top: b, bot: '?' }].sort((x, y) => x.rel - y.rel), 'Dubbel tallinje för ' + item.n),
          [
            'Räkna först ut priset för 1 ' + item.u + '. Sedan kan du räkna ut priset för hur många ' + item.u + ' som helst.',
            '1 ' + item.u + ': ' + P + ' / ' + a + ' kr. Sedan multiplicerar du med ' + b + '.',
            P + ' / ' + a + ' = ' + unitP + ' kr per ' + item.u + '. ' + unitP + ' · ' + b + ' = ' + ans + ' kr.'
          ],
          [
            [P + (b - a), 'Additivt tänkande – lade till skillnaden i ' + item.u + ' (' + (b - a) + ') till priset i stället för att räkna proportionellt.'],
            [unitP, 'Gjorde bara steg 1 – räknade ut priset för 1 ' + item.u + ' men multiplicerade inte med ' + b + '.'],
            [P * b, 'Multiplicerade priset för ' + a + ' ' + item.u + ' med ' + b + ' – glömde räkna ut priset för 1 ' + item.u + ' först.'],
            [P + unitP * (b - a) + unitP, 'Räknade ett ' + item.u + ' för mycket.'],
            [P / b * a, 'Vände på förhållandet – delade med ' + b + ' och multiplicerade med ' + a + '.']
          ], 'kr')
      };
    }

    if (type === 'fuel') {
      const f = rnd(2, 8), d = 5 * rnd(2, 6), m = rnd(2, 5);
      const D = d * m, ans = f * m;
      return {
        sig: 'fuel' + f + d + m,
        steps: [S('Hur många gånger längre? ' + D + ' / ' + d + ' =', m), S(f + ' · ' + m + ' =', ans)],
        task: numTask(ans,
          'Hamnfärjan förbrukar ' + f + ' liter diesel på ' + d + ' km. Hur många liter går åt på ' + D + ' km?',
          doubleLineSvg('km', 'liter', [{ rel: 0, top: 0, bot: 0 }, { rel: 1, top: d, bot: f }, { rel: m, top: D, bot: '?' }], 'Dubbel tallinje: km och liter'),
          [
            'Hur många gånger längre är ' + D + ' km än ' + d + ' km? Då går det åt lika många gånger mer diesel.',
            D + ' / ' + d + ' = ' + m + '. Sträckan är ' + m + ' gånger så lång.',
            f + ' · ' + m + ' = ' + ans + ' liter.'
          ],
          [
            [f + (D - d), 'Additivt tänkande – lade till skillnaden i km till antalet liter.'],
            [m, 'Gjorde bara steg 1 – räknade ut hur många gånger längre sträckan är men multiplicerade inte med ' + f + ' liter.'],
            [f * D, 'Multiplicerade litrarna med hela sträckan – glömde att ' + f + ' liter gäller för ' + d + ' km, inte 1 km.'],
            [D / f, 'Delade sträckan med antalet liter – blandade ihop vad som ska delas.'],
            [f * (m + 1), 'Räknade ett varv för mycket (' + (m + 1) + ' gånger i stället för ' + m + ').']
          ], 'liter')
      };
    }

    if (type === 'speed') {
      const v = 2 * rnd(3, 12), t = rnd(2, 5), ans = v * t;
      return {
        sig: 'speed' + v + t,
        steps: [S('Km på 1 timme:', v), S(v + ' · ' + t + ' =', ans)],
        task: numTask(ans,
          'En lotsbåt kör hela tiden med farten ' + v + ' km/h (' + v + ' km varje timme). Hur långt kommer den på ' + t + ' timmar?',
          doubleLineSvg('timmar', 'km', [{ rel: 0, top: 0, bot: 0 }, { rel: 1, top: 1, bot: v }, { rel: t, top: t, bot: '?' }], 'Dubbel tallinje: timmar och km'),
          [
            'Farten ' + v + ' km/h betyder att båten åker ' + v + ' km för varje timme.',
            'Efter 1 timme: ' + v + ' km. Efter ' + t + ' timmar: ' + t + ' gånger så långt.',
            v + ' · ' + t + ' = ' + ans + ' km.'
          ],
          [
            [v + t, 'Adderade farten och tiden i stället för att multiplicera.'],
            [v, 'Svarade sträckan för 1 timme – multiplicerade inte med ' + t + '.'],
            [v * (t - 1), 'Räknade en timme för lite.'],
            [v / t, 'Delade i stället för att multiplicera.']
          ], 'km')
      };
    }

    if (type === 'time') {
      const v = 2 * rnd(3, 12), t = rnd(2, 6), D = v * t;
      return {
        sig: 'time' + v + t,
        steps: [S('Km på 1 timme:', v), S(D + ' / ' + v + ' =', t)],
        task: numTask(t,
          'En lotsbåt kör hela tiden med farten ' + v + ' km/h. Hur många timmar tar det att köra ' + D + ' km?',
          doubleLineSvg('km', 'timmar', [{ rel: 0, top: 0, bot: 0 }, { rel: 1, top: v, bot: 1 }, { rel: t, top: D, bot: '?' }], 'Dubbel tallinje: km och timmar'),
          [
            'Båten åker ' + v + ' km varje timme. Hur många sådana "timmesbitar" ryms i ' + D + ' km?',
            'Dela sträckan med farten: ' + D + ' / ' + v,
            D + ' / ' + v + ' = ' + t + ' timmar. Kontroll: ' + v + ' · ' + t + ' = ' + D + ' km ✓'
          ],
          [
            [D * v, 'Multiplicerade sträckan med farten i stället för att dividera.'],
            [D - v, 'Subtraherade farten från sträckan i stället för att dividera.'],
            [D + v, 'Adderade sträckan och farten.'],
            [t + 1, 'Räknade en timme för mycket.'],
            [t - 1, 'Räknade en timme för lite.']
          ], 'h')
      };
    }

    // recipe
    const p = pick([2, 4, 5]), per = 5 * rnd(10, 30), g = per * p;
    let q; do { q = rnd(2, 10); } while (q === p);
    const ans = per * q;
    return {
      sig: 'recipe' + p + per + q,
      steps: [S('Gram till 1 person: ' + g + ' / ' + p + ' =', per), S(per + ' · ' + q + ' =', ans)],
      task: numTask(ans,
        'Hamnkocken gör fiskgryta. Till ' + p + ' personer behövs ' + g + ' g fisk. Hur många gram fisk behövs till ' + q + ' personer?',
        doubleLineSvg('personer', 'gram', [{ rel: 0, top: 0, bot: 0 }, { rel: 1, top: 1, bot: '?' }, { rel: p, top: p, bot: g }, { rel: q, top: q, bot: '?' }].sort((x, y) => x.rel - y.rel), 'Dubbel tallinje: personer och gram'),
        [
          'Räkna först ut hur mycket fisk som behövs till 1 person.',
          '1 person: ' + g + ' / ' + p + ' g. Multiplicera sedan med ' + q + '.',
          g + ' / ' + p + ' = ' + per + ' g per person. ' + per + ' · ' + q + ' = ' + ans + ' g.'
        ],
        [
          [g + (q - p), 'Additivt tänkande – lade till skillnaden i antal personer till antalet gram.'],
          [per, 'Gjorde bara steg 1 – räknade ut mängden för 1 person men multiplicerade inte med ' + q + '.'],
          [g * q, 'Multiplicerade mängden för ' + p + ' personer med ' + q + ' – glömde räkna ut för 1 person först.'],
          [g / q * p, 'Vände på förhållandet – delade med ' + q + ' och multiplicerade med ' + p + '.']
        ], 'g')
    };
  }

  /* =====================================================================
     SKILL 3 – Procent i vardagen
     ===================================================================== */
  function percentBarSvg(segments, filled, leftTxt, rightTxt, partTxt, label) {
    const W = 340, H = 116, x0 = 20, x1 = 320, y = 42, h = 32;
    const sw = (x1 - x0) / segments;
    let s = svgOpen(W, H, 360, label);
    s += '<text x="' + x0 + '" y="28" font-size="12" font-weight="600" fill="' + C.soft + '">' + esc(leftTxt) + '</text>';
    s += '<text x="' + x1 + '" y="28" text-anchor="end" font-size="12" font-weight="700" fill="' + C.sky + '">' + esc(rightTxt) + '</text>';
    for (let i = 0; i < segments; i++) {
      const on = i < filled;
      s += '<rect x="' + (x0 + i * sw + 1) + '" y="' + y + '" width="' + (sw - 2) + '" height="' + h + '" rx="4" fill="' + (on ? C.amber : C.sky) + '" fill-opacity="' + (on ? 0.75 : 0.12) + '" stroke="' + (on ? C.amber : C.sky) + '" stroke-width="1.5"/>';
    }
    const mid = x0 + (filled * sw) / 2;
    s += '<path d="M' + (x0 + 2) + ' ' + (y + h + 8) + ' L' + (x0 + 2) + ' ' + (y + h + 14) + ' L' + (x0 + filled * sw - 2) + ' ' + (y + h + 14) + ' L' + (x0 + filled * sw - 2) + ' ' + (y + h + 8) + '" fill="none" stroke="' + C.amber + '" stroke-width="1.6"/>';
    s += '<text x="' + Math.max(mid, 50) + '" y="' + (y + h + 32) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.amber + '">' + esc(partTxt) + '</text>';
    return s + '</svg>';
  }

  const PCTS = [10, 20, 25, 50];
  function segInfo(p) { return (p === 25 || p === 50 || p === 75) ? { seg: 4, fill: p / 25 } : { seg: 10, fill: p / 10 }; }

  function buildPercent() {
    const type = pick(['saving', 'newprice', 'loss', 'partof', 'whatpct']);
    const p = pick(PCTS);
    const si = segInfo(p);

    if (type === 'saving' || type === 'newprice') {
      const item = pick(['En flytväst', 'Ett par stövlar', 'En kikare', 'En regnjacka', 'Ett fiskespö']);
      const price = 20 * rnd(3, 30), disc = price * p / 100, np = price - disc;
      const saving = type === 'saving';
      const ans = saving ? disc : np;
      const rules = [
        [p, 'Angav procentsatsen (' + p + ') i stället för ett belopp i kronor.'],
        [price - p, 'Drog bort ' + p + ' kr i stället för ' + p + ' % av priset.'],
        [price + disc, 'Lade till rabatten i stället för att dra bort den.']
      ];
      if (saving) rules.push([np, 'Räknade ut det nya priset i stället för hur mycket man sparar.']);
      else rules.push([disc, 'Gjorde bara steg 1 av 2 – räknade ut rabatten (' + disc + ' kr) men drog inte bort den från priset.']);
      rules.push([price / p, 'Delade priset med ' + p + ' i stället för att räkna ut ' + p + ' %.']);
      return {
        sig: type + price + p,
        kind: type, steps: (p === 20 ? [S('10 % av ' + price + ' =', price / 10), S('20 % = 2 · ' + (price / 10) + ' =', disc)] : [S(p + ' % av ' + price + ' = ' + price + ' / ' + (100 / p) + ' =', disc)]).concat(saving ? [] : [S(price + ' − ' + disc + ' =', np)]),
        task: numTask(ans,
          item + ' i hamnbutiken kostar ' + price + ' kr. Nu är det ' + p + ' % rabatt. ' + (saving ? 'Hur många kronor sparar du?' : 'Vad kostar den efter rabatten?'),
          percentBarSvg(si.seg, si.fill, '0 %', '100 % = ' + price + ' kr', p + ' % = ? kr', 'Procentstapel för ' + price + ' kr'),
          [
            p === 50 ? '50 % är hälften.' : p === 25 ? '25 % är en fjärdedel. Dela med 4.' : p === 10 ? '10 % är en tiondel. Dela med 10.' : '20 % är två tiondelar. Räkna ut 10 % först och dubbla.',
            p + ' % av ' + price + ' kr = ' + (p === 20 ? '2 · (' + price + ' / 10)' : price + ' / ' + (100 / p)) + (saving ? '' : '. Dra sedan bort rabatten från priset.'),
            'Rabatten är ' + disc + ' kr.' + (saving ? ' Du sparar ' + disc + ' kr.' : ' Nytt pris: ' + price + ' − ' + disc + ' = ' + np + ' kr.')
          ],
          rules, 'kr')
      };
    }

    if (type === 'loss') {
      const start = 20 * rnd(3, 15), lost = start * p / 100, ans = start - lost;
      return {
        sig: 'loss' + start + p,
        steps: (p === 20 ? [S('10 % av ' + start + ' =', start / 10), S('20 % = 2 · ' + (start / 10) + ' =', lost)] : [S(p + ' % av ' + start + ' = ' + start + ' / ' + (100 / p) + ' =', lost)]).concat([S(start + ' − ' + lost + ' =', ans)]),
        task: numTask(ans,
          'Spider-båtens batteri har ' + start + ' energienheter. Under natten försvinner ' + p + ' % av energin. Hur många enheter finns kvar?',
          percentBarSvg(si.seg, si.fill, '0 %', '100 % = ' + start + ' enheter', p + ' % försvinner', 'Procentstapel för ' + start + ' enheter'),
          [
            'Räkna först ut hur många enheter ' + p + ' % är. Dra sedan bort dem.',
            p + ' % av ' + start + ' = ' + (p === 20 ? '2 · (' + start + ' / 10)' : start + ' / ' + (100 / p)) + '.',
            'Det försvinner ' + lost + ' enheter. Kvar: ' + start + ' − ' + lost + ' = ' + ans + ' enheter.'
          ],
          [
            [lost, 'Gjorde bara steg 1 av 2 – räknade ut hur mycket som försvann men inte hur mycket som är kvar.'],
            [start - p, 'Drog bort ' + p + ' enheter i stället för ' + p + ' %.'],
            [p, 'Angav procentsatsen i stället för antalet enheter.'],
            [100 - p, 'Svarade hur många procent som är kvar i stället för antalet enheter.'],
            [start + lost, 'Lade till i stället för att dra bort.']
          ])
      };
    }

    if (type === 'partof') {
      const total = 20 * rnd(2, 15), ans = total * p / 100;
      return {
        sig: 'partof' + total + p,
        steps: p === 20 ? [S('10 % av ' + total + ' =', total / 10), S('20 % = 2 · ' + (total / 10) + ' =', ans)] : [S(p + ' % av ' + total + ' = ' + total + ' / ' + (100 / p) + ' =', ans)],
        task: numTask(ans,
          'I hamnen står ' + total + ' containrar. ' + p + ' % av dem är röda. Hur många röda containrar finns det?',
          percentBarSvg(si.seg, si.fill, '0 %', '100 % = ' + total + ' st', p + ' % = ? st', 'Procentstapel för ' + total + ' containrar'),
          [
            p + ' % betyder ' + p + ' hundradelar. ' + (p === 50 ? 'Det är hälften.' : p === 25 ? 'Det är en fjärdedel.' : p === 10 ? 'Det är en tiondel.' : 'Det är två tiondelar.'),
            p + ' % av ' + total + ' = ' + (p === 20 ? '2 · (' + total + ' / 10)' : total + ' / ' + (100 / p)) + '.',
            'Svar: ' + ans + ' röda containrar.'
          ],
          [
            [p, 'Angav procentsatsen i stället för antalet containrar.'],
            [total - ans, 'Räknade ut hur många som INTE är röda.'],
            [total / p, 'Delade antalet med ' + p + ' i stället för att räkna ut ' + p + ' %.'],
            [total - p, 'Drog bort ' + p + ' från antalet – blandade ihop procent och antal.']
          ])
      };
    }

    // whatpct
    const total = pick([10, 20, 40, 60, 80, 100, 200].filter((t) => (t * p) % 100 === 0));
    const part = total * p / 100;
    return {
      sig: 'whatpct' + total + p,
      steps: [S('En båt är värd 100 / ' + total + ' % =', 100 / total), S(part + ' · ' + (100 / total) + ' =', p)],
      task: numTask(p,
        'Av hamnens ' + total + ' båtar är ' + part + ' segelbåtar. Hur många procent av båtarna är segelbåtar?',
        percentBarSvg(si.seg, si.fill, '0', 'alla ' + total + ' båtar = 100 %', part + ' båtar = ? %', 'Stapel för ' + total + ' båtar'),
        [
          'Procent = hur många hundradelar. Skriv det som ett bråk: ' + part + '/' + total + '.',
          part + '/' + total + ' – förläng eller förkorta så att nämnaren blir 100.',
          part + '/' + total + ' = ' + p + '/100 = ' + p + ' %.'
        ],
        [
          [part, 'Angav antalet segelbåtar i stället för procenten.'],
          [100 - p, 'Räknade procenten för de båtar som INTE är segelbåtar.'],
          [total / part, 'Delade totalen med delen (' + total + ' / ' + part + ') i stället för tvärtom.'],
          [total - part, 'Räknade antalet övriga båtar.']
        ], '%')
    };
  }

  /* =====================================================================
     SKILL 4 – Tolka linjegraf över förändring i tid
     ===================================================================== */
  function lineGraphSvg(title, yLabel, data, yMax, yStep, labelStep) {
    const W = 360, H = 252, x0 = 54, x1 = 340, yTop = 42, yBot = 204;
    const n = data.length - 1;
    const sx = (x1 - x0) / n, sy = (yBot - yTop) / yMax;
    let s = svgOpen(W, H, 400, title);
    s += '<text x="' + ((x0 + x1) / 2) + '" y="22" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.text + '">' + esc(title) + '</text>';
    for (let v = 0; v <= yMax; v += yStep) {
      const y = yBot - v * sy, major = v % labelStep === 0;
      s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + (v === 0 ? C.muted : C.line) + '" stroke-width="' + (v === 0 ? 1.8 : major ? 1.1 : 0.6) + '"' + (major || v === 0 ? '' : ' stroke-dasharray="2 3"') + '/>';
      if (major) s += '<text x="' + (x0 - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="' + C.text + '">' + v + '</text>';
    }
    for (let t = 0; t <= n; t++) {
      const x = x0 + t * sx;
      s += '<line x1="' + x + '" y1="' + yTop + '" x2="' + x + '" y2="' + yBot + '" stroke="' + (t === 0 ? C.muted : C.line) + '" stroke-width="' + (t === 0 ? 1.8 : 0.8) + '"/>';
      s += '<text x="' + x + '" y="' + (yBot + 17) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="' + C.text + '">' + t + '</text>';
    }
    s += '<text x="' + ((x0 + x1) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="' + C.soft + '">Tid (timmar)</text>';
    s += '<text transform="translate(14 ' + ((yTop + yBot) / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="' + C.soft + '">' + esc(yLabel) + '</text>';
    const pts = data.map((v, t) => (x0 + t * sx).toFixed(1) + ',' + (yBot - v * sy).toFixed(1));
    s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + C.amber + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    data.forEach((v, t) => {
      s += '<circle cx="' + (x0 + t * sx).toFixed(1) + '" cy="' + (yBot - v * sy).toFixed(1) + '" r="4.5" fill="' + C.amber + '" stroke="' + C.bg + '" stroke-width="1.5"/>';
    });
    return s + '</svg>';
  }

  function makeFuelData() {
    for (let t = 0; t < 300; t++) {
      const d = [pick([80, 90, 100])];
      for (let i = 1; i <= 6; i++) d.push(d[i - 1] - pick([0, 10, 10, 10, 20, 20, 30]));
      if (d[6] >= 0 && d[6] <= 40 && d.filter((v, i) => i > 0 && v === d[i - 1]).length <= 1) return d;
    }
    return [100, 80, 70, 70, 50, 30, 20];
  }
  function makeDistData() {
    for (let t = 0; t < 300; t++) {
      const d = [0];
      const pauseAt = rnd(1, 5);
      const pauseLen = rnd(1, 2);
      for (let i = 1; i <= 6; i++) {
        const inPause = i > pauseAt && i <= pauseAt + pauseLen;
        d.push(d[i - 1] + (inPause ? 0 : pick([5, 5, 10, 10, 15])));
      }
      const flats = d.filter((v, i) => i > 0 && v === d[i - 1]).length;
      if (d[6] <= 60 && flats === Math.min(pauseLen, 6 - pauseAt) && flats >= 1) return d;
    }
    return [0, 10, 20, 20, 25, 35, 45];
  }

  function buildGraph() {
    const fuel = Math.random() < 0.5;
    const data = fuel ? makeFuelData() : makeDistData();
    const yMax = fuel ? 100 : Math.max(20, Math.ceil(data[6] / 10) * 10);
    const yStep = fuel ? 10 : 5, labelStep = fuel ? 20 : 10;
    const title = fuel ? 'Bränsle i Spider-båtens tank' : 'Färjans avstånd från hamnen';
    const yLabel = fuel ? 'Bränsle (liter)' : 'Avstånd (km)';
    const unit = fuel ? 'liter' : 'km';
    const visual = lineGraphSvg(title, yLabel, data, yMax, yStep, labelStep);
    const types = fuel ? ['read', 'change', 'when'] : ['read', 'change', 'pause'];
    const type = pick(types);
    const sig = type + data.join('-');

    if (type === 'read') {
      const t = rnd(1, 6), v = data[t];
      const rules = [[t, 'Läste av tiden i stället för värdet på den lodräta axeln.']];
      if (t > 0) rules.push([data[t - 1], 'Läste av fel tidpunkt (timme ' + (t - 1) + ').']);
      if (t < 6) rules.push([data[t + 1], 'Läste av fel tidpunkt (timme ' + (t + 1) + ').']);
      rules.push([v + yStep, 'Läste av skalan fel med en stödlinje.'], [v - yStep, 'Läste av skalan fel med en stödlinje.']);
      if (fuel) rules.push([data[0] - v, 'Räknade ut hur mycket som gått åt i stället för hur mycket som finns kvar.']);
      return {
        sig: sig + t,
        kind: 'read', steps: [S('Hur mycket är varje tunn linje värd?', yStep), S('Värdet vid timme ' + t + ':', v)],
        task: numTask(v,
          'Titta på linjegrafen. ' + (fuel ? 'Hur många liter bränsle fanns det i tanken efter ' + t + ' timmar?' : 'Hur långt från hamnen var färjan efter ' + t + ' timmar?'),
          visual,
          [
            'Hitta ' + t + ' på den vågräta axeln (tiden). Gå rakt upp till linjen.',
            'Från punkten på linjen: gå rakt åt vänster till den lodräta axeln. Varje tunn linje är ' + yStep + ' ' + unit + '.',
            'Efter ' + t + ' timmar visar grafen ' + v + ' ' + unit + '.'
          ],
          rules, unit)
      };
    }

    if (type === 'change') {
      let t1, t2;
      do { t1 = rnd(0, 4); t2 = rnd(t1 + 2, 6); } while (data[t1] === data[t2]);
      const v1 = data[t1], v2 = data[t2], ans = Math.abs(v2 - v1);
      const verb = fuel ? 'minskade bränslet' : 'åkte färjan';
      return {
        sig: sig + t1 + t2,
        kind: 'change', steps: [S('Värdet vid timme ' + t1 + ':', v1), S('Värdet vid timme ' + t2 + ':', v2), S(Math.max(v1, v2) + ' − ' + Math.min(v1, v2) + ' =', ans)],
        task: numTask(ans,
          'Titta på linjegrafen. ' + (fuel ? 'Hur många liter minskade bränslet mellan timme ' + t1 + ' och timme ' + t2 + '?' : 'Hur många km åkte färjan mellan timme ' + t1 + ' och timme ' + t2 + '?'),
          visual,
          [
            'Läs av två värden: ett vid timme ' + t1 + ' och ett vid timme ' + t2 + '. Förändringen är skillnaden mellan dem.',
            'Timme ' + t1 + ': ' + v1 + ' ' + unit + '. Timme ' + t2 + ': ' + v2 + ' ' + unit + '. Räkna ' + Math.max(v1, v2) + ' − ' + Math.min(v1, v2) + '.',
            Math.max(v1, v2) + ' − ' + Math.min(v1, v2) + ' = ' + ans + ' ' + unit + '. Så mycket ' + verb + '.'
          ],
          [
            [v2, 'Svarade bara värdet vid timme ' + t2 + ' – räknade inte ut förändringen.'],
            [v1, 'Svarade bara värdet vid timme ' + t1 + ' – räknade inte ut förändringen.'],
            [v1 + v2, 'Adderade värdena i stället för att räkna skillnaden.'],
            [t2 - t1, 'Räknade ut hur lång tid det gick i stället för hur mycket värdet ändrades.'],
            [Math.abs(data[t2 - 1] - v1), 'Läste av en timme för tidigt.']
          ], unit)
      };
    }

    if (type === 'when') {
      const cand = [];
      for (let t = 1; t <= 6; t++) if (data.indexOf(data[t]) === t && data.lastIndexOf(data[t]) === t) cand.push(t);
      const t = cand.length ? pick(cand) : 6;
      const V = data[t];
      const rules = [
        [V, 'Svarade bränslemängden i stället för tiden.'],
        [t + 1, 'Läste av fel tidpunkt (en timme för sent).'],
        [t - 1, 'Läste av fel tidpunkt (en timme för tidigt).'],
        [data[0] - V, 'Räknade hur mycket bränsle som gått åt i stället för tiden.']
      ];
      return {
        sig: sig + t,
        kind: 'when', steps: [S('Hur mycket är varje tunn linje värd?', yStep), S('Vid vilken timme är linjen på ' + V + '?', t)],
        task: numTask(t,
          'Titta på linjegrafen. Efter hur många timmar fanns det ' + V + ' liter bränsle kvar i tanken?',
          visual,
          [
            'Börja på den lodräta axeln den här gången. Hitta ' + V + ' liter.',
            'Gå åt höger från ' + V + ' tills du träffar linjen. Gå sedan rakt ned till tidsaxeln.',
            'Linjen är på ' + V + ' liter vid timme ' + t + '. Svar: ' + t + ' timmar.'
          ],
          rules, 'h')
      };
    }

    // pause
    const flatStarts = [];
    for (let i = 1; i <= 6; i++) if (data[i] === data[i - 1]) flatStarts.push(i - 1);
    const dur = flatStarts.length;
    const first = flatStarts[0], last = flatStarts[flatStarts.length - 1] + 1;
    return {
      sig: sig,
      kind: 'pause', steps: [S('Timmen där linjen blir vågrät:', first), S('Timmen där den slutar vara vågrät:', last), S(last + ' − ' + first + ' =', dur)],
      task: numTask(dur,
        'Titta på linjegrafen. Under en del av resan låg färjan still vid en brygga. Hur många timmar låg den still?',
        visual,
        [
          'När färjan står still ändras inte avståndet – då är linjen vågrät (rak åt sidan).',
          'Leta efter den vågräta delen av linjen. Den börjar vid timme ' + first + '. Var slutar den?',
          'Linjen är vågrät från timme ' + first + ' till timme ' + last + ': ' + last + ' − ' + first + ' = ' + dur + ' timmar.'
        ],
        [
          [first, 'Svarade tidpunkten när pausen började i stället för hur länge den varade.'],
          [last, 'Svarade tidpunkten när pausen slutade i stället för hur länge den varade.'],
          [data[first], 'Svarade avståndet i stället för tiden.'],
          [dur + 1, 'Räknade antalet punkter på den vågräta delen i stället för antalet timmar mellan dem.']
        ], 'h')
    };
  }

  /* =====================================================================
     LEVEL-DEFINITION
     ===================================================================== */
  window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];
  window.SPIDER_LEVELS.push({
    id: 'level5',
    order: 5,
    districtName: 'Hamnen & Brooklyn',
    lgrTopic: 'Samband & Förändring',
    accentColor: 0x38bdf8,
    storyIntro: 'Spåret från Daily Bugle leder ner till hamnen i Brooklyn. Bland containrar, kranar och färjor gömmer sig nästa generator – men för att hitta den måste du läsa hamnkartans koordinater, räkna proportionellt och tolka båtarnas loggböcker.',
    storyOutro: 'Koordinaterna stämde, priserna gick ihop och loggboken avslöjade gömstället! Generatorn i hamnen stängs av med ett sista surr. Nu återstår bara ett ställe: Oscorp Tower.',

    clues: [
      {
        id: 'c5_1',
        title: 'Hamnkartan',
        pos: { x: -18, z: -14 },
        text: 'En koordinat skrivs (x, y). Gå först åt höger längs x-axeln, sedan uppåt längs y-axeln. Kom ihåg: "in i huset, sedan upp för trappan"!'
      },
      {
        id: 'c5_2',
        title: 'Fiskhandlarens tavla',
        pos: { x: 16, z: -22 },
        text: 'Om 1 kg kostar 40 kr kostar 3 kg 3 · 40 = 120 kr. Räkna alltid ut priset för EN först – och addera aldrig bara skillnaden!'
      },
      {
        id: 'c5_3',
        title: 'Rabattlapp i containern',
        pos: { x: -25, z: 15 },
        text: '10 % = en tiondel, 25 % = en fjärdedel, 50 % = hälften. 25 % av 80 kr = 80 / 4 = 20 kr. Läs frågan: vill de veta rabatten eller nya priset?'
      },
      {
        id: 'c5_4',
        title: 'Båtens loggbok',
        pos: { x: 22, z: 18 },
        text: 'En linjegraf visar förändring över tid. Där linjen är vågrät händer ingenting – där står båten still. Ju brantare linje, desto snabbare förändring.'
      }
    ],

    skills: [
      {
        skillId: 'rel_coordinates',
        name: 'Koordinatsystemet',
        lgrCategory: 'Samband & förändring',
        handbookHtml:
          '<p>En punkt skrivs (' + hl('x', C.sky) + ', ' + hl('y', C.green) + ').</p>' +
          '<p>' + hl('x', C.sky) + ' = hur långt <b>åt höger</b>. &nbsp; ' + hl('y', C.green) + ' = hur högt <b>uppåt</b>.</p>' +
          '<p>(' + hl('3', C.sky) + ', ' + hl('5', C.green) + '): gå ' + hl('3', C.sky) + ' steg åt höger, sedan ' + hl('5', C.green) + ' steg upp.</p>' +
          '<p>Minnesregel: ' + hl('"in i huset, sedan upp för trappan"', C.amber) + ' – x först, y sedan.</p>' +
          '<p>(3, 5) och (5, 3) är <b>olika</b> punkter!</p>',
        generate: fresh(buildCoordinates)
      },
      {
        skillId: 'rel_proportion',
        name: 'Proportionalitet',
        lgrCategory: 'Samband & förändring',
        handbookHtml:
          '<p><b>Proportionellt</b> = dubbelt så mycket av det ena ger dubbelt så mycket av det andra.</p>' +
          '<p>3 kg kostar 120 kr. &nbsp; ' + hl('1 kg', C.sky) + ' = 120 / 3 = ' + hl('40 kr', C.green) + '. &nbsp; 5 kg = 5 · 40 = ' + hl('200 kr', C.amber) + '</p>' +
          '<p><b>Fart:</b> 12 km/h i 3 timmar = 12 · 3 = ' + hl('36 km', C.amber) + '</p>' +
          '<p><b>Tid:</b> 48 km med 12 km/h = 48 / 12 = ' + hl('4 timmar', C.amber) + '</p>' +
          '<p>Fälla: 3 kg → 5 kg betyder <b>inte</b> "+2 kr"!</p>',
        generate: fresh(buildProportion)
      },
      {
        skillId: 'rel_percent',
        name: 'Procent i vardagen',
        lgrCategory: 'Taluppfattning (procent)',
        handbookHtml:
          '<p>Procent = hundradelar. ' + hl('100 %', C.sky) + ' = det hela.</p>' +
          '<p>' + hl('50 %', C.amber) + ' = hälften (/2) · ' + hl('25 %', C.amber) + ' = en fjärdedel (/4) · ' + hl('10 %', C.amber) + ' = en tiondel (/10) · ' + hl('20 %', C.amber) + ' = 2 · 10 %</p>' +
          '<p>Jacka 400 kr, 25 % rabatt: rabatt = 400 / 4 = ' + hl('100 kr', C.green) + ', nytt pris = 400 − 100 = ' + hl('300 kr', C.sky) + '</p>' +
          '<p><b>Hur många procent?</b> 12 av 48 = 12/48 = 1/4 = ' + hl('25 %', C.amber) + '</p>',
        generate: fresh(buildPercent)
      },
      {
        skillId: 'rel_line_graph',
        name: 'Tolka linjegrafer',
        lgrCategory: 'Samband & förändring',
        handbookHtml:
          '<p>En <b>linjegraf</b> visar hur något förändras över ' + hl('tid', C.sky) + ' (vågräta axeln).</p>' +
          '<p>Läs av: hitta tiden → gå upp till linjen → gå åt vänster till skalan.</p>' +
          '<p>' + hl('Linjen går ned', C.red) + ' = minskar. ' + hl('Linjen går upp', C.green) + ' = ökar. ' + hl('Vågrät linje', C.amber) + ' = ingen förändring.</p>' +
          '<p><b>Förändring</b> = skillnaden mellan två värden: 80 − 50 = 30.</p>',
        generate: fresh(buildGraph)
      }
    ]
  });
})();
