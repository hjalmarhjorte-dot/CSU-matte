/* Operation Rädda Spider-Man – kopplingen mellan spelets delmoment och kursplanen.
   Lgr22, matematik, centralt innehåll i årskurs 4–6 (punkterna förkortade).
   Inför hösten 2028 läggs en ny fil, t.ex. kursplan-2028.js, till med samma format. Lärarvyn låter
   läraren välja vilken kursplan som gäller. Spelets matte påverkas inte av bytet. */
(function () {
  'use strict';
  const K = window.SPIDER_KURSPLANER = window.SPIDER_KURSPLANER || {};
  K.lgr22 = {
    id: 'lgr22',
    name: 'Lgr22 (åk 4–6)',
    areas: [
      { name: 'Taluppfattning och tals användning', points: [
        { id: 'T1', text: 'Rationella tal, även negativa: egenskaper och hur de kan delas upp', skills: ['tal_negativa', 'tal_talsorter', 'tal_storleksordna', 'tal_tallinje_gradering', 'tal_negativa_vardag', 'tal_udda_jamna_delbarhet', 'br_del_helhet', 'br_del_antal', 'br_jamfora', 'br_likvardiga', 'br_tallinje', 'br_blandad'] },
        { id: 'T2', text: 'Positionssystemet för decimaltal; binära och historiska talsystem', skills: ['dec_tiondelar', 'dec_storleksordna', 'dec_gange10', 'tal_decimal_add', 'tal_binara', 'tal_romerska', 'tal_egyptiska'] },
        { id: 'T3', text: 'Tal i bråk- och decimalform i vardagliga situationer', skills: ['tal_brak_procent', 'dec_vaxel', 'dec_prefix'] },
        { id: 'T4', text: 'Beräkningsmetoder: huvudräkning, skriftliga metoder, överslag och digitala verktyg', skills: ['as_talkompisar', 'as_huvud_add', 'as_huvud_sub', 'as_skriftlig_add', 'as_skriftlig_sub', 'as_textuppgifter', 'md_tabeller', 'md_division', 'md_huvud', 'md_skriftlig_mult', 'md_kort_division', 'md_text', 'dec_mult', 'dec_fyra', 'tal_prio', 'br_add_sub'] },
        { id: 'T5', text: 'Rimlighetsbedömning vid uppskattningar och beräkningar', skills: ['as_overslag', 'as_rimlighet', 'as_uppskatta', 'tal_avrunda', 'dec_avrunda', 'ps_rimlighet'] }
      ] },
      { name: 'Algebra', points: [
        { id: 'A1', text: 'Obekanta tal och hur de kan betecknas med symboler', skills: ['alg_okant', 'alg_expr_substitute'] },
        { id: 'A2', text: 'Enkla algebraiska uttryck och ekvationer i elevnära situationer', skills: ['alg_uttryck_text', 'alg_ekv_text', 'alg_olikheter'] },
        { id: 'A3', text: 'Metoder för enkel ekvationslösning', skills: ['alg_eq_balance', 'alg_baklanges', 'alg_tvasteg', 'alg_prova'] },
        { id: 'A4', text: 'Mönster i talföljder och geometriska mönster', skills: ['alg_patterns', 'alg_regel', 'alg_tal_n', 'alg_figurmonster'] },
        { id: 'A5', text: 'Algoritmer och programmering i visuella miljöer', skills: ['prog_loops_grid', 'prog_villkor', 'prog_variabler', 'prog_felsok', 'prog_algoritm'] }
      ] },
      { name: 'Geometri', points: [
        { id: 'G1', text: 'Geometriska objekt och deras egenskaper', skills: ['geo_linjer', 'geo_parallell', 'geo_vinklar', 'geo_manghorningar', 'geo_fyrhorningar', 'geo_trianglar', 'geo_vinkelsumma', 'geo_cirkel', 'geo_kroppar', 'geo_kropp_egenskaper', 'geo_utvikt'] },
        { id: 'G2', text: 'Konstruktion av geometriska objekt; skala vid förminskning och förstoring', skills: ['geo_gradskiva', 'geo_skala', 'geo_forstoring'] },
        { id: 'G3', text: 'Symmetri i vardagen, konst och natur', skills: ['geo_symmetri', 'geo_spegla'] },
        { id: 'G4', text: 'Metoder för att bestämma omkrets och area', skills: ['geo_omkrets', 'geo_rekt_area', 'geo_triangel_area', 'geo_parallellogram', 'geo_sammansatt', 'geo_rutor', 'geo_area_omkrets'] },
        { id: 'G5', text: 'Mätning av längd, area, massa, volym, tid och vinkel; äldre mått', skills: ['mt_langd', 'mt_massa', 'mt_volym', 'mt_rimlig_enhet', 'mt_ratblock', 'mt_klockan', 'mt_tidsskillnad', 'mt_tidsenheter', 'mt_tidtabell', 'mt_aldre', 'geo_enheter', 'geo_areaenheter'] }
      ] },
      { name: 'Sannolikhet och statistik', points: [
        { id: 'S1', text: 'Sannolikhet, chans och risk; jämföra slumpförsök', skills: ['prob_basic', 'prob_skala', 'prob_jamfora', 'prob_forvantat', 'prob_simulera', 'prob_risk'] },
        { id: 'S2', text: 'Enkel kombinatorik', skills: ['comb_counting', 'comb_systematisk'] },
        { id: 'S3', text: 'Tabeller och diagram: läsa, tolka och rita', skills: ['stat_diagram_read', 'stat_frekvens', 'stat_cirkeldiagram', 'stat_valja_diagram', 'stat_vilseledande', 'stat_rita'] },
        { id: 'S4', text: 'Lägesmåtten medelvärde, median och typvärde', skills: ['stat_central_tendency', 'stat_variationsbredd'] }
      ] },
      { name: 'Samband och förändring', points: [
        { id: 'R1', text: 'Proportionalitet och procent', skills: ['rel_proportion', 'rel_vardetabell', 'rel_prop_eller_inte', 'rel_jamforpris', 'rel_recept', 'rel_fart', 'pct_hur_manga', 'pct_rabatt_okning', 'pct_erbjudande', 'rel_percent'] },
        { id: 'R2', text: 'Grafer för proportionella samband', skills: ['rel_line_graph', 'rel_graf_tabell'] },
        { id: 'R3', text: 'Koordinatsystem och gradering av axlar', skills: ['rel_coordinates', 'rel_gradering', 'rel_forflyttning'] }
      ] },
      { name: 'Problemlösning', points: [
        { id: 'P1', text: 'Strategier för problemlösning i elevnära situationer', skills: ['ps_money_percent', 'ps_area_cost', 'ps_time_distance', 'ps_extra_info', 'ps_rita_bild', 'ps_gissa_prova', 'ps_tabell', 'ps_monster', 'ps_flersteg'] },
        { id: 'P2', text: 'Formulering av matematiska frågeställningar', skills: ['ps_vilken_fraga', 'ps_saknas_info', 'ps_egen_fraga'] }
      ] }
    ]
  };
  // Märk varje delmoment med område och punkter i den kursplan som gäller (styrs av lärarvyn)
  window.SPIDER_APPLY_KURSPLAN = function (id) {
    const kp = K[id] || K.lgr22, all = [];
    (window.SPIDER_LEVELS || []).forEach((l) => (l.skills || []).forEach((s) => all.push(s)));
    all.forEach((s) => { s.lgr = []; });
    kp.areas.forEach((a) => a.points.forEach((p) => p.skills.forEach((sid) => {
      const s = all.find((x) => x.skillId === sid);
      if (s) { if (!s.lgr.length) s.lgrCategory = a.name; s.lgr.push(p.id); }
    })));
    return kp;
  };
  window.SPIDER_APPLY_KURSPLAN('lgr22');
})();
