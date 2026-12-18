/* Operation Rädda Spider-Man – unika banor per distrikt.
   window.SPIDER_WORLDS[distriktsId](kit, ctx) bygger distriktets egen bana och returnerar worldInfo.
   Distrikt utan egen bana här använder stadsmotorns torg (bara Times Square ska ha torget).
   Extra fält i worldInfo: noChase, noLab, mission2 (distriktets eget uppdrag), bossCenter, npcSpots,
   gangLines, sky. */
(function () {
  'use strict';
  const W = window.SPIDER_WORLDS = window.SPIDER_WORLDS || {};

  // =================================================================
  // MIDTOWN – skyskrapornas tak. Gatunät med taxi, takloppet uppe bland taken.
  // =================================================================
  W.d2_midtown = function (k, ctx) {
    const { T, box, plane, solid, building, stairs, lamp, billboard, addCars, loopPath, M, radarRects } = k;
    const B = 84;
    plane(2 * B + 40, 2 * B + 40, M.asphalt, 0, 0, 0);
    // Korsningen i mitten (bossens arena)
    plane(40, 40, M.plaza, 0, 0.02, 0);
    for (let x = -18; x <= 18; x += 3) { plane(1.2, 4, M.line, x, 0.05, 22); plane(1.2, 4, M.line, x, 0.05, -22); plane(4, 1.2, M.line, 22, 0.05, x); plane(4, 1.2, M.line, -22, 0.05, x); }
    for (let k2 = -B; k2 < B; k2 += 7) { plane(0.3, 3.2, M.yellow, 0, 0.05, k2); plane(3.2, 0.3, M.yellow, k2, 0.05, 0); }
    [[-22, -22], [22, -22], [22, 22], [-22, 22]].forEach(([x, z]) => lamp(x, z, M));
    // Kvarter: fyra stora kvarter med skyskrapor, gator 14 m breda längs x = ±7 och z = ±7 ut från korsningen
    const roofs = [];
    const blocks = [[28, 84, 28, 84], [-84, -28, 28, 84], [28, 84, -84, -28], [-84, -28, -84, -28]];
    blocks.forEach(([x0, x1, z0, z1], bi) => {
      for (let x = x0; x < x1; x += 14) for (let z = z0; z < z1; z += 14) {
        const near = Math.min(Math.abs(x + 7), Math.abs(z + 7));
        const h = 10 + ((x * 7 + z * 13 + bi * 5) % 5 + 5) % 5 * 6 + (near > 50 ? 20 : 0);
        building(x + 1.5, x + 12.5, z + 1.5, z + 12.5, h, M);
        roofs.push({ x: x + 7, z: z + 7, h });
      }
    });
    // Takloppets trappa: låga hus nära korsningen som en trappa upp mot taken (öster)
    const steps = [[30, 14, 4], [34, 2, 6], [30, -12, 8], [18, -32, 10], [2, -34, 12], [-14, -32, 14], [-30, -14, 16], [-30, 4, 18]];
    steps.forEach(([x, z, h], i) => { building(x - 4, x + 4, z - 4, z + 4, h, M, { mat: M.fac[3] }); roofs.push({ x, z, h, course: i }); });
    stairs(24, 18, 1, 0, 10, 3, M);
    billboard(0, 20, -26, 0, 18, 3.4, 'MIDTOWN TAXI', '#111827', '#facc15');
    billboard(-26, 16, 0, Math.PI / 2, 14, 3, 'TAKLOPPET →', '#0f172a', '#fb923c');
    // Trafik runt korsningen
    const colors = [0xfacc15, 0xfacc15, 0xfacc15, 0xe2e8f0];
    addCars(loopPath([[-24, -24], [-24, 24], [24, 24], [24, -24]]), 4, colors, 10);
    addCars(loopPath([[3.5, 26], [3.5, B - 4], [-3.5, B - 4], [-3.5, 26]]), 2, colors, 11);
    // Gräns
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 40), M.barrier); w.position.set(x, 20, z); w.rotation.y = ry; k.G.add(w); });
    const course = steps.map(([x, z, h]) => ({ x, y: h, z }));
    return {
      bound: B, spawn: { x: 0, z: 18, yaw: 0 },
      genPos: { x: -14, z: -56 },
      clueSpots: [{ x: 12, y: 0, z: 10 }, { x: steps[3][0], y: steps[3][2], z: steps[3][1] }, { x: -14, y: 0, z: 40 }, { x: steps[6][0], y: steps[6][2], z: steps[6][1] }],
      radarRects: radarRects.slice(), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[0, -20], [20, 0], [-20, 0], [0, 20], [0, 60], [60, 0], [-60, 0], [0, -60]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 0 },
      npcSpots: [{ x: -12, z: 12 }, { x: 14, z: -14 }],
      gangLines: [[-20, -10, -20, 10], [20, -10, 20, 10], [-10, 20, 10, 20], [-10, -20, 10, -20], [-5, 60, 5, 60]],
      sky: { bg: 0x0b1630, fog: 0x1a2747, density: 0.0045 },
      mission2: { kind: 'takrace', name: 'Takloppet', icon: '🏙️', start: { x: 20, z: 18 }, time: 120, course,
        intro: 'Ta dig över taken till alla 8 ringar innan tiden tar slut! Börja vid trappan. Hoppa mellan taken – är det för långt, sikta på taket och dra dig dit med G.' }
    };
  };

  // =================================================================
  // CHINATOWN – nattmarknad i trånga gränder med lyktor och tempelgård
  // =================================================================
  W.d3_chinatown = function (k, ctx) {
    const { T, box, plane, solid, billboard, M, radarRects } = k;
    const B = 72;
    const red = new T.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 }), dred = new T.MeshStandardMaterial({ color: 0x5f1010, roughness: 0.8 });
    const gold = new T.MeshBasicMaterial({ color: 0xfacc15 }), lantern = new T.MeshBasicMaterial({ color: 0xff4d2e }), wood = new T.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.9 });
    const stone = new T.MeshStandardMaterial({ color: 0x3f3a38, roughness: 0.95 });
    plane(2 * B + 30, 2 * B + 30, stone, 0, 0, 0);
    // Tempelgården i mitten
    plane(36, 36, new T.MeshStandardMaterial({ color: 0x57301f, roughness: 0.9 }), 0, 0.02, 0);
    // Tempel i norr
    // Templet går att gå in i: dörröppning mot gården, altare och en ledtråd inne
    box(22, 7, 1, red, 0, 3.5, -28.5); solid(-11, 11, -29, -28, 7);
    box(1, 7, 10, red, -10.5, 3.5, -24); solid(-11, -10, -29, -19, 7);
    box(1, 7, 10, red, 10.5, 3.5, -24); solid(10, 11, -29, -19, 7);
    box(8, 7, 1, red, -7, 3.5, -19.5); solid(-11, -3, -20, -19, 7);
    box(8, 7, 1, red, 7, 3.5, -19.5); solid(3, 11, -20, -19, 7);
    box(6, 2, 1, red, 0, 6, -19.5);
    box(6.4, 0.3, 1.2, gold, 0, 4.9, -19.5); box(0.3, 5, 1.2, gold, -3.1, 2.5, -19.5); box(0.3, 5, 1.2, gold, 3.1, 2.5, -19.5);
    plane(20, 8.6, new T.MeshStandardMaterial({ color: 0x3b1d0e, roughness: 0.8 }), 0, 0.03, -24);
    box(5, 1.2, 2, wood, 0, 0.6, -26.8); solid(-2.5, 2.5, -27.8, -25.8, 1.2);
    box(1.4, 1.4, 1.4, gold, 0, 1.9, -26.8);
    [[-7, -22], [7, -22], [-7, -26.5], [7, -26.5]].forEach(([x, z]) => { const l = new T.Mesh(new T.SphereGeometry(0.55, 10, 8), lantern); l.position.set(x, 5, z); k.G.add(l); box(1.2, 3.4, 1.2, dred, x, 1.7, z); solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 3.4); });
    box(26, 0.8, 14, dred, 0, 7.6, -24); box(20, 0.6, 11, dred, 0, 9.4, -24); box(14, 0.5, 8, dred, 0, 11, -24);
    box(26.4, 0.25, 14.4, gold, 0, 8.05, -24);
    billboard(0, 7.2, -18.9, 0, 8, 1.4, '天 TEMPLET 天', '#7f1d1d', '#fde68a');
    // Hus i kvarter mellan gränderna (gränder 6 m breda)
    const roofsZip = [];
    for (let x = -66; x <= 50; x += 22) for (let z = -66; z <= 50; z += 22) {
      if (x > -30 && x < 14 && z > -30 && z < 14) continue;
      const h = 6 + Math.abs((x * 3 + z * 5) % 4) * 3;
      const m = k.building(x + 1, x + 15, z + 1, z + 15, h, M, { mat: [M.fac[2], M.fac[0]][Math.abs(x + z) % 2] });
      box(16.4, 0.2, 16.4, gold, x + 8, h + 0.1, z + 8);
      box(15.6, 0.5, 15.6, dred, x + 8, h + 0.45, z + 8);
      box(10, 0.4, 10, dred, x + 8, h + 0.9, z + 8);
      // Marknadsstånd längs gränden
      for (let s = 0; s < 2; s++) {
        const sx = x + 4 + s * 7, sz = z + 17.4;
        if (sz > B) continue;
        box(3, 1.1, 1.6, wood, sx, 0.55, sz); solid(sx - 1.5, sx + 1.5, sz - 0.8, sz + 0.8, 1.1);
        const aw = box(3.4, 0.12, 2, [red, new T.MeshStandardMaterial({ color: 0xca8a04 })][s], sx, 2.4, sz); aw.rotation.x = 0.15;
      }
    }
    // Lyktsträngar över gränderna
    for (const a of [-47, -25, -3, 19, 41, 63]) for (let b = -70; b <= 70; b += 5) {
      if (a > -26 && a < 18 && b > -24 && b < 18) continue;
      const l1 = new T.Mesh(new T.SphereGeometry(0.5, 8, 6), lantern); l1.position.set(a, 5.5 + Math.sin(b) * 0.3, b); k.G.add(l1);
      const l2 = new T.Mesh(new T.SphereGeometry(0.5, 8, 6), lantern); l2.position.set(b, 5.5 + Math.cos(b) * 0.3, a); k.G.add(l2);
    }
    // Porten vid ingången (söder)
    box(1, 9, 1, red, -6.3, 4.5, 19); box(1, 9, 1, red, 0.3, 4.5, 19); solid(-6.8, -5.8, 18.5, 19.5, 9); solid(-0.2, 0.8, 18.5, 19.5, 9);
    box(10, 1.2, 2.2, dred, -3, 9.4, 19); box(11, 0.4, 2.8, gold, -3, 10.2, 19);
    billboard(-3, 8, 19.9, 0, 6, 1.3, 'NATTMARKNADEN', '#7f1d1d', '#fde68a');
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 30), M.barrier); w.position.set(x, 15, z); w.rotation.y = ry; k.G.add(w); });
    const alley = [];
    for (const a of [-47, -25, -3, 19, 41, 63]) for (let b = -60; b <= 60; b += 15) { if (a > -26 && a < 18 && b > -24 && b < 18) continue; alley.push({ x: a, y: 3 + (Math.abs(b) % 3), z: b }, { x: b, y: 3 + (Math.abs(a) % 3), z: a }); }
    return {
      bound: B, spawn: { x: -3, z: 42, yaw: 0 },
      genPos: { x: 63, z: -47 },
      clueSpots: [{ x: -37, y: 0, z: 40 }, { x: -6, y: 0, z: -24 }, { x: -50, y: 0, z: -37 }, { x: 40, y: 0, z: 17 }],
      radarRects: radarRects.slice(), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[-47, -25], [19, -47], [-25, 41], [41, 19], [-3, -3], [-3, 40], [63, -3], [-47, 63]],
      noChase: true, noLab: true, bossCenter: { x: -3, z: -3 },
      npcSpots: [{ x: -3, z: 34 }, { x: 10, z: 6 }],
      gangLines: [[-47, -40, -47, 40], [41, -40, 41, 40], [-40, 41, 40, 41], [-40, -47, 40, -47], [-15, 10, 10, 10]],
      sky: { bg: 0x1a0606, fog: 0x2a0c08, density: 0.011 },
      mission2: { kind: 'lyktor', name: 'Lyktjakten', icon: '🏮', start: { x: -3, z: 27 }, time: 100, n: 12, spots: alley,
        intro: 'Doc Ock har gjort om marknadens lyktor till spiondrönare! Skjut ner alla 12 innan tiden tar slut. De flyr när du kommer nära.' }
    };
  };

  // =================================================================
  // CENTRAL PARK – öppen park i skymning: sjö med bro, kullar, träd och labbklonens växthus
  // =================================================================
  W.level3 = function (k, ctx) {
    const { T, box, plane, solid, building, tree, billboard, M, radarRects } = k;
    const B = 88;
    plane(2 * B + 60, 2 * B + 60, M.grass, 0, 0, 0);
    const path = new T.MeshStandardMaterial({ color: 0x8b7d6b, roughness: 1 });
    // Slingrande stigar
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; plane(4, 5, path, Math.cos(t) * 46, 0.03, Math.sin(t) * 40).rotation.z = -t; }
    plane(4, 90, path, 0, 0.03, 0); plane(90, 4, path, 0, 0.03, 0);
    // Sjön med staket och bro
    const water = new T.Mesh(new T.CircleGeometry(20, 40), M.water); water.rotation.x = -Math.PI / 2; water.position.set(-42, 0.05, 30); k.G.add(water);
    const rock = new T.MeshStandardMaterial({ color: 0x57534e, roughness: 1 });
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2) continue; const x = -42 + Math.cos(a) * 21, z = 30 + Math.sin(a) * 21; box(2.4, 1, 2.4, rock, x, 0.5, z); solid(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 1); }
    const plank = new T.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.9 });
    box(46, 0.4, 4, plank, -42, 0.2, 30); solid(-65, -19, 28, 32, 0.4);
    for (let x = -64; x <= -20; x += 4) { box(0.2, 1.4, 0.2, plank, x, 1.1, 28.1); box(0.2, 1.4, 0.2, plank, x, 1.1, 31.9); }
    // Kullar med utsiktstorn
    const hill = new T.MeshStandardMaterial({ color: 0x15803d, roughness: 1 });
    [[40, 34, 2.4], [46, 40, 2.4], [52, 46, 2.4]].forEach(([x, z, h], i) => { box(16 - i * 3, h * (i + 1), 16 - i * 3, hill, x - i * 2, h * (i + 1) / 2, z - i * 2); solid(x - i * 2 - (8 - i * 1.5), x - i * 2 + (8 - i * 1.5), z - i * 2 - (8 - i * 1.5), z - i * 2 + (8 - i * 1.5), h * (i + 1)); });
    box(0.6, 2.2, 0.6, plank, 48, 8.3, 42); box(5, 0.4, 5, plank, 48, 9.4, 42); solid(45.5, 50.5, 39.5, 44.5, 9.6);
    // Labbklonens växthus i norr (generatorn står inne)
    const glass = new T.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.3, side: T.DoubleSide });
    const dome = new T.Mesh(new T.SphereGeometry(16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.set(0, 0, -60); k.G.add(dome);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.4) continue; const x = Math.cos(a) * 16, z = -60 + Math.sin(a) * 16; box(2.2, 4, 0.6, new T.MeshStandardMaterial({ color: 0x334155 }), x, 2, z).rotation.y = -a; solid(x - 1.3, x + 1.3, z - 1.3, z + 1.3, 4); }
    billboard(0, 9, -43.5, 0, 14, 2.4, 'LABBKLONENS VÄXTHUS', '#052e16', '#86efac');
    // Spindelträdet – det äldsta trädet som ska skyddas
    box(2.4, 9, 2.4, new T.MeshStandardMaterial({ color: 0x4a2c13 }), 30, 4.5, -24); solid(28.8, 31.2, -25.2, -22.8, 9);
    const crown = new T.Mesh(new T.SphereGeometry(7, 14, 10), new T.MeshStandardMaterial({ color: 0x166534, emissive: 0x052e16, roughness: 1 })); crown.position.set(30, 12, -24); k.G.add(crown);
    billboard(30, 3, -20.5, 0, 7, 1.2, 'SPINDELTRÄDET', '#052e16', '#bbf7d0');
    // Träd överallt (inte på stigar, sjön eller arenan)
    let n = 0;
    for (let x = -84; x <= 84; x += 9) for (let z = -84; z <= 84; z += 9) {
      const jx = x + ((x * 13 + z * 7) % 5), jz = z + ((x * 5 + z * 11) % 5);
      if (Math.abs(jx) < 5 || Math.abs(jz) < 5) continue;
      if (Math.hypot(jx + 42, jz - 30) < 24 || Math.hypot(jx, jz + 4) < 22 || Math.hypot(jx, jz + 60) < 19 || Math.hypot(jx - 30, jz + 24) < 9 || Math.hypot(jx - 44, jz - 38) < 14) continue;
      if ((((x + 84) / 9) * 7 + ((z + 84) / 9) * 3) % 4 === 0) continue;
      tree(jx, jz); n++;
    }
    // Skyline långt bort
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; building(Math.cos(a) * 125 - 6, Math.cos(a) * 125 + 6, Math.sin(a) * 125 - 6, Math.sin(a) * 125 + 6, 40 + (i * 17) % 50, M, { noSolid: true }); }
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 20), M.barrier); w.position.set(x, 10, z); w.rotation.y = ry; k.G.add(w); });
    return {
      bound: B, spawn: { x: 0, z: 60, yaw: 0 },
      genPos: { x: 0, z: -62 },
      clueSpots: [{ x: -42, y: 0.6, z: 30 }, { x: 48, y: 9.6, z: 42 }, { x: -60, y: 0, z: -50 }, { x: 60, y: 0, z: -10 }],
      radarRects: radarRects.slice(), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[0, -4], [20, 20], [-20, -20], [40, -40], [-40, -30], [60, 10], [-10, 50]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: -4 },
      npcSpots: [{ x: -8, z: 50 }, { x: 10, z: 30 }],
      gangLines: [[-30, -10, -30, 10], [30, 0, 30, 20], [-10, 40, 10, 40], [-50, -20, -50, 0], [50, -40, 70, -40]],
      sky: { bg: 0x2a1b4a, fog: 0x3b2a5c, density: 0.006 },
      mission2: { kind: 'skydda', name: 'Skydda Spindelträdet', icon: '🌳', start: { x: 30, z: -14 }, center: { x: 30, z: -24 }, waves: [6, 8, 10],
        spawns: [[80, -60], [80, 20], [-10, -80], [70, -84], [-20, 10], [84, -24]],
        intro: 'Labbklonens robotbaggar vill gnaga ner Spindelträdet! Skjut dem innan de når fram. Tre vågor – släpp inte fram fler än 5.' }
    };
  };
})();

