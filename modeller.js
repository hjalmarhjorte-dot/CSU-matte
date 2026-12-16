/* Operation Rädda Spider-Man – visuella modeller (stödsteg "Visa modellen").
   Varje funktion returnerar en SVG-sträng som syns bra på mörk bakgrund och blir ljus på stenciler.
   Användning i en modul:  const M = window.SPIDER_MODELS;  modelStep: M.tallinje({...})  */
(function () {
    'use strict';
    const C = { text: '#e2e8f0', dim: '#94a3b8', line: '#cbd5e1', a: '#fbbf24', b: '#38bdf8', ok: '#34d399', pink: '#f472b6', fillA: 'rgba(251,191,36,0.30)', fillB: 'rgba(56,189,248,0.25)', fillOk: 'rgba(52,211,153,0.32)' };
    const sv = (n) => String(n).replace('.', ',').replace(/^-/, '−');
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const svg = (w, h, body, maxW) => `<svg viewBox="0 0 ${w} ${h}" class="w-full mx-auto" style="max-width:${maxW || w}px" font-family="Atkinson Hyperlegible, Inter, sans-serif">${body}</svg>`;
    const t = (x, y, s, o) => {
        o = o || {};
        return `<text x="${x}" y="${y}" fill="${o.fill || C.text}" font-size="${o.size || 13}" text-anchor="${o.anchor || 'middle'}" font-weight="${o.bold === false ? 'normal' : 'bold'}">${esc(s)}</text>`;
    };

    // TALLINJE: hopp mellan tal. jumps: [{ from, to, label }]. mark: tal som markeras. unknown: visa "?" vid sista talet.
    function tallinje(o) {
        const min = o.min, max = o.max, W = 420, x0 = 24, x1 = W - 24;
        const X = (v) => x0 + (v - min) / (max - min) * (x1 - x0);
        const range = max - min;
        const step = o.step || (range <= 24 ? 1 : range <= 60 ? 5 : range <= 120 ? 10 : Math.pow(10, Math.floor(Math.log10(range / 6))));
        let labelEvery = o.labelEvery;
        if (!labelEvery) { const mult = [1, 2, 5]; labelEvery = step; for (let k = 1; labelEvery * 14 < range && k < 30; k++) labelEvery = step * mult[k % 3] * Math.pow(10, Math.floor(k / 3)); }
        let b = `<line x1="${x0 - 8}" y1="70" x2="${x1 + 8}" y2="70" stroke="${C.line}" stroke-width="2.5"/>`;
        b += `<path d="M ${x1 + 14} 70 l -8 -5 v 10 z" fill="${C.line}"/>`;
        const first = Math.ceil(min / step - 1e-9) * step;
        for (let i = 0; first + i * step <= max + 1e-9; i++) {
            const v = Math.round((first + i * step) * 1e6) / 1e6;
            const big = Math.abs(Math.round(v / labelEvery) * labelEvery - v) < 1e-6;
            b += `<line x1="${X(v)}" y1="${big ? 62 : 65}" x2="${X(v)}" y2="${big ? 78 : 75}" stroke="${v === 0 ? C.b : C.line}" stroke-width="${v === 0 ? 3 : 1.5}"/>`;
            if (big) b += t(X(v), 94, o.fmtLabel ? o.fmtLabel(v) : sv(Math.round(v * 1000) / 1000), { fill: v === 0 ? C.b : C.dim, size: 12, bold: v === 0 });
        }
        (o.jumps || []).forEach((j, i) => {
            const xa = X(j.from), xb = X(j.to), mid = (xa + xb) / 2, hgt = 18 + Math.min(26, Math.abs(xb - xa) / 4);
            const col = j.color || (i % 2 ? C.pink : C.ok);
            b += `<path d="M ${xa} 64 Q ${mid} ${64 - hgt * 2} ${xb} 64" fill="none" stroke="${col}" stroke-width="2.5"/>`;
            b += `<path d="M ${xb} 64 l ${xb > xa ? -7 : 7} -6 l ${xb > xa ? 1 : -1} 8 z" fill="${col}"/>`;
            if (j.label) b += t(mid, 64 - hgt - 6, j.label, { fill: col, size: 13 });
        });
        (o.marks || []).forEach((m) => {
            const v = typeof m === 'object' ? m.value : m, lab = typeof m === 'object' && m.label != null ? m.label : sv(v);
            b += `<circle cx="${X(v)}" cy="70" r="6" fill="${(m && m.color) || C.a}"/>`;
            b += t(X(v), 114, lab, { fill: (m && m.color) || C.a, size: 14 });
        });
        return svg(W, 122, b, 440);
    }

    // POSITIONSTAVLA: talen ställs upp under varandra. rows: [tal eller sträng]. decimals: antal decimaler att visa.
    // padColor: färgar tillagda nollor. sum: visa summarad (värde eller '?').
    function positionstavla(o) {
        const decimals = o.decimals != null ? o.decimals : Math.max(0, ...o.rows.map((r) => (String(r).split(/[.,]/)[1] || '').length));
        const intLen = Math.max(1, ...o.rows.concat(o.sum != null && o.sum !== '?' ? [o.sum] : []).map((r) => String(r).split(/[.,]/)[0].replace('-', '').length));
        const names = ['ental', 'tiotal', 'hundratal', 'tusental', 'tiotusental'];
        const dnames = ['tiondelar', 'hundradelar', 'tusendelar'];
        const cols = [];
        for (let i = intLen - 1; i >= 0; i--) cols.push({ name: names[i], int: true });
        for (let i = 0; i < decimals; i++) cols.push({ name: dnames[i], int: false });
        const cw = 62, W = cols.length * cw + 50, rowsAll = o.rows.slice();
        const hasSum = o.sum != null;
        const H = 46 + (rowsAll.length + (hasSum ? 1 : 0)) * 34 + 10;
        let b = '';
        const colX = (i) => 40 + i * cw + (cols[i].int ? 0 : 10);
        cols.forEach((c, i) => {
            b += `<rect x="${colX(i)}" y="6" width="${cw - 4}" height="30" rx="6" fill="${c.int ? C.fillB : C.fillA}"/>`;
            b += t(colX(i) + (cw - 4) / 2, 25, c.name, { size: 10, fill: c.int ? C.b : C.a });
        });
        const digitsOf = (val) => {
            const s = String(val).replace(',', '.');
            const [ip, dp = ''] = s.split('.');
            const ipad = ip.padStart(intLen, ' ');
            const dpad = dp.padEnd(decimals, '·');
            return { ip: ipad.split(''), dp: dpad.split('') };
        };
        const drawRow = (val, y, color, sign) => {
            const d = digitsOf(val);
            let r = sign ? t(20, y, sign, { size: 18, fill: C.dim }) : '';
            d.ip.forEach((ch, i) => { if (ch.trim()) r += t(colX(i) + (cw - 4) / 2, y, ch, { size: 20, fill: color }); });
            if (decimals) r += t(colX(intLen) - 4, y, ',', { size: 22, fill: C.text });
            d.dp.forEach((ch, i) => {
                const pad = ch === '·';
                r += t(colX(intLen + i) + (cw - 4) / 2, y, pad ? '0' : ch, { size: 20, fill: pad ? (o.padColor || C.pink) : color });
            });
            return r;
        };
        rowsAll.forEach((r, i) => { b += drawRow(r, 64 + i * 34, C.text, i > 0 ? (o.op || '+') : ''); });
        if (hasSum) {
            const y = 64 + rowsAll.length * 34;
            b += `<line x1="30" y1="${y - 24}" x2="${W - 6}" y2="${y - 24}" stroke="${C.line}" stroke-width="2"/>`;
            b += o.sum === '?' ? t(W / 2, y, '?', { size: 20, fill: C.ok }) : drawRow(o.sum, y, C.ok, '');
        }
        return svg(W, H, b, Math.min(460, W + 20));
    }

    // STAPELMODELL (del–helhet): parts: [{ value, label }], total: tal eller '?', unknown: index på okänd del.
    function stapelmodell(o) {
        const W = 420, x0 = 20, x1 = W - 20, parts = o.parts;
        const sum = parts.reduce((s, p) => s + (Number(p.value) || 0), 0) || 1;
        const equal = !!o.equal;
        let b = '', x = x0;
        parts.forEach((p, i) => {
            const w = equal ? (x1 - x0) / parts.length : (Number(p.value) || sum / parts.length) / sum * (x1 - x0);
            const unk = o.unknown === i;
            b += `<rect x="${x}" y="40" width="${w}" height="40" rx="4" fill="${unk ? C.fillOk : (p.shade ? C.fillA : C.fillB)}" stroke="${unk ? C.ok : C.b}" stroke-width="2"/>`;
            b += t(x + w / 2, 66, unk ? '?' : (p.label != null ? p.label : sv(p.value)), { size: w < 34 ? 11 : 15, fill: unk ? C.ok : C.text });
            x += w;
        });
        b += `<path d="M ${x0} 28 v -8 h ${x1 - x0} v 8" fill="none" stroke="${C.a}" stroke-width="2"/>`;
        b += t(W / 2, 14, o.totalLabel || (o.total === '?' ? '?' : 'Totalt ' + sv(o.total)), { fill: o.total === '?' ? C.ok : C.a, size: 14 });
        if (o.caption) b += t(W / 2, 104, o.caption, { fill: C.dim, size: 12, bold: false });
        return svg(W, o.caption ? 112 : 92, b, 440);
    }

    // BRÅKSTAPEL: helheten delad i den lika delar, num färgade. percent/decimal: visar skala under.
    function brakstapel(o) {
        const W = 420, x0 = 20, x1 = W - 20, den = o.den, num = o.num, w = (x1 - x0) / den;
        let b = '';
        for (let i = 0; i < den; i++) {
            b += `<rect x="${x0 + i * w}" y="20" width="${w}" height="44" fill="${i < num ? C.fillA : 'rgba(148,163,184,0.10)'}" stroke="${C.a}" stroke-width="2"/>`;
            if (den <= 12) b += t(x0 + i * w + w / 2, 47, `1/${den}`, { size: den > 8 ? 10 : 12, fill: i < num ? C.text : C.dim });
        }
        b += t(W / 2, 13, o.title != null ? o.title : `${num}/${den} av helheten är färgat`, { size: 12, fill: C.a });
        if (o.percent || o.decimal) {
            b += `<line x1="${x0}" y1="82" x2="${x1}" y2="82" stroke="${C.line}" stroke-width="2"/>`;
            for (let i = 0; i <= den; i++) {
                const v = i / den, x = x0 + i * w;
                b += `<line x1="${x}" y1="76" x2="${x}" y2="88" stroke="${C.line}" stroke-width="1.5"/>`;
                const lab = o.percent ? `${Math.round(v * 1000) / 10}%` : sv(Math.round(v * 1000) / 1000);
                if (o.endsOnly ? (i === 0 || i === den) : (den <= 10 || i === num || i === 0 || i === den)) b += t(x, 104, lab, { size: den > 5 ? 10 : 12, fill: !o.endsOnly && i === num ? C.ok : C.dim, bold: !o.endsOnly && i === num });
            }
        }
        return svg(W, o.percent || o.decimal ? 112 : 72, b, 440);
    }

    // RUTNÄT: rektangel med rutor (area) – visar bas och höjd. showCount: numrera första raden.
    function rutnat(o) {
        const cols = o.w, rows = o.h, cell = Math.min(30, Math.floor(340 / Math.max(cols, rows * 1.4)));
        const W = Math.max(cols * cell + 80, o.caption ? o.caption.length * 6 + 20 : 0), H = rows * cell + 56, x0 = Math.max(30, (W - cols * cell - 50) / 2), y0 = 14;
        let b = '';
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const first = o.highlightRow && r === 0;
            b += `<rect x="${x0 + c * cell}" y="${y0 + r * cell}" width="${cell}" height="${cell}" fill="${first ? C.fillA : C.fillB}" stroke="${C.b}" stroke-width="1"/>`;
            if (first && cell >= 18) b += t(x0 + c * cell + cell / 2, y0 + cell / 2 + 4, String(c + 1), { size: 10, fill: C.text, bold: false });
        }
        if (o.perimeter) b += `<rect x="${x0}" y="${y0}" width="${cols * cell}" height="${rows * cell}" fill="none" stroke="${C.pink}" stroke-width="4"/>`;
        b += t(x0 + cols * cell / 2, y0 + rows * cell + 22, `${o.unitLabelW || ''}${cols}${o.unit ? ' ' + o.unit : ''}`, { fill: C.a, size: 14 });
        b += t(x0 + cols * cell + 26, y0 + rows * cell / 2 + 5, `${rows}${o.unit ? ' ' + o.unit : ''}`, { fill: C.a, size: 14 });
        if (o.caption) b += t(W / 2, H - 4, o.caption, { fill: C.dim, size: 11, bold: false });
        return svg(W, H, b, Math.min(460, W + 20));
    }

    // AREAMODELL för multiplikation: a · b där a delas i tiotal och ental, t.ex. 23 · 4 = 20 · 4 + 3 · 4.
    function areamodell(o) {
        const a = o.a, bb = o.b;
        const parts = o.split || (a >= 10 ? [a - (a % 10), a % 10].filter((x) => x > 0) : [a]);
        const W = 420, x0 = 40, x1 = W - 20, y0 = 30, h = 70;
        const tot = parts.reduce((s, p) => s + p, 0);
        let b = '', x = x0;
        parts.forEach((p, i) => {
            const w = Math.max(56, p / tot * (x1 - x0 - 56 * (parts.length - 1)));
            b += `<rect x="${x}" y="${y0}" width="${w}" height="${h}" rx="4" fill="${i % 2 ? C.fillA : C.fillB}" stroke="${i % 2 ? C.a : C.b}" stroke-width="2"/>`;
            b += t(x + w / 2, y0 - 8, String(p), { fill: i % 2 ? C.a : C.b, size: 14 });
            b += t(x + w / 2, y0 + h / 2 + 5, `${p} · ${bb} = ${o.hideProducts ? '?' : p * bb}`, { size: 14 });
            x += w;
        });
        b += t(22, y0 + h / 2 + 5, String(bb), { fill: C.ok, size: 15 });
        return svg(W, 112, b, 440);
    }

    // LIKNANDE EXEMPEL: rubrik, uppgift och numrerade lösningsrader (+ valfri modell).
    function exempel(o) {
        const lines = (o.steps || []).map((s, i) => `<li style="margin:2px 0"><b style="color:${C.a}">${i + 1}.</b> ${esc(s)}</li>`).join('');
        return `<div style="line-height:1.5"><div style="color:${C.b};font-weight:700">${esc(o.title || 'Exempel')}</div>` +
            `<div style="margin:2px 0 4px">${esc(o.task)}</div>${o.model || ''}<ol style="list-style:none;padding:0;margin:4px 0 0">${lines}</ol>` +
            (o.answer != null ? `<div style="margin-top:4px;color:${C.ok};font-weight:700">Svar: ${esc(o.answer)}</div>` : '') + '</div>';
    }

    // DELRAD: rutor i rad med stort tecken överst och värde under, t.ex. romerska siffror eller uppdelning av tal.
    function delrad(o) {
        const items = o.items, n = items.length, bw = Math.min(70, Math.floor(360 / n) - 14), gap = 18;
        const W = n * bw + (n - 1) * gap + (o.result != null ? 90 : 0) + 20;
        let b = '', x = 10;
        items.forEach((it, i) => {
            b += `<rect x="${x}" y="10" width="${bw}" height="66" rx="8" fill="${it.unknown ? C.fillOk : C.fillB}" stroke="${it.unknown ? C.ok : C.b}" stroke-width="2"/>`;
            b += t(x + bw / 2, 38, it.top, { size: String(it.top).length > 3 || bw < 50 ? 15 : 20, fill: C.a });
            b += `<line x1="${x + 6}" y1="48" x2="${x + bw - 6}" y2="48" stroke="${C.dim}" stroke-width="1"/>`;
            b += t(x + bw / 2, 68, it.bottom, { size: bw < 50 ? Math.max(9, Math.min(13, Math.floor(bw / String(it.bottom).length * 1.7))) : 15, fill: it.unknown ? C.ok : C.text });
            x += bw;
            if (i < n - 1) { b += t(x + gap / 2, 48, o.op || '+', { size: 18, fill: C.dim }); x += gap; }
        });
        if (o.result != null) b += t(x + 45, 50, '= ' + o.result, { size: 20, fill: C.ok });
        if (o.caption) b += t(W / 2, 98, o.caption, { size: 11, fill: C.dim, bold: false });
        return svg(W, o.caption ? 106 : 86, b, Math.min(460, W + 20));
    }

    // TRIANGEL I REKTANGEL: visar att triangeln är hälften av rektangeln med samma bas och höjd.
    function triangelrekt(o) {
        const W = 320, H = 150, x0 = 40, x1 = 260, y0 = 18, y1 = 112, apex = o.apex != null ? o.apex : 150;
        let b = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="rgba(148,163,184,0.10)" stroke="${C.dim}" stroke-width="2" stroke-dasharray="6 4"/>`;
        b += `<polygon points="${x0},${y1} ${x1},${y1} ${apex},${y0}" fill="${C.fillA}" stroke="${C.a}" stroke-width="3"/>`;
        b += `<line x1="${apex}" y1="${y0}" x2="${apex}" y2="${y1}" stroke="${C.b}" stroke-width="2" stroke-dasharray="5 3"/>`;
        b += t((x0 + x1) / 2, y1 + 18, `bas ${o.b}${o.unit ? ' ' + o.unit : ''}`, { fill: C.a, size: 13 });
        b += t(x1 + 26, (y0 + y1) / 2 + 4, `höjd ${o.h}`, { fill: C.b, size: 12 });
        b += t(W / 2, H - 2, 'Triangeln (gul) är hälften av rektangeln (streckad).', { fill: C.dim, size: 11, bold: false });
        return svg(W + 20, H + 4, b, 400);
    }

    // VINKEL MED RÄT VINKEL SOM JÄMFÖRELSE
    function vinkelref(o) {
        const deg = o.deg, vx = 150, vy = 112, len = 100, rad = deg * Math.PI / 180;
        const ex = (vx + len * Math.cos(rad)).toFixed(1), ey = (vy - len * Math.sin(rad)).toFixed(1);
        let b = `<line x1="${vx}" y1="${vy}" x2="${vx}" y2="${vy - len}" stroke="${C.pink}" stroke-width="2" stroke-dasharray="6 4"/>`;
        b += `<path d="M ${vx + 16} ${vy} L ${vx + 16} ${vy - 16} L ${vx} ${vy - 16}" fill="none" stroke="${C.pink}" stroke-width="2"/>`;
        b += t(vx - 8, vy - len + 4, '90°', { fill: C.pink, size: 12, anchor: 'end' });
        b += `<path d="M ${vx + len} ${vy} L ${vx} ${vy} L ${ex} ${ey}" fill="none" stroke="${C.b}" stroke-width="4" stroke-linecap="round"/>`;
        const ar = 34, ax = (vx + ar * Math.cos(rad)).toFixed(1), ay = (vy - ar * Math.sin(rad)).toFixed(1);
        if (deg !== 90) b += `<path d="M ${vx + ar} ${vy} A ${ar} ${ar} 0 0 0 ${ax} ${ay}" stroke="${C.a}" stroke-width="2.5" fill="none"/>`;
        b += t(260, 24, `${deg}°`, { fill: C.a, size: 16 });
        b += t(150, 134, 'Rosa streckad linje = rät vinkel (90°)', { fill: C.dim, size: 11, bold: false });
        return svg(300, 140, b, 380);
    }

    // ENHETSTRAPPA: units: [{ u: 'm' }, { u: 'dm', f: 10 }, ...] (f = hur många av enheten på en av föregående)
    function enhetstrappa(o) {
        const us = o.units, n = us.length, sw = 96, sh = 34, W = n * sw + 70, H = n * sh + 48;
        let b = '';
        us.forEach((x, i) => {
            const bx = 10 + i * sw, by = 10 + i * sh, isFrom = x.u === o.from, isTo = x.u === o.to;
            b += `<rect x="${bx}" y="${by}" width="${sw - 12}" height="${sh - 4}" rx="8" fill="${isFrom ? C.fillA : isTo ? C.fillOk : C.fillB}" stroke="${isFrom ? C.a : isTo ? C.ok : C.b}" stroke-width="2"/>`;
            b += t(bx + (sw - 12) / 2, by + 21, x.u, { size: 15, fill: isFrom ? C.a : isTo ? C.ok : C.text });
            if (i > 0) {
                const px = 10 + (i - 1) * sw + (sw - 12), py = 10 + (i - 1) * sh + sh / 2;
                b += `<path d="M ${px + 2} ${py} Q ${px + 14} ${py} ${bx + 6} ${by + 2}" fill="none" stroke="${C.ok}" stroke-width="2"/>`;
                b += t(px + 24, py - 4, `· ${x.f}`, { size: 12, fill: C.ok, anchor: 'start' });
            }
        });
        b += t(W / 2 - 10, H - 6, 'Nedåt i trappan: multiplicera. Uppåt: dividera.', { size: 11, fill: C.dim, bold: false });
        return svg(W, H, b, Math.min(460, W + 20));
    }

    // UPPSTÄLLNING: skriftlig addition/subtraktion med minnessiffror (+) eller växling (−).
    // { a, b, op: '+' | '−', marks: visa minnessiffror/växling, result: tal | '?' }
    function uppstallning(o) {
        const A = String(o.a).split('').reverse().map(Number), B = String(o.b).split('').reverse().map(Number);
        const sub = o.op === '−' || o.op === '-';
        let n = Math.max(A.length, B.length);
        const marks = [], adj = [];
        let carry = 0;
        for (let i = 0; i < n; i++) {
            const ai = A[i] || 0, bi = B[i] || 0;
            if (!sub) { marks[i + 1] = 0; const sum = ai + bi + carry; carry = sum >= 10 ? 1 : 0; marks[i + 1] = carry; }
            else { let v = ai - carry; carry = 0; if (v < bi) { v += 10; carry = 1; } adj[i] = v; }
        }
        const resLen = o.result != null && o.result !== '?' ? String(o.result).length : n + (!sub && marks[n] ? 1 : 0);
        const cols = Math.max(n, resLen), cw = 36, W = cols * cw + 60, x = (i) => W - 24 - i * cw;
        let b = '';
        if (o.marks) {
            if (!sub) { for (let i = 1; i <= cols; i++) if (marks[i]) b += t(x(i), 22, '1', { size: 13, fill: C.a }); }
            else for (let i = 0; i < n; i++) {
                if (adj[i] !== (A[i] || 0)) {
                    b += t(x(i), 22, String(adj[i]), { size: 13, fill: C.a });
                    b += `<line x1="${x(i) - 8}" y1="${46}" x2="${x(i) + 8}" y2="${58}" stroke="${C.pink}" stroke-width="2"/>`;
                }
            }
        }
        A.forEach((d, i) => { b += t(x(i), 56, String(d), { size: 22 }); });
        B.forEach((d, i) => { b += t(x(i), 90, String(d), { size: 22 }); });
        b += t(x(cols - 1) - 30, 90, sub ? '−' : '+', { size: 22, fill: C.dim });
        b += `<line x1="${x(cols - 1) - 40}" y1="102" x2="${W - 8}" y2="102" stroke="${C.line}" stroke-width="2.5"/>`;
        if (o.result === '?') { for (let i = 0; i < resLen; i++) b += `<rect x="${x(i) - 12}" y="110" width="24" height="28" rx="5" fill="none" stroke="${C.ok}" stroke-width="1.5" stroke-dasharray="4 3"/>`; }
        else if (o.result != null) String(o.result).split('').reverse().forEach((d, i) => { b += t(x(i), 132, d, { size: 22, fill: C.ok }); });
        if (o.caption) b += t(W / 2, 160, o.caption, { size: 11, fill: C.dim, bold: false });
        return svg(W, o.caption ? 168 : 146, b, Math.min(380, W + 40));
    }

    // CIRKELBRÅK: en cirkel (pizza) delad i den lika delar, num färgade.
    function cirkelbrak(o) {
        const den = o.den, num = o.num, cx = 80, cy = 80, r = 66;
        let b = '';
        for (let i = 0; i < den; i++) {
            const a0 = -Math.PI / 2 + i * 2 * Math.PI / den, a1 = a0 + 2 * Math.PI / den;
            const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
            const large = den === 1 ? 1 : 0;
            b += den === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${num ? C.fillA : 'rgba(148,163,184,0.10)'}" stroke="${C.a}" stroke-width="2.5"/>`
                : `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${i < num ? C.fillA : 'rgba(148,163,184,0.10)'}" stroke="${C.a}" stroke-width="2.5"/>`;
        }
        if (o.caption) b += t(cx, 172, o.caption, { size: 11, fill: C.dim, bold: false });
        return svg(160, o.caption ? 178 : 162, b, 200);
    }

    // BRÅKTALLINJE: 0 till max, delad i den-delar per hel. mark: täljare för pricken ('?' som etikett).
    function braktallinje(o) {
        const den = o.den, max = o.max || 1, W = 440, x0 = 26, x1 = W - 26, n = den * max;
        const X = (k) => x0 + k / n * (x1 - x0);
        let b = `<line x1="${x0 - 8}" y1="60" x2="${x1 + 8}" y2="60" stroke="${C.line}" stroke-width="2.5"/>`;
        for (let k = 0; k <= n; k++) {
            const whole = k % den === 0;
            b += `<line x1="${X(k)}" y1="${whole ? 48 : 53}" x2="${X(k)}" y2="${whole ? 72 : 67}" stroke="${whole ? C.b : C.line}" stroke-width="${whole ? 3 : 1.5}"/>`;
            if (whole) b += t(X(k), 92, String(k / den), { size: 15, fill: C.b });
            else if (o.labels) b += t(X(k), 90, `${k}/${den}`, { size: 10, fill: C.dim, bold: false });
        }
        if (o.mark != null) { b += `<circle cx="${X(o.mark)}" cy="60" r="7" fill="${C.pink}"/>`; b += t(X(o.mark), 34, o.markLabel != null ? o.markLabel : '?', { size: 15, fill: C.pink }); }
        return svg(W, 102, b, 460);
    }

    window.SPIDER_MODELS = { tallinje, positionstavla, stapelmodell, brakstapel, rutnat, areamodell, delrad, triangelrekt, vinkelref, enhetstrappa, uppstallning, cirkelbrak, braktallinje, exempel, sv };
})();
