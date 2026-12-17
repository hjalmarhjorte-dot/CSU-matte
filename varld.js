/* Operation Rädda Spider-Man – stadsmotor.
   Bygger ett stadskvarter för varje distrikt: torg, ringväg med trafik, avenyer, kvarter med hus,
   Doc Ocks bas (byggnad med korridor och generatorhall), ett hus med brandtrappa till taket,
   ett garage man kan gå in i och ett landmärke per distrikt.
   motor.js anropar SPIDER_WORLD.build(ctx) när ett distrikt byggs och SPIDER_WORLD.update(dt, ctx) varje bildruta. */
(function () {
  'use strict';
  const B = 118;                     // spelaren hålls innanför ±B
  const RING_IN = 30, RING_OUT = 44; // ringvägen runt torget
  const AVE = 7;                     // halva avenybredden
  let T = null, G = null, P = null, LV = null;
  let cars = [], spinners = [], blinkers = [], lastCarToast = 0, carMats = null;
  let rnd = Math.random;

  // Deterministisk slump per distrikt (samma stad varje gång man kommer tillbaka)
  function seeded(str) {
    let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const R = (a, b) => a + rnd() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const PK = (arr) => arr[Math.floor(rnd() * arr.length)];

  // ---------------- material och texturer ----------------
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  function facadeTex(base, lit) {
    return canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const on = rnd() < 0.45;
        g.fillStyle = on ? lit : 'rgba(15,23,42,0.9)';
        g.fillRect(4 + x * 16, 5 + y * 16, 9, 9);
      }
    });
  }
  function signTex(text, bg, fg) {
    return canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = fg; g.font = 'bold 30px Bangers, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }
  function mats(level) {
    const accent = new T.Color(level.accentColor || 0x38bdf8);
    const fac = [
      facadeTex('#1e293b', '#fde68a'), facadeTex('#27303f', '#bae6fd'), facadeTex('#3b2f2f', '#fed7aa'), facadeTex('#1f2a37', '#' + accent.getHexString())
    ].map((t) => new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.8 }));
    return {
      accent,
      fac,
      roof: new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }),
      asphalt: new T.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.95 }),
      walk: new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }),
      plaza: new T.MeshStandardMaterial({ color: 0x1f2a44, roughness: 0.85 }),
      line: new T.MeshBasicMaterial({ color: 0xe2e8f0 }),
      yellow: new T.MeshBasicMaterial({ color: 0xfacc15 }),
      wall: new T.MeshStandardMaterial({ color: 0x2b3446, roughness: 0.8 }),
      inner: new T.MeshStandardMaterial({ color: 0x3a4357, roughness: 0.85, side: T.DoubleSide }),
      metal: new T.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 }),
      glow: new T.MeshBasicMaterial({ color: accent }),
      barrier: new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.13, side: T.DoubleSide }),
      grass: new T.MeshStandardMaterial({ color: 0x166534, roughness: 1 }),
      water: new T.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.3, metalness: 0.2, emissive: 0x082f49, emissiveIntensity: 0.4 })
    };
  }

  // ---------------- byggstenar ----------------
  const box = (w, h, d, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); G.add(m); return m; };
  const plane = (w, d, mat, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.add(m); return m; };
  // Kollisionslåda från marken upp till topY (motorns plattformsmodell)
  const solid = (x0, x1, z0, z1, topY) => P.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), topY });
  const reserved = [];
  const reserve = (x0, x1, z0, z1) => reserved.push([x0, x1, z0, z1]);
  const hits = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const radarRects = [];
  const zipMeshes = [];

  // Hus med fasadtextur; UV skalas så att fönstren blir lika stora på alla hus
  function building(x0, x1, z0, z1, h, M, opts) {
    const w = x1 - x0, d = z1 - z0;
    const geo = new T.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const along = f < 2 ? d : w;
      for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * along / 6, uv.getY(i) * h / 6); }
    }
    const fm = (opts && opts.mat) || PK(M.fac);
    const mesh = new T.Mesh(geo, [fm, fm, M.roof, M.roof, fm, fm]);
    mesh.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    G.add(mesh);
    if (!(opts && opts.noSolid)) { solid(x0, x1, z0, z1, h); mesh.userData.zip = { topY: h, rect: [x0, x1, z0, z1] }; zipMeshes.push(mesh); }
    radarRects.push([x0, x1, z0, z1]);
    if (h > 20 && rnd() < 0.5) { const ant = box(0.3, R(4, 10), 0.3, M.metal, (x0 + x1) / 2 + R(-2, 2), h + 3, (z0 + z1) / 2 + R(-2, 2)); ant.position.y = h + ant.geometry.parameters.height / 2; }
    return mesh;
  }
  // Trappa med 0,4 m höga steg (går att gå uppför utan att hoppa)
  function stairs(x, z, dirX, dirZ, steps, width, M) {
    for (let k = 1; k <= steps; k++) {
      const cx = x + dirX * (k - 0.5) * 1.05, cz = z + dirZ * (k - 0.5) * 1.05, h = 0.4 * k;
      const w = dirX ? 1.05 : width, d = dirZ ? 1.05 : width;
      box(w, h, d, M.metal, cx, h / 2, cz);
      solid(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, h);
    }
  }
  function lamp(x, z, M) {
    box(0.25, 6, 0.25, M.metal, x, 3, z);
    const bulb = new T.Mesh(new T.SphereGeometry(0.45, 8, 6), new T.MeshBasicMaterial({ color: 0xfef3c7 }));
    bulb.position.set(x, 6.2, z); G.add(bulb);
  }

  // ---------------- bilar ----------------
  // Väg som sluten slinga: lista med punkter; bilen följer linjestyckena
  function loopPath(pts) {
    const seg = []; let L = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, l, s0: L }); L += l; }
    return { seg, L, at(s) { s = ((s % L) + L) % L; const q = seg.find((g) => s >= g.s0 && s <= g.s0 + g.l) || seg[seg.length - 1]; const f = (s - q.s0) / q.l; return { x: q.a[0] + (q.b[0] - q.a[0]) * f, z: q.a[1] + (q.b[1] - q.a[1]) * f, yaw: Math.atan2(q.b[0] - q.a[0], q.b[1] - q.a[1]) }; } };
  }
  function makeCar(color) {
    const g = new T.Group();
    const body = new T.Mesh(carMats.body, new T.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 })); body.position.y = 0.75; g.add(body);
    const cab = new T.Mesh(carMats.cab, carMats.glass); cab.position.set(0, 1.55, -0.2); g.add(cab);
    [[-1, 1.3], [1, 1.3], [-1, -1.3], [1, -1.3]].forEach(([sx, sz]) => { const w = new T.Mesh(carMats.wheel, carMats.tire); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.05, 0.42, sz); g.add(w); });
    [-0.6, 0.6].forEach((sx) => { const l = new T.Mesh(carMats.light, carMats.head); l.position.set(sx, 0.85, 2.21); g.add(l); const r = new T.Mesh(carMats.light, carMats.tail); r.position.set(sx, 0.85, -2.21); g.add(r); });
    G.add(g);
    return g;
  }
  function addCars(path, n, colors, speed) {
    for (let i = 0; i < n; i++) {
      const mesh = makeCar(PK(colors));
      cars.push({ mesh, path, s: path.L * i / n + R(0, 4), v: speed, vmax: speed });
    }
  }

  // ---------------- landmärken per distrikt ----------------
  function billboard(x, y, z, ry, w, h, text, bg, fg) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: signTex(text, bg, fg) }));
    m.position.set(x, y, z); m.rotation.y = ry; G.add(m); blinkers.push({ m, ph: R(0, 6) }); return m;
  }
  function tree(x, z) {
    box(0.5, 2.4, 0.5, new T.MeshStandardMaterial({ color: 0x5b3a1e }), x, 1.2, z);
    const c = new T.Mesh(new T.ConeGeometry(R(1.6, 2.4), R(3.5, 5), 7), new T.MeshStandardMaterial({ color: PK([0x15803d, 0x166534, 0x14532d]), roughness: 1 }));
    c.position.set(x, 4.2, z); G.add(c);
    solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 2.4);
  }
  const LANDMARK = {
    level1(M) { // Times Square: reklamskyltar runt torget
      const ads = [['DAILY BUGLE', '#111827', '#fbbf24'], ['OSCORP', '#064e3b', '#a7f3d0'], ['MATTE = SUPERKRAFT', '#7c2d12', '#fde68a'], ['STARK EXPO', '#1e3a8a', '#bfdbfe'], ['NYC 4 EVER', '#831843', '#fbcfe8'], ['WEB-DOJO ÖPPET', '#312e81', '#c7d2fe']];
      const offs = [-26, -16, 16, 26]; let n = 0;
      for (const off of offs) for (let side = 1; side <= 3; side++) { const [t, b, f] = ads[n++ % ads.length]; const y = 13 + (n % 3) * 4;
        if (side === 1) billboard(off, y, RING_OUT + 3.6, Math.PI, 9, 3.6, t, b, f);
        else if (side === 2) billboard(-RING_OUT - 3.6, y, off, Math.PI / 2, 9, 3.6, t, b, f);
        else billboard(RING_OUT + 3.6, y, off, -Math.PI / 2, 9, 3.6, t, b, f); }
      return { tall: [25, 70] };
    },
    d2_midtown() { return { taxi: true, tall: [35, 95] }; },
    d3_chinatown(M) {
      const red = new T.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 }), gold = new T.MeshBasicMaterial({ color: 0xfacc15 });
      // Port vid södra avenyn
      box(1.4, 11, 1.4, red, -8.5, 5.5, 52); box(1.4, 11, 1.4, red, 8.5, 5.5, 52); box(21, 1.4, 2.4, red, 0, 11, 52); box(23, 0.6, 3.4, gold, 0, 12, 52); solid(-9.2, -7.8, 51.3, 52.7, 11); solid(7.8, 9.2, 51.3, 52.7, 11);
      // Lyktor över ringvägen
      const lantern = new T.MeshBasicMaterial({ color: 0xef4444 });
      for (let i = -3; i <= 3; i++) for (const zz of [-37, 37]) { const l = new T.Mesh(new T.SphereGeometry(0.7, 8, 6), lantern); l.position.set(i * 8, 9 + Math.cos(i) * 0.5, zz); G.add(l); blinkers.push({ m: l, ph: i, scale: true }); }
      return { tall: [10, 35] };
    },
    level3(M) { // Central Park: gräs, träd och damm på torget
      plane(2 * RING_IN - 2, 2 * RING_IN - 2, M.grass, 0, 0.03, 0);
      const pond = new T.Mesh(new T.CircleGeometry(7, 24), M.water); pond.rotation.x = -Math.PI / 2; pond.position.set(-10, 0.06, 2); G.add(pond);
      [[-22, -22], [-24, 8], [-6, -24], [22, -6], [24, 24], [6, 25], [-22, 24], [12, -22], [26, 6]].forEach(([x, z]) => tree(x, z));
      return { tall: [12, 40] };
    },
    d5_brooklyn(M) { // vatten i öster och bropelare
      plane(64, 2 * B + 20, M.water, 108, 0.05, 0); reserve(74, 140, -140, 140);
      const stone = new T.MeshStandardMaterial({ color: 0x7c6a58, roughness: 0.9 });
      [86, 110].forEach((x) => { box(5, 40, 3, stone, x, 20, -6); box(5, 40, 3, stone, x, 20, 6); box(5, 6, 15, stone, x, 37, 0); solid(x - 2.5, x + 2.5, -7.5, -4.5, 40); solid(x - 2.5, x + 2.5, 4.5, 7.5, 40); });
      box(44, 0.8, 12, M.asphalt, 97, 6, 0);
      for (let k = 0; k < 20; k++) { const c = box(0.12, 4 + Math.sin(k / 19 * Math.PI) * 28, 0.12, M.line, 77 + k * 2.1, 0, -6.5); c.position.y = 6 + c.geometry.parameters.height / 2; const c2 = c.clone(); c2.position.z = 6.5; G.add(c2); }
      return { tall: [14, 45] };
    },
    level2(M) { // Empire State Building
      reserve(47, 93, -93, -47);
      const art = M.fac[0];
      building(52, 88, -88, -52, 30, M, { mat: art }); building(58, 82, -82, -58, 70, M, { mat: art, noSolid: true }); building(63, 77, -77, -63, 120, M, { mat: art, noSolid: true });
      const sp = box(1.2, 30, 1.2, M.metal, 70, 135, -70); sp.position.y = 135;
      return { tall: [20, 60] };
    },
    d7_hamnen(M) { // vatten i söder, containrar och kranar
      plane(2 * B + 20, 70, M.water, 0, 0.05, 104); reserve(-140, 140, 72, 140);
      const cols = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b, 0x9333ea];
      for (let i = 0; i < 14; i++) { const x = -60 + (i % 7) * 18, z = 56 + Math.floor(i / 7) * 8; if (Math.abs(x) < 12) continue; const n = RI(1, 3); for (let k = 0; k < n; k++) box(12, 2.6, 5, new T.MeshStandardMaterial({ color: PK(cols), roughness: 0.7 }), x, 1.3 + k * 2.6, z); solid(x - 6, x + 6, z - 2.5, z + 2.5, 2.6 * n); }
      reserve(-70, 70, 50, 72);
      [-40, 40].forEach((x) => { box(1.4, 30, 1.4, M.yellow, x, 15, 70); solid(x - 0.7, x + 0.7, 69.3, 70.7, 30); const arm = box(26, 1.2, 1.2, M.yellow, x, 29, 70); arm.userData.crane = true; spinners.push({ m: arm, axis: 'y', v: 0.12 }); });
      return { tall: [10, 30] };
    },
    d9_wallstreet(M) { // Börsen med pelare, kurstavlor och tjuren
      reserve(-93, -47, -41, -10);
      building(-88, -52, -38, -18, 30, M, { mat: M.fac[0] });
      const white = new T.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
      for (let i = 0; i < 6; i++) { const x = -84 + i * 6.2; const col = new T.Mesh(new T.CylinderGeometry(0.9, 1, 14, 12), white); col.position.set(x, 7, -16); G.add(col); }
      solid(-87, -51, -17, -15, 14);
      box(38, 3, 4, white, -70, 15.5, -16); box(38, 1, 5, white, -70, 0.5, -15.5);
      billboard(-70, 20, -15.8, 0, 26, 3.4, 'BÖRSEN ▲ +4,5 %', '#052e16', '#86efac');
      const tick = [['DOC OCK  ▼ −12,5 %', '#450a0a', '#fca5a5'], ['OSCORP  ▲ +3,75 %', '#052e16', '#86efac'], ['SPIDEY  ▲ +100 %', '#0c4a6e', '#7dd3fc'], ['BUGLE  ▼ −0,25 %', '#1e1b4b', '#c7d2fe']];
      [-26, -10, 10, 26].forEach((off, i) => { const [t, b, f] = tick[i]; billboard(off, 12 + (i % 2) * 3, RING_OUT + 3.6, Math.PI, 10, 2.6, t, b, f); });
      // Tjuren på torget
      const bronze = new T.MeshStandardMaterial({ color: 0x92400e, metalness: 0.5, roughness: 0.4 });
      const bull = new T.Group(); bull.position.set(22, 0, -20); bull.rotation.y = -0.6; G.add(bull);
      const bx = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), bronze); m.position.set(x, y, z); bull.add(m); return m; };
      bx(1.8, 1.6, 4, 0, 2.2, 0); bx(1.4, 1.3, 1.4, 0, 2.6, 2.5); bx(0.25, 0.25, 0.9, -0.7, 3.4, 2.9).rotation.x = -0.6; bx(0.25, 0.25, 0.9, 0.7, 3.4, 2.9).rotation.x = -0.6;
      [[-0.6, 1.4], [0.6, 1.4], [-0.6, -1.4], [0.6, -1.4]].forEach(([x, z]) => bx(0.45, 1.4, 0.45, x, 0.7, z));
      box(3, 0.4, 5.5, M.metal, 22, 0.2, -20); solid(20.5, 23.5, -22.8, -17.2, 3.2);
      return { tall: [30, 85] };
    },
    d10_queens(M) { // Jordgloben i parken och låga hus
      reserve(47, 78, -41, -10);
      const g = new T.Group(); g.position.set(62, 13, -25); G.add(g);
      const globe = new T.Mesh(new T.SphereGeometry(8, 20, 14), new T.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true })); g.add(globe);
      [0, 1, 2].forEach((k) => { const r = new T.Mesh(new T.TorusGeometry(10 + k, 0.18, 6, 48), M.glow); r.rotation.set(Math.PI / 2 + k * 0.5, k * 0.9, 0); g.add(r); });
      spinners.push({ m: g, axis: 'y', v: 0.12 });
      const ped = new T.Mesh(new T.CylinderGeometry(1.2, 2.6, 5, 12), M.metal); ped.position.set(62, 2.5, -25); G.add(ped);
      solid(60, 64, -27, -23, 5);
      const pool = new T.Mesh(new T.CylinderGeometry(14, 14, 0.2, 40), M.water); pool.position.set(62, 0.1, -25); G.add(pool);
      billboard(-70, 9, -25.5, Math.PI / 2, 16, 3.2, 'QUEENS – HEMMA HOS PETER', '#7c2d12', '#fed7aa');
      reserve(-93, -47, -41, -10);
      for (let i = 0; i < 4; i++) { const z = -38 + i * 7; building(-88, -76, z, z + 5, 6 + (i % 2) * 2, M, { mat: M.fac[i % M.fac.length] }); }
      return { tall: [8, 26] };
    },
    level4(M) { // Daily Bugle-huset
      reserve(-93, -47, -41, -10);
      building(-88, -52, -38, -13, 48, M, { mat: M.fac[1] });
      billboard(-51.2, 40, -25.5, Math.PI / 2, 22, 5, 'DAILY BUGLE', '#0f172a', '#fbbf24');
      return { tall: [18, 55] };
    },
    level5(M) { // Coney Island: pariserhjul och strand
      plane(2 * B + 20, 60, M.water, 0, 0.05, 110); reserve(-140, 140, 78, 140);
      reserve(-41, -10, 47, 78);
      const holder = new T.Group(); holder.position.set(-26, 22, 64); holder.rotation.y = Math.PI / 2; G.add(holder);
      const wheel = new T.Group(); holder.add(wheel);
      const ring = new T.Mesh(new T.TorusGeometry(17, 0.5, 8, 40), M.glow); wheel.add(ring);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const sp = new T.Mesh(new T.BoxGeometry(0.3, 17, 0.3), M.metal); sp.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0); sp.rotation.z = a + Math.PI / 2; wheel.add(sp); const cab = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshBasicMaterial({ color: [0xf472b6, 0xfacc15, 0x38bdf8][k % 3] })); cab.position.set(Math.cos(a) * 17, Math.sin(a) * 17 - 1.5, 0); wheel.add(cab); }
      spinners.push({ m: wheel, axis: 'z', v: 0.15 });
      box(1, 22, 1, M.metal, -28.5, 11, 64); box(1, 22, 1, M.metal, -23.5, 11, 64); solid(-29, -23, 63.5, 64.5, 22);
      return { tall: [8, 25] };
    },
    level6() { return { tall: [30, 90], oscorp: true }; }
  };

  // ---------------- huvudbygget ----------------
  function build(ctx) {
    T = ctx.THREE; G = ctx.group; P = ctx.platforms; LV = ctx.level;
    rnd = seeded(LV.id || 'x');
    cars = []; spinners = []; blinkers = []; reserved.length = 0; radarRects.length = 0; zipMeshes.length = 0;
    const M = mats(LV);
    carMats = { body: new T.BoxGeometry(2.2, 1.0, 4.4), cab: new T.BoxGeometry(1.9, 0.8, 2.2), wheel: new T.CylinderGeometry(0.42, 0.42, 0.35, 10), light: new T.BoxGeometry(0.4, 0.2, 0.05), glass: new T.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 }), tire: new T.MeshStandardMaterial({ color: 0x0b0b0b }), head: new T.MeshBasicMaterial({ color: 0xfef9c3 }), tail: new T.MeshBasicMaterial({ color: 0xef4444 }) };
    const OWN = window.SPIDER_WORLDS && window.SPIDER_WORLDS[LV.id];
    if (OWN) return OWN({ T, G, box, plane, solid, building, stairs, lamp, billboard, tree, makeCar, addCars, loopPath, M, radarRects, zipMeshes, rnd, R, RI, PK, spin: (m, axis, v) => spinners.push({ m, axis, v }) }, ctx);

    // Mark, torg, vägar och trottoarer
    plane(2 * B + 40, 2 * B + 40, M.asphalt, 0, 0, 0);
    plane(2 * RING_IN, 2 * RING_IN, M.plaza, 0, 0.02, 0);
    const grid = new T.GridHelper(2 * RING_IN - 4, 14, M.accent, 0x1e293b); grid.position.y = 0.05; G.add(grid);
    const sw = 3;
    [[-RING_OUT - sw, -RING_OUT, -RING_OUT - sw, RING_OUT + sw], [RING_OUT, RING_OUT + sw, -RING_OUT - sw, RING_OUT + sw], [-RING_OUT, RING_OUT, -RING_OUT - sw, -RING_OUT], [-RING_OUT, RING_OUT, RING_OUT, RING_OUT + sw]].forEach(([x0, x1, z0, z1]) => plane(x1 - x0, z1 - z0, M.walk, (x0 + x1) / 2, 0.04, (z0 + z1) / 2));
    // Mittlinjer på ringvägen och avenyerna
    const mid = (RING_IN + RING_OUT) / 2;
    for (let k = -RING_OUT + 2; k < RING_OUT; k += 6) { plane(3, 0.25, M.yellow, k, 0.06, -mid); plane(3, 0.25, M.yellow, k, 0.06, mid); plane(0.25, 3, M.yellow, -mid, 0.06, k); plane(0.25, 3, M.yellow, mid, 0.06, k); }
    for (let k = RING_OUT + 2; k < B; k += 6) { plane(0.25, 3, M.line, 0, 0.06, k); plane(3, 0.25, M.line, k, 0.06, 0); plane(3, 0.25, M.line, -k, 0.06, 0); }
    // Övergångsställen
    for (let k = -5; k <= 5; k += 2) { plane(1, 5, M.line, k, 0.06, RING_OUT + 3); plane(5, 1, M.line, RING_OUT + 3, 0.06, k); plane(5, 1, M.line, -RING_OUT - 3, 0.06, k); }
    for (let k = -RING_IN + 4; k < RING_IN; k += 10) { lamp(k, -RING_IN + 1, M); lamp(k, RING_IN - 1, M); lamp(-RING_IN + 1, k, M); lamp(RING_IN - 1, k, M); }

    // Distriktets gräns
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 30), M.barrier); w.position.set(x, 15, z); w.rotation.y = ry; G.add(w); });

    // ---- Doc Ocks bas (norr): ingång, korridor med laser, hall med generatorn ----
    const bx0 = -22, bx1 = 22, bz0 = -104, bz1 = -56, H = 7.5;
    reserve(bx0 - 2, bx1 + 2, bz0 - 2, bz1 + 1);
    const wallT = 0.8;
    const wallBox = (x0, x1, z0, z1) => { box(x1 - x0, H, z1 - z0, M.wall, (x0 + x1) / 2, H / 2, (z0 + z1) / 2); solid(x0, x1, z0, z1, H); };
    // Ytterväggar (dörr i söder, x ∈ [-3, 3])
    wallBox(bx0, -3, bz1 - wallT, bz1); wallBox(3, bx1, bz1 - wallT, bz1);
    wallBox(bx0, bx1, bz0, bz0 + wallT); wallBox(bx0, bx0 + wallT, bz0, bz1); wallBox(bx1 - wallT, bx1, bz0, bz1);
    // Korridor (x ∈ [-3, 3]) från dörren till hallen vid z = -80, med två sidorum
    wallBox(-3 - wallT, -3, -80, bz1 - wallT); wallBox(3, 3 + wallT, -80, bz1 - wallT);
    wallBox(bx0 + wallT, -3 - wallT, -80 - wallT, -80); wallBox(3 + wallT, bx1 - wallT, -80 - wallT, -80);
    // Öppning in i hallen (x ∈ [-3, 3] vid z = -80) – mellan väggstyckena ovan
    // Tak (bara visuellt) och upplysta list i korridoren
    const ceil = new T.Mesh(new T.PlaneGeometry(bx1 - bx0, bz1 - bz0), M.inner); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (bz0 + bz1) / 2); G.add(ceil);
    for (let z = bz1 - 3; z > -80; z -= 4) { box(0.15, 0.3, 2.2, M.glow, -2.9, 4.5, z); box(0.15, 0.3, 2.2, M.glow, 2.9, 4.5, z); }
    for (let x = bx0 + 3; x < bx1; x += 6) box(2.5, 0.2, 0.2, M.glow, x, H - 0.3, -92);
    // Fasad ovanför och skylt
    const tallBase = LV.id === 'level6' ? 140 : 26;
    building(bx0, bx1, bz0, bz1, tallBase, M, { mat: LV.id === 'level6' ? new T.MeshStandardMaterial({ color: 0x065f46, metalness: 0.7, roughness: 0.2, emissive: 0x064e3b, emissiveIntensity: 0.6 }) : M.fac[3], noSolid: true }).position.y = H + tallBase / 2;
    billboard(0, H + 2.5, bz1 + 0.6, 0, 16, 3.2, LV.id === 'level6' ? 'OSCORP' : 'DOC OCK LABS', '#111827', '#' + M.accent.getHexString());
    radarRects.push([bx0, bx1, bz0, bz1]);
    // Laser i korridoren
    const laser = new T.Group();
    const beam = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 6, 8), new T.MeshBasicMaterial({ color: 0xef4444 })); beam.rotation.z = Math.PI / 2; laser.add(beam);
    laser.position.set(0, 0.9, -68); G.add(laser);
    ctx.lasers.push({ mesh: laser, baseZ: -68, rangeZ: 6, speed: 1.4, phase: 0 });

    // ---- Hus med brandtrappa upp till taket (öster) ----
    const rx0 = 54, rx1 = 70, rz0 = 10, rz1 = 28, rh = 6;
    reserve(rx0 - 4, rx1 + 3, rz0 - 6, rz1 + 2);
    building(rx0, rx1, rz0, rz1, rh, M);
    stairs(rx0, rz0 - 2, 1, 0, 15, 2.8, M);
    box(rx1 - rx0, 0.12, 0.12, M.glow, (rx0 + rx1) / 2, rh + 0.06, rz0);

    // ---- Garage man kan gå in i (väster), öppet mot öster ----
    const gx0 = -80, gx1 = -54, gz0 = 12, gz1 = 36, gh = 6;
    reserve(gx0 - 2, gx1 + 4, gz0 - 2, gz1 + 2);
    const gw = (x0, x1, z0, z1) => { box(x1 - x0, gh, z1 - z0, M.wall, (x0 + x1) / 2, gh / 2, (z0 + z1) / 2); solid(x0, x1, z0, z1, gh); };
    gw(gx0, gx1, gz0, gz0 + 0.8); gw(gx0, gx1, gz1 - 0.8, gz1); gw(gx0, gx0 + 0.8, gz0, gz1);
    gw(gx1 - 0.8, gx1, gz0, gz0 + 7); gw(gx1 - 0.8, gx1, gz1 - 7, gz1);
    const groof = box(gx1 - gx0, 0.5, gz1 - gz0, M.roof, (gx0 + gx1) / 2, gh + 0.25, (gz0 + gz1) / 2);
    billboard(gx1 + 0.5, gh - 1, (gz0 + gz1) / 2, Math.PI / 2, 9, 2, 'GARAGE', '#0f172a', '#fbbf24');
    radarRects.push([gx0, gx1, gz0, gz1]);
    const parked = makeCar(0x64748b); parked.position.set(-72, 0, 20); parked.rotation.y = 0.2; solid(-73.4, -70.6, 17.6, 22.4, 1.9);

    // ---- Landmärke ----
    const lm = (LANDMARK[LV.id] || (() => ({ tall: [15, 60] })))(M) || {};

    // ---- Kvarter med hus ----
    const RANGES = [[-117, -99], [-93, -73], [-67, -47], [-41, -10], [10, 41], [47, 67], [73, 93], [99, 117]];
    const tall = lm.tall || [15, 60];
    for (const xr of RANGES) for (const zr of RANGES) {
      if (Math.abs(xr[0]) <= 41 && Math.abs(zr[0]) <= 41) continue;           // torget och ringvägen
      const lot = [xr[0], xr[1], zr[0], zr[1]];
      if (reserved.some((r) => hits(lot, r))) continue;
      const split = rnd() < 0.4;
      const parts = split ? [[lot[0], (lot[0] + lot[1]) / 2 - 1, lot[2], lot[3]], [(lot[0] + lot[1]) / 2 + 1, lot[1], lot[2], lot[3]]] : [lot];
      for (const p of parts) {
        const near = Math.max(Math.abs((p[0] + p[1]) / 2), Math.abs((p[2] + p[3]) / 2));
        const h = R(tall[0], tall[1]) * (near > 90 ? 1.25 : 1);
        building(p[0] + 1, p[1] - 1, p[2] + 1, p[3] - 1, h, M);
      }
    }

    // ---- Trafik ----
    const colors = lm.taxi ? [0xfacc15, 0xfacc15, 0xfacc15, 0xe2e8f0] : [0xef4444, 0x2563eb, 0xe2e8f0, 0x111827, 0x16a34a, 0xf59e0b, 0x7c3aed];
    const a = RING_IN + 3.5, b = RING_OUT - 3.5;
    addCars(loopPath([[-a, -a], [-a, a], [a, a], [a, -a]]), 4, colors, 9);       // inre filen, moturs
    addCars(loopPath([[-b, -b], [b, -b], [b, b], [-b, b]]), 5, colors, 10);      // yttre filen, medurs
    const end = B - 4;
    if (!reserved.some((r) => hits([-5, 5, RING_OUT, end], r)) || LV.id === 'd3_chinatown') addCars(loopPath([[3.5, RING_OUT + 2], [3.5, end], [-3.5, end], [-3.5, RING_OUT + 2]]), 2, colors, 11);
    if (!reserved.some((r) => hits([RING_OUT, end, -5, 5], r))) addCars(loopPath([[RING_OUT + 2, -3.5], [end, -3.5], [end, 3.5], [RING_OUT + 2, 3.5]]), 2, colors, 11);
    addCars(loopPath([[-RING_OUT - 2, 3.5], [-end, 3.5], [-end, -3.5], [-RING_OUT - 2, -3.5]]), 2, colors, 11);

    return {
      bound: B,
      spawn: { x: 0, z: 12, yaw: 0 },
      genPos: { x: 0, z: -92 },
      clueSpots: [{ x: -16, y: 0, z: -12 }, { x: (rx0 + rx1) / 2, y: rh, z: (rz0 + rz1) / 2 }, { x: -68, y: 0, z: 30 }, { x: 16, y: 0, z: 16 }],
      radarRects: radarRects.slice(),
      zipMeshes: zipMeshes.slice(),
      // Platser där Doc Ocks drönare patrullerar (över gator och torg)
      droneSpots: [[0, -37], [37, 0], [-37, 0], [0, 37], [0, 75], [75, 0], [-75, 0], [-18, -18], [20, 20]]
    };
  }

  // ---------------- varje bildruta ----------------
  function update(dt, ctx) {
    const pl = ctx.player, feet = pl.pos.y - pl.eyeHeight;
    for (const c of cars) {
      const p = c.path.at(c.s);
      // Bromsa om spelaren står framför bilen
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z;
      const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      const blocked = feet < 2 && ahead > 0 && ahead < 10 && side < 2.2;
      // Bromsa också för bilen framför
      let follow = false;
      for (const o of cars) if (o !== c && o.path === c.path) { const d = ((o.s - c.s) % c.path.L + c.path.L) % c.path.L; if (d > 0 && d < 7) { follow = true; break; } }
      const target = blocked || follow ? 0 : c.vmax;
      c.v += Math.sign(target - c.v) * Math.min(Math.abs(target - c.v), (target < c.v ? 30 : 6) * dt);
      c.s += c.v * dt;
      c.mesh.position.set(p.x, 0, p.z); c.mesh.rotation.y = p.yaw;
      // Krock: knuffa spelaren åt sidan
      if (feet < 1.8 && Math.abs(ahead) < 2.7 && side < 1.6) {
        const nx = dx * fz - dz * fx >= 0 ? 1 : -1;
        pl.pos.x += fz * nx * (1.7 - side) * 1.2; pl.pos.z += -fx * nx * (1.7 - side) * 1.2;
        const now = performance.now();
        if (now - lastCarToast > 3000) { lastCarToast = now; if (ctx.toast) ctx.toast('🚕 Tuuut! Akta dig för trafiken – gå på trottoaren!', 'bg-amber-600/90'); }
      }
    }
    const t = performance.now() * 0.001;
    for (const s of spinners) s.m.rotation[s.axis] += s.v * dt;
    for (const b of blinkers) { if (b.scale) { const k = 1 + Math.sin(t * 2 + b.ph) * 0.08; b.m.scale.set(k, k, k); } else b.m.material.color.setScalar(0.75 + 0.25 * Math.sin(t * 1.5 + b.ph)); }
  }

  window.SPIDER_WORLD = { build, update, cars: () => cars };
})();