/* Säsong 2 – unika banor: Brooklyn Bridge, Empire State, Hamnen, Daily Bugle (under jord). */
(function () {
  'use strict';
  const W = window.SPIDER_WORLDS = window.SPIDER_WORLDS || {};
  const walls = (k, B, H, mat) => { const { T } = k; [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, H), mat); w.position.set(x, H / 2 - 6, z); w.rotation.y = ry; k.G.add(w); }); };

  // =================================================================
  // BROOKLYN BRIDGE – hela banan är bron över floden. Faller man i vattnet börjar man om på bron.
  // =================================================================
  W.d5_brooklyn = function (k) {
    const { T, box, plane, solid, building, lamp, billboard, M, radarRects } = k;
    const B = 120;
    const water = new T.Mesh(new T.PlaneGeometry(600, 600), M.water); water.rotation.x = -Math.PI / 2; water.position.y = -6; k.G.add(water);
    const plank = new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 }), steel = new T.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const stone = new T.MeshStandardMaterial({ color: 0x9c8468, roughness: 0.95 });
    // Brobanan och mittplattformen
    box(232, 1.2, 14, steel, 0, -0.6, 0); plane(232, 6, plank, 0, 0.02, 0); plane(232, 3.6, M.asphalt, 0, 0.02, -5); plane(232, 3.6, M.asphalt, 0, 0.02, 5);
    for (let x = -114; x < 116; x += 6) plane(0.3, 2, M.yellow, x, 0.04, -5), plane(0.3, 2, M.yellow, x, 0.04, 5);
    box(44, 1.2, 44, steel, 0, -0.6, 0); plane(44, 44, plank, 0, 0.03, 0);
    for (let i = -20; i <= 20; i += 4) { plane(0.2, 44, M.metal, i, 0.05, 0); }
    // Räcken (går att hoppa över – då hamnar man i floden)
    const rail = (x0, x1, z0, z1) => { box(Math.abs(x1 - x0) || 0.3, 1.1, Math.abs(z1 - z0) || 0.3, steel, (x0 + x1) / 2, 0.55, (z0 + z1) / 2); solid(Math.min(x0, x1) - 0.15, Math.max(x0, x1) + 0.15, Math.min(z0, z1) - 0.15, Math.max(z0, z1) + 0.15, 1.1); };
    rail(-116, -22, -7, -7); rail(22, 116, -7, -7); rail(-116, -22, 7, 7); rail(22, 116, 7, 7);
    rail(-22, 22, -22, -22); rail(-22, 22, 22, 22); rail(-22, -22, -22, -7); rail(-22, -22, 7, 22); rail(22, 22, -22, -7); rail(22, 22, 7, 22);
    rail(-116, -116, -7, 7); rail(116, 116, -7, 7);
    // Två brotorn i sten med valv – man kan dra sig upp på dem med G
    [-60, 60].forEach((x) => {
      building(x - 4, x + 4, -13, -7.3, 44, k.M, { mat: stone }); building(x - 4, x + 4, 7.3, 13, 44, k.M, { mat: stone });
      box(8, 6, 26, stone, x, 41, 0); box(8.6, 0.6, 26.6, stone, x, 44.3, 0);
      box(8, 50, 26, stone, x, -31, 0);
      billboard(x + (x < 0 ? 4.1 : -4.1), 30, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 10, 2, 'BROOKLYN BRIDGE', '#44403c', '#fde68a');
    });
    // Bärkablar (kedjekurva) och hängstag
    const cab = new T.LineBasicMaterial({ color: 0xcbd5e1 });
    const cy = (x) => { const a = Math.abs(x); return a > 60 ? 44 - (a - 60) / 56 * 40 : 12 + Math.pow(a / 60, 2) * 32; };
    [-7.6, 7.6].forEach((z) => {
      const pts = []; for (let x = -116; x <= 116; x += 2) pts.push(new T.Vector3(x, cy(x), z));
      k.G.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), cab));
      for (let x = -112; x <= 112; x += 4) { if (Math.abs(Math.abs(x) - 60) < 5) continue; k.G.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(x, 1.1, z), new T.Vector3(x, cy(x), z)]), cab)); }
    });
    for (let x = -100; x <= 100; x += 25) { if (Math.abs(x) < 26) continue; lamp(x, -6.4, M); lamp(x, 6.4, M); }
    lamp(-20, -20, M); lamp(20, 20, M); lamp(-20, 20, M); lamp(20, -20, M);
    billboard(0, 6, -21.8, 0, 14, 2.4, 'MITTPLATTFORMEN', '#1c1917', '#fbbf24');
    // Skylines: Manhattan i väster, Brooklyn i öster
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, z = -110 + (i >> 1) * 18, h = side < 0 ? 40 + (i * 37) % 70 : 14 + (i * 23) % 30;
      const m = box(14, h, 14, M.fac[i % 4], side * (150 + (i * 13) % 30), h / 2 - 6, z);
    }
    walls(k, B, 40, M.barrier);
    const safe = [[-116, 116, -7, 7], [-22, 22, -22, 22]];
    return {
      bound: B, spawn: { x: 104, z: 0, yaw: Math.PI / 2 },
      genPos: { x: -100, z: 0 },
      clueSpots: [{ x: 84, y: 0, z: -4 }, { x: 60, y: 44, z: -10 }, { x: -86, y: 0, z: 4 }, { x: -60, y: 44, z: 10 }],
      radarRects: radarRects.concat([[-116, 116, -7, 7], [-22, 22, -22, 22]]), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[-90, 0], [-40, 0], [40, 0], [90, 0], [0, 0], [0, 15], [-70, 0], [70, 0]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 0 },
      npcSpots: [{ x: -76, z: 3 }, { x: 76, z: -3 }],
      gangLines: [[-110, 4, -80, 4], [80, -4, 110, -4], [-48, -4, -30, -4], [30, 4, 48, 4], [-15, 16, 15, 16]],
      sky: { bg: 0x4a2c3a, fog: 0x5c3a4a, density: 0.0042 },
      safe, healOff: 10, resetMsg: '💦 Plask! Du föll i floden – tillbaka upp på bron.',
      mission2: { kind: 'fanga', name: 'Rädda lasten', icon: '📦', start: { x: 34, z: 0 }, n: 10, need: 7, safe,
        intro: 'Doc Ocks helikopter tappar lådor med mattebiblioteket över bron! Spring in i den gula ringen innan lådan landar. Fånga 7 av 10.' }
    };
  };

  // =================================================================
  // EMPIRE STATE – vertikal bana: byggställningen slingrar sig runt tornet upp till taket
  // =================================================================
  W.level2 = function (k) {
    const { T, box, plane, solid, building, lamp, billboard, addCars, loopPath, M, radarRects } = k;
    const B = 92;
    plane(2 * B + 40, 2 * B + 40, M.asphalt, 0, 0, 0);
    plane(38, 60, M.walk, 0, 0.02, 60);
    for (let z = 34; z < 90; z += 6) plane(0.3, 3, M.yellow, 0, 0.05, z);
    // Tornet (går inte att dra sig upp på – man måste klättra)
    const art = M.fac[0], gold = new T.MeshBasicMaterial({ color: 0xfacc15 });
    building(-12, 12, -12, 12, 46, M, { mat: art, noSolid: true }); solid(-12, 12, -12, 12, 46);
    box(24.6, 0.5, 24.6, gold, 0, 46.1, 0);
    [[17, 46, 68], [11, 68, 84], [6, 84, 94]].forEach(([w, y0, y1]) => { const b = building(-w / 2, w / 2, -2 - w / 2, -2 + w / 2, y1 - y0, M, { mat: art, noSolid: true }); b.position.y = (y0 + y1) / 2; }); radarRects.splice(-3, 3); box(1, 20, 1, M.metal, 0, 104, -2);
    const tip = new T.Mesh(new T.SphereGeometry(0.8, 10, 8), new T.MeshBasicMaterial({ color: 0xef4444 })); tip.position.set(0, 114, -2); k.G.add(tip);
    billboard(0, 50, 6.6, 0, 12, 2.2, 'EMPIRE STATE', '#1e293b', '#fde68a');
    // Byggställningen: 29 pelare runt tornet, varje 1,6 m högre än förra
    const scaf = new T.MeshStandardMaterial({ color: 0xea580c, metalness: 0.4, roughness: 0.6 });
    const path = [];
    const S = 16;
    for (let d = 0; path.length < 29; d += 4) {
      const p = d % (8 * S), side = Math.floor(p / (2 * S)), t = p % (2 * S) - S;
      path.push(side === 0 ? [S, t] : side === 1 ? [-t, S] : side === 2 ? [-S, -t] : [t, -S]);
    }
    const pillars = path.map(([x, z], i) => {
      const h = 1.6 * (i + 1);
      box(4, h, 4, scaf, x, h / 2, z); solid(x - 2, x + 2, z - 2, z + 2, h);
      box(4.2, 0.2, 4.2, new T.MeshBasicMaterial({ color: i % 2 ? 0xfde68a : 0xfb923c }), x, h + 0.1, z);
      return { x, z, h };
    });
    { const L = pillars[pillars.length - 1], top = L.h - 0.2, ax = Math.abs(L.x) >= Math.abs(L.z);
      const x0 = ax ? Math.min(L.x, Math.sign(L.x) * 12) : L.x - 2, x1 = ax ? Math.max(L.x, Math.sign(L.x) * 12) : L.x + 2;
      const z0 = ax ? L.z - 2 : Math.min(L.z, Math.sign(L.z) * 12), z1 = ax ? L.z + 2 : Math.max(L.z, Math.sign(L.z) * 12);
      box(x1 - x0, 0.4, z1 - z0, scaf, (x0 + x1) / 2, top - 0.2, (z0 + z1) / 2); solid(x0, x1, z0, z1, top); }
    // Staden runt om (inget torg – en bred aveny i söder)
    let n = 0;
    for (let x = -88; x < 88; x += 16) for (let z = -88; z < 88; z += 16) {
      if (Math.abs(x + 8) < 44 && Math.abs(z + 8) < 44) continue;
      if (Math.abs(x + 8) < 22 && z > 0) continue;
      building(x + 1.5, x + 14.5, z + 1.5, z + 14.5, 10 + ((x * 3 + z * 7 + 900) % 5) * 7, M); n++;
    }
    for (let z = 30; z < 90; z += 15) { lamp(-17, z, M); lamp(17, z, M); }
    addCars(loopPath([[-30, -30], [-30, 30], [30, 30], [30, -30]]), 5, [0xfacc15, 0xef4444, 0x2563eb, 0xe2e8f0], 10);
    walls(k, B, 60, M.barrier);
    return {
      bound: B, spawn: { x: 0, z: 80, yaw: 0 },
      genPos: { x: 36, z: -36 },
      clueSpots: [{ x: -36, y: 0, z: 36 }, { x: pillars[10].x, y: pillars[10].h, z: pillars[10].z }, { x: -36, y: 0, z: -36 }, { x: pillars[22].x, y: pillars[22].h, z: pillars[22].z }],
      radarRects: radarRects.slice(), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[-22, 0, 14], [22, 0, 24], [0, -22, 34], [0, 22, 8], [-30, 50], [30, 50], [0, 60], [-40, 0]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 56 },
      npcSpots: [{ x: -10, z: 70 }, { x: 12, z: 40 }],
      gangLines: [[-14, 36, -14, 76], [14, 36, 14, 76], [-34, -20, -34, 20], [34, -20, 34, 20], [-20, -34, 20, -34]],
      sky: { bg: 0x1e3a5f, fog: 0x2b4c75, density: 0.0038 },
      mission2: { kind: 'stiger', name: 'Klättra före slemmet', icon: '🧗', start: { x: pillars[0].x + 3, z: pillars[0].z + 3 }, roof: { y: 46, rect: [-12, 12, -12, 12] }, delay: 6, rate: 0.42, area: 46,
        intro: 'Doc Ock fyller gatan med grönt strömslem som stiger! Hoppa uppför byggställningen runt tornet och ta dig upp på taket innan slemmet når dina fötter.' }
    };
  };

  // =================================================================
  // HAMNEN – kaj, tre pirer ut i vattnet, containrar, kranar och ett lastfartyg
  // =================================================================
  W.d7_hamnen = function (k) {
    const { T, box, plane, solid, building, lamp, billboard, M, radarRects } = k;
    const B = 92;
    const water = new T.Mesh(new T.PlaneGeometry(500, 500), M.water); water.rotation.x = -Math.PI / 2; water.position.y = -3; k.G.add(water);
    const conc = new T.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 });
    box(184, 4, 92, conc, 0, -2, -46); plane(184, 92, conc, 0, 0.01, -46);
    for (let x = -88; x <= 88; x += 4) plane(2, 0.4, M.yellow, x, 0.03, -1);
    const piers = [[-60, -48], [-6, 6], [48, 60]];
    piers.forEach(([x0, x1]) => { box(x1 - x0, 4, 70, conc, (x0 + x1) / 2, -2, 35); plane(x1 - x0, 70, new T.MeshStandardMaterial({ color: 0x57534e, roughness: 1 }), (x0 + x1) / 2, 0.01, 35);
      for (let z = 4; z < 70; z += 8) { box(0.6, 0.8, 0.6, M.metal, x0 + 0.5, 0.4, z); box(0.6, 0.8, 0.6, M.metal, x1 - 0.5, 0.4, z); } });
    // Containrar i staplar (går att klättra på)
    const cols = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b, 0x9333ea, 0x0891b2];
    let ci = 0;
    for (let row = 0; row < 4; row++) for (let c = 0; c < 6; c++) {
      const x = -80 + c * 32 + (row % 2) * 10, z = -78 + row * 14;
      if (Math.hypot(x, z + 34) < 22) continue;
      const n = 1 + ((row * 7 + c * 3) % 3);
      for (let s = 0; s < n; s++) { const m = box(12, 2.6, 5, new T.MeshStandardMaterial({ color: cols[ci++ % cols.length], roughness: 0.7, metalness: 0.3 }), x, 1.3 + s * 2.6, z); }
      solid(x - 6, x + 6, z - 2.5, z + 2.5, n * 2.6); radarRects.push([x - 6, x + 6, z - 2.5, z + 2.5]);
      if (n > 1) box(1, 2.6, 5, new T.MeshStandardMaterial({ color: cols[(ci + 2) % 6] }), x + 6.5, 1.3, z), solid(x + 6, x + 7, z - 2.5, z + 2.5, 2.6);
    }
    // Lagerhus längst in
    for (let x = -88; x < 88; x += 30) building(x, x + 26, -92, -84, 12 + (Math.abs(x) % 3) * 3, M);
    // Kranar på pirerna
    const yel = M.yellow;
    piers.forEach(([x0, x1], i) => { const cx = (x0 + x1) / 2;
      [x0 + 1, x1 - 1].forEach(x => { box(1, 26, 1, yel, x, 13, 56); box(1, 26, 1, yel, x, 13, 62); solid(x - 0.5, x + 0.5, 55.5, 56.5, 26); solid(x - 0.5, x + 0.5, 61.5, 62.5, 26); });
      box(x1 - x0, 1.4, 8, yel, cx, 26, 59); box(2, 1.4, 30, yel, cx, 27.5, 64);
    });
    // Lastfartyget vid mittpiren
    const hull = new T.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 });
    box(16, 8, 54, hull, 17, -2, 44); box(16.2, 0.4, 54.2, new T.MeshStandardMaterial({ color: 0x1f2937 }), 17, 2.2, 44); solid(9, 25, 17, 71, 2.4);
    box(10, 7, 8, new T.MeshStandardMaterial({ color: 0xe5e7eb }), 17, 5.9, 64); solid(12, 22, 60, 68, 9.4);
    billboard(25.1, 0.6, 44, Math.PI / 2, 14, 1.6, 'M/S MATTEMATIK', '#7f1d1d', '#fde68a');
    for (let x = -80; x <= 80; x += 32) lamp(x, -4, M);
    billboard(0, 14, -83.8, 0, 30, 4, 'NEW YORK HARBOR', '#0f172a', '#7dd3fc');
    walls(k, B, 40, M.barrier);
    const safe = [[-92, 92, -92, 0], [-60, -48, 0, 70], [-6, 6, 0, 70], [48, 60, 0, 70], [9, 25, 17, 71]];
    const zones = [{ color: 0xdc2626, name: 'röda', x: -54, z: 64 }, { color: 0x2563eb, name: 'blå', x: 0, z: 64 }, { color: 0xf59e0b, name: 'gula', x: 54, z: 64 }];
    return {
      bound: B, spawn: { x: 0, z: -50, yaw: Math.PI },
      genPos: { x: -70, z: -40 },
      clueSpots: [{ x: -54, y: 0, z: 30 }, { x: 17, y: 2.4, z: 30 }, { x: 54, y: 0, z: 40 }, { x: 70, y: 0, z: -40 }],
      radarRects: radarRects.concat(safe.slice(1, 4)), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[-54, 30], [0, 30], [54, 30], [0, -34], [-40, -20], [40, -20], [17, 44], [-70, -60]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: -34 },
      npcSpots: [{ x: -10, z: -60 }, { x: 0, z: 10 }],
      gangLines: [[-54, 6, -54, 50], [54, 6, 54, 50], [-60, -6, 60, -6], [-30, -60, 30, -60], [0, 10, 0, 50]],
      sky: { bg: 0x1f2d3a, fog: 0x34495e, density: 0.0085 },
      safe, resetMsg: '💦 Plask! Du ramlade i hamnbassängen – tillbaka på kajen.',
      mission2: { kind: 'lasta', name: 'Lasta rätt', icon: '🏗️', start: { x: 0, z: -14 }, time: 170, zones,
        crates: [[-70, -10], [70, -10], [-30, -50], [30, -50], [-80, -60], [80, -60]],
        intro: 'Doc Ock har blandat ihop lasten! Bär varje låda (F) till piren med samma färg: röd, blå eller gul. 6 lådor på 170 sekunder.' }
    };
  };

  // =================================================================
  // DAILY BUGLE – tryckerihallen UNDER JORD: tryckpressar, pappersrullar och patrullerande vaktrobotar
  // =================================================================
  W.level4 = function (k) {
    const { T, box, plane, solid, billboard, M, radarRects } = k;
    const B = 60, H = 14;
    const floor = new T.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.95 }), wall = new T.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
    plane(2 * B + 4, 2 * B + 4, floor, 0, 0, 0);
    const ceil = new T.Mesh(new T.PlaneGeometry(2 * B + 4, 2 * B + 4), new T.MeshStandardMaterial({ color: 0x18181b, side: T.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; k.G.add(ceil);
    [[0, -B - 1, 2 * B + 4, 2], [0, B + 1, 2 * B + 4, 2], [-B - 1, 0, 2, 2 * B + 4], [B + 1, 0, 2, 2 * B + 4]].forEach(([x, z, w, d]) => { box(w, H, d, wall, x, H / 2, z); solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 60); });
    // Varningsränder och gångar
    for (let x = -56; x <= 56; x += 4) { plane(2, 0.5, M.yellow, x, 0.02, -16); plane(2, 0.5, M.yellow, x, 0.02, 16); }
    // Pelare i rutnät
    const conc = new T.MeshStandardMaterial({ color: 0x52525b, roughness: 0.9 });
    for (let x = -40; x <= 40; x += 20) for (let z = -40; z <= 40; z += 20) { if (Math.abs(x) < 15 && Math.abs(z) < 15) continue; box(2, H, 2, conc, x, H / 2, z); solid(x - 1, x + 1, z - 1, z + 1, 60); radarRects.push([x - 1, x + 1, z - 1, z + 1]); }
    // Tryckpressar (långa maskiner man kan klättra upp på via pappersrullarna)
    const press = new T.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.5, roughness: 0.5 }), roller = new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.3 });
    const paper = new T.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.9 });
    [[-30, -32], [30, -32], [-30, 32], [30, 32]].forEach(([x, z]) => {
      box(26, 5, 7, press, x, 2.5, z); solid(x - 13, x + 13, z - 3.5, z + 3.5, 5); radarRects.push([x - 13, x + 13, z - 3.5, z + 3.5]);
      for (let r = -10; r <= 10; r += 4) { const c = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 7.4, 12), roller); c.rotation.x = Math.PI / 2; c.position.set(x + r, 5.6, z); k.G.add(c); }
      // Pappersrullar som trappsteg
      const sg = x < 0 ? 1 : -1, ex = x + sg * 13;
      [[1.2, 3.6], [3.4, 2.4], [5.6, 1.2]].forEach(([d, h]) => { const cx = ex + sg * d; const c = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, h, 14), paper); c.position.set(cx, h / 2, z); k.G.add(c); solid(cx - 1.1, cx + 1.1, z - 1.1, z + 1.1, h); });
      billboard(x, 8, z + (z < 0 ? 3.6 : -3.6), z < 0 ? 0 : Math.PI, 12, 1.8, 'TRYCKPRESS ' + (x < 0 ? 'A' : 'B'), '#1e3a8a', '#fde68a');
    });
    // Löpande band med tidningar
    const belt = new T.MeshStandardMaterial({ color: 0x111827 });
    [-48, 48].forEach((x) => { box(4, 1, 70, belt, x, 0.5, 0); solid(x - 2, x + 2, -35, 35, 1); for (let z = -32; z <= 32; z += 4) box(2.6, 0.15, 1.8, paper, x, 1.08, z); });
    // Takarmaturer och ljuspölar
    const lampM = new T.MeshBasicMaterial({ color: 0xfef3c7 }), pool = new T.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.08, depthWrite: false });
    for (let x = -50; x <= 50; x += 20) for (let z = -50; z <= 50; z += 25) { box(3, 0.3, 0.8, lampM, x, H - 0.4, z); plane(9, 9, pool, x, 0.03, z); }
    // Hissen upp till redaktionen (start)
    box(10, 9, 0.4, new T.MeshStandardMaterial({ color: 0x78716c, metalness: 0.7 }), 0, 4.5, B - 0.2);
    billboard(0, 10.5, B - 0.5, Math.PI, 14, 2.4, '⬆ HISS – DAILY BUGLE', '#0f172a', '#fbbf24');
    billboard(-B + 0.3, 8, 0, Math.PI / 2, 20, 3, 'TRYCKERIET – OBEHÖRIGA ÄGA EJ TILLTRÄDE', '#7f1d1d', '#fde68a');
    const photos = [[-30, 5, -32], [56, 0, -54], [-56, 0, 50], [30, 5, 32], [0, 0, -54]];
    return {
      bound: B - 1, spawn: { x: 0, z: 54, yaw: 0 },
      genPos: { x: -54, z: -54 },
      clueSpots: [{ x: -30, y: 5, z: 32 }, { x: 54, y: 0, z: 0 }, { x: 30, y: 5, z: -32 }, { x: -20, y: 0, z: -50 }],
      radarRects: radarRects.slice(), zipMeshes: [],
      droneSpots: [[0, 0], [-30, 0], [30, 0], [0, -40], [0, 40], [-40, -40], [40, 40], [40, -20]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 0 }, underground: true,
      npcSpots: [{ x: -8, z: 50 }, { x: 10, z: 44 }],
      gangLines: [[-54, -20, -54, 20], [54, -20, 54, 20], [-20, -45, 20, -45], [-20, 45, 20, 45], [-8, -8, 8, -8]],
      sky: { bg: 0x050507, fog: 0x0c0c10, density: 0.016 },
      mission2: { kind: 'smyg', name: 'Smyg genom tryckeriet', icon: '🕵️', start: { x: 0, z: 46 }, photos, strikes: 3,
        robots: [ [[-40, 10], [-10, 10], [-10, 24], [-40, 24]], [[10, -10], [40, -10], [40, -24], [10, -24]], [[-52, -46], [-20, -46], [-20, -22], [-52, -22]], [[20, 46], [52, 46], [52, 20], [20, 20]] ],
        intro: 'J. Jonah Jamesons foton är stulna och gömda i tryckeriet. Hämta alla 5 utan att hamna i vaktrobotarnas ljuskäglor. Tips: uppe på tryckpressarna syns du inte!' }
    };
  };
})();

