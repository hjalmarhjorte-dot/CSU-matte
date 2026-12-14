/* Operation Rädda Spider-Man – Distrikt 5 Brooklyn Bridge: bråk (Säsong 2). */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, big, numTask, choiceTask, fresh, hl } = K;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const fr = (n, d) => `${n}/${d}`;
  const textTask = (ans, prompt, visual, hints, detect, accept) => ({ prompt, visualHtml: visual || '', inputType: 'text', choices: null, correctAnswer: ans, acceptAnswers: accept || [], unit: '', hints, detectMisconception: detect || (() => null) });
  const clean = (u) => String(u || '').replace(/\s+/g, '').replace(/[−–]/g, '-');
  const densFor = (niva) => niva === 1 ? [2, 3, 4] : niva === 2 ? [3, 4, 5, 6, 8] : [5, 6, 8, 10, 12];
  const ORDN = { 2: 'halvor', 3: 'tredjedelar', 4: 'fjärdedelar', 5: 'femtedelar', 6: 'sjättedelar', 7: 'sjundedelar', 8: 'åttondelar', 9: 'niondelar', 10: 'tiondelar', 12: 'tolftedelar' };

  // ===================================================================
  // 1. Bråk som del av en helhet
  // ===================================================================
  function buildDelHelhet(niva) {
    const den = pick(densFor(niva)), num = rnd(1, den - 1);
    const pizza = Math.random() < 0.5;
    const vis = pizza ? model('cirkelbrak', { num, den }) : model('brakstapel', { num, den, title: '' });
    const ans = fr(num, den);
    const rev = fr(den, num), rest = fr(den - num, den), other = fr(num, den - num);
    if (niva === 1) {
      const ch = shuffle([ans, rev, rest !== ans ? rest : fr(num, den + 1), other !== ans ? other : fr(num + 1, den)].filter((v, i, a) => a.indexOf(v) === i)).slice(0, 4);
      if (!ch.includes(ans)) ch[0] = ans;
      return {
        sig: 'c' + num + den + pizza, kind: 'del1',
        task: choiceTask(ans, `Spider-Mans sköld är delad i lika stora delar. Hur stor del är gul?`, vis, shuffle(ch),
          ['Räkna först hur många lika stora delar helheten har. Det blir nämnaren (talet under strecket).', `Helheten har ${den} delar. ${num} av dem är gula. Täljaren (talet över strecket) är ${num}.`, `${num} av ${den} delar = ${ans}.`],
          { [rev]: 'Vände på bråket – antalet gula delar står överst, antalet delar totalt underst.', [rest]: 'Räknade de delar som inte är gula.', [other]: 'Jämförde gula med vita delar – nämnaren ska vara alla delar.' }),
        steps: [S('Hur många lika stora delar finns totalt?', den), S('Hur många är gula?', num), S('Bråket (skriv t.ex. 2/5) =', ans)]
      };
    }
    return {
      sig: 't' + num + den + pizza, kind: 'del2',
      task: textTask(ans, 'Hur stor del av figuren är gul? Skriv svaret som ett bråk, till exempel 2/5.', vis,
        ['Nämnaren (under strecket) = antal lika stora delar. Täljaren (över strecket) = antal gula delar.', `Det finns ${den} delar och ${num} är gula.`, `Svaret är ${ans}.`],
        (u) => { const c = clean(u); if (c === ans) return null; if (c === rev) return 'Vände på bråket – antalet gula delar står överst.'; if (c === rest) return 'Räknade de delar som inte är gula.'; if (c === other) return 'Jämförde gula med vita delar – nämnaren ska vara alla delar.'; return null; }, gcd(num, den) > 1 ? [fr(num / gcd(num, den), den / gcd(num, den))] : []),
      steps: [S('Antal delar totalt =', den), S('Antal gula delar =', num), S('Bråket =', ans)]
    };
  }

  // ===================================================================
  // 2. Bråkdel av ett antal
  // ===================================================================
  function buildDelAntal(niva) {
    const den = pick(niva === 1 ? [2, 3, 4, 5, 10] : niva === 2 ? [3, 4, 5, 6, 8] : [4, 5, 6, 8, 10, 12]);
    let num = 1; if (niva > 1) { do { num = rnd(1, den - 1); } while (gcd(num, den) !== 1); }
    const per = rnd(2, niva === 3 ? 25 : 12), total = den * per, ans = num * per;
    const what = pick([['bilar på bron', 'bilar'], ['måsar på räcket', 'måsar'], ['lampor i bron', 'lampor'], ['turister', 'turister']]);
    return {
      sig: 'a' + num + den + total, kind: num === 1 ? 'en' : 'flera',
      task: numTask(ans, `Det finns ${total} ${what[0]}. ${num === 1 ? (den === 2 ? 'Hälften' : `En ${ORDN[den].slice(0, -2)}`) : `${num}/${den}`} av dem är röda. Hur många är röda? (${fr(num, den)} av ${total})`, big(`${fr(num, den)} av ${total} = ?`),
        [`Dela först ${total} i ${den} lika stora delar.`, `En del är ${total} / ${den} = ${per}.`, num === 1 ? `${fr(1, den)} av ${total} = ${per}.` : `${num} delar är ${num} · ${per} = ${ans}.`],
        [[per, `Räknade bara en del – du behöver ${num} delar.`], [total / num, 'Delade med täljaren i stället för nämnaren.'], [total - ans, 'Räknade de som inte är röda.'], [total * num / den * 10, null]].filter((r) => r[1]), what[1]),
      model: model('stapelmodell', { parts: Array.from({ length: den }, (_, i) => ({ value: 1, label: i === 0 ? '?' : '', shade: i < num })), equal: true, totalLabel: `${total} delat i ${den} lika delar` }),
      steps: num === 1 ? [S(`${total} / ${den} =`, per)] : [S(`En del: ${total} / ${den} =`, per), S(`${num} delar: ${num} · ${per} =`, ans)]
    };
  }

  // ===================================================================
  // 3. Jämföra bråk
  // ===================================================================
  function buildJamfora(niva) {
    let a, b, c, d, how;
    const type = pick(niva === 1 ? ['samnamn', 'samtalj'] : niva === 2 ? ['samnamn', 'samtalj', 'halv'] : ['halv', 'forlang', 'forlang', 'samtalj']);
    if (type === 'samnamn') { b = d = pick([5, 6, 7, 8, 9, 10]); a = rnd(1, b - 1); do { c = rnd(1, d - 1); } while (c === a); how = `Samma nämnare: delarna är lika stora. Fler delar = större bråk.`; }
    else if (type === 'samtalj') { a = c = rnd(1, 3); b = rnd(a + 1, 10); do { d = rnd(a + 1, 10); } while (d === b); how = `Samma täljare: jämför storleken på delarna. Ju större nämnare, desto mindre är varje del.`; }
    else if (type === 'halv') { do { b = rnd(3, 10); a = rnd(1, b - 1); d = rnd(3, 10); c = rnd(1, d - 1); } while (a * 2 === b || c * 2 === d || (a * 2 < b) === (c * 2 < d)); how = 'Jämför båda med en halv: är täljaren mer eller mindre än hälften av nämnaren?'; }
    else { do { b = pick([3, 4, 5, 6]); d = pick([4, 6, 8, 9, 10, 12]); a = rnd(1, b - 1); c = rnd(1, d - 1); } while (b === d || a * d === c * b || (d % b !== 0 && b % d !== 0)); how = 'Förläng bråken så att de får samma nämnare. Jämför sedan täljarna.'; }
    const L = a / b, Rv = c / d, sign = L < Rv ? '<' : '>';
    const lcm = b * d / gcd(b, d);
    const wrongBig = type === 'samtalj' ? (b > d ? '>' : '<') : null;
    return {
      sig: 'j' + a + b + c + d, kind: type,
      task: choiceTask(sign, `Vilket bråk är störst? Välj tecknet: ${fr(a, b)} ☐ ${fr(c, d)}`, `<div class="grid grid-cols-1 gap-1 items-center max-w-md mx-auto"><div>${model('brakstapel', { num: a, den: b, title: fr(a, b) })}</div><div>${model('brakstapel', { num: c, den: d, title: fr(c, d) })}</div></div>`, ['<', '>', '='],
        [how, type === 'forlang' ? `Gemensam nämnare ${lcm}: ${fr(a, b)} = ${fr(a * lcm / b, lcm)} och ${fr(c, d)} = ${fr(c * lcm / d, lcm)}.` : type === 'halv' ? `${fr(a, b)} är ${a * 2 < b ? 'mindre' : 'större'} än en halv. ${fr(c, d)} är ${c * 2 < d ? 'mindre' : 'större'} än en halv.` : `Titta på bilderna: vilken gul del är längst?`, `${fr(a, b)} ${sign} ${fr(c, d)}.`],
        wrongBig && wrongBig !== sign ? { [wrongBig]: 'Trodde att större nämnare ger större bråk – men då blir varje del mindre.' } : { [sign === '<' ? '>' : '<']: 'Vände på tecknet – gapet ska vara mot det större bråket.' }),
      steps: type === 'forlang' ? [S(`${fr(a, b)} = ?/${lcm}`, a * lcm / b), S(`${fr(c, d)} = ?/${lcm}`, c * lcm / d), S('Tecken (< eller >)', sign)] : [S('Tecken (< eller >)', sign)]
    };
  }

  // ===================================================================
  // 4. Likvärdiga bråk (förlänga och förkorta)
  // ===================================================================
  function buildLikvardig(niva) {
    const type = niva === 3 && Math.random() < 0.6 ? 'forkorta' : 'forlanga';
    const b = pick(niva === 1 ? [2, 3, 4] : [3, 4, 5, 6]), a = rnd(1, b - 1);
    const g = gcd(a, b); const a0 = a / g, b0 = b / g;
    const k = rnd(2, niva === 1 ? 3 : 5);
    if (type === 'forlanga') {
      const askTop = Math.random() < 0.7;
      const ans = askTop ? a0 * k : b0 * k;
      return {
        sig: 'f' + a0 + b0 + k + askTop, kind: 'forlanga',
        task: numTask(ans, askTop ? `Bron har ${b0 * k} lika långa sektioner. Hur många sektioner är ${fr(a0, b0)} av bron? ${fr(a0, b0)} = ?/${b0 * k}` : `Skriv talet som saknas så att bråken blir lika stora: ${fr(a0, b0)} = ${a0 * k}/?`, `<div class="grid grid-cols-1 gap-1">${model('brakstapel', { num: a0, den: b0, title: fr(a0, b0) })}${model('brakstapel', { num: a0 * k, den: b0 * k, title: askTop ? `?/${b0 * k}` : `${a0 * k}/?` })}</div>`,
          ['Likvärdiga bråk är lika stora. Man förlänger genom att multiplicera täljare OCH nämnare med samma tal.', askTop ? `Nämnaren ${b0} blev ${b0 * k}. Det är ${b0} · ${k}.` : `Täljaren ${a0} blev ${a0 * k}. Det är ${a0} · ${k}.`, askTop ? `Täljaren ska också gånger ${k}: ${a0} · ${k} = ${ans}. ${fr(a0, b0)} = ${fr(ans, b0 * k)}.` : `Nämnaren ska också gånger ${k}: ${b0} · ${k} = ${ans}. ${fr(a0, b0)} = ${fr(a0 * k, ans)}.`],
          askTop ? [[a0 + (b0 * k - b0), 'Adderade lika mycket till täljaren – vid förlängning ska båda multipliceras.'], [a0, 'Ändrade inte täljaren – den ska också multipliceras.']] : [[b0 + (a0 * k - a0), 'Adderade i stället för att multiplicera.']]),
        steps: [S(askTop ? `${b0} · ? = ${b0 * k}` : `${a0} · ? = ${a0 * k}`, k), S(askTop ? `${a0} · ${k} =` : `${b0} · ${k} =`, ans)]
      };
    }
    let A = a0 * k, B = b0 * k;
    if (gcd(a0, b0) !== 1) { A = a; B = b; }
    const ans = fr(a0, b0);
    return {
      sig: 'k' + A + B, kind: 'forkorta',
      task: textTask(ans, `Förkorta bråket ${fr(A, B)} så mycket det går. Skriv svaret som ett bråk.`, big(fr(A, B)),
        ['Förkorta: dela täljare OCH nämnare med samma tal. Hitta det största tal som båda går att dela med.', `Både ${A} och ${B} går att dela med ${A / a0}.`, `${A} / ${A / a0} = ${a0} och ${B} / ${A / a0} = ${b0}. Svar: ${ans}.`],
        (u) => { const c = clean(u); const m = /^(\d+)\/(\d+)$/.exec(c); if (!m) return null; const x = +m[1], y = +m[2]; if (x * B === y * A && gcd(x, y) > 1) return 'Rätt värde men inte färdigförkortat – det går att dela mer.'; if (x * B !== y * A) return 'Dela täljare och nämnare med SAMMA tal.'; return null; }),
      steps: [S(`Största tal som både ${A} och ${B} går att dela med =`, A / a0), S('Förkortat bråk =', ans)]
    };
  }

  // ===================================================================
  // 5. Bråk på tallinjen
  // ===================================================================
  function buildTallinje(niva) {
    const den = pick(niva === 1 ? [2, 4, 5] : niva === 2 ? [3, 4, 6, 8] : [3, 4, 5, 6]);
    const max = niva === 3 ? 2 : 1;
    let k; do { k = rnd(1, den * max - 1); } while (k % den === 0);
    const g = gcd(k, den);
    const ans = fr(k, den), accept = g > 1 ? [fr(k / g, den / g)] : [];
    if (k > den) { const w = Math.floor(k / den), r = k % den; accept.push(`${w} ${fr(r, den)}`); }
    return {
      sig: 'n' + k + den + max, kind: 'linje' + max,
      task: textTask(ans, `Spider-Man har fäst ett nät vid den rosa pricken. Vilket bråk visar pricken? Skriv till exempel 3/5.`, model('braktallinje', { den, max, mark: k }),
        ['Räkna hur många lika stora delar det är mellan 0 och 1. Det blir nämnaren.', `Mellan 0 och 1 finns ${den} delar. Räkna steg från 0 fram till pricken.`, `Pricken är ${k} steg från 0. Svaret är ${ans}${k > den ? ` (= ${Math.floor(k / den)} hel och ${fr(k % den, den)})` : ''}.`],
        (u) => { const c = clean(u); if (c === fr(k, den * max) && max > 1) return 'Räknade alla delar på hela linjen som nämnare – nämnaren är antalet delar mellan 0 och 1.'; if (c === fr(k, den + 1) || c === fr(k, den - 1)) return 'Räknade strecken i stället för mellanrummen (delarna).'; return null; },
        accept),
      model: model('braktallinje', { den, max, mark: k, labels: true }),
      steps: [S('Antal delar mellan 0 och 1 =', den), S('Antal steg från 0 till pricken =', k), S('Bråket =', ans)]
    };
  }

  // ===================================================================
  // 6. Addera och subtrahera bråk med samma nämnare
  // ===================================================================
  function buildAddSub(niva) {
    const den = pick(niva === 1 ? [4, 5, 6, 8] : [5, 6, 7, 8, 9, 10, 12]);
    const type = niva === 3 ? pick(['add', 'sub', 'fran1', 'over1']) : pick(['add', 'sub']);
    let a, b, n, prompt;
    if (type === 'add') { a = rnd(1, den - 2); b = rnd(1, den - 1 - a); n = a + b; prompt = `${fr(a, den)} + ${fr(b, den)}`; }
    else if (type === 'sub') { a = rnd(2, den - 1); b = rnd(1, a - 1); n = a - b; prompt = `${fr(a, den)} − ${fr(b, den)}`; }
    else if (type === 'fran1') { a = den; b = rnd(1, den - 1); n = den - b; prompt = `1 − ${fr(b, den)}`; }
    else { a = rnd(Math.ceil(den / 2), den - 1); b = rnd(den - a + 1, den - 1); n = a + b; prompt = `${fr(a, den)} + ${fr(b, den)}`; }
    const ans = fr(n, den);
    const accept = []; const g = gcd(n, den); if (g > 1) accept.push(fr(n / g, den / g));
    if (n > den) accept.push(`${Math.floor(n / den)} ${fr(n % den, den)}`);
    const op = type === 'sub' || type === 'fran1' ? '−' : '+';
    return {
      sig: type + a + b + den, kind: type,
      task: textTask(ans, `Räkna och skriv svaret som ett bråk: ${prompt}`, big(prompt + ' = ?'),
        [type === 'fran1' ? `1 hel = ${fr(den, den)}. Skriv om 1:an med samma nämnare.` : 'Nämnaren visar storleken på delarna. Den ändras inte – räkna bara med täljarna.', type === 'fran1' ? `${fr(den, den)} − ${fr(b, den)}: räkna ${den} − ${b}.` : `Räkna täljarna: ${a} ${op} ${b} = ${n}. Nämnaren är fortfarande ${den}.`, `Svar: ${ans}${n > den ? ` (= ${Math.floor(n / den)} ${fr(n % den, den)})` : ''}.`],
        (u) => { const c = clean(u); if (op === '+' && c === fr(n, 2 * den)) return 'Adderade nämnarna också – nämnaren ska inte ändras.'; if (op === '−' && c === fr(n, 0)) return 'Subtraherade nämnarna – nämnaren ska inte ändras.'; return null; },
        accept),
      model: model('brakstapel', { num: type === 'fran1' ? den - b : Math.min(n, den), den, title: type === 'over1' ? `${fr(a, den)} + ${fr(b, den)} fyller mer än en hel` : `${ans} färgat` }),
      steps: type === 'fran1' ? [S(`1 = ?/${den}`, den), S(`${den} − ${b} =`, n), S('Svar (bråk) =', ans)] : [S(`Täljarna: ${a} ${op} ${b} =`, n), S('Nämnaren blir', den), S('Svar (bråk) =', ans)]
    };
  }

  K.district({
    id: 'd5_brooklyn', order: 5, districtName: 'Brooklyn Bridge', lgrTopic: 'Bråk', accentColor: 0xf59e0b,
    storyIntro: 'Doc Ocks femte generator hänger under Brooklyn Bridge. Bron är delad i sektioner och generatorns sköld är skuren i bråkdelar. Dela rätt för att få ner skölden!',
    storyOutro: 'Sköldarna föll i exakt rätt bråkdelar och generatorn under bron slocknade! Nu leder spåret upp i Empire State Building.',
    clues: [
      { id: 'c5b_1', title: 'Peters lapp: Täljare och nämnare', pos: { x: -16, z: -10 }, text: '3/4: nämnaren (4) säger hur många lika stora delar helheten har. Täljaren (3) säger hur många delar vi har.' },
      { id: 'c5b_2', title: 'Peters lapp: Del av antal', pos: { x: 16, z: -8 }, text: '3/4 av 20: dela 20 i 4 delar (5 i varje). Ta 3 delar: 3 · 5 = 15.' },
      { id: 'c5b_3', title: 'Peters lapp: Större eller mindre?', pos: { x: -15, z: 14 }, text: '1/3 är större än 1/5! Ju fler delar en pizza delas i, desto mindre blir varje bit.' },
      { id: 'c5b_4', title: 'Peters lapp: Förlänga', pos: { x: 16, z: 14 }, text: '2/3 = 4/6 = 8/12. Multiplicera täljare och nämnare med samma tal – bråket blir lika stort.' }
    ],
    skills: [
      { skillId: 'br_del_helhet', name: 'Bråk som del av en helhet', lgrCategory: 'Taluppfattning', generate: fresh(buildDelHelhet), handbookHtml: '<p><b>' + hl('3') + '/' + hl('4', '#38bdf8') + '</b>: helheten är delad i ' + hl('4', '#38bdf8') + ' lika stora delar (nämnaren). Vi har ' + hl('3') + ' av dem (täljaren).</p><p class="mt-2">Delarna måste vara <b>lika stora</b>.</p>' },
      { skillId: 'br_del_antal', name: 'Bråkdel av ett antal', lgrCategory: 'Taluppfattning', generate: fresh(buildDelAntal), handbookHtml: '<p><b>3/4 av 20:</b></p><p class="mt-1">1) Dela med nämnaren: 20 / 4 = 5 (en fjärdedel).</p><p>2) Gånger täljaren: 3 · 5 = <b>15</b>.</p>' },
      { skillId: 'br_jamfora', name: 'Jämföra bråk', lgrCategory: 'Taluppfattning', generate: fresh(buildJamfora), handbookHtml: '<p><b>Samma nämnare:</b> störst täljare vinner (5/8 > 3/8).</p><p class="mt-2"><b>Samma täljare:</b> minst nämnare vinner (1/3 > 1/5) – färre delar ger större bitar.</p><p class="mt-2"><b>Olika:</b> jämför med 1/2 eller förläng till samma nämnare.</p>' },
      { skillId: 'br_likvardiga', name: 'Likvärdiga bråk: förlänga och förkorta', lgrCategory: 'Taluppfattning', generate: fresh(buildLikvardig), handbookHtml: '<p><b>Förlänga:</b> gånger samma tal uppe och nere. 2/3 = 4/6 = 8/12.</p><p class="mt-2"><b>Förkorta:</b> dela med samma tal uppe och nere. 12/18 = 2/3 (dela med 6).</p><p class="mt-2">Bråket blir lika stort – bara delarna byter storlek.</p>' },
      { skillId: 'br_tallinje', name: 'Bråk på tallinjen', lgrCategory: 'Taluppfattning', generate: fresh(buildTallinje), handbookHtml: '<p>Räkna <b>mellanrummen</b> (inte strecken) mellan 0 och 1 – det blir nämnaren.</p><p class="mt-2">Räkna sedan steg från 0 till pricken – det blir täljaren.</p><p class="mt-2">Efter 1 fortsätter det: 7/5 = 1 hel och 2/5.</p>' },
      { skillId: 'br_add_sub', name: 'Plus och minus med bråk', lgrCategory: 'Taluppfattning', generate: fresh(buildAddSub), handbookHtml: '<p>Samma nämnare: räkna bara med <b>täljarna</b>. Nämnaren ändras inte!</p><p class="mt-2">2/7 + 3/7 = <b>5/7</b>. 1 − 3/8 = 8/8 − 3/8 = <b>5/8</b>.</p>' }
    ]
  });
})();
