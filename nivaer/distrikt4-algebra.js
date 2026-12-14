/* Operation Rädda Spider-Man – Distrikt 4 Central Park Lab: fler delmoment i algebra och programmering (Säsong 1).
   Läggs till i det befintliga distriktet level3. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, big, numTask, choiceTask, fresh, hl } = K;
  const code = (lines, title) => `<div class="text-left mx-auto max-w-sm">${title ? `<div class="text-[11px] text-cyan-300 font-bold mb-1">${title}</div>` : ''}<div class="font-mono bg-slate-950 border border-cyan-400/40 rounded-xl px-3 py-2 text-cyan-100 text-sm leading-7">${lines.map((l, i) => `<div><span class="text-slate-500 select-none mr-2">${i + 1}</span>${l}</div>`).join('')}</div></div>`;
  const kw = (t) => `<span style="color:#f472b6;font-weight:700">${t}</span>`;

  // ===================================================================
  // 1. Obekant tal (ruta eller bokstav)
  // ===================================================================
  function buildOkant(niva) {
    const sym = niva === 1 ? '□' : pick(['□', 'x', 'a', 'n']);
    const type = pick(niva === 1 ? ['plus', 'minus1'] : niva === 2 ? ['plus', 'minus2', 'ganger'] : ['minus2', 'ganger', 'delat', 'minus1']);
    let eq, ans, inv, rules, mdl;
    if (type === 'plus') { const a = rnd(5, niva === 1 ? 20 : 60), x = rnd(3, niva === 1 ? 20 : 80); eq = `${sym} + ${a} = ${x + a}`; ans = x; inv = [`${x + a} − ${a} =`, x]; rules = [[x + 2 * a, 'Adderade i stället för att ta bort.'], [x + a, 'Skrev summan – det är talet som saknas som efterfrågas.']]; mdl = model('stapelmodell', { parts: [{ value: x, label: sym }, { value: a, label: String(a) }], unknown: 0, totalLabel: 'Totalt ' + (x + a) }); }
    else if (type === 'minus1') { const x = rnd(15, niva === 1 ? 40 : 90), d = rnd(3, x - 5); eq = `${x} − ${sym} = ${x - d}`; ans = d; inv = [`${x} − ${x - d} =`, d]; rules = [[2 * x - d, 'Adderade – talet som tas bort är skillnaden mellan talen.']]; mdl = model('stapelmodell', { parts: [{ value: x - d, label: String(x - d) }, { value: d, label: sym }], unknown: 1, totalLabel: 'Totalt ' + x }); }
    else if (type === 'minus2') { const x = rnd(20, 99), a = rnd(4, x - 6); eq = `${sym} − ${a} = ${x - a}`; ans = x; inv = [`${x - a} + ${a} =`, x]; rules = [[x - 2 * a, 'Subtraherade igen – gör det omvända: addera.']]; mdl = model('stapelmodell', { parts: [{ value: x - a, label: String(x - a) }, { value: a, label: String(a) }], totalLabel: sym + ' = ?' }); }
    else if (type === 'ganger') { const a = rnd(3, 9), x = rnd(3, 12); eq = `${a} · ${sym} = ${a * x}`; ans = x; inv = [`${a * x} / ${a} =`, x]; rules = [[a * x - a, 'Subtraherade i stället för att dividera.'], [a * a * x, 'Multiplicerade igen – gör det omvända: dividera.']]; mdl = model('stapelmodell', { parts: Array.from({ length: a }, () => ({ value: 1, label: sym })), equal: true, totalLabel: 'Totalt ' + a * x }); }
    else { const a = rnd(2, 9), q = rnd(3, 12); eq = `${sym} / ${a} = ${q}`; ans = a * q; inv = [`${q} · ${a} =`, a * q]; rules = [[q, 'Skrev kvoten.'], [Math.round(q / a * 100) / 100, 'Dividerade igen – gör det omvända: multiplicera.']]; mdl = model('stapelmodell', { parts: Array.from({ length: a }, () => ({ value: 1, label: String(q) })), equal: true, totalLabel: sym + ' = ?' }); }
    const what = sym === '□' ? 'rutan' : sym;
    return {
      sig: type + eq, kind: type,
      task: numTask(ans, `Labbets dörrlås visar en likhet där ett tal saknas. Vilket tal är ${what}? ${eq}`, big(eq, 'text-cyan-300'),
        [`Likhetstecknet betyder att båda sidor är lika mycket värda. Vilket tal gör likheten sann?`, `Använd det omvända räknesättet: ${{ plus: 'plus → minus', minus1: 'det som tas bort = skillnaden', minus2: 'minus → plus', ganger: 'gånger → delat med', delat: 'delat med → gånger' }[type]}.`, `${inv[0]} ${inv[1]}. ${what[0].toUpperCase() + what.slice(1)} = ${ans}. Kontroll: ${eq.replace(sym, String(ans))}.`],
        rules),
      model: mdl,
      steps: [S(inv[0], inv[1])]
    };
  }

  // ===================================================================
  // 2. Skriva uttryck från text
  // ===================================================================
  function buildUttryck(niva) {
    const T = [
      () => { const n = rnd(2, 6), p = rnd(10, 40); return { k: 'nxp', text: `En biobiljett kostar x kr. Popcorn kostar ${p} kr. Vilket uttryck visar priset för ${n} biljetter och ett popcorn?`, c: `${n}x + ${p}`, d: { [`${n} + x + ${p}`]: `Adderade ${n} – det är ${n} biljetter, alltså ${n} gånger x.`, [`${p}x + ${n}`]: 'Bytte plats på talen.', [`${n}x · ${p}`]: 'Multiplicerade med popcornpriset – det ska läggas till.' }, op: 'gånger' }; },
      () => { const n = rnd(3, 15); return { k: 'xmn', text: `Spider-Man har x nätpatroner. Han använder ${n}. Vilket uttryck visar hur många han har kvar?`, c: `x − ${n}`, d: { [`${n} − x`]: 'Vände på ordningen – man börjar med x och tar bort.', [`x + ${n}`]: 'Adderade – han använder patroner, de blir färre.', [`${n}x`]: 'Multiplicerade.' }, op: 'minus' }; },
      () => { const m = rnd(2, 5); return { k: 'mx', text: `Gwen är x år. Hennes pappa är ${m} gånger så gammal. Vilket uttryck visar pappans ålder?`, c: `${m}x`, d: { [`x + ${m}`]: `"${m} gånger så" betyder multiplikation.`, [`x / ${m}`]: 'Dividerade – pappan är äldre, då blir talet större.', [`${m} − x`]: 'Subtraherade.' }, op: 'gånger' }; },
      () => { const n = rnd(2, 8); return { k: 'xdn', text: `x kakor delas lika mellan ${n} barn. Vilket uttryck visar hur många kakor varje barn får?`, c: `x / ${n}`, d: { [`${n} / x`]: 'Vände på divisionen – det är kakorna (x) som delas.', [`x − ${n}`]: 'Subtraherade i stället för att dela.', [`${n}x`]: 'Multiplicerade i stället för att dela.' }, op: 'delat' }; },
      () => { const n = rnd(2, 4); return { k: 'xny', text: `Miles har x kr. Han köper ${n} serietidningar som kostar y kr styck. Vilket uttryck visar hur mycket han har kvar?`, c: `x − ${n}y`, d: { [`${n}x − y`]: 'Multiplicerade fel bokstav – det är tidningarna (y) som är flera.', [`x − y + ${n}`]: `Lade till ${n} i stället för att multiplicera priset.`, [`${n}y − x`]: 'Vände på ordningen.' }, op: 'minus' }; }
    ];
    const pool = niva === 1 ? T.slice(1, 4) : niva === 2 ? T.slice(0, 4) : T;
    const g = pick(pool)();
    const choices = shuffle([g.c].concat(Object.keys(g.d)));
    return {
      sig: g.k + g.c, kind: 'uttryck',
      task: choiceTask(g.c, g.text, '', choices,
        ['Bokstaven står för ett tal vi inte vet. Läs texten och tänk: vad händer med talet?', `Leta efter ledord: "styck" eller "gånger så" → gånger. "kvar" eller "använder" → minus. "delas lika" → delat med.`, `Rätt uttryck: ${g.c}.`],
        g.d),
      steps: [S('Vilket räknesätt behövs mest? (plus, minus, gånger eller delat)', g.op)]
    };
  }

  // ===================================================================
  // 3. Ekvationer från text
  // ===================================================================
  function buildEkvText(niva) {
    const type = pick(niva === 1 ? ['plus', 'ganger'] : niva === 2 ? ['plus', 'ganger', 'tva'] : ['tva', 'tva', 'ganger']);
    if (type === 'plus') {
      const t = rnd(20, 90) * 5, x = rnd(20, 80) * 5, s = t + x;
      return { sig: 'p' + t + x, kind: 'plus', task: numTask(x, `En tröja kostar ${t} kr. Tröjan och en keps kostar tillsammans ${s} kr. Vad kostar kepsen? Skriv ekvationen x + ${t} = ${s} och lös den.`, big(`x + ${t} = ${s}`, 'text-cyan-300'), ['Kalla det okända priset för x. Vad vet du om x och tröjan tillsammans?', `x + ${t} = ${s}. Ta bort ${t} från båda sidor.`, `x = ${s} − ${t} = ${x} kr.`], [[s + t, 'Adderade i stället för att subtrahera.']], 'kr'), steps: [S(`x = ${s} − ${t} =`, x)] };
    }
    if (type === 'ganger') {
      const n = rnd(3, 8), x = rnd(12, 45), s = n * x;
      return { sig: 'g' + n + x, kind: 'ganger', task: numTask(x, `${n} likadana biljetter till Central Park Zoo kostar tillsammans ${s} kr. Vad kostar en biljett? Skriv ekvationen ${n}x = ${s} och lös den.`, big(`${n}x = ${s}`, 'text-cyan-300'), ['Kalla priset för en biljett x. Hur skrivs "' + n + ' biljetter"?', `${n} biljetter kostar ${n} · x = ${n}x. Ekvationen är ${n}x = ${s}.`, `x = ${s} / ${n} = ${x} kr.`], [[s - n, 'Subtraherade i stället för att dividera.'], [s * n, 'Multiplicerade i stället för att dividera.']], 'kr'), model: model('stapelmodell', { parts: Array.from({ length: n }, () => ({ value: 1, label: 'x' })), equal: true, totalLabel: 'Totalt ' + s + ' kr' }), steps: [S(`x = ${s} / ${n} =`, x)] };
    }
    const n = rnd(2, 4), x = rnd(15, 60), p = rnd(5, 30), s = n * x + p;
    return { sig: 't' + n + x + p, kind: 'tva', task: numTask(x, `Peter köper ${n} böcker som kostar lika mycket och en penna för ${p} kr. Han betalar ${s} kr. Vad kostar en bok? (${n}x + ${p} = ${s})`, big(`${n}x + ${p} = ${s}`, 'text-cyan-300'), ['Ta först bort det du vet (pennan). Dela sedan med antalet böcker.', `${n}x + ${p} = ${s} → ${n}x = ${s} − ${p} = ${s - p}.`, `x = ${s - p} / ${n} = ${x} kr.`], [[s - p, 'Glömde att dela med antalet böcker.'], [Math.round((s / n - p) * 100) / 100, 'Delade först – ta bort pennans pris innan du delar.'], [(s + p) / n, 'Lade till pennan i stället för att ta bort den.']], 'kr'), model: model('stapelmodell', { parts: Array.from({ length: n }, () => ({ value: x, label: 'x' })).concat([{ value: p, label: p + ' kr', shade: true }]), totalLabel: 'Totalt ' + s + ' kr' }), steps: [S(`${s} − ${p} =`, s - p), S(`${s - p} / ${n} =`, x)] };
  }

  // ===================================================================
  // 4. Olikheter
  // ===================================================================
  function buildOlikhet(niva) {
    if (niva === 1) {
      const a = rnd(2, 6), b = rnd(2, 9), c = rnd(2, 6), d = rnd(2, 9);
      const L = a * b, R = c * d, sign = L < R ? '<' : L > R ? '>' : '=';
      const other = { '<': '>', '>': '<', '=': '<' }[sign];
      return { sig: 'j' + a + b + c + d, kind: 'jamfor', task: choiceTask(sign, `Vilket tecken ska stå i rutan? ${a} · ${b} ☐ ${c} · ${d}`, big(`${a} · ${b} ☐ ${c} · ${d}`, 'text-cyan-300'), ['<', '>', '='], ['Räkna ut båda sidorna först. Jämför sedan.', `Vänster: ${a} · ${b} = ${L}. Höger: ${c} · ${d} = ${R}.`, `${L} ${sign} ${R}, alltså ${a} · ${b} ${sign} ${c} · ${d}.`], { [other]: 'Vände på tecknet – gapet ska vara mot det större talet.' }), steps: [S(`${a} · ${b} =`, L), S(`${c} · ${d} =`, R), S('Tecken (<, > eller =)', sign)] };
    }
    if (niva === 2) {
      const a = rnd(3, 15), c = rnd(a + 4, a + 20), ans = c - a - 1;
      return { sig: 's' + a + c, kind: 'storst', task: numTask(ans, `Labbets hiss klarar att x + ${a} är mindre än ${c}. Vilket är det största heltalet x kan vara? x + ${a} < ${c}`, big(`x + ${a} < ${c}`, 'text-cyan-300'), ['Tänk först: vilket x gör att det blir exakt ' + c + '? Måste x vara större eller mindre än det?', `x + ${a} = ${c} när x = ${c - a}. Men det ska vara MINDRE än ${c}.`, `x måste vara mindre än ${c - a}. Största heltalet är ${ans}.`], [[c - a, `${c - a} + ${a} = ${c}, och det är inte mindre än ${c}.`], [c - a + 1, 'Gick åt fel håll – x ska vara mindre.']]), model: model('tallinje', { min: Math.max(0, c - a - 6), max: c - a + 3, marks: [{ value: c - a, label: '= ' + c, color: '#f472b6' }, { value: ans, label: '?', color: '#34d399' }] }), steps: [S(`x + ${a} = ${c} när x =`, c - a), S('Största heltal som är mindre =', ans)] };
    }
    const a = rnd(2, 6), c = rnd(a * 3, a * 12);
    let ans = Math.floor(c / a) + 1;
    return { sig: 'm' + a + c, kind: 'minst', task: numTask(ans, `För att öppna dörren måste ${a}x vara större än ${c}. Vilket är det minsta heltalet x kan vara? ${a}x > ${c}`, big(`${a}x > ${c}`, 'text-cyan-300'), [`Vilket x ger ungefär ${c}? Pröva runt ${c} / ${a}.`, `${a} · ${ans - 1} = ${a * (ans - 1)}${a * (ans - 1) === c ? ' – lika med, inte större' : ' – inte större än ' + c}. ${a} · ${ans} = ${a * ans}.`, `Minsta heltalet är x = ${ans}.`], [[ans - 1, `${a} · ${ans - 1} = ${a * (ans - 1)} är inte större än ${c}.`], [Math.floor(c / a), 'Glöm inte att det måste vara STÖRRE än ' + c + '.']]), steps: [S(`${a} · ${ans - 1} =`, a * (ans - 1)), S(`${a} · ${ans} =`, a * ans), S('Minsta x =', ans)] };
  }

  // ===================================================================
  // 5. Arbeta baklänges
  // ===================================================================
  function buildBaklanges(niva) {
    const nOps = niva;
    const OPS = [
      () => { const v = rnd(2, 5); return { f: (x) => x * v, inv: (y) => y / v, txt: `multiplicerar med ${v}`, sym: `· ${v}`, isym: `/ ${v}` }; },
      () => { const v = rnd(3, 15); return { f: (x) => x + v, inv: (y) => y - v, txt: `lägger till ${v}`, sym: `+ ${v}`, isym: `− ${v}` }; },
      () => { const v = rnd(2, 9); return { f: (x) => x - v, inv: (y) => y + v, txt: `tar bort ${v}`, sym: `− ${v}`, isym: `+ ${v}` }; }
    ];
    let ops, start, vals;
    for (let tries = 0; tries < 50; tries++) {
      start = rnd(2, 12);
      ops = [];
      for (let i = 0; i < nOps; i++) ops.push(pick(i === 0 ? OPS : OPS)());
      vals = [start]; ops.forEach((o) => vals.push(o.f(vals[vals.length - 1])));
      if (vals.every((v) => v > 0 && Number.isInteger(v))) break;
    }
    const end = vals[vals.length - 1];
    const sentence = ops.map((o, i) => (i === 0 ? 'Han ' : i === ops.length - 1 ? ' och sedan ' : ', sedan ') + o.txt).join('');
    const back = []; let cur = end;
    for (let i = ops.length - 1; i >= 0; i--) { const nv = ops[i].inv(cur); back.push(S(`${cur} ${ops[i].isym} =`, nv)); cur = nv; }
    const forwardWrong = ops.reduce((v, o) => o.f(v), end);
    return {
      sig: 'b' + start + ops.map((o) => o.sym).join(''), kind: 'b' + nOps,
      task: numTask(start, `Doc Ock tänker på ett tal. ${sentence}. Då får han ${end}. Vilket tal tänkte han på?`, big(`? ${ops.map((o) => o.sym).join(' ')} = ${end}`, 'text-cyan-300'),
        ['Börja i slutet och gå baklänges. Gör det omvända mot varje steg.', `Omvänt: plus blir minus, gånger blir delat med. Börja med ${end} och gör: ${ops.slice().reverse().map((o) => o.isym).join(', sedan ')}.`, `${back.map((b) => b.label + ' ' + b.answer).join('. ')}. Talet var ${start}.`],
        [[forwardWrong, 'Gjorde stegen framlänges igen i stället för baklänges.']]),
      model: model('delrad', { op: '→', items: [{ top: '?', bottom: 'start', unknown: true }].concat(ops.map((o) => ({ top: o.sym, bottom: '' }))).concat([{ top: String(end), bottom: 'slut' }]), caption: 'Gå baklänges från slutet och gör det omvända.' }),
      steps: back
    };
  }

  // ===================================================================
  // 6. Beskriva regeln i ett mönster
  // ===================================================================
  function buildRegel(niva) {
    const d = rnd(2, niva === 1 ? 4 : 6), b = rnd(niva === 1 ? 0 : 1, 5);
    const terms = [1, 2, 3, 4].map((n) => d * n + b);
    const rule = b ? `${d} · n + ${b}` : `${d} · n`;
    const wrong = new Set([`n + ${d}`, b ? `${b} · n + ${d}` : `${d} + n`, `${d} · n + ${b + d}`, b ? `${d} · n` : `n · n + ${d}`]);
    wrong.delete(rule);
    const choices = shuffle([rule].concat([...wrong].slice(0, 3)));
    const map = { [`n + ${d}`]: `Ökningen ${d} ska multipliceras med figurens nummer, inte läggas till en gång.`, [`${d} · n + ${b + d}`]: 'Räknade startvärdet från figur 1 i stället för figur 0.' };
    return {
      sig: 'r' + d + b, kind: 'regel',
      task: choiceTask(rule, `Drönaren bygger figurer av stickor. Figur 1 har ${terms[0]}, figur 2 har ${terms[1]}, figur 3 har ${terms[2]} och figur 4 har ${terms[3]} stickor. Vilken regel ger antalet stickor i figur n?`, big(terms.join(', ') + ', …', 'text-cyan-300'), choices,
        ['Hur mycket ökar antalet stickor från en figur till nästa? Det talet multipliceras med n.', `Ökningen är ${d}. Om man går ett steg bakåt från figur 1 (till "figur 0") blir det ${terms[0]} − ${d} = ${b}.`, `Regeln är ${rule}. Kontroll figur 3: ${d} · 3${b ? ' + ' + b : ''} = ${terms[2]}.`],
        map),
      model: model('tallinje', { min: 0, max: terms[3] + 2, jumps: [{ from: terms[0], to: terms[1], label: '+' + d }, { from: terms[1], to: terms[2], label: '+' + d }, { from: terms[2], to: terms[3], label: '+' + d }], marks: terms.map((v, i) => ({ value: v, label: 'f' + (i + 1) })) }),
      steps: [S('Hur mycket ökar det varje gång?', d), S(`Figur 0 (figur 1 minus ${d}) =`, b)]
    };
  }

  // ===================================================================
  // 7. Villkor (om – annars)
  // ===================================================================
  function buildVillkor(niva) {
    const lim = rnd(8, 20), add = rnd(3, 9), mul = pick([2, 3]);
    const f = (x) => (x > lim ? x * mul : x + add);
    const prog = [`${kw('OM')} talet &gt; ${lim}:`, `&nbsp;&nbsp;talet = talet · ${mul}`, `${kw('ANNARS')}:`, `&nbsp;&nbsp;talet = talet + ${add}`];
    if (niva === 1) {
      const x = pick([rnd(2, lim - 1), rnd(lim + 1, lim + 10)]), ans = f(x);
      return { sig: 'v' + x + lim + add + mul, kind: 'v1', task: numTask(ans, `Drönarens program tar emot talet ${x}. Vad blir talet efter programmet?`, code(prog, 'Program'), ['Kontrollera villkoret först: är talet större än ' + lim + '?', `${x} &gt; ${lim}? ${x > lim ? 'Ja' : 'Nej'} → ${x > lim ? 'gå in under OM' : 'gå in under ANNARS'}.`.replace(/&gt;/g, '>'), `${x > lim ? `${x} · ${mul}` : `${x} + ${add}`} = ${ans}.`], [[x > lim ? x + add : x * mul, 'Följde fel gren – kontrollera villkoret först.']]), steps: [S(`Är ${x} större än ${lim}? (ja/nej)`, x > lim ? 'ja' : 'nej'), S('Resultat =', ans)] };
    }
    const runs = niva === 2 ? 2 : 3;
    let x0, seq;
    do { x0 = rnd(2, lim + 5); seq = [x0]; for (let i = 0; i < runs; i++) seq.push(f(seq[seq.length - 1])); } while (seq[seq.length - 1] > 999 || !(seq.some((v, i) => i < runs && v > lim) && seq.some((v, i) => i < runs && v <= lim)));
    const ans = seq[runs];
    return {
      sig: 'w' + x0 + lim + add + mul + runs, kind: 'v' + runs,
      task: numTask(ans, `Drönaren kör programmet ${runs} gånger i rad. Talet som kommer ut skickas in igen. Startvärdet är ${x0}. Vad kommer ut till sist?`, code(prog, `Program (körs ${runs} gånger)`),
        ['Kör programmet en gång i taget och skriv upp talet efter varje varv.', `Varv 1: ${x0} → ${seq[1]}. Kontrollera villkoret på nytt för det nya talet.`, `${seq.map((v, i) => i === 0 ? 'Start ' + v : 'varv ' + i + ': ' + v).join(', ')}. Svar: ${ans}.`],
        [[seq[1], 'Körde bara programmet en gång.'], [seq[runs - 1], 'Körde programmet ett varv för lite.']]),
      steps: seq.slice(1).map((v, i) => S(`Efter varv ${i + 1}:`, v))
    };
  }

  // ===================================================================
  // 8. Variabler i program
  // ===================================================================
  function buildVariabler(niva) {
    const nLines = niva === 1 ? 2 : niva === 2 ? 3 : 4;
    const st = { a: rnd(2, 9), b: rnd(2, 9) };
    const lines = [`a = ${st.a}`], vals = [];
    if (niva === 3) lines.push(`b = ${st.b}`);
    const opsA = [
      () => { const v = rnd(2, 9); st.a = st.a + v; return `a = a + ${v}`; },
      () => { const v = pick([2, 3]); st.a = st.a * v; return `a = a · ${v}`; },
      () => { const v = rnd(1, Math.max(1, st.a - 1)); st.a = st.a - v; return `a = a − ${v}`; }
    ];
    const opsB = [
      () => { st.b = st.a + st.b; return 'b = a + b'; },
      () => { st.a = st.a + st.b; return 'a = a + b'; },
      () => { st.b = st.b * 2; return 'b = b · 2'; }
    ];
    for (let i = 0; i < nLines - 1; i++) { const l = niva === 3 && i > 0 ? pick(opsB)() : pick(opsA)(); lines.push(l); vals.push(S(`Efter rad ${lines.length}: ${l.split(' = ')[0]} =`, l.startsWith('b') ? st.b : st.a)); }
    const ask = niva === 3 ? pick(['a', 'b']) : 'a';
    const ans = st[ask];
    if (!vals.length || !vals[vals.length - 1].label.includes(ask + ' =')) vals.push(S(`Till sist: ${ask} =`, ans));
    const naive = niva === 1 ? NaN : st.a;
    return {
      sig: lines.join('|') + ask, kind: 'var' + niva,
      task: numTask(ans, `Programmet körs rad för rad uppifrån. Vad är värdet på ${ask} när programmet är klart?`, code(lines, 'Program'),
        ['En variabel är en låda med ett tal i. "a = a + 4" betyder: ta talet i a, lägg till 4 och lägg tillbaka det nya talet i a.', 'Gå rad för rad och skriv upp det nya värdet efter varje rad.', `${vals.map((v) => v.label + ' ' + v.answer).join('. ')}. Svar: ${ask} = ${ans}.`],
        ask === 'b' ? [[naive, 'Svarade med a i stället för b.']] : []),
      steps: vals
    };
  }

  // ===================================================================
  // 9. Hitta felet i programmet
  // ===================================================================
  function buildFelsok(niva) {
    const T = pick(niva === 1 ? ['mult', 'antal'] : ['mult', 'antal', 'rabatt', 'ordning']);
    let lines, bad, goal, right, wrongVal;
    if (T === 'mult') { const p = rnd(15, 40), n = rnd(3, 6); goal = `räkna ut vad ${n} biljetter à ${p} kr kostar`; lines = [`pris = ${p}`, `antal = ${n}`, `summa = pris + antal`, `skriv summa`]; bad = 3; right = p * n; wrongVal = p + n; }
    else if (T === 'antal') { const p = rnd(15, 40), n = rnd(3, 6); goal = `räkna ut vad ${n} glassar à ${p} kr kostar`; lines = [`pris = ${p}`, `antal = ${n + 1}`, `summa = pris · antal`, `skriv summa`]; bad = 2; right = p * n; wrongVal = p * (n + 1); }
    else if (T === 'rabatt') { const p = rnd(10, 30) * 10, r = rnd(2, 6) * 10; goal = `räkna ut priset för en jacka som kostar ${p} kr med ${r} kr rabatt`; lines = [`pris = ${p}`, `rabatt = ${r}`, `nytt_pris = pris + rabatt`, `skriv nytt_pris`]; bad = 3; right = p - r; wrongVal = p + r; }
    else { const p = rnd(15, 40), n = rnd(3, 6); goal = `räkna ut vad ${n} biljetter à ${p} kr kostar och skriva ut svaret`; lines = [`pris = ${p}`, `skriv summa`, `antal = ${n}`, `summa = pris · antal`]; bad = 2; right = p * n; wrongVal = 'inget svar (summa finns inte än)'; }
    const choices = lines.map((_, i) => `Rad ${i + 1}`);
    return {
      sig: T + lines.join('|'), kind: 'fel',
      task: choiceTask(`Rad ${bad}`, `Programmet ska ${goal}. Men det blir fel! Vilken rad är buggen?`, code(lines, 'Program med en bugg 🐞'), choices,
        ['Räkna först ut vad svaret SKA bli. Kör sedan programmet rad för rad och se var det går snett.', `Rätt svar ska bli ${right}. Programmet ger ${wrongVal}.`, `Buggen finns på rad ${bad}: ${T === 'ordning' ? 'summan skrivs ut innan den har räknats ut – raden måste flyttas sist' : T === 'antal' ? 'antalet är fel' : T === 'rabatt' ? 'rabatten ska dras av (minus), inte läggas till' : 'det ska vara gånger, inte plus'}.`],
        {}),
      steps: [S('Vad SKA svaret bli?', right), S('Vilket radnummer är fel?', bad)]
    };
  }

  K.district({
    id: 'level3',
    skills: [
      { skillId: 'alg_okant', name: 'Obekant tal (ruta och bokstav)', lgrCategory: 'Algebra', generate: fresh(buildOkant), handbookHtml: '<p>En ruta □ eller en bokstav (x) står för ett tal vi inte vet.</p><p class="mt-2">Använd det <b>omvända räknesättet</b>: □ + 8 = 15 → 15 − 8 = ' + hl('7') + '. 4 · x = 28 → 28 / 4 = ' + hl('7') + '.</p><p class="mt-2">Kontrollera alltid genom att sätta in svaret.</p>' },
      { skillId: 'alg_uttryck_text', name: 'Skriva uttryck från text', lgrCategory: 'Algebra', generate: fresh(buildUttryck), handbookHtml: '<p>Skriv texten som matematik. Bokstaven är talet du inte vet.</p><ul class="list-disc pl-4 mt-2 space-y-1"><li>"3 biljetter à x kr" → <b>3x</b></li><li>"x kr, köper för 20 kr" → <b>x − 20</b></li><li>"x delas lika på 4" → <b>x / 4</b></li></ul>' },
      { skillId: 'alg_ekv_text', name: 'Ekvationer från text', lgrCategory: 'Algebra', generate: fresh(buildEkvText), handbookHtml: '<p>1) Kalla det okända för x. 2) Skriv en ekvation. 3) Lös den.</p><p class="mt-2">"3 biljetter kostar 96 kr" → 3x = 96 → x = 96 / 3 = <b>32</b>.</p><p class="mt-2">"2 böcker och en penna för 15 kr kostar 95 kr" → 2x + 15 = 95 → 2x = 80 → <b>x = 40</b>.</p>' },
      { skillId: 'alg_olikheter', name: 'Olikheter (< och >)', lgrCategory: 'Algebra', generate: fresh(buildOlikhet), handbookHtml: '<p>&lt; betyder <b>mindre än</b>, &gt; betyder <b>större än</b>.</p><p class="mt-2">x + 5 &lt; 12: x = 7 ger exakt 12, så x måste vara mindre än 7. Största heltalet är <b>6</b>.</p>' },
      { skillId: 'alg_baklanges', name: 'Arbeta baklänges', lgrCategory: 'Algebra', generate: fresh(buildBaklanges), handbookHtml: '<p>"Jag tar ett tal, gånger 3 och plus 4 – då blir det 19."</p><p class="mt-2">Börja i slutet och gör det <b>omvända</b>: 19 − 4 = 15, 15 / 3 = <b>5</b>.</p>' },
      { skillId: 'alg_regel', name: 'Mönster: beskriva regeln', lgrCategory: 'Algebra', generate: fresh(buildRegel), handbookHtml: '<p>5, 8, 11, 14 … ökar med <b>3</b> → regeln börjar med 3 · n.</p><p class="mt-2">Figur 0 skulle ha 5 − 3 = <b>2</b>. Regeln: <b>3 · n + 2</b>.</p><p class="mt-2">Kontroll figur 4: 3 · 4 + 2 = 14 ✓</p>' },
      { skillId: 'prog_villkor', name: 'Programmering: villkor (om – annars)', lgrCategory: 'Programmering', generate: fresh(buildVillkor), handbookHtml: '<p><b>OM</b> villkoret är sant görs det första. <b>ANNARS</b> görs det andra.</p><p class="mt-2">OM talet &gt; 10: dubbla. ANNARS: +5. Talet 7 → inte större än 10 → 7 + 5 = <b>12</b>.</p>' },
      { skillId: 'prog_variabler', name: 'Programmering: variabler', lgrCategory: 'Programmering', generate: fresh(buildVariabler), handbookHtml: '<p>En <b>variabel</b> är en låda med ett tal. Programmet läses uppifrån och ned.</p><p class="mt-2">a = 3 → a = a + 4 (a blir 7) → a = a · 2 (a blir <b>14</b>).</p>' },
      { skillId: 'prog_felsok', name: 'Programmering: hitta buggen', lgrCategory: 'Programmering', generate: fresh(buildFelsok), handbookHtml: '<p>En <b>bugg</b> är ett fel i ett program.</p><p class="mt-2">1) Räkna ut vad svaret ska bli. 2) Kör programmet rad för rad. 3) Raden där det första går fel är buggen.</p><p class="mt-2">Tänk också på ordningen – man kan inte skriva ut något som inte är uträknat än.</p>' }
    ]
  });
})();
