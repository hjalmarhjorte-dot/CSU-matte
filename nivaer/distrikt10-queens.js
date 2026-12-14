/* Operation Rädda Spider-Man – Distrikt 10 Queens: omkrets, area och skala (Säsong 3).
   Nytt distrikt d10_queens. kampanj.js flyttar hit geo_rekt_area, geo_triangel_area och geo_skala. */
(function () {
  'use strict';
  const K = window.SPIDER_KIT;
  if (!K) return;
  const { rnd, pick, shuffle, model, S, sv, big, numTask, choiceTask, fresh, hl } = K;
  const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${max || w}px" font-family="Atkinson Hyperlegible,Inter,sans-serif">${body}</svg>`;
  const T = (x, y, s, c, size, anchor) => `<text x="${x}" y="${y}" fill="${c || '#e2e8f0'}" font-size="${size || 13}" font-weight="bold" text-anchor="${anchor || 'middle'}">${s}</text>`;
  const FILL = 'rgba(56,189,248,0.25)', LINE = '#38bdf8', AMB = '#fbbf24';
  const poly = (pts, fill, stroke) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill || FILL}" stroke="${stroke || LINE}" stroke-width="2.5" stroke-linejoin="round"/>`;

  // ===================================================================
  // 1. Omkrets av månghörningar
  // ===================================================================
  function lShape(W, H, cw, ch, labels) {
    const s = Math.min(200 / W, 130 / H), x0 = 40, y0 = 20;
    const P = (x, y) => [x0 + x * s, y0 + y * s];
    const pts = [P(0, 0), P(W - cw, 0), P(W - cw, ch), P(W, ch), P(W, H), P(0, H)];
    let b = poly(pts);
    const L = labels;
    if (L.top) b += T(x0 + (W - cw) * s / 2, y0 - 5, L.top, AMB);
    if (L.innerV) b += T(x0 + (W - cw) * s + 18, y0 + ch * s / 2 + 4, L.innerV, AMB);
    if (L.innerH) b += T(x0 + (W - cw / 2) * s, y0 + ch * s - 6, L.innerH, AMB);
    if (L.right) b += T(x0 + W * s + 22, y0 + (ch + (H - ch) / 2) * s + 4, L.right, AMB);
    if (L.bottom) b += T(x0 + W * s / 2, y0 + H * s + 18, L.bottom, AMB);
    if (L.left) b += T(x0 - 20, y0 + H * s / 2 + 4, L.left, AMB);
    return svg(x0 * 2 + W * s + 20, y0 + H * s + 30, b, 340);
  }
  function rectSvg(a, b, la, lb, extra) {
    const s = Math.min(220 / a, 120 / b), x0 = 40, y0 = 15;
    return svg(x0 * 2 + a * s, y0 + b * s + 30, `<rect x="${x0}" y="${y0}" width="${a * s}" height="${b * s}" fill="${FILL}" stroke="${LINE}" stroke-width="2.5"/>` + T(x0 + a * s / 2, y0 + b * s + 20, la, AMB) + T(x0 - 18, y0 + b * s / 2 + 4, lb, AMB) + (extra || ''), 320);
  }
  function regSvg(n, side) {
    const R = 60, cx = 90, cy = 75;
    const pts = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
    const m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
    return svg(180, 150, poly(pts) + T(m[0] + 18, m[1] - 4, side, AMB), 200);
  }
  const NAMES = { 5: 'femhörning', 6: 'sexhörning', 8: 'åttahörning' };
  function buildOmkrets(niva) {
    if (niva === 1) {
      if (pick([0, 1])) {
        const a = rnd(3, 15), b = rnd(2, 10), ans = 2 * a + 2 * b;
        return {
          sig: 'r' + a + 'x' + b, kind: 'rekt',
          task: numTask(ans, `Ett staket ska gå runt en rektangulär trädgård i Queens. Hur långt blir staketet (omkretsen)?`, rectSvg(a, b, a + ' m', b + ' m'),
            ['Omkretsen är sträckan runt hela figuren. En rektangel har två långa och två korta sidor.', `${a} + ${b} + ${a} + ${b}`, `Omkretsen = ${ans} m.`],
            [[a * b, 'Räknade arean (gånger) – omkretsen är sträckan runt.'], [a + b, 'Räknade bara två sidor – det finns fyra.']], 'm'),
          steps: [S(`${a} + ${b} =`, a + b), S('Dubbelt så mycket =', ans)]
        };
      }
      let s1, s2, s3; do { s1 = rnd(3, 12); s2 = rnd(3, 12); s3 = rnd(3, 12); } while (s1 + s2 <= s3 || s1 + s3 <= s2 || s2 + s3 <= s1);
      const ans = s1 + s2 + s3;
      const b = poly([[30, 130], [190, 130], [110, 20]]) + T(110, 150, s1 + ' m', AMB) + T(55, 70, s2 + ' m', AMB) + T(168, 70, s3 + ' m', AMB);
      return {
        sig: 't' + s1 + s2 + s3, kind: 'tri',
        task: numTask(ans, 'Hur lång är omkretsen av den triangelformade rabatten?', svg(220, 160, b, 260),
          ['Omkretsen = alla sidor tillsammans.', `${s1} + ${s2} + ${s3}`, `Omkretsen = ${ans} m.`], [], 'm'),
        steps: [S(`${s1} + ${s2} + ${s3} =`, ans)]
      };
    }
    if (niva === 2) {
      const W = rnd(8, 16), H = rnd(6, 12), cw = rnd(2, W - 3), ch = rnd(2, H - 3), ans = 2 * W + 2 * H;
      return {
        sig: 'L' + W + H + cw + ch, kind: 'L',
        task: numTask(ans, 'Två sidor saknar mått. Hur lång är omkretsen av den L-formade lekplatsen?', lShape(W, H, cw, ch, { top: (W - cw) + ' m', right: (H - ch) + ' m', bottom: W + ' m', left: H + ' m' }),
          ['Räkna först ut de två sidorna som saknas. Den översta och den inre vågräta sidan är tillsammans lika långa som botten.', `Den inre vågräta sidan = ${W} − ${W - cw} = ${cw} m. Den inre lodräta = ${H} − ${H - ch} = ${ch} m.`, `${W} + ${H} + ${W - cw} + ${ch} + ${cw} + ${H - ch} = ${ans} m.`],
          [[W + H + (W - cw) + (H - ch), 'Glömde de två sidorna som saknar mått.'], [W * H - cw * ch, 'Räknade arean – omkretsen är sträckan runt.']], 'm'),
        steps: [S('Den inre vågräta sidan =', cw), S('Den inre lodräta sidan =', ch), S('Omkrets =', ans)]
      };
    }
    const n = pick([5, 6, 8]), s = rnd(3, 15);
    if (pick([0, 1])) {
      const ans = n * s;
      return {
        sig: 'n' + n + 's' + s, kind: 'reg',
        task: numTask(ans, `Glob-fontänen har formen av en regelbunden ${NAMES[n]} där alla sidor är ${s} m. Hur lång är omkretsen?`, regSvg(n, s + ' m'),
          [`En regelbunden ${NAMES[n]} har ${n} lika långa sidor.`, `${n} · ${s}`, `Omkretsen = ${ans} m.`], [[s * 4, 'Räknade som en fyrhörning – räkna hörnen.']], 'm'),
        steps: [S('Antal sidor =', n), S(`${n} · ${s} =`, ans)]
      };
    }
    const P = n * s;
    return {
      sig: 'b' + n + 's' + s, kind: 'regB',
      task: numTask(s, `En regelbunden ${NAMES[n]} har omkretsen ${P} m. Hur lång är en sida?`, regSvg(n, '? m'),
        ['Alla sidor är lika långa – dela omkretsen med antalet sidor.', `${P} / ${n}`, `En sida = ${s} m.`], [[P * n, 'Multiplicerade – omkretsen ska delas.']], 'm'),
      steps: [S(`${P} / ${n} =`, s)]
    };
  }

  // ===================================================================
  // 2. Area av parallellogram
  // ===================================================================
  function paraSvg(b, h, sl, lb, lh, ls) {
    const s = Math.min(170 / (b + sl), 110 / h), x0 = 30, y0 = 20;
    const off = sl * s;
    const pts = [[x0 + off, y0], [x0 + off + b * s, y0], [x0 + b * s, y0 + h * s], [x0, y0 + h * s]];
    let g = poly(pts);
    g += `<line x1="${x0 + off}" y1="${y0}" x2="${x0 + off}" y2="${y0 + h * s}" stroke="${AMB}" stroke-width="2" stroke-dasharray="5 4"/><rect x="${x0 + off}" y="${y0 + h * s - 10}" width="10" height="10" fill="none" stroke="${AMB}"/>`;
    g += T(x0 + b * s / 2, y0 + h * s + 20, lb, AMB) + T(x0 + off + 22, y0 + h * s / 2 + 4, lh, AMB, 13, 'start') + T(x0 + off / 2 - 18, y0 + h * s / 2, ls, '#94a3b8');
    return svg(x0 * 2 + (b + sl) * s + 40, y0 + h * s + 30, g, 330);
  }
  function buildParallellogram(niva) {
    const b = rnd(niva === 1 ? 3 : 6, niva === 1 ? 9 : 15), h = rnd(2, niva === 1 ? 6 : 10), sl = rnd(2, 4);
    const side = Math.round(Math.sqrt(h * h + sl * sl) * 10) / 10;
    const A = b * h;
    if (niva === 3) {
      return {
        sig: 'H' + b + h, kind: 'hojd',
        task: numTask(h, `Parallellogrammen har arean ${A} m² och basen ${b} m. Hur hög är den?`, paraSvg(b, h, sl, b + ' m', 'h = ?', ''),
          ['Area = bas · höjd. Arbeta baklänges.', `${b} · h = ${A}  →  h = ${A} / ${b}`, `h = ${h} m.`], [[A * b, 'Multiplicerade – dela arean med basen.']], 'm'),
        steps: [S(`${A} / ${b} =`, h)]
      };
    }
    return {
      sig: 'P' + b + h + sl, kind: 'area',
      task: numTask(A, 'Hur stor är arean av den parallellogramformade parkeringsplatsen?', paraSvg(b, h, sl, b + ' m', h + ' m', sv(side) + ' m'),
        ['Area = bas · höjd. Höjden är den streckade linjen som står vinkelrätt mot basen – inte den sneda sidan.', `Klipp av triangeln till vänster och flytta den till höger: då blir det en rektangel ${b} · ${h}.`, `${b} · ${h} = ${A} m².`],
        [[Math.round(b * side * 10) / 10, 'Använde den sneda sidan – höjden ska vara vinkelrät mot basen.'], [2 * b + 2 * side, 'Räknade omkretsen.']], 'm²'),
      steps: [S(`${b} · ${h} =`, A)],
      model: model('rutnat', { w: b, h, caption: `${b} · ${h} = ${A} rutor` })
    };
  }

  // ===================================================================
  // 3. Sammansatta figurer
  // ===================================================================
  function buildSammansatt(niva) {
    const W = rnd(8, 16), H = rnd(6, 12), cw = rnd(2, W - 3), ch = rnd(2, H - 3);
    const A = W * H - cw * ch;
    if (niva === 1) {
      // två rektanglar bredvid varandra, alla mått givna
      const a1 = W - cw, a2 = cw, h1 = H, h2 = H - ch;
      const ans = a1 * h1 + a2 * h2;
      return {
        sig: 's' + W + H + cw + ch, kind: 'del',
        task: numTask(ans, 'Dela figuren i två rektanglar. Hur stor är hela arean?', lShape(W, H, cw, ch, { top: a1 + ' m', right: h2 + ' m', bottom: W + ' m', left: H + ' m', innerH: cw + ' m' }),
          ['Dra en linje så att figuren blir två rektanglar. Räkna arean av varje del.', `Vänster del: ${a1} · ${h1} = ${a1 * h1}. Höger del: ${a2} · ${h2} = ${a2 * h2}.`, `${a1 * h1} + ${a2 * h2} = ${ans} m².`],
          [[W * H, 'Räknade hela den stora rektangeln – en bit saknas.'], [2 * W + 2 * H, 'Räknade omkretsen.']], 'm²'),
        steps: [S(`${a1} · ${h1} =`, a1 * h1), S(`${a2} · ${h2} =`, a2 * h2), S('Total area =', ans)]
      };
    }
    if (niva === 2) {
      return {
        sig: 'm' + W + H + cw + ch, kind: 'minus',
        task: numTask(A, 'Lekplatsen är en stor rektangel där ett hörn är bortklippt. Hur stor är arean?', lShape(W, H, cw, ch, { bottom: W + ' m', left: H + ' m', innerH: cw + ' m', innerV: ch + ' m' }),
          ['Räkna arean av hela den stora rektangeln och dra bort den bortklippta biten.', `Stor rektangel: ${W} · ${H} = ${W * H}. Bortklippt: ${cw} · ${ch} = ${cw * ch}.`, `${W * H} − ${cw * ch} = ${A} m².`],
          [[W * H, 'Glömde dra bort den bortklippta biten.'], [W * H + cw * ch, 'Lade till biten i stället för att dra bort den.']], 'm²'),
        steps: [S(`${W} · ${H} =`, W * H), S(`${cw} · ${ch} =`, cw * ch), S('Area =', A)]
      };
    }
    // niva 3: ta reda på saknade mått själv
    return {
      sig: 'x' + W + H + cw + ch, kind: 'hitta',
      task: numTask(A, 'Alla mått står inte utskrivna. Hur stor är arean?', lShape(W, H, cw, ch, { top: (W - cw) + ' m', right: (H - ch) + ' m', bottom: W + ' m', left: H + ' m' }),
        ['Räkna först ut den bortklippta bitens mått med hjälp av de sidor som finns.', `Bitens bredd = ${W} − ${W - cw} = ${cw}. Bitens höjd = ${H} − ${H - ch} = ${ch}.`, `${W} · ${H} − ${cw} · ${ch} = ${W * H} − ${cw * ch} = ${A} m².`],
        [[W * H, 'Glömde dra bort den bortklippta biten.'], [(W - cw) * (H - ch), 'Multiplicerade fel sidor.']], 'm²'),
      steps: [S('Bitens bredd =', cw), S('Bitens höjd =', ch), S('Area =', A)]
    };
  }

  // ===================================================================
  // 4. Uppskatta area med rutor
  // ===================================================================
  function gridShape(cells, halves, cols, rows, unit) {
    const c = 30, x0 = 10, y0 = 10;
    let b = '';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) b += `<rect x="${x0 + x * c}" y="${y0 + y * c}" width="${c}" height="${c}" fill="none" stroke="#334155"/>`;
    cells.forEach(([x, y]) => { b += `<rect x="${x0 + x * c}" y="${y0 + y * c}" width="${c}" height="${c}" fill="${FILL}" stroke="${LINE}"/>`; });
    halves.forEach(([x, y, k]) => {
      const X = x0 + x * c, Y = y0 + y * c;
      const tri = [[[X, Y + c], [X + c, Y + c], [X + c, Y]], [[X, Y], [X, Y + c], [X + c, Y + c]], [[X, Y], [X + c, Y], [X, Y + c]], [[X, Y], [X + c, Y], [X + c, Y + c]]][k];
      b += poly(tri, 'rgba(251,191,36,0.35)', AMB);
    });
    b += T(x0 + cols * c - 4, y0 + rows * c + 18, unit, '#94a3b8', 11, 'end');
    return svg(x0 * 2 + cols * c, y0 + rows * c + 26, b, 300);
  }
  function makeBlob(cols, rows, n) {
    const set = new Set(), cells = [];
    let x = rnd(2, cols - 3), y = rnd(1, rows - 2);
    set.add(x + ',' + y); cells.push([x, y]);
    let guard = 0;
    while (cells.length < n && guard++ < 500) {
      const [bx, by] = pick(cells), d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const nx = bx + d[0], ny = by + d[1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || set.has(nx + ',' + ny)) continue;
      set.add(nx + ',' + ny); cells.push([nx, ny]);
    }
    return { cells, set };
  }
  function buildRutor(niva) {
    const cols = 8, rows = 6, n = rnd(niva === 1 ? 5 : 6, niva === 1 ? 11 : 13);
    const { cells, set } = makeBlob(cols, rows, n);
    const halves = [];
    if (niva >= 2) {
      const want = 2 * rnd(1, 3);
      const free = [];
      cells.forEach(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const k = (x + dx) + ',' + (y + dy); if (x + dx >= 0 && y + dy >= 0 && x + dx < cols && y + dy < rows && !set.has(k) && !free.some((f) => f.k === k)) free.push({ k, x: x + dx, y: y + dy, o: dy === -1 ? [0, 1] : dy === 1 ? [2, 3] : dx === 1 ? [1, 2] : [0, 3] }); }));
      shuffle(free).slice(0, Math.min(want, free.length - free.length % 2)).forEach((f) => halves.push([f.x, f.y, pick(f.o)]));
      if (halves.length % 2) halves.pop();
    }
    const unitArea = niva === 3 ? 4 : 1;
    const rutor = cells.length + halves.length / 2, ans = rutor * unitArea;
    const unit = niva === 3 ? '1 ruta = 2 m · 2 m = 4 m²' : '1 ruta = 1 m²';
    return {
      sig: cells.map((c) => c.join('')).join('|') + halves.length + niva, kind: niva === 1 ? 'hela' : niva === 2 ? 'halva' : 'skala',
      task: numTask(ans, niva === 1 ? 'Hur stor är rabattens area? Räkna rutorna.' : niva === 2 ? 'Räkna hela rutor och halva rutor (trianglar). Hur stor är arean?' : 'Varje ruta är 4 m². Hur stor är arean av figuren?', gridShape(cells, halves, cols, rows, unit),
        [niva === 1 ? 'Räkna rutorna en rad i taget och pricka av.' : 'Räkna de hela rutorna först. Två halva rutor blir en hel.', `Hela rutor: ${cells.length}.${halves.length ? ' Halva rutor: ' + halves.length + ' → ' + halves.length / 2 + ' hela.' : ''}`, niva === 3 ? `${rutor} rutor · 4 m² = ${ans} m².` : `Arean = ${ans} m².`],
        [[cells.length + halves.length, 'Räknade halva rutor som hela.'], [cells.length * unitArea, 'Glömde de halva rutorna.'], [rutor, niva === 3 ? 'Räknade rutor – varje ruta är 4 m².' : NaN]], 'm²'),
      steps: (halves.length ? [S('Hela rutor =', cells.length), S('Halva rutor blir hela =', halves.length / 2)] : []).concat(niva === 3 ? [S('Rutor totalt =', rutor), S('Area i m² =', ans)] : [S('Area =', ans)])
    };
  }

  // ===================================================================
  // 5. Area eller omkrets?
  // ===================================================================
  const SIT = [
    ['Ett staket ska byggas runt hagen.', 'Omkrets'], ['Golvet i köket ska täckas med klinkers.', 'Area'], ['En list ska sättas runt hela fönstret.', 'Omkrets'],
    ['Gräsmattan ska sås med gräsfrö.', 'Area'], ['Spider-Man springer ett varv runt kvarteret.', 'Omkrets'], ['En matta ska täcka hela rummet.', 'Area'],
    ['Ett band ska sitta runt kanten på en tårta.', 'Omkrets'], ['Väggen ska målas.', 'Area'], ['Ett ljusband ska gå runt en skylt.', 'Omkrets'],
    ['Taket ska täckas med solpaneler.', 'Area'], ['En tavla ska få en ram.', 'Omkrets'], ['Planen ska täckas med konstgräs.', 'Area']
  ];
  function buildAreaEllerOmkrets(niva) {
    const [txt, ans] = pick(SIT);
    if (niva === 3) {
      const unit = ans === 'Area' ? 'm²' : 'm';
      return {
        sig: 'u' + txt, kind: 'enhet',
        task: choiceTask(unit, `${txt} Vilken enhet passar för svaret?`, '', ['m', 'm²'],
          ['Sträckan runt något (omkrets) mäts i längdenheter. Hur mycket yta något täcker (area) mäts i kvadratenheter.', `Handlar det om sträckan runt kanten eller om ytan? Här är det ${ans.toLowerCase()}.`, `${ans} mäts i ${unit}.`],
          { [unit === 'm' ? 'm²' : 'm']: ans === 'Area' ? 'Area mäts i kvadratmeter (m²).' : 'Omkrets är en längd och mäts i meter (m).' }),
        steps: [S('Area eller omkrets?', ans)]
      };
    }
    return {
      sig: txt, kind: 'val',
      task: choiceTask(ans, `${txt} Ska man räkna ut area eller omkrets?`, '', ['Area', 'Omkrets'],
        ['Omkrets = sträckan runt kanten. Area = hur stor yta något täcker.', `Tänk: ska något gå RUNT kanten eller TÄCKA ytan?`, `Svaret är ${ans.toLowerCase()}.`],
        { [ans === 'Area' ? 'Omkrets' : 'Area']: 'Blandade ihop – omkrets är runt kanten, area är ytan inuti.' }),
      steps: [S('Area eller omkrets?', ans)]
    };
  }

  // ===================================================================
  // 6. Areaenheter
  // ===================================================================
  function buildAreaenheter(niva) {
    const opts = niva === 1 ? [['m²', 'dm²', 100, rnd(2, 12)], ['dm²', 'cm²', 100, rnd(2, 9)]] : niva === 2 ? [['dm²', 'cm²', 100, rnd(2, 15)], ['cm²', 'dm²', 0.01, rnd(2, 9) * 100], ['dm²', 'm²', 0.01, rnd(3, 12) * 100]] : [['m²', 'cm²', 10000, rnd(2, 6)], ['m²', 'dm²', 100, pick([1.5, 2.5, 0.5, 3.5, 0.25])], ['cm²', 'dm²', 0.01, pick([250, 50, 1250, 75])]];
    const [from, to, f, v] = pick(opts);
    const ans = Math.round(v * f * 10000) / 10000;
    const wrong10 = Math.round((f > 1 ? v * Math.sqrt(f) : v / Math.sqrt(1 / f)) * 10000) / 10000;
    return {
      sig: v + from + to, kind: from + to,
      task: numTask(sv(ans), `Ett golv i Queens är ${sv(v)} ${from}. Hur många ${to} är det?`, big(`${sv(v)} ${from} = ? ${to}`),
        ['En areaenhet är en ruta. 1 dm² är en ruta som är 10 cm · 10 cm = 100 cm². Därför är steget mellan areaenheter 100, inte 10.', `1 m² = 100 dm². 1 dm² = 100 cm². 1 m² = 10 000 cm². Från ${from} till ${to}: ${f > 1 ? '· ' + f : '/ ' + Math.round(1 / f)}.`, `${sv(v)} ${f > 1 ? '·' : '/'} ${f > 1 ? f : Math.round(1 / f)} = ${sv(ans)} ${to}.`],
        [[wrong10, 'Använde 10 som steg – för areaenheter är steget 100.'], [Math.round(v / f * 10000) / 10000, 'Räknade åt fel håll.']], to),
      steps: [S(`Gånger eller delat med vilket tal?`, f > 1 ? f : Math.round(1 / f)), S(`${sv(v)} ${from} =`, sv(ans))],
      model: model('rutnat', { w: 10, h: 10, caption: '1 dm² = 10 cm · 10 cm = 100 cm²' })
    };
  }

  // ===================================================================
  // 7. Förstoring med skala
  // ===================================================================
  const BUGS = ['myra', 'nyckelpiga', 'spindel', 'fluga', 'skalbagge'];
  function buildForstoring(niva) {
    const k = niva === 1 ? pick([2, 5, 10]) : rnd(2, 10);
    const real = rnd(2, niva === 1 ? 9 : 15), bild = real * k, bug = pick(BUGS);
    if (niva === 1 || (niva === 2 && pick([0, 1]))) {
      return {
        sig: 'b' + k + real, kind: 'bild',
        task: numTask(bild, `En ${bug} är ${real} mm lång i verkligheten. Peter fotar den i skala ${k}:1. Hur lång är den på bilden?`, big(`${k} : 1`),
          [`Skala ${k}:1 betyder att bilden är ${k} gånger större än verkligheten (förstoring).`, `Bildens längd = ${real} · ${k}`, `${real} · ${k} = ${bild} mm.`],
          [[real, 'Svarade med verkliga längden.'], [Math.round(real / k * 100) / 100, 'Delade – vid förstoring blir bilden större.']], 'mm'),
        steps: [S(`${real} · ${k} =`, bild)]
      };
    }
    if (niva === 2) {
      return {
        sig: 'v' + k + real, kind: 'verklig',
        task: numTask(real, `På bilden är en ${bug} ${bild} mm lång. Skalan är ${k}:1. Hur lång är den i verkligheten?`, big(`${k} : 1`),
          [`Skala ${k}:1 = bilden är ${k} gånger större. Verkligheten är alltså mindre.`, `Verklig längd = ${bild} / ${k}`, `${bild} / ${k} = ${real} mm.`],
          [[bild * k, 'Multiplicerade – i verkligheten är djuret mindre än på bilden.']], 'mm'),
        steps: [S(`${bild} / ${k} =`, real)]
      };
    }
    return {
      sig: 's' + k + real, kind: 'skala',
      task: numTask(k, `En ${bug} är ${real} mm i verkligheten och ${bild} mm på bilden. Skalan är ?:1. Vilket tal ska stå där frågetecknet är?`, big('? : 1'),
        ['Skalan visar hur många gånger större bilden är än verkligheten.', `${bild} / ${real}`, `${bild} / ${real} = ${k}. Skalan är ${k}:1.`],
        [[bild - real, 'Räknade skillnaden – skalan är hur många GÅNGER större.']]),
      steps: [S(`${bild} / ${real} =`, k)]
    };
  }

  K.district({
    id: 'd10_queens', order: 10, districtName: 'Queens', lgrTopic: 'Omkrets, area & skala', accentColor: 0xf97316,
    storyIntro: 'I Queens, där Peter Parker växte upp, har Doc Ock byggt sin tionde generator under den stora jordgloben i parken. Mät upp omkretsar, räkna areor och skala om ritningarna för att hitta den!',
    storyOutro: 'Måtten stämde och generatorn under jordgloben stängs av! Peters gamla grannar jublar. Nu bär spåret ut mot nöjesparken på Coney Island.',
    clues: [
      { id: 'c10q_1', title: 'Peters lapp: Omkrets', pos: { x: -16, z: -10 }, text: 'Omkrets = sträckan runt hela figuren. Lägg ihop alla sidor. Saknas en sida? Använd de sidor som syns.' },
      { id: 'c10q_2', title: 'Peters lapp: Area', pos: { x: 16, z: -8 }, text: 'Rektangel och parallellogram: bas · höjd. Triangel: bas · höjd / 2. Höjden står alltid vinkelrätt mot basen.' },
      { id: 'c10q_3', title: 'Peters lapp: Areaenheter', pos: { x: -15, z: 14 }, text: '1 m² = 100 dm². 1 dm² = 100 cm². Steget mellan areaenheter är 100, inte 10!' },
      { id: 'c10q_4', title: 'Peters lapp: Förstoring', pos: { x: 16, z: 14 }, text: 'Skala 5:1 betyder att bilden är 5 gånger större än verkligheten. Skala 1:5 betyder 5 gånger mindre.' }
    ],
    skills: [
      { skillId: 'geo_omkrets', name: 'Omkrets av månghörningar', lgrCategory: 'Geometri', generate: fresh(buildOmkrets), handbookHtml: '<p><b>Omkrets</b> = alla sidor tillsammans.</p><p class="mt-2">Rektangel 6 m · 4 m: 6 + 4 + 6 + 4 = <b>20 m</b>.</p><p class="mt-2">Saknas en sida? Motsatta sidor är tillsammans lika långa.</p>' },
      { skillId: 'geo_parallellogram', name: 'Area av parallellogram', lgrCategory: 'Geometri', generate: fresh(buildParallellogram), handbookHtml: '<p>Area = <b>bas · höjd</b>.</p><p class="mt-2">Höjden är vinkelrät mot basen – <b>inte</b> den sneda sidan.</p><p class="mt-2">Klipp av en triangel och flytta den, så blir det en rektangel.</p>' },
      { skillId: 'geo_sammansatt', name: 'Area av sammansatta figurer', lgrCategory: 'Geometri', generate: fresh(buildSammansatt), handbookHtml: '<p>Dela upp figuren i rektanglar och lägg ihop – eller räkna hela rektangeln och <b>dra bort</b> det som saknas.</p><p class="mt-2">10 · 8 − 3 · 4 = 80 − 12 = <b>68 m²</b>.</p>' },
      { skillId: 'geo_rutor', name: 'Uppskatta area med rutor', lgrCategory: 'Geometri', generate: fresh(buildRutor), handbookHtml: '<p>Räkna hela rutor först. <b>Två halva rutor = en hel.</b></p><p class="mt-2">Om en ruta är 4 m²: antal rutor · 4.</p>' },
      { skillId: 'geo_area_omkrets', name: 'Area eller omkrets?', lgrCategory: 'Geometri', generate: fresh(buildAreaEllerOmkrets), handbookHtml: '<p><b>Omkrets</b>: runt kanten (staket, ram, list). Mäts i m, cm.</p><p class="mt-2"><b>Area</b>: ytan inuti (golv, gräsmatta, vägg). Mäts i m², cm².</p>' },
      { skillId: 'geo_areaenheter', name: 'Areaenheter', lgrCategory: 'Geometri', generate: fresh(buildAreaenheter), handbookHtml: '<p>1 m² = <b>100</b> dm². 1 dm² = <b>100</b> cm². 1 m² = <b>10 000</b> cm².</p><p class="mt-2">En dm² är en ruta 10 cm · 10 cm = 100 cm².</p>' },
      { skillId: 'geo_forstoring', name: 'Förstoring med skala', lgrCategory: 'Geometri', generate: fresh(buildForstoring), handbookHtml: '<p>Skala <b>5:1</b> = bilden är 5 gånger <b>större</b> (förstoring).</p><p class="mt-2">Skala <b>1:5</b> = bilden är 5 gånger <b>mindre</b> (förminskning).</p><p class="mt-2">Myra 4 mm, skala 5:1 → bild 20 mm.</p>' }
    ]
  });
})();
