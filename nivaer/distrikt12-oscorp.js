/* Operation Rädda Spider-Man – Distrikt 12 Oscorp Tower: problemlösningsstrategier och frågeställningar (Säsong 3, finalen).
   Läggs till i det befintliga distriktet level6. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, fmt, big, numTask, choiceTask, fresh, hl } = K;
  const NAMN = ['Gwen', 'Miles', 'Peter', 'MJ', 'Ned', 'Kamala', 'Liam', 'Sara', 'Ali', 'Ebba'];
  const two = () => { const a = shuffle(NAMN); return [a[0], a[1], a[2]]; };

  // ===================================================================
  // 1. Rita en bild (stapelmodell)
  // ===================================================================
  function buildRitaBild(niva) {
    const [A, B, C] = two();
    if (niva === 1) {
      const k = pick([2, 3, 4]), x = rnd(4, 15), tot = x * (1 + k);
      return {
        sig: 'k' + k + x, kind: 'ggr',
        task: numTask(x, `${B} har ${k === 2 ? 'dubbelt' : k + ' gånger'} så många Oscorp-nyckelkort som ${A}. Tillsammans har de ${tot}. Hur många har ${A}?`, '',
          [`Rita en bild: ${A} är 1 bit, ${B} är ${k} lika stora bitar.`, `Tillsammans ${1 + k} bitar = ${tot}. En bit = ${tot} / ${1 + k}.`, `En bit = ${x}. ${A} har ${x}.`],
          [[tot / 2, 'Delade med 2 – men det är ' + (1 + k) + ' lika stora bitar.'], [x * k, `Svarade med ${B}s antal.`]]),
        steps: [S('Antal bitar totalt =', 1 + k), S(`${tot} / ${1 + k} =`, x)],
        model: model('stapelmodell', { parts: Array.from({ length: 1 + k }, (_, i) => ({ value: 1, label: i === 0 ? A : B })), equal: true, totalLabel: 'Totalt ' + tot })
      };
    }
    if (niva === 2) {
      const d = rnd(3, 15), x = rnd(5, 30), tot = 2 * x + d;
      return {
        sig: 'd' + d + x, kind: 'diff',
        task: numTask(x, `${B} har ${d} fler kort än ${A}. Tillsammans har de ${tot}. Hur många har ${A}?`, '',
          [`Rita två staplar: ${A} och ${B}. ${B}s stapel är lika lång plus en bit på ${d}.`, `Ta bort extrabiten: ${tot} − ${d} = ${tot - d}. Då är staplarna lika långa.`, `${tot - d} / 2 = ${x}.`],
          [[(tot) / 2, 'Delade direkt med 2 – ta först bort skillnaden.'], [x + d, `Svarade med ${B}s antal.`]]),
        steps: [S(`${tot} − ${d} =`, tot - d), S(`${tot - d} / 2 =`, x)],
        model: model('stapelmodell', { parts: [{ value: x, label: A }, { value: x, label: B }, { value: d, label: '+' + d, shade: true }], totalLabel: 'Totalt ' + tot })
      };
    }
    const k = pick([2, 3]), d = rnd(2, 9), x = rnd(4, 14), tot = x + k * x + x + d;
    return {
      sig: 't' + k + d + x, kind: 'tre',
      task: numTask(x, `${B} har ${k === 2 ? 'dubbelt' : 'tre gånger'} så många kort som ${A}. ${C} har ${d} fler än ${A}. Tillsammans har de ${tot}. Hur många har ${A}?`, '',
        [`Rita en bild med ${A} som 1 bit. ${B} = ${k} bitar. ${C} = 1 bit + ${d}.`, `Totalt ${2 + k} bitar + ${d} = ${tot}. Ta bort ${d}: ${tot - d}.`, `${tot - d} / ${2 + k} = ${x}.`],
        [[Math.round((tot / (2 + k)) * 100) / 100, 'Glömde ta bort de ' + d + ' extra först.']]),
      steps: [S('Antal bitar =', 2 + k), S(`${tot} − ${d} =`, tot - d), S('En bit =', x)],
      model: model('stapelmodell', { parts: [{ value: x, label: A }].concat(Array.from({ length: k }, () => ({ value: x, label: B }))).concat([{ value: x, label: C }, { value: d, label: '+' + d, shade: true }]), totalLabel: 'Totalt ' + tot })
    };
  }

  // ===================================================================
  // 2. Gissa och pröva
  // ===================================================================
  function buildGissaProva(niva) {
    if (niva === 1) {
      const b = rnd(3, 20), d = rnd(2, 12), a = b + d;
      return {
        sig: 's' + a + b, kind: 'sd',
        task: numTask(a, `Två tal har summan ${a + b} och skillnaden ${d}. Vilket är det största talet?`, '',
          ['Gissa ett tal, räkna ut det andra och kontrollera. Justera gissningen.', `Om talen vore lika stora skulle båda vara ${sv((a + b) / 2)}. Det största är ${sv(d / 2)} mer än det.`, `${a} + ${b} = ${a + b} och ${a} − ${b} = ${d}. Det största talet är ${a}.`],
          [[b, 'Svarade med det minsta talet.'], [a + b - d, 'Drog bara bort skillnaden.']]),
        steps: [S('Det minsta talet =', b), S('Det största talet =', a)]
      };
    }
    if (niva === 2) {
      let a, b; do { a = rnd(2, 12); b = rnd(2, 12); } while (a === b);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      return {
        sig: 'p' + lo + hi, kind: 'sp',
        task: numTask(lo, `Två tal har summan ${a + b} och produkten ${a * b}. Vilket är det minsta talet?`, '',
          ['Gör en lista med tal som har rätt summa och pröva produkten.', `Pröva par som blir ${a + b} tillsammans: 1 och ${a + b - 1}, 2 och ${a + b - 2} … tills produkten blir ${a * b}.`, `${lo} · ${hi} = ${a * b}. Det minsta talet är ${lo}.`],
          [[hi, 'Svarade med det största talet.']]),
        steps: [S('Det största talet =', hi), S('Det minsta talet =', lo)]
      };
    }
    const sp = rnd(2, 9), fl = rnd(2, 9), n = sp + fl, legs = 8 * sp + 6 * fl;
    return {
      sig: 'b' + sp + fl, kind: 'ben',
      task: numTask(sp, `I Doc Ocks terrarium finns ${n} djur: spindlar (8 ben) och skalbaggar (6 ben). Tillsammans har de ${legs} ben. Hur många spindlar finns det?`, '',
        ['Gissa ett antal spindlar. Resten är skalbaggar. Räkna benen och justera.', `Om alla vore skalbaggar: ${n} · 6 = ${n * 6} ben. Varje spindel ger 2 ben extra. Det saknas ${legs - n * 6} ben.`, `${legs - n * 6} / 2 = ${sp} spindlar. Kontroll: ${sp} · 8 + ${fl} · 6 = ${legs}.`],
        [[fl, 'Svarade med antalet skalbaggar.']]),
      steps: [S('Ben om alla vore skalbaggar =', n * 6), S('Ben som saknas =', legs - n * 6), S('Spindlar =', sp)]
    };
  }

  // ===================================================================
  // 3. Göra en tabell
  // ===================================================================
  function tabell(rows) {
    return `<table class="mx-auto text-sm border border-white/20">${rows.map((r, i) => `<tr class="${i ? 'border-t border-white/10' : ''}">${r.map((c, j) => `<${j ? 'td' : 'th'} class="px-2.5 py-1 ${j ? 'text-center border-l border-white/10' : 'text-left text-slate-300'}">${c}</${j ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table>`;
  }
  function buildTabell(niva) {
    const [A, B] = two();
    if (niva === 1) {
      const start = rnd(1, 6) * 10, save = pick([5, 10, 15, 20, 25]), w = rnd(4, 9), ans = start + save * w;
      return {
        sig: 'a' + start + save + w, kind: 'fram',
        task: numTask(ans, `${A} har ${start} kr och sparar ${save} kr varje vecka. Hur mycket har ${A} efter ${w} veckor?`, tabell([['Vecka', 0, 1, 2, 3, '…'], ['Kr', start, start + save, start + 2 * save, '?', '…']]),
          ['Gör en tabell: vecka för vecka. Varje vecka kommer det till lika mycket.', `Efter ${w} veckor har det kommit till ${w} · ${save} = ${save * w} kr.`, `${start} + ${save * w} = ${ans} kr.`],
          [[save * w, `Glömde de ${start} kr som ${A} hade från början.`], [start + save * (w - 1), 'Räknade en vecka för lite.']], 'kr'),
        steps: [S(`${w} · ${save} =`, save * w), S(`${start} + ${save * w} =`, ans)]
      };
    }
    if (niva === 2) {
      const start = rnd(1, 6) * 10, save = pick([10, 15, 20, 25]), w = rnd(4, 10), goal = start + save * w;
      return {
        sig: 'b' + start + save + w, kind: 'bak',
        task: numTask(w, `${A} har ${start} kr och sparar ${save} kr i veckan till en skateboard för ${goal} kr. Efter hur många veckor har ${A} råd?`, tabell([['Vecka', 0, 1, 2, '…'], ['Kr', start, start + save, start + 2 * save, '…']]),
          ['Fortsätt tabellen tills du når priset – eller räkna hur mycket som saknas.', `Det saknas ${goal} − ${start} = ${goal - start} kr.`, `${goal - start} / ${save} = ${w} veckor.`],
          [[Math.round(goal / save * 100) / 100, `Glömde de ${start} kr ${A} hade från början.`]], 'veckor'),
        steps: [S('Det som saknas =', goal - start), S('Antal veckor =', w)]
      };
    }
    const sa = pick([5, 10]), sb = sa + pick([5, 10, 15]), w = rnd(3, 8), startA = (sb - sa) * w;
    return {
      sig: 'c' + sa + sb + w, kind: 'mot',
      task: numTask(w, `${A} har ${startA} kr och sparar ${sa} kr i veckan. ${B} har 0 kr och sparar ${sb} kr i veckan. Efter hur många veckor har de lika mycket?`, tabell([['Vecka', 0, 1, 2, '…'], [A, startA, startA + sa, startA + 2 * sa, '…'], [B, 0, sb, 2 * sb, '…']]),
        ['Gör en tabell med en rad för var och en. Fyll på vecka för vecka.', `${B} knappar in ${sb - sa} kr varje vecka. Försprånget är ${startA} kr.`, `${startA} / ${sb - sa} = ${w} veckor. Då har båda ${startA + sa * w} kr.`],
        [[startA + sa * w, 'Svarade med beloppet – frågan gäller antal veckor.']], 'veckor'),
      steps: [S('Hur mycket knappar ' + B + ' in per vecka?', sb - sa), S('Antal veckor =', w)]
    };
  }

  // ===================================================================
  // 4. Leta mönster
  // ===================================================================
  const MON = [
    { txt: 'Bord ställs på rad. 1 bord har plats för 4 stolar, 2 bord för 6, 3 bord för 8.', a: 2, b: 2, what: 'stolar', item: 'bord' },
    { txt: 'Spider-Man bygger trianglar av nätsträngar i en rad. 1 triangel kräver 3 strängar, 2 trianglar 5, 3 trianglar 7.', a: 2, b: 1, what: 'strängar', item: 'trianglar' },
    { txt: 'Doc Ock bygger kvadrater av stålbalkar i en rad. 1 kvadrat kräver 4 balkar, 2 kvadrater 7, 3 kvadrater 10.', a: 3, b: 1, what: 'balkar', item: 'kvadrater' },
    { txt: 'Ett staket byggs i delar. 1 del har 5 stolpar, 2 delar har 9, 3 delar har 13.', a: 4, b: 1, what: 'stolpar', item: 'delar' }
  ];
  function buildMonster(niva) {
    const M = pick(MON), f = (n) => M.a * n + M.b;
    if (niva === 3) {
      const n = rnd(8, 25), tot = f(n);
      return {
        sig: M.what + 'r' + n, kind: 'bak',
        task: numTask(n, `${M.txt} Hur många ${M.item} kan man bygga med ${tot} ${M.what}?`, '',
          ['Hitta regeln: hur många fler ' + M.what + ' behövs för varje ny figur?', `Regeln: ${M.a} · antal + ${M.b}. Arbeta baklänges: (${tot} − ${M.b}) / ${M.a}.`, `(${tot} − ${M.b}) / ${M.a} = ${n} ${M.item}.`],
          [[Math.round(tot / M.a * 100) / 100, 'Glömde de ' + M.b + ' som finns från början.']]),
        steps: [S('Ökning per figur =', M.a), S(`${tot} − ${M.b} =`, tot - M.b), S('Antal =', n)]
      };
    }
    const n = niva === 1 ? 4 : rnd(8, 20), ans = f(n);
    return {
      sig: M.what + n, kind: 'fram' + niva,
      task: numTask(ans, `${M.txt} Hur många ${M.what} behövs för ${n} ${M.item}?`, '',
        ['Gör en tabell och se hur mycket det ökar för varje ny figur.', `Det ökar med ${M.a} varje gång. Regeln: ${M.a} · antal + ${M.b}.`, `${M.a} · ${n} + ${M.b} = ${ans}.`],
        [[f(1) * n, 'Multiplicerade första figuren – figurerna delar sidor.'], [M.a * n, 'Glömde de ' + M.b + ' extra.']]),
      steps: niva === 1 ? [S('Ökning per figur =', M.a), S('Svar =', ans)] : [S('Ökning per figur =', M.a), S(`${M.a} · ${n} =`, M.a * n), S('Svar =', ans)]
    };
  }

  // ===================================================================
  // 5. Flerstegsproblem
  // ===================================================================
  function buildFlersteg(niva) {
    const [A] = two();
    const n = rnd(2, 5), p = pick([35, 45, 55, 65, 75, 85]), extra = pick([20, 25, 30, 40]);
    const tot = n * p + extra;
    if (niva === 1) return {
      sig: 'a' + n + p + extra, kind: 'tot',
      task: numTask(tot, `${A} köper ${n} biljetter till Oscorps utställning för ${p} kr styck och en guidebok för ${extra} kr. Vad kostar det totalt?`, '',
        ['Dela upp: först biljetterna, sedan guideboken.', `Biljetter: ${n} · ${p} = ${n * p} kr.`, `${n * p} + ${extra} = ${tot} kr.`],
        [[n * p, 'Glömde guideboken.'], [p + extra, 'Räknade bara en biljett.']], 'kr'),
      steps: [S(`${n} · ${p} =`, n * p), S('Totalt =', tot)]
    };
    const bill = tot < 200 ? 200 : tot < 500 ? 500 : 1000;
    if (niva === 2) return {
      sig: 'b' + n + p + extra, kind: 'vaxel',
      task: numTask(bill - tot, `${A} köper ${n} biljetter för ${p} kr styck och en guidebok för ${extra} kr. ${A} betalar med en ${bill}-lapp. Hur mycket får ${A} tillbaka?`, '',
        ['Steg 1: biljetterna. Steg 2: totalen. Steg 3: växeln.', `${n} · ${p} = ${n * p}. ${n * p} + ${extra} = ${tot} kr.`, `${bill} − ${tot} = ${bill - tot} kr.`],
        [[bill - n * p, 'Glömde guideboken.'], [tot, 'Svarade med vad det kostade – frågan gäller växeln.']], 'kr'),
      steps: [S(`${n} · ${p} =`, n * p), S('Totalt =', tot), S('Växel =', bill - tot)]
    };
    const friends = pick([2, 3, 4]);
    let pp, nn, ex, t; do { nn = friends * rnd(1, 2); pp = pick([30, 40, 45, 60, 75]); ex = pick([20, 40, 60, 80]); t = nn * pp + ex; } while (t % friends);
    return {
      sig: 'c' + nn + pp + ex + friends, kind: 'dela',
      task: numTask(t / friends, `${friends} kompisar köper ${nn} biljetter för ${pp} kr styck och delar på en taxi för ${ex} kr. De delar lika på allt. Hur mycket betalar var och en?`, '',
        ['Räkna först ut den totala kostnaden. Dela sedan med antalet kompisar.', `${nn} · ${pp} + ${ex} = ${t} kr.`, `${t} / ${friends} = ${t / friends} kr.`],
        [[t, 'Glömde dela på kompisarna.'], [nn * pp / friends, 'Glömde taxin.']], 'kr'),
      steps: [S('Total kostnad =', t), S('Per person =', t / friends)]
    };
  }

  // ===================================================================
  // 6. Vilken fråga kan besvaras?
  // ===================================================================
  const FRAGOR = [
    { info: (r) => `En biljett till Oscorp Tower kostar ${r.p} kr. ${r.A} köper ${r.n} biljetter.`, ok: 'Hur mycket kostar biljetterna tillsammans?', bad: ['Hur mycket pengar har ' + '{A}' + ' kvar?', 'Hur gammal är {A}?', 'Hur länge är tornet öppet?'] },
    { info: (r) => `Tåget till Queens går kl. ${r.h}:15 och är framme kl. ${r.h + 1}:05.`, ok: 'Hur lång tid tar resan?', bad: ['Hur många passagerare åker med?', 'Hur mycket kostar en biljett?', 'Hur långt är det till Queens?'] },
    { info: (r) => `${r.A} har ${r.n * 10} klistermärken och ger bort hälften till ${r.B}.`, ok: 'Hur många klistermärken har {A} kvar?', bad: ['Hur många klistermärken hade {B} från början?', 'Hur mycket kostar ett klistermärke?', 'Hur många klistermärken får plats i albumet?'] },
    { info: (r) => `En rektangulär trädgård är ${r.n + 4} m lång och ${r.n} m bred.`, ok: 'Hur stor är trädgårdens area?', bad: ['Hur mycket kostar gräsfrö till trädgården?', 'Hur många träd står i trädgården?', 'Hur gammal är trädgården?'] }
  ];
  function buildVilkenFraga(niva) {
    const [A, B] = two(), F = pick(FRAGOR);
    const r = { A, B, p: pick([45, 60, 85]), n: rnd(2, 6), h: rnd(8, 16) };
    const fill = (s) => s.replace(/\{A\}/g, A).replace(/\{B\}/g, B);
    const ok = fill(F.ok), bad = F.bad.map(fill).slice(0, niva === 1 ? 2 : 3);
    return {
      sig: F.ok + r.n + r.p + r.h + A, kind: 'fr' + niva,
      task: choiceTask(ok, `${F.info(r)} Vilken av frågorna kan du svara på med bara den här informationen?`, '', shuffle([ok].concat(bad)),
        ['Läs informationen noga. Vilka tal och fakta finns med?', 'Gå igenom frågorna en i taget: finns allt som behövs för att svara?', `Bara "${ok}" kan besvaras med informationen.`],
        Object.fromEntries(bad.map((q) => [q, 'Den frågan kräver information som inte finns i texten.']))),
      steps: [S('Hur många av frågorna kan besvaras?', 1)]
    };
  }

  // ===================================================================
  // 7. Vilken information saknas?
  // ===================================================================
  const SAKNAS = [
    { txt: '{A} köper 3 serietidningar. Hur mycket får {A} tillbaka?', ok: 'Vad en serietidning kostar och vilken sedel {A} betalar med', bad: ['Hur gammal {A} är', 'Hur många sidor tidningarna har', 'Vilken dag {A} handlar'] },
    { txt: 'Spider-Man svingar sig från Queens till Midtown. Hur lång tid tar det?', ok: 'Sträckan och hur fort han svingar sig', bad: ['Hur många hus han passerar', 'Vilken färg hans dräkt har', 'Hur hög Empire State Building är'] },
    { txt: 'Klassen ska åka på utflykt. Bussen kostar 1 200 kr. Hur mycket ska varje elev betala?', ok: 'Hur många elever som åker med', bad: ['Hur lång bussen är', 'Vad chauffören heter', 'Hur mycket en glass kostar'] },
    { txt: '{A} ska lägga nytt golv i ett rektangulärt rum. Hur många kvadratmeter golv behövs?', ok: 'Rummets längd och bredd', bad: ['Hur högt taket är', 'Hur många fönster rummet har', 'Vilken färg golvet ska ha'] },
    { txt: '{A} sparar till en cykel för 2 400 kr. Hur många veckor tar det?', ok: 'Hur mycket {A} sparar varje vecka (och har från början)', bad: ['Vilket märke cykeln har', 'Hur långt {A} cyklar till skolan', 'Hur många växlar cykeln har'] }
  ];
  function buildSaknas(niva) {
    const [A] = two(), F = pick(SAKNAS);
    const fill = (s) => s.replace(/\{A\}/g, A);
    const ok = fill(F.ok), bad = F.bad.map(fill).slice(0, niva === 1 ? 2 : 3);
    return {
      sig: F.txt + A, kind: 'sak' + niva,
      task: choiceTask(ok, `${fill(F.txt)} Vilken information behövs för att kunna svara?`, '', shuffle([ok].concat(bad)),
        ['Tänk på hur du skulle räkna. Vilka tal behöver du?', 'Skriv en lösningsplan: "Först räknar jag … sedan …". Vilket tal saknas i planen?', `Det som saknas är: ${ok.toLowerCase()}.`],
        Object.fromEntries(bad.map((q) => [q, 'Den informationen påverkar inte svaret – den är överflödig.']))),
      steps: [S('Hur många saker saknas som påverkar svaret?', 1)]
    };
  }

  // ===================================================================
  // 8. Rimligt svar?
  // ===================================================================
  const STORLEK = [
    ['Hur mycket väger en elev i årskurs 5?', '35 kg', ['3,5 kg', '350 kg', '3 500 kg']],
    ['Hur lång är en vanlig dörr?', '2 m', ['20 m', '2 cm', '20 cm']],
    ['Hur mycket rymmer en mjölkförpackning?', '1 liter', ['1 dl', '10 liter', '100 liter']],
    ['Hur lång tid tar det att borsta tänderna?', '2 minuter', ['2 sekunder', '2 timmar', '20 minuter']],
    ['Hur högt är Oscorp Tower?', '250 m', ['25 m', '2 500 m', '25 km']],
    ['Hur mycket väger ett äpple?', '150 g', ['15 g', '1,5 kg', '15 kg']]
  ];
  function buildRimlighet(niva) {
    if (niva === 3) {
      const [q, ok, bad] = pick(STORLEK);
      return {
        sig: q, kind: 'storl',
        task: choiceTask(ok, `${q} Vilket svar är rimligt?`, '', shuffle([ok].concat(bad)),
          ['Jämför med något du känner till: en liter mjölk, en meter, en minut …', 'Fundera på om svaret är alldeles för stort eller för litet.', `Det rimliga svaret är ${ok}.`],
          Object.fromEntries(bad.map((b) => [b, 'Kontrollera enheten och storleken – är det verkligen rimligt?']))),
        steps: [S('Hur många av svaren är rimliga?', 1)]
      };
    }
    let a, b, op, ans;
    if (niva === 1) { a = rnd(120, 890); b = rnd(110, 790); op = '+'; ans = a + b; } else { a = rnd(21, 89); b = rnd(11, 49); op = '·'; ans = a * b; }
    const wrong = op === '+' ? [ans + 100 * pick([3, 4, 5]), Math.max(10, ans - 400), ans * 10] : [ans * 10, Math.round(ans / 10), (a + b) * 10 + rnd(1, 9)];
    const ra = Math.round(a / 10) * 10, rb = op === '+' ? Math.round(b / 10) * 10 : Math.round(b / 10) * 10, est = op === '+' ? ra + rb : ra * rb;
    const ch = shuffle([ans].concat([...new Set(wrong)].filter((w) => w !== ans).slice(0, 3))).map((v) => fmt(v));
    return {
      sig: a + op + b, kind: 'over' + op,
      task: choiceTask(fmt(ans), `Doc Ocks dator har räknat ${a} ${op} ${b}. Bara ett av svaren är rimligt. Vilket? Gör ett överslag!`, big(`${a} ${op} ${b} ≈ ?`), ch,
        ['Avrunda talen till tiotal och räkna i huvudet.', `${a} ≈ ${ra} och ${b} ≈ ${rb}. ${ra} ${op} ${rb} = ${fmt(est)}.`, `Svaret ska vara nära ${fmt(est)} → ${fmt(ans)}.`],
        Object.fromEntries(ch.filter((c) => c !== fmt(ans)).map((c) => [c, `Jämför med överslaget ${fmt(est)} – det här svaret ligger för långt bort.`]))),
      steps: [S('Överslag =', est)]
    };
  }

  K.district({
    id: 'level6',
    skills: [
      { skillId: 'ps_rita_bild', name: 'Strategi: rita en bild', lgrCategory: 'Problemlösning', generate: fresh(buildRitaBild), handbookHtml: '<p>Rita staplar: den som har minst är <b>1 bit</b>. "Dubbelt så många" = 2 bitar. "5 fler" = 1 bit + 5.</p><p class="mt-2">Tillsammans 36, 1 + 2 bitar → 36 / 3 = <b>12</b>.</p>' },
      { skillId: 'ps_gissa_prova', name: 'Strategi: gissa och pröva', lgrCategory: 'Problemlösning', generate: fresh(buildGissaProva), handbookHtml: '<p>1) Gissa. 2) Räkna. 3) Kontrollera. 4) Justera gissningen.</p><p class="mt-2">Summa 15, produkt 56 → pröva 7 och 8: 7 · 8 = 56 ✓</p>' },
      { skillId: 'ps_tabell', name: 'Strategi: gör en tabell', lgrCategory: 'Problemlösning', generate: fresh(buildTabell), handbookHtml: '<p>Ställ upp en tabell vecka för vecka (eller steg för steg) och leta efter hur mycket det ökar.</p><p class="mt-2">40 kr + 15 kr/vecka: 40, 55, 70, 85 …</p>' },
      { skillId: 'ps_monster', name: 'Strategi: leta mönster', lgrCategory: 'Problemlösning', generate: fresh(buildMonster), handbookHtml: '<p>Hur mycket ökar det för varje ny figur? Det blir regeln.</p><p class="mt-2">4, 6, 8 stolar → +2 per bord → 2 · antal + 2. 10 bord: 2 · 10 + 2 = <b>22</b>.</p>' },
      { skillId: 'ps_flersteg', name: 'Flerstegsproblem', lgrCategory: 'Problemlösning', generate: fresh(buildFlersteg), handbookHtml: '<p>Gör en <b>lösningsplan</b>: Först … sedan … till sist …</p><p class="mt-2">3 biljetter à 45 kr + bok 30 kr = 135 + 30 = 165 kr. Växel från 200: <b>35 kr</b>.</p>' },
      { skillId: 'ps_vilken_fraga', name: 'Vilken fråga kan besvaras?', lgrCategory: 'Problemlösning', generate: fresh(buildVilkenFraga), handbookHtml: '<p>En fråga kan bara besvaras om <b>all</b> information som behövs finns i texten.</p><p class="mt-2">"Biljetten kostar 45 kr, Liam köper 3" → vi kan räkna totalen, men inte hur mycket pengar han har kvar.</p>' },
      { skillId: 'ps_saknas_info', name: 'Vilken information saknas?', lgrCategory: 'Problemlösning', generate: fresh(buildSaknas), handbookHtml: '<p>Skriv en lösningsplan. Det tal du behöver men inte har – det är den information som saknas.</p><p class="mt-2">"Hur mycket ska var och en betala för bussen?" → vi behöver veta <b>hur många</b> som åker.</p>' },
      { skillId: 'ps_rimlighet', name: 'Är svaret rimligt?', lgrCategory: 'Problemlösning', generate: fresh(buildRimlighet), handbookHtml: '<p>Gör ett <b>överslag</b>: avrunda och räkna i huvudet. Ligger svaret nära?</p><p class="mt-2">48 · 21 ≈ 50 · 20 = 1 000 → 1 008 är rimligt, 108 är det inte.</p><p class="mt-2">Jämför också med saker du känner till: en elev väger ungefär 35 kg, inte 350 kg.</p>' }
    ]
  });
})();
