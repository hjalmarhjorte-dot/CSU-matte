/* =====================================================================
   Operation Rädda Spider-Man – LEVEL 6: Oscorp Tower (Finalen)
   Problemlösning – flerstegsuppgifter (Lgr22 åk 4–6)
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

  // Faktakort – eleven ska sortera vad som behövs
  function factsSvg(title, facts) {
    const W = 340, rowH = 30, H = 42 + facts.length * rowH + 10;
    let s = svgOpen(W, H, 360, title);
    s += '<rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" rx="12" fill="' + C.panel + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    s += '<text x="20" y="30" font-size="12" font-weight="700" letter-spacing="1.2" fill="' + C.sky + '">' + esc(title) + '</text>';
    facts.forEach((f, i) => {
      const y = 42 + i * rowH;
      s += '<rect x="18" y="' + y + '" width="' + (W - 36) + '" height="' + (rowH - 6) + '" rx="7" fill="' + C.bg + '" stroke="' + C.line + '"/>';
      s += '<circle cx="32" cy="' + (y + 12) + '" r="4" fill="' + C.amber + '"/>';
      s += '<text x="44" y="' + (y + 16.5) + '" font-size="12" fill="' + C.text + '">' + esc(f) + '</text>';
    });
    return s + '</svg>';
  }

  /* =====================================================================
     SKILL 1 – Pengar + procent (flera steg)
     ===================================================================== */
  function tagsSvg(tags, footer) {
    const W = 340, H = 160;
    let s = svgOpen(W, H, 360, 'Prislappar');
    const tw = 140, gap = 20, x0 = (W - (tags.length * tw + (tags.length - 1) * gap)) / 2;
    tags.forEach((t, i) => {
      const x = x0 + i * (tw + gap);
      s += '<path d="M' + (x + 16) + ' 30 L' + (x + tw) + ' 30 L' + (x + tw) + ' 106 L' + (x + 16) + ' 106 L' + x + ' 68 Z" fill="' + C.panel + '" stroke="' + C.sky + '" stroke-width="1.8"/>';
      s += '<circle cx="' + (x + 14) + '" cy="68" r="4" fill="' + C.bg + '" stroke="' + C.sky + '"/>';
      s += '<text x="' + (x + 74) + '" y="58" text-anchor="middle" font-size="12" fill="' + C.soft + '">' + esc(t.name) + '</text>';
      s += '<text x="' + (x + 74) + '" y="86" text-anchor="middle" font-size="17" font-weight="800" fill="' + C.text + '">' + esc(t.price) + '</text>';
      if (t.badge) {
        s += '<circle cx="' + (x + tw - 8) + '" cy="30" r="21" fill="' + C.red + '" stroke="' + C.bg + '" stroke-width="2"/>';
        s += '<text x="' + (x + tw - 8) + '" y="34.5" text-anchor="middle" font-size="12" font-weight="800" fill="' + C.bg + '">' + esc(t.badge) + '</text>';
      }
    });
    if (footer) s += '<text x="' + (W / 2) + '" y="140" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.amber + '">' + esc(footer) + '</text>';
    return s + '</svg>';
  }

  function buildMoney() {
    if (Math.random() < 0.5) {
      // Plånbok – vara 1 fullpris, vara 2 med rabatt – hur mycket kvar?
      for (let t = 0; t < 200; t++) {
        const pct = pick([10, 20, 25, 50]);
        const p1 = 10 * rnd(5, 30), p2 = 20 * rnd(4, 20);
        const W = 50 * rnd(8, 20);
        const d = p2 * pct / 100, n2 = p2 - d, spent = p1 + n2, ans = W - spent;
        if (ans < 20) continue;
        const it1 = pick(['En ficklampa', 'Ett rep', 'En ryggsäck']);
        const it2 = pick(['en nätpatron-laddare', 'ett par handskar', 'en kommunikator']);
        return {
          sig: 'wallet' + W + p1 + p2 + pct,
          steps: [S('Rabatt: ' + pct + ' % av ' + p2 + ' =', d), S('Nytt pris: ' + p2 + ' − ' + d + ' =', n2), S('Totalt: ' + p1 + ' + ' + n2 + ' =', spent), S('Kvar: ' + W + ' − ' + spent + ' =', ans)],
          task: numTask(ans,
            'Du har ' + W + ' kr för att köpa utrustning till räddningen. ' + it1 + ' kostar ' + p1 + ' kr. ' + it2.charAt(0).toUpperCase() + it2.slice(1) + ' kostar ' + p2 + ' kr, men har ' + pct + ' % rabatt. Du köper båda. Hur mycket pengar har du kvar?',
            tagsSvg([{ name: it1.replace(/^(En|Ett) /, ''), price: p1 + ' kr' }, { name: it2.replace(/^(en|ett) /, ''), price: p2 + ' kr', badge: '−' + pct + '%' }], 'Plånbok: ' + W + ' kr'),
            [
              'Gör en plan i steg: 1) rabattens storlek, 2) nytt pris, 3) vad du betalar totalt, 4) vad som blir kvar.',
              'Rabatt: ' + pct + ' % av ' + p2 + ' kr. Nytt pris: ' + p2 + ' − rabatten. Totalt: ' + p1 + ' + nytt pris. Kvar: ' + W + ' − totalt.',
              'Rabatt = ' + d + ' kr. Nytt pris = ' + p2 + ' − ' + d + ' = ' + n2 + ' kr. Totalt = ' + p1 + ' + ' + n2 + ' = ' + spent + ' kr. Kvar = ' + W + ' − ' + spent + ' = ' + ans + ' kr.'
            ],
            [
              [W - p1 - p2, 'Glömde rabatten – räknade med fullpris på båda varorna.'],
              [spent, 'Stannade ett steg för tidigt – räknade ut vad du betalar men inte vad som blir kvar.'],
              [W - p1 - d, 'Drog bort rabattbeloppet (' + d + ' kr) från plånboken i stället för varans nya pris.'],
              [W - p1 - (p2 - pct), 'Drog bort ' + pct + ' kr i stället för ' + pct + ' % från priset.'],
              [W - n2, 'Glömde ' + it1.toLowerCase() + ' – räknade bara med den rabatterade varan.'],
              [W - p1, 'Glömde den rabatterade varan helt.'],
              [d, 'Gjorde bara steg 1 – räknade ut rabatten och stannade.'],
              [n2, 'Gjorde bara steg 1–2 – räknade ut det nya priset och stannade.'],
              [W - p1 - p2 + d + d, 'Lade till rabatten två gånger.'],
              [W - (p1 + p2) * (100 - pct) / 100, 'Gav rabatt på båda varorna – men bara den ena är rabatterad.']
            ], 'kr')
        };
      }
    }
    // Biljetter med rabatt på hela summan
    const pct = pick([10, 20, 25, 50]);
    let A, B, na, nb, sum;
    do {
      A = 20 * rnd(3, 10); B = 20 * rnd(1, 6); na = rnd(1, 3); nb = rnd(2, 4);
      sum = na * A + nb * B;
    } while (B >= A || na === nb || (sum * pct) % 100 !== 0);
    const d = sum * pct / 100, ans = sum - d;
    return {
      sig: 'tickets' + A + B + na + nb + pct,
      steps: [S('Vuxna: ' + na + ' · ' + A + ' =', na * A), S('Barn: ' + nb + ' · ' + B + ' =', nb * B), S('Summa: ' + (na * A) + ' + ' + (nb * B) + ' =', sum), S('Rabatt: ' + pct + ' % av ' + sum + ' =', d), S(sum + ' − ' + d + ' =', ans)],
      task: numTask(ans,
        'Oscorps utställning: en vuxenbiljett kostar ' + A + ' kr och en barnbiljett ' + B + ' kr. ' + na + ' vuxna och ' + nb + ' barn går tillsammans och får ' + pct + ' % rabatt på hela summan. Hur mycket betalar de?',
        tagsSvg([{ name: 'Vuxen', price: A + ' kr' }, { name: 'Barn', price: B + ' kr' }], na + ' vuxna + ' + nb + ' barn · −' + pct + ' % på allt'),
        [
          'Plan: 1) vad vuxenbiljetterna kostar, 2) vad barnbiljetterna kostar, 3) summan, 4) dra bort rabatten.',
          'Vuxna: ' + na + ' · ' + A + '. Barn: ' + nb + ' · ' + B + '. Lägg ihop och räkna sedan ut ' + pct + ' % av summan.',
          na + ' · ' + A + ' = ' + (na * A) + ', ' + nb + ' · ' + B + ' = ' + (nb * B) + '. Summa = ' + sum + ' kr. Rabatt = ' + d + ' kr. Att betala: ' + sum + ' − ' + d + ' = ' + ans + ' kr.'
        ],
        [
          [sum, 'Glömde rabatten – stannade vid summan av biljetterna.'],
          [d, 'Svarade rabatten i stället för vad de betalar.'],
          [sum - pct, 'Drog bort ' + pct + ' kr i stället för ' + pct + ' %.'],
          [(A + B) * (100 - pct) / 100, 'Räknade bara med en vuxen och ett barn – glömde antalet personer.'],
          [A + B, 'Räknade bara med en biljett av varje sort och glömde rabatten.'],
          [(nb * A + na * B) * (100 - pct) / 100, 'Förväxlade antalet vuxna och barn.'],
          [(na + nb) * A * (100 - pct) / 100, 'Räknade vuxenpris för alla.'],
          [sum + d, 'Lade till rabatten i stället för att dra bort den.']
        ], 'kr')
    };
  }

  /* =====================================================================
     SKILL 2 – Area + kostnad
     ===================================================================== */
  function roomSvg(a, b, hole, label) {
    const W = 340, H = 220, maxW = 240, maxH = 150;
    const sc = Math.min(maxW / a, maxH / b);
    const w = a * sc, h = b * sc, x = (W - w) / 2 + 10, y = 22;
    let s = svgOpen(W, H, 360, label);
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + C.sky + '" fill-opacity="0.14" stroke="' + C.sky + '" stroke-width="2"/>';
    if (hole) {
      const hw = hole * sc, hx = x + (w - hw) / 2, hy = y + (h - hw) / 2;
      s += '<rect x="' + hx + '" y="' + hy + '" width="' + hw + '" height="' + hw + '" fill="' + C.bg + '" stroke="' + C.red + '" stroke-width="2" stroke-dasharray="5 4"/>';
      s += '<text x="' + (hx + hw / 2) + '" y="' + (hy + hw + 15) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + C.red + '">lucka ' + hole + ' × ' + hole + ' m</text>';
    }
    s += '<text x="' + (x + w / 2) + '" y="' + (y + h + 20) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.amber + '">' + a + ' m</text>';
    s += '<text x="' + (x - 10) + '" y="' + (y + h / 2 + 4) + '" text-anchor="end" font-size="13" font-weight="700" fill="' + C.amber + '">' + b + ' m</text>';
    return s + '</svg>';
  }

  function buildArea() {
    if (Math.random() < 0.55) {
      let a, b; do { a = rnd(4, 12); b = rnd(3, 9); } while (a === b);
      const c = 5 * rnd(2, 12), area = a * b, ans = area * c, per = 2 * (a + b);
      return {
        sig: 'roof' + a + b + c,
        steps: [S('Area: ' + a + ' · ' + b + ' =', area), S('Kostnad: ' + area + ' · ' + c + ' =', ans)],
        task: numTask(ans,
          'Taket på Oscorps labb är en rektangel som är ' + a + ' m lång och ' + b + ' m bred. Hela taket ska täckas med solpaneler som kostar ' + c + ' kr per kvadratmeter. Vad kostar solpanelerna?',
          roomSvg(a, b, 0, 'Rektangulärt tak ' + a + ' gånger ' + b + ' meter'),
          [
            'Två steg: först hur många kvadratmeter taket är (arean), sedan vad alla kvadratmetrar kostar.',
            'Area = längd · bredd = ' + a + ' · ' + b + '. Kostnad = arean · ' + c + ' kr.',
            'Area = ' + a + ' · ' + b + ' = ' + area + ' m². Kostnad = ' + area + ' · ' + c + ' = ' + ans + ' kr.'
          ],
          [
            [area, 'Gjorde bara steg 1 av 2 – räknade ut arean men inte kostnaden.'],
            [per * c, 'Använde omkretsen (' + per + ' m) i stället för arean – solpaneler täcker en yta.'],
            [(a + b) * c, 'Adderade längd och bredd i stället för att multiplicera dem.'],
            [per, 'Räknade bara ut omkretsen.'],
            [a * c, 'Räknade bara med längden.'],
            [area + c, 'Adderade priset till arean i stället för att multiplicera.']
          ], 'kr')
      };
    }
    // Golv med hål – arean minus hålet, sedan kostnad
    let a, b, hsz;
    do { a = rnd(6, 12); b = rnd(5, 10); hsz = rnd(2, 3); } while (a === b || hsz * 2 >= Math.min(a, b));
    const c = 5 * rnd(2, 10);
    const area = a * b, hole = hsz * hsz, rest = area - hole, ans = rest * c;
    return {
      sig: 'floor' + a + b + hsz + c,
      steps: [S('Golv: ' + a + ' · ' + b + ' =', area), S('Lucka: ' + hsz + ' · ' + hsz + ' =', hole), S('Kvar: ' + area + ' − ' + hole + ' =', rest), S(rest + ' · ' + c + ' =', ans)],
      task: numTask(ans,
        'Golvet i kontrollrummet är ' + a + ' m långt och ' + b + ' m brett. Mitt på golvet finns en kvadratisk lucka som är ' + hsz + ' m × ' + hsz + ' m. Luckan ska inte täckas. Resten av golvet ska täckas med skyddsplattor för ' + c + ' kr per kvadratmeter. Vad kostar plattorna?',
        roomSvg(a, b, hsz, 'Golv ' + a + ' gånger ' + b + ' meter med lucka ' + hsz + ' gånger ' + hsz + ' meter'),
        [
          'Tre steg: hela golvets area, luckans area, och sedan vad den yta som blir kvar kostar.',
          'Golv: ' + a + ' · ' + b + ' m². Lucka: ' + hsz + ' · ' + hsz + ' m². Kvar = golv − lucka. Kostnad = kvar · ' + c + ' kr.',
          'Golv = ' + area + ' m². Lucka = ' + hole + ' m². Kvar = ' + area + ' − ' + hole + ' = ' + rest + ' m². Kostnad = ' + rest + ' · ' + c + ' = ' + ans + ' kr.'
        ],
        [
          [area * c, 'Glömde dra bort luckan – täckte hela golvet.'],
          [rest, 'Räknade ut ytan som ska täckas men inte kostnaden (sista steget saknas).'],
          [(area - hsz) * c, 'Drog bort luckans sida (' + hsz + ') i stället för luckans area (' + hole + ' m²).'],
          [(area - 4 * hsz) * c, 'Drog bort luckans omkrets i stället för dess area.'],
          [area, 'Gjorde bara steg 1 – räknade ut hela golvets area.'],
          [2 * (a + b) * c, 'Använde omkretsen i stället för arean.'],
          [(area + hole) * c, 'Lade till luckan i stället för att dra bort den.']
        ], 'kr')
    };
  }

  /* =====================================================================
     SKILL 3 – Tid + sträcka
     ===================================================================== */
  function timelineSvg(k, segTxt, pauseTxt, label) {
    const W = 340, H = 96, x0 = 14, x1 = 326;
    const pw = 54, sw = (x1 - x0 - pw - 6 - (k - 1) * 4) / k;
    let s = svgOpen(W, H, 360, label);
    let x = x0;
    for (let i = 0; i < k; i++) {
      s += '<rect x="' + x + '" y="28" width="' + sw + '" height="30" rx="6" fill="' + C.sky + '" fill-opacity="0.16" stroke="' + C.sky + '" stroke-width="1.6"/>';
      s += '<text x="' + (x + sw / 2) + '" y="48" text-anchor="middle" font-size="' + (sw < 50 ? 10 : 12) + '" font-weight="700" fill="' + C.text + '">' + esc(segTxt) + '</text>';
      x += sw + 4;
    }
    x += 2;
    s += '<rect x="' + x + '" y="28" width="' + pw + '" height="30" rx="6" fill="' + C.amber + '" fill-opacity="0.15" stroke="' + C.amber + '" stroke-width="1.6" stroke-dasharray="4 3"/>';
    s += '<text x="' + (x + pw / 2) + '" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="' + C.amber + '">' + esc(pauseTxt) + '</text>';
    s += '<text x="' + x0 + '" y="18" font-size="11" fill="' + C.muted + '">Start</text>';
    s += '<text x="' + x1 + '" y="18" text-anchor="end" font-size="11" fill="' + C.muted + '">Oscorp Tower</text>';
    s += '<text x="' + (W / 2) + '" y="82" text-anchor="middle" font-size="12" fill="' + C.soft + '">Varje blå ruta = ' + esc(segTxt) + '</text>';
    return s + '</svg>';
  }

  function buildTimeDistance() {
    if (Math.random() < 0.55) {
      const sKm = rnd(2, 5), m = pick([5, 10, 15, 20]), k = rnd(2, 6), p = 5 * rnd(1, 3);
      const D = sKm * k, ans = m * k + p;
      return {
        sig: 'swing' + sKm + m + k + p,
        steps: [S('Delsträckor: ' + D + ' / ' + sKm + ' =', k), S('Svingtid: ' + k + ' · ' + m + ' =', m * k), S('Med pausen: ' + (m * k) + ' + ' + p + ' =', ans)],
        task: numTask(ans,
          'Spider-Man svingar ' + sKm + ' km på ' + m + ' minuter. Till Oscorp Tower är det ' + D + ' km. På vägen stannar han ' + p + ' minuter för att hjälpa en polisbil. Hur många minuter tar hela resan?',
          timelineSvg(k, sKm + ' km', 'paus', 'Tidslinje för resan'),
          [
            'Plan: 1) hur många gånger ' + sKm + ' km ryms i ' + D + ' km, 2) hur lång tid svingandet tar, 3) lägg till pausen.',
            D + ' / ' + sKm + ' = ? delsträckor. Varje delsträcka tar ' + m + ' minuter. Lägg sedan till ' + p + ' minuter.',
            D + ' / ' + sKm + ' = ' + k + ' delsträckor. ' + k + ' · ' + m + ' = ' + (m * k) + ' min. ' + (m * k) + ' + ' + p + ' = ' + ans + ' minuter.'
          ],
          [
            [m * k, 'Glömde pausen på ' + p + ' minuter – gjorde bara steg 1 och 2.'],
            [k, 'Gjorde bara steg 1 – räknade ut antalet delsträckor men inte tiden.'],
            [D * m, 'Multiplicerade hela sträckan med ' + m + ' minuter – men ' + m + ' minuter gäller ' + sKm + ' km, inte 1 km.'],
            [D * m + p, 'Multiplicerade hela sträckan med ' + m + ' minuter – men ' + m + ' minuter gäller ' + sKm + ' km, inte 1 km.'],
            [m + p, 'Räknade bara med en delsträcka plus pausen.'],
            [m * k - p, 'Drog bort pausen i stället för att lägga till den.'],
            [D + p, 'Adderade sträckan och pausen – blandade ihop km och minuter.']
          ], 'min')
      };
    }
    // Kvartar
    const s = rnd(2, 5), h = rnd(1, 2);
    const quarters = h * 4 + 2, ans = quarters * s;
    const timeTxt = h + ' timm' + (h === 1 ? 'e' : 'ar') + ' och 30 minuter';
    return {
      sig: 'quarter' + s + h,
      steps: [S('Kvartar på ' + h + ' ' + (h === 1 ? 'timme' : 'timmar') + ': ' + h + ' · 4 =', h * 4), S('Plus 30 min (2 kvartar): ' + (h * 4) + ' + 2 =', quarters), S(quarters + ' · ' + s + ' =', ans)],
      task: numTask(ans,
        'Spider-Man svingar ' + s + ' km varje kvart. Han svingar utan paus i ' + timeTxt + '. Hur många km svingar han?',
        '',
        [
          'Plan: 1) gör om tiden till kvartar, 2) multiplicera med sträckan per kvart. En timme har 4 kvartar.',
          h + ' ' + (h === 1 ? 'timme' : 'timmar') + ' = ' + h + ' · 4 = ' + (h * 4) + ' kvartar. 30 minuter = 2 kvartar. Totalt ' + (h * 4) + ' + 2 kvartar.',
          (h * 4) + ' + 2 = ' + quarters + ' kvartar. ' + quarters + ' · ' + s + ' = ' + ans + ' km.'
        ],
        [
          [(h + 0.5) * s, 'Räknade med timmar i stället för kvartar (' + (h + 0.5) + ' · ' + s + ').'],
          [h * s, 'Räknade med timmar och glömde de 30 minuterna.'],
          [h * 4 * s, 'Glömde de 30 minuterna (2 kvartar).'],
          [(h * 4 + 1) * s, 'Räknade 30 minuter som 1 kvart – men 30 minuter är 2 kvartar.'],
          [(h * 4 + 3) * s, 'Räknade 30 minuter som 3 kvartar – men 30 minuter är 2 kvartar.'],
          [(h * 60 + 30) * s, 'Räknade med minuter i stället för kvartar.'],
          [quarters, 'Gjorde bara steg 1 – räknade ut antalet kvartar men inte sträckan.'],
          [(h * 60 + 30) / s, 'Delade antalet minuter med sträckan – blandade ihop tid och sträcka.']
        ], 'km')
    };
  }

  /* =====================================================================
     SKILL 4 – Överflödig information
     ===================================================================== */
  function buildExtraInfo() {
    const type = pick(['elevator', 'cats', 'bus']);

    if (type === 'elevator') {
      const r = rnd(2, 4), f1 = rnd(3, 15), n = rnd(8, 25), f2 = f1 + n;
      const F = f2 + rnd(10, 40), Wn = 100 * rnd(8, 25);
      const ans = n * r;
      const facts = shuffle([
        'Tornet har ' + F + ' våningar',
        'Tornet har ' + Wn + ' fönster',
        'Hissen åker 1 våning på ' + r + ' sekunder',
        'Peter kliver på på våning ' + f1,
        'Peter ska till våning ' + f2
      ]);
      return {
        sig: 'elev' + r + f1 + f2 + F,
        steps: [S('Behövs antalet fönster? (ja/nej)', 'nej'), S('Våningar hissen åker: ' + f2 + ' − ' + f1 + ' =', n), S(n + ' · ' + r + ' =', ans)],
        task: numTask(ans,
          'Oscorp Tower har ' + F + ' våningar och ' + Wn + ' fönster. Hissen åker 1 våning på ' + r + ' sekunder. Peter kliver in i hissen på våning ' + f1 + ' och ska upp till våning ' + f2 + '. Hur många sekunder tar hissresan?',
          factsSvg('FAKTA – STRYK DET SOM INTE BEHÖVS', facts),
          [
            'Alla tal behövs inte! Vad frågas efter? Vilka två–tre fakta behöver du egentligen?',
            'Tornets antal våningar och fönster behövs inte. Räkna hur många våningar hissen åker: ' + f2 + ' − ' + f1 + '. Multiplicera sedan med ' + r + ' sekunder.',
            f2 + ' − ' + f1 + ' = ' + n + ' våningar. ' + n + ' · ' + r + ' = ' + ans + ' sekunder.'
          ],
          [
            [f2 * r, 'Räknade från våning 0 – glömde att Peter startar på våning ' + f1 + '.'],
            [F * r, 'Använde tornets antal våningar (' + F + ') – det var överflödig information.'],
            [(F - f1) * r, 'Räknade till toppen av tornet (' + F + ') i stället för till våning ' + f2 + '.'],
            [n, 'Gjorde bara steg 1 – räknade ut antalet våningar men inte tiden.'],
            [(f1 + f2) * r, 'Adderade våningarna i stället för att räkna skillnaden.'],
            [Wn / r, 'Räknade med antalet fönster – det var överflödig information.'],
            [(n + 1) * r, 'Räknade en våning för mycket.']
          ], 's')
      };
    }

    if (type === 'cats') {
      const k = rnd(2, 5), h = rnd(2, 4), B = 10 * rnd(2, 9), N = rnd(6, 15), T = rnd(11, 25);
      const cats = k * h, ans = cats * B;
      const facts = shuffle([
        'Räddar ' + k + ' katter i timmen',
        'Räddar katter i ' + h + ' timmar',
        'Har ' + N + ' nätpatroner',
        'Det är ' + T + ' grader varmt',
        'Djurhemmet får ' + B + ' kr per katt'
      ]);
      return {
        sig: 'cats' + k + h + B + N + T,
        steps: [S('Behövs temperaturen? (ja/nej)', 'nej'), S('Katter: ' + k + ' · ' + h + ' =', cats), S(cats + ' · ' + B + ' =', ans)],
        task: numTask(ans,
          'På vägen till Oscorp räddar Spider-Man ' + k + ' katter i timmen i ' + h + ' timmar. Han har ' + N + ' nätpatroner med sig och det är ' + T + ' grader varmt. För varje räddad katt får djurhemmet ' + B + ' kr. Hur många kronor får djurhemmet?',
          factsSvg('FAKTA – STRYK DET SOM INTE BEHÖVS', facts),
          [
            'Vad frågas efter? Pengar till djurhemmet. Vilka fakta påverkar det – och vilka gör det inte?',
            'Nätpatronerna och temperaturen behövs inte. Steg 1: antal katter = ' + k + ' · ' + h + '. Steg 2: pengar = antal katter · ' + B + ' kr.',
            k + ' · ' + h + ' = ' + cats + ' katter. ' + cats + ' · ' + B + ' = ' + ans + ' kr.'
          ],
          [
            [cats, 'Gjorde bara steg 1 – räknade ut antalet katter men inte pengarna.'],
            [cats * N, 'Räknade med antalet nätpatroner (' + N + ') – det var överflödig information.'],
            [cats * T, 'Räknade med temperaturen (' + T + ') – det var överflödig information.'],
            [k * B, 'Glömde antalet timmar – räknade bara en timme.'],
            [h * B, 'Glömde hur många katter per timme.'],
            [(k + h) * B, 'Adderade katter per timme och timmar i stället för att multiplicera.'],
            [cats + B, 'Adderade beloppet i stället för att multiplicera.'],
            [N * B, 'Räknade nätpatronerna som katter – överflödig information.']
          ], 'kr')
      };
    }

    // bus
    const P = rnd(15, 40), off = rnd(3, 12), on = rnd(2, 12), len = rnd(10, 18), line = rnd(20, 99);
    const ans = P - off + on;
    const facts = shuffle([
      'Buss nummer ' + line,
      'Bussen är ' + len + ' meter lång',
      P + ' passagerare från början',
      off + ' kliver av vid hållplatsen',
      on + ' kliver på vid hållplatsen'
    ]);
    return {
      sig: 'bus' + P + off + on,
      steps: [S('Behövs bussens längd? (ja/nej)', 'nej'), S(P + ' − ' + off + ' =', P - off), S((P - off) + ' + ' + on + ' =', ans)],
      task: numTask(ans,
        'Buss nummer ' + line + ' är ' + len + ' meter lång och kör mot Oscorp Tower med ' + P + ' passagerare. Vid en hållplats kliver ' + off + ' personer av och ' + on + ' personer på. Hur många passagerare finns i bussen nu?',
        factsSvg('FAKTA – STRYK DET SOM INTE BEHÖVS', facts),
        [
          'Vilka tal handlar om passagerare? Busslinjen och längden påverkar inte svaret.',
          'Starta med ' + P + '. De som kliver AV ska bort (−' + off + '). De som kliver PÅ ska läggas till (+' + on + ').',
          P + ' − ' + off + ' = ' + (P - off) + '. ' + (P - off) + ' + ' + on + ' = ' + ans + ' passagerare.'
        ],
        [
          [P + off - on, 'Förväxlade av och på – lade till de som klev av och drog bort de som klev på.'],
          [P - off, 'Gjorde bara steg 1 – glömde de ' + on + ' som klev på.'],
          [P + on, 'Glömde de ' + off + ' som klev av.'],
          [P - off - on, 'Drog bort både de som klev av och de som klev på.'],
          [P + off + on, 'Lade till både de som klev av och de som klev på.'],
          [ans + len, 'Räknade med bussens längd – det var överflödig information.'],
          [ans - len, 'Räknade med bussens längd – det var överflödig information.'],
          [line - off + on, 'Började med bussnumret i stället för antalet passagerare.'],
          [ans + line, 'Räknade med bussnumret – det var överflödig information.']
        ])
    };
  }

  /* =====================================================================
     LEVEL-DEFINITION
     ===================================================================== */
  window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];
  window.SPIDER_LEVELS.push({
    id: 'level6',
    order: 6,
    districtName: 'Oscorp Tower',
    lgrTopic: 'Problemlösning',
    accentColor: 0xef4444,
    storyIntro: 'Finalen! Spider-Man sitter fången i en energibur högst upp i Oscorp Tower, och den sista generatorn surrar för fullt. Burens lås styrs av flerstegsproblem – varje uppgift kräver flera räknesätt, och några innehåller falska ledtrådar. Planera, räkna steg för steg och sortera bort det som inte behövs!',
    storyOutro: 'Du matar in det sista svaret. Ett öronbedövande BRRRZZT ekar genom Oscorp Tower när energiburen överhettas – gallret glöder vitt, sprickor av ljus sprider sig och … BOOM! Buren sprängs i tusen gnistrande bitar. Ur röken skjuter en tråd ut genom det krossade fönstret, och Spider-Man svingar sig fri högt över Manhattans glittrande skyline. Han landar på en takspira, vänder sig mot dig och gör tummen upp: "Det där var den smartaste räddningen någonsin!" Staden är räddad – tack vare din matematik!',

    clues: [
      {
        id: 'c6_1',
        title: 'Problemlösarens plan',
        pos: { x: -12, z: -20 },
        text: '1. Vad frågas efter? 2. Vilka tal behövs? 3. Räkna i steg och skriv upp varje delsvar. 4. Är svaret rimligt?'
      },
      {
        id: 'c6_2',
        title: 'Peters fusklapp',
        pos: { x: 20, z: -14 },
        text: 'Många uppgifter har två eller tre steg. Stanna inte efter första uträkningen – läs frågan igen och kolla att du svarat på just den!'
      },
      {
        id: 'c6_3',
        title: 'Oscorps säkerhetsmanual',
        pos: { x: -22, z: 18 },
        text: 'Varning: alla tal i en text behövs inte! Stryk det som inte hjälper dig att svara på frågan – som antal fönster eller hur varmt det är.'
      },
      {
        id: 'c6_4',
        title: 'Energiburens ritning',
        pos: { x: 16, z: 24 },
        text: 'Area = längd · bredd (kvadratmeter, m²). Omkrets = alla sidor runt om (meter). Mattor, plattor och solpaneler täcker en AREA.'
      }
    ],

    skills: [
      {
        skillId: 'ps_money_percent',
        name: 'Flerstegsproblem: pengar & procent',
        lgrCategory: 'Problemlösning',
        handbookHtml:
          '<p><b>Gör en plan i steg</b> och skriv upp varje delsvar.</p>' +
          '<p>Du har 500 kr. Mössa 120 kr. Jacka 200 kr med 25 % rabatt.</p>' +
          '<p>' + hl('Steg 1', C.sky) + ' rabatt: 200 / 4 = 50 kr &nbsp; ' + hl('Steg 2', C.sky) + ' nytt pris: 200 − 50 = 150 kr</p>' +
          '<p>' + hl('Steg 3', C.sky) + ' totalt: 120 + 150 = 270 kr &nbsp; ' + hl('Steg 4', C.sky) + ' kvar: 500 − 270 = ' + hl('230 kr', C.amber) + '</p>' +
          '<p>Läs frågan igen: vill de veta ' + hl('rabatten', C.green) + ', ' + hl('priset', C.green) + ' eller ' + hl('vad som blir kvar', C.green) + '?</p>',
        generate: fresh(buildMoney)
      },
      {
        skillId: 'ps_area_cost',
        name: 'Flerstegsproblem: area & kostnad',
        lgrCategory: 'Problemlösning',
        handbookHtml:
          '<p>' + hl('Area', C.sky) + ' = längd · bredd. Ett golv 6 m × 4 m = ' + hl('24 m²', C.sky) + '.</p>' +
          '<p>' + hl('Kostnad', C.amber) + ' = area · pris per m². 24 m² · 30 kr = ' + hl('720 kr', C.amber) + '.</p>' +
          '<p>Hål eller lucka? Räkna hela arean och <b>dra bort</b> hålets area.</p>' +
          '<p>' + hl('Omkrets', C.red) + ' (alla sidor runt om) används för lister och staket – inte för ytor!</p>',
        generate: fresh(buildArea)
      },
      {
        skillId: 'ps_time_distance',
        name: 'Flerstegsproblem: tid & sträcka',
        lgrCategory: 'Problemlösning',
        handbookHtml:
          '<p>3 km tar 10 min. Hur lång tid tar 12 km?</p>' +
          '<p>' + hl('12 / 3 = 4', C.sky) + ' delsträckor → ' + hl('4 · 10 = 40 min', C.green) + '. Paus 5 min → ' + hl('45 min', C.amber) + '.</p>' +
          '<p><b>Tidsenheter:</b> 1 timme = 60 min = ' + hl('4 kvartar', C.amber) + '. 30 min = 2 kvartar.</p>' +
          '<p>Glöm inte pauser och extra minuter i sista steget!</p>',
        generate: fresh(buildTimeDistance)
      },
      {
        skillId: 'ps_extra_info',
        name: 'Problemlösning med överflödig information',
        lgrCategory: 'Problemlösning',
        handbookHtml:
          '<p>Vissa texter innehåller tal som ' + hl('inte behövs', C.red) + '.</p>' +
          '<p>1) Ringa in <b>frågan</b>. 2) Markera de tal som hör till frågan. 3) ' + hl('Stryk resten', C.red) + '.</p>' +
          '<p>"Bussen är 12 m lång och har 30 passagerare. 5 kliver av." → längden behövs inte: 30 − 5 = ' + hl('25', C.amber) + '.</p>' +
          '<p>Hiss från våning 4 till 10 = ' + hl('6 våningar', C.green) + ' (10 − 4), inte 10!</p>',
        generate: fresh(buildExtraInfo)
      }
    ]
  });
})();
