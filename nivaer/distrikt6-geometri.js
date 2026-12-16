/* Operation Rädda Spider-Man – Distrikt 6 Empire State: geometriska objekt, symmetri, cirkel och vinklar (Säsong 2).
   Läggs till i det befintliga distriktet level2. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, S, big, numTask, choiceTask, fresh, hl } = K;
  const COL = { line: '#fbbf24', fill: 'rgba(251,191,36,0.22)', b: '#38bdf8', dim: '#94a3b8', pink: '#f472b6', ok: '#34d399', text: '#e2e8f0' };
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible, Inter, sans-serif">${body}</svg>`;
  const poly = (pts, o) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${(o && o.fill) || COL.fill}" stroke="${(o && o.stroke) || COL.line}" stroke-width="3" stroke-linejoin="round"/>`;
  const txt = (x, y, s, c, size) => `<text x="${x}" y="${y}" fill="${c || COL.text}" font-size="${size || 13}" font-weight="bold" text-anchor="middle">${s}</text>`;
  const regular = (n, cx, cy, r, rot) => Array.from({ length: n }, (_, i) => { const a = (rot || -Math.PI / 2) + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  // Liten markering för rät vinkel i hörnet p mellan riktningarna mot a och b
  const rightMark = (p, a, b) => { const u = (q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return [dx / L * 12, dy / L * 12]; }; const ua = u(a), ub = u(b); return `<path d="M ${p[0] + ua[0]} ${p[1] + ua[1]} L ${p[0] + ua[0] + ub[0]} ${p[1] + ua[1] + ub[1]} L ${p[0] + ub[0]} ${p[1] + ub[1]}" fill="none" stroke="${COL.b}" stroke-width="2"/>`; };
  const tick = (a, b, n) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 7, ny = dx / L * 7, tx = dx / L * 4, ty = dy / L * 4; let s = ''; for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2); s += `<line x1="${mx + tx * o - nx}" y1="${my + ty * o - ny}" x2="${mx + tx * o + nx}" y2="${my + ty * o + ny}" stroke="${COL.pink}" stroke-width="2.5"/>`; } return s; };

  // ===================================================================
  // 1. Månghörningar – namn
  // ===================================================================
  const POLY = { 3: 'Triangel', 4: 'Fyrhörning', 5: 'Femhörning', 6: 'Sexhörning', 8: 'Åttahörning' };
  function buildFigurer(niva) {
    const n = pick(niva === 1 ? [3, 4, 5, 6] : [3, 4, 5, 6, 8]);
    const irregular = niva > 1 && Math.random() < 0.6;
    let pts = regular(n, 110, 90, 70, -Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0));
    if (irregular) pts = pts.map(([x, y]) => [x + rnd(-14, 14), y + rnd(-14, 14)]);
    const ans = POLY[n];
    const others = Object.values(POLY).filter((v) => v !== ans);
    return {
      sig: 'p' + n + irregular + pts[0][0].toFixed(0), kind: 'poly',
      task: choiceTask(ans, 'Ett fönster i Empire State har den här formen. Vad heter figuren?', svg(220, 180, poly(pts)), shuffle([ans].concat(shuffle(others).slice(0, 3))),
        ['Räkna hörnen (eller sidorna). Namnet säger hur många hörn figuren har.', `Figuren har ${n} hörn och ${n} sidor.${irregular ? ' Sidorna behöver inte vara lika långa.' : ''}`, `${n} hörn = ${ans.toLowerCase()}.`],
        Object.fromEntries(others.map((o) => [o, 'Räkna hörnen en gång till – sätt fingret på ett hörn och räkna varvet runt.']))),
      steps: [S('Hur många hörn har figuren?', n)]
    };
  }

  // ===================================================================
  // 2. Fyrhörningar
  // ===================================================================
  const QUADS = [
    { name: 'Kvadrat', pts: [[60, 30], [160, 30], [160, 130], [60, 130]], props: 'fyra lika långa sidor och fyra räta vinklar', marks: 'all' },
    { name: 'Rektangel', pts: [[30, 45], [190, 45], [190, 125], [30, 125]], props: 'fyra räta vinklar och motstående sidor lika långa', marks: 'rect' },
    { name: 'Romb', pts: [[110, 15], [175, 85], [110, 155], [45, 85]], props: 'fyra lika långa sidor men inga räta vinklar', marks: 'side' },
    { name: 'Parallellogram', pts: [[55, 40], [195, 40], [165, 130], [25, 130]], props: 'två par parallella sidor men inga räta vinklar', marks: 'par' },
    { name: 'Parallelltrapets', pts: [[70, 40], [150, 40], [200, 130], [20, 130]], props: 'ett par parallella sidor', marks: 'trap' }
  ];
  function buildFyrhorning(niva) {
    const pool = niva === 1 ? QUADS.slice(0, 3) : QUADS;
    const q = pick(pool);
    const P = q.pts;
    let m = '';
    if (q.marks === 'all') { for (let i = 0; i < 4; i++) { m += rightMark(P[i], P[(i + 3) % 4], P[(i + 1) % 4]); m += tick(P[i], P[(i + 1) % 4], 1); } }
    if (q.marks === 'rect') for (let i = 0; i < 4; i++) m += rightMark(P[i], P[(i + 3) % 4], P[(i + 1) % 4]);
    if (q.marks === 'side') for (let i = 0; i < 4; i++) m += tick(P[i], P[(i + 1) % 4], 1);
    if (q.marks === 'par') { m += tick(P[0], P[1], 1) + tick(P[2], P[3], 1) + tick(P[1], P[2], 2) + tick(P[3], P[0], 2); }
    const others = pool.map((x) => x.name).filter((v) => v !== q.name);
    const map = {};
    if (q.name === 'Kvadrat') map['Rektangel'] = 'En kvadrat ÄR en sorts rektangel – men alla sidor är lika långa, så det mest exakta namnet är kvadrat.';
    if (q.name === 'Romb') map['Kvadrat'] = 'Alla sidor är lika långa men vinklarna är inte räta – då är det en romb.';
    if (q.name === 'Parallellogram') map['Rektangel'] = 'Vinklarna är inte räta – då är det ingen rektangel.';
    return {
      sig: 'q' + q.name, kind: 'quad',
      task: choiceTask(q.name, 'Vad heter fyrhörningen? (Blå hörnmarkering = rät vinkel. Rosa streck = lika långa sidor.)', svg(220, 170, poly(P) + m, 260), shuffle([q.name].concat(shuffle(others).slice(0, 3))),
        ['Titta på markeringarna: räta vinklar (blå hörn) och lika långa sidor (lika många rosa streck).', `Figuren har ${q.props}.`, `Det är en ${q.name.toLowerCase()}.`],
        map),
      steps: [S('Hur många räta vinklar har figuren?', q.marks === 'all' || q.marks === 'rect' ? 4 : 0)]
    };
  }

  // ===================================================================
  // 3. Trianglar
  // ===================================================================
  const TRI = [
    { name: 'Liksidig triangel', pts: [[110, 20], [180, 140], [40, 140]], ticks: [1, 1, 1], right: false, desc: 'tre lika långa sidor' },
    { name: 'Likbent triangel', pts: [[110, 15], [160, 145], [60, 145]], ticks: [1, 0, 1], right: false, desc: 'två lika långa sidor' },
    { name: 'Rätvinklig triangel', pts: [[50, 25], [50, 140], [190, 140]], ticks: [0, 0, 0], right: true, desc: 'en rät vinkel' },
    { name: 'Oliksidig triangel', pts: [[40, 140], [200, 140], [90, 40]], ticks: [0, 0, 0], right: false, desc: 'tre olika långa sidor och ingen rät vinkel' }
  ];
  function buildTriangel(niva) {
    const T = pick(niva === 1 ? TRI.slice(0, 3) : TRI);
    const P = T.pts;
    let m = '';
    T.ticks.forEach((n, i) => { if (n) m += tick(P[i], P[(i + 1) % 3], n); });
    if (T.right) m += rightMark(P[1], P[0], P[2]);
    const names = (niva === 1 ? TRI.slice(0, 3) : TRI).map((x) => x.name);
    return {
      sig: 't' + T.name, kind: 'tri',
      task: choiceTask(T.name, 'Takbjälkarna bildar en triangel. Vilken sorts triangel är det? (Rosa streck = lika långa sidor. Blått hörn = rät vinkel.)', svg(230, 160, poly(P) + m, 260), shuffle(names),
        ['Titta på sidorna (rosa streck) och vinklarna (blå hörnmarkering).', `Triangeln har ${T.desc}.`, `Det är en ${T.name.toLowerCase()}.`],
        T.name === 'Liksidig triangel' ? { 'Likbent triangel': 'Alla tre sidor är lika långa – då kallas den liksidig.' } : {}),
      steps: [S('Hur många sidor har samma längd? (0, 2 eller 3)', T.ticks.filter(Boolean).length)]
    };
  }

  // ===================================================================
  // 4–5. Tredimensionella kroppar: namn och egenskaper
  // ===================================================================
  function iso(edges, extra) { return svg(220, 180, `<g fill="none" stroke="${COL.line}" stroke-width="3" stroke-linejoin="round">${edges}</g>${extra || ''}`, 230); }
  const dashed = (d) => `<path d="${d}" fill="none" stroke="${COL.dim}" stroke-width="2" stroke-dasharray="6 4"/>`;
  const BODIES = [
    { name: 'Kub', v: 8, e: 12, f: 6, draw: () => iso('<path d="M40 60 L120 60 L120 140 L40 140 Z M40 60 L80 30 L160 30 L120 60 M160 30 L160 110 L120 140"/>', dashed('M40 140 L80 110 L160 110 M80 110 L80 30')) },
    { name: 'Rätblock', v: 8, e: 12, f: 6, draw: () => iso('<path d="M20 70 L150 70 L150 140 L20 140 Z M20 70 L60 40 L190 40 L150 70 M190 40 L190 110 L150 140"/>', dashed('M20 140 L60 110 L190 110 M60 110 L60 40')) },
    { name: 'Cylinder', v: 0, e: 2, f: 3, draw: () => iso('<ellipse cx="110" cy="40" rx="55" ry="16"/><path d="M55 40 L55 140 M165 40 L165 140 M55 140 A55 16 0 0 0 165 140"/>', dashed('M55 140 A55 16 0 0 1 165 140')) },
    { name: 'Kon', v: 1, e: 1, f: 2, draw: () => iso('<path d="M110 20 L50 140 M110 20 L170 140 M50 140 A60 17 0 0 0 170 140"/>', dashed('M50 140 A60 17 0 0 1 170 140')) },
    { name: 'Klot', v: 0, e: 0, f: 1, draw: () => iso('<circle cx="110" cy="90" r="65"/>', `<ellipse cx="110" cy="90" rx="65" ry="18" fill="none" stroke="${COL.dim}" stroke-width="2" stroke-dasharray="6 4"/>`) },
    { name: 'Fyrsidig pyramid', v: 5, e: 8, f: 5, draw: () => iso('<path d="M110 20 L40 140 L150 140 Z M110 20 L190 115 L150 140"/>', dashed('M40 140 L80 115 L190 115 M110 20 L80 115')) },
    { name: 'Tresidigt prisma', v: 6, e: 9, f: 5, draw: () => iso('<path d="M30 140 L70 60 L110 140 Z M70 60 L170 40 L210 120 L110 140 M210 120 L110 140"/>', dashed('M30 140 L130 120 L210 120 M130 120 L170 40')) }
  ];
  function buildKroppar(niva) {
    const pool = niva === 1 ? BODIES.slice(0, 5) : BODIES;
    const B = pick(pool);
    const map = {};
    if (B.name === 'Kub') map['Rätblock'] = 'Alla kanter är lika långa – då är det en kub (en speciell sorts rätblock).';
    if (B.name === 'Rätblock') map['Kub'] = 'Kanterna är olika långa – en kub har alla kanter lika långa.';
    if (B.name === 'Klot') map['Cirkel'] = 'En cirkel är platt (2D). En boll är ett klot (3D).';
    const names = shuffle(pool.map((x) => x.name).filter((x) => x !== B.name)).slice(0, 3).concat([B.name]);
    if (B.name === 'Klot' && Math.random() < 0.5) names[0] = 'Cirkel';
    return {
      sig: 'k' + B.name, kind: 'kropp',
      task: choiceTask(B.name, 'Vad heter den tredimensionella kroppen? (Streckade linjer är kanter som är gömda bakom.)', B.draw(), shuffle(names),
        ['Titta på formen: har den platta sidor, böjda ytor eller en spets?', B.f === 6 ? 'Sex platta sidoytor som är rektanglar eller kvadrater.' : B.name === 'Cylinder' ? 'Två cirklar (botten och topp) och en böjd mantelyta.' : B.name === 'Kon' ? 'En cirkel som botten och en spets.' : B.name === 'Klot' ? 'Helt rund som en boll – inga kanter alls.' : B.name.includes('pyramid') ? 'En fyrhörning som botten och trianglar som möts i en spets.' : 'Två likadana trianglar (ändarna) och rektanglar emellan.', `Det är en ${B.name.toLowerCase()}.`],
        map),
      steps: [S('Hur många platta eller böjda ytor har kroppen?', B.f)]
    };
  }
  function buildEgenskaper(niva) {
    const B = pick(BODIES.filter((b) => [0, 1, 5, 6].includes(BODIES.indexOf(b)) || niva === 3 && b.name === 'Cylinder'));
    const what = pick(niva === 1 ? ['f', 'v'] : ['f', 'v', 'e']);
    const W = { f: ['sidoytor', 'Sidoytor är de platta (eller böjda) ytorna – som väggarna på en låda.'], v: ['hörn', 'Hörn är spetsarna där kanterna möts.'], e: ['kanter', 'Kanter är linjerna där två sidoytor möts.'] }[what];
    const ans = B[what];
    const rules = what === 'e' ? [[B.v, 'Räknade hörnen i stället för kanterna.'], [B.e - 3, 'Glömde de gömda (streckade) kanterna.']] : what === 'v' ? [[B.e, 'Räknade kanterna i stället för hörnen.'], [B.v - 1, 'Glömde det gömda hörnet bakom.']] : [[B.f - 3, 'Glömde de sidoytor som inte syns – baksidan, botten och den gömda sidan.']];
    return {
      sig: 'e' + B.name + what, kind: 'eg' + what,
      task: numTask(ans, `Hur många ${W[0]} har en ${B.name.toLowerCase()}? Tänk på de gömda (streckade) delarna också.`, B.draw(),
        [W[1], `Räkna systematiskt: först de du ser framifrån, sedan de som är gömda bakom (streckade).`, `En ${B.name.toLowerCase()} har ${B.f} sidoytor, ${B.v} hörn och ${B.e} kanter. Svar: ${ans}.`],
        rules),
      steps: [S(`Antal ${W[0]} =`, ans)]
    };
  }

  // ===================================================================
  // 6. Symmetri
  // ===================================================================
  const SYM = [
    { name: 'kvadrat', n: 4, d: () => poly([[60, 30], [160, 30], [160, 130], [60, 130]]) },
    { name: 'rektangel', n: 2, d: () => poly([[30, 45], [190, 45], [190, 115], [30, 115]]) },
    { name: 'liksidig triangel', n: 3, d: () => poly([[110, 20], [180, 140], [40, 140]]) },
    { name: 'likbent triangel', n: 1, d: () => poly([[110, 15], [155, 145], [65, 145]]) },
    { name: 'regelbunden sexhörning', n: 6, d: () => poly(regular(6, 110, 85, 70, 0)) },
    { name: 'parallellogram', n: 0, d: () => poly([[55, 40], [195, 40], [165, 130], [25, 130]]) },
    { name: 'hjärta', n: 1, d: () => `<path d="M110 145 C40 95 30 40 75 35 C95 33 105 45 110 58 C115 45 125 33 145 35 C190 40 180 95 110 145 Z" fill="${COL.fill}" stroke="${COL.line}" stroke-width="3"/>` }
  ];
  function buildSymmetri(niva) {
    if (niva === 1 || Math.random() < 0.4) {
      const yes = Math.random() < 0.5;
      const F = pick([['kvadrat', 'diag'], ['rektangel', 'diag'], ['hjärta', 'vert'], ['likbent triangel', 'vert'], ['rektangel', 'vert']]);
      const fig = SYM.find((s) => s.name === F[0]);
      let line, really;
      if (yes) { line = F[0] === 'kvadrat' ? '<line x1="50" y1="20" x2="170" y2="140"/>' : '<line x1="110" y1="5" x2="110" y2="160"/>'; really = !(F[0] === 'rektangel' && false); }
      else { line = F[0] === 'rektangel' && F[1] === 'diag' ? '<line x1="20" y1="35" x2="200" y2="125"/>' : '<line x1="35" y1="70" x2="185" y2="110"/>'; really = false; }
      const ans = really ? 'Ja' : 'Nej';
      return {
        sig: 's' + F[0] + yes, kind: 'symja',
        task: choiceTask(ans, 'Är den blå streckade linjen en symmetrilinje? (Om du viker figuren längs linjen – hamnar delarna exakt på varandra?)', svg(220, 165, fig.d() + `<g stroke="${COL.b}" stroke-width="3" stroke-dasharray="7 5">${line}</g>`, 260), ['Ja', 'Nej'],
          ['En symmetrilinje delar figuren i två spegelbilder.', 'Tänk dig att du viker papperet längs linjen. Passar de två halvorna exakt?', really ? 'Ja – halvorna blir spegelbilder av varandra.' : 'Nej – halvorna passar inte på varandra när man viker.'],
          really ? {} : { Ja: 'Linjen delar figuren i två lika stora delar men de är inte spegelbilder – vik i tanken och kontrollera.' }),
        steps: [S('Passar halvorna exakt om man viker? (ja/nej)', really ? 'ja' : 'nej')]
      };
    }
    const F = pick(niva === 2 ? SYM.slice(0, 4).concat([SYM[6]]) : SYM);
    return {
      sig: 'n' + F.name, kind: 'symantal',
      task: numTask(F.n, `Hur många symmetrilinjer har figuren (en ${F.name})?`, svg(220, 165, F.d(), 260),
        ['En symmetrilinje delar figuren i två spegelbilder. Pröva lodrätt, vågrätt och diagonalt.', F.name === 'kvadrat' ? 'En kvadrat kan vikas lodrätt, vågrätt OCH längs båda diagonalerna.' : F.name === 'rektangel' ? 'En rektangel kan vikas lodrätt och vågrätt – men inte längs diagonalerna.' : F.name === 'parallellogram' ? 'Pröva att vika – passar halvorna någon gång?' : 'Räkna alla sätt att vika så att halvorna passar.', `En ${F.name} har ${F.n} symmetrilinje${F.n === 1 ? '' : 'r'}.`],
        F.name === 'rektangel' ? [[4, 'Diagonalerna i en rektangel är inga symmetrilinjer – vik i tanken och kontrollera.']] : F.name === 'kvadrat' ? [[2, 'Glömde diagonalerna – en kvadrat kan också vikas från hörn till hörn.']] : F.name === 'parallellogram' ? [[2, 'En parallellogram passar inte på sig själv när man viker den.']] : []),
      steps: [S('Antal symmetrilinjer =', F.n)]
    };
  }

  // ===================================================================
  // 7. Cirkeln: radie och diameter
  // ===================================================================
  function buildCirkel(niva) {
    const r = niva === 1 ? rnd(2, 9) : niva === 2 ? rnd(5, 40) : rnd(11, 95) / 2;
    const askD = Math.random() < 0.5;
    const d = r * 2;
    const show = askD ? r : d, ans = askD ? d : r;
    const sv = (x) => String(x).replace('.', ',');
    const pic = svg(220, 180, `<circle cx="110" cy="90" r="72" fill="${COL.fill}" stroke="${COL.line}" stroke-width="3"/><circle cx="110" cy="90" r="4" fill="${COL.text}"/>` +
      (askD ? `<line x1="110" y1="90" x2="182" y2="90" stroke="${COL.b}" stroke-width="3"/>${txt(146, 82, `r = ${sv(r)} m`, COL.b)}` : `<line x1="38" y1="90" x2="182" y2="90" stroke="${COL.pink}" stroke-width="3"/>${txt(110, 82, `d = ${sv(d)} m`, COL.pink)}`), 230);
    return {
      sig: 'c' + r + askD, kind: askD ? 'diam' : 'radie',
      task: numTask(ans, `En rund helikopterplatta på taket har ${askD ? `radien ${sv(r)} m` : `diametern ${sv(d)} m`}. Hur lång är ${askD ? 'diametern' : 'radien'}?`, pic,
        ['Radien går från mittpunkten ut till kanten. Diametern går tvärs över hela cirkeln genom mittpunkten.', 'Diametern är två radier: d = 2 · r.', askD ? `d = 2 · ${sv(r)} = ${sv(d)} m.` : `r = ${sv(d)} / 2 = ${sv(r)} m.`],
        [[show, 'Svarade med samma mått – radien och diametern är olika långa.'], [askD ? r / 2 : d * 2, askD ? 'Delade i stället för att dubbla – diametern är dubbelt så lång som radien.' : 'Dubblade i stället för att dela – radien är hälften av diametern.']], 'm'),
      steps: [S(askD ? `2 · ${sv(r)} =` : `${sv(d)} / 2 =`, ans)]
    };
  }

  // ===================================================================
  // 8. Mäta vinklar med gradskiva
  // ===================================================================
  function gradskiva(deg) {
    const cx = 160, cy = 160, R = 130;
    let s = `<path d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z" fill="rgba(56,189,248,0.12)" stroke="${COL.b}" stroke-width="2"/>`;
    for (let a = 0; a <= 180; a += 5) {
      const rad = a * Math.PI / 180, x = Math.cos(rad), y = Math.sin(rad), big = a % 10 === 0;
      s += `<line x1="${cx + (R - (big ? 14 : 7)) * x}" y1="${cy - (R - (big ? 14 : 7)) * y}" x2="${cx + R * x}" y2="${cy - R * y}" stroke="#cbd5e1" stroke-width="${big ? 1.6 : 1}"/>`;
      if (a % 30 === 0) {
        s += `<text x="${cx + (R - 26) * x}" y="${cy - (R - 26) * y + 4}" fill="#e2e8f0" font-size="11" font-weight="bold" text-anchor="middle">${a}</text>`;
        s += `<text x="${cx + (R - 44) * x}" y="${cy - (R - 44) * y + 4}" fill="#94a3b8" font-size="9" text-anchor="middle">${180 - a}</text>`;
      }
    }
    const rad = deg * Math.PI / 180;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + R + 12}" y2="${cy}" stroke="${COL.line}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + (R + 12) * Math.cos(rad)}" y2="${cy - (R + 12) * Math.sin(rad)}" stroke="${COL.line}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<path d="M ${cx + 30} ${cy} A 30 30 0 0 0 ${cx + 30 * Math.cos(rad)} ${cy - 30 * Math.sin(rad)}" fill="none" stroke="${COL.pink}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="4" fill="#e2e8f0"/>`;
    return svg(320, 170, s, 380);
  }
  function buildGradskiva(niva) {
    let deg; do { deg = niva === 1 ? 10 * rnd(2, 16) : niva === 2 ? 5 * rnd(3, 34) : rnd(12, 168); } while (deg === 90 && Math.random() < 0.7);
    return {
      sig: 'g' + deg, kind: 'grad',
      task: numTask(deg, 'Lasern ska riktas i rätt vinkel. Läs av gradskivan: hur många grader är den rosa vinkeln?', gradskiva(deg),
        ['Vinkelns ena ben ligger längs 0-linjen till höger. Använd därför den YTTRE skalan (de vita talen) som börjar på 0 till höger.', `Följ det andra benet ut till skalan. Är vinkeln spetsig (mindre än 90°) eller trubbig (större än 90°)? Kontrollera att svaret passar.`, `Vinkeln är ${deg}°.`],
        [[180 - deg, 'Läste den inre skalan (fel håll) – vinkelns ben börjar vid 0 på den yttre skalan.'], [deg + 10, 'Läste av fel streck – räkna strecken noga.'], [deg - 10, 'Läste av fel streck – räkna strecken noga.']], '°'),
      steps: [S('Är vinkeln spetsig eller trubbig? (skriv spetsig/trubbig/rät)', deg < 90 ? 'spetsig' : deg > 90 ? 'trubbig' : 'rät'), S('Vinkeln i grader =', deg)]
    };
  }

  // ===================================================================
  // 9. Vinkelsumman i en triangel
  // ===================================================================
  function buildVinkelsumma(niva) {
    let a, b; do { a = niva === 1 ? 10 * rnd(3, 9) : rnd(25, 100); b = niva === 1 ? 10 * rnd(3, 9) : rnd(20, 100); } while (a + b > 150);
    if (niva === 3 && Math.random() < 0.4) { a = 90; b = rnd(20, 60); }
    const c = 180 - a - b;
    // Triangeln ritas med de riktiga vinklarna och skalas in i bilden
    const ra = a * Math.PI / 180, rb = b * Math.PI / 180, l = Math.sin(rb) / Math.sin(ra + rb);
    const raw = [[0, 0], [1, 0], [Math.cos(ra) * l, Math.sin(ra) * l]];
    const minX = Math.min(...raw.map((q) => q[0])), maxX = Math.max(...raw.map((q) => q[0])), maxY = Math.max(...raw.map((q) => q[1]));
    const sc = Math.min(190 / (maxX - minX), 120 / maxY);
    const P = raw.map((q) => [30 + (q[0] - minX) * sc + (190 - (maxX - minX) * sc) / 2, 145 - q[1] * sc]);
    const inward = (i, d) => { const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3, dx = cx - P[i][0], dy = cy - P[i][1], L = Math.hypot(dx, dy); return [P[i][0] + dx / L * d, P[i][1] + dy / L * d + 4]; };
    const la = [P[0][0] - 16, P[0][1] + 17], lb = [P[1][0] + 16, P[1][1] + 17], lc = inward(2, 24);
    const pic = svg(250, 172, poly(P) + (a === 90 ? rightMark(P[0], P[1], P[2]) : '') + txt(la[0], la[1], a + '°', COL.b, 13) + txt(lb[0], lb[1], b + '°', COL.b, 13) + txt(lc[0], lc[1], '?', COL.pink, 16), 280);
    return {
      sig: 'v' + a + b, kind: 'vsum',
      task: numTask(c, 'Vinklarna i en triangel är tillsammans alltid 180°. Hur stor är vinkeln med frågetecknet?', pic,
        ['Alla tre vinklarna i en triangel blir tillsammans 180°.', `Lägg ihop de två kända vinklarna: ${a}° + ${b}° = ${a + b}°.`, `180° − ${a + b}° = ${c}°.`],
        [[360 - a - b, 'Använde 360° – det gäller fyrhörningar. En triangel har vinkelsumman 180°.'], [a + b, 'Lade ihop vinklarna men drog inte bort från 180°.']], '°'),
      steps: [S(`${a} + ${b} =`, a + b), S(`180 − ${a + b} =`, c)]
    };
  }

  K.district({
    id: 'level2',
    skills: [
      { skillId: 'geo_manghorningar', name: 'Månghörningar', lgrCategory: 'Geometri', generate: fresh(buildFigurer), handbookHtml: '<p>Namnet säger hur många hörn figuren har: <b>tri</b>angel 3, <b>fyr</b>hörning 4, <b>fem</b>hörning 5, <b>sex</b>hörning 6, <b>åtta</b>hörning 8.</p><p class="mt-2">En månghörning har lika många sidor som hörn.</p>' },
      { skillId: 'geo_fyrhorningar', name: 'Fyrhörningar', lgrCategory: 'Geometri', generate: fresh(buildFyrhorning), handbookHtml: '<ul class="list-disc pl-4 space-y-1"><li><b>Kvadrat:</b> 4 lika långa sidor, 4 räta vinklar</li><li><b>Rektangel:</b> 4 räta vinklar</li><li><b>Romb:</b> 4 lika långa sidor</li><li><b>Parallellogram:</b> 2 par parallella sidor</li><li><b>Parallelltrapets:</b> 1 par parallella sidor</li></ul>' },
      { skillId: 'geo_trianglar', name: 'Olika trianglar', lgrCategory: 'Geometri', generate: fresh(buildTriangel), handbookHtml: '<ul class="list-disc pl-4 space-y-1"><li><b>Liksidig:</b> 3 lika långa sidor</li><li><b>Likbent:</b> 2 lika långa sidor</li><li><b>Rätvinklig:</b> en rät vinkel (90°)</li><li><b>Oliksidig:</b> alla sidor olika långa</li></ul>' },
      { skillId: 'geo_kroppar', name: 'Tredimensionella kroppar', lgrCategory: 'Geometri', generate: fresh(buildKroppar), handbookHtml: '<p><b>Kub</b> (tärning), <b>rätblock</b> (skokartong), <b>cylinder</b> (burk), <b>kon</b> (strut), <b>klot</b> (boll), <b>pyramid</b> och <b>prisma</b>.</p><p class="mt-2">2D-figurer är platta (cirkel, kvadrat). 3D-kroppar har djup (klot, kub).</p>' },
      { skillId: 'geo_kropp_egenskaper', name: 'Hörn, kanter och sidoytor', lgrCategory: 'Geometri', generate: fresh(buildEgenskaper), handbookHtml: '<p><b>Sidoyta:</b> en platt yta. <b>Kant:</b> där två ytor möts. <b>Hörn:</b> där kanter möts.</p><p class="mt-2">Kub: 6 sidoytor, 12 kanter, 8 hörn. Glöm inte de gömda delarna!</p>' },
      { skillId: 'geo_symmetri', name: 'Symmetri', lgrCategory: 'Geometri', generate: fresh(buildSymmetri), handbookHtml: '<p>En <b>symmetrilinje</b> delar en figur i två spegelbilder. Vik i tanken – passar halvorna exakt?</p><p class="mt-2">Kvadrat: 4 linjer. Rektangel: 2 (inte diagonalerna!). Liksidig triangel: 3.</p>' },
      { skillId: 'geo_cirkel', name: 'Cirkeln: radie och diameter', lgrCategory: 'Geometri', generate: fresh(buildCirkel), handbookHtml: '<p><b>Radie (r):</b> från mittpunkten till kanten.</p><p><b>Diameter (d):</b> tvärs över genom mittpunkten.</p><p class="mt-2"><b>d = 2 · r</b> och <b>r = d / 2</b>.</p>' },
      { skillId: 'geo_gradskiva', name: 'Mäta vinklar med gradskiva', lgrCategory: 'Geometri', generate: fresh(buildGradskiva), handbookHtml: '<p>1) Lägg gradskivans mittpunkt i vinkelns spets.</p><p>2) Lägg ena benet längs 0-linjen.</p><p>3) Läs av skalan som <b>börjar på 0</b> vid det benet.</p><p class="mt-2">Kontrollera: spetsig vinkel &lt; 90°, trubbig &gt; 90°.</p>' },
      { skillId: 'geo_vinkelsumma', name: 'Vinkelsumman i en triangel', lgrCategory: 'Geometri', generate: fresh(buildVinkelsumma), handbookHtml: '<p>Vinklarna i en triangel är tillsammans alltid <b>180°</b>.</p><p class="mt-2">50° + 70° + ? = 180° → ? = 180° − 120° = <b>60°</b>.</p>' }
    ]
  });
})();
