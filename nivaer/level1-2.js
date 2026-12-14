/* Operation Rädda Spider-Man – LEVEL 1 (Times Square) och LEVEL 2 (Midtown). Fristående modul. */
(function () {
    'use strict';
        // =====================================================================
        // 0. LEVEL REGISTRY & PLUG-IN ARCHITECTURE (Lgr22 Åk 4-6)
        // =====================================================================
        window.SPIDER_LEVELS = window.SPIDER_LEVELS || [];

        const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        // Visuella modeller från modeller.js (om filen saknas visas stödtrappan utan modell)
        const model = (fn, o) => (window.SPIDER_MODELS && window.SPIDER_MODELS[fn]) ? window.SPIDER_MODELS[fn](o) : undefined;
        const sv = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',').replace(/^-/, '−');

        // --- LEVEL 1: TIMES SQUARE (Taluppfattning & Tals användning) ---
        window.SPIDER_LEVELS.push({
            id: 'level1',
            order: 1,
            districtName: 'Times Square',
            lgrTopic: 'Taluppfattning & Tals användning',
            accentColor: 0x38bdf8,
            storyIntro: 'Doctor Octopus första generator ligger mitt på Times Square. Skanna Peters kvarglömda anteckningar i området och knäck 5 säkerhetskoder!',
            storyOutro: 'Snyggt jobbat! Times Squares energigenerator är nere. En av sex sköldar runt Spider-Mans bur i Oscorp Tower har slocknat – nu låses Midtown upp!',
            clues: [
                {
                    id: 'c1_1',
                    title: 'Peters lapp #1: Prioriteringsregeln',
                    pos: { x: -16, z: -10 },
                    text: 'Kom ihåg ordningen när du knäcker koder: 1) Parenteser först • 2) Multiplikation & division • 3) Addition & subtraktion sist!'
                },
                {
                    id: 'c1_2',
                    title: 'Peters lapp #2: Negativa tal & hissar',
                    pos: { x: 16, z: -8 },
                    text: 'I tunnelbanan under Times Square går våningarna under 0: -1, -2, -3... Om du står på -6 och åker UPP 4 våningar hamnar du på -2 (närmare noll!).'
                },
                {
                    id: 'c1_3',
                    title: 'Peters lapp #3: Bråk, decimal & procent',
                    pos: { x: -15, z: 14 },
                    text: 'Viktiga nyckeltal för att hacka panelen: 1/2 = 0,5 = 50% • 1/4 = 0,25 = 25% • 3/4 = 0,75 = 75% • 1/5 = 0,2 = 20% • 1/10 = 0,1 = 10%.'
                },
                {
                    id: 'c1_4',
                    title: 'Peters lapp #4: Romerska siffror',
                    pos: { x: 16, z: 14 },
                    text: 'Doc Ock gillar gamla koder: I = 1 • V = 5 • X = 10 • L = 50 • C = 100. Står ett mindre tecken före ett större drar man ifrån, t.ex. IV = 4 och IX = 9.'
                }
            ],
            skills: [
                {
                    skillId: 'tal_prio',
                    name: 'Prioriteringsregler',
                    lgrCategory: 'Taluppfattning',
                    handbookHtml: '<p><b>Prioriteringsregeln:</b> Räkna alltid <b>multiplikation (·)</b> och <b>division (/)</b> <i>före</i> addition (+) och subtraktion (-).</p><p class="mt-2">Exempel: <span class="text-amber-300 font-bold">4 + 3 · 5</span> = 4 + 15 = <span class="text-emerald-300 font-bold">19</span> (inte 35!).</p>',
                    generate() {
                        const a = randInt(2, 9);
                        const b = randInt(2, 8);
                        const c = randInt(2, 7);
                        const ans = a + b * c;
                        const wrongLeftToRight = (a + b) * c;
                        return {
                            prompt: `Knäck säkerhetskoden! Beräkna värdet av: ${a} + ${b} · ${c}`,
                            visualHtml: `<div class="font-math text-4xl text-amber-300 tracking-wider py-2">${a} + ${b} · ${c} = ?</div>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(ans),
                            unit: '',
                            hints: [
                                'Vilket räknesätt går alltid före addition (+)?',
                                `Räkna ut multiplikationen ${b} · ${c} först, innan du lägger till ${a}.`,
                                `Steg 1: ${b} · ${c} = ${b * c}. Steg 2: ${a} + ${b * c} = ${ans}.`
                            ],
                            modelStep: model('stapelmodell', { parts: [{ value: a, label: String(a) }, { value: Math.max(b * c, a * 1.5), label: `${b} · ${c}`, shade: true }], totalLabel: 'Hela koden = ?', caption: `${b} · ${c} är ett eget block. Räkna ut blocket först.` }),
                            workedExample: (() => { const a2 = randInt(2, 9), b2 = randInt(2, 8), c2 = randInt(2, 7); return model('exempel', { task: `${a2} + ${b2} · ${c2}`, steps: [`Hitta multiplikationen: ${b2} · ${c2}`, `${b2} · ${c2} = ${b2 * c2}`, `${a2} + ${b2 * c2} = ${a2 + b2 * c2}`], answer: a2 + b2 * c2 }); })(),
                            steps: [{ label: `${b} · ${c} =`, answer: String(b * c) }, { label: `${a} + ${b * c} =`, answer: String(ans) }],
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (n === wrongLeftToRight) return 'Räknade från vänster till höger – missade multiplikation före addition.';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'tal_negativa',
                    name: 'Negativa tal på tallinjen',
                    lgrCategory: 'Taluppfattning',
                    handbookHtml: '<p><b>Negativa tal:</b> Tänk på en termometer eller en hiss. När du <b>adderar (+)</b> går du <b>uppåt</b> (mot 0 och plus). När du <b>subtraherar (-)</b> går du <b>nedåt</b>.</p><p class="mt-2">Exempel: -8 + 5 = -3.</p>',
                    generate() {
                        const start = -randInt(5, 12);
                        const up = randInt(2, Math.abs(start) - 1);
                        const ans = start + up;
                        const wrongDir = start - up;
                        return {
                            prompt: `Tunnelbanehissen står på våning ${start} under Times Square. Du åker UPP ${up} våningar. Vilken våning hamnar du på?`,
                            visualHtml: `<svg viewBox="0 0 320 75" class="w-full max-w-sm mx-auto">
                                <line x1="20" y1="40" x2="300" y2="40" stroke="#94a3b8" stroke-width="3"/>
                                <line x1="260" y1="28" x2="260" y2="52" stroke="#38bdf8" stroke-width="3"/>
                                <text x="260" y="68" fill="#38bdf8" font-size="13" text-anchor="middle" font-weight="bold">0</text>
                                <circle cx="90" cy="40" r="6" fill="#f59e0b"/>
                                <text x="90" y="24" fill="#fbbf24" font-size="14" text-anchor="middle" font-weight="bold">${start}</text>
                                <path d="M 98 30 Q 145 10 190 30" fill="none" stroke="#34d399" stroke-width="2.5" stroke-dasharray="4 3"/>
                                <text x="145" y="16" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">+ ${up} steg →</text>
                            </svg>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(ans),
                            unit: '',
                            hints: [
                                'När man åker UPP från en minusvåning närmar man sig 0.',
                                `Börja på ${start} och räkna ${up} steg åt höger (uppåt) på tallinjen.`,
                                `${start} + ${up} = ${ans} (eftersom ${Math.abs(start)} - ${up} = ${Math.abs(ans)}, men vi är fortfarande under 0).`
                            ],
                            modelStep: model('tallinje', { min: start - 1, max: 2, jumps: [{ from: start, to: ans, label: `+${up}` }], marks: [{ value: start }, { value: ans, label: '?', color: '#34d399' }] }),
                            workedExample: (() => { const s2 = -randInt(5, 12), u2 = randInt(2, Math.abs(s2) - 1), e2 = s2 + u2; return model('exempel', { task: `Hissen står på ${sv(s2)} och åker upp ${u2} våningar.`, model: model('tallinje', { min: s2 - 1, max: 2, jumps: [{ from: s2, to: e2, label: `+${u2}` }], marks: [{ value: s2 }, { value: e2, color: '#34d399' }] }), steps: [`Börja på ${sv(s2)}.`, `Upp betyder åt höger, mot 0.`, `${u2} steg åt höger: ${sv(s2)} + ${u2} = ${sv(e2)}`], answer: sv(e2) }); })(),
                            steps: [{ label: `Hur många steg är det från ${start} upp till 0?`, answer: String(-start) }, { label: `Du åker ${up} steg. Hur många steg är det då kvar till 0?`, answer: String(-start - up) }, { label: 'Alltså hamnar du på våning', answer: String(ans) }],
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (n === wrongDir) return 'Gick åt fel håll på tallinjen vid addition till ett negativt tal.';
                                if (n === Math.abs(ans)) return 'Glömde minustecknet trots att svaret ligger under noll.';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'tal_brak_procent',
                    name: 'Bråk, decimalform & procent',
                    lgrCategory: 'Taluppfattning',
                    handbookHtml: '<p><b>Bråk, decimal & procent</b> är tre olika sätt att skriva samma andel:</p><ul class="list-disc pl-4 mt-1 space-y-1"><li>1/2 = 0,5 = 50%</li><li>1/4 = 0,25 = 25%</li><li>3/4 = 0,75 = 75%</li><li>1/5 = 0,2 = 20%</li><li>1/10 = 0,1 = 10%</li></ul>',
                    generate() {
                        const pairs = [
                            { frac: '1/4', dec: '0.25', pct: '25', wrongDec: 0.4, wrongPct: 40 },
                            { frac: '3/4', dec: '0.75', pct: '75', wrongDec: 0.34, wrongPct: 34 },
                            { frac: '1/2', dec: '0.5', pct: '50', wrongDec: 0.2, wrongPct: 20 },
                            { frac: '1/5', dec: '0.2', pct: '20', wrongDec: 0.5, wrongPct: 50 },
                            { frac: '1/10', dec: '0.1', pct: '10', wrongDec: NaN, wrongPct: 1 }
                        ];
                        const item = pick(pairs);
                        const askPercent = Math.random() > 0.45;
                        return {
                            prompt: askPercent
                                ? `Generatorn har laddat ${item.frac} av sin energi. Hur många PROCENT motsvarar bråket ${item.frac}?`
                                : `Skriv bråket ${item.frac} i DECIMALFORM för att låsa upp kretsen.`,
                            visualHtml: `<div class="font-math text-4xl text-cyan-300 py-2">${item.frac} = ? ${askPercent ? '%' : '(decimalform)'}</div>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: askPercent ? item.pct : item.dec,
                            unit: askPercent ? '%' : '',
                            hints: [
                                askPercent ? 'Hela generatorn är 100%. Dela 100 med nämnaren!' : 'Tänk på hur mycket bråket är av 1 hel (eller av 100 hundradelar).',
                                `Kolla Peters lapp #3: 1/4 = 0,25 = 25%, 1/2 = 0,5 = 50%, 1/5 = 0,2 = 20%.`,
                                `Bråket ${item.frac} motsvarar ${item.dec.replace('.', ',')} i decimalform och ${item.pct}% i procent.`
                            ],
                            modelStep: (() => { const [nu, de] = item.frac.split('/').map(Number); return model('brakstapel', { num: nu, den: de, percent: askPercent, decimal: !askPercent, endsOnly: true }); })(),
                            workedExample: (() => { const ex = pick(pairs.filter(x => x.frac !== item.frac)); const [nu, de] = ex.frac.split('/').map(Number); return model('exempel', { task: askPercent ? `Hur många procent är ${ex.frac}?` : `Skriv ${ex.frac} i decimalform.`, model: model('brakstapel', { num: nu, den: de, percent: askPercent, decimal: !askPercent }), steps: askPercent ? [`Hela är 100 %. Den är delad i ${de} lika delar.`, `En del: 100 / ${de} = ${100 / de} %`, `${nu} del${nu > 1 ? 'ar' : ''}: ${nu} · ${100 / de} = ${ex.pct} %`] : [`${ex.frac} = ${ex.pct} % = ${ex.pct} hundradelar`, `${ex.pct} hundradelar = 0,${ex.pct.padStart(2, '0')}`, `0,${ex.pct.padStart(2, '0')} = ${ex.dec.replace('.', ',')}`], answer: askPercent ? ex.pct + ' %' : ex.dec.replace('.', ',') }); })(),
                            steps: (() => { const [nu, de] = item.frac.split('/').map(Number); return askPercent ? [{ label: `En del är 100 / ${de} =`, answer: String(100 / de) }, { label: `${nu} del${nu > 1 ? 'ar' : ''} är ${nu} · ${100 / de} =`, answer: item.pct }] : [{ label: `Hur många procent är ${item.frac}?`, answer: item.pct }, { label: `${item.pct} hundradelar i decimalform =`, answer: item.dec }]; })(),
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (!askPercent && n === item.wrongDec) return 'Förväxlade nämnaren direkt med tiondelssiffran (t.ex. 1/4 = 0,4).';
                                if (askPercent && n === item.wrongPct) return 'Förväxlade bråkets siffror direkt med procenttal.';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'tal_decimal_add',
                    name: 'Decimaltal & positionssystem',
                    lgrCategory: 'Taluppfattning',
                    handbookHtml: '<p><b>Positionssystemet:</b> Första siffran efter kommatecknet är <b>tiondelar</b>, andra är <b>hundradelar</b>.</p><p class="mt-2">Obs! 0,4 = 0,40 – så 0,4 är <i>större</i> än 0,25!</p>',
                    generate() {
                        const a = randInt(1, 5) + randInt(2, 8) / 10;
                        const b = randInt(1, 4) + randInt(15, 45) / 100;
                        const ans = Math.round((a + b) * 100) / 100;
                        const aStr = a.toFixed(1).replace('.', ',');
                        const bStr = b.toFixed(2).replace('.', ',');
                        return {
                            prompt: `Två energikablar har spänningen ${aStr} volt och ${bStr} volt. Vad blir den sammanlagda spänningen?`,
                            visualHtml: `<div class="font-math text-3xl text-amber-300 py-2">${aStr} + ${bStr} = ?</div>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(ans),
                            unit: 'V',
                            hints: [
                                `Skriv en extra nolla på ${aStr} så att båda talen har hundradelar: ${aStr}0.`,
                                `Lägg ihop entalen för sig, tiondelarna för sig och hundradelarna för sig.`,
                                `${aStr}0 + ${bStr} = ${String(ans).replace('.', ',')}.`
                            ],
                            modelStep: model('positionstavla', { rows: [a.toFixed(1), b.toFixed(2)], decimals: 2, sum: '?' }),
                            workedExample: (() => { const a2 = randInt(1, 5) + randInt(2, 8) / 10, b2 = randInt(1, 4) + randInt(15, 45) / 100, s2 = Math.round((a2 + b2) * 100) / 100; return model('exempel', { task: `${sv(a2)} + ${b2.toFixed(2).replace('.', ',')}`, model: model('positionstavla', { rows: [a2.toFixed(1), b2.toFixed(2)], decimals: 2, sum: s2.toFixed(2) }), steps: [`Skriv en nolla så att båda har hundradelar: ${a2.toFixed(2).replace('.', ',')}`, `Ställ kommatecken under kommatecken.`, `Räkna hundradelar, tiondelar och ental var för sig: ${sv(s2)}`], answer: sv(s2) }); })(),
                            steps: (() => { const ia = Math.floor(a), ib = Math.floor(b), da = Math.round((a - ia) * 100) / 100, db = Math.round((b - ib) * 100) / 100; return [{ label: `Heltalen: ${ia} + ${ib} =`, answer: String(ia + ib) }, { label: `Decimalerna: ${da.toFixed(2).replace('.', ',')} + ${db.toFixed(2).replace('.', ',')} =`, answer: String(Math.round((da + db) * 100) / 100) }, { label: 'Lägg ihop allt =', answer: String(ans) }]; })(),
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                const intA = Math.floor(a), decA = Math.round((a - intA) * 10);
                                const intB = Math.floor(b), decB = Math.round((b - intB) * 100);
                                if (Math.abs(n - (intA + intB + (decA + decB) / 100)) < 0.001) {
                                    return 'Behandlade tiondelar som hundradelar vid addition av decimaltal.';
                                }
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'tal_romerska',
                    name: 'Romerska siffror',
                    lgrCategory: 'Taluppfattning',
                    handbookHtml: '<p><b>Romerska siffror:</b> I = 1, V = 5, X = 10, L = 50, C = 100.</p><p class="mt-2">Står en mindre siffra <i>före</i> en större drar man ifrån: IV = 4, IX = 9, XL = 40, XC = 90.</p><p class="mt-2">Samma tecken skrivs högst tre gånger i rad: 40 är XL, inte XXXX.</p>',
                    generate() {
                        const TOK = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
                        const VAL = { I: 1, V: 5, X: 10, L: 50, C: 100 };
                        const toRoman = (n) => { let r = ''; for (const [v, s] of TOK) { while (n >= v) { r += s; n -= v; } } return r; };
                        const toAdditive = (n) => { let r = ''; for (const [v, s] of [[100, 'C'], [50, 'L'], [10, 'X'], [5, 'V'], [1, 'I']]) { while (n >= v) { r += s; n -= v; } } return r; };
                        const naiveSum = (r) => r.split('').reduce((s, ch) => s + VAL[ch], 0);
                        const parts = (n) => { const out = []; for (const [v, s] of TOK) { while (n >= v) { out.push(s + ' (' + v + ')'); n -= v; } } return out.join(' + '); };
                        const toks = (n) => { const out = []; for (const [v, s] of TOK) { while (n >= v) { out.push([s, v]); n -= v; } } return out; };
                        let n, r, guard = 0;
                        const wantSub = Math.random() < 0.75;
                        do { n = randInt(11, 99); r = toRoman(n); guard++; } while (guard < 200 && wantSub !== /IV|IX|XL|XC/.test(r));
                        const toArabic = Math.random() < 0.65;
                        if (toArabic) {
                            const wrong = naiveSum(r);
                            return {
                                prompt: `En hemlig skylt på Times Square visar den romerska koden "${r}". Vilket vanligt tal motsvarar det?`,
                                visualHtml: `<div class="font-math text-5xl text-amber-300 tracking-widest py-2">${r}</div>`,
                                inputType: 'number',
                                choices: null,
                                correctAnswer: String(n),
                                unit: '',
                                hints: [
                                    'Minns: I = 1, V = 5, X = 10, L = 50, C = 100.',
                                    'Läs från vänster. Står en mindre bokstav FÖRE en större ska du subtrahera den.',
                                    `Uträkning: ${parts(n)} = ${n}.`
                                ],
                                modelStep: model('delrad', { items: toks(n).map(([sy, v]) => ({ top: sy, bottom: String(v) })), result: '?', caption: 'I = 1   V = 5   X = 10   L = 50   C = 100' }),
                                workedExample: (() => { let n2; do { n2 = randInt(11, 99); } while (n2 === n || !/IV|IX|XL|XC/.test(toRoman(n2))); const tk = toks(n2); return model('exempel', { task: `Vilket tal är ${toRoman(n2)}?`, model: model('delrad', { items: tk.map(([sy, v]) => ({ top: sy, bottom: String(v) })), result: n2 }), steps: [`Dela upp: ${tk.map(x => x[0]).join(' | ')}`, `Skriv värdet under varje del.`, `${tk.map(x => x[1]).join(' + ')} = ${n2}`], answer: n2 }); })(),
                                steps: (() => { const te = Math.floor(n / 10) * 10, on = n % 10; const st = [{ label: `Vilket tal är ${toRoman(te)}?`, answer: String(te) }]; if (on) { st.push({ label: `Vilket tal är ${toRoman(on)}?`, answer: String(on) }); st.push({ label: `${te} + ${on} =`, answer: String(n) }); } return st; })(),
                                detectMisconception(userAnswer) {
                                    const v = parseFloat(String(userAnswer).replace(',', '.'));
                                    if (wrong !== n && v === wrong) return 'Adderade alla romerska tecken i stället för att subtrahera när ett mindre tecken står före ett större.';
                                    return null;
                                }
                            };
                        }
                        const additive = toAdditive(n);
                        return {
                            prompt: `Doc Ock vill ha koden ${n} skriven med romerska siffror. Skriv talet med romerska siffror.`,
                            visualHtml: `<div class="font-math text-5xl text-cyan-300 tracking-widest py-2">${n} = ?</div>`,
                            inputType: 'text',
                            choices: null,
                            correctAnswer: r,
                            unit: '',
                            hints: [
                                'Dela upp talet i tiotal och ental och skriv varje del för sig.',
                                `${Math.floor(n / 10) * 10} + ${n % 10}. Kom ihåg: 4 = IV, 9 = IX, 40 = XL, 90 = XC.`,
                                `${parts(n)} → ${r}.`
                            ],
                            modelStep: model('delrad', { items: [{ top: '?', bottom: String(Math.floor(n / 10) * 10), unknown: true }].concat(n % 10 ? [{ top: '?', bottom: String(n % 10), unknown: true }] : []), caption: '4 = IV   9 = IX   40 = XL   90 = XC   (aldrig fyra lika i rad)' }),
                            workedExample: (() => { let n2; do { n2 = randInt(11, 99); } while (n2 === n || !/IV|IX|XL|XC/.test(toRoman(n2))); const te = Math.floor(n2 / 10) * 10, on = n2 % 10; return model('exempel', { task: `Skriv ${n2} med romerska siffror.`, model: model('delrad', { items: [{ top: toRoman(te), bottom: String(te) }].concat(on ? [{ top: toRoman(on), bottom: String(on) }] : []), result: toRoman(n2) }), steps: [`Dela upp: ${te}${on ? ' + ' + on : ''}`, `${te} = ${toRoman(te)}${on ? ' och ' + on + ' = ' + toRoman(on) : ''}`, `Skriv ihop: ${toRoman(n2)}`], answer: toRoman(n2) }); })(),
                            steps: (() => { const te = Math.floor(n / 10) * 10, on = n % 10; const st = [{ label: `${te} med romerska siffror =`, answer: toRoman(te) }]; if (on) { st.push({ label: `${on} med romerska siffror =`, answer: toRoman(on) }); st.push({ label: 'Skriv ihop dem =', answer: r }); } return st; })(),
                            detectMisconception(userAnswer) {
                                const u = String(userAnswer || '').trim().toUpperCase().replace(/\s+/g, '');
                                if (u === r) return null;
                                if (additive !== r && u === additive) return 'Skrev samma tecken fyra gånger (t.ex. IIII eller XXXX) i stället för att använda subtraktion (IV, XL).';
                                if (/^[IVXLC]+$/.test(u) && u.split('').reverse().join('') === r) return 'Vände på ordningen – den mindre siffran ska stå före den större bara när man subtraherar.';
                                return null;
                            }
                        };
                    }
                }
            ]
        });

        // --- LEVEL 2: MIDTOWN & EMPIRE STATE (Geometri) ---
        window.SPIDER_LEVELS.push({
            id: 'level2',
            order: 2,
            districtName: 'Midtown & Empire State',
            lgrTopic: 'Geometri, Mätning & Skala',
            accentColor: 0xf59e0b,
            storyIntro: 'Generator #2 sitter gömd bland ritningarna vid Empire State Building. Hitta Peters geometriska anteckningar och knäck kretsarna!',
            storyOutro: 'Grymt! Midtowns generator är utslagen! Nu har två sköldar fallit och vägen mot nästa distrikt är öppen!',
            clues: [
                {
                    id: 'c2_1',
                    title: 'Ritning #1: Area vs Omkrets',
                    pos: { x: -18, z: -12 },
                    text: 'Omkrets = hela vägen RUNT (lägg ihop alla sidor) • Area på rektangel = basen · höjden (b · h) • Area på triangel = (basen · höjden) / 2!'
                },
                {
                    id: 'c2_2',
                    title: 'Ritning #2: Vinklar',
                    pos: { x: 17, z: -11 },
                    text: 'Spetsig vinkel < 90° • Rät vinkel = 90° (ett hörn) • Trubbig vinkel = mellan 90° och 180° • Rak vinkel = 180°.'
                },
                {
                    id: 'c2_3',
                    title: 'Ritning #3: Enhetsbyten',
                    pos: { x: -16, z: 15 },
                    text: '1 km = 1000 m • 1 m = 10 dm = 100 cm • 1 kg = 1000 g • 1 liter = 10 dl = 100 cl = 1000 ml.'
                },
                {
                    id: 'c2_4',
                    title: 'Ritning #4: Skala',
                    pos: { x: 17, z: 15 },
                    text: 'Skala 1:100 betyder att 1 cm på ritningen är 100 cm (= 1 meter) i verkligheten! Skala 1:50 betyder att 1 cm på bilden är 50 cm i verkligheten.'
                }
            ],
            skills: [
                {
                    skillId: 'geo_rekt_area',
                    name: 'Rektangelns area & omkrets',
                    lgrCategory: 'Geometri',
                    handbookHtml: '<p><b>Rektangel:</b></p><ul class="list-disc pl-4 mt-1 space-y-1"><li><b>Area</b> = bas · höjd (ytan inuti).</li><li><b>Omkrets</b> = bas + höjd + bas + höjd (sträckan runt om).</li></ul>',
                    generate() {
                        const b = randInt(4, 11);
                        const h = randInt(3, 8);
                        const askArea = Math.random() > 0.35;
                        const area = b * h;
                        const perim = 2 * (b + h);
                        return {
                            prompt: askArea
                                ? `En solpanel på Empire State Building är en rektangel med basen ${b} m och höjden ${h} m. Vad är panelens AREA?`
                                : `En säkerhetszon runt generatorn är en rektangel med sidorna ${b} m och ${h} m. Hur lång är OMKRETSEN runt hela zonen?`,
                            visualHtml: `<svg viewBox="0 0 260 130" class="w-full max-w-xs mx-auto">
                                <rect x="45" y="25" width="170" height="75" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="3" rx="4"/>
                                <text x="130" y="118" fill="#fbbf24" font-size="14" text-anchor="middle" font-weight="bold">Bas = ${b} m</text>
                                <text x="228" y="68" fill="#fbbf24" font-size="14" text-anchor="middle" font-weight="bold">${h} m</text>
                            </svg>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(askArea ? area : perim),
                            unit: askArea ? 'm²' : 'm',
                            hints: [
                                askArea ? 'Area är hela ytan inuti rektangeln: multiplicera basen med höjden.' : 'Omkrets är sträckan runt alla FYRA sidorna.',
                                askArea ? `Ställ upp: ${b} · ${h}` : `Ställ upp: ${b} + ${h} + ${b} + ${h}`,
                                askArea ? `Area = ${b} · ${h} = ${area} m².` : `Omkrets = ${b} + ${h} + ${b} + ${h} = ${perim} m.`
                            ],
                            modelStep: askArea ? model('rutnat', { w: b, h: h, unit: 'm', highlightRow: true, caption: `Varje ruta är 1 m². En rad har ${b} rutor och det finns ${h} rader.` }) : model('rutnat', { w: b, h: h, unit: 'm', perimeter: true, caption: 'Den rosa kanten runt om är omkretsen.' }),
                            workedExample: (() => { const b2 = randInt(4, 9), h2 = randInt(3, 6); return askArea ? model('exempel', { task: `Rektangel ${b2} m · ${h2} m. Area?`, steps: [`En rad har ${b2} rutor.`, `Det finns ${h2} rader.`, `${b2} · ${h2} = ${b2 * h2}`], answer: `${b2 * h2} m²` }) : model('exempel', { task: `Rektangel ${b2} m och ${h2} m. Omkrets?`, steps: [`En lång och en kort sida: ${b2} + ${h2} = ${b2 + h2}`, `Det finns två av varje: ${b2 + h2} · 2 = ${2 * (b2 + h2)}`], answer: `${2 * (b2 + h2)} m` }); })(),
                            steps: askArea ? [{ label: 'Hur många rutor har en rad?', answer: String(b) }, { label: 'Hur många rader finns det?', answer: String(h) }, { label: `${b} · ${h} =`, answer: String(area) }] : [{ label: `En lång och en kort sida: ${b} + ${h} =`, answer: String(b + h) }, { label: `Två av varje: ${b + h} · 2 =`, answer: String(perim) }],
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (n === (askArea ? area : perim)) return null;
                                if (askArea && n === perim) return 'Förväxlade area med omkrets på rektangel.';
                                if (!askArea && n === area) return 'Förväxlade omkrets med area på rektangel.';
                                if (!askArea && n === b + h) return 'Lade bara ihop två sidor istället för alla fyra vid omkrets.';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'geo_triangel_area',
                    name: 'Triangelns area',
                    lgrCategory: 'Geometri',
                    handbookHtml: '<p><b>Triangelns area:</b> En triangel är alltid <b>hälften</b> så stor som en rektangel med samma bas och höjd.</p><p class="mt-2 font-bold text-amber-300">Area = (bas · höjd) / 2</p>',
                    generate() {
                        const b = randInt(2, 7) * 2; // even for clean integer
                        const h = randInt(3, 9);
                        const full = b * h;
                        const ans = full / 2;
                        return {
                            prompt: `En trekantig glasruta på skyskrapan har basen ${b} m och höjden ${h} m. Beräkna triangelns AREA.`,
                            visualHtml: `<svg viewBox="0 0 260 135" class="w-full max-w-xs mx-auto">
                                <polygon points="40,105 220,105 130,22" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-width="3"/>
                                <line x1="130" y1="22" x2="130" y2="105" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/>
                                <text x="130" y="124" fill="#fbbf24" font-size="14" text-anchor="middle" font-weight="bold">Bas = ${b} m</text>
                                <text x="165" y="68" fill="#38bdf8" font-size="13" font-weight="bold">h = ${h} m</text>
                            </svg>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(ans),
                            unit: 'm²',
                            hints: [
                                'En triangel är exakt hälften av en rektangel med samma bas och höjd.',
                                `Multiplicera först basen (${b}) med höjden (${h}), och dela sedan svaret med 2.`,
                                `Steg 1: ${b} · ${h} = ${full}. Steg 2: ${full} / 2 = ${ans} m².`
                            ],
                            modelStep: model('triangelrekt', { b, h, unit: 'm' }),
                            workedExample: (() => { const b2 = randInt(2, 7) * 2, h2 = randInt(3, 9); return model('exempel', { task: `Triangel med basen ${b2} m och höjden ${h2} m.`, steps: [`Rektangeln: ${b2} · ${h2} = ${b2 * h2} m²`, `Triangeln är hälften: ${b2 * h2} / 2 = ${b2 * h2 / 2} m²`], answer: `${b2 * h2 / 2} m²` }); })(),
                            steps: [{ label: `Hela rektangeln: ${b} · ${h} =`, answer: String(full) }, { label: `Hälften: ${full} / 2 =`, answer: String(ans) }],
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (n === full) return 'Glömde att dividera med 2 vid beräkning av triangelns area.';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'geo_vinklar',
                    name: 'Vinkeltyper',
                    lgrCategory: 'Geometri',
                    handbookHtml: '<p><b>Vinklar:</b></p><ul class="list-disc pl-4 mt-1"><li><b>Spetsig:</b> mindre än 90°</li><li><b>Rät:</b> exakt 90°</li><li><b>Trubbig:</b> mellan 90° och 180°</li><li><b>Rak:</b> exakt 180°</li></ul>',
                    generate() {
                        const types = [
                            { deg: randInt(25, 70), label: 'Spetsig vinkel' },
                            { deg: 90, label: 'Rät vinkel' },
                            { deg: randInt(115, 155), label: 'Trubbig vinkel' },
                            { deg: 180, label: 'Rak vinkel' }
                        ];
                        const t = pick(types);
                        const vx = 140, vy = 105, len = 90, rad = t.deg * Math.PI / 180;
                        const ex = (vx + len * Math.cos(rad)).toFixed(1), ey = (vy - len * Math.sin(rad)).toFixed(1);
                        t.path = `M ${vx + len} ${vy} L ${vx} ${vy} L ${ex} ${ey}`;
                        const ar = 24, ax = (vx + ar * Math.cos(rad)).toFixed(1), ay = (vy - ar * Math.sin(rad)).toFixed(1);
                        t.arc = t.deg === 90
                            ? `M ${vx + 14} ${vy} L ${vx + 14} ${vy - 14} L ${vx} ${vy - 14}`
                            : `M ${vx + ar} ${vy} A ${ar} ${ar} 0 0 0 ${ax} ${ay}`;
                        const half = rad / 2;
                        t.lx = (vx + 46 * Math.cos(half)).toFixed(1);
                        t.ly = (vy - 46 * Math.sin(half) + 5).toFixed(1);
                        return {
                            prompt: `Laserskannern mäter en vinkel på ${t.deg}°. Vad kallas en sådan vinkel?`,
                            visualHtml: `<svg viewBox="0 0 280 125" class="w-full max-w-xs mx-auto">
                                <path d="${t.arc}" stroke="#fbbf24" stroke-width="2" fill="none"/>
                                <path d="${t.path}" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                                <text x="${t.lx}" y="${t.ly}" fill="#fbbf24" font-size="14" text-anchor="middle" font-weight="bold">${t.deg}°</text>
                            </svg>`,
                            inputType: 'choice',
                            choices: ['Spetsig vinkel', 'Rät vinkel', 'Trubbig vinkel', 'Rak vinkel'],
                            correctAnswer: t.label,
                            unit: '',
                            hints: [
                                'Jämför vinkeln med ett vanligt rakt hörn (90°).',
                                'Spetsig < 90°, Rät = 90°, Trubbig är mellan 90° och 180°, Rak = 180°.',
                                `Eftersom vinkeln är ${t.deg}° är det en ${t.label}.`
                            ],
                            modelStep: model('vinkelref', { deg: t.deg }),
                            workedExample: (() => { const o2 = pick(types.filter(x => x.label !== t.label)); const cmp = o2.deg < 90 ? 'mindre än' : o2.deg === 90 ? 'lika med' : 'större än'; return model('exempel', { task: `En vinkel är ${o2.deg}°. Vad kallas den?`, model: model('vinkelref', { deg: o2.deg }), steps: [`Jämför med den räta vinkeln (90°).`, `${o2.deg}° är ${cmp} 90°${o2.deg > 90 ? (o2.deg === 180 ? ' och är en rak linje (180°)' : ' men mindre än 180°') : ''}.`], answer: o2.label }); })(),
                            steps: [{ label: 'Hur många grader är en rät vinkel?', answer: '90' }, { label: `Är ${t.deg}° mindre, lika eller större än 90°? (skriv ett ord)`, answer: t.deg < 90 ? 'mindre' : t.deg === 90 ? 'lika' : 'större' }, { label: 'Vilken sorts vinkel? (spetsig, rät, trubbig eller rak)', answer: t.label.split(' ')[0].toLowerCase() }],
                            detectMisconception(userAnswer) {
                                if (userAnswer && userAnswer !== t.label) return `Förväxlade ${t.label} (${t.deg}°) med ${userAnswer}.`;
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'geo_enheter',
                    name: 'Enhetsbyten (längd, massa, volym)',
                    lgrCategory: 'Geometri',
                    handbookHtml: '<p><b>Enhetsbyten:</b> 1 m = 100 cm • 1 km = 1000 m • 1 kg = 1000 g • 1 liter = 10 dl.</p>',
                    generate() {
                        const tasks = [
                            () => {
                                const m = randInt(2, 9) + 0.5;
                                const ans = m * 100;
                                return {
                                    prompt: `En nätskjutarkabel är ${String(m).replace('.', ',')} meter lång. Hur många CENTIMETER är det?`,
                                    ans, unit: 'cm', wrong10: m * 10,
                                    h1: 'Hur många centimeter går det på 1 meter?',
                                    h2: '1 m = 100 cm. Multiplicera meterantalet med 100.',
                                    h3: `${String(m).replace('.', ',')} · 100 = ${ans} cm.`,
                                    model: model('enhetstrappa', { units: [{ u: 'm' }, { u: 'dm', f: 10 }, { u: 'cm', f: 10 }], from: 'm', to: 'cm' }),
                                    ex: (() => { const m2 = randInt(2, 9) + 0.5; return model('exempel', { task: `${sv(m2)} m = ? cm`, steps: ['1 m = 100 cm (två steg ned i trappan: · 10 · 10)', `${sv(m2)} · 100 = ${m2 * 100}`], answer: `${m2 * 100} cm` }); })(),
                                    steps: [{ label: '1 m = ? cm', answer: '100' }, { label: `${String(m).replace('.', ',')} · 100 =`, answer: String(ans) }]
                                };
                            },
                            () => {
                                const kg = randInt(1, 5) + 0.5;
                                const ans = kg * 1000;
                                return {
                                    prompt: `En metalldel till generatorn väger ${String(kg).replace('.', ',')} kg. Hur många GRAM väger den?`,
                                    ans, unit: 'g', wrong10: kg * 100,
                                    h1: 'Kilo betyder tusen! Hur många gram går på 1 kg?',
                                    h2: '1 kg = 1000 g. Multiplicera med 1000.',
                                    h3: `${String(kg).replace('.', ',')} · 1000 = ${ans} g.`,
                                    model: model('enhetstrappa', { units: [{ u: 'kg' }, { u: 'hg', f: 10 }, { u: 'g', f: 100 }], from: 'kg', to: 'g' }),
                                    ex: (() => { const k2 = randInt(1, 5) + 0.5; return model('exempel', { task: `${sv(k2)} kg = ? g`, steps: ['1 kg = 1000 g (kilo betyder tusen)', `${sv(k2)} · 1000 = ${k2 * 1000}`], answer: `${k2 * 1000} g` }); })(),
                                    steps: [{ label: '1 kg = ? g', answer: '1000' }, { label: `${String(kg).replace('.', ',')} · 1000 =`, answer: String(ans) }]
                                };
                            },
                            () => {
                                const dl = randInt(2, 7) * 10 + 5;
                                const ans = dl / 10;
                                return {
                                    prompt: `Kylsystemet rymmer ${dl} dl kylvätska. Hur många LITER är det?`,
                                    ans, unit: 'l', wrong10: dl / 100,
                                    h1: 'Det går 10 deciliter (dl) på 1 liter.',
                                    h2: `Dividera ${dl} med 10.`,
                                    h3: `${dl} / 10 = ${String(ans).replace('.', ',')} liter.`,
                                    model: model('enhetstrappa', { units: [{ u: 'l' }, { u: 'dl', f: 10 }, { u: 'cl', f: 10 }], from: 'dl', to: 'l' }),
                                    ex: (() => { const d2 = randInt(2, 7) * 10 + 5; return model('exempel', { task: `${d2} dl = ? liter`, steps: ['10 dl = 1 liter (ett steg upp i trappan: / 10)', `${d2} / 10 = ${sv(d2 / 10)}`], answer: `${sv(d2 / 10)} liter` }); })(),
                                    steps: [{ label: 'Hur många dl är 1 liter?', answer: '10' }, { label: `${dl} / 10 =`, answer: String(ans) }]
                                };
                            }
                        ];
                        const t = pick(tasks)();
                        return {
                            prompt: t.prompt,
                            visualHtml: '',
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(t.ans),
                            unit: t.unit,
                            hints: [t.h1, t.h2, t.h3],
                            modelStep: t.model, workedExample: t.ex, steps: t.steps,
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (Math.abs(n - t.wrong10) < 0.01) return 'Räknade fel med en tiopotens vid enhetsbyte (t.ex. 10 istället för 100).';
                                return null;
                            }
                        };
                    }
                },
                {
                    skillId: 'geo_skala',
                    name: 'Skala (Ritningar & kartor)',
                    lgrCategory: 'Geometri',
                    handbookHtml: '<p><b>Skala (Bild : Verklighet):</b> Skala 1:100 betyder att 1 cm på kartan är 100 cm (= 1 meter) i verkligheten.</p>',
                    generate() {
                        const cm = randInt(3, 12);
                        const scale = pick([100, 200]);
                        const ansMeters = (cm * scale) / 100;
                        return {
                            prompt: `På Peters ritning över Midtown (i skala 1:${scale}) är avståndet mellan två torn ${cm} cm. Hur många METER är det i verkligheten?`,
                            visualHtml: `<div class="font-math text-3xl text-cyan-300 py-2">Skala 1 : ${scale}  •  Karta: ${cm} cm</div>`,
                            inputType: 'number',
                            choices: null,
                            correctAnswer: String(ansMeters),
                            unit: 'm',
                            hints: [
                                `Skala 1:${scale} betyder att 1 cm på ritningen = ${scale} cm (= ${scale / 100} meter) i verkligheten.`,
                                `Multiplicera ${cm} cm med ${scale / 100} meter.`,
                                `${cm} · ${scale / 100} = ${ansMeters} meter.`
                            ],
                            modelStep: model('stapelmodell', { parts: Array.from({ length: cm }, () => ({ value: 1, label: `${scale / 100} m` })), equal: true, totalLabel: 'Verkligheten = ? m', caption: `Ritningen: ${cm} rutor à 1 cm. Varje cm är ${scale / 100} m på riktigt.` }),
                            workedExample: (() => { const c2 = randInt(3, 9), s2 = pick([100, 200]); return model('exempel', { task: `Skala 1:${s2}. På ritningen: ${c2} cm. Hur långt i verkligheten?`, steps: [`1 cm på ritningen = ${s2} cm = ${s2 / 100} m`, `${c2} · ${s2 / 100} = ${c2 * s2 / 100}`], answer: `${c2 * s2 / 100} m` }); })(),
                            steps: [{ label: '1 cm på ritningen = ? m i verkligheten', answer: String(scale / 100) }, { label: `${cm} · ${scale / 100} =`, answer: String(ansMeters) }],
                            detectMisconception(userAnswer) {
                                const n = parseFloat(String(userAnswer).replace(',', '.'));
                                if (n === cm * scale) return 'Angav svaret i centimeter istället för att omvandla till meter vid skalberäkning.';
                                return null;
                            }
                        };
                    }
                }
            ]
        });
})();
