/* Operation Rädda Spider-Man – interaktiva modeller: eleven drar, klickar och målar för att svara.
   window.SPIDER_IV.mount(element, cfg, onValue) ritar modellen och anropar onValue(svar, visningstext)
   varje gång eleven ändrar något. Fungerar med mus och finger (pointer events). */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { line: '#cbd5e1', dim: '#94a3b8', a: '#fbbf24', b: '#38bdf8', ok: '#34d399', pink: '#f472b6', grid: '#334155', fillA: 'rgba(251,191,36,0.75)', fillB: 'rgba(56,189,248,0.25)' };
  const sv = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',').replace(/^-/, '−');
  function mk(tag, attrs, parent) { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k])); if (parent) parent.appendChild(e); return e; }
  function text(parent, x, y, s, o) { const t = mk('text', { x, y, fill: (o && o.fill) || C.line, 'font-size': (o && o.size) || 12, 'font-weight': 'bold', 'text-anchor': (o && o.anchor) || 'middle', 'font-family': 'Atkinson Hyperlegible,Inter,sans-serif' }, parent); t.textContent = s; return t; }
  function svgBox(el, w, h, max) {
    const s = mk('svg', { viewBox: `0 0 ${w} ${h}`, class: 'w-full mx-auto select-none', style: `max-width:${max || w}px;touch-action:none;cursor:pointer` });
    el.appendChild(s);
    return s;
  }
  function pt(svg, ev) { const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; return { x: (ev.clientX - r.left) / r.width * vb.width, y: (ev.clientY - r.top) / r.height * vb.height }; }
  function drag(svg, onPt) {
    let down = false;
    svg.addEventListener('pointerdown', (e) => { down = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} onPt(pt(svg, e), true); e.preventDefault(); });
    svg.addEventListener('pointermove', (e) => { if (down) onPt(pt(svg, e), false); });
    const up = () => { down = false; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  }
  function hint(el, s) { const d = document.createElement('div'); d.className = 'text-[11px] text-slate-400 text-center mt-1'; d.textContent = s; el.appendChild(d); }

  // ---------- TALLINJE: placera en punkt. cfg {min, max, step, labelEvery, den(bråk), fmt} ----------
  function tallinje(el, cfg, done) {
    const W = 460, x0 = 30, x1 = W - 30, n = Math.round((cfg.max - cfg.min) / cfg.step);
    const X = (v) => x0 + (v - cfg.min) / (cfg.max - cfg.min) * (x1 - x0);
    const s = svgBox(el, W, 110, 520);
    mk('line', { x1: x0 - 10, y1: 60, x2: x1 + 10, y2: 60, stroke: C.line, 'stroke-width': 3 }, s);
    const le = cfg.labelEvery || 1;
    for (let k = 0; k <= n; k++) {
      const v = cfg.min + k * cfg.step, big = cfg.den ? k % cfg.den === 0 : Math.abs(Math.round(k / le) - k / le) < 1e-9;
      mk('line', { x1: X(v), y1: big ? 48 : 53, x2: X(v), y2: big ? 72 : 67, stroke: big ? C.b : C.dim, 'stroke-width': big ? 3 : 1.5 }, s);
      if (big) text(s, X(v), 92, cfg.den ? String(Math.round(k / cfg.den)) : sv(v), { fill: C.b, size: 14 });
    }
    const g = mk('g', { style: 'display:none' }, s);
    mk('circle', { cx: 0, cy: 60, r: 10, fill: C.pink, stroke: '#0f172a', 'stroke-width': 2 }, g);
    const lbl = text(g, 0, 32, '', { fill: C.pink, size: 15 });
    drag(s, (p) => {
      const k = Math.max(0, Math.min(n, Math.round((p.x - x0) / (x1 - x0) * n)));
      const v = Math.round((cfg.min + k * cfg.step) * 1e6) / 1e6;
      g.style.display = '';
      g.setAttribute('transform', `translate(${X(v)},0)`);
      const shown = cfg.den ? `${k}/${cfg.den}` : sv(v);
      lbl.textContent = cfg.showValue ? shown : '';
      done(cfg.den ? `${k}/${cfg.den}` : String(v), shown);
    });
    hint(el, 'Klicka eller dra på tallinjen.');
  }

  // ---------- RUTOR: måla rutor. cfg {w, h} → antal målade ----------
  function rutor(el, cfg, done) {
    const c = cfg.size || Math.min(34, Math.floor(400 / Math.max(cfg.w, cfg.h))), W = cfg.w * c + 4, H = cfg.h * c + 4;
    const s = svgBox(el, W, H, Math.min(440, W * 1.3));
    const on = new Set(); let mode = true;
    const cells = [];
    for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) cells.push(mk('rect', { x: 2 + x * c, y: 2 + y * c, width: c - 2, height: c - 2, rx: 3, fill: C.fillB, stroke: C.grid }, s));
    const paint = (p, first) => {
      const x = Math.floor((p.x - 2) / c), y = Math.floor((p.y - 2) / c);
      if (x < 0 || y < 0 || x >= cfg.w || y >= cfg.h) return;
      const i = y * cfg.w + x;
      if (first) mode = !on.has(i);
      if (mode) on.add(i); else on.delete(i);
      cells[i].setAttribute('fill', on.has(i) ? C.fillA : C.fillB);
      done(String(on.size), `${on.size} ${on.size === 1 ? 'ruta' : 'rutor'}`);
    };
    drag(s, paint);
    hint(el, 'Klicka eller dra för att måla. Klicka igen för att sudda.');
  }

  // ---------- BRÅKCIRKEL: färga bitar. cfg {den, wholes} → antal färgade ----------
  function brak(el, cfg, done) {
    const den = cfg.den, r = 70, s = svgBox(el, 170, 170, 220);
    const on = new Set(), parts = [];
    for (let i = 0; i < den; i++) {
      const a0 = -Math.PI / 2 + i * 2 * Math.PI / den, a1 = a0 + 2 * Math.PI / den;
      const d = den === 1 ? `M 85 15 A 70 70 0 1 1 84.9 15 Z` : `M 85 85 L ${85 + r * Math.cos(a0)} ${85 + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${85 + r * Math.cos(a1)} ${85 + r * Math.sin(a1)} Z`;
      const p = mk('path', { d, fill: C.fillB, stroke: C.a, 'stroke-width': 2.5 }, s);
      p.addEventListener('pointerdown', (e) => { e.preventDefault(); if (on.has(i)) on.delete(i); else on.add(i); p.setAttribute('fill', on.has(i) ? C.fillA : C.fillB); done(String(on.size), `${on.size}/${den}`); });
      parts.push(p);
    }
    hint(el, 'Klicka på bitarna för att färga dem.');
  }

  // ---------- KLOCKA: dra visarna. → "H:MM" ----------
  function klocka(el, cfg, done) {
    const cx = 100, cy = 100, R = 84, s = svgBox(el, 200, 200, 240);
    mk('circle', { cx, cy, r: R, fill: '#f8fafc', stroke: '#1e3a8a', 'stroke-width': 6 }, s);
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, big = i % 5 === 0; mk('line', { x1: cx + Math.sin(a) * (R - (big ? 12 : 6)), y1: cy - Math.cos(a) * (R - (big ? 12 : 6)), x2: cx + Math.sin(a) * (R - 2), y2: cy - Math.cos(a) * (R - 2), stroke: '#334155', 'stroke-width': big ? 2.5 : 1 }, s); }
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; text(s, cx + Math.sin(a) * (R - 24), cy - Math.cos(a) * (R - 24) + 6, String(i), { fill: '#0f172a', size: 17 }); }
    let hA = 0, mA = 0;
    const hh = mk('line', { x1: cx, y1: cy, x2: cx, y2: cy - 44, stroke: '#dc2626', 'stroke-width': 8, 'stroke-linecap': 'round' }, s);
    const mh = mk('line', { x1: cx, y1: cy, x2: cx, y2: cy - 70, stroke: '#1d4ed8', 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    mk('circle', { cx, cy, r: 6, fill: '#0f172a' }, s);
    const draw = () => {
      hh.setAttribute('x2', cx + Math.sin(hA) * 44); hh.setAttribute('y2', cy - Math.cos(hA) * 44);
      mh.setAttribute('x2', cx + Math.sin(mA) * 70); mh.setAttribute('y2', cy - Math.cos(mA) * 70);
      const mm = Math.round(mA / (Math.PI / 30)) % 60, hf = hA / (Math.PI / 6);
      // Timmen läses ut från var den korta visaren står i förhållande till minuterna
      let H = Math.round(hf - mm / 60);
      let dev = Math.abs(hf - (H + mm / 60)); dev = Math.min(dev, 12 - dev);
      H = ((H % 12) + 12) % 12; if (H === 0) H = 12;
      const out = dev > 0.13 ? `x:${String(mm).padStart(2, '0')}` : `${H}:${String(mm).padStart(2, '0')}`;
      done(out, out);
    };
    let which = null;
    drag(s, (p, first) => {
      const a = (Math.atan2(p.x - cx, -(p.y - cy)) + 2 * Math.PI) % (2 * Math.PI);
      if (first) {
        const d = Math.hypot(p.x - cx, p.y - cy);
        const tipH = Math.hypot(p.x - (cx + Math.sin(hA) * 44), p.y - (cy - Math.cos(hA) * 44));
        const tipM = Math.hypot(p.x - (cx + Math.sin(mA) * 70), p.y - (cy - Math.cos(mA) * 70));
        which = cfg.only || (tipH < tipM && d < 60 ? 'h' : (d < 52 ? 'h' : 'm'));
      }
      if (which === 'm') mA = Math.round(a / (Math.PI / 6)) * (Math.PI / 6) % (2 * Math.PI);
      else hA = Math.round(a / (Math.PI / 24)) * (Math.PI / 24) % (2 * Math.PI);
      draw();
    });
    hint(el, 'Dra den långa blå visaren (minuter) och den korta röda (timmar). Nära mitten flyttar du den korta.');
  }

  // ---------- GRADSKIVA: vrid strålen. → grader ----------
  function gradskiva(el, cfg, done) {
    const cx = 170, cy = 170, R = 140, s = svgBox(el, 340, 190, 420);
    mk('path', { d: `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z`, fill: 'rgba(56,189,248,0.12)', stroke: C.b, 'stroke-width': 2 }, s);
    for (let d = 0; d <= 180; d += 5) { const a = d * Math.PI / 180, big = d % 10 === 0; mk('line', { x1: cx + Math.cos(a) * (R - (big ? 14 : 7)), y1: cy - Math.sin(a) * (R - (big ? 14 : 7)), x2: cx + Math.cos(a) * R, y2: cy - Math.sin(a) * R, stroke: C.b, 'stroke-width': big ? 2 : 1 }, s); if (d % 30 === 0) text(s, cx + Math.cos(a) * (R - 28), cy - Math.sin(a) * (R - 28) + 4, String(d), { fill: C.b, size: 11 }); }
    mk('line', { x1: cx, y1: cy, x2: cx + R + 10, y2: cy, stroke: C.a, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    const ray = mk('line', { x1: cx, y1: cy, x2: cx + R + 10, y2: cy, stroke: C.pink, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    const arc = mk('path', { d: '', fill: 'none', stroke: C.ok, 'stroke-width': 3 }, s);
    mk('circle', { cx, cy, r: 6, fill: C.a }, s);
    const lbl = text(s, cx, cy - 20, '0°', { fill: C.ok, size: 16 });
    drag(s, (p) => {
      let d = Math.atan2(cy - p.y, p.x - cx) * 180 / Math.PI; if (d < 0) d = d < -90 ? 180 : 0;
      d = Math.max(0, Math.min(180, Math.round(d / 5) * 5));
      const a = d * Math.PI / 180;
      ray.setAttribute('x2', cx + Math.cos(a) * (R + 10)); ray.setAttribute('y2', cy - Math.sin(a) * (R + 10));
      arc.setAttribute('d', d ? `M ${cx + 40} ${cy} A 40 40 0 0 0 ${cx + Math.cos(a) * 40} ${cy - Math.sin(a) * 40}` : '');
      lbl.textContent = cfg.showValue ? d + '°' : '';
      done(String(d), d + '°');
    });
    hint(el, 'Dra den rosa strålen. Börja räkna från den gula strålen (0°).');
  }

  // ---------- RUTNÄT MED SPEGELLINJE / KOORDINATSYSTEM: klicka en ruta eller punkt ----------
  function cell(el, cfg, done) {
    const n = cfg.n || 10, c = 26, o = 24, W = o + n * c + 12, s = svgBox(el, W, W, 320);
    for (let i = 0; i <= n; i++) { mk('line', { x1: o + i * c, y1: o, x2: o + i * c, y2: o + n * c, stroke: C.grid }, s); mk('line', { x1: o, y1: o + i * c, x2: o + n * c, y2: o + i * c, stroke: C.grid }, s); }
    for (let i = 0; i < n; i++) { text(s, o + i * c + c / 2, o - 8, String(i + 1), { fill: C.dim, size: 10 }); text(s, o - 10, o + i * c + c / 2 + 4, String(i + 1), { fill: C.dim, size: 10 }); }
    const L = cfg.line;
    if (L) { if (L.dir === 'v') mk('line', { x1: o + L.at * c, y1: o - 4, x2: o + L.at * c, y2: o + n * c + 4, stroke: C.pink, 'stroke-width': 4, 'stroke-dasharray': '8 5' }, s); else mk('line', { x1: o - 4, y1: o + L.at * c, x2: o + n * c + 4, y2: o + L.at * c, stroke: C.pink, 'stroke-width': 4, 'stroke-dasharray': '8 5' }, s); }
    (cfg.pts || []).forEach((p) => mk('rect', { x: o + (p[0] - 1) * c + 3, y: o + (p[1] - 1) * c + 3, width: c - 6, height: c - 6, rx: 4, fill: C.a }, s));
    const sel = mk('rect', { x: 0, y: 0, width: c - 6, height: c - 6, rx: 4, fill: C.ok, style: 'display:none' }, s);
    drag(s, (p) => {
      const x = Math.floor((p.x - o) / c) + 1, y = Math.floor((p.y - o) / c) + 1;
      if (x < 1 || y < 1 || x > n || y > n) return;
      sel.style.display = ''; sel.setAttribute('x', o + (x - 1) * c + 3); sel.setAttribute('y', o + (y - 1) * c + 3);
      done(`${x},${y}`, `kolumn ${x}, rad ${y}`);
    });
    hint(el, 'Klicka på rutan där spegelbilden hamnar.');
  }
  function koordinat(el, cfg, done) {
    const n = cfg.n || 8, step = cfg.step || 1, c = 36, x0 = 36, y0 = 14, W = x0 + n * c + 24, H = y0 + n * c + 34;
    const s = svgBox(el, W, H, 360);
    const X = (v) => x0 + v / step * c, Y = (v) => y0 + n * c - v / step * c;
    for (let i = 0; i <= n; i++) { mk('line', { x1: X(i * step), y1: y0, x2: X(i * step), y2: y0 + n * c, stroke: C.grid }, s); mk('line', { x1: x0, y1: Y(i * step), x2: x0 + n * c, y2: Y(i * step), stroke: C.grid }, s); text(s, X(i * step), y0 + n * c + 16, String(i * step), { fill: C.dim, size: 11 }); text(s, x0 - 8, Y(i * step) + 4, String(i * step), { fill: C.dim, size: 11, anchor: 'end' }); }
    mk('line', { x1: x0, y1: y0 + n * c, x2: x0 + n * c + 12, y2: y0 + n * c, stroke: C.line, 'stroke-width': 2 }, s); mk('line', { x1: x0, y1: y0 + n * c, x2: x0, y2: y0 - 6, stroke: C.line, 'stroke-width': 2 }, s);
    text(s, x0 + n * c + 18, y0 + n * c + 4, 'x', { fill: C.line, size: 12 }); text(s, x0, y0 - 2, '', {});
    (cfg.pts || []).forEach((p) => { mk('circle', { cx: X(p[0]), cy: Y(p[1]), r: 6, fill: C.b }, s); text(s, X(p[0]) + 10, Y(p[1]) - 8, p[2] || '', { fill: C.b, size: 12 }); });
    const g = mk('g', { style: 'display:none' }, s);
    mk('circle', { cx: 0, cy: 0, r: 8, fill: C.pink, stroke: '#0f172a', 'stroke-width': 2 }, g);
    drag(s, (p) => {
      const vx = Math.max(0, Math.min(n, Math.round((p.x - x0) / c))) * step, vy = Math.max(0, Math.min(n, Math.round((y0 + n * c - p.y) / c))) * step;
      g.style.display = ''; g.setAttribute('transform', `translate(${X(vx)},${Y(vy)})`);
      done(`${vx},${vy}`, `(${vx}, ${vy})`);
    });
    hint(el, 'Klicka där linjerna korsar varandra.');
  }

  // ---------- MÄTGLAS: dra vätskenivån. cfg {max, step, labelEvery} → ml ----------
  function matglas(el, cfg, done) {
    const W = 200, H = 260, gx = 70, gw = 70, top = 20, bot = 240, s = svgBox(el, W, H, 220);
    const Y = (v) => bot - v / cfg.max * (bot - top);
    const liquid = mk('rect', { x: gx, y: bot, width: gw, height: 0, fill: 'rgba(56,189,248,0.6)' }, s);
    mk('path', { d: `M ${gx} ${top - 8} L ${gx} ${bot} L ${gx + gw} ${bot} L ${gx + gw} ${top - 8}`, fill: 'none', stroke: C.line, 'stroke-width': 3 }, s);
    const n = Math.round(cfg.max / cfg.step), le = cfg.labelEvery || cfg.step * 2;
    for (let k = 0; k <= n; k++) { const v = k * cfg.step, big = Math.abs(v / le - Math.round(v / le)) < 1e-9; mk('line', { x1: gx, y1: Y(v), x2: gx + (big ? 22 : 12), y2: Y(v), stroke: C.line, 'stroke-width': big ? 2 : 1 }, s); if (big && v) text(s, gx - 6, Y(v) + 4, String(v), { fill: C.dim, size: 11, anchor: 'end' }); }
    text(s, gx + gw + 8, top + 4, cfg.unit || 'ml', { fill: C.dim, size: 12, anchor: 'start' });
    const lbl = text(s, gx + gw + 8, bot, '', { fill: C.b, size: 14, anchor: 'start' });
    drag(s, (p) => {
      const v = Math.max(0, Math.min(cfg.max, Math.round((bot - p.y) / (bot - top) * cfg.max / cfg.step) * cfg.step));
      liquid.setAttribute('y', Y(v)); liquid.setAttribute('height', bot - Y(v));
      lbl.setAttribute('y', Y(v) + 5); lbl.textContent = '◀';
      done(String(v), `${v} ${cfg.unit || 'ml'}`);
    });
    hint(el, 'Dra upp eller ned för att fylla glaset.');
  }

  // ---------- STAPEL: dra upp stapeln. cfg {cats, vals, idx, step, max} → värde ----------
  function stapel(el, cfg, done) {
    const H = 180, ox = 40, bw = 44, gap = 22, W = ox + cfg.cats.length * (bw + gap) + 10, top = 14, bot = 14 + H;
    const s = svgBox(el, W, bot + 26, 380);
    const Y = (v) => bot - v / cfg.max * H;
    for (let v = 0; v <= cfg.max; v += cfg.step) { mk('line', { x1: ox, y1: Y(v), x2: W - 6, y2: Y(v), stroke: C.grid }, s); text(s, ox - 6, Y(v) + 4, String(v), { fill: C.dim, size: 10, anchor: 'end' }); }
    let bar = null;
    cfg.cats.forEach((c, i) => {
      const x = ox + 10 + i * (bw + gap);
      if (i === cfg.idx) { bar = mk('rect', { x, y: bot, width: bw, height: 0, fill: C.fillA, stroke: C.a, 'stroke-width': 2, 'stroke-dasharray': '5 3' }, s); }
      else mk('rect', { x, y: Y(cfg.vals[i]), width: bw, height: bot - Y(cfg.vals[i]), fill: C.b }, s);
      text(s, x + bw / 2, bot + 16, c, { fill: i === cfg.idx ? C.a : C.line, size: 11 });
    });
    drag(s, (p) => {
      const v = Math.max(0, Math.min(cfg.max, Math.round((bot - p.y) / H * cfg.max / cfg.step) * cfg.step));
      bar.setAttribute('y', Y(v)); bar.setAttribute('height', bot - Y(v));
      done(String(v), String(v));
    });
    hint(el, 'Dra den gula stapeln till rätt höjd.');
  }

  const W = { tallinje, rutor, brak, klocka, gradskiva, cell, koordinat, matglas, stapel };
  window.SPIDER_IV = {
    types: Object.keys(W),
    mount(el, cfg, onValue) {
      const box = document.createElement('div');
      box.className = 'iv-box w-full rounded-2xl bg-slate-950/60 border border-cyan-400/40 p-2';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between text-xs font-bold text-cyan-200 mb-1';
      head.innerHTML = '<span>✋ Svara i modellen</span><span class="iv-val text-amber-300 font-math text-sm">Ditt svar: –</span>';
      box.appendChild(head);
      el.appendChild(box);
      const val = head.querySelector('.iv-val');
      (W[cfg.type] || tallinje)(box, cfg, (v, shown) => { val.textContent = cfg.showValue ? 'Ditt svar: ' + shown : 'Markerat ✔ – tryck Svara'; onValue(v, shown); });
      return box;
    }
  };
})();
