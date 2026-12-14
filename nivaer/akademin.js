/* Operation Rädda Spider-Man – Spindelakademin: lågstadiets grunder (Lgr22 åk 1–3).
   Används av bas-screeningen (Spindelsinne-testet), grundträningen och förkunskapslänkarna.
   Registreras INTE som distrikt i kampanjen: window.SPIDER_AKADEMI. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh } = K;
  const svgW = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible,Inter,sans-serif">${body}</svg>`;

  // ===================================================================
  // 1. Tal och talsorter upp till 1000
  // ===================================================================
  function buildTalsorter(niva) {
    if (niva === 1) {
      const t = rnd(1, 9), e = rnd(0, 9), n = 10 * t + e;
      if (e > 0 && pick([0, 1])) return {
        sig: 'a' + n, kind: 'bygg',
        task: numTask(n, `Spider-Man har ${t} tiopack nätpatroner och ${e} lösa. Hur många patroner har han?`, '',
          ['Ett tiopack är 10 st. Räkna tiotalen först.', `${t} tiotal = ${10 * t}. Lägg till ${e} ental.`, `${10 * t} + ${e} = ${n}.`],
          [[t + e, 'Lade ihop siffrorna – ett tiopack är 10, inte 1.'], [10 * e + t, 'Bytte plats på tiotal och ental.']]),
        steps: [S(`${t} tiotal =`, 10 * t), S('Totalt =', n)],
        model: model('positionstavla', { rows: [String(n)] })
      };
      return {
        sig: 'b' + n, kind: 'tiotal',
        task: numTask(t, `Hur många tiotal finns i talet ${n}?`, big(n),
          ['Tiotalssiffran står till vänster om entalssiffran.', `${n} = ${t} tiotal och ${e} ental.`, `${t} tiotal.`], [[e, 'Svarade med entalen.']]),
        steps: [S('Antal tiotal =', t)],
        model: model('positionstavla', { rows: [String(n)] })
      };
    }
    const h = rnd(1, 9), t = niva === 2 ? pick([0, rnd(1, 9)]) : rnd(0, 9), e = rnd(1, 9), n = 100 * h + 10 * t + e;
    if (niva === 2) return {
      sig: 'c' + n, kind: 'hund',
      task: numTask(n, `Skriv talet: ${h} hundratal, ${t} tiotal och ${e} ental.`, '',
        ['Hundratal först, sedan tiotal, sedan ental.', t === 0 ? 'Inga tiotal? Då skriver man en 0 på tiotalsplatsen.' : `${h} hundratal = ${100 * h}. ${t} tiotal = ${10 * t}.`, `${100 * h} + ${10 * t} + ${e} = ${n}.`],
        [[Number('' + h + (t || '') + e), 'Glömde nollan på tiotalsplatsen.'], [h + t + e, 'Lade ihop siffrorna.']]),
      steps: [S('Talet =', n)],
      model: model('positionstavla', { rows: [String(n)] })
    };
    const which = pick(['h', 't', 'e']), val = which === 'h' ? 100 * h : which === 't' ? 10 * t : e, dig = which === 'h' ? h : which === 't' ? t : e;
    const name = { h: 'hundratalssiffran', t: 'tiotalssiffran', e: 'entalssiffran' }[which];
    return {
      sig: 'd' + n + which, kind: 'varde',
      task: numTask(val, `Vilket värde har ${name} i talet ${n}? (Svara t.ex. 300 om siffran 3 betyder tre hundra.)`, big(n),
        ['Fundera på vilken plats siffran står på: hundratal, tiotal eller ental.', `${name.replace('siffran', '')}: siffran är ${dig}.`, `${dig} ${which === 'h' ? 'hundratal = ' + val : which === 't' ? 'tiotal = ' + val : 'ental = ' + val}.`],
        [[dig, 'Svarade med siffran – frågan gäller vad den är värd.']]),
      steps: [S('Siffran =', dig), S('Värdet =', val)],
      model: model('positionstavla', { rows: [String(n)] })
    };
  }

  // ===================================================================
  // 2. Jämföra och ordna tal
  // ===================================================================
  function buildJamfora(niva) {
    let nums;
    if (niva === 1) { const s = new Set(); while (s.size < 3) s.add(rnd(10, 99)); nums = [...s]; }
    else if (niva === 2) { const h = rnd(1, 8) * 100; const s = new Set(); while (s.size < 3) s.add(h + rnd(0, 99)); nums = [...s]; }
    else { const a = rnd(1, 9), b = rnd(0, 9); nums = [...new Set([100 * a + b, 100 * a + 10 * b, 10 * a + b, 100 * b + a].filter((x) => x > 9))]; if (nums.length < 3) nums.push(rnd(100, 999)); nums = [...new Set(nums)].slice(0, 4); }
    const want = pick(['störst', 'minst']);
    const ans = want === 'störst' ? Math.max(...nums) : Math.min(...nums);
    const lo = Math.floor(Math.min(...nums) / 10) * 10, hi = Math.ceil(Math.max(...nums) / 10) * 10 + 10;
    return {
      sig: want + nums.join('|'), kind: 'j' + niva,
      task: choiceTask(String(ans), `Vilket tal är ${want}?`, `<div class="flex justify-center gap-4 font-math text-2xl text-amber-300 py-1">${nums.join('<span class="text-slate-500"> · </span>')}</div>`, shuffle(nums.map(String)),
        ['Jämför först hur många siffror talen har. Sedan hundratalen, tiotalen och entalen.', `Titta på den första siffran som skiljer sig mellan talen.`, `Det ${want} talet är ${ans}.`],
        {}),
      steps: [S(`Det ${want} talet =`, ans)],
      model: model('tallinje', { min: lo, max: hi, marks: nums.map((v) => ({ value: v, label: String(v) })) })
    };
  }

  // ===================================================================
  // 3. Tiokompisar och talkamrater
  // ===================================================================
  function buildTiokompisar(niva) {
    const tot = niva === 1 ? 10 : niva === 2 ? pick([20, 100]) : 100;
    let a;
    if (tot === 10) a = rnd(1, 9); else if (tot === 20) a = rnd(11, 19); else a = niva === 2 ? rnd(1, 9) * 10 : rnd(11, 89);
    const ans = tot - a;
    return {
      sig: tot + '_' + a, kind: 't' + tot + niva,
      task: numTask(ans, `${a} + ? = ${tot}. Vilket tal fattas?`, big(`${a} + ? = ${tot}`),
        [tot === 10 ? 'Tiokompisar: 1+9, 2+8, 3+7, 4+6, 5+5.' : tot === 20 ? 'Gå först upp till 10 som du kan, sedan är det 10 till 20.' : 'Gå först upp till närmaste hela tiotal, sedan hela tiotal upp till 100.', tot === 100 && a % 10 ? `${a} + ${10 - a % 10} = ${a + 10 - a % 10}. Sedan ${a + 10 - a % 10} + ${100 - (a + 10 - a % 10)} = 100.` : `Räkna uppåt från ${a} till ${tot}.`, `${a} + ${ans} = ${tot}.`],
        [[tot + a, 'Adderade – frågan är vad som fattas.'], [10 - (a % 10) + (tot === 100 ? 0 : 0), tot === 100 ? 'Tänkte bara på entalen – glöm inte tiotalen.' : '']]),
      steps: tot === 100 && a % 10 ? [S(`${a} upp till nästa tiotal =`, 10 - a % 10), S('Det som fattas totalt =', ans)] : [S('Det som fattas =', ans)],
      model: model('stapelmodell', { parts: [{ value: a, label: String(a) }, { value: ans, label: '?', shade: true }], totalLabel: String(tot) })
    };
  }

  // ===================================================================
  // 4. Plus och minus inom 20 (tiotalsövergång)
  // ===================================================================
  function buildAdd20(niva) {
    if (niva === 1) {
      const a = rnd(2, 9), b = rnd(1, 10 - a), plus = pick([0, 1]);
      const ans = plus ? a + b : a + b - b;
      return plus ? {
        sig: 'p' + a + b, kind: 'p10',
        task: numTask(a + b, `${a} + ${b} = ?`, big(`${a} + ${b}`), ['Börja på det största talet och räkna vidare.', `${Math.max(a, b)} och sedan ${Math.min(a, b)} steg till.`, `${a} + ${b} = ${a + b}.`], []),
        steps: [S(`${a} + ${b} =`, a + b)],
        model: model('tallinje', { min: 0, max: 10, jumps: [{ from: a, to: a + b, label: '+' + b }] })
      } : {
        sig: 'm' + (a + b) + b, kind: 'm10',
        task: numTask(a, `${a + b} − ${b} = ?`, big(`${a + b} − ${b}`), ['Räkna bakåt från det första talet.', `Börja på ${a + b} och ta ${b} steg bakåt.`, `${a + b} − ${b} = ${ans}.`], [[a + 2 * b, 'Adderade i stället för att subtrahera.']]),
        steps: [S(`${a + b} − ${b} =`, a)],
        model: model('tallinje', { min: 0, max: 10, jumps: [{ from: a + b, to: a, label: '−' + b }] })
      };
    }
    if (niva === 2) {
      const a = rnd(6, 9), b = rnd(11 - a, 9), s = a + b, up = 10 - a;
      return {
        sig: 'o' + a + b, kind: 'over',
        task: numTask(s, `${a} + ${b} = ?`, big(`${a} + ${b}`),
          ['Gå via 10! Hur mycket fattas för att ${a} ska bli 10?'.replace('${a}', a), `${a} + ${up} = 10. Det är ${b - up} kvar av ${b}.`, `10 + ${b - up} = ${s}.`],
          [[s - 10, 'Glömde tiotalet.'], [s + 1, 'Räknade ett steg för mycket – börja räkna på nästa tal.']]),
        steps: [S(`${a} + ? = 10`, up), S(`10 + ${b - up} =`, s)],
        model: model('tallinje', { min: 0, max: 20, jumps: [{ from: a, to: 10, label: '+' + up }, { from: 10, to: s, label: '+' + (b - up) }] })
      };
    }
    const b = rnd(4, 9), r = rnd(2, 9), a = r + b;
    if (a <= 10) return buildAdd20(niva);
    const down = a - 10;
    return {
      sig: 'u' + a + b, kind: 'under',
      task: numTask(r, `${a} − ${b} = ?`, big(`${a} − ${b}`),
        [`Gå via 10! Ta först bort ${down} så att du kommer till 10.`, `${a} − ${down} = 10. Det är ${b - down} kvar att ta bort.`, `10 − ${b - down} = ${r}.`],
        [[a + b, 'Adderade i stället för att subtrahera.'], [b - down, 'Tog bara bort entalen.']]),
      steps: [S(`${a} − ${down} =`, 10), S(`10 − ${b - down} =`, r)],
      model: model('tallinje', { min: 0, max: 20, jumps: [{ from: a, to: 10, label: '−' + down }, { from: 10, to: r, label: '−' + (b - down) }] })
    };
  }

  // ===================================================================
  // 5. Plus och minus med tvåsiffriga tal
  // ===================================================================
  function buildAdd100(niva) {
    const plus = pick([true, false]);
    let a, b;
    if (niva === 1) { if (pick([0, 1])) { a = rnd(2, 7) * 10; b = rnd(1, 3) * 10; if (!plus && b >= a) b = 10; } else { a = rnd(21, 88); if (a % 10 === 0) a += 1; if (plus && a % 10 === 9) a -= 1; b = plus ? rnd(1, 9 - (a % 10)) : rnd(1, a % 10); } }
    else if (niva === 2) { a = rnd(23, 68); b = pick([rnd(11, 30), rnd(1, 4) * 10]); }
    else { a = rnd(41, 89); b = rnd(16, 39); }
    if (!plus && b > a) [a, b] = [b, a];
    if (plus && a + b > 100) { b = Math.max(1, 100 - a - rnd(0, 5)); }
    const ans = plus ? a + b : a - b;
    const bt = Math.floor(b / 10) * 10, be = b % 10;
    const mid = plus ? a + bt : a - bt;
    return {
      sig: (plus ? 'p' : 'm') + a + '_' + b, kind: (plus ? 'p' : 'm') + niva,
      task: numTask(ans, `${a} ${plus ? '+' : '−'} ${b} = ?`, big(`${a} ${plus ? '+' : '−'} ${b}`),
        [`Dela upp ${b} i tiotal och ental: ${bt} och ${be}.`, `${a} ${plus ? '+' : '−'} ${bt} = ${mid}.`, `${mid} ${plus ? '+' : '−'} ${be} = ${ans}.`],
        [[plus ? a - b : a + b, plus ? 'Subtraherade i stället för att addera.' : 'Adderade i stället för att subtrahera.'], [plus ? ans - 10 : ans + 10, plus ? 'Glömde minnessiffran – entalen blev mer än 10.' : 'Växlade inte – ta ett tiotal och gör om till 10 ental.']]),
      steps: bt && be ? [S(`${a} ${plus ? '+' : '−'} ${bt} =`, mid), S(`${mid} ${plus ? '+' : '−'} ${be} =`, ans)] : [S('Svar =', ans)],
      model: model('tallinje', { min: Math.max(0, Math.floor(Math.min(a, ans) / 10) * 10 - 10), max: Math.min(110, Math.ceil(Math.max(a, ans) / 10) * 10 + 10), jumps: (bt ? [{ from: a, to: mid, label: (plus ? '+' : '−') + bt }] : []).concat(be ? [{ from: mid, to: ans, label: (plus ? '+' : '−') + be }] : []) })
    };
  }

  // ===================================================================
  // 6. Dubbelt och hälften
  // ===================================================================
  function buildDubbelt(niva) {
    const dub = pick([true, false]);
    let n;
    if (dub) n = niva === 1 ? rnd(2, 10) : niva === 2 ? rnd(11, 45) : rnd(26, 49) + 100 * pick([0, 1]);
    else n = 2 * (niva === 1 ? rnd(1, 10) : niva === 2 ? rnd(11, 50) : rnd(26, 99));
    const ans = dub ? 2 * n : n / 2;
    return {
      sig: (dub ? 'd' : 'h') + n, kind: dub ? 'd' + niva : 'h' + niva,
      task: numTask(ans, dub ? `Doc Ock fördubblar sina robotar. Han har ${n}. Hur många blir det?` : `Spider-Man delar ${n} nätpatroner i två lika stora högar. Hur många blir det i varje?`, big(dub ? `dubbelt av ${n}` : `hälften av ${n}`),
        [dub ? 'Dubbelt = lika många en gång till: tal + tal.' : 'Hälften = dela i två lika stora delar.', dub ? `Dela upp ${n}: tiotal och ental för sig. Dubbelt av ${Math.floor(n / 10) * 10} = ${2 * Math.floor(n / 10) * 10}, dubbelt av ${n % 10} = ${2 * (n % 10)}.` : `Dela upp ${n}: hälften av ${Math.floor(n / 10) * 10} och hälften av ${n % 10}${(Math.floor(n / 10)) % 2 ? ' (tänk på det udda tiotalet: hälften av 10 är 5)' : ''}.`, `${dub ? 'Dubbelt' : 'Hälften'} av ${n} = ${ans}.`],
        [[dub ? n / 2 : n * 2, dub ? 'Tog hälften i stället för dubbelt.' : 'Tog dubbelt i stället för hälften.'], [dub ? n + 2 : n - 2, dub ? 'Lade till 2 – dubbelt betyder gånger 2.' : 'Drog bort 2 – hälften betyder delat med 2.']]),
      steps: [S(dub ? `${n} + ${n} =` : `${n} / 2 =`, ans)],
      model: model('stapelmodell', { parts: [{ value: 1, label: dub ? String(n) : '?' }, { value: 1, label: dub ? String(n) : '?' }], equal: true, totalLabel: dub ? '?' : String(n) })
    };
  }

  // ===================================================================
  // 7. Multiplikation som grupper
  // ===================================================================
  const GRUPP = [['påsar', 'äpplen'], ['lådor', 'robotar'], ['rader', 'stolar'], ['nät', 'flugor'], ['paket', 'kort']];
  function buildTabeller(niva) {
    const tab = niva === 1 ? pick([2, 10]) : niva === 2 ? pick([5, 3, 4]) : pick([2, 3, 4, 5, 10]);
    const n = rnd(2, niva === 1 ? 6 : 9), ans = n * tab;
    const [g, s] = pick(GRUPP);
    if (niva === 3 && pick([0, 1])) return {
      sig: 'x' + n + 'x' + tab, kind: 'saknad',
      task: numTask(n, `? · ${tab} = ${ans}. Vilket tal fattas?`, big(`? · ${tab} = ${ans}`),
        [`Hur många ${tab}:or behövs för att det ska bli ${ans}?`, `Räkna ${tab}-skutt: ${Array.from({ length: Math.min(n, 4) }, (_, i) => (i + 1) * tab).join(', ')} …`, `${n} · ${tab} = ${ans}.`], [[ans - tab, 'Subtraherade – det ska vara gånger.']]),
      steps: [S('Antal skutt =', n)],
      model: model('rutnat', { w: tab, h: n, caption: `${n} rader med ${tab}` })
    };
    return {
      sig: 'g' + n + 'x' + tab, kind: 'grupp' + niva,
      task: numTask(ans, `Det finns ${n} ${g} med ${tab} ${s} i varje. Hur många ${s} är det totalt?`, big(`${n} · ${tab}`),
        [`Det är ${n} grupper med ${tab} i varje. Gånger betyder upprepad addition.`, `Räkna ${tab}-skutt ${n} gånger: ${Array.from({ length: n }, (_, i) => (i + 1) * tab).join(', ')}.`, `${n} · ${tab} = ${ans}.`],
        [[n + tab, 'Adderade de två talen – det är ' + n + ' grupper med ' + tab + ' i varje.']]),
      steps: [S(`${n} · ${tab} =`, ans)],
      model: model('rutnat', { w: tab, h: n, caption: `${n} grupper med ${tab}` })
    };
  }

  // ===================================================================
  // 8. Delning – dela lika
  // ===================================================================
  function buildDelning(niva) {
    const d = niva === 1 ? pick([2, 3]) : niva === 2 ? pick([4, 5, 3]) : pick([6, 7, 8]);
    const q = rnd(2, niva === 1 ? 5 : 9), n = d * q;
    if (niva === 3) return {
      sig: 'i' + n + d, kind: 'inneh',
      task: numTask(q, `Spider-Man har ${n} nätpatroner. Varje bälte rymmer ${d}. Hur många bälten kan han fylla?`, big(`${n} / ${d}`),
        [`Hur många grupper om ${d} får plats i ${n}?`, `Räkna ${d}-skutt tills du når ${n}.`, `${n} / ${d} = ${q} bälten.`], [[n - d, 'Subtraherade bara en gång.'], [n * d, 'Multiplicerade.']]),
      steps: [S(`${n} / ${d} =`, q)],
      model: model('stapelmodell', { parts: Array.from({ length: q }, () => ({ value: d, label: String(d) })), equal: true, totalLabel: String(n) })
    };
    return {
      sig: 'f' + n + d, kind: 'dela' + niva,
      task: numTask(q, `${n} kakor ska delas lika mellan ${d} barn. Hur många får varje barn?`, big(`${n} / ${d}`),
        ['Dela ut en kaka i taget till varje barn tills kakorna är slut.', `Vilket tal gånger ${d} blir ${n}?`, `${q} · ${d} = ${n}, så varje barn får ${q}.`], [[n - d, 'Drog bara bort ' + d + '.']]),
      steps: [S(`${n} / ${d} =`, q)],
      model: model('stapelmodell', { parts: Array.from({ length: d }, () => ({ value: 1, label: '?' })), equal: true, totalLabel: n + ' kakor' })
    };
  }

  // ===================================================================
  // 9. Klockan
  // ===================================================================
  function clock(h, m) {
    const cx = 80, cy = 80, R = 64;
    let b = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#f8fafc" stroke="#1e3a8a" stroke-width="5"/>`;
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2; b += `<text x="${cx + Math.cos(a) * (R - 14)}" y="${cy + Math.sin(a) * (R - 14) + 5}" font-size="14" font-weight="bold" text-anchor="middle" fill="#0f172a">${i}</text>`; }
    const ma = m * Math.PI / 30 - Math.PI / 2, ha = ((h % 12) + m / 60) * Math.PI / 6 - Math.PI / 2;
    b += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(ha) * 32}" y2="${cy + Math.sin(ha) * 32}" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>`;
    b += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(ma) * 50}" y2="${cy + Math.sin(ma) * 50}" stroke="#1d4ed8" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#0f172a"/>`;
    return svgW(160, 160, b, 180);
  }
  const H = (h) => ((h - 1 + 12) % 12) + 1;
  function say(h, m) {
    if (m === 0) return `klockan ${H(h)}`;
    if (m === 30) return `halv ${H(h + 1)}`;
    if (m === 15) return `kvart över ${H(h)}`;
    if (m === 45) return `kvart i ${H(h + 1)}`;
    if (m < 30) return m === 25 ? `fem i halv ${H(h + 1)}` : `${m === 5 ? 'fem' : m === 10 ? 'tio' : 'tjugo'} över ${H(h)}`;
    return m === 35 ? `fem över halv ${H(h + 1)}` : `${m === 55 ? 'fem' : m === 50 ? 'tio' : 'tjugo'} i ${H(h + 1)}`;
  }
  function buildKlockan(niva) {
    const h = rnd(1, 12);
    if (niva === 3 && pick([0, 1])) {
      const m0 = pick([0, 15, 30]), add = pick([15, 30, 45]);
      const tot = m0 + add, h2 = h + Math.floor(tot / 60), m2 = tot % 60;
      return {
        sig: 'tid' + h + m0 + add, kind: 'tid',
        task: numTask(add, `Filmen börjar ${say(h, m0)} och slutar ${say(h2, m2)}. Hur många minuter är filmen?`, '',
          ['En kvart är 15 minuter. En halvtimme är 30 minuter.', `Räkna kvartar från ${say(h, m0)} till ${say(h2, m2)}.`, `Det är ${add} minuter.`], [[add / 15, 'Räknade antal kvartar – svara i minuter.']], 'min'),
        steps: [S('Antal kvartar =', add / 15), S('Minuter =', add)]
      };
    }
    const mins = niva === 1 ? [0, 30] : niva === 2 ? [15, 45, 0, 30] : [5, 10, 20, 25, 35, 40, 50, 55];
    const m = pick(mins), right = say(h, m);
    const cands = [say(h, (m + 30) % 60), say(h + 1, m), say(h - 1, m), say(h, m === 15 ? 45 : m === 45 ? 15 : (60 - m) % 60)].filter((c, i, a) => c !== right && a.indexOf(c) === i);
    const choices = shuffle([right].concat(shuffle(cands).slice(0, 3)));
    return {
      sig: 'k' + h + ':' + m, kind: 'k' + niva,
      task: choiceTask(right, 'Vad är klockan?', clock(h, m), choices,
        ['Den långa blå visaren visar minuterna. Den korta röda visar timmen.', m === 0 ? 'Den långa visaren pekar rakt upp på 12 – då är det jämnt.' : m === 30 ? 'Den långa visaren pekar på 6: halv. Halv betyder en halvtimme KVAR till nästa timme.' : m === 15 ? 'Den långa visaren på 3: kvart över.' : m === 45 ? 'Den långa visaren på 9: kvart i nästa timme.' : `Den långa visaren pekar på ${m / 5}. Det är ${m} minuter efter hel timme.`, `Klockan är ${right}.`],
        Object.fromEntries(cands.map((c) => [c, c.startsWith('halv') || right.startsWith('halv') ? 'Halv 4 betyder 30 minuter innan klockan 4 – alltså 3:30.' : 'Titta en gång till på vilken visare som är den långa (minuter).']))),
      steps: [S('Hur många minuter efter hel timme?', m)]
    };
  }

  // ===================================================================
  // 10. Pengar och växel
  // ===================================================================
  function money(list) {
    return '<div class="flex flex-wrap justify-center gap-1.5 py-1">' + list.map((v) => v >= 20 ? `<span class="px-2 py-1 rounded-md ${v === 20 ? 'bg-violet-700' : v === 50 ? 'bg-orange-700' : 'bg-sky-700'} text-white text-sm font-black border border-white/40">${v} kr</span>` : `<span class="w-9 h-9 rounded-full ${v === 10 ? 'bg-amber-400 text-slate-900' : v === 5 ? 'bg-amber-600 text-white' : 'bg-slate-300 text-slate-900'} text-xs font-black flex items-center justify-center border-2 border-white/60">${v}</span>`).join('') + '</div>';
  }
  function buildPengar(niva) {
    if (niva === 1) {
      const list = Array.from({ length: rnd(3, 6) }, () => pick([1, 2, 5, 10, 10, 20])).sort((a, b) => b - a), tot = list.reduce((s, v) => s + v, 0);
      return {
        sig: 's' + list.join(''), kind: 'summa',
        task: numTask(tot, 'Hur mycket pengar är det tillsammans?', money(list),
          ['Börja med de största valörerna och räkna vidare.', `${list.join(' + ')}`, `Det är ${tot} kr.`], [[list.length, 'Räknade antal mynt – räkna värdet.']], 'kr'),
        steps: [S('Summa =', tot)]
      };
    }
    const pay = niva === 2 ? pick([20, 50]) : 100;
    const items = niva === 3 ? [rnd(12, 39), rnd(11, 39)] : [rnd(5, pay - 3)];
    const tot = items.reduce((s, v) => s + v, 0), ans = pay - tot;
    if (ans <= 0) return buildPengar(niva);
    return {
      sig: 'v' + pay + items.join('_'), kind: 'vaxel' + niva,
      task: numTask(ans, `Du köper ${items.length > 1 ? 'en serietidning för ' + items[0] + ' kr och ett godis för ' + items[1] + ' kr' : 'en leksak för ' + items[0] + ' kr'}. Du betalar med ${pay} kr. Hur mycket får du tillbaka?`, money([pay]),
        [items.length > 1 ? 'Räkna först ihop vad du köper. Räkna sedan uppåt till det du betalar med.' : 'Räkna uppåt från priset till det du betalar med.', items.length > 1 ? `${items.join(' + ')} = ${tot} kr.` : `${tot} upp till nästa tiotal, sedan upp till ${pay}.`, `${pay} − ${tot} = ${ans} kr.`],
        [[pay + tot, 'Adderade – växeln är det som blir över.'], [tot, 'Svarade med priset.']], 'kr'),
      steps: (items.length > 1 ? [S('Totalt pris =', tot)] : []).concat([S('Växel =', ans)])
    };
  }

  // ===================================================================
  // 11. Halv, tredjedel och fjärdedel
  // ===================================================================
  const BNAMN = { 2: 'en halv', 3: 'en tredjedel', 4: 'en fjärdedel' };
  function buildEnklaBrak(niva) {
    if (niva === 1) {
      const den = pick([2, 3, 4]), right = BNAMN[den];
      return {
        sig: 'c' + den, kind: 'cirkel',
        task: choiceTask(right, 'Hur stor del av pizzan är färgad?', model('cirkelbrak', { num: 1, den }), shuffle(Object.values(BNAMN)),
          ['Räkna hur många lika stora bitar pizzan är delad i.', `Pizzan har ${den} lika stora bitar, och 1 är färgad.`, `1 av ${den} = ${right}.`],
          Object.fromEntries(Object.values(BNAMN).filter((v) => v !== right).map((v) => [v, 'Räkna bitarna en gång till – alla bitar ska vara lika stora.']))),
        steps: [S('Antal bitar =', den)],
        model: model('cirkelbrak', { num: 1, den, caption: '1 av ' + den + ' bitar' })
      };
    }
    if (niva === 2) {
      const den = pick([2, 3, 4]), k = rnd(2, 8), n = den * k;
      return {
        sig: 'a' + n + den, kind: 'av',
        task: numTask(k, `Hur mycket är ${BNAMN[den]} av ${n}?`, big(`${BNAMN[den]} av ${n}`),
          [`${BNAMN[den]} = dela i ${den} lika stora delar.`, `${n} / ${den}`, `${BNAMN[den]} av ${n} = ${k}.`], [[n - den, 'Drog bort ' + den + ' – det ska delas i ' + den + ' delar.']]),
        steps: [S(`${n} / ${den} =`, k)],
        model: model('stapelmodell', { parts: Array.from({ length: den }, (_, i) => ({ value: 1, label: i === 0 ? '?' : '' })), equal: true, totalLabel: String(n) })
      };
    }
    const dens = shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 3);
    const want = pick(['störst', 'minst']);
    const target = want === 'störst' ? Math.min(...dens) : Math.max(...dens);
    const names = shuffle(['Gwen', 'Miles', 'Peter', 'MJ', 'Ned']).slice(0, 3);
    const right = '1/' + target;
    return {
      sig: want + dens.join(''), kind: 'jmf',
      task: choiceTask(right, `Tre kompisar har varsin lika stor pizza. ${names.map((n, i) => n + ' äter 1/' + dens[i]).join(', ')} av sin. Vem äter ${want} bit? Välj bråket.`, '', dens.map((d) => '1/' + d),
        ['Ju fler bitar en pizza delas i, desto mindre blir varje bit.', `Nämnaren visar hur många bitar pizzan delas i: ${dens.join(', ')}.`, `${want === 'störst' ? 'Färst' : 'Flest'} bitar → ${want} bit: ${right}.`],
        Object.fromEntries(dens.filter((d) => d !== target).map((d) => ['1/' + d, want === 'störst' ? 'Större nämnare betyder mindre bitar.' : 'Mindre nämnare betyder större bitar.']))),
      steps: [S(`Nämnaren för ${want} bit =`, target)],
      model: model('cirkelbrak', { num: 1, den: target, caption: right })
    };
  }

  // ===================================================================
  // 12. Talmönster
  // ===================================================================
  function buildMonster(niva) {
    const step = niva === 1 ? pick([1, 2, 10]) : niva === 2 ? pick([3, 4, 5, 25, -2, -10]) : pick([6, 7, 9, 15, -3, -5, 50]);
    const start = step > 0 ? rnd(0, 20) : rnd(60, 100);
    const seq = Array.from({ length: 4 }, (_, i) => start + i * step);
    const ans = start + 4 * step;
    return {
      sig: start + '_' + step, kind: step > 0 ? 'upp' + niva : 'ned' + niva,
      task: numTask(ans, `Vilket tal kommer sedan?  ${seq.join(', ')}, ?`, big(seq.join(', ') + ', ?'),
        ['Jämför två tal som står bredvid varandra. Hur mycket ändras det?', `Det ${step > 0 ? 'ökar' : 'minskar'} med ${Math.abs(step)} varje gång.`, `${seq[3]} ${step > 0 ? '+' : '−'} ${Math.abs(step)} = ${ans}.`],
        [[seq[3] + 1, 'Lade bara till 1 – kolla hur mycket det ökar.'], [seq[3] - step, 'Gick åt fel håll.']]),
      steps: [S('Hur mycket ändras det varje gång?', Math.abs(step)), S('Nästa tal =', ans)]
    };
  }

  const skills = [
    { skillId: 'ak_talsorter', handbookHtml: '<p>Talet <b>407</b> = 4 hundratal, 0 tiotal, 7 ental.</p><p class="mt-2">En tom plats fylls med 0.</p>', name: 'Tal och talsorter till 1000', ikon: '🔢', generate: fresh(buildTalsorter) },
    { skillId: 'ak_jamfora', handbookHtml: '<p>Fler siffror = större tal (för heltal).</p><p class="mt-2">Lika många siffror? Jämför hundratalen, sedan tiotalen, sedan entalen.</p>', name: 'Jämföra och ordna tal', ikon: '⚖️', generate: fresh(buildJamfora) },
    { skillId: 'ak_tiokompisar', handbookHtml: '<p>Tiokompisar: 1+9, 2+8, 3+7, 4+6, 5+5.</p><p class="mt-2">Till 100: 64 + 6 = 70, 70 + 30 = 100 → 36.</p>', name: 'Tiokompisar och talkamrater', ikon: '🤝', generate: fresh(buildTiokompisar) },
    { skillId: 'ak_add20', handbookHtml: '<p><b>Gå via 10!</b> 8 + 7: 8 + 2 = 10, 10 + 5 = 15.</p><p class="mt-2">13 − 6: 13 − 3 = 10, 10 − 3 = 7.</p>', name: 'Plus och minus inom 20', ikon: '➕', generate: fresh(buildAdd20) },
    { skillId: 'ak_add100', handbookHtml: '<p>Dela upp i tiotal och ental.</p><p class="mt-2">47 + 25: 47 + 20 = 67, 67 + 5 = 72.</p>', name: 'Plus och minus med tvåsiffriga tal', ikon: '🧮', generate: fresh(buildAdd100) },
    { skillId: 'ak_dubbelt', handbookHtml: '<p><b>Dubbelt</b> = talet + talet. <b>Hälften</b> = dela i två lika delar.</p><p class="mt-2">Dubbelt av 36: 60 + 12 = 72.</p>', name: 'Dubbelt och hälften', ikon: '✌️', generate: fresh(buildDubbelt) },
    { skillId: 'ak_tabeller', handbookHtml: '<p>Gånger = lika stora grupper. 4 · 5 = 5 + 5 + 5 + 5 = 20.</p><p class="mt-2">Räkna skutt: 5, 10, 15, 20.</p>', name: 'Multiplikation som grupper', ikon: '✖️', generate: fresh(buildTabeller) },
    { skillId: 'ak_delning', handbookHtml: '<p>Dela lika: 12 kakor på 3 barn → 4 var.</p><p class="mt-2">Tänk: vilket tal gånger 3 blir 12?</p>', name: 'Dela lika (division)', ikon: '➗', generate: fresh(buildDelning) },
    { skillId: 'ak_klockan', handbookHtml: '<p>Långa visaren = minuter, korta = timmar.</p><p class="mt-2"><b>Halv 4</b> = 3:30. <b>Kvart över 2</b> = 2:15. <b>Kvart i 5</b> = 4:45.</p>', name: 'Klockan', ikon: '🕒', generate: fresh(buildKlockan) },
    { skillId: 'ak_pengar', handbookHtml: '<p>Börja med de största valörerna.</p><p class="mt-2">Växel: räkna uppåt från priset till det du betalar med.</p>', name: 'Pengar och växel', ikon: '🪙', generate: fresh(buildPengar) },
    { skillId: 'ak_enkla_brak', handbookHtml: '<p>En halv = 1 av 2 lika delar. En tredjedel = 1 av 3. En fjärdedel = 1 av 4.</p><p class="mt-2">Fler delar → mindre bitar.</p>', name: 'Halv, tredjedel, fjärdedel', ikon: '🍕', generate: fresh(buildEnklaBrak) },
    { skillId: 'ak_monster', handbookHtml: '<p>Hur mycket ändras det mellan två tal bredvid varandra? Gör samma sak igen.</p><p class="mt-2">5, 10, 15, 20 → +5 → 25.</p>', name: 'Talmönster', ikon: '🔁', generate: fresh(buildMonster) }
  ];
  skills.forEach((s) => { s.lgrCategory = 'Grund (åk 1–3)'; s.handbookHtml = s.handbookHtml || ''; });

  // Förkunskaper: vilka grundområden varje distrikt (och vissa delmoment) bygger på
  const PREREQ_DISTRICT = {
    level1: ['ak_talsorter', 'ak_jamfora'], d2_midtown: ['ak_add100', 'ak_add20', 'ak_tiokompisar'], d3_chinatown: ['ak_tabeller', 'ak_delning', 'ak_dubbelt'],
    level3: ['ak_monster', 'ak_add100'], d5_brooklyn: ['ak_enkla_brak', 'ak_delning'], level2: ['ak_add100', 'ak_jamfora'], d7_hamnen: ['ak_add100', 'ak_tabeller'],
    level4: ['ak_add100', 'ak_jamfora', 'ak_enkla_brak'], d9_wallstreet: ['ak_talsorter', 'ak_tiokompisar', 'ak_pengar'], d10_queens: ['ak_tabeller', 'ak_add100'],
    level5: ['ak_tabeller', 'ak_delning', 'ak_monster'], level6: ['ak_add100', 'ak_tabeller', 'ak_delning']
  };
  // Delmoment-id → grundområden (första som inte sitter väljs). Ordningen spelar roll.
  const PREREQ_SKILL = [
    [/klock|tidsskillnad|tidsenheter/, ['ak_klockan']],
    [/^ps_tabell|monster|patterns|regel|prog_loops/, ['ak_monster', 'ak_add100']],
    [/^br_|brak/, ['ak_enkla_brak', 'ak_delning']],
    [/vaxel|money/, ['ak_pengar', 'ak_add100']],
    [/kompis/, ['ak_tiokompisar', 'ak_add100']],
    [/tiondelar/, ['ak_talsorter', 'ak_enkla_brak']],
    [/negativ/, ['ak_jamfora', 'ak_add20']],
    [/talsorter|storleksordna|avrunda|romerska|tallinje|gange10/, ['ak_talsorter', 'ak_jamfora']],
    [/division|md_text/, ['ak_delning', 'ak_tabeller']],
    [/tabeller|md_huvud|mult/, ['ak_tabeller', 'ak_dubbelt']],
    [/huvud_add|huvud_sub|skriftlig_add|skriftlig_sub|overslag|textuppgifter/, ['ak_add100', 'ak_add20', 'ak_tiokompisar']],
    [/area|omkrets|rutor|parallellogram|sammansatt/, ['ak_tabeller', 'ak_add100']]
  ];
  function prereqsFor(skillId, levelId) {
    for (const [re, list] of PREREQ_SKILL) if (re.test(skillId)) return list;
    return PREREQ_DISTRICT[levelId] || ['ak_add100'];
  }

  window.SPIDER_AKADEMI = { id: 'akademin', districtName: 'Spindelakademin', skills, prereqsFor };
})();
