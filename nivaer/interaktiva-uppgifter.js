/* Operation Rädda Spider-Man – uppgifter där eleven svarar i en interaktiv modell (dra, klicka, måla).
   Ungefär 4 av 10 uppgifter i delmomenten nedan blir interaktiva. Laddas efter kampanj.js. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K || !window.SPIDER_LEVELS) return;
  const { rnd, pick, shuffle, S, sv, fresh } = K;
  const norm = (v) => String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
  function ivTask(ans, prompt, cfg, hints, rules, type) {
    const map = {}; (rules || []).forEach((r) => { if (norm(r[0]) !== norm(ans)) map[norm(r[0])] = r[1]; });
    return {
      prompt, visualHtml: '', inputType: type || 'number', choices: null, correctAnswer: String(ans), acceptAnswers: [], unit: '', hints, interactive: cfg,
      detectMisconception: (u) => (norm(u) === norm(ans) ? null : (map[norm(u)] || null)), rules: []
    };
  }
  const H = (a, b, c) => [a, b, c];

  // 1. Negativa tal på tallinjen
  function bNeg(niva) {
    const step = niva === 3 ? 0.5 : 1, lim = niva === 1 ? 10 : niva === 2 ? 20 : 5;
    let v = niva === 3 ? -rnd(1, 9) / 2 : -rnd(1, lim - 1);
    if (niva === 2 && pick([0, 1])) v = -v;
    const le = niva === 2 ? 5 : 2;
    return { sig: 'n' + v, kind: 'neg' + niva,
      task: ivTask(v, `Placera talet ${sv(v)} på tallinjen.`, { type: 'tallinje', min: -lim, max: lim, step, labelEvery: le },
        H('Negativa tal ligger till vänster om 0. Ju längre till vänster, desto mindre.', `Börja vid 0 och gå ${sv(Math.abs(v))} steg åt ${v < 0 ? 'vänster' : 'höger'}.`, `${sv(v)} ligger ${sv(Math.abs(v))} steg ${v < 0 ? 'till vänster' : 'till höger'} om 0.`),
        [[-v, v < 0 ? 'Negativa tal ligger till VÄNSTER om 0.' : 'Positiva tal ligger till höger om 0.'], [v + step, 'Ett steg fel – räkna stegen från 0 igen.'], [v - step, 'Ett steg fel – räkna stegen från 0 igen.']]),
      steps: [S('Hur många steg från 0?', sv(Math.abs(v)))] };
  }
  // 2. Tallinjer med olika gradering
  function bGrad(niva) {
    const s = niva === 1 ? pick([2, 5, 10]) : niva === 2 ? pick([25, 50, 100]) : pick([20, 200, 250]);
    let k = rnd(1, 9); if (k === 5) k = 6;
    const v = k * s;
    return { sig: 'g' + s + k, kind: 'grad' + niva,
      task: ivTask(v, `Placera talet ${v} på tallinjen. Kolla först hur mycket varje streck är värt.`, { type: 'tallinje', min: 0, max: 10 * s, step: s, labelEvery: 5 },
        H('Ta reda på graderingen: mellan två siffror finns lika stora steg.', `Från 0 till ${5 * s} är det 5 streck. Varje streck = ${s}.`, `${v} / ${s} = ${k} streck från 0.`),
        [[v + s, 'Ett streck för långt.'], [v - s, 'Ett streck för kort.'], [k, 'Varje streck är ' + s + ', inte 1.']]),
      steps: [S('Ett streck är värt', s), S('Antal streck från 0 =', k)] };
  }
  // 3. Decimaltal på tallinjen
  function bDec(niva) {
    if (niva < 3) {
      const max = niva === 1 ? 1 : 2, k = rnd(1, max * 10 - 1);
      if (k % 10 === 0) return bDec(niva);
      const v = k / 10;
      return { sig: 'd' + v, kind: 'dec' + niva,
        task: ivTask(v, `Placera ${sv(v)} på tallinjen.`, { type: 'tallinje', min: 0, max, step: 0.1, labelEvery: 10 },
          H('Mellan två heltal finns 10 tiondelar.', `${sv(v)} = ${Math.floor(v)} hel och ${k % 10} tiondelar.`, `Gå ${k} små steg från 0.`),
          [[Math.round((Math.floor(v) + (k % 10) / 100) * 1000) / 1000, 'Tiondelar, inte hundradelar.']]),
        steps: [S('Antal tiondelar från 0 =', k)] };
    }
    const a = rnd(10, 39) / 10, j = rnd(1, 9), v = Math.round((a + j / 100) * 1000) / 1000;
    return { sig: 'h' + v, kind: 'hund',
      task: ivTask(v, `Placera ${sv(v)} på tallinjen (zoomad mellan ${sv(a)} och ${sv(Math.round((a + 0.1) * 100) / 100)}).`, { type: 'tallinje', min: a, max: Math.round((a + 0.1) * 100) / 100, step: 0.01, labelEvery: 5 },
        H('Linjen visar bara en tiondel – delad i 10 hundradelar.', `${sv(v)} är ${j} hundradelar efter ${sv(a)}.`, `Gå ${j} streck från ${sv(a)}.`), []),
      steps: [S(`Hundradelar efter ${sv(a)} =`, j)] };
  }
  // 4. Bråk på tallinjen
  function bBrTal(niva) {
    const den = niva === 1 ? pick([2, 4]) : pick([3, 5, 6, 8]), max = niva === 3 ? 2 : 1;
    let k = rnd(1, den * max - 1); if (k % den === 0) k++;
    const ans = `${k}/${den}`;
    return { sig: 'b' + ans, kind: 'brt' + niva,
      task: ivTask(ans, `Placera bråket ${ans} på tallinjen.`, { type: 'tallinje', min: 0, max, step: 1 / den, den },
        H(`Varje hel är delad i ${den} lika delar.`, `${ans} = ${k} steg om 1/${den} från 0.`, `Gå ${k} små steg från 0.`),
        [[`${den - k}/${den}`, 'Räknade från fel håll – börja vid 0.'], [`${k + 1}/${den}`, 'Ett steg för långt.'], [`${k - 1}/${den}`, 'Ett steg för kort – räkna stegen, inte strecken.']], 'text'),
      steps: [S('Antal små steg från 0 =', k)] };
  }
  // 5. Färga bråkdel av pizzan
  function bPizza(niva) {
    const den = niva === 1 ? pick([2, 3, 4]) : niva === 2 ? pick([5, 6, 8]) : pick([10, 12]);
    const num = rnd(1, den - 1);
    if (niva === 3 && pick([0, 1])) {
      const g = pick([2, 3, 4].filter((x) => den % x === 0)), sm = den / g, n2 = rnd(1, g - 1);
      return { sig: 'l' + den + g + n2, kind: 'likv',
        task: ivTask(n2 * sm, `Pizzan har ${den} bitar. Färga ${n2}/${g} av pizzan.`, { type: 'brak', den },
          H(`${n2}/${g} betyder ${n2} av ${g} lika stora delar.`, `1/${g} av ${den} bitar = ${sm} bitar.`, `${n2}/${g} = ${n2 * sm}/${den}. Färga ${n2 * sm} bitar.`),
          [[n2, `Färgade ${n2} bitar – men varje ${g}-del är ${sm} bitar.`]]),
        steps: [S(`1/${g} av ${den} =`, sm), S('Bitar att färga =', n2 * sm)] };
    }
    return { sig: 'p' + den + num, kind: 'piz' + niva,
      task: ivTask(num, `Färga ${num}/${den} av pizzan.`, { type: 'brak', den },
        H('Nämnaren (nedre talet) säger hur många bitar pizzan har.', `Pizzan har ${den} bitar. Täljaren säger hur många som ska färgas.`, `Färga ${num} bitar.`),
        [[den - num, 'Färgade de bitar som INTE skulle färgas.'], [den, 'Färgade hela pizzan.']]),
      steps: [S('Antal bitar att färga =', num)] };
  }
  // 6. Procent i hundrarutan
  function bProcent(niva) {
    if (niva === 3) {
      const p = pick([10, 20, 30, 40, 60, 80]), tot = 50, n = tot * p / 100;
      return { sig: 'q' + p, kind: 'p50',
        task: ivTask(n, `Rutnätet har 50 rutor. Måla ${p} % av rutorna.`, { type: 'rutor', w: 10, h: 5, showValue: true },
          H('Procent betyder hundradelar. Här finns bara 50 rutor.', `10 % av 50 = 5 rutor.`, `${p} % av 50 = ${n} rutor.`),
          [[p, `Det finns bara 50 rutor – ${p} % av 50 är hälften av ${p}.`]]),
        steps: [S('10 % av 50 =', 5), S(`${p} % av 50 =`, n)] };
    }
    const asBrak = niva === 2 && pick([0, 1]);
    const p = asBrak ? pick([25, 50, 75, 20, 40]) : rnd(11, 89);
    const br = { 25: '1/4', 50: '1/2', 75: '3/4', 20: '1/5', 40: '2/5' }[p];
    return { sig: 'r' + p + asBrak, kind: asBrak ? 'brak' : 'pct',
      task: ivTask(p, asBrak ? `Måla ${br} av hundrarutan.` : `Måla ${p} % av hundrarutan.`, { type: 'rutor', w: 10, h: 10, showValue: true },
        H(asBrak ? `Hundrarutan har 100 rutor. Hur många är ${br} av 100?` : 'Hundrarutan har 100 rutor. Procent = hundradelar.', asBrak ? `100 / ${br.split('/')[1]} · ${br.split('/')[0]}` : `${p} % = ${p} av 100 rutor. Måla hela rader (10) först.`, `Måla ${p} rutor.`),
        asBrak ? [[Number(br.split('/')[0]), 'Målade täljaren – ' + br + ' av 100 rutor är fler.']] : []),
      steps: [S('Antal rutor =', p)] };
  }
  // 7. Area med rutor
  function bArea(niva) {
    if (niva === 2) {
      const a = rnd(2, 5), b = rnd(3, 7);
      return { sig: 'rk' + a + b, kind: 'rekt',
        task: ivTask(a * b, `Måla en rektangel som är ${a} rutor hög och ${b} rutor bred.`, { type: 'rutor', w: 8, h: 6, showValue: true },
          H('Måla en rad i taget.', `En rad har ${b} rutor. Det ska vara ${a} rader.`, `${a} · ${b} = ${a * b} rutor.`), [[2 * (a + b), 'Det är omkretsen – arean är alla rutor inuti.']]),
        steps: [S('Area (rutor) =', a * b)] };
    }
    const per = niva === 3 ? pick([2, 4]) : 1, n = rnd(6, 16), area = n * per;
    return { sig: 'a' + n + per, kind: 'fri' + niva,
      task: ivTask(n, per === 1 ? `Måla en egen figur med arean ${area} rutor.` : `Varje ruta är ${per} cm². Måla en figur med arean ${area} cm².`, { type: 'rutor', w: 8, h: 6, showValue: true },
        H('Arean är antalet rutor som figuren täcker.', per === 1 ? `Figuren ska täcka ${area} rutor – vilken form som helst.` : `${area} cm² / ${per} cm² per ruta.`, `Måla ${n} rutor.`), per > 1 ? [[area, `Varje ruta är ${per} cm² – du behöver färre rutor.`]] : []),
      steps: [S('Antal rutor =', n)] };
  }
  // 8. Multiplikation i rutnät
  function bMult(niva) {
    const a = niva === 1 ? rnd(2, 4) : rnd(3, 7), b = niva === 1 ? pick([2, 5, 10]) : rnd(3, 9);
    if (b > 10 || a > 10) return bMult(niva);
    return { sig: 'm' + a + b, kind: 'mult' + niva,
      task: ivTask(a * b, `Visa ${a} · ${b} i rutnätet: måla ${a} rader med ${b} rutor i varje.`, { type: 'rutor', w: 10, h: 8, showValue: true },
        H('Måla en rad med rätt antal rutor. Gör sedan likadana rader.', `${a} rader · ${b} rutor.`, `${a} · ${b} = ${a * b}.`), [[a + b, 'Lade ihop – det ska vara rader GÅNGER rutor.']]),
      steps: [S(`${a} · ${b} =`, a * b)] };
  }
  // 9. Ställ klockan
  const HN = (h) => ((h - 1 + 12) % 12) + 1;
  function say(h, m) {
    if (m === 0) return `klockan ${HN(h)}`; if (m === 30) return `halv ${HN(h + 1)}`; if (m === 15) return `kvart över ${HN(h)}`; if (m === 45) return `kvart i ${HN(h + 1)}`;
    if (m < 30) return m === 25 ? `fem i halv ${HN(h + 1)}` : `${{ 5: 'fem', 10: 'tio', 20: 'tjugo' }[m]} över ${HN(h)}`;
    return m === 35 ? `fem över halv ${HN(h + 1)}` : `${{ 40: 'tjugo', 50: 'tio', 55: 'fem' }[m]} i ${HN(h + 1)}`;
  }
  function bKlocka(niva) {
    const h = rnd(1, 12), m = pick(niva === 1 ? [0, 30] : niva === 2 ? [15, 45, 30] : [5, 10, 20, 25, 35, 40, 50, 55]);
    const ans = `${h}:${String(m).padStart(2, '0')}`;
    const rules = [[`${HN(h + 1)}:${String(m).padStart(2, '0')}`, m >= 30 ? `${say(h, m)} betyder att det är KVAR till ${HN(h + 1)} – den korta visaren har inte kommit fram till ${HN(h + 1)} än.` : 'Den korta visaren pekar på fel timme.']];
    rules.push([`x:${String(m).padStart(2, '0')}`, m ? `Minutvisaren står rätt! Men den korta visaren ska ha gått ${m < 30 ? 'en liten bit' : 'en bra bit'} förbi ${HN(h)} – inte stå på ett helt klockslag.` : 'Den korta visaren ska peka rakt på timmen.']);
    if (m) rules.push([`${HN(h)}:${String((60 - m) % 60).padStart(2, '0')}`, 'Den långa visaren står på fel sida – titta på hur många minuter det är kvar eller efter.']);
    return { sig: 'k' + ans, kind: 'k' + niva,
      task: ivTask(ans, `Ställ klockan så att den visar ${say(h, m)}.`, { type: 'klocka' },
        H('Den långa blå visaren visar minuter, den korta röda visar timmar.', m === 0 ? 'Långa visaren på 12. Korta visaren rakt på timmen.' : m === 30 ? `Långa visaren på 6. Halv ${HN(h + 1)} = korta visaren mitt emellan ${HN(h)} och ${HN(h + 1)}.` : `Långa visaren pekar på ${m / 5} (${m} minuter). Korta visaren har gått en bit förbi ${HN(h)}.`, `Klockan ska visa ${h}:${String(m).padStart(2, '0')}.`),
        rules, 'text'),
      steps: [S('Minuter efter hel timme =', m)] };
  }
  // 10. Rita vinkeln med gradskivan
  function bVinkel(niva) {
    const v = niva === 1 ? pick([30, 45, 60, 90]) : niva === 2 ? rnd(2, 17) * 10 : rnd(3, 34) * 5;
    return { sig: 'v' + v, kind: 'v' + niva,
      task: ivTask(v, `Rita en vinkel som är ${v}°.`, { type: 'gradskiva' },
        H('Den gula strålen ligger på 0°. Vrid den rosa strålen moturs.', v < 90 ? `${v}° är mindre än en rät vinkel (90°) – spetsig.` : v > 90 ? `${v}° är större än 90° – trubbig.` : '90° är en rät vinkel.', `Dra den rosa strålen till ${v} på skalan.`),
        [[180 - v, 'Läste på fel skala – börja räkna från den gula strålen (0°).']]),
      steps: [S('Vinkeln =', v)] };
  }
  // 11. Spegla genom att klicka
  function bSpegla(niva) {
    const dir = niva === 1 ? 'v' : pick(['v', 'h']), at = rnd(4, 6), a = rnd(Math.max(1, at - 4, 2 * at - 9), at), b = rnd(2, 9);
    const p = dir === 'v' ? [a, b] : [b, a];
    const mir = dir === 'v' ? [2 * at - p[0] + 1, p[1]] : [p[0], 2 * at - p[1] + 1];
    const ans = `${mir[0]},${mir[1]}`;
    const near = dir === 'v' ? [`${mir[0] + 1},${mir[1]}`, `${mir[0] - 1},${mir[1]}`] : [`${mir[0]},${mir[1] + 1}`, `${mir[0]},${mir[1] - 1}`];
    return { sig: 's' + dir + at + p.join(), kind: 's' + dir,
      task: ivTask(ans, 'Klicka på rutan där den gula rutans spegelbild hamnar.', { type: 'cell', n: 10, line: { dir, at }, pts: [p] },
        H('Spegelbilden ligger lika långt från spegellinjen, på andra sidan.', `Räkna rutorna från den gula rutan till linjen: ${dir === 'v' ? at - p[0] + 1 : at - p[1] + 1}.`, `Spegelbilden: kolumn ${mir[0]}, rad ${mir[1]}.`),
        [[`${p[0]},${p[1]}`, 'Spegelbilden ligger på andra sidan linjen.'], [near[0], 'En ruta för långt.'], [near[1], 'En ruta för kort – börja räkna direkt vid linjen.']], 'text'),
      steps: [S(dir === 'v' ? 'Kolumn =' : 'Rad =', dir === 'v' ? mir[0] : mir[1])] };
  }
  // 12. Fyll mätglaset
  function bMatglas(niva) {
    if (niva === 3) {
      const dl = rnd(2, 9);
      return { sig: 'dl' + dl, kind: 'dl',
        task: ivTask(dl * 100, `Fyll mätglaset med ${dl} dl. Glaset visar milliliter (ml).`, { type: 'matglas', max: 1000, step: 50, labelEvery: 200 },
          H('1 dl = 100 ml.', `${dl} dl = ${dl} · 100 ml.`, `Fyll till ${dl * 100} ml.`), [[dl * 10, '1 dl är 100 ml, inte 10 ml.'], [dl, 'Glaset visar ml – gör om dl till ml först.']]),
        steps: [S(`${dl} dl = ? ml`, dl * 100)] };
    }
    const max = niva === 1 ? 500 : 1000, step = niva === 1 ? 50 : 50, le = niva === 1 ? 100 : 200;
    let v = rnd(1, max / step - 1) * step; if (v % le === 0 && niva === 2) v += step;
    return { sig: 'ml' + v + niva, kind: 'ml' + niva,
      task: ivTask(v, `Fyll mätglaset till ${v} ml.`, { type: 'matglas', max, step, labelEvery: le },
        H('Titta på skalan: hur många ml är varje litet streck?', `Mellan ${le} och ${2 * le} finns ${le / step} steg – varje steg är ${step} ml.`, `Fyll till ${v} ml.`), [[v + step, 'Ett streck för högt.'], [v - step, 'Ett streck för lågt.']]),
      steps: [S('Ett streck är värt (ml)', step), S('Fyll till (ml)', v)] };
  }
  // 13. Rita stapeln
  function bStapel(niva) {
    const cats = shuffle(['Fotboll', 'Simning', 'Dans', 'Gaming', 'Ridning', 'Hockey']).slice(0, 4).map((c) => c.slice(0, 7));
    const step = niva === 1 ? 2 : niva === 2 ? 5 : 10, max = step * 10;
    const vals = cats.map(() => rnd(1, 10) * step), idx = rnd(0, 3);
    const tbl = `<table class="mx-auto text-sm font-math border-collapse"><tr>${cats.map((c, i) => `<th class="px-3 py-1 border border-slate-600 ${i === idx ? 'bg-amber-900/60 text-amber-200' : 'bg-slate-800 text-cyan-200'}">${c}</th>`).join('')}</tr><tr>${vals.map((v) => `<td class="px-3 py-1 border border-slate-600 text-center text-slate-100">${v}</td>`).join('')}</tr></table>`;
    const t = ivTask(vals[idx], `Tabellen visar klassens röster. Rita stapeln för ${cats[idx]}.`, { type: 'stapel', cats, vals, idx, step, max },
      H('Läs värdet i tabellen. Leta upp samma värde på y-axeln.', `${cats[idx]} har ${vals[idx]} röster. Varje linje på axeln är ${step}.`, `Dra stapeln till ${vals[idx]}.`),
      [[vals[idx] + step, 'En linje för högt.'], [vals[idx] - step, 'En linje för lågt.'], [vals[idx] / step, 'Räknade linjer – varje linje är ' + step + '.']]);
    t.visualHtml = tbl;
    return { sig: 'st' + vals.join() + idx, kind: 'st' + niva, task: t, steps: [S('Stapelns höjd =', vals[idx])] };
  }
  // 14. Sätt ut punkten
  function bKoord(niva) {
    const step = niva === 2 ? 2 : 1, n = 8;
    if (niva === 3) {
      const ax = rnd(1, 4), ay = rnd(1, 4), dx = rnd(1, 3), dy = rnd(1, 3);
      const ans = `${ax + dx},${ay + dy}`;
      return { sig: 'f' + ax + ay + dx + dy, kind: 'flytt',
        task: ivTask(ans, `Sätt ut punkten som ligger ${dx} steg till höger och ${dy} steg upp från A.`, { type: 'koordinat', n, step: 1, pts: [[ax, ay, 'A']] },
          H(`A har koordinaterna (${ax}, ${ay}).`, `Höger ändrar x: ${ax} + ${dx}. Upp ändrar y: ${ay} + ${dy}.`, `Punkten (${ax + dx}, ${ay + dy}).`),
          [[`${ax + dy},${ay + dx}`, 'Höger och upp blev omkastade.'], [`${dx},${dy}`, 'Räknade från origo i stället för från A.']], 'text'),
        steps: [S('x =', ax + dx), S('y =', ay + dy)] };
    }
    const x = rnd(1, n) * step, y = rnd(1, n) * step;
    if (x === y) return bKoord(niva);
    return { sig: 'p' + x + y + niva, kind: 'pt' + niva,
      task: ivTask(`${x},${y}`, `Sätt ut punkten (${x}, ${y}) i koordinatsystemet.`, { type: 'koordinat', n, step },
        H('Det första talet är x (åt höger), det andra är y (uppåt).', step > 1 ? `Varje ruta är ${step}. Gå ${x / step} rutor höger och ${y / step} rutor upp.` : `Gå ${x} steg höger och ${y} steg upp.`, `Punkten (${x}, ${y}).`),
        [[`${y},${x}`, 'x och y blev omkastade – x (höger) kommer först.'], [`${x / step},${y / step}`, 'Varje ruta är ' + step + ', inte 1.']], 'text'),
      steps: [S('x =', x), S('y =', y)] };
  }

  const WRAP = {
    tal_negativa: bNeg, tal_tallinje_gradering: bGrad, dec_tiondelar: bDec, br_tallinje: bBrTal, br_del_helhet: bPizza,
    pct_hur_manga: bProcent, geo_rutor: bArea, md_tabeller: bMult, mt_klockan: bKlocka, geo_gradskiva: bVinkel,
    geo_spegla: bSpegla, mt_volym: bMatglas, stat_rita: bStapel, rel_coordinates: bKoord
  };
  const RATE = 0.4;
  window.SPIDER_IV_TASKS = {};
  window.SPIDER_LEVELS.forEach((l) => (l.skills || []).forEach((sk) => {
    const b = WRAP[sk.skillId];
    if (!b) return;
    const gen = fresh(b), orig = sk.generate;
    window.SPIDER_IV_TASKS[sk.skillId] = gen;
    sk.generate = function (opts) { return !(opts && opts.noInteractive) && (window.__ivForce || (!window.__ivOff && Math.random() < RATE)) ? gen(opts) : orig(opts); };
  }));
})();
