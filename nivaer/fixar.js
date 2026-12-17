/* Rättningar efter elevtester (december 2026). Laddas efter kampanj.js. */
(function () {
  'use strict';
  if (!window.SPIDER_LEVELS) return;
  const all = window.SPIDER_LEVELS.flatMap((l) => l.skills || []);
  // Romerska siffror: elever skriver siffran 1 eller lilla l i stället för bokstaven I
  const rom = all.find((s) => s.skillId === 'tal_romerska');
  if (rom) {
    const orig = rom.generate;
    rom.generate = function (opts) {
      const t = orig.call(this, opts);
      const det = t.detectMisconception;
      if (/^[IVXLCDM]+$/i.test(String(t.correctAnswer))) {
        t.detectMisconception = function (u) {
          const s = String(u || '').trim();
          if (/[0-9]/.test(s) && /[ivxlcdm]/i.test(s)) return 'Romerska tal skrivs bara med bokstäver. Ettan är stora bokstaven I – inte siffran 1.';
          if (/l/.test(s) && /I/.test(String(t.correctAnswer)) && !/L/.test(String(t.correctAnswer))) return 'Ettan skrivs med stora bokstaven I. Lilla l är inte samma tecken.';
          return det ? det(u) : null;
        };
      }
      return t;
    };
  }
})();
