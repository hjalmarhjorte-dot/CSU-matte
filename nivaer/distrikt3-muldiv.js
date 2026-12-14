/* Operation Rädda Spider-Man – Distrikt 3 Chinatown: multiplikation och division (Säsong 1). */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, fmt, big, numTask, choiceTask, fresh, hl } = K;
  const tablesFor = (niva) => niva === 1 ? [2, 5, 10, 3] : niva === 2 ? [3, 4, 6, 2, 5] : [6, 7, 8, 9];

  // ===================================================================
  // 1. Multiplikationstabellen
  // ===================================================================
  function buildTabell(niva) {
    const a = pick(tablesFor(niva)), b = rnd(2, 10);
    const type = niva === 1 ? 'prod' : pick(['prod', 'prod', 'faktor']);
    const p = a * b;
    if (type === 'faktor') {
      return {
        sig: 'f' + a + b, kind: 'faktor',
        task: numTask(b, `Drakdansarna i Chinatown står i ${a} lika långa rader. Totalt är de ${p}. Hur många står i varje rad? ${a} · ? = ${p}`, big(`${a} · ? = ${p}`),
          [`Vilket tal gånger ${a} blir ${p}? Du kan också räkna ${p} / ${a}.`, `Räkna ${a}:ans tabell: ${Array.from({ length: Math.min(b + 1, 10) }, (_, i) => a * (i + 1)).join(', ')} …`, `${a} · ${b} = ${p}, alltså är ? = ${b}.`],
          [[p - a, `Subtraherade ${a} i stället för att dividera.`], [p, 'Skrev produkten i stället för den saknade faktorn.'], [b + 1, 'Räknade ett steg för långt i tabellen.'], [b - 1, 'Räknade ett steg för kort i tabellen.']]),
        model: model('stapelmodell', { parts: Array.from({ length: a }, () => ({ value: 1, label: '?' })), equal: true, totalLabel: `${a} lika rader = ${p} totalt` }),
        steps: [S(`Räkna ${a}:ans tabell tills du når ${p}. Hur många steg?`, b)]
      };
    }
    // Strategi efter talen: dubbla, hoppräkna, halvera-dubbla eller femknepet
    let strat, hint2, sol, steps;
    if (a === 2) { strat = 'dubbla'; hint2 = `2 · ${b} är samma sak som att dubbla ${b}.`; sol = `${b} + ${b} = ${p}`; steps = [S(`${b} + ${b} =`, p)]; }
    else if (b <= 4 || (a <= 5 && b <= 5)) { const list = Array.from({ length: a }, (_, i) => b * (i + 1)); strat = 'hopp'; hint2 = `Räkna ${a} hopp om ${b}: ${list.slice(0, -1).join(', ')}, …`; sol = `${list.join(', ')}. ${a} · ${b} = ${p}`; steps = [S(`Hoppräkna med ${b}: ${list.slice(0, -1).join(', ')}, … nästa =`, p)]; }
    else if (a % 2 === 0) { strat = 'halv'; hint2 = `Använd en lättare tabell: räkna ${a / 2} · ${b} och dubbla svaret.`; sol = `${a / 2} · ${b} = ${a / 2 * b}, dubbla: ${p}`; steps = [S(`${a / 2} · ${b} =`, a / 2 * b), S(`Dubbla: ${a / 2 * b} · 2 =`, p)]; }
    else if (b >= 6) { strat = 'fem'; hint2 = `Femknepet: ${b} = 5 + ${b - 5}. Räkna ${a} · 5 och ${a} · ${b - 5}, lägg ihop.`; sol = `${a} · 5 = ${a * 5}, ${a} · ${b - 5} = ${a * (b - 5)}. ${a * 5} + ${a * (b - 5)} = ${p}`; steps = [S(`${a} · 5 =`, a * 5), S(`${a} · ${b - 5} =`, a * (b - 5)), S(`${a * 5} + ${a * (b - 5)} =`, p)]; }
    else { strat = 'byt'; hint2 = `Byt plats på talen: ${b} · ${a} är lika mycket. Räkna ${a} hopp om ${b}.`; sol = `${b} · ${a} = ${p}`; steps = [S(`${b} · ${a} =`, p)]; }
    return {
      sig: 'p' + a + b, kind: 'prod',
      task: numTask(p, `En lyktkedja har ${b} lyktor. Hur många lyktor finns på ${a} kedjor? ${a} · ${b} = ?`, big(`${a} · ${b} = ?`),
        [`${a} · ${b} betyder ${a} grupper med ${b} i varje.`, hint2, `${sol}.`],
        [[a + b, 'Adderade i stället för att multiplicera.'], [p - a, 'Räknade en grupp för lite.'], [p + a, 'Räknade en grupp för mycket.'], [p - b, 'Räknade en grupp för lite.'], [p + b, 'Räknade en grupp för mycket.']]),
      model: model('rutnat', { w: b, h: a, caption: `${a} rader med ${b} i varje rad` }),
      steps
    };
  }

  // ===================================================================
  // 2. Division (omvänd multiplikation, rest på nivå 3)
  // ===================================================================
  function buildDivision(niva) {
    const d = pick(tablesFor(niva)), q = rnd(2, 10);
    const r = niva === 3 && Math.random() < 0.5 ? rnd(1, d - 1) : 0;
    const n = d * q + r;
    if (r) {
      return {
        sig: 'r' + n + d, kind: 'rest',
        task: numTask(r, `${n} dumplings delas lika mellan ${d} tallrikar. Varje tallrik får ${q}. Hur många dumplings blir över (resten)?`, big(`${n} / ${d} = ${q} rest ?`),
          [`Hur många dumplings går åt när varje tallrik får ${q}?`, `${d} · ${q} = ${d * q} dumplings går åt.`, `${n} − ${d * q} = ${r}. Resten är ${r}.`],
          [[q, 'Svarade med kvoten (hur många per tallrik) i stället för resten.'], [d * q, 'Svarade med hur många som går åt.']]),
        model: model('stapelmodell', { parts: Array.from({ length: d }, () => ({ value: q, label: String(q) })).concat([{ value: Math.max(r, q / 2), label: '?', shade: true }]), unknown: d, totalLabel: 'Totalt ' + n }),
        steps: [S(`${d} · ${q} =`, d * q), S(`${n} − ${d * q} =`, r)]
      };
    }
    return {
      sig: 'd' + n + d, kind: 'div',
      task: numTask(q, `${n} dumplings delas lika mellan ${d} tallrikar. Hur många får varje tallrik? ${n} / ${d} = ?`, big(`${n} / ${d} = ?`),
        [`Division är omvänd multiplikation: vilket tal gånger ${d} blir ${n}?`, `Räkna ${d}:ans tabell: ${Array.from({ length: q }, (_, i) => d * (i + 1)).join(', ')}.`, `${d} · ${q} = ${n}, alltså är ${n} / ${d} = ${q}.`],
        [[n - d, `Subtraherade ${d} i stället för att dividera.`], [n * d, 'Multiplicerade i stället för att dividera.'], [q + 1, 'Räknade ett steg för långt i tabellen.'], [q - 1, 'Räknade ett steg för kort.']]),
      model: model('stapelmodell', { parts: Array.from({ length: d }, () => ({ value: 1, label: '?' })), equal: true, totalLabel: `${n} delat i ${d} lika delar` }),
      steps: [S(`? · ${d} = ${n}. Hur många ${d}:or går det på ${n}?`, q)]
    };
  }

  // ===================================================================
  // 3. Huvudräkning: gånger 10/100, dela upp, dubbla/halvera
  // ===================================================================
  function buildHuvud(niva) {
    const type = pick(niva === 1 ? ['tio', 'tio', 'dela'] : niva === 2 ? ['tio', 'dela', 'dela'] : ['dela', 'tiodiv', 'dela']);
    if (type === 'tio') {
      const a = rnd(3, niva === 1 ? 99 : 999), m = pick(niva === 1 ? [10, 100] : [10, 100, 1000]);
      const ans = a * m, z = String(m).length - 1;
      return {
        sig: 't' + a + m, kind: 'tio',
        task: numTask(ans, `En butik i Chinatown säljer ${m}-pack med lyktor. Hur många lyktor är ${a} sådana pack? ${a} · ${m} = ?`, big(`${a} · ${m} = ?`),
          [`När man multiplicerar med ${m} flyttas varje siffra ${z} steg åt vänster.`, `Varje siffra blir värd ${m} gånger mer. Skriv ${z} nolla${z > 1 ? 'or' : ''} efter ${a}.`, `${a} · ${m} = ${fmt(ans)}.`],
          [[a * m / 10, 'Lade till en nolla för lite.'], [a * m * 10, 'Lade till en nolla för mycket.'], [a + m, 'Adderade i stället för att multiplicera.']]),
        model: model('positionstavla', { rows: [String(a), String(ans)], op: '→' }),
        steps: [S(`Hur många nollor har ${m}?`, z), S(`${a} · ${m} =`, ans)]
      };
    }
    if (type === 'tiodiv') {
      const q = rnd(3, 99), m = pick([10, 100]);
      const n = q * m;
      return {
        sig: 'v' + n + m, kind: 'tiodiv',
        task: numTask(q, `${fmt(n)} kr delas lika mellan ${m} personer. Hur mycket får var och en? ${fmt(n)} / ${m} = ?`, big(`${fmt(n)} / ${m} = ?`),
          [`När man dividerar med ${m} flyttas varje siffra åt höger.`, `${fmt(n)} / ${m}: ta bort ${String(m).length - 1} nolla${m > 10 ? 'or' : ''} från slutet.`, `${fmt(n)} / ${m} = ${q}.`],
          [[q * 10, 'Tog bort en nolla för lite.'], [n * m, 'Multiplicerade i stället för att dividera.']], 'kr'),
        steps: [S(`${fmt(n)} / ${m} =`, q)]
      };
    }
    const m = pick(niva === 1 ? [2, 3, 4, 5] : niva === 2 ? [3, 4, 6, 7] : [6, 7, 8, 9]);
    const a = niva === 3 ? rnd(110, 499) : rnd(12, 49);
    const parts = niva === 3 ? [Math.floor(a / 100) * 100, Math.floor((a % 100) / 10) * 10, a % 10].filter((x) => x > 0) : [a - (a % 10), a % 10].filter((x) => x > 0);
    const ans = a * m;
    const noCarry = parts.length === 2 ? Number(String(Math.floor(a / 10) * m) + String((a % 10) * m % 10)) : NaN;
    return {
      sig: 'u' + a + m, kind: 'dela',
      task: numTask(ans, `Varje drakdräkt har ${a} fjäll. Hur många fjäll har ${m} dräkter? ${a} · ${m} = ?`, big(`${a} · ${m} = ?`),
        [`Dela upp ${a} i ${parts.length === 2 ? 'tiotal och ental' : 'hundratal, tiotal och ental'}. Multiplicera varje del för sig.`, `${a} = ${parts.join(' + ')}. Räkna ${parts.map((x) => x + ' · ' + m).join(' och ')}.`, `${parts.map((x) => x * m).join(' + ')} = ${ans}.`],
        [[parts[0] * m + (parts[1] || 0), 'Multiplicerade bara tiotalen (eller hundratalen) – entalen ska också multipliceras.'], [noCarry, 'Skrev delsvaren efter varandra i stället för att lägga ihop dem.'], [a + m, 'Adderade i stället för att multiplicera.']]),
      model: model('areamodell', { a, b: m, split: parts, hideProducts: true }),
      steps: parts.map((x) => S(`${x} · ${m} =`, x * m)).concat([S(`${parts.map((x) => x * m).join(' + ')} =`, ans)])
    };
  }

  // ===================================================================
  // 4. Skriftlig multiplikation
  // ===================================================================
  function buildSkrMult(niva) {
    if (niva === 3 && Math.random() < 0.5) {
      const a = rnd(21, 89), b = rnd(12, 39);
      const bo = b % 10, bt = b - bo, ans = a * b;
      return {
        sig: 'x' + a + b, kind: 'tvasiffr',
        task: numTask(ans, `Ställ upp och räkna: ${a} · ${b}`, big(`${a} · ${b} = ?`),
          [`Dela upp ${b} i ${bt} och ${bo}. Räkna två delprodukter och lägg ihop dem.`, `${a} · ${bo} = ${a * bo} och ${a} · ${bt} = ${a * bt}.`, `${a * bo} + ${a * bt} = ${fmt(ans)}.`],
          [[a * bo + a * (bt / 10), 'Glömde att det är tiotal – andra delprodukten ska ha en nolla på slutet.'], [a * bo, 'Räknade bara med entalen.'], [a * bt, 'Räknade bara med tiotalen.']]),
        model: model('areamodell', { a: b, b: a, split: [bt, bo].filter(Boolean), hideProducts: true }),
        steps: [S(`${a} · ${bo} =`, a * bo), S(`${a} · ${bt} =`, a * bt), S(`${a * bo} + ${a * bt} =`, ans)]
      };
    }
    const len = niva === 1 ? 2 : 3;
    let a, m, carries;
    do {
      a = rnd(Math.pow(10, len - 1) + 1, Math.pow(10, len) - 1); m = rnd(3, 9);
      const D = String(a).split('').reverse().map(Number); let c = 0; carries = 0;
      D.forEach((d) => { const p = d * m + c; c = Math.floor(p / 10); if (c) carries++; });
    } while (carries < 1);
    const ans = a * m, D = String(a).split('').reverse().map(Number);
    const steps = []; let c = 0;
    let noCarry = 0, mult = 1;
    D.forEach((d, i) => {
      const p = d * m + c;
      steps.push(S(`${K.PLACE[i][0].toUpperCase() + K.PLACE[i].slice(1)}: ${d} · ${m}${c ? ' + ' + c + ' (minnessiffra)' : ''} =`, p));
      noCarry += ((d * m) % 10) * mult; mult *= 10;
      c = Math.floor(p / 10);
    });
    steps.push(S('Svaret =', ans));
    const parts = D.map((d, i) => d * Math.pow(10, i)).filter((x) => x > 0).reverse();
    return {
      sig: 'm' + a + m, kind: 'ensiffr',
      task: numTask(ans, `Ställ upp och räkna: ${a} · ${m}`, big(`${a} · ${m} = ?`),
        ['Börja med entalen. Multiplicera varje siffra med ' + m + '. Blir det 10 eller mer: skriv entalet och spara tiotalet som minnessiffra.', 'Minnessiffran läggs till EFTER att du multiplicerat nästa siffra.', `Svaret är ${fmt(ans)}.`],
        [[noCarry, 'Glömde minnessiffrorna.'], [a + m, 'Adderade i stället för att multiplicera.']]),
      model: model('areamodell', { a, b: m, split: parts, hideProducts: true }),
      steps
    };
  }

  // ===================================================================
  // 5. Kort division
  // ===================================================================
  function buildKortDiv(niva) {
    const d = pick(niva === 1 ? [2, 3, 4, 5] : niva === 2 ? [3, 4, 6, 7] : [6, 7, 8, 9]);
    const withRest = niva === 3 && Math.random() < 0.4;
    let q, n;
    do { q = rnd(niva === 1 ? 12 : 21, niva === 1 ? 49 : 199); n = q * d + (withRest ? rnd(1, d - 1) : 0); } while (n > 999 || String(n).length < 3 && niva > 1);
    const r = n - q * d;
    const ND = String(n).split('').map(Number);
    const steps = []; let rem = 0;
    ND.forEach((x, i) => {
      const cur = rem * 10 + x; const qq = Math.floor(cur / d); rem = cur - qq * d;
      if (i === 0 && qq === 0) { return; }
      steps.push(S(`${cur} / ${d} = hur många hela gånger?`, qq));
    });
    if (withRest) steps.push(S('Resten =', r));
    else steps.push(S('Svaret =', q));
    const ans = withRest ? `${q} rest ${r}` : q;
    return {
      sig: 'k' + n + d, kind: withRest ? 'kortrest' : 'kort',
      task: withRest
        ? numTask(r, `${n} turister ska åka i båtar med plats för ${d}. Alla båtar fylls utom den sista. Räkna ${n} / ${d} med kort division. Hur många blir över i den sista båten (resten)?`, big(`${n} / ${d} = ${q} rest ?`),
          ['Dela siffra för siffra från vänster. Det som blir över flyttas till nästa siffra.', `${n} / ${d} = ${q}, och ${q} · ${d} = ${q * d}.`, `${n} − ${q * d} = ${r}. Resten är ${r}.`],
          [[q, 'Svarade med kvoten i stället för resten.']])
        : numTask(q, `Kort division: ${n} / ${d} = ?`, big(`${n} / ${d} = ?`),
          ['Dela siffra för siffra från vänster. Det som blir över skrivs som en liten siffra framför nästa siffra.', `Börja med ${String(n)[0]}${Number(String(n)[0]) < d ? String(n)[1] : ''}: hur många ${d}:or går det på det?`, `${n} / ${d} = ${q}. Kontroll: ${q} · ${d} = ${n}.`],
          [[Number(ND.map((x) => Math.floor(x / d)).join('')), 'Delade varje siffra för sig och glömde att flytta resten till nästa siffra.'], [n * d, 'Multiplicerade i stället för att dividera.']]),
      model: model('stapelmodell', { parts: Array.from({ length: d }, () => ({ value: 1, label: '?' })), equal: true, totalLabel: `${n} delat i ${d} lika delar` }),
      steps
    };
  }

  // ===================================================================
  // 6. Textuppgifter: gånger, delat med och rest
  // ===================================================================
  function buildText(niva) {
    const type = pick(niva === 1 ? ['mult', 'div'] : ['mult', 'div', 'upp', 'ner']);
    const d = pick(tablesFor(niva));
    if (type === 'mult') {
      const b = niva === 3 ? rnd(12, 45) : rnd(3, 10);
      const ans = d * b;
      return {
        sig: 'm' + d + b, kind: 'tmult',
        task: numTask(ans, `En dumpling kostar ${b} kr. Hur mycket kostar ${d} dumplings?`, '',
          ['Lika många kronor flera gånger – vilket räknesätt passar?', `Det är ${d} grupper med ${b} kr i varje: ${d} · ${b}.`, `${d} · ${b} = ${ans} kr.`],
          [[d + b, 'Adderade i stället för att multiplicera.']], 'kr'),
        steps: [S('Vilket räknesätt? (skriv gånger eller delat)', 'gånger'), S(`${d} · ${b} =`, ans)]
      };
    }
    if (type === 'div') {
      const q = niva === 3 ? rnd(11, 25) : rnd(3, 10), n = d * q;
      return {
        sig: 'd' + n + d, kind: 'tdiv',
        task: numTask(q, `${n} lyktor ska hängas upp lika på ${d} gator. Hur många lyktor blir det på varje gata?`, '',
          ['Något delas lika – vilket räknesätt passar?', `${n} delas i ${d} lika delar: ${n} / ${d}.`, `${n} / ${d} = ${q} lyktor.`],
          [[n - d, 'Subtraherade i stället för att dividera.'], [n * d, 'Multiplicerade i stället för att dividera.']]),
        steps: [S('Vilket räknesätt? (skriv gånger eller delat)', 'delat'), S(`${n} / ${d} =`, q)]
      };
    }
    const q = rnd(3, 9), r = rnd(1, d - 1), n = d * q + r;
    if (type === 'upp') {
      return {
        sig: 'u' + n + d, kind: 'tupp',
        task: numTask(q + 1, `${n} elever ska åka taxi i Chinatown. Det får plats ${d} i varje taxi. Hur många taxibilar behövs för att alla ska komma med?`, '',
          [`Räkna ${n} / ${d}. Tänk sedan: kan några elever lämnas kvar?`, `${n} / ${d} = ${q} rest ${r}. ${q} taxibilar blir fulla, men ${r} elev${r > 1 ? 'er' : ''} är kvar.`, `De som är kvar behöver en taxi till: ${q} + 1 = ${q + 1} taxibilar.`],
          [[q, `Glömde de ${r} som blev över – de behöver också en taxi.`], [r, 'Svarade med resten.']]),
        steps: [S(`${n} / ${d} = ? (hela gånger)`, q), S('Hur många blir över?', r), S('Taxibilar som behövs =', q + 1)]
      };
    }
    return {
      sig: 'n' + n + d, kind: 'tner',
      task: numTask(q, `Du har ${n} kr. En drakmask kostar ${d} kr. Hur många masker kan du köpa?`, '',
        [`Räkna ${n} / ${d}. Kan man köpa en halv mask?`, `${n} / ${d} = ${q} rest ${r}. Du har ${r} kr kvar – det räcker inte till en mask till.`, `Du kan köpa ${q} masker.`],
        [[q + 1, `Avrundade uppåt – de ${r} kr som blir över räcker inte till en mask till.`], [r, 'Svarade med resten.']]),
      steps: [S(`${n} / ${d} = ? (hela gånger)`, q), S('Pengar kvar =', r), S('Masker du kan köpa =', q)]
    };
  }

  K.district({
    id: 'd3_chinatown', order: 3, districtName: 'Chinatown', lgrTopic: 'Multiplikation & division', accentColor: 0xef4444,
    storyIntro: 'Doc Ock har gömt sin tredje generator under Chinatowns lyktor. Generatorns koder bygger på gånger och delat med – och nyårsfesten kan inte börja förrän lyktorna lyser igen!',
    storyOutro: 'Lyktorna tänds, drakdansen börjar och generatorn under Chinatown slocknar. Ännu en sköld är borta! Spåret leder till labbet under Central Park.',
    clues: [
      { id: 'c3c_1', title: 'Peters lapp: Tabelltrick', pos: { x: -16, z: -10 }, text: '4:ans tabell = dubbla 2:ans. 8:ans = dubbla 4:ans. 9 · 7 = 10 · 7 − 7 = 63.' },
      { id: 'c3c_2', title: 'Peters lapp: Dela upp', pos: { x: 16, z: -8 }, text: '23 · 4 = 20 · 4 + 3 · 4 = 80 + 12 = 92. Rita en rektangel och dela den i två delar.' },
      { id: 'c3c_3', title: 'Peters lapp: Division', pos: { x: -15, z: 14 }, text: 'Division är omvänd multiplikation: 56 / 7 = ? betyder ? · 7 = 56. Svaret är 8.' },
      { id: 'c3c_4', title: 'Peters lapp: Resten', pos: { x: 16, z: 14 }, text: '29 / 4 = 7 rest 1. Behöver alla åka med? Då krävs 8 bilar. Hur många hela lag? Då är svaret 7.' }
    ],
    skills: [
      { skillId: 'md_tabeller', name: 'Multiplikationstabellerna', lgrCategory: 'Taluppfattning', generate: fresh(buildTabell), handbookHtml: '<p>' + hl('4 · 6') + ' betyder 4 grupper med 6 i varje = <b>24</b>.</p><p class="mt-2"><b>Trick:</b> 4:ans tabell = dubbla 2:ans. 8:ans = dubbla 4:ans. 9 · 7 = 10 · 7 − 7.</p><p class="mt-2">Ordningen spelar ingen roll: 3 · 8 = 8 · 3.</p>' },
      { skillId: 'md_division', name: 'Division och rest', lgrCategory: 'Taluppfattning', generate: fresh(buildDivision), handbookHtml: '<p>Division är <b>omvänd multiplikation</b>: 56 / 7 = ? ⇔ ? · 7 = 56 → <b>8</b>.</p><p class="mt-2"><b>Rest:</b> 23 / 4 = 5 rest ' + hl('3') + ' (4 · 5 = 20, 23 − 20 = 3).</p>' },
      { skillId: 'md_huvud', name: 'Huvudräkning: gånger och delat med', lgrCategory: 'Taluppfattning', generate: fresh(buildHuvud), handbookHtml: '<p><b>· 10, · 100:</b> siffrorna flyttas åt vänster – 34 · 100 = 3 400.</p><p class="mt-2"><b>Dela upp:</b> 23 · 4 = ' + hl('20 · 4') + ' + ' + hl('3 · 4', '#34d399') + ' = 80 + 12 = 92.</p>' },
      { skillId: 'md_skriftlig_mult', name: 'Skriftlig multiplikation', lgrCategory: 'Taluppfattning', generate: fresh(buildSkrMult), handbookHtml: '<p>Börja med entalen och multiplicera varje siffra. Blir det 10 eller mer: skriv entalet och spara tiotalet som <b>minnessiffra</b>.</p><p class="mt-2">Lägg till minnessiffran <i>efter</i> att du multiplicerat nästa siffra.</p><p class="mt-2">Två siffror: 47 · 23 = 47 · 3 + 47 · 20.</p>' },
      { skillId: 'md_kort_division', name: 'Kort division', lgrCategory: 'Taluppfattning', generate: fresh(buildKortDiv), handbookHtml: '<p>Dela <b>siffra för siffra från vänster</b>.</p><p class="mt-2">456 / 3: 4 / 3 = 1, rest 1 → 15 / 3 = 5 → 6 / 3 = 2. Svar <b>152</b>.</p><p class="mt-2">Resten skrivs som en liten siffra framför nästa siffra.</p>' },
      { skillId: 'md_text', name: 'Textuppgifter: gånger, delat och rest', lgrCategory: 'Problemlösning', generate: fresh(buildText), handbookHtml: '<p><b>Gånger (·):</b> lika många flera gånger.</p><p class="mt-2"><b>Delat med (/):</b> dela lika, hur många grupper.</p><p class="mt-2"><b>Resten:</b> fundera på vad den betyder. Måste alla med? Avrunda uppåt. Hela saker? Avrunda nedåt.</p>' }
    ]
  });
})();
