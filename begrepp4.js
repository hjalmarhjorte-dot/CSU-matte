/* Begreppskort för de kompletterande delmomenten och Spindelakademin. Laddas efter begrepp3.js. */
(function () {
  'use strict';
  const B = window.SPIDER_BEGREPP = window.SPIDER_BEGREPP || [];
  const add = (ord, ids) => { const c = B.find((x) => x.ord === ord); if (c) ids.forEach((id) => { if (!c.skills.includes(id)) c.skills.push(id); }); };
  add('Blandad form', ['br_blandad']);
  add('Talföljd och mönster', ['alg_tal_n', 'alg_figurmonster']);
  add('Ekvation', ['alg_tvasteg', 'alg_prova']);
  add('Algoritm', ['prog_algoritm']);
  add('Villkor', ['prog_algoritm']);
  add('Parallella linjer', ['geo_parallell']);
  add('Rät vinkel', ['geo_parallell']);
  add('3D-kropp', ['geo_utvikt']);
  add('Hörn, kant och sidoyta', ['geo_utvikt']);
  add('Symmetrilinje', ['geo_spegla']);
  add('Volym', ['mt_ratblock']);
  add('Tidsskillnad', ['mt_tidtabell']);
  add('Enhet', ['mt_aldre', 'dec_prefix']);
  add('Sannolikhet', ['prob_simulera', 'prob_risk']);
  add('Stapeldiagram', ['stat_rita']);
  add('Gradering', ['stat_rita']);
  add('Decimaltal', ['dec_fyra']);
  add('Överslag', ['as_uppskatta']);
  add('Proportionalitet', ['rel_graf_tabell']);
  add('Koordinater', ['rel_graf_tabell']);
  add('Lösningsplan', ['ps_egen_fraga']);
  B.push(
    { id: 'egyptiska', ord: 'Egyptiska siffror', ikon: '🏺', skills: ['tal_egyptiska'], forklaring: 'Ett talsystem utan nolla och utan positioner. Varje symbol har alltid samma värde och man lägger ihop dem.', exempel: '2 bågar (10) och 3 streck (1) = 23.', bild: null },
    { id: 'uppskatta', ord: 'Uppskatta', ikon: '🤔', skills: ['as_uppskatta'], forklaring: 'Att ta fram ett ungefärligt värde utan att mäta eller räkna exakt. Jämför med något du känner till.', exempel: 'En dörr är ungefär 2 m hög.', bild: null },
    { id: 'stracka', ord: 'Sträcka och stråle', ikon: '📏', skills: ['geo_linjer'], forklaring: 'En sträcka har två ändpunkter och kan mätas. En stråle har en ändpunkt och fortsätter åt ett håll. En linje fortsätter åt båda håll.', exempel: 'Sidan i en triangel är en sträcka.', bild: null },
    { id: 'vinkelrat', ord: 'Vinkelräta linjer', ikon: '➕', skills: ['geo_parallell'], forklaring: 'Två linjer som möts i en rät vinkel (90°).', exempel: 'Sidorna i ett hörn på ett papper är vinkelräta.', bild: ['vinkelref', { deg: 90 }] },
    { id: 'nat', ord: 'Nät (utvikt kropp)', ikon: '📦', skills: ['geo_utvikt'], forklaring: 'En 3D-kropp som klippts upp och vikts ut platt. Varje bit i nätet blir en yta på kroppen.', exempel: 'En kubs nät har 6 kvadrater.', bild: null },
    { id: 'spegling', ord: 'Spegling', ikon: '🪞', skills: ['geo_spegla'], forklaring: 'Spegelbilden ligger lika långt från spegellinjen, fast på andra sidan.', exempel: '2 rutor till vänster om linjen → 2 rutor till höger.', bild: null },
    { id: 'ratblock', ord: 'Rätblock', ikon: '🧱', skills: ['mt_ratblock', 'geo_utvikt'], forklaring: 'En 3D-kropp med sex rektangulära sidoytor, som en skokartong. Volym = längd · bredd · höjd.', exempel: '5 cm · 4 cm · 2 cm = 40 cm³.', bild: null },
    { id: 'kubikdm', ord: 'Kubikdecimeter (dm³)', ikon: '🧊', skills: ['mt_ratblock'], forklaring: 'En kub med sidan 1 dm. Den rymmer precis 1 liter.', exempel: '1 dm³ = 1 l = 1000 cm³.', bild: null },
    { id: 'tidtabell', ord: 'Tidtabell', ikon: '🕘', skills: ['mt_tidtabell'], forklaring: 'En tabell som visar när bussar, tåg eller båtar går. Varje kolumn är en tur.', exempel: 'Restid = ankomst − avgång i samma kolumn.', bild: null },
    { id: 'aldre_matt', ord: 'Äldre mått', ikon: '📜', skills: ['mt_aldre'], forklaring: 'Mått som användes före metern, ofta efter kroppen: tum, fot, aln och famn.', exempel: '1 aln = 2 fot ≈ 60 cm.', bild: null },
    { id: 'relfrekvens', ord: 'Relativ frekvens', ikon: '🎲', skills: ['prob_simulera'], forklaring: 'Hur stor andel av försöken som något hände: antal gånger / antal försök.', exempel: '12 sexor på 60 kast = 12/60 = 20 %.', bild: null },
    { id: 'risk', ord: 'Chans och risk', ikon: '⚠️', skills: ['prob_risk'], forklaring: 'Chans är sannolikheten för något bra, risk för något dåligt. Chans + risk för samma sak = 100 %.', exempel: '30 % risk för regn → 70 % chans för uppehåll.', bild: null },
    { id: 'prefix', ord: 'Prefix', ikon: '🔤', skills: ['dec_prefix', 'geo_enheter'], forklaring: 'En förstavelse som visar hur stor enheten är: kilo = 1000, hekto = 100, deci = 1/10, centi = 1/100, milli = 1/1000.', exempel: '1 km = 1000 m. 1 mm = 0,001 m.', bild: null },
    { id: 'tal_n', ord: 'Tal nummer n', ikon: '🔢', skills: ['alg_tal_n', 'alg_figurmonster'], forklaring: 'En regel som ger vilket tal som helst i en talföljd utan att man räknar alla tal före.', exempel: '5, 8, 11 … → tal nummer n = 3 · n + 2.', bild: null },
    { id: 'prova', ord: 'Pröva lösningen', ikon: '✔️', skills: ['alg_prova', 'alg_tvasteg'], forklaring: 'Sätt in svaret i stället för x. Blir båda sidor lika stämmer lösningen.', exempel: '2x + 3 = 11, x = 4: 2 · 4 + 3 = 11 ✔', bild: null }
  );
})();
