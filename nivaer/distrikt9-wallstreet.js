/* Operation Rädda Spider-Man – Distrikt 9 Wall Street: decimaltal och procent (Säsong 3).
   Nytt distrikt d9_wallstreet. kampanj.js flyttar hit tal_decimal_add, tal_brak_procent och rel_percent. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh, hl } = K;
  const r3 = (x) => Math.round(x * 10000) / 10000;
  const D = (x) => sv(r3(x));                       // 3.5 → "3,5"
  const kr = (x) => sv(x.toFixed(2)) + ' kr';        // 23.9 → "23,90 kr"
  const PLATS = ['tiondelar', 'hundradelar', 'tusendelar'];
  const PLATS1 = ['tiondelsplatsen', 'hundradelsplatsen', 'tusendelsplatsen'];

  // ===================================================================
  // 1. Tiondelar, hundradelar och tusendelar
  // ===================================================================
  function buildTiondelar(niva) {
    const dec = niva === 1 ? 2 : 3;
    const type = niva === 1 ? pick(['plats', 'skriv']) : niva === 2 ? pick(['plats', 'skriv', 'skriv0']) : pick(['varde', 'skriv0', 'plats']);
    let ds; do { ds = Array.from({ length: dec }, () => rnd(1, 9)); } while (new Set(ds).size < dec);
    const ip = rnd(0, 9);
    if (type === 'plats') {
      const k = rnd(0, dec - 1), N = ip + ',' + ds.join('');
      const ans = ds[k];
      return {
        sig: 'p' + N + k, kind: 'plats',
        task: numTask(ans, `Aktien kostar ${N} kr. Vilken siffra står på ${PLATS1[k]}?`, big(N),
          ['Första siffran efter kommat är tiondelar, andra är hundradelar, tredje är tusendelar.', `Räkna platser efter kommat: ${ds.map((d, i) => d + ' = ' + PLATS[i]).join(', ')}.`, `Siffran på ${PLATS1[k]} är ${ans}.`],
          [[ds[(k + 1) % dec], 'Räknade fel plats – börja räkna direkt efter kommat.'], [ip, 'Svarade med entalssiffran (före kommat).']]),
        steps: [S(`Siffran på ${PLATS1[k]} =`, ans)],
        model: model('positionstavla', { rows: [N.replace(',', '.')] })
      };
    }
    if (type === 'varde') {
      const k = rnd(0, dec - 1), N = ip + ',' + ds.join('');
      const ans = r3(ds[k] / Math.pow(10, k + 1));
      return {
        sig: 'v' + N + k, kind: 'varde',
        task: numTask(D(ans), `Vilket värde har siffran ${ds[k]} i talet ${N}? Svara med ett decimaltal.`, big(N),
          ['Ta reda på vilken plats siffran står på efter kommat.', `${ds[k]} står på ${PLATS1[k]} – den betyder ${ds[k]} ${PLATS[k]}.`, `${ds[k]} ${PLATS[k]} = ${D(ans)}.`],
          [[ds[k], 'Svarade med bara siffran – skriv värdet, t.ex. 0,06.'], [r3(ds[k] / Math.pow(10, k + (k === 0 ? 2 : 0))), 'Platsen blev fel – räkna platserna efter kommat igen.']]),
        steps: [S('Hur många platser efter kommat står siffran? (1, 2 eller 3)', k + 1), S('Värdet =', D(ans))],
        model: model('positionstavla', { rows: [N.replace(',', '.')] })
      };
    }
    // skriv talet utifrån delar
    const zero = type === 'skriv0';
    const parts = ds.slice();
    if (zero) parts[rnd(0, dec - 2)] = 0;
    const N = r3(ip + parts.reduce((s, d, i) => s + d / Math.pow(10, i + 1), 0));
    const desc = [ip + ' ental'].concat(parts.map((d, i) => d ? d + ' ' + (d === 1 ? PLATS[i].slice(0, -2) : PLATS[i]) : null).filter(Boolean));
    const noZero = Number(ip + '.' + parts.filter((d) => d).join(''));
    return {
      sig: 's' + N + type, kind: zero ? 'skriv0' : 'skriv',
      task: numTask(D(N), `Skriv som decimaltal: ${desc.join(', ')}.`, '', [
        'Rita en positionstavla: ental | tiondelar | hundradelar | tusendelar.',
        zero ? 'Platser som saknas måste fyllas med en nolla – annars hamnar siffrorna på fel plats.' : 'Skriv entalen, sedan kommat och sedan siffrorna i ordning.',
        `${desc.join(', ')} = ${D(N)}.`],
        zero ? [[noZero, 'Glömde nollan – en tom plats måste fyllas med 0.']] : []),
      steps: [S('Talet =', D(N))],
      model: model('positionstavla', { rows: [String(N)], decimals: dec })
    };
  }

  // ===================================================================
  // 2. Storleksordna decimaltal
  // ===================================================================
  function buildStorleks(niva) {
    const want = pick(['störst', 'minst']);
    let nums;
    if (niva === 1) { const a = rnd(1, 9); let b; do { b = rnd(1, 9); } while (b === a); nums = [a / 10 + rnd(1, 9) / 100, b / 10 + rnd(1, 9) / 100]; nums.push(rnd(1, 9) / 10 + rnd(1, 9) / 100); }
    else if (niva === 2) { const t = rnd(2, 8); nums = [t / 10, (t - 1) / 10 + rnd(11, 99) / 1000, t / 10 + rnd(1, 9) / 100]; if (pick([0, 1])) nums.push((t - 1) / 10 + rnd(1, 9) / 100); }
    else { nums = [pick([0.1, 0.2, 0.3]), 0.09, 0.099, pick([0.11, 0.101, 0.019])]; }
    nums = [...new Set(nums.map(r3))];
    while (nums.length < 3) nums.push(r3(rnd(1, 99) / 100 + 0.001 * rnd(1, 9)));
    nums = [...new Set(nums)];
    const target = want === 'störst' ? Math.max(...nums) : Math.min(...nums);
    const choices = shuffle(nums.map(D));
    const longest = nums.slice().sort((a, b) => String(b).length - String(a).length)[0];
    const map = {}; if (longest !== target) map[D(longest)] = 'Fler decimaler betyder inte ett större tal – jämför tiondelarna först.';
    return {
      sig: want + nums.join('|'), kind: 'ord' + niva,
      task: choiceTask(D(target), `Börskursen hoppar! Vilket tal är ${want}?`, `<div class="flex justify-center gap-4 font-math text-2xl text-amber-300 py-2">${nums.map(D).join('<span class="text-slate-500">·</span>')}</div>`, choices,
        ['Skriv talen under varandra med kommat rakt under kommat. Fyll ut med nollor så att alla har lika många decimaler.', `Med lika många decimaler: ${nums.map((n) => n.toFixed(3).replace('.', ',')).join(', ')}. Jämför tiondelarna först, sedan hundradelarna.`, `Det ${want} talet är ${D(target)}.`], map),
      steps: [S(`Skriv det ${want} talet:`, D(target))],
      model: model('positionstavla', { rows: nums.map(String), decimals: 3, op: ' ' })
    };
  }

  // ===================================================================
  // 3. Gånger och delat med 10, 100 och 1000
  // ===================================================================
  function buildGange10(niva) {
    const f = niva === 1 ? 10 : niva === 2 ? pick([10, 100]) : pick([100, 1000]);
    const op = pick(['·', '/']);
    let a;
    if (op === '·') a = r3(rnd(1, 99) / pick([10, 100]) + rnd(0, 9)); else a = f === 1000 ? rnd(2, 99) : pick([rnd(2, 99), r3(rnd(11, 999) / 10)]);
    const ans = op === '·' ? r3(a * f) : r3(a / f);
    const steps = Math.log10(f);
    const rules = [[op === '·' ? r3(a / f) : r3(a * f), op === '·' ? 'Delade i stället för att multiplicera.' : 'Multiplicerade i stället för att dela.']];
    if (op === '·' && String(a).includes('.')) rules.push([a, 'Att sätta en nolla sist ändrar inte ett decimaltal – siffrorna ska flytta ' + steps + ' steg.']);
    return {
      sig: a + op + f, kind: op,
      task: numTask(D(ans), `Doc Ock ${op === '·' ? 'tiofaldigar' : 'delar upp'} kurserna. Räkna ut ${D(a)} ${op} ${f}.`, big(`${D(a)} ${op} ${f}`),
        [`${op === '·' ? 'Gånger' : 'Delat med'} ${f}: alla siffror flyttar ${steps} steg ${op === '·' ? 'åt vänster (talet blir större)' : 'åt höger (talet blir mindre)'} i positionstavlan.`, `${f} har ${steps} ${steps > 1 ? 'nollor' : 'nolla'} → flytta ${steps} steg. Fyll tomma platser med nollor.`, `${D(a)} ${op} ${f} = ${D(ans)}.`], rules),
      steps: [S(`Hur många steg flyttar siffrorna?`, steps), S(`${D(a)} ${op} ${f} =`, D(ans))],
      model: model('positionstavla', { rows: [String(a), String(ans)], decimals: 3, op: '→' })
    };
  }

  // ===================================================================
  // 4. Avrunda decimaltal
  // ===================================================================
  function buildAvrunda(niva) {
    const to = niva === 1 ? 0 : niva === 2 ? 1 : pick([1, 2]);
    const dec = to + 1 + (niva === 3 ? 1 : 0);
    let a; do { a = r3(rnd(1, 30) + rnd(1, Math.pow(10, dec) - 1) / Math.pow(10, dec)); } while (Number(a.toFixed(dec)) !== a || String(a).split('.')[1].length !== dec);
    const p = Math.pow(10, to);
    const ans = Math.round(a * p + 1e-9) / p, down = Math.floor(a * p + 1e-9) / p, up = Math.ceil(a * p - 1e-9) / p;
    const what = ['heltal', 'tiondelar', 'hundradelar'][to];
    const next = String(a).split('.')[1][to];
    return {
      sig: a + '_' + to, kind: 'r' + to,
      task: numTask(D(ans), `Avrunda kursen ${D(a)} kr till ${to === 0 ? 'hela kronor' : what}.`, big(D(a)),
        [`Titta på siffran efter den plats du avrundar till. 0–4: avrunda nedåt. 5–9: avrunda uppåt.`, `Talet ligger mellan ${D(down)} och ${D(up)}. Siffran som avgör är ${next}.`, `${next} ${Number(next) >= 5 ? '≥ 5 → uppåt' : '< 5 → nedåt'}: ${D(a)} ≈ ${D(ans)}.`],
        [[ans === down ? up : down, Number(next) >= 5 ? 'Avrundade nedåt – siffran efter är 5 eller mer, då avrundar man uppåt.' : 'Avrundade uppåt – siffran efter är mindre än 5.']]),
      steps: [S('Siffran som avgör =', next), S('Avrundat =', D(ans))],
      model: model('tallinje', { min: down, max: up === down ? down + 1 / p : up, step: 1 / p / 10, labelEvery: 1 / p, fmtLabel: (v) => D(v), marks: [{ value: a, label: D(a), color: '#fbbf24' }] })
    };
  }

  // ===================================================================
  // 5. Pengar och växel (subtraktion med decimaltal)
  // ===================================================================
  function buildVaxel(niva) {
    const pay = niva === 1 ? pick([20, 50, 100]) : niva === 2 ? pick([50, 100, 200]) : pick([100, 200, 500]);
    const items = niva === 3 ? 2 : 1;
    let prices; do { prices = Array.from({ length: items }, () => r3(rnd(3, Math.floor(pay / items) - 2) + pick([0, 0.5, 0.9, 0.95, 0.25, 0.75]))); } while (prices.reduce((s, p) => s + p, 0) >= pay);
    const tot = r3(prices.reduce((s, p) => s + p, 0)), ans = r3(pay - tot);
    const names = shuffle(['en tidning', 'en kaffe', 'ett äpple', 'en penna', 'en smoothie', 'en macka']);
    return {
      sig: pay + '|' + prices.join('|'), kind: 'v' + items,
      task: numTask(D(ans), `Du köper ${prices.map((p, i) => names[i] + ' för ' + kr(p)).join(' och ')}. Du betalar med en ${pay}-lapp. Hur mycket får du tillbaka?`, '',
        [items > 1 ? 'Lägg först ihop priserna. Räkna sedan hur mycket som saknas upp till sedeln.' : 'Växeln är skillnaden: sedeln minus priset.', items > 1 ? `${prices.map(kr).join(' + ')} = ${kr(tot)}. Räkna uppåt från ${kr(tot)} till ${pay} kr.` : `Räkna uppåt: från ${kr(tot)} till nästa hela krona, sedan till ${pay} kr.`, `${pay} − ${D(tot)} = ${D(ans)} kr.`],
        [[r3(pay - Math.floor(tot)), 'Glömde ören/decimalerna när du räknade.'], [r3(pay + tot), 'Adderade i stället för att subtrahera.']], 'kr'),
      steps: (items > 1 ? [S('Summa att betala =', D(tot))] : []).concat([S('Växel =', D(ans))]),
      model: model('stapelmodell', { parts: [{ value: tot, label: kr(tot) }, { value: ans, label: '?', shade: true }], unknown: 1, totalLabel: pay + ' kr' })
    };
  }

  // ===================================================================
  // 6. Decimaltal gånger heltal
  // ===================================================================
  function buildDecMult(niva) {
    const dec = niva === 1 ? 1 : 2;
    const n = niva === 3 ? rnd(11, 25) : rnd(2, 9);
    let a; do { a = r3(rnd(0, niva === 1 ? 9 : 5) + rnd(1, Math.pow(10, dec) - 1) / Math.pow(10, dec)); } while (String(a).split('.')[1].length !== dec);
    const ans = r3(a * n), whole = Math.round(a * Math.pow(10, dec)), prod = whole * n;
    return {
      sig: a + 'x' + n, kind: 'm' + dec + (niva === 3 ? 'b' : ''),
      task: numTask(D(ans), `En aktie kostar ${D(a)} kr. Hur mycket kostar ${n} aktier?`, big(`${n} · ${D(a)}`),
        ['Räkna först utan kommat. Sätt sedan tillbaka lika många decimaler som det fanns i decimaltalet.', `${n} · ${whole} = ${prod}. ${D(a)} har ${dec} decimal${dec > 1 ? 'er' : ''}.`, `Flytta kommat ${dec} steg: ${n} · ${D(a)} = ${D(ans)}.`],
        [[prod, 'Glömde att sätta tillbaka kommat.'], [r3(prod / Math.pow(10, dec + 1)), 'Flyttade kommat ett steg för mycket.']], 'kr'),
      steps: [S(`${n} · ${whole} =`, prod), S('Med kommat på rätt plats =', D(ans))],
      model: n <= 9 ? model('stapelmodell', { parts: Array.from({ length: n }, () => ({ value: a, label: D(a) })), equal: true, total: '?' }) : model('areamodell', { a: n, b: whole, caption: 'Räkna ' + n + ' · ' + whole + ', flytta sedan kommat ' + dec + ' steg' })
    };
  }

  // ===================================================================
  // 7. Hur många procent?
  // ===================================================================
  const PCT = [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [2, 5, 40], [3, 5, 60], [4, 5, 80], [1, 10, 10], [3, 10, 30], [7, 10, 70], [9, 10, 90], [1, 20, 5], [1, 25, 4], [1, 50, 2]];
  function buildHurMangaProcent(niva) {
    const pool = niva === 1 ? PCT.slice(0, 4) : niva === 2 ? PCT.slice(0, 11) : PCT;
    const [n, d, p] = pick(pool);
    const k = niva === 1 ? pick([1, 2, 5, 10]) : rnd(2, niva === 2 ? 12 : 20);
    const part = n * k, tot = d * k;
    const ctx = pick([['aktier', 'steg i värde'], ['elever', 'valde Spider-Man'], ['bilar', 'var gula taxibilar'], ['fönster', 'var tända']]);
    return {
      sig: part + '/' + tot, kind: 'hm' + niva,
      task: numTask(p, `${part} av ${tot} ${ctx[0]} ${ctx[1]}. Hur många procent är det?`, '',
        ['Skriv andelen som ett bråk: delen / det hela. Förkorta eller förläng till hundradelar.', `${part}/${tot} = ${n}/${d}. Hur många hundradelar är ${n}/${d}?`, `${n}/${d} = ${p}/100 = ${p} %.`],
        [[part, 'Svarade med antalet – frågan gäller procent.'], [Math.round(tot / part), 'Delade det hela med delen – det ska vara delen delat med det hela.']], '%'),
      steps: [S(`${part}/${tot} förkortat =`, n + '/' + d), S('I procent =', p)],
      model: model('brakstapel', { num: n, den: d, percent: true, title: `${part} av ${tot}` })
    };
  }

  // ===================================================================
  // 8. Rabatt och prisökning
  // ===================================================================
  function buildRabattOkning(niva) {
    const kind = niva === 1 ? 'rabatt' : pick(['rabatt', 'okning']);
    const p = niva === 1 ? pick([10, 50, 25]) : niva === 2 ? pick([10, 20, 25, 50, 30]) : pick([15, 35, 40, 5, 75, 12]);
    const base = niva === 3 && p % 5 !== 0 ? pick([100, 200, 300, 400, 500]) : pick([40, 60, 80, 120, 200, 240, 300, 360, 400, 600]);
    const change = r3(base * p / 100), ans = r3(kind === 'rabatt' ? base - change : base + change);
    const tenth = base / 10;
    return {
      sig: kind + base + p, kind,
      task: numTask(D(ans), kind === 'rabatt' ? `En jacka kostar ${base} kr. Den säljs med ${p} % rabatt. Vad blir det nya priset?` : `En aktie kostar ${base} kr. Värdet ökar med ${p} %. Vad är den värd nu?`, '',
        [`Räkna först ut hur många kronor ${p} % av ${base} kr är. Sedan ${kind === 'rabatt' ? 'drar du bort' : 'lägger du till'} det.`, `10 % av ${base} = ${D(tenth)} kr. ${p} % = ${D(change)} kr.`, `${base} ${kind === 'rabatt' ? '−' : '+'} ${D(change)} = ${D(ans)} kr.`],
        [[change, `Svarade med ${kind === 'rabatt' ? 'rabatten' : 'ökningen'} – frågan gäller det nya priset.`], [r3(kind === 'rabatt' ? base + change : base - change), kind === 'rabatt' ? 'Lade till rabatten – rabatt ska dras av.' : 'Drog av ökningen – en ökning ska läggas till.']], 'kr'),
      steps: [S(`${p} % av ${base} kr =`, D(change)), S('Nytt pris =', D(ans))],
      model: model('stapelmodell', { parts: [{ value: 100 - (kind === 'rabatt' ? p : 0), label: kind === 'rabatt' ? (100 - p) + ' %' : '100 %' }, { value: p, label: (kind === 'rabatt' ? '−' : '+') + p + ' %', shade: true }], totalLabel: kind === 'rabatt' ? '100 % = ' + base + ' kr' : (100 + p) + ' %' })
    };
  }

  // ===================================================================
  // 9. Jämföra erbjudanden
  // ===================================================================
  function buildErbjudande(niva) {
    const price = pick([80, 120, 160, 200, 240, 300, 400]);
    const p = niva === 1 ? pick([10, 25, 50]) : pick([10, 20, 25, 30, 40]);
    const pctOff = price * p / 100;
    let krOff; do { krOff = pick([10, 20, 25, 30, 40, 50, 60, 75, 80, 100]); } while (krOff === pctOff || krOff >= price);
    const A = `${p} % rabatt`, B = `${krOff} kr rabatt`;
    const best = pctOff > krOff ? A : B;
    if (niva === 3) {
      const diff = Math.abs(pctOff - krOff);
      return {
        sig: 'd' + price + p + krOff, kind: 'diff',
        task: numTask(diff, `Spelet kostar ${price} kr. Butik A ger ${p} % rabatt. Butik B ger ${krOff} kr rabatt. Hur många kronor sparar du på att välja den bästa butiken i stället för den andra?`, '',
          ['Räkna ut rabatten i kronor i båda butikerna.', `A: ${p} % av ${price} = ${pctOff} kr. B: ${krOff} kr.`, `Skillnaden: ${Math.max(pctOff, krOff)} − ${Math.min(pctOff, krOff)} = ${diff} kr.`],
          [[pctOff, 'Svarade med rabatten i butik A – frågan gäller skillnaden.']], 'kr'),
        steps: [S(`${p} % av ${price} kr =`, pctOff), S('Skillnad =', diff)]
      };
    }
    return {
      sig: price + '|' + p + '|' + krOff, kind: 'val',
      task: choiceTask(best, `Ett spel kostar ${price} kr. Vilket erbjudande ger lägst pris?`, `<div class="flex justify-center gap-3 text-sm font-bold"><div class="px-3 py-2 rounded-xl bg-sky-900/60 border border-sky-400/50">🏷️ ${A}</div><div class="px-3 py-2 rounded-xl bg-pink-900/60 border border-pink-400/50">🏷️ ${B}</div></div>`, [A, B],
        ['Gör om procentrabatten till kronor och jämför.', `${p} % av ${price} kr = ${pctOff} kr.`, `${pctOff} kr jämfört med ${krOff} kr → bäst är ${best}.`],
        { [best === A ? B : A]: 'Jämförde talen utan att räkna om procenten till kronor.' }),
      steps: [S(`${p} % av ${price} kr =`, pctOff)]
    };
  }

  K.district({
    id: 'd9_wallstreet', order: 9, districtName: 'Wall Street', lgrTopic: 'Decimaltal & procent', accentColor: 0x22c55e,
    storyIntro: 'Doc Ock har tagit över börsen på Wall Street! Han manipulerar kurserna för att finansiera sin nionde generator. Räkna rätt med decimaltal och procent så kraschar hans plan – inte börsen.',
    storyOutro: 'Kurserna stämmer igen och Doc Ocks pengar är frysta! Wall Streets generator stängs av. Spåret leder vidare ut till Queens.',
    clues: [
      { id: 'c9w_1', title: 'Peters lapp: Decimalerna', pos: { x: -16, z: -10 }, text: 'Efter kommat: tiondelar, hundradelar, tusendelar. 0,5 är större än 0,45 – jämför tiondelarna först!' },
      { id: 'c9w_2', title: 'Peters lapp: Tio, hundra, tusen', pos: { x: 16, z: -8 }, text: '· 10 = siffrorna flyttar ett steg åt vänster. / 100 = två steg åt höger. Antalet nollor = antalet steg.' },
      { id: 'c9w_3', title: 'Peters lapp: Procent', pos: { x: -15, z: 14 }, text: 'Procent betyder hundradelar. 10 % = dela med 10. 25 % = en fjärdedel. 50 % = hälften.' },
      { id: 'c9w_4', title: 'Peters lapp: Rabatt', pos: { x: 16, z: 14 }, text: 'Rabatt: räkna ut procenten i kronor och dra bort. Ökning: räkna ut procenten och lägg till.' }
    ],
    skills: [
      { skillId: 'dec_tiondelar', name: 'Tiondelar, hundradelar, tusendelar', lgrCategory: 'Taluppfattning', generate: fresh(buildTiondelar), handbookHtml: '<p>Efter kommat: <b>tiondelar</b>, <b>hundradelar</b>, <b>tusendelar</b>.</p><p class="mt-2">4,307 = 4 ental, 3 tiondelar, ' + hl('0') + ' hundradelar, 7 tusendelar.</p><p class="mt-2">Tomma platser fylls med <b>0</b>.</p>' },
      { skillId: 'dec_storleksordna', name: 'Storleksordna decimaltal', lgrCategory: 'Taluppfattning', generate: fresh(buildStorleks), handbookHtml: '<p>Skriv talen under varandra med kommat rakt under kommat. Fyll ut med nollor.</p><p class="mt-2">0,5 = 0,50 och 0,45 = 0,45 → <b>0,5 är störst</b>. Fler decimaler betyder inte ett större tal!</p>' },
      { skillId: 'dec_gange10', name: '× och ÷ med 10, 100, 1000', lgrCategory: 'Taluppfattning', generate: fresh(buildGange10), handbookHtml: '<p><b>· 10</b>: siffrorna flyttar 1 steg åt vänster. <b>· 100</b>: 2 steg. <b>/ 1000</b>: 3 steg åt höger.</p><p class="mt-2">3,45 · 100 = <b>345</b>. 72 / 1000 = <b>0,072</b>.</p>' },
      { skillId: 'dec_avrunda', name: 'Avrunda decimaltal', lgrCategory: 'Taluppfattning', generate: fresh(buildAvrunda), handbookHtml: '<p>Titta på siffran <b>efter</b> den plats du avrundar till.</p><p class="mt-2">0–4 → nedåt. 5–9 → uppåt.</p><p class="mt-2">4,67 till tiondelar → 7 ≥ 5 → <b>4,7</b>.</p>' },
      { skillId: 'dec_vaxel', name: 'Pengar och växel', lgrCategory: 'Taluppfattning', generate: fresh(buildVaxel), handbookHtml: '<p>Växel = det du betalar − priset.</p><p class="mt-2">50 − 23,90: räkna uppåt 23,90 → 24 (0,10) → 50 (26). Växel: <b>26,10 kr</b>.</p>' },
      { skillId: 'dec_mult', name: 'Decimaltal gånger heltal', lgrCategory: 'Taluppfattning', generate: fresh(buildDecMult), handbookHtml: '<p>Räkna utan kommat, sätt sedan tillbaka decimalerna.</p><p class="mt-2">4 · 2,35 → 4 · 235 = 940 → två decimaler → <b>9,40</b>.</p>' },
      { skillId: 'pct_hur_manga', name: 'Hur många procent?', lgrCategory: 'Samband och förändring', generate: fresh(buildHurMangaProcent), handbookHtml: '<p>Andelen i procent = delen / det hela, gjort om till hundradelar.</p><p class="mt-2">12 av 48 = 1/4 = 25/100 = <b>25 %</b>.</p>' },
      { skillId: 'pct_rabatt_okning', name: 'Rabatt och prisökning', lgrCategory: 'Samband och förändring', generate: fresh(buildRabattOkning), handbookHtml: '<p>1) Räkna ut procenten i kronor. 2) Rabatt: dra bort. Ökning: lägg till.</p><p class="mt-2">300 kr, 20 % rabatt: 20 % = 60 kr → 300 − 60 = <b>240 kr</b>.</p>' },
      { skillId: 'pct_erbjudande', name: 'Jämföra erbjudanden', lgrCategory: 'Samband och förändring', generate: fresh(buildErbjudande), handbookHtml: '<p>Gör om alla rabatter till kronor innan du jämför.</p><p class="mt-2">200 kr: 25 % rabatt = 50 kr, vilket är mer än 40 kr rabatt.</p>' }
    ]
  });
})();
