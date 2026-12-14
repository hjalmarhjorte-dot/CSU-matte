/* Operation Rädda Spider-Man – Distrikt 2 Midtown: addition och subtraktion (Säsong 1).
   Huvudräkning, talkompisar, skriftliga metoder, överslag, rimlighet och val av räknesätt. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, fmt, big, PLACE, numTask, choiceTask, fresh, hl } = K;
  const digits = (n) => String(n).split('').reverse().map(Number);

  // ===================================================================
  // 1. Talkompisar (10, 100, 1000)
  // ===================================================================
  function buildKompis(niva) {
    const base = niva === 1 ? pick([10, 10, 100]) : niva === 2 ? pick([100, 100, 1000]) : pick([1000, 1000, 100]);
    let a;
    if (base === 10) a = rnd(1, 9);
    else if (base === 100) a = niva === 1 ? 10 * rnd(1, 9) : rnd(11, 89);
    else a = niva === 2 ? 50 * rnd(1, 19) : rnd(101, 899);
    const ans = base - a;
    const wrongTens = base === 100 ? (10 - Math.floor(a / 10)) * 10 + (10 - (a % 10)) : NaN;
    return {
      sig: 'k' + base + a, kind: 'k' + base,
      task: numTask(ans, `Spindelnätet behöver ${base} trådar. ${a} är redan spunna. Hur många trådar fattas? ${a} + ? = ${base}`, big(`${a} + ? = ${base}`),
        [`Vilket tal ska läggas till ${a} för att det ska bli exakt ${base}?`, base === 10 ? `Räkna uppåt från ${a} till 10 på fingrarna eller tallinjen.` : `Gå först upp till närmaste jämna ${base === 100 ? 'tiotal' : 'hundratal'}, sedan till ${base}.`, `${a} + ${ans} = ${base}. Talkompisen till ${a} är ${ans}.`],
        [[base, `Svarade ${base} – det ska vara det som fattas upp till ${base}.`], [base + a, 'Adderade i stället för att räkna ut det som fattas.'], [wrongTens, 'Räknade tiokompisar för både tiotal och ental – då blir det 10 för mycket.']]),
      model: model('stapelmodell', { parts: [{ value: a, label: String(a) }, { value: Math.max(ans, base / 8), label: '?', shade: true }], unknown: 1, totalLabel: 'Totalt ' + base }),
      steps: base === 10 ? [S(`${a} + ? = 10. Det som fattas =`, ans)] : (() => { const step = base === 100 ? 10 : 100; const up = Math.ceil(a / step) * step; return up === a ? [S(`Från ${a} upp till ${base} =`, ans)] : [S(`Från ${a} upp till ${up} =`, up - a), S(`Från ${up} upp till ${base} =`, base - up), S(`${up - a} + ${base - up} =`, ans)]; })()
    };
  }

  // ===================================================================
  // 2. Huvudräkning addition (dela upp / hoppa på tallinjen)
  // ===================================================================
  function buildHuvudAdd(niva) {
    let a, b;
    if (niva === 1) { a = rnd(12, 69); b = rnd(11, 29); }
    else if (niva === 2) { do { a = rnd(25, 89); b = rnd(16, 79); } while ((a % 10) + (b % 10) < 10); }
    else { a = rnd(120, 680); b = rnd(110, 290); }
    const ans = a + b;
    const bt = b - (b % 10), bo = b % 10;
    const noCarry = Number(String(Math.floor(a / 10) + Math.floor(b / 10)) + String(((a % 10) + (b % 10)) % 10));
    return {
      sig: 'a' + a + b, kind: 'hadd',
      task: numTask(ans, `En taxi i Midtown kör ${a} km på förmiddagen och ${b} km på eftermiddagen. Hur långt kör den totalt?`, big(`${a} + ${b} = ?`),
        ['Dela upp det andra talet i tiotal och ental. Lägg till en del i taget.', `${b} = ${bt} + ${bo}. Börja med ${a} + ${bt}.`, `${a} + ${bt} = ${a + bt}. Sedan ${a + bt} + ${bo} = ${ans}.`],
        [[noCarry, 'Glömde att entalen tillsammans blev mer än 10 – ett tiotal ska föras över.'], [ans - 10, 'Tappade bort ett tiotal när entalen gick över 10.'], [a - b, 'Subtraherade i stället för att addera.']], 'km'),
      model: model('tallinje', { min: a - (a % 10), max: ans - (ans % 10) + 10, jumps: [{ from: a, to: a + bt, label: '+' + bt }].concat(bo ? [{ from: a + bt, to: ans, label: '+' + bo }] : []), marks: [{ value: a }, { value: ans, label: '?', color: '#34d399' }] }),
      steps: [S(`${a} + ${bt} =`, a + bt)].concat(bo ? [S(`${a + bt} + ${bo} =`, ans)] : [])
    };
  }

  // ===================================================================
  // 3. Huvudräkning subtraktion (ta bort i delar eller räkna upp)
  // ===================================================================
  function buildHuvudSub(niva) {
    const type = niva === 3 && Math.random() < 0.5 ? 'upp' : 'ner';
    if (type === 'upp') {
      const b = rnd(195, 795), a = b + rnd(4, 19);
      const ans = a - b, up = Math.ceil(b / 100) * 100;
      return {
        sig: 'u' + a + b, kind: 'hupp',
        task: numTask(ans, `Biljetten till Empire State kostar ${a} kr. Du har ${b} kr. Hur mycket fattas?`, big(`${a} − ${b} = ?`),
          ['Talen ligger nära varandra. Räkna uppåt från det mindre talet i stället för att ta bort.', `Från ${b} upp till ${up} är det ${up - b}. Från ${up} upp till ${a} är det ${a - up}.`, `${up - b} + ${a - up} = ${ans} kr.`],
          [[a + b, 'Adderade i stället för att räkna ut skillnaden.'], [ans + 10, 'Räknade fel med ett tiotal.']], 'kr'),
        model: model('tallinje', { min: b - 2, max: a + 2, step: 1, labelEvery: 5, jumps: [{ from: b, to: up, label: '+' + (up - b) }, { from: up, to: a, label: '+' + (a - up) }], marks: [{ value: b }, { value: a, color: '#38bdf8' }] }),
        steps: [S(`Från ${b} upp till ${up}:`, up - b), S(`Från ${up} upp till ${a}:`, a - up), S(`${up - b} + ${a - up} =`, ans)]
      };
    }
    let a, b;
    if (niva === 1) { a = rnd(30, 99); b = rnd(11, a - 10); }
    else if (niva === 2) { do { a = rnd(42, 99); b = rnd(13, a - 8); } while ((a % 10) >= (b % 10)); }
    else { a = rnd(300, 900); b = rnd(120, a - 50); }
    const ans = a - b, bt = b - (b % 10), bo = b % 10;
    const smallFromBig = Number(String(Math.floor(a / 10) - Math.floor(b / 10)) + String(Math.abs((a % 10) - (b % 10))));
    return {
      sig: 'n' + a + b, kind: 'hner',
      task: numTask(ans, `Spider-Man har ${a} nätpatroner. Han använder ${b} under natten. Hur många har han kvar?`, big(`${a} − ${b} = ?`),
        ['Dela upp talet som ska bort i tiotal och ental. Ta bort en del i taget.', `${b} = ${bt} + ${bo}. Börja med ${a} − ${bt}.`, `${a} − ${bt} = ${a - bt}. Sedan ${a - bt} − ${bo} = ${ans}.`],
        [[smallFromBig, 'Tog det minsta entalet från det största ("vände på" entalen) – man måste växla.'], [a + b, 'Adderade i stället för att subtrahera.'], [ans + 10, 'Glömde att ta bort ett tiotal vid växlingen.']]),
      model: model('tallinje', { min: ans - (ans % 10), max: a - (a % 10) + 10, jumps: [{ from: a, to: a - bt, label: '−' + bt }].concat(bo ? [{ from: a - bt, to: ans, label: '−' + bo }] : []), marks: [{ value: a }, { value: ans, label: '?', color: '#34d399' }] }),
      steps: [S(`${a} − ${bt} =`, a - bt)].concat(bo ? [S(`${a - bt} − ${bo} =`, ans)] : [])
    };
  }

  // ===================================================================
  // 4. Skriftlig addition (uppställning med minnessiffror)
  // ===================================================================
  function buildSkrAdd(niva) {
    const len = niva === 1 ? 3 : niva === 2 ? 4 : 5;
    let a, b, carries;
    do {
      a = rnd(Math.pow(10, len - 1), Math.pow(10, len) - 1); b = rnd(Math.pow(10, len - 2), Math.pow(10, len) - 1);
      const A = digits(a), B = digits(b); let c = 0; carries = 0;
      for (let i = 0; i < len; i++) { const s = (A[i] || 0) + (B[i] || 0) + c; c = s >= 10 ? 1 : 0; carries += c; }
    } while (carries < (niva === 1 ? 1 : 2));
    const ans = a + b, A = digits(a), B = digits(b);
    let noCarry = 0, mult = 1; for (let i = 0; i < len; i++) { noCarry += (((A[i] || 0) + (B[i] || 0)) % 10) * mult; mult *= 10; }
    const steps = []; let c = 0;
    for (let i = 0; i < len; i++) {
      const s = (A[i] || 0) + (B[i] || 0) + c;
      steps.push(S(`${K.PLACE[i][0].toUpperCase() + K.PLACE[i].slice(1)}: ${A[i] || 0} + ${B[i] || 0}${c ? ' + 1 (minnessiffra)' : ''} =`, s));
      c = s >= 10 ? 1 : 0;
    }
    steps.push(S('Svaret =', ans));
    return {
      sig: 's' + a + b, kind: 'sadd',
      task: numTask(ans, `Ställ upp och räkna: ${fmt(a)} + ${fmt(b)}`, model('uppstallning', { a, b, op: '+', result: '?' }),
        ['Ställ talen under varandra så att entalen står under entalen. Börja räkna längst till höger.', 'Blir det 10 eller mer i en kolumn: skriv entalssiffran och lägg minnessiffran (1) ovanför nästa kolumn.', `Svaret är ${fmt(ans)}.`],
        [[noCarry, 'Glömde minnessiffrorna – när en kolumn blir 10 eller mer ska 1 föras över till nästa kolumn.'], [a - b, 'Subtraherade i stället för att addera.']]),
      model: model('uppstallning', { a, b, op: '+', marks: true, result: '?', caption: 'Gula ettor = minnessiffror' }),
      steps
    };
  }

  // ===================================================================
  // 5. Skriftlig subtraktion med växling
  // ===================================================================
  function buildSkrSub(niva) {
    const len = niva === 1 ? 3 : niva === 2 ? 4 : 4;
    let a, b, borrows;
    do {
      a = rnd(Math.pow(10, len - 1) * 2, Math.pow(10, len) - 1);
      if (niva === 3 && Math.random() < 0.6) { const s = String(a).split(''); s[1] = '0'; if (len > 3 && Math.random() < 0.5) s[2] = '0'; a = Number(s.join('')); }
      b = rnd(Math.pow(10, len - 2), a - 1);
      const A = digits(a), B = digits(b); let c = 0; borrows = 0;
      for (let i = 0; i < len; i++) { let v = (A[i] || 0) - c; c = 0; if (v < (B[i] || 0)) { c = 1; borrows++; } }
    } while (borrows < (niva === 1 ? 1 : 2));
    const ans = a - b, A = digits(a), B = digits(b);
    let sfb = 0, mult = 1; for (let i = 0; i < len; i++) { sfb += Math.abs((A[i] || 0) - (B[i] || 0)) * mult; mult *= 10; }
    let noReduce = 0; mult = 1; for (let i = 0; i < len; i++) { let v = (A[i] || 0); if (v < (B[i] || 0)) v += 10; noReduce += (v - (B[i] || 0)) * mult; mult *= 10; }
    const steps = []; let c = 0;
    for (let i = 0; i < len; i++) {
      let v = (A[i] || 0) - c; const lent = c === 1; c = 0; let borrowed = false;
      if (v < (B[i] || 0)) { v += 10; c = 1; borrowed = true; }
      if ((B[i] || 0) === 0 && !borrowed && !lent && i === len - 1) { steps.push(S(`${K.PLACE[i][0].toUpperCase() + K.PLACE[i].slice(1)}: ${v} − 0 =`, v)); continue; }
      steps.push(S(`${K.PLACE[i][0].toUpperCase() + K.PLACE[i].slice(1)}: ${v}${borrowed ? ' (efter växling)' : lent ? ' (har lånat ut 1)' : ''} − ${B[i] || 0} =`, v - (B[i] || 0)));
    }
    steps.push(S('Svaret =', ans));
    return {
      sig: 'u' + a + b, kind: 'ssub',
      task: numTask(ans, `Ställ upp och räkna: ${fmt(a)} − ${fmt(b)}`, model('uppstallning', { a, b, op: '−', result: '?' }),
        ['Börja längst till höger. Är den övre siffran mindre än den undre måste du växla: låna 1 från kolumnen till vänster.', 'Ett lånat tiotal blir 10 ental. Siffran du lånade från blir 1 mindre. Är den 0 måste du låna ännu längre till vänster.', `Svaret är ${fmt(ans)}. Kontroll: ${fmt(ans)} + ${fmt(b)} = ${fmt(a)}.`],
        [[sfb, 'Tog den mindre siffran från den större i varje kolumn – när den övre siffran är mindre måste man växla.'], [noReduce, 'Växlade men glömde att minska siffran man lånade från.'], [a + b, 'Adderade i stället för att subtrahera.']]),
      model: model('uppstallning', { a, b, op: '−', marks: true, result: '?', caption: 'Gula siffror = nya värden efter växling' }),
      steps
    };
  }

  // ===================================================================
  // 6. Överslag
  // ===================================================================
  function buildOverslag(niva) {
    const op = niva === 1 ? '+' : pick(['+', '−']);
    const unit = niva === 3 ? pick([100, 1000]) : niva === 2 ? 100 : 10;
    const r = (x) => Math.round(x / unit) * unit;
    let a, b;
    do {
      a = rnd(unit * 2, unit * 9) + rnd(1, unit - 1); b = rnd(unit, unit * 8) + rnd(1, unit - 1);
      if (op === '−' && b > a) [a, b] = [b, a];
    } while (a === b || r(a) === r(b) && op === '−' || (a % unit) < unit * 0.1 || (b % unit) < unit * 0.1 || Math.abs((op === '+' ? r(a) + r(b) : r(a) - r(b)) - (op === '+' ? a + b : a - b)) > unit * 0.6);
    const est = op === '+' ? r(a) + r(b) : r(a) - r(b);
    const opts = new Set([est]);
    [est + unit, est - unit, est * 10, Math.round(est / 10)].forEach((x) => { if (x > 0 && opts.size < 4) opts.add(x); });
    while (opts.size < 4) opts.add(est + unit * rnd(2, 3));
    const name = { 10: 'tiotal', 100: 'hundratal', 1000: 'tusental' }[unit];
    const ch = shuffle([...opts]).map(fmt);
    const map = { [fmt(est * 10)]: 'Fick med en nolla för mycket – kontrollera storleken.', [fmt(Math.round(est / 10))]: 'Tappade bort en nolla – kontrollera storleken.' };
    return {
      sig: 'o' + a + op + b, kind: 'overslag' + op,
      task: choiceTask(fmt(est), `Gör ett överslag. Ungefär hur mycket är ${fmt(a)} ${op} ${fmt(b)}? Avrunda talen till närmaste ${name} först.`, big(`${fmt(a)} ${op} ${fmt(b)} ≈ ?`), ch,
        [`Avrunda båda talen till närmaste ${name}. Räkna sedan med de avrundade talen i huvudet.`, `${fmt(a)} ≈ ${fmt(r(a))} och ${fmt(b)} ≈ ${fmt(r(b))}.`, `${fmt(r(a))} ${op} ${fmt(r(b))} = ${fmt(est)}. Svaret är ungefär ${fmt(est)}.`], map),
      steps: [S(`${fmt(a)} avrundat ≈`, r(a)), S(`${fmt(b)} avrundat ≈`, r(b)), S(`${fmt(r(a))} ${op} ${fmt(r(b))} =`, est)]
    };
  }

  // ===================================================================
  // 7. Rimlighet
  // ===================================================================
  function buildRimlig(niva) {
    const op = pick(niva === 1 ? ['+'] : ['+', '−']);
    const lo = niva === 1 ? 100 : niva === 2 ? 200 : 1000, hi = niva === 1 ? 499 : niva === 2 ? 899 : 8999;
    let a = rnd(lo, hi), b = rnd(lo, hi);
    if (op === '−' && b > a) [a, b] = [b, a];
    if (op === '−' && a - b < lo / 2) a += lo;
    const right = op === '+' ? a + b : a - b;
    const unit = niva === 3 ? 1000 : 100;
    const wrongs = [right + unit, right - unit, right * 10, op === '+' ? a - b : a + b].filter((x) => x > 0 && Math.abs(x - right) >= unit);
    const isRight = Math.random() < 0.4;
    const shown = isRight ? right : pick(wrongs);
    const r = (x) => Math.round(x / unit) * unit;
    const est = op === '+' ? r(a) + r(b) : r(a) - r(b);
    const name = pick(['Miles', 'Gwen', 'Peter', 'MJ', 'Ned']);
    const ans = isRight ? 'Rimligt' : 'Inte rimligt';
    return {
      sig: 'r' + a + op + b + shown, kind: 'rimlig',
      task: choiceTask(ans, `${name} räknade ${fmt(a)} ${op} ${fmt(b)} och fick svaret ${fmt(shown)}. Är svaret rimligt? Gör ett överslag.`, big(`${fmt(a)} ${op} ${fmt(b)} = ${fmt(shown)} ?`), ['Rimligt', 'Inte rimligt'],
        ['Du behöver inte räkna exakt. Avrunda talen och räkna i huvudet – hamnar svaret nära?', `${fmt(a)} ≈ ${fmt(r(a))} och ${fmt(b)} ≈ ${fmt(r(b))}. Överslag: ${fmt(r(a))} ${op} ${fmt(r(b))} = ${fmt(est)}.`, isRight ? `${fmt(shown)} ligger nära ${fmt(est)}. Svaret är rimligt.` : `${fmt(shown)} ligger långt från ${fmt(est)}. Svaret är inte rimligt. (Rätt svar är ${fmt(right)}.)`],
        isRight ? { 'Inte rimligt': 'Svaret var rätt – jämför med överslaget innan du bestämmer dig.' } : { 'Rimligt': 'Godkände ett svar som ligger långt från överslaget.' }),
      steps: [S('Överslag: ungefär', est), S(`Ligger ${fmt(shown)} nära ${fmt(est)}? (ja/nej)`, isRight ? 'ja' : 'nej')]
    };
  }

  // ===================================================================
  // 8. Textuppgifter: välja räknesätt
  // ===================================================================
  const STORIES = [
    { op: '+', k: 'tillsammans', f: (a, b) => `Spider-Man räddar ${a} personer på måndagen och ${b} personer på tisdagen. Hur många räddar han tillsammans?` },
    { op: '+', k: 'fick', f: (a, b) => `Gwen har ${a} kr. Hon får ${b} kr till av sin pappa. Hur många kronor har hon nu?` },
    { op: '−', k: 'kvar', f: (a, b) => `Ett hotell i Midtown har ${a} rum. ${b} rum är upptagna. Hur många rum är lediga?` },
    { op: '−', k: 'fler', f: (a, b) => `Empire State har ${a} trappsteg till en utsiktsplats och Chrysler Building har ${b}. Hur många fler trappsteg har Empire State?` },
    { op: '−', k: 'fattas', f: (a, b) => `Miles vill köpa skor för ${a} kr. Han har ${b} kr. Hur mycket fattas?` }
  ];
  function buildText(niva) {
    const st = pick(STORIES);
    const lo = niva === 1 ? 12 : niva === 2 ? 120 : 1200, hi = niva === 1 ? 95 : niva === 2 ? 950 : 9500;
    let a = rnd(lo, hi), b = rnd(lo, hi);
    if (st.op === '−' && b >= a) [a, b] = [b + 1, a];
    if (a === b) a += 7;
    const ans = st.op === '+' ? a + b : a - b;
    return {
      sig: 't' + st.k + a + b, kind: 'text',
      task: numTask(ans, st.f(fmt(a), fmt(b)), '',
        ['Läs frågan noga. Ska något läggas ihop (+), eller ska du ta bort / jämföra (−)?', st.op === '+' ? `Två mängder läggs ihop: ${fmt(a)} + ${fmt(b)}.` : (st.k === 'fler' || st.k === 'fattas' ? `Du jämför två tal – skillnaden räknas med minus: ${fmt(a)} − ${fmt(b)}.` : `Något tas bort: ${fmt(a)} − ${fmt(b)}.`), `${fmt(a)} ${st.op} ${fmt(b)} = ${fmt(ans)}.`],
        [[st.op === '+' ? Math.abs(a - b) : a + b, st.op === '+' ? 'Valde minus – här ska mängderna läggas ihop.' : 'Valde plus – här ska du ta bort eller räkna ut skillnaden.']]),
      model: st.op === '+' ? model('stapelmodell', { parts: [{ value: a, label: fmt(a) }, { value: b, label: fmt(b) }], total: '?' }) : model('stapelmodell', { parts: [{ value: b, label: fmt(b) }, { value: a - b, label: '?' }], unknown: 1, totalLabel: 'Totalt ' + fmt(a) }),
      steps: [S('Vilket räknesätt? (+ eller −)', st.op === '+' ? '+' : '-'), S(`${fmt(a)} ${st.op} ${fmt(b)} =`, ans)]
    };
  }

  const L = window.SPIDER_LEVELS;
  K.district({
    id: 'd2_midtown', order: 2, districtName: 'Midtown', lgrTopic: 'Addition & subtraktion', accentColor: 0x22c55e,
    storyIntro: 'Doc Ocks andra generator har hackat Midtowns biljettautomater, taxametrar och reklamskyltar. Allt räknar fel! Skanna Peters lappar om huvudräkning och uppställning, och knäck generatorns plus- och minuskoder.',
    storyOutro: 'Automaterna räknar rätt igen och Midtowns generator slocknar. Ännu en sköld runt Spider-Mans bur har fallit! Nästa spår leder till Chinatown.',
    clues: [
      { id: 'c2m_1', title: 'Peters lapp: Talkompisar', pos: { x: -16, z: -10 }, text: 'Talkompisar till 10: 1+9, 2+8, 3+7, 4+6, 5+5. Till 100: 30+70, 45+55. Gå först till närmaste tiotal, sedan till 100.' },
      { id: 'c2m_2', title: 'Peters lapp: Dela upp', pos: { x: 16, z: -8 }, text: '47 + 38: lägg till 30 först (77), sedan 8 (85). 83 − 26: ta bort 20 (63), sedan 6 (57).' },
      { id: 'c2m_3', title: 'Peters lapp: Uppställning', pos: { x: -15, z: 14 }, text: 'Ental under ental! Börja till höger. Blir det 10 eller mer: skriv entalet och lägg en minnessiffra ovanför nästa kolumn. Vid minus: växla 1 tiotal till 10 ental.' },
      { id: 'c2m_4', title: 'Peters lapp: Överslag', pos: { x: 16, z: 14 }, text: 'Innan du räknar: avrunda och räkna ungefär. 389 + 512 ≈ 400 + 500 = 900. Blir ditt svar långt ifrån – räkna igen!' }
    ],
    skills: [
      { skillId: 'as_talkompisar', name: 'Talkompisar (10, 100, 1000)', lgrCategory: 'Taluppfattning', generate: fresh(buildKompis), handbookHtml: '<p><b>Talkompisar</b> blir tillsammans ett jämnt tal.</p><p class="mt-2">Till 10: 3 + ' + hl('7') + '. Till 100: 64 + ' + hl('36') + ' (64 → 70 är 6, 70 → 100 är 30).</p><p class="mt-2">Till 1000: 350 + ' + hl('650') + '.</p>' },
      { skillId: 'as_huvud_add', name: 'Huvudräkning: addition', lgrCategory: 'Taluppfattning', generate: fresh(buildHuvudAdd), handbookHtml: '<p><b>Dela upp</b> det andra talet: 47 + 38 = 47 + ' + hl('30') + ' + ' + hl('8', '#34d399') + '.</p><p class="mt-2">47 + 30 = 77. 77 + 8 = <b>85</b>.</p><p class="mt-2">Tänk på tallinjen: hoppa tiotalen först, sedan entalen.</p>' },
      { skillId: 'as_huvud_sub', name: 'Huvudräkning: subtraktion', lgrCategory: 'Taluppfattning', generate: fresh(buildHuvudSub), handbookHtml: '<p><b>Ta bort i delar:</b> 83 − 26 = 83 − ' + hl('20') + ' − ' + hl('6', '#34d399') + ' = 63 − 6 = <b>57</b>.</p><p class="mt-2"><b>Räkna uppåt</b> när talen ligger nära: 503 − 497: från 497 till 500 är 3, till 503 är 3 till → <b>6</b>.</p>' },
      { skillId: 'as_skriftlig_add', name: 'Skriftlig addition (uppställning)', lgrCategory: 'Taluppfattning', generate: fresh(buildSkrAdd), handbookHtml: '<p>Ställ talen under varandra – <b>ental under ental</b>. Börja till höger.</p><p class="mt-2">7 + 8 = 15: skriv ' + hl('5') + ' och lägg en <b>minnessiffra 1</b> ovanför tiotalen.</p>' },
      { skillId: 'as_skriftlig_sub', name: 'Skriftlig subtraktion med växling', lgrCategory: 'Taluppfattning', generate: fresh(buildSkrSub), handbookHtml: '<p>Börja till höger. Är den övre siffran <b>mindre</b> än den undre: <b>växla</b>.</p><p class="mt-2">Låna 1 tiotal från kolumnen till vänster. Det blir 10 ental. Siffran du lånade från blir 1 mindre.</p><p class="mt-2">Kontrollera med plus: svaret + det du tog bort = det du började med.</p>' },
      { skillId: 'as_overslag', name: 'Överslagsräkning', lgrCategory: 'Taluppfattning', generate: fresh(buildOverslag), handbookHtml: '<p><b>Överslag</b> = räkna ungefär med avrundade tal.</p><p class="mt-2">389 + 512 ≈ 400 + 500 = <b>900</b>.</p><p class="mt-2">Gör alltid ett överslag först – då ser du om ditt exakta svar är rimligt.</p>' },
      { skillId: 'as_rimlighet', name: 'Är svaret rimligt?', lgrCategory: 'Taluppfattning', generate: fresh(buildRimlig), handbookHtml: '<p>Ett svar är <b>rimligt</b> om det ligger nära överslaget.</p><p class="mt-2">487 + 296 = 683? Överslag: 500 + 300 = 800. 683 är för långt ifrån → <b>inte rimligt</b> (rätt: 783).</p>' },
      { skillId: 'as_textuppgifter', name: 'Textuppgifter: plus eller minus?', lgrCategory: 'Problemlösning', generate: fresh(buildText), handbookHtml: '<p><b>Plus (+):</b> tillsammans, totalt, får till, ökar.</p><p class="mt-2"><b>Minus (−):</b> kvar, tar bort, hur många fler, skillnad, hur mycket fattas.</p><p class="mt-2">Rita en stapel: vet du båda delarna → plus. Vet du helheten och en del → minus.</p>' }
    ]
  });
})();
