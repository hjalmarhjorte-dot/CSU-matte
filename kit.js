/* Operation Rädda Spider-Man – gemensamma hjälpfunktioner för nya distriktsmoduler (modulformat v2).
   Laddas före modulerna. Användning: const K = window.SPIDER_KIT; */
(function () {
  'use strict';
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const model = (fn, o) => (window.SPIDER_MODELS && window.SPIDER_MODELS[fn]) ? window.SPIDER_MODELS[fn](o) : undefined;
  const sv = (x) => String(x).replace('.', ',').replace(/^-/, '−');
  const S = (label, answer) => ({ label: String(label), answer: String(answer) });
  const fmt = (n) => { const neg = n < 0; let s = String(Math.abs(n)); const [ip, dp] = s.split('.'); let i2 = ip.length > 4 ? ip.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ip; return (neg ? '−' : '') + i2 + (dp ? ',' + dp : ''); };
  const num = (v) => parseFloat(String(v == null ? '' : v).trim().replace(/[\s ]+/g, '').replace(/[−–]/g, '-').replace(',', '.'));
  const big = (txt, col) => `<div class="font-comic text-4xl ${col || 'text-amber-300'} tracking-wider py-2">${txt}</div>`;
  const PLACE = ['ental', 'tiotal', 'hundratal', 'tusental', 'tiotusental', 'hundratusental', 'miljontal'];

  function detector(correct, rules) {
    const c = num(correct);
    const list = (rules || []).filter((r) => isFinite(r[0]) && Math.abs(r[0] - c) > 1e-9);
    return function (u) {
      const n = num(u);
      if (!isFinite(n) || Math.abs(n - c) < 1e-9) return null;
      const hit = list.find((r) => Math.abs(n - r[0]) < 1e-9);
      return hit ? hit[1] : null;
    };
  }
  function choiceDetector(correct, map) { return (u) => (u && u !== correct ? ((map || {})[u] || null) : null); }
  function numTask(ans, prompt, visual, hints, rules, unit) {
    const c = num(ans);
    const rl = (rules || []).filter((r) => r[0] !== null && r[0] !== '' && isFinite(r[0]) && r[1] && Math.abs(r[0] - c) > 1e-9);
    return { prompt, visualHtml: visual || '', inputType: 'number', choices: null, correctAnswer: String(ans), unit: unit || '', hints, detectMisconception: detector(ans, rules), rules: rl };
  }
  function choiceTask(correct, prompt, visual, choices, hints, map) {
    const rl = Object.keys(map || {}).filter((k) => k !== correct && map[k] && (choices || []).includes(k)).map((k) => [k, map[k]]);
    return { prompt, visualHtml: visual || '', inputType: 'choice', choices, correctAnswer: correct, unit: '', hints, detectMisconception: choiceDetector(correct, map), rules: rl };
  }
  function exampleOf(t) {
    if (!window.SPIDER_MODELS) return undefined;
    const a = String(t.correctAnswer);
    const ans = /^-?\d{5,}$/.test(a) ? fmt(Number(a)) : sv(a);
    return window.SPIDER_MODELS.exempel({ title: 'Liknande exempel (andra tal)', task: t.prompt, model: t.visualHtml ? '<div style="max-width:300px;margin:4px auto">' + t.visualHtml + '</div>' : '', steps: (t.hints || []).slice(1), answer: ans + (t.unit ? ' ' + t.unit : '') });
  }
  // build(niva) → { sig, kind, task, steps?, model? }
  function fresh(build) {
    let lastSig = null;
    return function generate(opts) {
      const niva = Math.max(1, Math.min(3, (opts && opts.niva) || 1));
      let out = build(niva);
      for (let i = 0; i < 15 && out.sig === lastSig && !(opts && opts.allowRepeat); i++) out = build(niva);
      lastSig = out.sig;
      const t = out.task;
      if (out.steps) t.steps = out.steps;
      if (out.model) t.modelStep = out.model;
      t.niva = niva;
      for (let i = 0; i < 120; i++) {
        const o = build(niva);
        if (o.sig !== out.sig && o.kind === out.kind) { t.workedExample = exampleOf(o.task); break; }
      }
      return t;
    };
  }
  // Lägg till ett nytt distrikt eller fyll på ett befintligt
  function district(def) {
    window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];
    const have = window.SPIDER_LEVELS.find((l) => l.id === def.id);
    if (have) { have.skills = (have.skills || []).concat(def.skills || []); return have; }
    window.SPIDER_LEVELS.push(def);
    return def;
  }
  const hl = (t, c) => `<span style="color:${c || '#fbbf24'};font-weight:700">${t}</span>`;
  window.SPIDER_KIT = { rnd, pick, shuffle, model, sv, S, fmt, num, big, PLACE, detector, choiceDetector, numTask, choiceTask, exampleOf, fresh, district, hl };
})();
