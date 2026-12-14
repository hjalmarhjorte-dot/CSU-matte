# Modulformat v2 (låst 2026-12-08)

En modul är en vanlig JS-fil i `nivaer/` som laddas med `<script src>` (fungerar offline och på GitHub Pages).

```js
window.SPIDER_LEVELS.push({
  id: 'level7', order: 7, districtName: '…', lgrTopic: '…', accentColor: 0x38bdf8,
  storyIntro: '…', storyOutro: '…',
  clues: [{ id, title, pos: { x, z }, text }],
  skills: [{
    skillId: 'unikt_id',            // ändras aldrig (sparningen bygger på det)
    name: '…', lgrCategory: '…',
    lgr: ['C4-6.TAL.1'],            // v2, valfritt: koppling till kursplan-lgr22.js
    handbookHtml: '<p>…</p>',       // "Lär dig"-kortet
    generate() { return {
      prompt, visualHtml, inputType: 'number'|'text'|'choice', choices, correctAnswer, unit,
      hints: [tänk, ställUpp, lösning],              // v1 – krävs
      modelStep:     SPIDER_MODELS.x({...}),          // v2 – steg 2 "Visa modellen" (hints[1] visas ovanför)
      workedExample: SPIDER_MODELS.exempel({...}),    // v2 – steg 3 "Liknande exempel" med NYA tal
      steps: [{ label, answer }],                     // v2 – steg 4 "Räkna tillsammans", sista svaret = correctAnswer
      detectMisconception(userAnswer) { return 'diagnos' | null; }
    }; }
  }]
});
```

Modeller i `modeller.js`: tallinje, positionstavla, stapelmodell, brakstapel, rutnat, areamodell, exempel.
Varje modul anropar dem via `model('namn', {...})` så att modulen fungerar även om modeller.js saknas.

Krav innan en modul räknas som klar: stresstest med 3000 uppgifter per delmoment
(inga NaN/undefined, sista delsteget = facit, felaktiga detektorer får aldrig träffa rätt svar).

## Tillägg december 2026

- `rules` – numTask/choiceTask sparar nu de kända felen på uppgiften (`[fel svar, förklaring]`). Motorn bygger
  resonemangsuppgifter ("Vem har rätt?", "Hitta felet") av dem. Skriv därför förklaringar som går att läsa
  fristående, t.ex. "Glömde dela med 3."
- `interactive` – en uppgift kan svaras i en interaktiv modell (nivaer/interaktiv.js):
  `{ type: 'tallinje' | 'rutor' | 'brak' | 'klocka' | 'gradskiva' | 'cell' | 'koordinat' | 'matglas' | 'stapel', ... }`.
  Modellen skriver elevens svar som text (t.ex. `"3:30"`, `"4,7"`, `"3/4"`) och rättas som vanligt mot `correctAnswer`.
  `generate({ noInteractive: true })` ger alltid en vanlig uppgift (används av stencilerna).
- `generate({ allowRepeat: true })` stänger av spärren mot samma uppgift två gånger i rad (används av veckans utmaning).
- Kursplanen: lägg till nya delmoment i `kursplan-lgr22.js` under rätt punkt. `lgrCategory` sätts därifrån.
