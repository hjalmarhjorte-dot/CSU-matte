/* Operation Rädda Spider-Man – kampanjens ordning och texter (laddas efter alla distriktsmoduler).
   Planen har 12 distrikt. Distrikt som saknar innehåll ännu finns inte med. */
(function () {
  'use strict';
  const L = window.SPIDER_LEVELS || [];
  const set = (id, o) => { const l = L.find((x) => x.id === id); if (l) Object.assign(l, o); };
  set('level1', { order: 1,
    storyIntro: 'Doctor Octopus första generator ligger mitt på Times Square. Skanna Peters kvarglömda anteckningar i området och knäck generatorns sifferkoder!',
    storyOutro: 'Snyggt jobbat! Times Squares energigenerator är nere och den första skölden runt Spider-Mans bur i Oscorp Tower har slocknat. Nu låses Midtown upp!' });
  set('level3', { order: 4,
    storyOutro: 'Vågen står i balans, koden är knäckt och drönaren landade exakt på rätt ruta! Generatorn under Central Park tystnar. Spåret leder vidare upp bland skyskraporna …' });
  set('level2', { order: 6, districtName: 'Empire State', lgrTopic: 'Geometri, mätning & skala',
    storyIntro: 'Nästa generator sitter gömd bland ritningarna högst upp i Empire State Building. Hitta Peters geometriska anteckningar och knäck kretsarna!',
    storyOutro: 'Grymt! Empire States generator är utslagen och ännu en sköld har fallit. Nästa spår leder till Daily Bugle.' });
  set('level4', { order: 8,
    storyOutro: 'Siffrorna stämde! Tryckpressarna stannar och Daily Bugles generator slocknar. Morgondagens förstasida: "Mattehjälte räddar Spider-Man!" Säsong 3 börjar – spåret leder till börsen på Wall Street.' });
  set('level5', { order: 11, districtName: 'Coney Island', lgrTopic: 'Proportionalitet, grafer & koordinater',
    storyIntro: 'Spåret leder ut till nöjesparken på Coney Island. Bland karuseller, berg-och-dalbanor och färjor gömmer sig nästa generator – men för att hitta den måste du läsa parkens koordinatkarta, räkna proportionellt och tolka grafer.',
    storyOutro: 'Koordinaterna stämde, recepten räckte och grafen avslöjade gömstället! Generatorn på Coney Island stängs av med ett sista surr. Nu återstår bara ett ställe: Oscorp Tower.' });
  // Flytta delmoment till det distrikt där planen placerar dem (sparningen bygger på skillId och påverkas inte)
  const move = (skillId, toId) => {
    const to = L.find((l) => l.id === toId), from = L.find((l) => (l.skills || []).some((s) => s.skillId === skillId));
    if (!to || !from || from === to) return;
    const i = from.skills.findIndex((s) => s.skillId === skillId);
    to.skills.push(from.skills.splice(i, 1)[0]);
  };
  move('geo_enheter', 'd7_hamnen');
  // Säsong 3: decimaltal och procent samlas på Wall Street, area och skala i Queens
  ['tal_decimal_add', 'tal_brak_procent', 'rel_percent'].forEach((id) => move(id, 'd9_wallstreet'));
  ['geo_rekt_area', 'geo_triangel_area', 'geo_skala'].forEach((id) => move(id, 'd10_queens'));
  set('level6', { order: 12, lgrTopic: 'Problemlösning – finalen' });
})();
