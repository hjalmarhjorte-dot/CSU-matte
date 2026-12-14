/* Operation Rädda Spider-Man – kompletterande delmoment enligt utvecklingsplanen (del 1):
   Times Square (egyptiska siffror), Midtown (uppskatta), Central Park Lab (tal nummer n, figurmönster,
   tvåstegsekvationer, pröva lösningen, följa en algoritm), Brooklyn Bridge (blandad form). */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh, hl } = K;
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible,Inter,sans-serif">${body}</svg>`;
  const T = (x, y, s, c, size, anchor) => `<text x="${x}" y="${y}" fill="${c || '#e2e8f0'}" font-size="${size || 12}" font-weight="bold" text-anchor="${anchor || 'middle'}">${s}</text>`;
  const table = (head, rows) => `<table class="mx-auto text-sm font-math border-collapse"><tr>${head.map((h) => `<th class="px-3 py-1 border border-slate-600 bg-slate-800 text-cyan-200">${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td class="px-3 py-1 border border-slate-600 text-center ${c === '?' ? 'text-amber-300 font-black' : 'text-slate-100'}">${c}</td>`).join('')}</tr>`).join('')}</table>`;

  // ===================================================================
  // Times Square: Egyptiska siffror
  // ===================================================================
  // 1 = streck, 10 = båge (hälben), 100 = rep (spiral), 1000 = lotusblomma
  function egSym(kind, x, y) {
    const c = '#fbbf24';
    if (kind === 1) return `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    if (kind === 10) return `<path d="M${x - 9} ${y + 14} L${x - 9} ${y - 4} Q${x} ${y - 20} ${x + 9} ${y - 4} L${x + 9} ${y + 14}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    if (kind === 100) return `<path d="M${x} ${y} m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -9 0 a8 8 0 1 1 15 0 a11 11 0 0 1 -6 9 L${x + 4} ${y + 15}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
    return `<path d="M${x} ${y + 15} L${x} ${y - 4}" stroke="#34d399" stroke-width="3"/><path d="M${x} ${y - 4} Q${x - 12} ${y - 10} ${x - 9} ${y - 20} Q${x - 3} ${y - 12} ${x} ${y - 18} Q${x + 3} ${y - 12} ${x + 9} ${y - 20} Q${x + 12} ${y - 10} ${x} ${y - 4} Z" fill="${c}"/><path d="M${x} ${y + 4} Q${x + 10} ${y} ${x + 12} ${y + 8}" fill="none" stroke="#34d399" stroke-width="3"/>`;
  }
  function egNum(n) {
    const parts = [[1000, Math.floor(n / 1000)], [100, Math.floor(n / 100) % 10], [10, Math.floor(n / 10) % 10], [1, n % 10]];
    const syms = []; parts.forEach(([k, c]) => { for (let i = 0; i < c; i++) syms.push(k); });
    const W = Math.max(120, syms.length * 26 + 20);
    return svg(W, 50, syms.map((k, i) => egSym(k, 22 + i * 26, 26)).join(''), Math.min(560, W * 1.4));
  }
  const egKey = svg(400, 62, [[1, '1'], [10, '10'], [100, '100'], [1000, '1000']].map(([k, l], i) => egSym(k, 24 + i * 100, 24) + T(44 + i * 100, 30, '= ' + l, '#cbd5e1', 13, 'start')).join(''), 400);
  function buildEgyptiska(niva) {
    const n = niva === 1 ? rnd(11, 59) : niva === 2 ? rnd(102, 459) : rnd(1101, 2345);
    const digits = String(n).split('').map(Number), syms = digits.reduce((s, d) => s + d, 0);
    if (niva === 3 && pick([0, 1])) return {
      sig: 's' + n, kind: 'antal',
      task: numTask(syms, `Hur många symboler behöver egyptierna för att skriva talet ${n}?`, egKey,
        ['Egyptierna har ingen nolla och ingen positionsplats. De ritar varje tusental, hundratal, tiotal och ental som egna symboler.', `${n} = ${digits.map((d, i) => d + ' ' + ['', 'tusental', 'hundratal', 'tiotal', 'ental'].slice(5 - digits.length)[i]).join(', ')}.`, `${digits.join(' + ')} = ${syms} symboler.`],
        [[digits.length, 'Räknade siffrorna – egyptierna ritar en symbol för varje enhet.']]),
      steps: [S('Antal symboler =', syms)]
    };
    const t = Math.floor(n / 10) % 10, e = n % 10, h = Math.floor(n / 100) % 10;
    return {
      sig: 'r' + n, kind: 'las' + niva,
      task: numTask(n, 'Vilket tal står det med egyptiska siffror?', egKey + egNum(n),
        ['Räkna varje sorts symbol för sig. Varje symbol har ett eget värde.', niva === 1 ? `Bågarna är tiotal, strecken är ental.` : `Repen är hundratal, bågarna tiotal och strecken ental${n >= 1000 ? ', blommorna tusental' : ''}.`, `Talet är ${n}.`],
        [[digits.reduce((s, d) => s + d, 0), 'Räknade alla symboler som ettor – varje sort har sitt eget värde.'], [Number(String(e) + String(t) + (niva > 1 ? String(h) : '')), 'Läste åt fel håll.']]),
      steps: [S('Antal tiotal =', t), S('Talet =', n)],
      model: model('positionstavla', { rows: [String(n)] })
    };
  }

  // ===================================================================
  // Midtown: Uppskatta antal, längd och mängd
  // ===================================================================
  const UPP1 = [
    ['Ungefär hur lång är en stadsbuss?', '12 m', ['1 m', '120 m', '12 cm']], ['Ungefär hur hög är en dörr?', '2 m', ['20 m', '20 cm', '2 km']],
    ['Ungefär hur lång är en penna?', '15 cm', ['15 m', '15 mm', '1,5 m']], ['Ungefär hur bred är en fotbollsplan?', '70 m', ['7 m', '700 m', '7 km']],
    ['Ungefär hur lång är en vuxen persons fot?', '25 cm', ['2,5 cm', '2,5 m', '250 cm']], ['Ungefär hur lång är Brooklyn Bridge?', '1800 m', ['18 m', '180 cm', '180 km']],
    ['Ungefär hur tjock är en mobiltelefon?', '8 mm', ['8 cm', '80 cm', '8 m']]
  ];
  const UPP2 = [
    ['Ungefär hur mycket väger en liter mjölk?', '1 kg', ['1 g', '10 kg', '100 g']], ['Ungefär hur mycket väger ett äpple?', '150 g', ['15 g', '15 kg', '1,5 kg']],
    ['Ungefär hur mycket rymmer ett badkar?', '200 l', ['2 l', '20 dl', '2000 l']], ['Ungefär hur mycket väger en personbil?', '1500 kg', ['150 kg', '15 kg', '15 000 kg']],
    ['Ungefär hur mycket rymmer en tekopp?', '2 dl', ['2 l', '2 ml', '20 l']], ['Ungefär hur mycket väger en elefant?', '5 ton', ['50 kg', '500 g', '500 ton']],
    ['Ungefär hur mycket väger ett A4-papper?', '5 g', ['5 kg', '500 g', '50 kg']]
  ];
  function buildUppskatta(niva) {
    if (niva < 3) {
      const [q, right, wrong] = pick(niva === 1 ? UPP1 : UPP2);
      return {
        sig: q, kind: 'q' + niva,
        task: choiceTask(right, q, '', shuffle([right].concat(wrong)),
          ['Jämför med något du känner till: din längd (ca 1,5 m), en linjal (30 cm), en liter mjölk (1 kg).', 'Fundera på vilka svar som är alldeles för stora eller för små.', `Rimligast är ${right}.`],
          Object.fromEntries(wrong.map((w) => [w, 'Jämför med något du känner till – är det verkligen så stort eller så litet?']))),
        steps: [S('Välj det rimligaste svaret – skriv det:', right)]
      };
    }
    const sc = pick([
      () => { const r = pick([28, 32, 38]), w = pick([9, 11, 12]); return { q: `En boksida har ${r} rader med ungefär ${w} ord på varje rad. Ungefär hur många ord är det på sidan?`, a: Math.round(r / 10) * 10 * Math.round(w / 10) * 10, h: `${Math.round(r / 10) * 10} · ${Math.round(w / 10) * 10}` }; },
      () => { const rows = pick([18, 22, 31]), seats = pick([19, 21, 29]); return { q: `En arena har ${rows} rader med ${seats} platser i varje. Ungefär hur många platser finns det?`, a: Math.round(rows / 10) * 10 * Math.round(seats / 10) * 10, h: `${Math.round(rows / 10) * 10} · ${Math.round(seats / 10) * 10}` }; },
      () => { const b = pick([48, 52, 59]), k = pick([21, 19, 31]); return { q: `I en burk finns ${b} kulor. Ungefär hur många kulor finns det i ${k} likadana burkar?`, a: Math.round(b / 10) * 10 * Math.round(k / 10) * 10, h: `${Math.round(b / 10) * 10} · ${Math.round(k / 10) * 10}` }; }
    ])();
    const choices = shuffle([sc.a, sc.a * 10, Math.round(sc.a / 10), sc.a + Math.round(sc.a / 2 / 100) * 100 + 100].filter((v, i, a) => a.indexOf(v) === i).map(String)).slice(0, 4);
    if (!choices.includes(String(sc.a))) choices[0] = String(sc.a);
    return {
      sig: sc.q, kind: 'ovs',
      task: choiceTask(String(sc.a), sc.q + ' Välj det rimligaste.', '', shuffle(choices),
        ['Avrunda talen till hela tiotal och räkna i huvudet.', `Ungefär ${sc.h}.`, `Ungefär ${sc.a}.`],
        { [String(sc.a * 10)]: 'Tio gånger för mycket – räkna nollorna igen.', [String(Math.round(sc.a / 10))]: 'Tio gånger för lite – räkna nollorna igen.' }),
      steps: [S(`Överslag: ${sc.h} ≈`, sc.a)]
    };
  }

  // ===================================================================
  // Central Park Lab: Tal nummer n
  // ===================================================================
  function buildTalN(niva) {
    const k = niva === 1 ? pick([2, 3, 5, 10]) : rnd(2, 9);
    let m = rnd(niva === 3 ? -3 : 0, 6);
    if (k + m <= 0) m = 1;
    const f = (n) => k * n + m;
    const N = niva === 1 ? rnd(6, 7) : niva === 2 ? pick([10, 12, 15, 20]) : pick([50, 100]);
    const head = ['Nummer'].concat([1, 2, 3, 4].map(String)).concat([String(N)]);
    const row = ['Tal'].concat([1, 2, 3, 4].map((n) => sv(f(n)))).concat(['?']);
    return {
      sig: k + '_' + m + '_' + N, kind: 'n' + niva,
      task: numTask(f(N), `Talföljden fortsätter på samma sätt. Vilket är tal nummer ${N}?`, table(head, [row]),
        ['Hur mycket ökar talet för varje steg?', `Det ökar med ${k} varje gång. Tal nummer n = ${k} · n ${m >= 0 ? '+ ' + m : '− ' + Math.abs(m)}.`, `${k} · ${N} ${m >= 0 ? '+ ' + m : '− ' + Math.abs(m)} = ${f(N)}.`],
        [[f(5), 'Tog nästa tal i följden – frågan gäller tal nummer ' + N + '.'], [k * N, 'Glömde ' + (m >= 0 ? 'lägga till ' : 'dra ifrån ') + Math.abs(m) + '.'], [f(4) + k * N, 'Lade på ' + N + ' steg från tal nummer 4.'], [f(1) * N, 'Multiplicerade första talet med ' + N + ' – men talet börjar inte på 0.']]),
      steps: [S('Ökar med =', k), S(`Tal nummer ${N} =`, f(N))]
    };
  }

  // ===================================================================
  // Central Park Lab: Figurmönster
  // ===================================================================
  function figSvg(a, b, nList) {
    // figur n = en rad med b·n rutor plus a rutor ovanpå (torn)
    let x = 10, body = '';
    nList.forEach((n) => {
      const cols = b * n, s = 12;
      for (let i = 0; i < cols; i++) body += `<rect x="${x + i * s}" y="${60}" width="${s - 1}" height="${s - 1}" fill="#38bdf8" rx="2"/>`;
      for (let j = 0; j < a; j++) body += `<rect x="${x}" y="${60 - (j + 1) * s}" width="${s - 1}" height="${s - 1}" fill="#fbbf24" rx="2"/>`;
      body += T(x + cols * s / 2, 92, 'Figur ' + n, '#cbd5e1', 11);
      x += cols * s + 26;
    });
    return svg(x, 100, body, Math.min(560, x * 1.3));
  }
  function buildFigurmonster(niva) {
    const a = rnd(1, 3), b = niva === 1 ? rnd(1, 2) : rnd(2, 3);
    const f = (n) => a + b * n;
    const pic = figSvg(a, b, [1, 2, 3]);
    if (niva === 3) {
      const n = rnd(8, 15), tot = f(n);
      return {
        sig: 'r' + a + b + n, kind: 'bak',
        task: numTask(n, `Vilken figur har ${tot} rutor?`, pic,
          [`Hur många rutor tillkommer för varje ny figur? Och hur många rutor är "extra" (gula)?`, `Figur n har ${b} · n + ${a} rutor. ${tot} − ${a} = ${tot - a}.`, `${tot - a} / ${b} = ${n}. Figur ${n}.`],
          [[tot - a, 'Glömde dela med ' + b + '.'], [Math.round(tot / b), 'Glömde dra bort de ' + a + ' gula rutorna först.']]),
        steps: [S(`${tot} − ${a} =`, tot - a), S(`Figur nummer`, n)]
      };
    }
    const n = niva === 1 ? 4 : pick([10, 20]);
    return {
      sig: 'f' + a + b + n, kind: 'fram' + niva,
      task: numTask(f(n), `Mönstret fortsätter. Hur många rutor har figur ${n}?`, pic,
        ['Räkna rutorna i figur 1, 2 och 3. Hur många tillkommer varje gång?', `Det tillkommer ${b} blå rutor per figur. De ${a} gula är alltid kvar. Figur n = ${b} · n + ${a}.`, `${b} · ${n} + ${a} = ${f(n)}.`],
        [[b * n, 'Glömde de gula rutorna.'], [f(3) + b, niva === 1 ? '' : 'Räknade ut figur 4, inte figur ' + n + '.'], [f(1) * n, 'Multiplicerade hela figur 1 – men de gula rutorna finns bara en gång.']]),
      steps: [S('Nya rutor per figur =', b), S(`Figur ${n} =`, f(n))]
    };
  }

  // ===================================================================
  // Central Park Lab: Tvåstegsekvationer
  // ===================================================================
  function buildTvasteg(niva) {
    const x = niva === 1 ? rnd(2, 9) : rnd(3, 15), a = niva === 1 ? rnd(2, 4) : rnd(3, 9), b = rnd(1, niva === 1 ? 9 : 30);
    const minus = niva === 3 && pick([0, 1]);
    const c = minus ? a * x - b : a * x + b;
    if (minus && c <= 0) return buildTvasteg(niva);
    const eq = `${a}x ${minus ? '−' : '+'} ${b} = ${c}`;
    const mid = a * x;
    return {
      sig: eq, kind: 'e' + niva + (minus ? 'm' : 'p'),
      task: numTask(x, `Lös ekvationen: ${eq}. Vad är x?`, big(eq),
        [`Ta bort det som står ensamt först: ${minus ? 'lägg till ' + b : 'dra bort ' + b} på båda sidor.`, `${a}x = ${c} ${minus ? '+' : '−'} ${b} = ${mid}.`, `x = ${mid} / ${a} = ${x}. Pröva: ${a} · ${x} ${minus ? '−' : '+'} ${b} = ${c} ✔`],
        [[minus ? (c - b) / a : (c + b) / a, minus ? 'Drog bort ' + b + ' – det ska läggas till på båda sidor.' : 'Lade till ' + b + ' – det ska dras bort på båda sidor.'], [mid, 'Glömde dela med ' + a + '.'], [c / a - b, 'Delade först och drog bort sedan – ta bort det ensamma talet först.']]),
      steps: [S(`${a}x =`, mid), S('x =', x)],
      model: model('stapelmodell', { parts: Array.from({ length: a }, () => ({ value: x, label: 'x' })).concat(minus ? [] : [{ value: Math.max(b, x / 2), label: String(b), shade: true }]), totalLabel: minus ? `${c} (+ ${b} = ${mid})` : String(c) })
    };
  }

  // ===================================================================
  // Central Park Lab: Pröva lösningen
  // ===================================================================
  function buildProva(niva) {
    const x = rnd(2, 12), a = rnd(2, 6), b = rnd(1, 20), c = a * x + b;
    const eq = `${a}x + ${b} = ${c}`;
    if (niva === 1) {
      const test = pick([x, x + 1, x - 1, x + 2]);
      const ok = test === x;
      return {
        sig: eq + test, kind: 'ja',
        task: choiceTask(ok ? 'Ja' : 'Nej', `Är x = ${test} en lösning till ${eq}? Pröva!`, big(eq), ['Ja', 'Nej'],
          [`Byt ut x mot ${test} och räkna vänstra sidan.`, `${a} · ${test} + ${b} = ${a * test + b}.`, `${a * test + b} ${ok ? '=' : '≠'} ${c}, så svaret är ${ok ? 'Ja' : 'Nej'}.`],
          { [ok ? 'Nej' : 'Ja']: `Räkna ${a} · ${test} + ${b} och jämför med ${c}.` }),
        steps: [S(`${a} · ${test} + ${b} =`, a * test + b)]
      };
    }
    if (niva === 2) {
      const opts = shuffle([x, x + 1, x + 2, Math.max(0, x - 2), c - b].filter((v, i, arr) => arr.indexOf(v) === i)).slice(0, 4);
      if (!opts.includes(x)) opts[0] = x;
      return {
        sig: 'v' + eq, kind: 'val',
        task: choiceTask(String(x), `Vilket värde på x gör att ${eq} stämmer?`, big(eq), shuffle(opts.map(String)),
          ['Pröva varje svar: sätt in det i stället för x.', `Börja med ${opts[0]}: ${a} · ${opts[0]} + ${b} = ${a * opts[0] + b}.`, `x = ${x}: ${a} · ${x} + ${b} = ${c} ✔`],
          { [String(c - b)]: `${c - b} är ${a}x – dela också med ${a}.` }),
        steps: [S(`${a} · ${x} + ${b} =`, c)]
      };
    }
    const wrong = pick([0, 1]), claim = wrong ? pick([x + 1, x - 1, (c + b) / a].filter((v) => Number.isInteger(v) && v !== x && v > 0)) || x + 1 : x;
    const who = pick(['Miles', 'Gwen', 'Ned', 'MJ']);
    return {
      sig: 'c' + eq + claim, kind: 'pastaende',
      task: choiceTask(claim === x ? 'Ja, det stämmer' : 'Nej, det stämmer inte', `${who} löste ${eq} och fick x = ${claim}. Stämmer det? Pröva genom att sätta in svaret.`, big(eq), ['Ja, det stämmer', 'Nej, det stämmer inte'],
        [`Sätt in x = ${claim}.`, `${a} · ${claim} + ${b} = ${a * claim + b}.`, `${a * claim + b} ${claim === x ? '=' : '≠'} ${c}. ${claim === x ? 'Det stämmer!' : 'Rätt lösning är x = ' + x + '.'}`],
        { 'Ja, det stämmer': `Sätt in ${claim} och räkna – blir det verkligen ${c}?`, 'Nej, det stämmer inte': `Sätt in ${claim} och räkna – ${a} · ${claim} + ${b} = ?` }),
      steps: [S(`${a} · ${claim} + ${b} =`, a * claim + b)]
    };
  }

  // ===================================================================
  // Central Park Lab: Följa en algoritm
  // ===================================================================
  function buildAlgoritm(niva) {
    const start = rnd(2, 12);
    let v = start; const lines = [`1. Starta med talet <b>${start}</b>.`];
    const ops = [];
    const add = (txt, fn) => { ops.push(txt); lines.push(`${lines.length + 1}. ${txt}`); v = fn(v); };
    if (niva === 1) {
      const p = pick([2, 3]); add(`Multiplicera med ${p}.`, (t) => t * p);
      const q = rnd(1, 9); add(`Addera ${q}.`, (t) => t + q);
    } else if (niva === 2) {
      const q = rnd(3, 9); add(`Addera ${q}.`, (t) => t + q);
      add('Om talet är jämnt: dela med 2. Annars: lägg till 1.', (t) => t % 2 === 0 ? t / 2 : t + 1);
      const p = pick([3, 4, 5]); add(`Multiplicera med ${p}.`, (t) => t * p);
    } else {
      const r = pick([3, 4]); const q = rnd(2, 5);
      add(`Upprepa ${r} gånger: addera ${q}.`, (t) => t + r * q);
      add('Om talet är större än 20: dra ifrån 10.', (t) => t > 20 ? t - 10 : t);
      add('Dubbla talet.', (t) => t * 2);
    }
    lines.push(`${lines.length + 1}. Skriv ut talet.`);
    return {
      sig: lines.join('|'), kind: 'a' + niva,
      task: numTask(v, 'Följ algoritmen steg för steg. Vilket tal skrivs ut?', `<div class="text-left font-math text-sm bg-slate-950/60 rounded-xl p-3 space-y-0.5 max-w-sm mx-auto">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`,
        ['Gör ett steg i taget och skriv ner talet efter varje steg.', 'Läs villkoren noga: "om … annars" betyder att bara den ena delen görs.', `Talet som skrivs ut är ${v}.`],
        []),
      steps: [S('Talet som skrivs ut =', v)]
    };
  }

  // ===================================================================
  // Brooklyn Bridge: Blandad form
  // ===================================================================
  function buildBlandad(niva) {
    const den = pick([2, 3, 4, 5, 6, 8]), whole = rnd(1, niva === 3 ? 6 : 3), num = rnd(1, den - 1), imp = whole * den + num;
    if (niva === 1) {
      const H = (w) => `${w} ${w === 1 ? 'hel' : 'hela'}`;
      const right = `${H(whole)} och ${num}/${den}`;
      const pics = Array.from({ length: whole }, () => model('cirkelbrak', { num: den, den })).concat([model('cirkelbrak', { num, den })]);
      const choices = shuffle([right, `${H(whole + 1)} och ${num}/${den}`, `${H(whole)} och ${den - num}/${den}`, `${H(imp)}`, `${H(whole)} och ${num}/${den + 1}`].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4));
      return {
        sig: 'p' + whole + num + den, kind: 'bild',
        task: choiceTask(right, 'Hur mycket pizza är det? Skriv det som hela pizzor och en bråkdel.', `<div class="flex flex-wrap justify-center gap-1">${pics.map((p) => `<div style="width:110px">${p}</div>`).join('')}</div>`, choices,
          ['Räkna först de pizzor som är helt färgade.', `${whole} hela pizzor. Den sista pizzan är delad i ${den} bitar och ${num} är färgade.`, `${right} = ${whole} ${num}/${den}.`],
          { [`${H(whole)} och ${den - num}/${den}`]: 'Räknade de ofärgade bitarna.', [H(imp)]: 'Räknade alla bitar som hela pizzor.' }),
        steps: [S('Antal hela =', whole), S('Färgade bitar i sista =', num)]
      };
    }
    if (niva === 2) {
      const askWhole = pick([0, 1]);
      return {
        sig: 'b' + imp + den + askWhole, kind: askWhole ? 'hela' : 'rest',
        task: numTask(askWhole ? whole : num, askWhole ? `${imp}/${den} i blandad form. Hur många hela blir det?` : `${imp}/${den} = ${whole} och ?/${den}. Vilken täljare saknas?`, big(`${imp}/${den}`),
          [`Varje hel är ${den}/${den}. Hur många gånger får ${den} plats i ${imp}?`, `${whole} · ${den} = ${whole * den}. Det blir ${imp - whole * den} kvar.`, `${imp}/${den} = ${whole} ${num}/${den}.`],
          askWhole ? [[imp - den, 'Drog bara bort en hel.'], [whole + 1, 'Det får inte plats ' + (whole + 1) + ' hela.']] : [[whole, 'Svarade med antalet hela.'], [den - num, 'Räknade det som fattas till nästa hel.']]),
        steps: askWhole ? [S(`Hela: ${imp} / ${den} =`, whole)] : [S(`Hela: ${imp} / ${den} =`, whole), S('Rest (täljare) =', num)],
        model: model('braktallinje', { den, max: whole + 1, mark: imp })
      };
    }
    return {
      sig: 't' + whole + num + den, kind: 'tillbaka',
      task: numTask(imp, `Skriv ${whole} ${num}/${den} i bråkform: ${whole} ${num}/${den} = ?/${den}`, big(`${whole} ${num}/${den} = ?/${den}`),
        [`Varje hel är ${den}/${den}.`, `${whole} hela = ${whole} · ${den} = ${whole * den} ${den}-delar. Lägg till ${num}.`, `${whole * den} + ${num} = ${imp}. Svar: ${imp}/${den}.`],
        [[whole + num, 'Lade ihop heltalet och täljaren.'], [whole * den, 'Glömde lägga till ' + num + '.'], [whole * num + den, 'Multiplicerade fel tal.']]),
      steps: [S(`${whole} · ${den} =`, whole * den), S(`+ ${num} =`, imp)]
    };
  }

  const HB = (a, b) => `<p>${a}</p><p class="mt-2">${b}</p>`;
  K.district({ id: 'level1', skills: [
    { skillId: 'tal_egyptiska', name: 'Egyptiska siffror', lgrCategory: 'Taluppfattning', generate: fresh(buildEgyptiska), handbookHtml: HB('Egyptierna hade <b>inget positionssystem</b> och ingen nolla. Varje symbol har alltid samma värde: streck = 1, båge = 10, rep = 100, lotus = 1000.', 'Man lägger ihop symbolerna: 2 bågar och 3 streck = 23.') }
  ] });
  K.district({ id: 'd2_midtown', skills: [
    { skillId: 'as_uppskatta', name: 'Uppskatta antal, längd och mängd', lgrCategory: 'Taluppfattning', generate: fresh(buildUppskatta), handbookHtml: HB('Jämför med något du känner: en dörr ≈ 2 m, en linjal = 30 cm, 1 liter mjölk ≈ 1 kg.', 'Vid antal: avrunda till hela tiotal och räkna i huvudet. 31 · 19 ≈ 30 · 20 = 600.') }
  ] });
  K.district({ id: 'level3', skills: [
    { skillId: 'alg_tal_n', name: 'Tal nummer n i en talföljd', lgrCategory: 'Algebra', generate: fresh(buildTalN), handbookHtml: HB('Se hur mycket talföljden ökar för varje steg. Det är talet som står framför n.', '3, 5, 7, 9 … ökar med 2 → tal nummer n = 2 · n + 1. Tal nummer 10 = 21.') },
    { skillId: 'alg_figurmonster', name: 'Figurmönster', lgrCategory: 'Algebra', generate: fresh(buildFigurmonster), handbookHtml: HB('Räkna vad som tillkommer för varje figur, och vad som alltid finns kvar.', 'Figur n = 2 · n + 1 → figur 10 har 21 rutor.') },
    { skillId: 'alg_tvasteg', name: 'Tvåstegsekvationer', lgrCategory: 'Algebra', generate: fresh(buildTvasteg), handbookHtml: HB('Ta bort det ensamma talet först, sedan dela.', '3x + 4 = 19 → 3x = 15 → x = 5. Pröva: 3 · 5 + 4 = 19 ✔') },
    { skillId: 'alg_prova', name: 'Pröva lösningen', lgrCategory: 'Algebra', generate: fresh(buildProva), handbookHtml: HB('Sätt in svaret i stället för x och räkna. Blir båda sidor lika är det rätt.', 'Är x = 4 en lösning till 2x + 3 = 11? 2 · 4 + 3 = 11 ✔') },
    { skillId: 'prog_algoritm', name: 'Följa en algoritm', lgrCategory: 'Algebra', generate: fresh(buildAlgoritm), handbookHtml: HB('En algoritm är en exakt instruktion i steg. Gör ett steg i taget, i ordning.', '"Om … annars": bara en av delarna görs. "Upprepa 3 gånger": gör samma sak tre gånger.') }
  ] });
  K.district({ id: 'd5_brooklyn', skills: [
    { skillId: 'br_blandad', name: 'Blandad form', lgrCategory: 'Taluppfattning', generate: fresh(buildBlandad), handbookHtml: HB('Blandad form = hela + en bråkdel: 2 1/4 betyder 2 hela och 1/4.', '9/4 = 2 1/4, eftersom 2 hela = 8/4 och 1/4 blir kvar.') }
  ] });
})();
