/* Begreppskort för Säsong 3 (Wall Street, Queens, Coney Island, Oscorp). Laddas efter begrepp.js. */
(function () {
  'use strict';
  const B = window.SPIDER_BEGREPP = window.SPIDER_BEGREPP || [];
  const add = (ord, ids) => { const c = B.find((x) => x.ord === ord); if (c) ids.forEach((id) => { if (!c.skills.includes(id)) c.skills.push(id); }); };
  add('Decimaltal', ['dec_tiondelar', 'dec_storleksordna', 'dec_gange10', 'dec_mult']);
  add('Tiondel', ['dec_tiondelar', 'dec_storleksordna']);
  add('Hundradel', ['dec_tiondelar', 'dec_storleksordna']);
  add('Positionssystemet', ['dec_tiondelar', 'dec_gange10']);
  add('Avrundning', ['dec_avrunda']);
  add('Procent (%)', ['pct_hur_manga', 'pct_rabatt_okning', 'pct_erbjudande']);
  add('Rabatt', ['pct_rabatt_okning', 'pct_erbjudande']);
  add('Area', ['geo_parallellogram', 'geo_sammansatt', 'geo_rutor', 'geo_area_omkrets']);
  add('Omkrets', ['geo_omkrets', 'geo_area_omkrets']);
  add('Bas och höjd', ['geo_parallellogram']);
  add('Månghörning', ['geo_omkrets']);
  add('Skala', ['geo_forstoring']);
  add('Koordinatsystem', ['rel_gradering', 'rel_forflyttning']);
  add('Koordinater', ['rel_gradering', 'rel_forflyttning']);
  add('Gradering', ['rel_gradering']);
  add('Proportionalitet', ['rel_vardetabell', 'rel_prop_eller_inte', 'rel_recept']);
  add('Fart (hastighet)', ['rel_fart']);
  add('Rimligt svar', ['ps_rimlighet']);
  add('Överslag', ['ps_rimlighet']);
  add('Lösningsplan', ['ps_flersteg', 'ps_saknas_info', 'ps_vilken_fraga']);
  add('Överflödig information', ['ps_saknas_info']);
  B.push(
    { id: 'tusendel', ord: 'Tusendel', ikon: '🔬', skills: ['dec_tiondelar'], forklaring: 'Den tredje siffran efter kommat. En tusendel är en hel delad i 1000 lika stora delar.', exempel: '0,007 = 7 tusendelar.', bild: ['positionstavla', { rows: ['2.437'] }] },
    { id: 'vaxel_pengar', ord: 'Växel', ikon: '💵', skills: ['dec_vaxel'], forklaring: 'Pengarna man får tillbaka när man betalar med mer än det kostar.', exempel: '50 kr − 23,90 kr = 26,10 kr i växel.', bild: ['stapelmodell', { parts: [{ value: 24, label: '23,90 kr' }, { value: 26, label: '?' }], totalLabel: '50 kr' }] },
    { id: 'prisokning', ord: 'Prisökning', ikon: '📈', skills: ['pct_rabatt_okning'], forklaring: 'När priset höjs. Räkna ut ökningen och lägg till den.', exempel: '200 kr + 10 % = 200 + 20 = 220 kr.', bild: ['stapelmodell', { parts: [{ value: 100, label: '100 %' }, { value: 10, label: '+10 %' }], totalLabel: '110 %' }] },
    { id: 'parallellogram', ord: 'Parallellogram', ikon: '▱', skills: ['geo_parallellogram'], forklaring: 'En fyrhörning där motstående sidor är parallella. Area = bas · höjd.', exempel: 'Bas 8 m, höjd 5 m → 40 m².', bild: null },
    { id: 'areaenhet', ord: 'Areaenhet', ikon: '🟦', skills: ['geo_areaenheter', 'geo_area_omkrets'], forklaring: 'Enheter för area: m², dm², cm². Steget mellan dem är 100.', exempel: '1 m² = 100 dm² = 10 000 cm².', bild: ['rutnat', { w: 10, h: 10, caption: '1 dm² = 100 cm²' }] },
    { id: 'forstoring', ord: 'Förstoring och förminskning', ikon: '🔍', skills: ['geo_forstoring', 'geo_skala'], forklaring: 'Skala 3:1 är en förstoring (3 gånger större). Skala 1:3 är en förminskning (3 gånger mindre).', exempel: 'Myra 4 mm i skala 5:1 → 20 mm på bilden.', bild: null },
    { id: 'jamforpris', ord: 'Jämförpris', ikon: '⚖️', skills: ['rel_jamforpris'], forklaring: 'Priset för 1 kg eller 1 liter. Gör det lätt att jämföra förpackningar.', exempel: '2 kg för 90 kr → 45 kr/kg.', bild: null },
    { id: 'vardetabell', ord: 'Värdetabell', ikon: '📋', skills: ['rel_vardetabell', 'rel_prop_eller_inte'], forklaring: 'En tabell som visar hur två storheter hör ihop, t.ex. antal och pris.', exempel: '1 st = 25 kr, 2 st = 50 kr, 3 st = 75 kr.', bild: null },
    { id: 'origo', ord: 'Origo', ikon: '⊕', skills: ['rel_prop_eller_inte', 'rel_forflyttning'], forklaring: 'Punkten (0, 0) där axlarna i ett koordinatsystem möts.', exempel: 'Ett proportionellt samband går genom origo.', bild: null },
    { id: 'gissa', ord: 'Gissa och pröva', ikon: '🎯', skills: ['ps_gissa_prova'], forklaring: 'En problemlösningsstrategi: gissa, räkna, kontrollera och justera tills det stämmer.', exempel: 'Summa 15, produkt 56 → pröva 7 och 8.', bild: null },
    { id: 'stapelbild', ord: 'Rita en bild', ikon: '✏️', skills: ['ps_rita_bild'], forklaring: 'Rita staplar eller en skiss av problemet. Då syns det vad som är lika stort.', exempel: 'Dubbelt så många → 2 lika långa bitar.', bild: ['stapelmodell', { parts: [{ value: 1, label: 'A' }, { value: 1, label: 'B' }, { value: 1, label: 'B' }], equal: true, totalLabel: '36' }] },
    { id: 'monster_ps', ord: 'Leta mönster', ikon: '🧩', skills: ['ps_monster', 'ps_tabell'], forklaring: 'Se hur mycket det ökar för varje steg. Då kan man räkna ut långt fram utan att rita allt.', exempel: '4, 6, 8 … ökar med 2 → 2 · n + 2.', bild: null }
  );
})();
