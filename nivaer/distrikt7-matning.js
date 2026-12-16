/* Operation Rädda Spider-Man – Distrikt 7 Hamnen: mätning och tid (Säsong 2).
   Delmomentet geo_enheter flyttas hit från Empire State i kampanj.js. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, fmt, big, numTask, choiceTask, fresh, hl, sv } = K;
  const r3 = (x) => Math.round(x * 1000) / 1000;

  // Enhetsbyte: units = [[namn, faktor till basenheten], ...] från största till minsta
  const LANGD = [['km', 1000], ['m', 1], ['dm', 0.1], ['cm', 0.01], ['mm', 0.001]];
  const MASSA = [['ton', 1000], ['kg', 1], ['hg', 0.1], ['g', 0.001]];
  const VOLYM = [['l', 1], ['dl', 0.1], ['cl', 0.01], ['ml', 0.001]];
  function buildConvert(units, things) {
    return function (niva) {
      const pairs = [];
      for (let i = 0; i < units.length; i++) for (let j = 0; j < units.length; j++) if (i !== j) {
        const ratio = units[i][1] / units[j][1];
        if (ratio >= 1000.5 || ratio <= 1 / 1000.5) continue;
        if (niva === 1 && !(ratio === 10 || ratio === 100 || ratio === 1000) ) continue;   // bara stor → liten på nivå 1
        pairs.push([i, j, ratio]);
      }
      const [i, j, ratio] = pick(pairs);
      const from = units[i][0], to = units[j][0];
      let v;
      if (ratio > 1) v = niva === 3 ? rnd(11, 95) / 10 : rnd(2, 12) * (niva === 2 && Math.random() < 0.5 ? 1 : 1) + (niva === 2 && Math.random() < 0.4 ? 0.5 : 0);
      else { const step = Math.round(1 / ratio); v = rnd(2, 40) * step / (niva === 3 && Math.random() < 0.5 ? 10 : 1); if (niva === 1) v = rnd(2, 9) * step; }
      v = r3(v);
      const ans = r3(v * ratio);
      const big_ = ratio > 1;
      const fac = big_ ? ratio : Math.round(1 / ratio);
      const idx = (n) => units.findIndex((u) => u[0] === n);
      const steps = Math.abs(idx(to) - idx(from));
      const thing = pick(things);
      return {
        sig: from + to + v, kind: big_ ? 'ner' : 'upp',
        task: numTask(ans, `${thing.replace('#', `${sv(v)} ${from}`)} Hur mycket är det i ${to}?`, big(`${sv(v)} ${from} = ? ${to}`),
          [`Från ${big_ ? 'större till mindre enhet: talet blir STÖRRE (multiplicera)' : 'mindre till större enhet: talet blir MINDRE (dividera)'}.`, `1 ${big_ ? from : to} = ${fmt(fac)} ${big_ ? to : from}. ${big_ ? `Multiplicera med ${fmt(fac)}` : `Dividera med ${fmt(fac)}`}.`, `${sv(v)} ${big_ ? '·' : '/'} ${fmt(fac)} = ${sv(ans)} ${to}.`],
          [[r3(big_ ? v / fac : v * fac), big_ ? 'Dividerade i stället för att multiplicera – en större enhet ger fler av den mindre.' : 'Multiplicerade i stället för att dividera – en mindre enhet ger färre av den större.'], [r3(big_ ? v * fac / 10 : v / fac * 10), 'Flyttade kommat ett steg för lite.'], [r3(big_ ? v * fac * 10 : v / fac / 10), 'Flyttade kommat ett steg för mycket.']], to),
        model: model('enhetstrappa', { units: units.slice(Math.min(idx(from), idx(to)), Math.max(idx(from), idx(to)) + 1).map((u, k, arr) => k === 0 ? { u: u[0] } : { u: u[0], f: Math.round(arr[k - 1][1] / u[1]) }), from, to }),
        steps: [S(`1 ${big_ ? from : to} = ? ${big_ ? to : from}`, fac), S(`${sv(v)} ${big_ ? '·' : '/'} ${fmt(fac)} =`, ans)]
      };
    };
  }

  // ===================================================================
  // Välja rimlig enhet och uppskatta
  // ===================================================================
  const RIMLIG = [
    ['Hur lång är en containerbåt?', '200 m', ['200 km', '200 cm', '200 mm']],
    ['Hur lång är en mås?', '40 cm', ['40 m', '40 mm', '40 km']],
    ['Hur långt är det mellan Brooklyn och Manhattan över bron?', '2 km', ['2 m', '2 cm', '2 mil']],
    ['Hur tjock är en mobiltelefon?', '8 mm', ['8 cm', '8 m', '8 dm']],
    ['Hur mycket väger en container med last?', '20 ton', ['20 kg', '20 g', '20 hg']],
    ['Hur mycket väger ett äpple?', '150 g', ['150 kg', '150 hg', '15 ton']],
    ['Hur mycket väger en vuxen hamnarbetare?', '80 kg', ['80 g', '80 hg', '80 ton']],
    ['Hur mycket rymmer en kaffekopp?', '2 dl', ['2 l', '2 ml', '20 l']],
    ['Hur mycket rymmer en badkar?', '200 l', ['200 dl', '200 ml', '2 l']],
    ['Hur mycket medicin är en sked hostmedicin?', '5 ml', ['5 l', '5 dl', '50 l']],
    ['Hur lång tid tar det att borsta tänderna?', '2 min', ['2 h', '2 s', '2 dygn']],
    ['Hur lång tid tar en färjetur över hamnen?', '20 min', ['20 s', '20 h', '20 dygn']]
  ];
  function buildRimlig(niva) {
    const [q, right, wrongs] = pick(RIMLIG);
    const ch = shuffle([right].concat(wrongs));
    return {
      sig: q, kind: 'rimlig',
      task: choiceTask(right, `${q} Välj det mest rimliga svaret.`, '', ch,
        ['Jämför med något du känner till: 1 m är ungefär ett stort kliv, 1 cm är bredden på en nagel, 1 kg är en liter mjölk, 1 dl är ett litet glas.', `Fundera på vilka enheter som passar för just den här storleken.`, `Det rimliga svaret är ${right}.`],
        Object.fromEntries(wrongs.map((w) => [w, 'Enheten passar inte – jämför med något du vet hur stort det är.']))),
      steps: [S('Skriv den rimliga enheten (t.ex. m, kg eller dl)', right.split(' ')[1])]
    };
  }

  // ===================================================================
  // Läsa klockan (analog → digital)
  // ===================================================================
  function klocka(h, m) {
    const cx = 90, cy = 90, R = 78;
    let s = `<svg viewBox="0 0 180 180" class="w-full max-w-[200px] mx-auto" font-family="Atkinson Hyperlegible, Inter, sans-serif"><circle cx="${cx}" cy="${cy}" r="${R}" fill="rgba(148,163,184,0.10)" stroke="#e2e8f0" stroke-width="4"/>`;
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, big = i % 5 === 0; s += `<line x1="${cx + (R - (big ? 10 : 5)) * Math.sin(a)}" y1="${cy - (R - (big ? 10 : 5)) * Math.cos(a)}" x2="${cx + (R - 2) * Math.sin(a)}" y2="${cy - (R - 2) * Math.cos(a)}" stroke="#cbd5e1" stroke-width="${big ? 2.5 : 1}"/>`; }
    for (let n = 1; n <= 12; n++) { const a = n * Math.PI / 6; s += `<text x="${cx + (R - 27) * Math.sin(a)}" y="${cy - (R - 27) * Math.cos(a) + 5}" fill="#e2e8f0" font-size="14" font-weight="bold" text-anchor="middle">${n}</text>`; }
    const ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + 40 * Math.sin(ha)}" y2="${cy - 40 * Math.cos(ha)}" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + 62 * Math.sin(ma)}" y2="${cy - 62 * Math.cos(ma)}" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#e2e8f0"/></svg>`;
    return s;
  }
  const hhmm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  function buildKlocka(niva) {
    const h = rnd(1, 12);
    const m = niva === 1 ? pick([0, 30, 15, 45]) : niva === 2 ? 5 * rnd(0, 11) : rnd(1, 59);
    const ans = hhmm(h, m);
    const swapped = m % 5 === 0 && m > 0 ? hhmm(m / 5, h * 5 % 60) : null;
    const prevHour = m >= 30 ? hhmm(h === 12 ? 1 : h + 1, m) : null;
    const words = m === 0 ? `prick ${h}` : m === 30 ? `halv ${h === 12 ? 1 : h + 1}` : m === 15 ? `kvart över ${h}` : m === 45 ? `kvart i ${h === 12 ? 1 : h + 1}` : m < 30 ? `${m} minuter över ${h}` : `${60 - m} minuter i ${h === 12 ? 1 : h + 1}`;
    return {
      sig: 'k' + h + m, kind: 'klocka',
      task: { prompt: 'Färjeterminalens klocka visar när nästa båt går. Vad är klockan? Skriv som digital tid, till exempel 7:45.', visualHtml: klocka(h, m), inputType: 'text', choices: null, correctAnswer: ans, acceptAnswers: [String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), ans.replace(':', '.'), String(h).padStart(2, '0') + '.' + String(m).padStart(2, '0'), hhmm(h + 12 === 24 ? 12 : h + 12, m)], unit: '',
        hints: ['Den korta gula visaren visar timmar. Den långa blå visar minuter.', `Den långa visaren pekar på ${m === 0 ? '12' : (m % 5 === 0 ? m / 5 : 'mellan två siffror')} – varje siffra är 5 minuter: ${m} minuter. Den korta har passerat ${h}.`, `Klockan är ${words} = ${ans}.`],
        detectMisconception: (u) => { const c = String(u || '').replace(/\s+/g, '').replace('.', ':').replace(/^0(\d):/, '$1:'); if (c === ans) return null; if (swapped && c === swapped) return 'Bytte plats på visarna – den korta visaren visar timmar.'; if (prevHour && c === prevHour) return 'Läste nästa timme – den korta visaren har inte nått dit än.'; return null; } },
      steps: [S('Timmar (den korta visaren har passerat):', h), S('Minuter (den långa visaren):', m), S('Digital tid =', ans)]
    };
  }

  // ===================================================================
  // Tidsskillnad
  // ===================================================================
  function buildTidsskillnad(niva) {
    const h1 = rnd(6, 17);
    const m1 = niva === 1 ? pick([0, 30]) : niva === 2 ? 5 * rnd(0, 11) : rnd(0, 59);
    const dur = niva === 1 ? pick([30, 60, 90, 120]) : niva === 2 ? 5 * rnd(5, 30) : rnd(25, 190);
    const t2 = h1 * 60 + m1 + dur, h2 = Math.floor(t2 / 60), m2 = t2 % 60;
    const toFull = m1 === 0 ? 0 : 60 - m1;
    const wrongDec = (h2 - h1) * 100 + (m2 - m1);
    return {
      sig: 't' + h1 + m1 + dur, kind: 'tid',
      task: numTask(dur, `Färjan lämnar Brooklyn klockan ${hhmm(h1, m1)} och kommer fram klockan ${hhmm(h2, m2)}. Hur många minuter tar resan?`, big(`${hhmm(h1, m1)} → ${hhmm(h2, m2)}`),
        ['Räkna i steg: först fram till nästa hela timme, sedan hela timmar, sedan minuterna som är kvar.', toFull ? `${hhmm(h1, m1)} → ${hhmm(h1 + 1, 0)} är ${toFull} min. Sedan till ${hhmm(h2, 0)} och vidare till ${hhmm(h2, m2)}.` : `Räkna hela timmar och lägg till minuterna.`, `Resan tar ${dur} minuter (${Math.floor(dur / 60)} h ${dur % 60} min).`],
        [[wrongDec, 'Räknade med klockslagen som vanliga tal – en timme har 60 minuter, inte 100.'], [dur - 60, 'Tappade bort en timme.'], [dur + 60, 'Räknade en timme för mycket.']], 'min'),
      model: model('tallinje', { min: h1 * 60 + m1 - (m1 % 15), max: t2 + 15 - (t2 % 15), step: 15, labelEvery: 60, fmtLabel: (v) => hhmm(Math.floor(v / 60), v % 60), jumps: toFull && toFull < dur ? [{ from: h1 * 60 + m1, to: (h1 + 1) * 60, label: '+' + toFull }, { from: (h1 + 1) * 60, to: t2, label: '+' + (dur - toFull) }] : [{ from: h1 * 60 + m1, to: t2, label: '+?' }], marks: [{ value: h1 * 60 + m1, label: hhmm(h1, m1) }, { value: t2, label: hhmm(h2, m2), color: '#34d399' }] }),
      steps: toFull && toFull < dur ? [S(`${hhmm(h1, m1)} → ${hhmm(h1 + 1, 0)} =`, toFull), S(`${hhmm(h1 + 1, 0)} → ${hhmm(h2, m2)} =`, dur - toFull), S(`${toFull} + ${dur - toFull} =`, dur)] : [S('Minuter =', dur)]
    };
  }

  // ===================================================================
  // Tidsenheter
  // ===================================================================
  function buildTidsenheter(niva) {
    const type = pick(niva === 1 ? ['hmin', 'minh'] : niva === 2 ? ['hmin', 'minh', 'mins', 'dygn'] : ['hmin2', 'minh', 'mins', 'dygn', 'vecka']);
    if (type === 'hmin') { const h = rnd(1, 5); return { sig: type + h, kind: type, task: numTask(h * 60, `Lastningen av fartyget tar ${h} ${h === 1 ? 'timme' : 'timmar'}. Hur många minuter är det?`, big(`${h} h = ? min`), ['1 timme = 60 minuter.', `${h} timmar = ${h} · 60 minuter.`, `${h} · 60 = ${h * 60} min.`], [[h * 100, 'En timme är 60 minuter, inte 100.']], 'min'), steps: [S('1 h = ? min', 60), S(`${h} · 60 =`, h * 60)] }; }
    if (type === 'hmin2') { const h = rnd(1, 4), m = 5 * rnd(1, 11); return { sig: type + h + m, kind: type, task: numTask(h * 60 + m, `En kranbil jobbar i ${h} h ${m} min. Hur många minuter är det totalt?`, big(`${h} h ${m} min = ? min`), ['Gör om timmarna till minuter först. Lägg sedan till minuterna.', `${h} h = ${h * 60} min.`, `${h * 60} + ${m} = ${h * 60 + m} min.`], [[h * 100 + m, 'En timme är 60 minuter, inte 100.'], [h + m, 'Glömde att göra om timmarna till minuter.']], 'min'), steps: [S(`${h} h = ? min`, h * 60), S(`${h * 60} + ${m} =`, h * 60 + m)] }; }
    if (type === 'minh') { const h = rnd(2, 6); return { sig: type + h, kind: type, task: numTask(h, `Fyren blinkar i ${h * 60} minuter. Hur många timmar är det?`, big(`${h * 60} min = ? h`), ['60 minuter = 1 timme.', `Hur många 60 får plats i ${h * 60}?`, `${h * 60} / 60 = ${h} h.`], [[h * 60 / 100, 'En timme är 60 minuter, inte 100.']], 'h'), steps: [S(`${h * 60} / 60 =`, h)] }; }
    if (type === 'mins') { const m = rnd(2, 6); return { sig: type + m, kind: type, task: numTask(m * 60, `En dykare kan hålla andan i ${m} minuter med sin utrustning. Hur många sekunder är det?`, big(`${m} min = ? s`), ['1 minut = 60 sekunder.', `${m} · 60.`, `${m} · 60 = ${m * 60} s.`], [[m * 100, 'En minut är 60 sekunder, inte 100.']], 's'), steps: [S('1 min = ? s', 60), S(`${m} · 60 =`, m * 60)] }; }
    if (type === 'dygn') { const d = rnd(2, 5); return { sig: type + d, kind: type, task: numTask(d * 24, `Ett lastfartyg är ute på havet i ${d} dygn. Hur många timmar är det?`, big(`${d} dygn = ? h`), ['1 dygn = 24 timmar.', `${d} · 24.`, `${d} · 24 = ${d * 24} h.`], [[d * 12, 'Ett dygn är 24 timmar (dag + natt), inte 12.']], 'h'), steps: [S('1 dygn = ? h', 24), S(`${d} · 24 =`, d * 24)] }; }
    const w = rnd(2, 6); return { sig: type + w, kind: type, task: numTask(w * 7, `Reparationen av kajen tar ${w} veckor. Hur många dagar är det?`, big(`${w} veckor = ? dagar`), ['1 vecka = 7 dagar.', `${w} · 7.`, `${w} · 7 = ${w * 7} dagar.`], [[w * 5, 'Räknade bara vardagar – en vecka har 7 dagar.']], 'dagar'), steps: [S(`${w} · 7 =`, w * 7)] };
  }

  const ON_SHIP = ['Ett rep i hamnen är # långt.', 'Kranen lyfter en last som är # lång.', 'Spider-Man svingar sig #.'];
  const MASS_T = ['En låda med fisk väger #.', 'Ankaret väger #.', 'En säck kaffe väger #.'];
  const VOL_T = ['En tank innehåller #.', 'En hink rymmer #.', 'En flaska saft innehåller #.'];

  K.district({
    id: 'd7_hamnen', order: 7, districtName: 'Hamnen', lgrTopic: 'Mätning, enheter & tid', accentColor: 0x0ea5e9,
    storyIntro: 'Doc Ock har satt eld på en lagerbyggnad i Brooklyns hamn för att dölja sin sjunde generator. Fyll tankarna med rätt volym, väg lasten rätt och passa färjornas tider – bara då hittar du generatorn!',
    storyOutro: 'Elden är släckt, lasten rätt vägd och färjan i tid! Hamnens generator stängs av. Nästa spår leder till Daily Bugles tryckeri.',
    clues: [
      { id: 'c7h_1', title: 'Peters lapp: Enhetstrappan', pos: { x: -16, z: -10 }, text: 'km → m → dm → cm → mm. Nedåt i trappan: multiplicera (talet blir större). Uppåt: dividera.' },
      { id: 'c7h_2', title: 'Peters lapp: Massa och volym', pos: { x: 16, z: -8 }, text: '1 ton = 1000 kg. 1 kg = 10 hg = 1000 g. 1 l = 10 dl = 100 cl = 1000 ml.' },
      { id: 'c7h_3', title: 'Peters lapp: Klockan', pos: { x: -15, z: 14 }, text: 'Kort visare = timmar. Lång visare = minuter. Varje siffra på urtavlan är 5 minuter för den långa visaren.' },
      { id: 'c7h_4', title: 'Peters lapp: Tidsskillnad', pos: { x: 16, z: 14 }, text: '9:40 → 11:15: till 10:00 är 20 min, till 11:00 är 60 min, till 11:15 är 15 min. Totalt 95 min. En timme har 60 minuter, inte 100!' }
    ],
    skills: [
      { skillId: 'mt_langd', name: 'Längdenheter', lgrCategory: 'Geometri', generate: fresh(buildConvert(LANGD, ON_SHIP)), handbookHtml: '<p><b>km → m → dm → cm → mm</b></p><p class="mt-2">1 km = 1000 m. 1 m = 10 dm = 100 cm = 1000 mm.</p><p class="mt-2">Större → mindre enhet: <b>gånger</b>. Mindre → större: <b>delat med</b>.</p>' },
      { skillId: 'mt_massa', name: 'Massa (vikt)', lgrCategory: 'Geometri', generate: fresh(buildConvert(MASSA, MASS_T)), handbookHtml: '<p>1 ton = 1000 kg. 1 kg = 10 hg = 1000 g. 1 hg = 100 g.</p><p class="mt-2">2,5 kg = 2,5 · 1000 = <b>2500 g</b>.</p>' },
      { skillId: 'mt_volym', name: 'Volym', lgrCategory: 'Geometri', generate: fresh(buildConvert(VOLYM, VOL_T)), handbookHtml: '<p>1 l = 10 dl = 100 cl = 1000 ml.</p><p class="mt-2">3 dl = 3 / 10 = <b>0,3 l</b>. 0,5 l = 0,5 · 1000 = <b>500 ml</b>.</p>' },
      { skillId: 'mt_rimlig_enhet', name: 'Välja rimlig enhet', lgrCategory: 'Geometri', generate: fresh(buildRimlig), handbookHtml: '<p>Jämför med kända saker:</p><ul class="list-disc pl-4 mt-1 space-y-1"><li>1 mm – tjockleken på ett kreditkort</li><li>1 cm – bredden på en nagel</li><li>1 m – ett stort kliv</li><li>1 kg – en liter mjölk</li><li>1 dl – ett litet glas</li></ul>' },
      { skillId: 'mt_klockan', name: 'Läsa klockan', lgrCategory: 'Geometri', generate: fresh(buildKlocka), handbookHtml: '<p><b>Kort visare:</b> timmar. <b>Lång visare:</b> minuter.</p><p class="mt-2">Varje siffra på urtavlan är 5 minuter för den långa visaren: 3 = 15 min (kvart över), 6 = 30 min (halv), 9 = 45 min (kvart i).</p>' },
      { skillId: 'mt_tidsskillnad', name: 'Tidsskillnad', lgrCategory: 'Geometri', generate: fresh(buildTidsskillnad), handbookHtml: '<p>9:40 → 11:15</p><p class="mt-1">9:40 → 10:00 = 20 min. 10:00 → 11:00 = 60 min. 11:00 → 11:15 = 15 min.</p><p class="mt-1">Totalt <b>95 min</b>. Räkna inte 1115 − 940 – en timme har 60 minuter!</p>' },
      { skillId: 'mt_tidsenheter', name: 'Tidsenheter', lgrCategory: 'Geometri', generate: fresh(buildTidsenheter), handbookHtml: '<p>1 min = 60 s. 1 h = 60 min. 1 dygn = 24 h. 1 vecka = 7 dygn.</p><p class="mt-2">2 h 15 min = 120 + 15 = <b>135 min</b>.</p>' }
    ]
  });
})();
