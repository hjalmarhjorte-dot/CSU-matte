/* Operation Rädda Spider-Man – Distrikt 1 Times Square: nya delmoment om tal (Säsong 1).
   Lägger till sju delmoment i level1. Alla har tre nivåer (generate({ niva })) och full stödtrappa. */
(function () {
  'use strict';
  const lvl = (window.SPIDER_LEVELS || []).find((l) => l.id === 'level1');
  if (!lvl) return;

  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const model = (fn, o) => (window.SPIDER_MODELS && window.SPIDER_MODELS[fn]) ? window.SPIDER_MODELS[fn](o) : undefined;
  const S = (label, answer) => ({ label: String(label), answer: String(answer) });
  const fmt = (n) => { const neg = n < 0; let s = String(Math.abs(n)); if (s.length > 4) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return (neg ? '−' : '') + s; };
  const num = (v) => parseFloat(String(v == null ? '' : v).trim().replace(/[\s ]+/g, '').replace(/[−–]/g, '-').replace(',', '.'));
  const big = (txt, col) => `<div class="font-math text-4xl ${col || 'text-amber-300'} tracking-wider py-2">${txt}</div>`;
  const nivaOf = (o) => Math.max(1, Math.min(3, (o && o.niva) || 1));

  function detector(correct, rules) {
    const c = num(correct);
    const list = rules.filter((r) => isFinite(r[0]) && Math.abs(r[0] - c) > 1e-9);
    return function (u) {
      const n = num(u);
      if (!isFinite(n) || Math.abs(n - c) < 1e-9) return null;
      const hit = list.find((r) => Math.abs(n - r[0]) < 1e-9);
      return hit ? hit[1] : null;
    };
  }
  function choiceDetector(correct, map) {
    return function (u) { return u && u !== correct ? (map[u] || null) : null; };
  }
  function exampleOf(t) {
    if (!window.SPIDER_MODELS) return undefined;
    const h = t.hints || [];
    return window.SPIDER_MODELS.exempel({ title: 'Liknande exempel (andra tal)', task: t.prompt, model: t.visualHtml ? '<div style="max-width:300px;margin:4px auto">' + t.visualHtml + '</div>' : '', steps: h.slice(1), answer: (/^-?\d{5,}$/.test(String(t.correctAnswer)) ? fmt(Number(t.correctAnswer)) : String(t.correctAnswer).replace(/^-/, '−').replace('.', ',')) + (t.unit ? ' ' + t.unit : '') });
  }
  // build(niva) → { sig, kind, task, steps, model }
  function fresh(build) {
    let lastSig = null;
    return function generate(opts) {
      const niva = nivaOf(opts);
      let out = build(niva);
      for (let i = 0; i < 15 && out.sig === lastSig; i++) out = build(niva);
      lastSig = out.sig;
      const t = out.task;
      if (out.steps) t.steps = out.steps;
      if (out.model) t.modelStep = out.model;
      t.niva = niva;
      for (let i = 0; i < 120; i++) {
        const o = build(niva);
        if (o.sig !== out.sig && o.kind === out.kind) { t.workedExample = exampleOf(o.task); break; }
      }
      return t;
    };
  }
  function numTask(ans, prompt, visual, hints, rules, unit) {
    return { prompt, visualHtml: visual || '', inputType: 'number', choices: null, correctAnswer: String(ans), unit: unit || '', hints, detectMisconception: detector(ans, rules || []) };
  }
  function choiceTask(correct, prompt, visual, choices, hints, map) {
    return { prompt, visualHtml: visual || '', inputType: 'choice', choices, correctAnswer: correct, unit: '', hints, detectMisconception: choiceDetector(correct, map || {}) };
  }

  const PLACE = ['ental', 'tiotal', 'hundratal', 'tusental', 'tiotusental', 'hundratusental', 'miljontal'];
  const ORD1 = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton'];
  const ORD10 = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio'];
  function ord999(n) {
    let s = '';
    if (n >= 100) { s += (Math.floor(n / 100) === 1 ? 'ett' : ORD1[Math.floor(n / 100)]) + 'hundra'; n %= 100; }
    if (n >= 20) { s += ORD10[Math.floor(n / 10)]; n %= 10; }
    if (n > 0) s += ORD1[n];
    return s;
  }
  function ord(n) {
    if (n === 0) return 'noll';
    const t = Math.floor(n / 1000), r = n % 1000;
    return ((t ? (t === 1 ? 'ettusen' : ord999(t) + ' tusen') : '') + (t && r ? ' ' : '') + (r ? ord999(r) : '')).trim();
  }

  // ===================================================================
  // 1. Talsorter upp till en miljon
  // ===================================================================
  function buildTalsorter(niva) {
    const len = niva === 1 ? 4 : niva === 2 ? rnd(5, 6) : 6;
    const type = pick(niva === 1 ? ['varde', 'skriv', 'ord'] : ['varde', 'skriv', 'ord', 'varde']);
    if (type === 'varde') {
      let N, pos, d;
      do { N = rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1); pos = rnd(1, len - 1); d = Math.floor(N / Math.pow(10, pos)) % 10; } while (d === 0 || String(N).split('').filter((x) => x === String(d)).length > 1);
      const ans = d * Math.pow(10, pos);
      return {
        sig: 'v' + N + pos, kind: 'varde',
        task: numTask(ans, `Times Square-skylten visar talet ${fmt(N)}. Vilket värde har siffran ${d}?`, big(fmt(N)),
          [`Varje plats i talet har ett eget värde. Ta reda på vilken plats siffran ${d} står på.`, `Siffran ${d} står på platsen för ${PLACE[pos]}. Den är alltså värd ${d} ${PLACE[pos]}.`, `${d} ${PLACE[pos]} = ${fmt(ans)}.`],
          [[d, `Svarade bara med siffran ${d} – glömde att platsen i talet ger siffran ett värde.`], [ans * 10, 'Tog en plats för mycket – räkna platserna från höger: ental, tiotal, hundratal …'], [ans / 10, 'Tog en plats för lite – räkna platserna från höger: ental, tiotal, hundratal …']]),
        model: model('positionstavla', { rows: [String(N)] }),
        steps: [S(`Hur många platser från höger står ${d}:an? (ental = 1)`, pos + 1), S(`Hur många nollor efter ${d}:an?`, pos), S('Värdet =', ans)]
      };
    }
    if (type === 'skriv') {
      let digits;
      do { digits = Array.from({ length: len }, (_, i) => (i === 0 ? rnd(1, 9) : (Math.random() < 0.3 ? 0 : rnd(1, 9)))); } while (!digits.slice(1).includes(0));
      const N = Number(digits.join(''));
      const parts = digits.map((d, i) => ({ d, p: PLACE[len - 1 - i] })).filter((x) => x.d > 0);
      const parts2 = shuffle(parts);
      const noZero = Number(digits.filter((d) => d > 0).join(''));
      return {
        sig: 's' + N, kind: 'skriv',
        task: numTask(N, `Låskoden är ${parts2.map((x) => x.d + ' ' + x.p).join(', ')}. Vilket tal är det?`, '',
          ['Börja med den största talsorten. Tänk på platser som saknas – där skriver du en nolla.', `Talet har ${len} siffror eftersom den största talsorten är ${PLACE[len - 1]}. ${digits.map((d, i) => PLACE[len - 1 - i] + ': ' + d).join(', ')}.`, `Talet är ${fmt(N)}.`],
          [[noZero, 'Hoppade över platser utan siffror – en tom plats ska skrivas som 0.']]),
        model: model('positionstavla', { rows: [digits.map((d) => d || '·').join('').replace(/·/g, '0')], decimals: 0 }),
        steps: [S('Hur många siffror får talet?', len), S('Talet =', N)]
      };
    }
    // ord
    let N;
    do { N = rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1); if (Math.random() < 0.5) N -= N % 10; } while (N >= 1000000);
    const words = ord(N);
    return {
      sig: 'o' + N, kind: 'ord',
      task: numTask(N, `Doc Ock har skrivit en kod med bokstäver: "${words}". Skriv talet med siffror.`, '',
        ['Dela upp orden: först tusentalen (före ordet "tusen"), sedan resten.', N >= 1000 ? `Före "tusen": ${ord(Math.floor(N / 1000))} = ${Math.floor(N / 1000)}. Efter: ${ord(N % 1000) || 'inget'} = ${N % 1000}. Resten ska fylla tre platser.` : 'Talet är mindre än tusen.', `${Math.floor(N / 1000)} tusen och ${N % 1000} = ${fmt(N)}.`],
        [[Number(String(Math.floor(N / 1000)) + String(N % 1000)), 'Skrev ihop delarna utan nollor – efter tusentalen måste det alltid finnas tre siffror.']]),
      steps: [S('Hur många tusen?', Math.floor(N / 1000)), S('Och sedan (det som kommer efter tusen):', N % 1000), S('Hela talet =', N)]
    };
  }

  // ===================================================================
  // 2. Storleksordna tal
  // ===================================================================
  function firstDiff(a, b) { const x = String(a), y = String(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return i; return -1; }
  function buildStorlek(niva) {
    const len = niva === 1 ? 3 : niva === 2 ? 4 : rnd(5, 6);
    const type = pick(['storst', 'tecken', niva >= 2 ? 'langd' : 'tecken']);
    if (type === 'tecken') {
      let A, B;
      do { A = rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1); const s = String(A).split(''); const i = rnd(1, len - 1), j = rnd(1, len - 1); [s[i], s[j]] = [s[j], s[i]]; B = Number(s.join('')); } while (A === B || String(B).length !== len);
      const sign = A < B ? '<' : '>';
      const i = firstDiff(A, B);
      return {
        sig: 't' + A + B, kind: 'tecken',
        task: choiceTask(sign, `Vilket tecken ska stå mellan talen? ${fmt(A)} ☐ ${fmt(B)}`, big(`${fmt(A)} ☐ ${fmt(B)}`), ['<', '>', '='],
          ['Jämför siffrorna från vänster, plats för plats. Den första siffran som skiljer avgör.', `Talen har lika många siffror. Första skillnaden finns på platsen för ${PLACE[len - 1 - i]}: ${String(A)[i]} och ${String(B)[i]}.`, `${String(A)[i]} är ${A < B ? 'mindre' : 'större'} än ${String(B)[i]}, så ${fmt(A)} ${sign} ${fmt(B)}. Tecknets öppna sida vänds mot det större talet.`],
          { [sign === '<' ? '>' : '<']: 'Vände på tecknet – den öppna sidan (gapet) ska vara mot det större talet.', '=': 'Talen har samma siffror men i olika ordning – platsen avgör värdet.' }),
        model: model('positionstavla', { rows: [String(A), String(B)], op: ' ' }),
        steps: [S(`Första siffran som skiljer – vad står i ${fmt(A)}?`, String(A)[i]), S(`… och på samma plats i ${fmt(B)}?`, String(B)[i]), S('Vilket tecken? (< eller >)', sign)]
      };
    }
    let nums;
    if (type === 'langd') {
      const a = rnd(Math.pow(10, len - 2) * 9, Math.pow(10, len - 1) - 1);
      const b = rnd(Math.pow(10, len - 1), Math.pow(10, len - 1) + Math.pow(10, len - 2));
      nums = shuffle([a, b, rnd(Math.pow(10, len - 2), a - 1), rnd(Math.pow(10, len - 2) * 5, a - 1)]);
      nums = Array.from(new Set(nums));
      while (nums.length < 4) nums.push(rnd(Math.pow(10, len - 2), Math.pow(10, len - 1) - 1));
    } else {
      let base; do { base = rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1); } while (new Set(String(base).split('')).size < 3);
      nums = new Set([base]);
      for (let g = 0; g < 200 && nums.size < 4; g++) { const s = shuffle(String(base).split('')); if (s[0] !== '0') nums.add(Number(s.join(''))); }
      while (nums.size < 4) nums.add(rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1));
      nums = shuffle([...nums]);
    }
    const ask = Math.random() < 0.6 ? 'störst' : 'minst';
    const sorted = nums.slice().sort((x, y) => x - y);
    const best = ask === 'störst' ? sorted[3] : sorted[0];
    const map = {};
    const firstDigitBest = nums.slice().sort((x, y) => ask === 'störst' ? Number(String(y)[0]) - Number(String(x)[0]) : Number(String(x)[0]) - Number(String(y)[0]))[0];
    if (firstDigitBest !== best) map[fmt(firstDigitBest)] = 'Jämförde bara första siffran – kontrollera först hur många siffror talen har.';
    map[fmt(ask === 'störst' ? sorted[0] : sorted[3])] = `Valde det ${ask === 'störst' ? 'minsta' : 'största'} talet – läs frågan igen.`;
    return {
      sig: 'b' + nums.join('-') + ask, kind: type,
      task: choiceTask(fmt(best), `Vilket av talen är ${ask}?`, big(nums.map(fmt).join('&nbsp;&nbsp; ')), nums.map(fmt),
        ['Räkna först hur många siffror talen har. Fler siffror = större tal. Har de lika många, jämför från vänster.', `Ställ upp talen under varandra så att entalen hamnar under varandra. Jämför sedan plats för plats från vänster.`, `I storleksordning: ${sorted.map(fmt).join(' < ')}. Det ${ask}a är ${fmt(best)}.`],
        map),
      model: model('positionstavla', { rows: nums.map(String), op: ' ' }),
      steps: [S(`Hur många siffror har det ${ask}a talet?`, String(best).length), S(`Vilket tal är ${ask}? (skriv det)`, best)]
    };
  }

  // ===================================================================
  // 3. Tallinjer med olika gradering
  // ===================================================================
  function buildGradering(niva) {
    const step = pick(niva === 1 ? [1, 2, 5] : niva === 2 ? [2, 5, 10, 20] : [25, 50, 100, 200, 0.1]);
    const dec = step === 0.1;
    const start = dec ? rnd(0, 5) : step * rnd(0, niva === 3 ? 40 : 10);
    const k = pick([1, 2, 3, 4, 6, 7, 8, 9]);
    const r = (x) => Math.round(x * 10) / 10;
    const ans = r(start + k * step);
    const max = r(start + 10 * step);
    const line = (marks) => model('tallinje', { min: start, max, step, labelEvery: r(5 * step), marks });
    const visual = line([{ value: ans, label: '?', color: '#f472b6' }]);
    const sv = (x) => String(x).replace('.', ',');
    return {
      sig: 'g' + start + step + k, kind: 'grad',
      task: numTask(ans, 'Vilket tal pekar den rosa pricken på?', visual,
        ['Ta reda på hur mycket ett litet steg är värt. Det är inte alltid 1!', `Mellan ${sv(start)} och ${sv(r(start + 5 * step))} är det 5 steg. ${sv(r(5 * step))} / 5 = ${sv(step)}. Varje steg är värt ${sv(step)}.`, `Pricken står ${k} steg efter ${sv(start)}: ${sv(start)} + ${k} · ${sv(step)} = ${sv(ans)}.`],
        [[start + k, 'Räknade varje steg som 1 – kontrollera först vad ett steg är värt.'], [k, 'Räknade antalet steg i stället för att läsa av talet.'], [r(start + (k + 1) * step), 'Räknade ett steg för mycket – börja räkna på första steget efter starttalet.'], [r(start + (k - 1) * step), 'Räknade ett steg för lite.']]),
      steps: [S(`Skillnaden mellan ${sv(start)} och ${sv(r(start + 5 * step))} =`, r(5 * step)), S('Det är 5 steg. Ett steg är värt', step), S(`${sv(start)} + ${k} · ${sv(step)} =`, ans)]
    };
  }

  // ===================================================================
  // 4. Negativa tal i vardagen
  // ===================================================================
  function termometer(marks) {
    const lo = -15, hi = 15, y = (v) => 18 + (hi - v) * 7;
    let s = '<svg viewBox="0 0 200 250" class="w-full max-w-[200px] mx-auto" font-family="Atkinson Hyperlegible, Inter, sans-serif">';
    s += `<rect x="86" y="12" width="20" height="${y(lo) - 6}" rx="10" fill="rgba(148,163,184,0.15)" stroke="#cbd5e1" stroke-width="2"/><circle cx="96" cy="${y(lo) + 10}" r="14" fill="#ef4444"/>`;
    for (let v = lo; v <= hi; v++) {
      const big = v % 5 === 0;
      s += `<line x1="${big ? 62 : 70}" y1="${y(v)}" x2="84" y2="${y(v)}" stroke="${v === 0 ? '#38bdf8' : '#94a3b8'}" stroke-width="${v === 0 ? 2.5 : 1.2}"/>`;
      if (big) s += `<text x="56" y="${y(v) + 4}" fill="${v === 0 ? '#38bdf8' : '#cbd5e1'}" font-size="12" text-anchor="end" font-weight="bold">${v < 0 ? '−' + (-v) : v}</text>`;
    }
    (marks || []).forEach((m) => { s += `<circle cx="112" cy="${y(m.v)}" r="5" fill="${m.c}"/><text x="122" y="${y(m.v) + 4}" fill="${m.c}" font-size="12" font-weight="bold">${m.t}</text>`; });
    return s + '</svg>';
  }
  function buildNegVardag(niva) {
    const type = pick(niva === 1 ? ['diff', 'sjunker'] : ['diff', 'sjunker', 'stiger']);
    const R = niva === 1 ? 6 : niva === 2 ? 10 : 14;
    const T = (v) => (v < 0 ? '−' + (-v) : String(v)) + ' °C';
    if (type === 'diff') {
      const lo = -rnd(1, R), hi = rnd(1, R), ans = hi - lo;
      return {
        sig: 'd' + lo + hi, kind: 'diff',
        task: numTask(ans, `På natten var det ${T(lo)} på Times Square. På dagen var det ${T(hi)}. Hur många grader varmare var det på dagen?`, termometer([{ v: lo, c: '#38bdf8', t: 'natt ' + T(lo) }, { v: hi, c: '#f59e0b', t: 'dag ' + T(hi) }]),
          ['Räkna stegen på termometern från den lägre temperaturen upp till den högre. Gå via noll.', `Från ${T(lo)} upp till 0 °C är det ${-lo} grader. Från 0 °C upp till ${T(hi)} är det ${hi} grader.`, `${-lo} + ${hi} = ${ans} grader varmare.`],
          [[hi + lo, `Räknade ${hi} − ${-lo} – glömde att man måste gå förbi noll.`], [-lo, 'Räknade bara sträckan upp till noll.'], [hi, 'Räknade bara sträckan från noll.']], 'grader'),
        model: model('tallinje', { min: lo - 1, max: hi + 1, jumps: [{ from: lo, to: 0, label: '+' + (-lo) }, { from: 0, to: hi, label: '+' + hi }], marks: [{ value: lo }, { value: hi, color: '#34d399' }] }),
        steps: [S(`Från ${T(lo)} upp till 0:`, -lo), S(`Från 0 upp till ${T(hi)}:`, hi), S(`${-lo} + ${hi} =`, ans)]
      };
    }
    if (type === 'sjunker') {
      const t = rnd(1, R), d = rnd(t + 1, t + R), ans = t - d;
      return {
        sig: 's' + t + d, kind: 'sjunker',
        task: numTask(ans, `Termometern visar ${T(t)}. Under kvällen sjunker temperaturen ${d} grader. Vilken temperatur blir det?`, termometer([{ v: t, c: '#f59e0b', t: 'nu ' + T(t) }]),
          ['Gå nedåt på termometern. Först ner till noll, sedan vidare under noll.', `Från ${T(t)} ner till 0 °C är det ${t} grader. Det är ${d} − ${t} = ${d - t} grader kvar att sjunka.`, `${d - t} grader under noll = ${T(ans)}.`],
          [[d - t, 'Glömde minustecknet – temperaturen är under noll.'], [t + d, 'Gick uppåt i stället för nedåt.'], [t - d + 1, 'Räknade ett steg fel kring noll.']], '°C'),
        model: model('tallinje', { min: ans - 1, max: t + 1, jumps: [{ from: t, to: 0, label: '−' + t }, { from: 0, to: ans, label: '−' + (d - t) }], marks: [{ value: t }, { value: ans, label: '?', color: '#34d399' }] }),
        steps: [S(`Från ${T(t)} ner till 0:`, t), S(`Kvar att sjunka: ${d} − ${t} =`, d - t), S('Temperaturen blir', ans)]
      };
    }
    const t = -rnd(2, R), u = rnd(1, R + 4), ans = t + u;
    return {
      sig: 'u' + t + u, kind: 'stiger',
      task: numTask(ans, `Det är ${T(t)} när solen går upp. Till lunch stiger temperaturen ${u} grader. Vilken temperatur är det till lunch?`, termometer([{ v: t, c: '#38bdf8', t: 'morgon ' + T(t) }]),
        ['Gå uppåt på termometern från morgontemperaturen.', `Från ${T(t)} upp till 0 °C är det ${-t} grader.${u > -t ? ` Sedan är det ${u} − ${-t} = ${u + t} grader kvar uppåt.` : ''}`, `${T(t)} + ${u} grader = ${T(ans)}.`],
        [[-(ans), 'Fick rätt avstånd från noll men fel sida – kontrollera om svaret är över eller under noll.'], [t - u, 'Gick nedåt i stället för uppåt.']], '°C'),
      model: model('tallinje', { min: Math.min(t, ans) - 1, max: Math.max(ans, 0) + 1, jumps: [{ from: t, to: ans, label: '+' + u }], marks: [{ value: t }, { value: ans, label: '?', color: '#34d399' }] }),
      steps: ans >= 0 ? [S(`Från ${T(t)} upp till 0:`, -t), S(`Kvar att stiga efter noll: ${u} − ${-t} =`, u + t), S('Temperaturen blir', ans)] : [S(`Från ${T(t)} upp till 0 är det:`, -t), S(`Du stiger bara ${u}. Hur långt under noll blir det? ${-t} − ${u} =`, -t - u), S('Temperaturen blir', ans)]
    };
  }

  // ===================================================================
  // 5. Udda, jämna och delbarhet
  // ===================================================================
  function buildDelbar(niva) {
    const type = pick(niva === 1 ? ['udda', 'udda', 'delbar'] : ['udda', 'delbar', 'delbar']);
    if (type === 'udda') {
      const N = rnd(niva === 1 ? 11 : 101, niva === 3 ? 99999 : 9999);
      const odd = N % 2 === 1, ans = odd ? 'Udda' : 'Jämnt';
      const first = Number(String(N)[0]);
      return {
        sig: 'u' + N, kind: 'udda',
        task: choiceTask(ans, `Spider-Man ska dela ${fmt(N)} nätkulor i två lika stora högar. Är ${fmt(N)} ett udda eller ett jämnt tal?`, big(fmt(N)), ['Udda', 'Jämnt'],
          ['Det räcker att titta på en enda siffra – vilken?', `Titta på entalssiffran (sista siffran): ${N % 10}. Jämna tal slutar på 0, 2, 4, 6 eller 8.`, `${N % 10} är ${odd ? 'udda' : 'jämnt'}, så ${fmt(N)} är ett ${odd ? 'udda' : 'jämnt'} tal.`],
          (first % 2 === 1) !== odd ? { [odd ? 'Jämnt' : 'Udda']: 'Tittade på första siffran – det är sista siffran (entalen) som avgör.' } : {}),
        steps: [S('Vilken är sista siffran?', N % 10), S('Är den udda eller jämn? (skriv udda/jämn)', odd ? 'udda' : 'jämn')]
      };
    }
    const d = pick(niva === 1 ? [2, 10] : niva === 2 ? [2, 5, 10] : [3, 5, 10, 3]);
    const range = niva === 1 ? [11, 99] : niva === 2 ? [101, 999] : [101, 9999];
    let good; do { good = rnd(range[0], range[1]); } while (good % d !== 0);
    const bad = new Set();
    while (bad.size < 3) { const x = rnd(range[0], range[1]); if (x % d !== 0) bad.add(x); }
    const choices = shuffle([good].concat([...bad]));
    const rule = { 2: 'Delbart med 2: sista siffran är 0, 2, 4, 6 eller 8.', 5: 'Delbart med 5: sista siffran är 0 eller 5.', 10: 'Delbart med 10: sista siffran är 0.', 3: 'Delbart med 3: siffersumman (alla siffror ihop) är delbar med 3.' }[d];
    const ds = (x) => String(x).split('').reduce((a, c) => a + Number(c), 0);
    const map = {};
    if (d === 3) [...bad].forEach((x) => { if (x % 10 === 3) map[fmt(x)] = 'Tittade på sista siffran – för 3 gäller i stället siffersumman.'; });
    if (d === 5) [...bad].forEach((x) => { if (x % 5 !== 0 && String(x).includes('5')) map[fmt(x)] = 'Talet innehåller en 5:a, men det är sista siffran som avgör.'; });
    return {
      sig: 'd' + d + choices.join('-'), kind: 'delbar' + (d === 3 ? '3' : ''),
      task: choiceTask(fmt(good), `Vilket av talen är delbart med ${d}? (Det går att dela med ${d} utan att något blir över.)`, '', choices.map(fmt),
        [rule, d === 3 ? `Räkna siffersumman för varje tal: ${choices.map((x) => fmt(x) + ' → ' + ds(x)).join(', ')}.` : `Titta på sista siffran i varje tal: ${choices.map((x) => fmt(x) + ' → ' + (x % 10)).join(', ')}.`, `${fmt(good)} är delbart med ${d}: ${good} / ${d} = ${good / d}.`],
        map),
      steps: d === 3 ? [S(`Siffersumman av ${choices[0]}:`, ds(choices[0])), S(`Är ${ds(choices[0])} delbart med 3? (ja/nej)`, ds(choices[0]) % 3 === 0 ? 'ja' : 'nej')] : [S(`Sista siffran i ${fmt(choices[0])}:`, choices[0] % 10), S(`Är ${fmt(choices[0])} delbart med ${d}? (ja/nej)`, choices[0] % d === 0 ? 'ja' : 'nej')]
    };
  }

  // ===================================================================
  // 6. Avrundning
  // ===================================================================
  function buildAvrunda(niva) {
    const unit = pick(niva === 1 ? [10, 10, 100] : niva === 2 ? [10, 100, 1000] : [100, 1000, 10000]);
    const name = { 10: 'tiotal', 100: 'hundratal', 1000: 'tusental', 10000: 'tiotusental' }[unit];
    const lenMin = unit * 10;
    let N; do { N = rnd(lenMin / 10 + unit, Math.min(lenMin * (niva === 3 ? 10 : 9), 999999)); } while (N % unit === 0);
    if (Math.random() < 0.2) N = N - (N % unit) + unit / 2; // ibland exakt mitt emellan
    const lo = N - (N % unit), hi = lo + unit, decisive = Math.floor((N % unit) / (unit / 10));
    const ans = decisive >= 5 ? hi : lo;
    return {
      sig: 'a' + N + unit, kind: 'avr',
      task: numTask(ans, `Reportern på Daily Bugle vill ha ett ungefärligt tal. Avrunda ${fmt(N)} till närmaste ${name}.`, big(fmt(N)),
        [`Vilka två jämna ${name} ligger talet mellan? Vilket av dem är det närmast?`, `${fmt(N)} ligger mellan ${fmt(lo)} och ${fmt(hi)}. Titta på siffran till höger om ${name}ssiffran: ${decisive}.`, `${decisive} ${decisive >= 5 ? 'är 5 eller mer – avrunda uppåt' : 'är mindre än 5 – avrunda nedåt'}. Svar: ${fmt(ans)}.`],
        [[decisive >= 5 ? lo : hi, decisive >= 5 ? 'Avrundade nedåt – siffran som avgör är 5 eller mer, då avrundar man uppåt.' : 'Avrundade uppåt – siffran som avgör är mindre än 5.'], ...(unit >= 100 ? [[N - (N % (unit / 10)), 'Avrundade till fel talsort.']] : []), [Math.round(N / (unit * 10)) * unit * 10, 'Avrundade till en för stor talsort.']]),
      model: model('tallinje', { min: lo, max: hi, step: unit / 10, labelEvery: unit / 2, marks: [{ value: N, label: fmt(N), color: '#f472b6' }] }),
      steps: [S(`Det mindre ${name}et:`, lo), S(`Det större ${name}et:`, hi), S('Siffran som avgör:', decisive), S('Avrundat =', ans)]
    };
  }

  // ===================================================================
  // 7. Binära talsystemet
  // ===================================================================
  function buildBinar(niva) {
    const bits = niva === 1 ? rnd(3, 4) : 5;
    const toDec = niva < 3 || Math.random() < 0.4;
    let N; do { N = rnd(Math.pow(2, bits - 1), Math.pow(2, bits) - 1); } while (niva === 1 && N === Math.pow(2, bits) - 1 && Math.random() < 0.5);
    const bin = N.toString(2);
    const vals = bin.split('').map((b, i) => ({ b, v: Math.pow(2, bin.length - 1 - i) }));
    const tableModel = (showBits) => model('delrad', { op: ' ', items: vals.map((x) => ({ top: showBits ? x.b : '?', bottom: String(x.v), unknown: showBits && x.b === '1' })), caption: 'Varje plats är värd dubbelt så mycket som platsen till höger.' });
    const ones = vals.filter((x) => x.b === '1').map((x) => x.v);
    if (toDec) {
      return {
        sig: 'b' + N, kind: 'tilldec',
        task: numTask(N, `Doc Ocks robot använder binära tal (bara 0 och 1). Vilket vanligt tal är det binära talet ${bin}?`, big(bin, 'text-cyan-300'),
          ['I det binära systemet är platserna värda 1, 2, 4, 8, 16 … från höger.', `Skriv platsvärdena under siffrorna: ${vals.map((x) => x.b + '→' + x.v).join(', ')}. Lägg ihop värdena där det står 1.`, `${ones.join(' + ')} = ${N}.`],
          [[Number(bin), 'Läste det binära talet som ett vanligt tal.'], [parseInt(bin.split('').reverse().join(''), 2), 'Läste platsvärdena från fel håll – 1 står längst till höger.'], [bin.split('').filter((x) => x === '1').length, 'Räknade antalet ettor i stället för deras värden.']]),
        model: tableModel(true),
        steps: ones.length > 1 ? [S('Hur många ettor finns det?', ones.length), S(`${ones.join(' + ')} =`, N)] : [S('Värdet på platsen med en etta:', N)]
      };
    }
    return {
      sig: 'c' + N, kind: 'tillbin',
      task: { prompt: `Skriv talet ${N} som ett binärt tal (bara 0 och 1).`, visualHtml: big(String(N), 'text-cyan-300'), inputType: 'text', choices: null, correctAnswer: bin, unit: '', hints: ['Platsvärdena är 1, 2, 4, 8, 16. Börja med det största som får plats i talet.', `${N} = ${ones.join(' + ')}. Sätt 1 på de platserna och 0 på de andra.`, `${vals.map((x) => x.v + ':' + x.b).join(', ')} → ${bin}.`], detectMisconception: (u) => { const s = String(u || '').trim(); if (s === bin.split('').reverse().join('') && s !== bin) return 'Skrev ettorna i omvänd ordning – största platsvärdet står till vänster.'; return null; } },
      model: tableModel(false),
      steps: [S('Största platsvärdet som får plats:', vals[0].v), S(`Kvar: ${N} − ${vals[0].v} =`, N - vals[0].v), S('Binärt tal =', bin)]
    };
  }

  const hl = (t, c) => `<span style="color:${c};font-weight:700">${t}</span>`;
  lvl.skills.push(
    { skillId: 'tal_talsorter', name: 'Talsorter upp till en miljon', lgrCategory: 'Taluppfattning', lgr: ['TAL-positionssystem'], generate: fresh(buildTalsorter),
      handbookHtml: '<p>Varje plats i ett tal har ett värde. Från höger: <b>ental, tiotal, hundratal, tusental, tiotusental, hundratusental</b>.</p><p class="mt-2">I ' + hl('4', '#fbbf24') + '7 352 är 4:an värd ' + hl('40 000', '#34d399') + '.</p><p class="mt-2">En tom plats skrivs som <b>0</b>: 3 tusental och 5 tiotal = 3 0' + hl('5', '#fbbf24') + '0.</p>' },
    { skillId: 'tal_storleksordna', name: 'Storleksordna tal', lgrCategory: 'Taluppfattning', generate: fresh(buildStorlek),
      handbookHtml: '<p><b>1.</b> Räkna siffrorna. Fler siffror = större tal (1 002 > 999).</p><p class="mt-2"><b>2.</b> Lika många siffror? Jämför från vänster. Första siffran som skiljer avgör.</p><p class="mt-2"><b>Tecken:</b> 3 &lt; 5 (3 är mindre än 5) och 5 &gt; 3. Gapet är alltid vänt mot det större talet.</p>' },
    { skillId: 'tal_tallinje_gradering', name: 'Tallinjer med olika gradering', lgrCategory: 'Taluppfattning', generate: fresh(buildGradering),
      handbookHtml: '<p>Ett steg på en tallinje är inte alltid 1. Ta reda på vad ett steg är värt:</p><p class="mt-2">Från 0 till 50 är det 5 steg → 50 / 5 = <b>10</b> per steg.</p><p class="mt-2">Räkna sedan stegen fram till pricken.</p>' },
    { skillId: 'tal_negativa_vardag', name: 'Negativa tal i vardagen', lgrCategory: 'Taluppfattning', generate: fresh(buildNegVardag),
      handbookHtml: '<p>Termometern är en lodrät tallinje. Under 0 °C är det minusgrader.</p><p class="mt-2"><b>Skillnad:</b> från −4 °C till 7 °C: 4 grader upp till noll + 7 grader till = <b>11 grader</b>.</p><p class="mt-2"><b>Sjunker:</b> 3 °C som sjunker 8 grader: 3 ner till noll, 5 till → <b>−5 °C</b>.</p>' },
    { skillId: 'tal_udda_jamna_delbarhet', name: 'Udda, jämna tal och delbarhet', lgrCategory: 'Taluppfattning', generate: fresh(buildDelbar),
      handbookHtml: '<p><b>Jämna tal</b> slutar på 0, 2, 4, 6, 8. <b>Udda tal</b> slutar på 1, 3, 5, 7, 9.</p><ul class="list-disc pl-4 mt-2 space-y-1"><li>Delbart med <b>2</b>: jämnt tal</li><li>Delbart med <b>5</b>: slutar på 0 eller 5</li><li>Delbart med <b>10</b>: slutar på 0</li><li>Delbart med <b>3</b>: siffersumman är delbar med 3 (123 → 1+2+3 = 6)</li></ul>' },
    { skillId: 'tal_avrunda', name: 'Avrundning', lgrCategory: 'Taluppfattning', generate: fresh(buildAvrunda),
      handbookHtml: '<p><b>Avrunda till närmaste hundratal:</b> 4 678 ligger mellan 4 600 och 4 700.</p><p class="mt-2">Titta på siffran till höger om hundratalen: <b>7</b>. 5 eller mer → uppåt. Mindre än 5 → nedåt.</p><p class="mt-2">4 678 ≈ <b>4 700</b>.</p>' },
    { skillId: 'tal_binara', name: 'Binära talsystemet', lgrCategory: 'Taluppfattning', generate: fresh(buildBinar),
      handbookHtml: '<p>Datorer räknar med bara <b>0 och 1</b>. Platserna är värda 1, 2, 4, 8, 16 … från höger – varje plats dubbelt så mycket.</p><p class="mt-2">1011 → 8 + 0 + 2 + 1 = <b>11</b>.</p>' }
  );
})();