/* Säsong 3 – unika banor: Wall Street (guldvalvet under jord), Queens (villakvarter), Coney Island (nöjesfält och strand),
   Oscorp (reaktorhallen djupt under tornet). */
(function () {
  'use strict';
  const W = window.SPIDER_WORLDS = window.SPIDER_WORLDS || {};
  const hall = (k, B, H, floorC, wallC, ceilC) => {
    const { T, box, plane, solid } = k;
    plane(2 * B + 4, 2 * B + 4, new T.MeshStandardMaterial({ color: floorC, roughness: 0.6, metalness: 0.2 }), 0, 0, 0);
    const ceil = new T.Mesh(new T.PlaneGeometry(2 * B + 4, 2 * B + 4), new T.MeshStandardMaterial({ color: ceilC, side: T.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; k.G.add(ceil);
    const wm = new T.MeshStandardMaterial({ color: wallC, roughness: 0.8 });
    [[0, -B - 1, 2 * B + 4, 2], [0, B + 1, 2 * B + 4, 2], [-B - 1, 0, 2, 2 * B + 4], [B + 1, 0, 2, 2 * B + 4]].forEach(([x, z, w, d]) => { box(w, H, d, wm, x, H / 2, z); solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 80); });
  };

  // =================================================================
  // WALL STREET – Guldvalvet under Börsen: rader av bankfack, guldtackor och ett runt valvdörr
  // =================================================================
  W.d9_wallstreet = function (k) {
    const { T, box, plane, solid, billboard, M, radarRects } = k;
    const B = 56, H = 12;
    hall(k, B, H, 0x1c2b22, 0x14231a, 0x0b1510);
    const steel = new T.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.35 }), gold = new T.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.25, emissive: 0x854d0e, emissiveIntensity: 0.4 });
    const lines = new T.MeshBasicMaterial({ color: 0x334155 });
    // Bankfacksrader (4,5 m höga – för höga att hoppa över, man springer runt)
    const rows = [];
    [20, 30, 40, 50].forEach((z, i) => [1, -1].forEach((sz) => [1, -1].forEach((sx) => {
      const gapAtInner = (i + (sx > 0 ? 0 : 1)) % 2 === 0;
      const x0 = gapAtInner ? 26 : 20, x1 = gapAtInner ? 52 : 46;
      const xa = sx * x0, xb = sx * x1, zz = sz * z;
      box(Math.abs(xb - xa), 4.5, 2, steel, (xa + xb) / 2, 2.25, zz); solid(Math.min(xa, xb), Math.max(xa, xb), zz - 1, zz + 1, 4.5); radarRects.push([Math.min(xa, xb), Math.max(xa, xb), zz - 1, zz + 1]);
      for (let x = Math.min(xa, xb) + 1; x < Math.max(xa, xb); x += 2) { box(0.08, 4.3, 2.05, lines, x, 2.25, zz); }
      box(Math.abs(xb - xa), 0.08, 2.05, lines, (xa + xb) / 2, 1.5, zz); box(Math.abs(xb - xa), 0.08, 2.05, lines, (xa + xb) / 2, 3, zz);
      rows.push(zz);
    })));
    // Guldtackor i staplar runt arenan
    [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(([x, z]) => { for (let l = 0; l < 3; l++) for (let a = 0; a < 3 - l; a++) box(1.6, 0.5, 0.8, gold, x - 0.9 + a * 1.8 + l * 0.9, 0.25 + l * 0.5, z); solid(x - 2.6, x + 2.6, z - 0.5, z + 0.5, 1.5); });
    // Valvdörren (start) och kurstavlor
    const door = new T.Mesh(new T.CylinderGeometry(6, 6, 1.2, 32), steel); door.rotation.x = Math.PI / 2; door.position.set(0, 6, B - 0.4); k.G.add(door);
    for (let a = 0; a < 6; a++) { const sp = box(0.4, 9, 0.3, new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9 }), 0, 6, B - 1.1); sp.rotation.z = a * Math.PI / 6; }
    billboard(0, 10.5, B - 0.6, Math.PI, 18, 1.8, 'GULDVALVET – BÖRSEN', '#052e16', '#fde68a');
    billboard(-B + 0.3, 8, 0, Math.PI / 2, 24, 2.6, 'DOC OCK ▼ −12,5 %   GULD ▲ +4,5 %', '#052e16', '#86efac');
    billboard(B - 0.3, 8, 0, -Math.PI / 2, 24, 2.6, 'OSCORP ▲ +3,75 %   BUGLE ▼ −0,25 %', '#1e1b4b', '#a5b4fc');
    const glowM = new T.MeshBasicMaterial({ color: 0xbbf7d0 });
    for (let x = -40; x <= 40; x += 20) for (let z = -45; z <= 45; z += 15) box(2.5, 0.25, 0.6, glowM, x, H - 0.3, z);
    // Mynt i gångarna mellan raderna
    const coins = [];
    [-25, -35, -45, 25, 35, 45].forEach((z) => [-44, -32, 32, 44].forEach((x) => coins.push([x, z])));
    [[-6, -30], [6, 30], [-6, 40], [6, -44], [-30, 0], [30, 0], [-45, 8], [45, -8]].forEach((c) => coins.push(c));
    return {
      bound: B - 1, spawn: { x: 0, z: 50, yaw: 0 },
      genPos: { x: -50, z: -8 },
      clueSpots: [{ x: -38, y: 0, z: 25 }, { x: 38, y: 0, z: -35 }, { x: 12, y: 1.5, z: 12 }, { x: 50, y: 0, z: 10 }],
      radarRects: radarRects.slice(), zipMeshes: [],
      droneSpots: [[0, 0], [-30, 25], [30, -25], [0, -45], [0, 40], [-45, -45], [45, 45], [40, 0]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 0 }, underground: true,
      npcSpots: [{ x: -8, z: 46 }, { x: 8, z: 36 }],
      gangLines: [[-6, 22, -6, 48], [6, -48, 6, -22], [-50, -6, -22, -6], [22, 6, 50, 6], [-10, -8, 10, -8]],
      sky: { bg: 0x04120a, fog: 0x0a2414, density: 0.014 },
      mission2: { kind: 'guldrush', name: 'Guldrushen', icon: '🪙', start: { x: 0, z: 44 }, coins, need: 11, rivalWin: 10, rivals: [[-40, -54], [0, -54], [40, -54]],
        intro: 'Börshajens robotar tömmer valvet! Plocka fler guldmynt än de – du behöver 11 av 32. Skjut en robot så står den still en stund.' }
    };
  };

  // =================================================================
  // QUEENS – villakvarter med trädgårdar, staket och Peters hus. Globparken i mitten.
  // =================================================================
  W.d10_queens = function (k) {
    const { T, box, plane, solid, tree, billboard, addCars, loopPath, M, radarRects } = k;
    const B = 80;
    plane(2 * B + 40, 2 * B + 40, M.grass, 0, 0, 0);
    [-30, 30].forEach((c) => { plane(10, 2 * B + 20, M.asphalt, c, 0.02, 0); plane(2 * B + 20, 10, M.asphalt, 0, 0.02, c); for (let t = -B; t < B; t += 6) { plane(0.3, 2.4, M.line, c, 0.04, t); plane(2.4, 0.3, M.line, t, 0.04, c); } });
    const walk = new T.MeshStandardMaterial({ color: 0xa8a29e, roughness: 1 });
    // Husen
    const wallsC = [0xfef3c7, 0xbfdbfe, 0xfecaca, 0xd9f99d, 0xe9d5ff, 0xfed7aa], roofsC = [0x7f1d1d, 0x1e3a8a, 0x3f3f46, 0x14532d];
    const fence = new T.MeshStandardMaterial({ color: 0xf8fafc });
    const houses = []; let hi = 0;
    for (let x = -70; x <= 70; x += 14) for (let z = -70; z <= 70; z += 14) {
      if (Math.abs(Math.abs(x) - 30) < 9 || Math.abs(Math.abs(z) - 30) < 9) continue;
      if (Math.abs(x) < 24 && Math.abs(z) < 24) continue;
      const wc = wallsC[hi % 6], rc = roofsC[(hi * 3) % 4]; hi++;
      box(8, 4.5, 7, new T.MeshStandardMaterial({ color: wc, roughness: 0.9 }), x, 2.25, z); solid(x - 4, x + 4, z - 3.5, z + 3.5, 4.5); radarRects.push([x - 4, x + 4, z - 3.5, z + 3.5]);
      const roof = new T.Mesh(new T.ConeGeometry(6.2, 3, 4), new T.MeshStandardMaterial({ color: rc, roughness: 0.9 })); roof.position.set(x, 6, z); roof.rotation.y = Math.PI / 4; k.G.add(roof);
      box(1.4, 2.4, 0.2, new T.MeshStandardMaterial({ color: 0x78350f }), x, 1.2, z + 3.55);
      box(1.4, 1.2, 0.15, new T.MeshBasicMaterial({ color: 0xfde68a }), x - 2.4, 2.6, z + 3.55); box(1.4, 1.2, 0.15, new T.MeshBasicMaterial({ color: 0xfde68a }), x + 2.4, 2.6, z + 3.55);
      plane(1.4, 3, walk, x, 0.03, z + 5);
      // Staket runt baksidan
      box(12, 1, 0.15, fence, x, 0.5, z - 6.4); box(0.15, 1, 3, fence, x - 6, 0.5, z - 4.9); box(0.15, 1, 3, fence, x + 6, 0.5, z - 4.9);
      houses.push([x, z]);
    }
    for (let i = 0; i < houses.length; i += 3) { const [x, z] = houses[i]; tree(x + 6, z + 5); }
    billboard(-70 + 4.1, 3.6, -42, Math.PI / 2, 6, 1.1, 'MAY & PETER', '#7c2d12', '#fed7aa');
    // Globparken med Unisfären
    const park = new T.MeshStandardMaterial({ color: 0x15803d, roughness: 1 }); plane(46, 46, park, 0, 0.01, 0);
    const pool = new T.Mesh(new T.CylinderGeometry(9, 9, 0.3, 40), M.water); pool.position.set(0, 0.15, -12); k.G.add(pool);
    const g = new T.Group(); g.position.set(0, 13, -12); k.G.add(g);
    g.add(new T.Mesh(new T.SphereGeometry(7, 18, 12), new T.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true })));
    if (k.spin) k.spin(g, 'y', 0.12);
    [0, 1, 2].forEach((i) => { const r = new T.Mesh(new T.TorusGeometry(8.5 + i, 0.15, 6, 48), M.glow); r.rotation.set(Math.PI / 2 + i * 0.5, i * 0.9, 0); g.add(r); });
    const ped = new T.Mesh(new T.CylinderGeometry(1, 2.4, 6, 12), M.metal); ped.position.set(0, 3, -12); k.G.add(ped); solid(-1.5, 1.5, -13.5, -10.5, 6);
    [[-18, 18], [18, 18], [-18, -18], [18, -18], [-20, 0], [20, 0]].forEach(([x, z]) => tree(x, z));
    billboard(0, 3.5, 22.8, 0, 10, 1.6, 'GLOBPARKEN', '#14532d', '#bbf7d0');
    addCars(loopPath([[-33.5, -33.5], [-33.5, 33.5], [33.5, 33.5], [33.5, -33.5]]), 4, [0xef4444, 0x2563eb, 0xe2e8f0, 0x16a34a], 9);
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 20), M.barrier); w.position.set(x, 10, z); w.rotation.y = ry; k.G.add(w); });
    const pick = [0, 7, 13, 20, 27, 34, 41, 48].map((i) => houses[i % houses.length]);
    const bots = pick.map(([x, z]) => [x + (x > 0 ? 2 : -2), z - 5.2]);
    return {
      bound: B, spawn: { x: 30, z: 62, yaw: 0 },
      genPos: { x: -45, z: 30 },
      clueSpots: [{ x: 45, y: 0, z: 30 }, { x: -30, y: 0, z: -50 }, { x: 60, y: 0, z: -30 }, { x: -12, y: 0, z: 14 }],
      radarRects: radarRects.slice(), zipMeshes: [],
      droneSpots: [[0, 8], [-30, -30], [30, 30], [30, -30], [-30, 30], [0, -50], [0, 50], [-50, 0]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 6 },
      npcSpots: [{ x: -8, z: 50 }, { x: 10, z: 36 }],
      gangLines: [[-30, -60, -30, 60], [30, -60, 30, 60], [-60, 30, 60, 30], [-60, -30, 60, -30], [-10, 16, 10, 16]],
      sky: { bg: 0x7dd3fc, fog: 0xbae6fd, density: 0.005 },
      mission2: { kind: 'spana', name: 'Spionjakten', icon: '📡', start: { x: 0, z: 26 }, bots: bots.slice(0, 6), time: 200,
        intro: 'Doc Ock har gömt 6 spionrobotar i trädgårdarna. Signalmätaren visar hur nära du är – ju fler staplar, desto varmare. Gå fram till roboten för att fånga den.' }
    };
  };

  // =================================================================
  // CONEY ISLAND – nöjesfält, strandpromenad, sand och hav. Berg-och-dalbanan går runt hela parken.
  // =================================================================
  W.level5 = function (k) {
    const { T, box, plane, solid, billboard, lamp, M, radarRects } = k;
    const B = 80;
    const sand = new T.MeshStandardMaterial({ color: 0xe7c98a, roughness: 1 }), plank = new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
    plane(2 * B + 40, 110, new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }), 0, 0, -45);
    plane(2 * B + 40, 60, sand, 0, 0.01, 40);
    const sea = new T.Mesh(new T.PlaneGeometry(400, 200), M.water); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.5, 170); k.G.add(sea);
    plane(2 * B + 20, 6, plank, 0, 0.03, 14);
    for (let x = -76; x <= 76; x += 19) lamp(x, 11, M);
    // Pariserhjulet
    const holder = new T.Group(); holder.position.set(-44, 22, -6); holder.rotation.y = Math.PI / 2; k.G.add(holder);
    const wheel = new T.Group(); holder.add(wheel);
    wheel.add(new T.Mesh(new T.TorusGeometry(17, 0.5, 8, 40), M.glow));
    const cabC = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const sp = new T.Mesh(new T.BoxGeometry(0.3, 17, 0.3), M.metal); sp.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
      const cb = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ color: cabC[i % 4] })); cb.position.set(Math.cos(a) * 17, Math.sin(a) * 17 - 1.4, 0); wheel.add(cb); }
    if (k.spin) k.spin(wheel, 'z', 0.15);
    box(1, 22, 1, M.metal, -44, 11, -8.5); box(1, 22, 1, M.metal, -44, 11, -3.5); solid(-44.5, -43.5, -9, -3, 22);
    // Karusell
    const car = new T.Mesh(new T.CylinderGeometry(7, 7, 1, 24), new T.MeshStandardMaterial({ color: 0xbe185d })); car.position.set(40, 0.5, -30); k.G.add(car); solid(33, 47, -37, -23, 1);
    const top = new T.Mesh(new T.ConeGeometry(8, 4, 24), new T.MeshStandardMaterial({ color: 0xfbbf24 })); top.position.set(40, 7, -30); k.G.add(top);
    box(0.8, 5, 0.8, M.metal, 40, 3, -30); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(0.15, 4.5, 0.15, new T.MeshBasicMaterial({ color: 0xfde68a }), 40 + Math.cos(a) * 5.5, 3.2, -30 + Math.sin(a) * 5.5); }
    // Stånd
    const stC = [['HOT DOGS', '#b91c1c', '#fde68a'], ['GLASS', '#1d4ed8', '#e0f2fe'], ['SPELHALL', '#6d28d9', '#f5d0fe'], ['POPCORN', '#b45309', '#fef3c7']];
    stC.forEach(([t, bg, fg], i) => { const x = -60 + i * 34; box(8, 3.5, 5, new T.MeshStandardMaterial({ color: 0xf8fafc }), x, 1.75, 4); solid(x - 4, x + 4, 1.5, 6.5, 3.5); radarRects.push([x - 4, x + 4, 1.5, 6.5]); billboard(x, 4.4, 6.6, 0, 8, 1.4, t, bg, fg); });
    billboard(0, 14, -78, 0, 34, 5, 'CONEY ISLAND – LUNA PARK', '#831843', '#fbcfe8');
    // Berg-och-dalbanan (spåret används av uppdraget)
    const track = [[-62, 5, -54], [-30, 20, -66], [4, 8, -62], [34, 26, -58], [64, 10, -50], [68, 18, -12], [56, 6, 2], [18, 22, -8], [-14, 9, -22], [-30, 24, -40], [-66, 12, -30], [-72, 8, -46]];
    const curve = new T.CatmullRomCurve3(track.map(([x, y, z]) => new T.Vector3(x, y, z)), true);
    const rail = new T.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.4 });
    k.G.add(new T.Mesh(new T.TubeGeometry(curve, 300, 0.5, 6, true), rail));
    const tie = new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    for (let i = 0; i < 70; i++) { const p = curve.getPointAt(i / 70); box(0.4, p.y, 0.4, tie, p.x, p.y / 2, p.z); }
    // Stationen
    box(8, 4.6, 6, new T.MeshStandardMaterial({ color: 0x9d174d }), -62, 2.3, -60); solid(-66, -58, -63, -57, 4.6);
    const crate = new T.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    box(2, 2.4, 2.4, crate, -57, 1.2, -60); solid(-58, -56, -61.2, -58.8, 2.4); box(2, 1.2, 2.4, crate, -55, 0.6, -60); solid(-56, -54, -61.2, -58.8, 1.2);
    billboard(-62, 6.5, -56.9, 0, 8, 1.5, 'CYKLONEN', '#831843', '#fde68a');
    [[0, -B - 2, 0], [0, B + 2, 0], [-B - 2, 0, Math.PI / 2], [B + 2, 0, Math.PI / 2]].forEach(([x, z, ry]) => { const w = new T.Mesh(new T.PlaneGeometry(2 * B + 8, 30), M.barrier); w.position.set(x, 15, z); w.rotation.y = ry; k.G.add(w); });
    const safe = [[-B, B, -B, 68]];
    const targets = [];
    for (let i = 0; i < 16; i++) { const u = (i + 0.6) / 16.5, p = curve.getPointAt(u), tg = curve.getTangentAt(u), side = i % 2 ? 1 : -1; targets.push([p.x + tg.z * side * 7, p.y + 2 + (i % 3) * 1.5, p.z - tg.x * side * 7]); }
    return {
      bound: B, spawn: { x: 0, z: 18, yaw: 0 },
      genPos: { x: 60, z: -66 },
      clueSpots: [{ x: -62, y: 4.6, z: -60 }, { x: 40, y: 1, z: -30 }, { x: -60, y: 0, z: 40 }, { x: 60, y: 0, z: 50 }],
      radarRects: radarRects.slice(), zipMeshes: k.zipMeshes.slice(),
      droneSpots: [[0, 40], [-40, 40], [40, 40], [0, -30], [-20, -50], [20, -40], [60, 0], [-60, 0]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: 46 }, healOff: 4,
      npcSpots: [{ x: -10, z: 20 }, { x: 14, z: 22 }],
      gangLines: [[-70, 14, -40, 14], [40, 14, 70, 14], [-20, -40, 20, -40], [-60, 50, -30, 50], [30, 50, 60, 50]],
      sky: { bg: 0xfb923c, fog: 0xfdba74, density: 0.0045 },
      safe, resetMsg: '🌊 Plask! Havet är för kallt – tillbaka till stranden.',
      mission2: { kind: 'berg', name: 'Berg-och-dalbanan', icon: '🎢', start: { x: -62, z: -52 }, track, time: 48, targets, need: 10,
        intro: 'Åk Cyklonen och skjut ner Doc Ocks ballongrobotar längs spåret! Du åker automatiskt – sikta och skjut. Träffa minst 10 av 16.' }
    };
  };

  // =================================================================
  // OSCORP – reaktorhallen djupt under tornet: en glödande kärna, rör och tankar. Sista striden.
  // =================================================================
  W.level6 = function (k) {
    const { T, box, plane, solid, billboard, M, radarRects } = k;
    const R = 52, H = 22;
    plane(2 * R + 10, 2 * R + 10, new T.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 }), 0, 0, 0);
    const ceil = new T.Mesh(new T.CircleGeometry(R + 4, 48), new T.MeshStandardMaterial({ color: 0x020617, side: T.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; k.G.add(ceil);
    const wm = new T.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.6 });
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, x = Math.cos(a) * (R + 1), z = Math.sin(a) * (R + 1); const w = box(11, H, 2, wm, x, H / 2, z); w.rotation.y = -a + Math.PI / 2; solid(x - 3.5, x + 3.5, z - 3.5, z + 3.5, 80); }
    // Glödringar på golvet
    const glow = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.6, side: T.DoubleSide });
    [10, 22, 36].forEach((r) => { const m = new T.Mesh(new T.RingGeometry(r - 0.2, r, 64), glow); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; k.G.add(m); });
    // Reaktorkärnan
    const core = new T.Mesh(new T.CylinderGeometry(3.5, 3.5, H, 24), new T.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 })); core.position.y = H / 2; k.G.add(core); solid(-3.2, 3.2, -3.2, 3.2, 80);
    radarRects.push([-3.5, 3.5, -3.5, 3.5]);
    [2, 7, 12, 17].forEach((y) => { const r = new T.Mesh(new T.TorusGeometry(4.3, 0.35, 8, 32), new T.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 })); r.rotation.x = Math.PI / 2; r.position.y = y; k.G.add(r); });
    // Tankar och rör längs väggen
    const tank = new T.MeshStandardMaterial({ color: 0x14532d, metalness: 0.6, roughness: 0.4, emissive: 0x052e16 });
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.4) continue; const x = Math.cos(a) * 45, z = Math.sin(a) * 45;
      const t = new T.Mesh(new T.CylinderGeometry(3, 3, 9, 16), tank); t.position.set(x, 4.5, z); k.G.add(t); solid(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 9); radarRects.push([x - 3, x + 3, z - 3, z + 3]);
      const p = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 40, 8), M.metal); p.rotation.z = Math.PI / 2; p.rotation.y = -a; p.position.set(Math.cos(a) * 24, 18, Math.sin(a) * 24); k.G.add(p); }
    billboard(0, 15, -R + 0.5, 0, 22, 3.2, 'OSCORP – REAKTOR 1', '#022c22', '#5eead4');
    billboard(0, 9, R - 0.5, Math.PI, 16, 2.4, '⬆ HISS – OSCORP TOWER', '#0f172a', '#67e8f9');
    const pads = [{ name: 'röd', color: 0xef4444, x: -22, z: -22 }, { name: 'blå', color: 0x3b82f6, x: 22, z: -22 }, { name: 'grön', color: 0x22c55e, x: 22, z: 22 }, { name: 'gul', color: 0xfacc15, x: -22, z: 22 }];
    return {
      bound: R - 2, spawn: { x: 0, z: 44, yaw: 0 },
      genPos: { x: -36, z: 12 },
      clueSpots: [{ x: 36, y: 0, z: 12 }, { x: 0, y: 0, z: -40 }, { x: -30, y: 0, z: -30 }, { x: 30, y: 0, z: -30 }],
      radarRects: radarRects.slice(), zipMeshes: [],
      droneSpots: [[0, 20], [20, 0], [-20, 0], [0, -20], [30, 30], [-30, -30], [30, -30], [-30, 30]],
      noChase: true, noLab: true, bossCenter: { x: 0, z: -26 }, healOff: -8, underground: true,
      npcSpots: [{ x: -8, z: 40 }, { x: 10, z: 38 }],
      gangLines: [[-30, 30, -10, 40], [10, 40, 30, 30], [-40, -10, -40, 10], [40, -10, 40, 10], [-10, -40, 10, -40]],
      sky: { bg: 0x020617, fog: 0x0b1023, density: 0.012 },
      mission2: { kind: 'reaktor', name: 'Stäng av reaktorn', icon: '☢️', start: { x: 0, z: 34 }, pads, rounds: [3, 4, 5], maxMiss: 3,
        intro: 'Reaktorn måste stängas av med rätt kod! Titta när plattorna lyser – spring sedan till plattorna i samma ordning. Tre rundor: 3, 4 och 5 steg.' }
    };
  };
})();
