/* Operation Rädda Spider-Man – spelmotor. */
(function () {
    'use strict';

        // =====================================================================
        // 1. PERSISTENT STORAGE, LEITNER SPACED REPETITION & MISCONCEPTION LOG
        // =====================================================================
        const THEME = window.GAME_THEME || {};
        const SAVE_KEY = 'spider_lgr22_save_v1';
        const DEFAULT_PIN = '1234';
        const LEITNER_DAYS = [0, 1, 3, 7, 14];

        const SAVE_FORMAT = 2;
        function defaultSave() {
            return {
                format: SAVE_FORMAT,
                studentName: '',
                currentLevelId: 'level1',
                completedLevels: [],
                collectedClues: [],
                skillStats: {},
                misconceptions: [],
                flags: [],
                begreppSeen: [],
                bossesBeaten: [],
                xp: 0,
                streak: { count: 0, last: '', freezeWeek: '' },
                dojo: { records: {} },
                webFluid: 30,
                coins: 0,
                owned: ['classic'],
                raceBest: {},
                weapon: 'pistol',
                code: { best: {}, random: 0 },
                solvedTotal: 0,
                missionsDone: [],
                chasesDone: [],
                suit: 'classic',
                gadgets: {},
                teacherUnlocked: [],
                settings: { blitz: true },
                lastBackup: 0,
                totalAnswered: 0,
                totalCorrect: 0,
                pin: DEFAULT_PIN
            };
        }
        // Slår ihop en sparning (även äldre format) med standardvärdena
        function normalizeSave(parsed) {
            const s = Object.assign(defaultSave(), parsed || {});
            ['completedLevels', 'collectedClues', 'misconceptions', 'flags', 'teacherUnlocked', 'begreppSeen', 'bossesBeaten'].forEach(k => {
                if (!Array.isArray(s[k])) s[k] = [];
            });
            if (!s.skillStats || typeof s.skillStats !== 'object') s.skillStats = {};
            s.settings = Object.assign({ blitz: true }, s.settings || {});
            s.xp = Math.max(0, Number(s.xp) || 0);
            s.streak = Object.assign({ count: 0, last: '', freezeWeek: '' }, (s.streak && typeof s.streak === 'object') ? s.streak : {});
            s.dojo = Object.assign({ records: {} }, (s.dojo && typeof s.dojo === 'object') ? s.dojo : {});
            if (!s.dojo.records || typeof s.dojo.records !== 'object') s.dojo.records = {};
            s.webFluid = Math.max(0, Math.min(100, Number.isFinite(Number(s.webFluid)) ? Number(s.webFluid) : 30));
            s.coins = Math.max(0, Number(s.coins) || 0);
            if (!Array.isArray(s.owned)) s.owned = ['classic'];
            if (!s.owned.includes('classic')) s.owned.unshift('classic');
            if (typeof s.suit !== 'string' || !s.owned.includes(s.suit)) s.suit = 'classic';
            if (!s.gadgets || typeof s.gadgets !== 'object') s.gadgets = {};
            if (!Array.isArray(s.missionsDone)) s.missionsDone = [];
            if (!Array.isArray(s.chasesDone)) s.chasesDone = [];
            if (!s.raceBest || typeof s.raceBest !== 'object') s.raceBest = {};
            if (!Number.isFinite(Number(s.solvedTotal))) s.solvedTotal = Number(s.totalCorrect) || 0;
            if (typeof s.weapon !== 'string') s.weapon = 'pistol';
            if (!s.code || typeof s.code !== 'object') s.code = { best: {}, random: 0 };
            if (!s.code.best || typeof s.code.best !== 'object') s.code.best = {};
            s.code.random = Number(s.code.random) || 0;
            if (!(Number(s.settings.fluidRate) > 0)) s.settings.fluidRate = 1;
            s.format = SAVE_FORMAT;
            return s;
        }
        function loadSave() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                if (raw) return normalizeSave(JSON.parse(raw));
            } catch (e) {}
            return defaultSave();
        }

        let save = loadSave();
        function persistSave() {
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
        }

        // Be webbläsaren att inte rensa sparningen automatiskt
        let storagePersisted = null;
        function requestPersistentStorage() {
            try {
                if (navigator.storage && navigator.storage.persist) {
                    navigator.storage.persist().then(ok => { storagePersisted = ok; }).catch(() => {});
                }
            } catch (e) {}
        }

        function getAllLevelsSorted() {
            return [...window.SPIDER_LEVELS].sort((a, b) => (a.order || 99) - (b.order || 99));
        }

        // Ett distrikt är öppet om: det är först, föregående är klarat, det själv är klarat,
        // eller läraren har låst upp det med en kod.
        function isLevelUnlocked(levels, idx) {
            const lvl = levels[idx];
            if (!lvl) return false;
            if (idx === 0) return true;
            if (save.completedLevels.includes(lvl.id)) return true;
            if (save.completedLevels.includes(levels[idx - 1].id)) return true;
            return save.teacherUnlocked.includes(lvl.id);
        }

        // Lärarkod: SM- + bitmask (base36) + kontrollbokstav. Bit 0 = blixtläge avstängt, bit 1.. = distrikt.
        function codeChecksum(body) {
            let s = 0;
            for (let i = 0; i < body.length; i++) s = (s * 31 + body.charCodeAt(i)) % 26;
            return String.fromCharCode(65 + s);
        }
        function encodeUnlockCode(levelIds, blitzOff) {
            const levels = getAllLevelsSorted();
            let mask = 0;
            levels.forEach((l, i) => { if (i < 29 && levelIds.includes(l.id)) mask += Math.pow(2, i + 1); });
            if (blitzOff) mask += 1;
            const body = mask.toString(36).toUpperCase();
            return 'SM-' + body + codeChecksum(body);
        }
        function decodeUnlockCode(code) {
            const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^SM/, '');
            if (clean.length < 2) return null;
            const body = clean.slice(0, -1), chk = clean.slice(-1);
            if (codeChecksum(body) !== chk) return null;
            const mask = parseInt(body, 36);
            if (!isFinite(mask) || mask < 0 || mask >= Math.pow(2, 30)) return null;
            const levels = getAllLevelsSorted();
            const ids = levels.filter((l, i) => i < 29 && Math.floor(mask / Math.pow(2, i + 1)) % 2 === 1).map(l => l.id);
            return { ids, blitzOff: mask % 2 === 1 };
        }

        // Nivå 1–3 styrs av Leitner-lådan: nytt eller fel nyss → nivå 1, på gång → 2, sitter → 3
        function nivaFor(skillId) {
            const st = save.skillStats[skillId];
            const box = st ? (st.box || 0) : 0;
            return box >= 3 ? 3 : box >= 1 ? 2 : 1;
        }
        function getSkillStat(skillId) {
            if (!save.skillStats[skillId]) {
                save.skillStats[skillId] = {
                    box: 0,
                    nextDue: 0,
                    attempts: 0,
                    correct: 0,
                    independentCorrect: 0,
                    hintsUsed: 0
                };
            }
            return save.skillStats[skillId];
        }

        // attemptNo = 0 för första svaret på en uppgift. Statistik och Leitner-befordran
        // bygger bara på första försöket, så att man inte kan "klicka sig" till grönt.
        function recordAttempt(skill, task, userAnswer, isCorrect, hintsShown, attemptNo) {
            akOnAttempt(skill, isCorrect, hintsShown, attemptNo);
            rsOnAttempt(task, isCorrect, attemptNo);
            const st = getSkillStat(skill.skillId);
            const first = !attemptNo;
            if (first) {
                st.attempts++;
                save.totalAnswered++;
            }

            const now = Date.now();
            if (isCorrect) {
                setTimeout(checkNewBegrepp, 30);
                st.hintsUsed += hintsShown;
                if (first) {
                    st.correct++;
                    save.totalCorrect++;
                }
                if (hintsShown >= 3) {
                    st.box = 0; // Behövde hela lösningen -> repetera snart
                } else if (first && hintsShown === 0) {
                    st.independentCorrect++;
                    // Lådan går bara upp när delmomentet faktiskt var "förfallet" – annars är det ingen
                    // spaced repetition (fem rätt samma dag ska inte ge "Behärskar")
                    if (st.box === 0 || now >= st.nextDue) st.box = Math.min(4, st.box + 1);
                } else if (first) {
                    st.box = Math.max(1, st.box);
                }
                // Rätt efter ett felsvar: lådan ligger kvar på 0
                st.nextDue = Math.max(st.nextDue || 0, now + LEITNER_DAYS[st.box] * 24 * 60 * 60 * 1000);
                if (st.box === 0) st.nextDue = now;
            } else {
                st.box = 0;
                st.nextDue = now;
                let note = null;
                try {
                    if (typeof task.detectMisconception === 'function') {
                        note = task.detectMisconception(userAnswer);
                    }
                } catch (e) {}
                const last = save.misconceptions[0];
                if (last && last.prompt === task.prompt && last.userAnswer === String(userAnswer)) {
                    persistSave();
                    return;
                }
                save.misconceptions.unshift({
                    ts: now,
                    skillId: skill.skillId,
                    skillName: skill.name,
                    category: skill.lgrCategory || 'Matematik',
                    prompt: task.prompt,
                    userAnswer: String(userAnswer),
                    correctAnswer: String(task.correctAnswer),
                    diagnosis: note || 'Räknefel eller osäker metod – behöver extra övning.'
                });
                if (save.misconceptions.length > 60) save.misconceptions.pop();
            }
            persistSave();
        }

        function getDueSkillsForReview() {
            const now = Date.now();
            const due = [];
            for (const lvl of getAllLevelsSorted()) {
                for (const sk of (lvl.skills || [])) {
                    const st = save.skillStats[sk.skillId];
                    if (st && st.attempts > 0 && (st.nextDue <= now || st.box === 0)) {
                        due.push({ level: lvl, skill: sk, stat: st });
                    }
                }
            }
            return due;
        }

        // =====================================================================
        // 2. AUDIO ENGINE (Tone.js)
        // =====================================================================
        const audio = {
            enabled: true,
            ready: false,
            synth: null,
            init() {
                if (this.ready) return;
                try {
                    Tone.start();
                    this.synth = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: 'triangle' },
                        envelope: { attack: 0.01, decay: 0.14, sustain: 0.05, release: 0.2 }
                    }).toDestination();
                    this.synth.volume.value = -12;
                    this.ready = true;
                } catch (e) {}
            },
            playScan() {
                if (!this.enabled || !this.ready) return;
                try { this.synth.triggerAttackRelease(['E5', 'B5'], '16n'); } catch (e) {}
            },
            playJump() {
                if (!this.enabled || !this.ready) return;
                try { this.synth.triggerAttackRelease('G4', '32n'); } catch (e) {}
            },
            playSuccess() {
                if (!this.enabled || !this.ready) return;
                try {
                    const t = Tone.now();
                    this.synth.triggerAttackRelease('C5', '16n', t);
                    this.synth.triggerAttackRelease('E5', '16n', t + 0.08);
                    this.synth.triggerAttackRelease('G5', '8n', t + 0.16);
                } catch (e) {}
            },
            playError() {
                if (!this.enabled || !this.ready) return;
                try { this.synth.triggerAttackRelease(['Eb3', 'D3'], '8n'); } catch (e) {}
            },
            playWeb() {
                if (!this.enabled || !this.ready) return;
                try { const t = Tone.now(); this.synth.triggerAttackRelease('A5', '64n', t); this.synth.triggerAttackRelease('E6', '64n', t + 0.03); } catch (e) {}
            },
            playHit() {
                if (!this.enabled || !this.ready) return;
                try { const t = Tone.now(); this.synth.triggerAttackRelease(['C4', 'G4'], '16n', t); this.synth.triggerAttackRelease('C3', '8n', t + 0.08); } catch (e) {}
            }
        };

        // =====================================================================
        // 3. THREE.JS FIRST-PERSON 3D ENGINE (ENCLOSED NYC DISTRICTS)
        // =====================================================================
        const canvas = document.getElementById('game-canvas');
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x091024);
        scene.fog = new THREE.FogExp2(0x0b1530, 0.0052);

        const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 700);

        scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.95));
        const dirLight = new THREE.DirectionalLight(0xffd166, 1.15);
        dirLight.position.set(60, 120, 50);
        scene.add(dirLight);

        // Distant Oscorp Tower & Spider-Man's Glowing Energy Cage on the Horizon
        function buildHorizonSkyline() {
            const skylineGroup = new THREE.Group();
            const bMat = new THREE.MeshStandardMaterial({ color: 0x111a33, roughness: 0.7 });
            for (let i = 0; i < 36; i++) {
                const angle = (i / 36) * Math.PI * 2;
                const dist = 210 + (i % 3) * 40;
                const h = 45 + ((i * 37) % 85);
                const w = 14 + (i % 4) * 5;
                const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMat);
                b.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
                skylineGroup.add(b);
            }

            // Oscorp Tower directly North (0, -145)
            const tower = new THREE.Mesh(
                new THREE.BoxGeometry(28, 165, 28),
                new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.6, roughness: 0.3 })
            );
            tower.position.set(0, 82.5, -300);
            skylineGroup.add(tower);

            // Spider-Man's Energy Cage at top of Oscorp Tower
            const cage = new THREE.Mesh(
                new THREE.OctahedronGeometry(11, 1),
                new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true })
            );
            cage.position.set(0, 178, -300);
            cage.userData.spin = true;
            skylineGroup.add(cage);

            scene.add(skylineGroup);
            return skylineGroup;
        }
        const horizonGroup = buildHorizonSkyline();

        // Active District Container
        const districtGroup = new THREE.Group();
        scene.add(districtGroup);

        let activeLevel = getAllLevelsSorted()[0];
        let interactables = []; // { type: 'clue'|'generator', id, pos, mesh, data }
        let platforms = [];     // { minX, maxX, minZ, maxZ, topY }
        let lasers = [];        // { mesh, baseZ, rangeZ, speed, phase }
        let worldInfo = null;   // stadsmotorns info (gränser, platser, radar)

        function buildDistrictScene(level) {
            activeLevel = level;
            districtGroup.traverse(obj => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
            });
            while (districtGroup.children.length > 0) {
                districtGroup.remove(districtGroup.children[0]);
            }
            interactables = [];
            platforms = [];
            lasers = [];

            const accent = level.accentColor || 0x38bdf8;
            worldInfo = window.SPIDER_WORLD ? window.SPIDER_WORLD.build({ THREE, group: districtGroup, platforms, lasers, level, save }) : null;
            if (!worldInfo) {

            // Ground Plaza
            const floor = new THREE.Mesh(
                new THREE.PlaneGeometry(84, 84),
                new THREE.MeshStandardMaterial({ color: 0x161f33, roughness: 0.88 })
            );
            floor.rotation.x = -Math.PI / 2;
            districtGroup.add(floor);

            // Subtle Grid Helper on Plaza
            const grid = new THREE.GridHelper(76, 19, accent, 0x1e293b);
            grid.position.y = 0.04;
            districtGroup.add(grid);

            // Glowing Enclosed Energy Barriers (Keeps student focused inside district)
            const wallMat = new THREE.MeshBasicMaterial({
                color: accent, transparent: true, opacity: 0.14, side: THREE.DoubleSide
            });
            const borderCoords = [
                { x: 0, z: -38, ry: 0 },
                { x: 0, z: 38, ry: 0 },
                { x: -38, z: 0, ry: Math.PI / 2 },
                { x: 38, z: 0, ry: Math.PI / 2 }
            ];
            borderCoords.forEach(c => {
                const wall = new THREE.Mesh(new THREE.PlaneGeometry(76, 14), wallMat);
                wall.position.set(c.x, 7, c.z);
                wall.rotation.y = c.ry;
                districtGroup.add(wall);
            });

            }
            // 3D Parkour Platforms for every 2nd Clue!
            const platMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
            const platEdgeMat = new THREE.MeshBasicMaterial({ color: accent });

            function addPlatform(x, z, w, h, d) {
                const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), platMat);
                box.position.set(x, h / 2, z);
                const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.15, 0.14, d + 0.15), platEdgeMat);
                rim.position.set(x, h + 0.04, z);
                districtGroup.add(box, rim);
                platforms.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: h });
            }

            // Place Interactive Clues
            (level.clues || []).forEach((clue, idx) => {
                const collected = save.collectedClues.includes(clue.id);
                const spot = worldInfo && worldInfo.clueSpots[idx];
                const cpos = spot ? { x: spot.x, z: spot.z } : clue.pos;
                const elevated = !spot && (idx % 2 === 1);
                const baseY = spot ? spot.y : (elevated ? 2.4 : 0);

                if (elevated) {
                    addPlatform(clue.pos.x, clue.pos.z, 5.2, 2.4, 5.2);
                    const stepDirX = clue.pos.x > 0 ? -1 : 1;
                    const stepDirZ = clue.pos.z > 0 ? -1 : 1;
                    addPlatform(clue.pos.x + stepDirX * 4.2, clue.pos.z + stepDirZ * 1.2, 3.2, 1.2, 3.2);
                }

                const group = new THREE.Group();
                group.position.set(cpos.x, baseY, cpos.z);

                const pedestal = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.9, 1.2, 1.3, 8),
                    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
                );
                pedestal.position.y = 0.65;
                group.add(pedestal);

                const holo = new THREE.Mesh(
                    new THREE.OctahedronGeometry(0.75, 0),
                    new THREE.MeshBasicMaterial({ color: collected ? 0x10b981 : 0x38bdf8 })
                );
                holo.position.y = 2.3;
                holo.userData.float = true;
                group.add(holo);

                const beam = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.15, 0.5, 16, 8, 1, true),
                    new THREE.MeshBasicMaterial({ color: collected ? 0x10b981 : 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
                );
                beam.position.y = 8;
                group.add(beam);

                districtGroup.add(group);
                interactables.push({
                    type: 'clue',
                    id: clue.id,
                    pos: new THREE.Vector3(cpos.x, baseY, cpos.z),
                    mesh: group,
                    holo,
                    beam,
                    data: clue
                });
            });

            // Moving Security Laser Barrier in front of the Generator
            if (!worldInfo) {
            const laserGroup = new THREE.Group();
            const laserBeam = new THREE.Mesh(
                new THREE.CylinderGeometry(0.14, 0.14, 22, 8),
                new THREE.MeshBasicMaterial({ color: 0xef4444 })
            );
            laserBeam.rotation.z = Math.PI / 2;
            const postL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), platMat);
            postL.position.x = -11;
            const postR = postL.clone();
            postR.position.x = 11;
            laserGroup.add(laserBeam, postL, postR);
            laserGroup.position.set(0, 0.9, -19);
            districtGroup.add(laserGroup);
            lasers.push({ mesh: laserGroup, baseZ: -19, rangeZ: 5.5, speed: 1.5, phase: 0 });
            }

            // Main Energy Generator (North side: x=0, z=-29)
            const isCompleted = save.completedLevels.includes(level.id);
            const genGroup = new THREE.Group();
            const GP = worldInfo ? worldInfo.genPos : { x: 0, z: -29 };
            genGroup.position.set(GP.x, 0, GP.z);

            const genBase = new THREE.Mesh(
                new THREE.CylinderGeometry(3.2, 3.8, 2.2, 12),
                new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
            );
            genBase.position.y = 1.1;
            genGroup.add(genBase);

            const genCore = new THREE.Mesh(
                new THREE.CylinderGeometry(1.5, 1.5, 7.5, 12),
                new THREE.MeshBasicMaterial({ color: isCompleted ? 0x10b981 : 0xf59e0b })
            );
            genCore.position.y = 5.5;
            genGroup.add(genCore);

            const genRing = new THREE.Mesh(
                new THREE.TorusGeometry(2.8, 0.25, 8, 24),
                new THREE.MeshBasicMaterial({ color: isCompleted ? 0x34d399 : 0xef4444 })
            );
            genRing.rotation.x = Math.PI / 2;
            genRing.position.y = 5.5;
            genRing.userData.spin = true;
            genGroup.add(genRing);

            districtGroup.add(genGroup);
            interactables.push({
                type: 'generator',
                id: 'gen_' + level.id,
                pos: new THREE.Vector3(GP.x, 0, GP.z),
                mesh: genGroup,
                core: genCore,
                ring: genRing,
                data: level
            });

            // Reset player at (0, 0) facing North (-Z)
            applyWorldLayout(worldInfo);
            player.pos.set(worldInfo ? worldInfo.spawn.x : 0, 2.2 + (worldInfo && worldInfo.spawn.y || 0), worldInfo ? worldInfo.spawn.z : 0);
            player.vy = 0;
            player.onGround = true;
            player.yaw = worldInfo ? worldInfo.spawn.yaw : 0;
            player.zip = null;
            if (bossFight) endBossFight();
            spawnDrones();
            if (worldInfo && worldInfo.noLab) { mission = null; pendingDoor = null; } else buildMission(level);
            chase = null; pendingChase = false; document.getElementById('hud-chase').classList.add('hidden');
            if (worldInfo && worldInfo.noChase) radioLights = []; else buildRadio(level);
            buildMission2(level);
            buildNpcs(level);
            buildBossBeacon(level);
            if (player.swing) endSwing(0); player.mom = new THREE.Vector3();
            spawnGang();
            race = null; raceCourse = null; pendingRace = false; document.getElementById('hud-race').classList.add('hidden');
            player.pitch = 0;

            updateHUD();
        }

        // =====================================================================
        // 4. PLAYER FIRST-PERSON MOVEMENT, JUMP & CONTROLS
        // =====================================================================
        const player = {
            pos: new THREE.Vector3(0, 2.2, 0),
            vy: 0,
            onGround: true,
            eyeHeight: 2.2,
            yaw: 0,
            pitch: 0,
            speed: 13
        };

        const appState = {
            started: false,
            modalOpen: false,
            nearbyInteractable: null
        };

        function triggerJump() {
            if (!appState.started || appState.modalOpen) return;
            if (player.swing) { endSwing(4); return; }
            if (player.onGround || ((player.groundT || 0) < 0.13 && player.vy <= 0)) {
                player.vy = 13.8 * (gadgetOn('fjader') ? 1.22 : 1);
                player.onGround = false; player.groundT = 1;
                audio.playJump();
            } else player.jumpBuf = 0.16;
        }

        const keys = {};
        window.addEventListener('keydown', (e) => {
            keys[e.code] = true;
            if (!appState.started) return;

            const victoryOpen = !document.getElementById('modal-victory').classList.contains('hidden');
            if ((e.code === 'Escape' || e.code === 'Enter') && victoryOpen) {
                e.preventDefault();
                document.getElementById('btn-victory-continue').click();
                return;
            }
            const nextBtn = document.getElementById('btn-next-question');
            if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !document.getElementById('modal-math').classList.contains('hidden') && !nextBtn.classList.contains('hidden')) {
                e.preventDefault();
                nextBtn.click();
                return;
            }

            if (e.code === 'Escape' && appState.modalOpen) {
                closeNonBlockingModals();
                return;
            }
            if (appState.modalOpen) return;

            if (e.code === 'Space') {
                e.preventDefault();
                triggerJump();
            } else if (/^Digit[1-5]$/.test(e.code)) {
                selectWeaponIndex(Number(e.code.slice(5)) - 1);
            } else if (e.code === 'KeyX') {
                e.preventDefault();
                if (!e.repeat) { firing = true; shootWeb(); }
            } else if (e.code === 'KeyG') {
                e.preventDefault();
                webZip();
            } else if (e.code === 'KeyJ') {
                e.preventDefault();
                openDojo();
            } else if (e.code === 'KeyP') {
                e.preventDefault();
                openCode();
            } else if (e.code === 'KeyL') {
                e.preventDefault();
                startRefillSession();
            } else if (e.code === 'KeyK') {
                e.preventDefault();
                openShop();
            } else if (e.code === 'KeyB') {
                e.preventDefault();
                openBegrepp();
            } else if (e.code === 'KeyF' && appState.nearbyInteractable) {
                e.preventDefault();
                triggerInteraction(appState.nearbyInteractable);
            } else if (e.code === 'KeyM') {
                e.preventDefault();
                openMapModal();
            }
        });

        window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyX') firing = false; if (e.code === 'KeyV' && player.swing) endSwing(0); });

        // Drag-to-look with mouse on canvas
        let isDraggingMouse = false;
        let lastMouseX = 0, lastMouseY = 0;

        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('mousedown', (e) => {
            if (!appState.started || appState.modalOpen) return;
            audio.init();
            if (lockWanted() && document.pointerLockElement !== canvas) {
                try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { lockFailed = true; }); } catch (err) { lockFailed = true; }
                clickStart = null; return;
            }
            if (document.pointerLockElement === canvas) {
                if (e.button === 2) webZip(); else if (e.button === 0) { firing = true; shootWeb(); }
                return;
            }
            if (e.button === 2) { webZip(); return; }
            isDraggingMouse = true;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
            clickStart = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDraggingMouse || appState.modalOpen) return;
            const dx = e.clientX - lastMouseX;
            const dy = e.clientY - lastMouseY;
            player.yaw -= dx * 0.005;
            player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.004, -0.75, 0.75);
            if (clickStart) clickStart.moved += Math.abs(dx) + Math.abs(dy);
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        let clickStart = null;
        window.addEventListener('mouseup', (e) => { if (e.button === 0) firing = false; });
        window.addEventListener('wheel', (e) => { if (!appState.started || appState.modalOpen || document.pointerLockElement !== canvas) return; cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
        let lockFailed = false;
        const finePointer = !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        function lockWanted() { return finePointer && !lockFailed && !!canvas.requestPointerLock && save.settings.mouseLock !== false; }
        document.addEventListener('pointerlockerror', () => { lockFailed = true; });
        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement !== canvas || appState.modalOpen) return;
            const sens = 0.0022 * (save.settings.mouseSens || 1);
            player.yaw -= (e.movementX || 0) * sens;
            player.pitch = THREE.MathUtils.clamp(player.pitch - (e.movementY || 0) * sens, -1.1, 1.1);
        });
        function refreshLockHint() {
            const el = document.getElementById('lock-hint'); if (!el) return;
            const show = appState.started && !appState.modalOpen && lockWanted() && document.pointerLockElement !== canvas;
            if (show === el.classList.contains('hidden')) el.classList.toggle('hidden', !show);
            if (appState.modalOpen && document.pointerLockElement === canvas) document.exitPointerLock();
        }
        window.addEventListener('mouseup', (e) => {
            isDraggingMouse = false;
            // Ett kort klick utan att dra = skjut nät
            if (clickStart && e.target === canvas && clickStart.moved < 6 && performance.now() - clickStart.t < 350 && appState.started && !appState.modalOpen) shootWeb();
            clickStart = null;
        });

        // Mobile Joystick & Touch Look
        const joyZone = document.getElementById('mobile-joystick-zone');
        const joyKnob = document.getElementById('mobile-joystick-knob');
        const touch = { x: 0, y: 0, joyId: null, camId: null, lastX: 0, lastY: 0 };

        function updateJoy(t) {
            const rect = joyZone.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = rect.width * 0.35;
            let dx = t.clientX - cx;
            let dy = t.clientY - cy;
            const d = Math.hypot(dx, dy);
            if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
            joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            touch.x = dx / maxR;
            touch.y = dy / maxR;
        }

        joyZone.addEventListener('touchstart', (e) => {
            e.preventDefault(); e.stopPropagation(); audio.init();
            if (touch.joyId !== null) return;
            touch.joyId = e.changedTouches[0].identifier;
            updateJoy(e.changedTouches[0]);
        }, { passive: false });

        joyZone.addEventListener('touchmove', (e) => {
            e.preventDefault(); e.stopPropagation();
            for (const t of e.changedTouches) {
                if (t.identifier === touch.joyId) updateJoy(t);
            }
        }, { passive: false });

        function endJoy(e) {
            for (const t of e.changedTouches) {
                if (t.identifier === touch.joyId) {
                    touch.joyId = null; touch.x = 0; touch.y = 0;
                    joyKnob.style.transform = 'translate(0px, 0px)';
                }
            }
        }
        joyZone.addEventListener('touchend', endJoy);
        joyZone.addEventListener('touchcancel', endJoy);

        canvas.addEventListener('touchstart', (e) => {
            if (!appState.started || appState.modalOpen) return;
            audio.init();
            for (const t of e.changedTouches) {
                if (t.identifier !== touch.joyId && touch.camId === null) {
                    touch.camId = t.identifier;
                    touch.lastX = t.clientX;
                    touch.lastY = t.clientY;
                }
            }
        }, { passive: true });

        canvas.addEventListener('touchmove', (e) => {
            if (!appState.started || appState.modalOpen) return;
            for (const t of e.changedTouches) {
                if (t.identifier === touch.camId) {
                    player.yaw -= (t.clientX - touch.lastX) * 0.0065;
                    player.pitch = THREE.MathUtils.clamp(player.pitch - (t.clientY - touch.lastY) * 0.005, -0.75, 0.75);
                    touch.lastX = t.clientX;
                    touch.lastY = t.clientY;
                }
            }
        }, { passive: true });

        function endCam(e) {
            for (const t of e.changedTouches) {
                if (t.identifier === touch.camId) touch.camId = null;
            }
        }
        canvas.addEventListener('touchend', endCam);
        canvas.addEventListener('touchcancel', endCam);

        window.addEventListener('blur', () => {
            for (const k in keys) keys[k] = false;
            isDraggingMouse = false;
            touch.joyId = null; touch.camId = null; touch.x = 0; touch.y = 0;
            joyKnob.style.transform = 'translate(0px, 0px)';
        });

        // =====================================================================
        // 5. CLUE FORMATTING, INTERACTIONS & MATH SESSION ENGINE
        // =====================================================================
        function escHtml(s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function showToast(msg, bgClass = 'bg-slate-900/95') {
            const c = document.getElementById('toast-container');
            const el = document.createElement('div');
            el.className = `${bgClass} text-white px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold shadow-2xl border border-white/25 transition-all duration-300`;
            el.textContent = msg;
            c.appendChild(el);
            setTimeout(() => {
                el.style.opacity = '0';
                setTimeout(() => el.remove(), 300);
            }, 2800);
        }

        function formatClueTextHtml(rawText) {
            const safe = String(rawText || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            if (!safe.includes('•')) {
                return `<p>${safe}</p>`;
            }
            const colonIdx = safe.indexOf(':');
            const lead = colonIdx > -1 && colonIdx < 60 ? safe.slice(0, colonIdx + 1) : '';
            const rest = lead ? safe.slice(colonIdx + 1) : safe;
            const items = rest.split('•').map(s => s.trim()).filter(Boolean);
            const pills = items.map(item =>
                `<span class="inline-block whitespace-nowrap px-3 py-1.5 rounded-xl bg-slate-800/95 border border-cyan-400/35 text-cyan-200 font-bold text-xs sm:text-sm">${item}</span>`
            ).join('');
            return `${lead ? `<p class="text-slate-200">${lead}</p>` : ''}<div class="flex flex-wrap gap-2 pt-1">${pills}</div>`;
        }

        function triggerInteraction(obj) {
            audio.playScan();
            if (obj.onUse) { obj.onUse(obj); return; }
            if (obj.type === 'clue') {
                openClueModal(obj);
            } else if (obj.type === 'generator') {
                startGeneratorSession(activeLevel);
            }
        }

        function openClueModal(clueObj) {
            appState.modalOpen = true;
            const clue = clueObj.data;
            if (!save.collectedClues.includes(clue.id)) {
                save.collectedClues.push(clue.id);
                persistSave();
                if (clueObj.holo) clueObj.holo.material.color.setHex(0x10b981);
                if (clueObj.beam) clueObj.beam.material.color.setHex(0x10b981);
                updateHUD();
            }
            document.getElementById('clue-title').textContent = clue.title;
            document.getElementById('clue-body').innerHTML = formatClueTextHtml(clue.text);
            document.getElementById('modal-clue').classList.remove('hidden');
        }

        // Math Session State
        let mathQueue = [];       // [{ level, skill }]
        let mathMode = 'generator'; // 'generator' | 'review'
        let mathDone = 0;           // antal uppgifter som eleven klarat och gått vidare från
        let currentSkillItem = null;
        let currentTask = null;
        let currentHintsShown = 0;
        let currentAttemptNo = 0;
        let currentLadder = [];
        let solutionShown = false;
        let questionLocked = false;
        let victoryTarget = null;

        function updateProgressPill() {
            const total = mathDone + 1 + mathQueue.length;
            document.getElementById('math-progress-pill').textContent = `${Math.min(mathDone + 1, total)} / ${total}`;
        }

        const GEN_SIZE = 6;
        function skillsCracked(level) {
            const sk = level.skills || [];
            return { done: sk.filter(x => ((save.skillStats[x.skillId] || {}).correct || 0) > 0).length, total: sk.length };
        }
        // Otränat först (i distriktets ordning), sedan svagast/förfallet, sedan slumpat
        function pickGeneratorSkills(skills) {
            if (skills.length <= GEN_SIZE) return skills.slice();
            const now = Date.now();
            const st = (sk) => save.skillStats[sk.skillId] || { box: 0, correct: 0, nextDue: 0 };
            const fresh = skills.filter(sk => !(st(sk).correct > 0));
            const rest = skills.filter(sk => st(sk).correct > 0)
                .map(sk => [((st(sk).nextDue || 0) <= now ? 0 : 10) + (st(sk).box || 0) + Math.random(), sk])
                .sort((a, b) => a[0] - b[0]).map(x => x[1]);
            const pickN = fresh.slice(0, 4).concat(rest).concat(fresh.slice(4)).slice(0, GEN_SIZE);
            return pickN.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        }
        function startGeneratorSession(level) {
            const skills = level.skills || [];
            if (skills.length === 0) return;
            mathMode = 'generator';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            mathQueue = akMix(pickGeneratorSkills(skills).map(sk => ({ level, skill: sk })));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '⚡ GENERATOR-KOD';
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }

        function startSpacedReviewSession() {
            const shuffled = (arr) => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
            let due = shuffled(getDueSkillsForReview())
                .sort((a, b) => (a.stat.box - b.stat.box) || (a.stat.nextDue - b.stat.nextDue));
            if (due.length === 0) {
                // Inget förfallet: blanda delmoment från avklarade distrikt + nuvarande
                const pool = [];
                getAllLevelsSorted().forEach(lvl => {
                    if (save.completedLevels.includes(lvl.id) || lvl.id === activeLevel.id) {
                        (lvl.skills || []).forEach(sk => pool.push({ level: lvl, skill: sk }));
                    }
                });
                due = shuffled(pool).slice(0, 4);
            }
            mathMode = 'review';
            mathQueue = due.slice(0, 6).map(d => ({ level: d.level, skill: d.skill }));
            mathDone = 0;
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🔁 DAGENS REPETITION';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }

        function loadNextMathQuestion() {
            if (mathQueue.length === 0) {
                finishMathSession();
                return;
            }
            currentSkillItem = mathQueue.shift();
            akTouched.push(currentSkillItem);
            currentNiva = effNiva(currentSkillItem.skill.skillId);
            currentTask = currentSkillItem.skill.generate({ niva: currentNiva });
            currentTask = rsMaybe(currentTask, currentSkillItem);
            currentHintsShown = 0;
            currentAttemptNo = 0;
            currentLadder = buildLadder(currentTask);
            solutionShown = false;
            if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
            questionLocked = false;

            updateProgressPill();
            document.getElementById('math-skill-title').textContent = (currentSkillItem.grund ? '🎓 Grunden: ' : '') + (currentTask && currentTask.reason ? '🧠 Resonera · ' : '') + currentSkillItem.skill.name;
            document.getElementById('math-prompt').textContent = currentTask.prompt;
            document.getElementById('math-prompt').style.whiteSpace = 'pre-line';

            const vis = document.getElementById('math-visual');
            if (currentTask.visualHtml) {
                vis.innerHTML = currentTask.visualHtml;
                vis.classList.remove('hidden');
            } else {
                vis.innerHTML = '';
                vis.classList.add('hidden');
            }

            akShowModel(vis);

            // Input vs Choices
            const form = document.getElementById('math-form');
            const input = document.getElementById('math-answer-input');
            const unitLbl = document.getElementById('math-unit-label');
            const grid = document.getElementById('math-choices-grid');

            if (currentTask.inputType === 'choice' && Array.isArray(currentTask.choices)) {
                form.classList.add('hidden');
                grid.classList.remove('hidden');
                grid.innerHTML = '';
                currentTask.choices.forEach(ch => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'btn-game py-3 px-4 rounded-xl bg-slate-800 hover:bg-blue-600 border border-white/20 text-sm font-bold text-white text-left';
                    b.textContent = ch;
                    b.onclick = () => evaluateAnswer(ch);
                    grid.appendChild(b);
                });
            } else {
                grid.classList.add('hidden');
                form.classList.remove('hidden');
                input.value = '';
                input.disabled = false;
                input.setAttribute('inputmode', currentTask.inputType === 'number' ? 'decimal' : 'text');
                input.placeholder = currentTask.inputType === 'number' ? 'Skriv ditt svar här...' : 'Skriv ditt svar (bokstäver går bra)...';
                const negBtn = document.getElementById('btn-math-negate');
                negBtn.classList.toggle('hidden', currentTask.inputType !== 'number');
                negBtn.disabled = false;
                document.getElementById('btn-math-submit').disabled = false;
                if (currentTask.unit) {
                    unitLbl.textContent = currentTask.unit;
                    unitLbl.classList.remove('hidden');
                } else {
                    unitLbl.classList.add('hidden');
                }
                setTimeout(() => input.focus(), 60);
            }

            ivMount(vis);

            // Reset Handbook & Support Tabs
            document.getElementById('math-handbook-box').innerHTML = (currentSkillItem.skill.handbookHtml || '<p>Ingen handbokstext tillgänglig.</p>') + begreppForSkillHtml(currentSkillItem.skill.skillId);
            setSupportTab('hints');
            clearScratchpad();

            // Reset Feedback & Hints
            const fb = document.getElementById('math-feedback-box');
            fb.classList.add('hidden');
            fb.innerHTML = '';
            document.getElementById('math-hints-list').innerHTML = '';
            renderLadderButton();
            document.getElementById('btn-next-question').classList.add('hidden');
        }


        // =====================================================================
        // STÖDTRAPPA I FEM STEG
        // Steg: 1 Tänk så här · 2 Ställ upp / visa modellen · 3 Liknande exempel ·
        //       4 Tillsammans (interaktiva delsteg) · 5 Visa lösningen
        // Moduler i format v1 (hints: 3 strängar) ger steg 1, 2 och 5.
        // Format v2 kan dessutom ge: modelStep (html), workedExample (html),
        // steps ([{ label, answer }]).
        // =====================================================================
        function buildLadder(task) {
            const h = Array.isArray(task.hints) ? task.hints.filter(Boolean) : [];
            const ladder = [];
            if (h.length) ladder.push({ name: 'Tänk så här', kind: 'text', text: h[0] });
            if (task.modelStep) ladder.push({ name: 'Visa modellen', kind: 'html', html: (h.length >= 3 ? `<div class="mb-1">${escHtml(h[1])}</div>` : '') + task.modelStep });
            else if (h.length >= 3) ladder.push({ name: 'Ställ upp', kind: 'text', text: h[1] });
            if (task.workedExample) ladder.push({ name: 'Liknande exempel', kind: 'html', html: task.workedExample });
            if (Array.isArray(task.steps) && task.steps.length) ladder.push({ name: 'Räkna tillsammans', kind: 'steps', steps: task.steps });
            if (h.length >= 2) ladder.push({ name: 'Visa lösningen', kind: 'text', text: h[h.length - 1], solution: true });
            return ladder;
        }

        function renderLadderButton() {
            const btn = document.getElementById('btn-show-hint');
            if (currentHintsShown >= currentLadder.length) {
                btn.disabled = true;
                btn.textContent = currentLadder.length ? '✓ Alla stödsteg visas' : 'Inga stödsteg för den här uppgiften';
                return;
            }
            btn.disabled = questionLocked;
            const next = currentLadder[currentHintsShown];
            btn.textContent = `💡 Stödsteg ${currentHintsShown + 1} av ${currentLadder.length}: ${next.name}`;
        }

        function looseNorm(v) {
            return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
        }

        function showNextLadderStep() {
            if (!currentTask || currentHintsShown >= currentLadder.length) return;
            const step = currentLadder[currentHintsShown];
            currentHintsShown++;
            if (step.solution) solutionShown = true;

            const el = document.createElement('div');
            el.className = 'bg-amber-950/50 border border-amber-400/40 rounded-xl px-3 py-2 text-xs sm:text-sm text-amber-100';
            const head = document.createElement('div');
            head.className = 'flex items-center justify-between gap-2 mb-1';
            head.innerHTML = `<b class="text-amber-300">Steg ${currentHintsShown}: ${escHtml(step.name)}</b>`;
            el.appendChild(head);

            if (step.kind === 'text') {
                const p = document.createElement('div');
                p.textContent = step.text;
                el.appendChild(p);
                const rb = document.createElement('button');
                rb.type = 'button';
                rb.title = 'Läs upp';
                rb.className = 'btn-game px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-cyan-700 text-xs';
                rb.textContent = '🔊';
                rb.onclick = () => speech.say(step.text);
                head.appendChild(rb);
            } else if (step.kind === 'html') {
                const d = document.createElement('div');
                d.innerHTML = step.html;
                el.appendChild(d);
            } else if (step.kind === 'steps') {
                const wrap = document.createElement('div');
                wrap.className = 'space-y-1.5 mt-1';
                step.steps.forEach(s => {
                    const row = document.createElement('label');
                    row.className = 'flex items-center gap-2';
                    const lab = document.createElement('span');
                    lab.className = 'flex-1';
                    lab.textContent = s.label;
                    const inp = document.createElement('input');
                    inp.type = 'text';
                    inp.setAttribute('inputmode', 'decimal');
                    inp.className = 'w-24 px-2 py-1 rounded-lg bg-slate-950 border border-amber-400/50 text-white font-bold text-center';
                    const mark = document.createElement('span');
                    mark.className = 'w-5 font-bold';
                    inp.addEventListener('input', () => {
                        const u = looseNorm(inp.value), a = looseNorm(s.answer);
                        const ok = u === a || (u !== '' && /^[-+]?\d+(\.\d+)?$/.test(u) && /^[-+]?\d+(\.\d+)?$/.test(a) && Math.abs(Number(u) - Number(a)) < 1e-9);
                        mark.textContent = u === '' ? '' : (ok ? '✓' : '✗');
                        mark.className = 'w-5 font-bold ' + (ok ? 'text-emerald-400' : 'text-red-400');
                    });
                    row.appendChild(lab); row.appendChild(inp); row.appendChild(mark);
                    wrap.appendChild(row);
                });
                el.appendChild(wrap);
            }
            document.getElementById('math-hints-list').appendChild(el);
            renderLadderButton();
            if (step.solution && !questionLocked) {
                showToast('Du har sett lösningen – en liknande uppgift med nya tal kommer senare.', 'bg-amber-700/95');
            }
        }

        // =====================================================================
        // UPPLÄSNING (webbläsarens svenska röst)
        // =====================================================================
        // Översätter mattesymboler till ord innan uppläsning: 3 · 4 → "3 gånger 4",
        // 3/4 → "3 fjärdedelar", −5 → "minus 5", 12 m² → "12 kvadratmeter", 90° → "90 grader"
        const FRAC_NAMES = { 2: ['halv', 'halva'], 3: ['tredjedel', 'tredjedelar'], 4: ['fjärdedel', 'fjärdedelar'], 5: ['femtedel', 'femtedelar'], 6: ['sjättedel', 'sjättedelar'], 7: ['sjundedel', 'sjundedelar'], 8: ['åttondel', 'åttondelar'], 9: ['niondel', 'niondelar'], 10: ['tiondel', 'tiondelar'], 12: ['tolftedel', 'tolftedelar'], 100: ['hundradel', 'hundradelar'], 1000: ['tusendel', 'tusendelar'] };
        function fracWords(n, d) {
            const names = FRAC_NAMES[Number(d)];
            if (!names) return `${n} delat med ${d}`;
            if (Number(n) === 1) return Number(d) === 2 ? 'en halv' : `en ${names[0]}`;
            return `${n} ${names[1]}`;
        }
        function speakable(t) {
            return String(t || '')
                .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
                .replace(/km\/h/g, ' kilometer i timmen')
                .replace(/(\d)\s*(cm|dm|mm|km|m)²/g, (m0, d, u) => `${d} kvadrat${({ cm: 'centimeter', dm: 'decimeter', mm: 'millimeter', km: 'kilometer', m: 'meter' })[u]}`)
                .replace(/(\d)\s*(cm|dm|m)³/g, (m0, d, u) => `${d} kubik${({ cm: 'centimeter', dm: 'decimeter', m: 'meter' })[u]}`)
                .replace(/(\d)\s*°/g, '$1 grader')
                .replace(/(^|[^\d/])(\d{1,3})\s*\/\s*(\d{1,4})(?![\d/])/g, (m0, pre, n, d) => `${pre}${fracWords(n, d)}`)
                .replace(/(\d)\s*[·×]\s*(\d)/g, '$1 gånger $2').replace(/[·×]/g, ' gånger ')
                .replace(/(\d)\s*\/\s*(\d)/g, '$1 delat med $2')
                .replace(/[−–](?=\s*\d)/g, ' minus ').replace(/(^|[\s(])-(?=\d)/g, '$1minus ')
                .replace(/(\d),(\d)/g, '$1 komma $2')
                .replace(/=/g, ' är lika med ').replace(/%/g, ' procent').replace(/≈/g, ' ungefär ')
                .replace(/²/g, ' i kvadrat').replace(/³/g, ' i kubik').replace(/\bh\b/g, 'timmar')
                .replace(/\s+/g, ' ').trim();
        }
        const speech = {
            ok: typeof window !== 'undefined' && 'speechSynthesis' in window,
            voice: null,
            pickVoice() {
                if (!this.ok) return;
                const vs = window.speechSynthesis.getVoices() || [];
                this.voice = vs.find(v => /^sv/i.test(v.lang)) || null;
            },
            say(text) {
                if (!this.ok) { showToast('Uppläsning stöds inte i den här webbläsaren.', 'bg-red-600/90'); return; }
                try {
                    window.speechSynthesis.cancel();
                    if (!this.voice) this.pickVoice();
                    const u = new SpeechSynthesisUtterance(speakable(text));
                    u.lang = 'sv-SE';
                    if (this.voice) u.voice = this.voice;
                    u.rate = 0.92;
                    window.speechSynthesis.speak(u);
                } catch (e) {}
            }
        };
        if (speech.ok) { try { window.speechSynthesis.onvoiceschanged = () => speech.pickVoice(); } catch (e) {} }

        // =====================================================================
        // FLAGGADE UPPGIFTER
        // =====================================================================
        function addFlag(f) {
            if (save.flags.some(x => x.prompt === f.prompt)) return false;
            f.ts = Date.now();
            save.flags.unshift(f);
            if (save.flags.length > 100) save.flags.pop();
            persistSave();
            return true;
        }

        function setSupportTab(tabName) {
            const hintsPanel = document.getElementById('math-hints-panel');
            const padBox = document.getElementById('math-scratchpad-box');
            const hbBox = document.getElementById('math-handbook-box');

            const tHints = document.getElementById('tab-support-hints');
            const tPad = document.getElementById('btn-toggle-scratchpad');
            const tHb = document.getElementById('btn-toggle-handbook');

            hintsPanel.classList.toggle('hidden', tabName !== 'hints');
            padBox.classList.toggle('hidden', tabName !== 'pad');
            padBox.classList.toggle('flex', tabName === 'pad');
            hbBox.classList.toggle('hidden', tabName !== 'handbook');

            const base = 'btn-game py-2 px-2 rounded-xl text-xs font-bold border ';
            tHints.className = base + (tabName === 'hints' ? 'bg-amber-500/25 border-amber-400/70 text-amber-200' : 'bg-slate-800/80 border-white/15 text-slate-300');
            tPad.className = base + (tabName === 'pad' ? 'bg-purple-600/45 border-purple-400/80 text-purple-100' : 'bg-slate-800/80 border-white/15 text-slate-300');
            tHb.className = base + (tabName === 'handbook' ? 'bg-blue-600/45 border-blue-400/80 text-blue-100' : 'bg-slate-800/80 border-white/15 text-slate-300');
        }

        const NUMERIC_RE = /^[-+]?\d+(\.\d+)?$/;
        function normalizeAnswer(val) {
            let s = String(val == null ? '' : val).trim().toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(',', '.');
            if (currentTask && currentTask.inputType === 'number') {
                // Tillåt att eleven skriver enheten efter talet: "12 kr", "45min", "30 %", "18 m²"
                s = s.replace(/^([-+]?\d+(?:\.\d+)?)[a-zåäö²³%°]+\.?$/, '$1');
            }
            return s;
        }

        function evaluateAnswer(rawAnswer) {
            if (questionLocked) return;
            const userClean = normalizeAnswer(rawAnswer);
            const expectedClean = normalizeAnswer(currentTask.correctAnswer);

            let isCorrect = (userClean === expectedClean);
            if (!isCorrect && Array.isArray(currentTask.acceptAnswers)) isCorrect = currentTask.acceptAnswers.some(a => normalizeAnswer(a) === userClean);
            if (!isCorrect && currentTask.inputType === 'number' && NUMERIC_RE.test(userClean) && NUMERIC_RE.test(expectedClean)) {
                // Strikt jämförelse: "3/8" eller "7x" räknas inte som 3 resp. 7
                if (Math.abs(Number(userClean) - Number(expectedClean)) < 0.001) isCorrect = true;
            }

            recordAttempt(currentSkillItem.skill, currentTask, rawAnswer, isCorrect, solutionShown ? 3 : Math.min(currentHintsShown, 2), currentAttemptNo);
            currentAttemptNo++;

            const fb = document.getElementById('math-feedback-box');
            fb.classList.remove('hidden');

            const choiceBtns = Array.from(document.querySelectorAll('#math-choices-grid button'));
            const chosenBtn = choiceBtns.find(b => b.textContent === rawAnswer);

            if (isCorrect) {
                questionLocked = true;
                document.getElementById('math-answer-input').disabled = true;
                document.getElementById('btn-math-submit').disabled = true;
                document.getElementById('btn-math-negate').disabled = true;
                document.getElementById('btn-show-hint').disabled = true;
                choiceBtns.forEach(b => { b.disabled = true; });
                if (chosenBtn) chosenBtn.className = 'btn-game py-3 px-4 rounded-xl bg-emerald-600 border border-emerald-300 text-sm font-bold text-white text-left';
                audio.playSuccess();
                addXP((currentAttemptNo <= 1 && currentHintsShown === 0 ? 10 : currentAttemptNo <= 1 ? 6 : 2) + (mathMode === 'review' || mathMode === 'boss' || mathMode === 'bossshield' ? 4 : 0));
                addFluid(currentAttemptNo <= 1 && currentHintsShown === 0 ? 12 : currentAttemptNo <= 1 ? 8 : 4);
                bumpSolved();
                if (mathMode === 'boss' && !solutionShown) bossHit();
                if (mathMode === 'bossshield' && bossFight) { bossFight.bombCharge += solutionShown ? 0.5 : 1; bossChargeHit(); }

                if (solutionShown && !mathQueue.includes(currentSkillItem)) {
                    // Behövde hela lösningen -> samma delmoment igen senare med nya tal
                    mathQueue.push(currentSkillItem);
                    updateProgressPill();
                    fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-amber-950/60 border-amber-400/60 text-amber-200';
                    fb.innerHTML = '✅ Rätt! Eftersom du använde steg-för-steg-lösningen kommer en liknande uppgift med <b>nya tal</b> senare så att du får visa att det sitter!';
                } else if (solutionShown) {
                    fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-amber-950/60 border-amber-400/60 text-amber-200';
                    fb.innerHTML = '✅ Rätt! Eftersom du använde steg-för-steg-lösningen kommer en liknande uppgift med <b>nya tal</b> senare så att du får visa att det sitter!';
                } else {
                    fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-emerald-950/70 border-emerald-400/70 text-emerald-200';
                    fb.innerHTML = currentAttemptNo > 1
                        ? '✅ Rätt nu! Samma typ av uppgift kommer tillbaka senare i passet med nya tal.'
                        : (currentHintsShown === 0
                            ? '⚡ HELT RÄTT UTAN LEDTRÅDAR! Säkerhetskrets knäckt!'
                            : '✅ RÄTT SVAR! Bra jobbat med stödet!');
                }
                document.getElementById('btn-next-question').classList.remove('hidden');
            } else {
                audio.playError();
                let diag = null;
                try {
                    if (typeof currentTask.detectMisconception === 'function') {
                        diag = currentTask.detectMisconception(rawAnswer);
                    }
                } catch (e) {}

                if (chosenBtn) {
                    chosenBtn.disabled = true;
                    chosenBtn.className = 'btn-game py-3 px-4 rounded-xl bg-red-950/70 border border-red-400/60 text-sm font-bold text-red-200 text-left line-through opacity-70';
                }
                fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-red-950/70 border-red-400/70 text-red-200';
                fb.innerHTML = `❌ Inte riktigt rätt än! ${diag ? `<br><span class="text-amber-300">Tips: ${escHtml(diag)}</span>` : 'Testa gärna en ledtråd eller öppna "📖 Lär dig" till höger och försök igen!'}`;
                // Samma delmoment kommer tillbaka senare i passet med nya tal
                if (!mathQueue.includes(currentSkillItem)) {
                    mathQueue.push(currentSkillItem);
                }
                updateProgressPill();
            }
            akAfterEval();
            ptAfterEval();
            lsMaybe();
        }

        function finishMathSession() {
            document.getElementById('modal-math').classList.add('hidden');
            markPlayedToday();
            refreshMetaHud();
            const akT = akTouched; akTouched = []; rsSession = 0;
            if (mathMode === 'akademi') { akFinish(); return; }
            if (mathMode === 'side') { finishSideQuest(); return; }
            if (mathMode === 'bossretry') { finishBossRetry(); return; }
            if (mathMode === 'veckans') { finishWeekly(); return; }
            if (!akSkipRoute && (mathMode === 'generator' || mathMode === 'review') && akRouteAfter(akT)) return;
            akSkipRoute = false;
            if (mathMode === 'review') {
                appState.modalOpen = false;
                audio.playSuccess();
                showToast('🔁 Dagens repetition klar! Ditt långtidsminne har stärkts!', 'bg-emerald-600/95');
                return;
            }
            if (mathMode === 'boss') { bossDefeated(); return; }
            if (mathMode === 'bossshield') { endShieldSession(); return; }
            if (mathMode === 'van') { appState.modalOpen = false; chaseWin(); return; }
            if (mathMode === 'door') { appState.modalOpen = false; const d = pendingDoor; pendingDoor = null; if (d) openDoor(d); return; }
            if (mathMode === 'refill') {
                appState.modalOpen = false;
                audio.playSuccess();
                showToast(`⏱️ Speltid: ${ptFmt(save.playSec)}. ${pendingBoss ? 'Nu kommer bossen!' : 'Ut och spela!'}`, 'bg-emerald-600/95');
                if (pendingBoss) { const L = pendingBoss; pendingBoss = null; setTimeout(() => startBossFight(L), 900); }
                if (pendingChase) { pendingChase = false; setTimeout(startChase, 900); }
                if (pendingRace) { pendingRace = false; setTimeout(startRace, 900); }
                return;
            }

            // Alla delmoment i distriktet måste ha klarats minst en gång innan generatorn stängs av
            const cr = skillsCracked(activeLevel);
            if (cr.done < cr.total && !save.completedLevels.includes(activeLevel.id)) {
                appState.modalOpen = false;
                persistSave();
                audio.playSuccess();
                showToast(`⚡ Bra jobbat! ${cr.done} av ${cr.total} koder i ${activeLevel.districtName} är knäckta. Gå till generatorn igen (tryck F) för att knäcka resten – sedan öppnas vägen till bossen.`, 'bg-cyan-700/95');
                return;
            }
            // Generator Completed!
            if (!save.completedLevels.includes(activeLevel.id)) {
                save.completedLevels.push(activeLevel.id);
            }
            const levels = getAllLevelsSorted();
            const curIdx = levels.findIndex(l => l.id === activeLevel.id);
            const nextLevel = levels[curIdx + 1] || null;
            const savedIdx = levels.findIndex(l => l.id === save.currentLevelId);
            // Flytta bara fram "längst kommen" – att spela om ett gammalt distrikt får inte backa sparningen
            if (nextLevel && curIdx + 1 > savedIdx) {
                save.currentLevelId = nextLevel.id;
            }
            victoryTarget = activeLevel;
            persistSave();

            audio.playSuccess();
            const Bv = bossFor(activeLevel);
            document.getElementById('victory-title').textContent = 'GENERATORN AVSTÄNGD!';
            document.getElementById('victory-body').textContent = `Vägen till ${Bv.name} är öppen! ${m2Obj ? 'Gör distriktets uppdrag och möt sedan bossen' : 'Följ det gula ljuset till bossen'} – besegra den för att rädda ${activeLevel.districtName}.`;
            document.getElementById('btn-victory-continue').textContent = `FORTSÄTT I ${activeLevel.districtName.toUpperCase()} →`;
            document.getElementById('modal-victory').classList.remove('hidden');
        }

        // =====================================================================
        // 6. SCRATCHPAD (CANVAS DRAWING)
        // =====================================================================
        const padCanvas = document.getElementById('scratchpad-canvas');
        const padCtx = padCanvas.getContext('2d');
        let padDrawing = false;
        let padEraser = false;

        function clearScratchpad() {
            padCtx.clearRect(0, 0, padCanvas.width, padCanvas.height);
        }

        function getPadPos(e) {
            const rect = padCanvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return {
                x: (clientX - rect.left) * (padCanvas.width / rect.width),
                y: (clientY - rect.top) * (padCanvas.height / rect.height)
            };
        }

        function startPad(e) {
            e.preventDefault();
            padDrawing = true;
            const p = getPadPos(e);
            padCtx.beginPath();
            padCtx.moveTo(p.x, p.y);
        }
        function movePad(e) {
            if (!padDrawing) return;
            e.preventDefault();
            const p = getPadPos(e);
            padCtx.lineWidth = padEraser ? 18 : 3;
            padCtx.lineCap = 'round';
            padCtx.strokeStyle = padEraser ? '#020617' : '#38bdf8';
            padCtx.lineTo(p.x, p.y);
            padCtx.stroke();
        }
        function endPad() { padDrawing = false; }

        padCanvas.addEventListener('mousedown', startPad);
        padCanvas.addEventListener('mousemove', movePad);
        window.addEventListener('mouseup', endPad);
        padCanvas.addEventListener('touchstart', startPad, { passive: false });
        padCanvas.addEventListener('touchmove', movePad, { passive: false });
        padCanvas.addEventListener('touchend', endPad);

        // =====================================================================
        // 7. HUD, RADAR, MAP, CLUE LOG & TEACHER VIEW
        // =====================================================================
        function updateHUD() {
            const levels = getAllLevelsSorted();
            const idx = levels.findIndex(l => l.id === activeLevel.id) + 1;
            document.getElementById('hud-district-badge').textContent = `LEVEL ${idx} / ${levels.length}`;
            document.getElementById('hud-lgr-topic').textContent = activeLevel.lgrTopic;
            document.getElementById('hud-district-title').textContent = activeLevel.districtName;

            const totalClues = (activeLevel.clues || []).length;
            const foundClues = (activeLevel.clues || []).filter(c => save.collectedClues.includes(c.id)).length;
            document.getElementById('hud-clues-count').textContent = `🔍 Ledtrådar: ${foundClues}/${totalClues}`;

            const done = save.completedLevels.includes(activeLevel.id);
            const genEl = document.getElementById('hud-gen-status');
            genEl.textContent = done ? '⚡ Generator: AVSTÄNGD ✓' : '⚡ Generator: AKTIV (Norr)';
            genEl.className = done ? 'text-emerald-400' : 'text-amber-300';
        }

        function drawRadar() {
            const rCanvas = document.getElementById('radar-canvas');
            const ctx = rCanvas.getContext('2d');
            const w = rCanvas.width, h = rCanvas.height, cx = w / 2, cy = h / 2;
            ctx.clearRect(0, 0, w, h);

            ctx.fillStyle = 'rgba(10, 18, 36, 0.88)';
            ctx.beginPath(); ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.beginPath(); ctx.arc(cx, cy, cx * 0.55, 0, Math.PI * 2); ctx.stroke();

            const scale = worldInfo ? 0.9 : 1.45;
            if (worldInfo) {
                ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2); ctx.clip();
                ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
                for (const r of worldInfo.radarRects) ctx.fillRect(cx + (r[0] - player.pos.x) * scale, cy + (r[2] - player.pos.z) * scale, (r[1] - r[0]) * scale, (r[3] - r[2]) * scale);
                ctx.restore();
            }
            for (const obj of interactables) {
                if (Math.abs(obj.pos.x - player.pos.x) > 150) continue;
                const dx = (obj.pos.x - player.pos.x) * scale;
                const dz = (obj.pos.z - player.pos.z) * scale;
                const d = Math.hypot(dx, dz);
                const maxR = cx - 8;
                const rx = cx + (d > maxR ? (dx / d) * maxR : dx);
                const ry = cy + (d > maxR ? (dz / d) * maxR : dz);

                if (obj.radarColor) {
                    ctx.fillStyle = obj.radarColor;
                    ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
                } else if (obj.type === 'generator') {
                    ctx.fillStyle = save.completedLevels.includes(activeLevel.id) ? '#10b981' : '#f59e0b';
                    ctx.beginPath(); ctx.arc(rx, ry, 5.5, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = save.collectedClues.includes(obj.id) ? '#10b981' : '#38bdf8';
                    ctx.beginPath(); ctx.arc(rx, ry, 3.8, 0, Math.PI * 2); ctx.fill();
                }
            }

            if (race && race.state === 'run' && race.rings[race.next]) {
                const rp = race.rings[race.next].pos, ddx = (rp.x - player.pos.x) * scale, ddz = (rp.z - player.pos.z) * scale, dd = Math.hypot(ddx, ddz), mR = cx - 8;
                ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + (dd > mR ? ddx / dd * mR : ddx), cy + (dd > mR ? ddz / dd * mR : ddz), 6, 0, Math.PI * 2); ctx.fill();
            }
            guideRadar(ctx, cx, cy, scale);
            if (gadgetOn('radar') && worldInfo) {
                ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2); ctx.clip();
                ctx.fillStyle = '#ef4444';
                for (const d of drones) if (d.state === 'fly' && d.g.visible) { ctx.beginPath(); ctx.arc(cx + (d.g.position.x - player.pos.x) * scale, cy + (d.g.position.z - player.pos.z) * scale, 3, 0, Math.PI * 2); ctx.fill(); }
                ctx.restore();
            }
            // Player Arrow
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-player.yaw);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2); ctx.lineTo(-5, 5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        function openMapModal() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            const list = document.getElementById('map-districts-list');
            list.innerHTML = '';

            const due = getDueSkillsForReview();
            document.getElementById('map-due-info').textContent = due.length > 0
                ? `Du har ${due.length} delmoment redo för smart repetition (Spaced Repetition).`
                : 'Kör ett snabbt blandat minitest på det du tränat hittills.';

            const levels = getAllLevelsSorted();
            levels.forEach((lvl, idx) => {
                const done = save.completedLevels.includes(lvl.id);
                const unlocked = isLevelUnlocked(levels, idx);
                const byTeacher = unlocked && idx > 0 && !done && !save.completedLevels.includes(levels[idx - 1].id);
                const isCurrent = lvl.id === activeLevel.id;

                const card = document.createElement('div');
                card.className = `rounded-2xl p-4 border flex flex-col justify-between gap-2 ${isCurrent ? 'bg-cyan-950/50 border-cyan-400' : (done ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-slate-900/75 border-white/10')}`;
                card.innerHTML = `
                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-black uppercase text-amber-300">Level ${idx + 1}</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${done ? 'bg-emerald-600 text-white' : (unlocked ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-400')}">
                                ${done ? 'KLAR ✓' : (unlocked ? (byTeacher ? 'ÖPPNAD AV LÄRARE' : 'UPPLÅST') : 'LÅST 🔒')}
                            </span>
                        </div>
                        <h4 class="font-bold text-base text-white mt-1">${lvl.districtName}</h4>
                        <p class="text-xs text-slate-300 mt-0.5">${lvl.lgrTopic}</p>
                        ${(() => { const cr = skillsCracked(lvl); const pct = cr.total ? Math.round(cr.done / cr.total * 100) : 0; return unlocked ? `<div class="mt-1.5"><div class="flex justify-between text-[10px] text-slate-300"><span>Koder knäckta</span><span>${cr.done} / ${cr.total}</span></div><div class="h-1.5 rounded-full bg-slate-800 mt-0.5"><div class="h-1.5 rounded-full bg-emerald-400" style="width:${pct}%"></div></div></div>` : ''; })()}
                    </div>
                `;
                const btn = document.createElement('button');
                btn.className = `btn-game w-full py-2 rounded-xl text-xs font-bold ${unlocked ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`;
                btn.textContent = isCurrent ? 'DU ÄR HÄR' : (unlocked ? 'RES TILL DISTRIKTET →' : 'KLARA FÖREGÅENDE GENERATOR FÖRST');
                btn.disabled = !unlocked;
                btn.onclick = () => {
                    if (!unlocked) return;
                    buildDistrictScene(lvl);
                    closeNonBlockingModals();
                    showToast(`🗺️ Välkommen till ${lvl.districtName}!`, 'bg-cyan-600/90');
                };
                card.appendChild(btn);
                if (unlocked) {
                    // Snabbstart: hoppa direkt till generatorn utan att springa genom distriktet
                    const quick = document.createElement('button');
                    quick.className = 'btn-game w-full py-2 rounded-xl text-xs font-bold bg-amber-500/90 hover:bg-amber-400 text-slate-950';
                    quick.textContent = '⚡ Hacka generatorn direkt';
                    quick.onclick = () => {
                        if (lvl.id !== activeLevel.id) buildDistrictScene(lvl);
                        closeNonBlockingModals();
                        startGeneratorSession(lvl);
                    };
                    card.appendChild(quick);
                }
                if (done) {
                    const B = bossFor(lvl), beaten = save.bossesBeaten.includes(lvl.id);
                    const bb = document.createElement('button');
                    bb.className = `btn-game w-full py-2 rounded-xl text-xs font-bold ${beaten ? 'bg-slate-700 hover:bg-slate-600 text-slate-100' : 'bg-red-600 hover:bg-red-500 text-white'}`;
                    bb.textContent = beaten ? `${B.emoji} Möt ${B.name} igen (besegrad ✓)` : `${B.emoji} Bossfight: ${B.name}!`;
                    bb.onclick = () => { if (lvl.id !== activeLevel.id) buildDistrictScene(lvl); closeNonBlockingModals(); startBossFight(lvl); };
                    card.appendChild(bb);
                }
                list.appendChild(card);
            });

            document.getElementById('modal-map').classList.remove('hidden');
        }

        function openLogModal() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            const list = document.getElementById('log-clues-list');
            list.innerHTML = '';

            (activeLevel.clues || []).forEach(c => {
                const found = save.collectedClues.includes(c.id);
                const card = document.createElement('div');
                card.className = `rounded-2xl p-4 border ${found ? 'bg-slate-900/90 border-cyan-400/50' : 'bg-slate-900/40 border-white/10 opacity-60'}`;
                card.innerHTML = `
                    <div class="font-bold text-sm ${found ? 'text-cyan-300' : 'text-slate-400'}">${found ? '✓ ' + c.title : '🔒 Oupptäckt ledtråd'}</div>
                    <div class="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed space-y-2">${found ? formatClueTextHtml(c.text) : 'Gå runt i distriktet och följ de blå ljuspelarna på radarn för att skanna denna anteckning.'}</div>
                `;
                list.appendChild(card);
            });
            document.getElementById('modal-log').classList.remove('hidden');
        }

        function buildTeacherReportText() {
            const lines = [];
            lines.push('DIAGNOSTISK RAPPORT – OPERATION RÄDDA SPIDER-MAN (LGR22 ÅK 4-6)');
            lines.push(`Elev: ${save.studentName || '(namn saknas)'}`);
            lines.push(`Datum: ${new Date().toLocaleDateString('sv-SE')}`);
            const acc = save.totalAnswered > 0 ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : 0;
            lines.push(`Totalt besvarade: ${save.totalAnswered} | Rätt: ${save.totalCorrect} (${acc}%) | Avklarade distrikt: ${save.completedLevels.length}/${getAllLevelsSorted().length}`);
            if (window.SPIDER_CODE) lines.push(`Kodverkstaden (blockprogrammering): ${Object.keys(save.code.best).length}/${SPIDER_CODE.LEVELS.length} banor klara, ${save.code.random} slumpbanor. Bästa kapitel: ${[1, 2, 3, 4].map(c => SPIDER_CODE.CHAPTERS[c] + ' ' + SPIDER_CODE.LEVELS.filter(L => L.ch === c && save.code.best[L.id]).length + '/' + SPIDER_CODE.LEVELS.filter(L => L.ch === c).length).join(', ')}`);
            lines.push('');
            akReportLines(lines);
            kpReportLines(lines);
            rsReportLines(lines);
            lsReportLines(lines);
            lines.push('--- UPPTÄCKTA MISSUPPFATTNINGAR (UNDERLAG FÖR ARBETSBLAD) ---');
            if (save.misconceptions.length === 0) {
                lines.push('Inga missuppfattningar loggade ännu.');
            } else {
                save.misconceptions.slice(0, 15).forEach(m => {
                    lines.push(`• [${m.category} – ${m.skillName}] ${m.diagnosis} (Svarade "${m.userAnswer}", rätt var "${m.correctAnswer}")`);
                });
            }
            lines.push('');
            lines.push('--- FLAGGADE UPPGIFTER ---');
            if (save.flags.length === 0) lines.push('Inga flaggade uppgifter.');
            save.flags.slice(0, 30).forEach(f => {
                lines.push(`• [${f.by}] ${f.levelName} – ${f.skillName}: "${f.prompt}" (facit: ${f.correctAnswer})${f.comment ? ' Kommentar: ' + f.comment : ''}`);
            });
            lines.push('');
            lines.push('--- TRAFIKLJUSÖVERSIKT MOT LGR22 ---');
            getAllLevelsSorted().forEach(lvl => {
                (lvl.skills || []).forEach(sk => {
                    const st = save.skillStats[sk.skillId];
                    let status = 'Ej påbörjad';
                    if (st && st.attempts > 0) {
                        status = st.box >= 3 ? 'GRÖN (Behärskar – rätt vid flera tillfällen)' : (st.correct > 0 ? 'GUL (På gång)' : 'RÖD (Behöver genomgång)');
                    }
                    lines.push(`• ${lvl.lgrTopic} – ${sk.name}: ${status} (Låda ${st ? st.box : 0}, Rätt ${st ? st.correct : 0}/${st ? st.attempts : 0})`);
                });
            });
            return lines.join('\n');
        }

        function renderTeacherDashboard() { renderTeacherDashboard0(); akRenderTeacher(); kpRenderTeacher(); rsTeacherCard(); ptTeacherInit(); }
        function renderTeacherDashboard0() {
            document.getElementById('teacher-student-name').textContent = save.studentName ? `Elev: ${save.studentName}` : 'Elev: (namn saknas)';
            const fl = document.getElementById('teacher-flags-list');
            fl.innerHTML = save.flags.length === 0
                ? '<p class="text-slate-400">Inga flaggade uppgifter. Elever och lärare kan flagga en uppgift som verkar fel med ⚑-knappen.</p>'
                : save.flags.slice(0, 30).map(f => `<div class="bg-amber-950/35 border border-amber-400/30 rounded-xl p-3"><div class="flex justify-between gap-2 flex-wrap"><span class="font-bold text-amber-300">${escHtml(f.levelName)} • ${escHtml(f.skillName)}</span><span class="text-[11px] text-slate-400">${f.by === 'lärare' ? 'Lärare' : 'Elev'} · ${new Date(f.ts).toLocaleDateString('sv-SE')}</span></div><div class="mt-1 text-slate-100">${escHtml(f.prompt)}</div><div class="text-[11px] text-slate-400 mt-0.5">Facit: ${escHtml(f.correctAnswer)}${f.comment ? ' · Kommentar: ' + escHtml(f.comment) : ''}</div></div>`).join('');
            const acc = save.totalAnswered > 0 ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : 0;
            const summary = document.getElementById('teacher-summary-cards');
            summary.innerHTML = `
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10">
                    <div class="text-[11px] text-slate-400 font-bold uppercase">Besvarade</div>
                    <div class="text-2xl font-black text-white mt-0.5">${save.totalAnswered}</div>
                </div>
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10">
                    <div class="text-[11px] text-slate-400 font-bold uppercase">Rätt 1:a försöket</div>
                    <div class="text-2xl font-black text-emerald-400 mt-0.5">${acc}%</div>
                </div>
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10">
                    <div class="text-[11px] text-slate-400 font-bold uppercase">Kodverkstaden</div>
                    <div class="text-2xl font-black text-cyan-300 mt-0.5">${Object.keys(save.code.best).length} / ${window.SPIDER_CODE ? SPIDER_CODE.LEVELS.length : 0}</div>
                    <div class="text-[11px] text-slate-400">+ ${save.code.random} slumpbanor</div>
                </div>
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10">
                    <div class="text-[11px] text-slate-400 font-bold uppercase">Distrikt klara</div>
                    <div class="text-2xl font-black text-cyan-400 mt-0.5">${save.completedLevels.length} / ${getAllLevelsSorted().length}</div>
                </div>
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10">
                    <div class="text-[11px] text-slate-400 font-bold uppercase">Loggade fel</div>
                    <div class="text-2xl font-black text-red-400 mt-0.5">${save.misconceptions.length}</div>
                </div>
            `;

            const mList = document.getElementById('teacher-misconceptions-list');
            mList.innerHTML = '';
            if (save.misconceptions.length === 0) {
                mList.innerHTML = '<p class="text-slate-400">Inga missuppfattningar loggade ännu. När eleven svarar fel analyseras orsaken automatiskt här.</p>';
            } else {
                save.misconceptions.slice(0, 12).forEach(m => {
                    const row = document.createElement('div');
                    row.className = 'bg-red-950/35 border border-red-400/30 rounded-xl p-3';
                    row.innerHTML = `
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <span class="font-bold text-red-300">${escHtml(m.category)} • ${escHtml(m.skillName)}</span>
                            <span class="text-[11px] text-slate-400">Svarade: <b class="text-white">${escHtml(m.userAnswer)}</b> (Rätt: <b class="text-emerald-300">${escHtml(m.correctAnswer)}</b>)</span>
                        </div>
                        <div class="text-amber-200 font-semibold mt-1">→ ${escHtml(m.diagnosis)}</div>
                    `;
                    mList.appendChild(row);
                });
            }

            const lgrList = document.getElementById('teacher-lgr-list');
            lgrList.innerHTML = '';
            getAllLevelsSorted().forEach(lvl => {
                (lvl.skills || []).forEach(sk => {
                    const st = save.skillStats[sk.skillId] || { box: 0, attempts: 0, correct: 0, hintsUsed: 0 };
                    let badge = '<span class="px-2.5 py-0.5 rounded-full bg-slate-700 text-slate-300 text-[11px] font-bold">⚪ Ej tränad</span>';
                    if (st.attempts > 0) {
                        if (st.box >= 3) badge = '<span class="px-2.5 py-0.5 rounded-full bg-emerald-600/80 text-white text-[11px] font-bold">🟢 Behärskar</span>';
                        else if (st.correct > 0) badge = '<span class="px-2.5 py-0.5 rounded-full bg-amber-500/80 text-slate-950 text-[11px] font-bold">🟡 På gång</span>';
                        else badge = '<span class="px-2.5 py-0.5 rounded-full bg-red-600/85 text-white text-[11px] font-bold">🔴 Behöver stöd</span>';
                    }
                    const row = document.createElement('div');
                    row.className = 'flex items-center justify-between gap-2 bg-slate-950/60 rounded-xl px-3.5 py-2.5 border border-white/5 flex-wrap';
                    row.innerHTML = `
                        <div>
                            <div class="font-bold text-xs sm:text-sm text-white">${sk.name}</div>
                            <div class="text-[11px] text-slate-400">${lvl.districtName} (${sk.lgrCategory}) • Låda ${st.box}/4 • Rätt på första försöket: ${st.correct}/${st.attempts} • Ledtrådar: ${st.hintsUsed}</div>
                        </div>
                        ${badge}
                    `;
                    lgrList.appendChild(row);
                });
            });
        }

        function closeNonBlockingModals() {
            stopDojo();
            if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
            ['modal-clue', 'modal-map', 'modal-log', 'modal-pin', 'modal-teacher', 'modal-victory', 'modal-math', 'modal-progress', 'modal-tool', 'modal-begrepp', 'modal-dojo', 'modal-shop', 'modal-code', 'modal-akademi', 'modal-screen', 'modal-weekly', 'modal-genomgang', 'modal-timeout', 'modal-lesson', 'modal-bossretry'].forEach(id => {
                document.getElementById(id).classList.add('hidden');
            });
            appState.modalOpen = false;
        }

        // =====================================================================
        // 8. UI EVENT LISTENERS
        // =====================================================================
        document.getElementById('btn-start-game').addEventListener('click', () => {
            audio.init();
            const nm = document.getElementById('student-name-input').value.trim().slice(0, 30);
            if (nm) { save.studentName = nm; persistSave(); }
            requestPersistentStorage();
            appState.started = true;
            document.getElementById('start-screen').classList.add('hidden');
            document.getElementById('hud').classList.remove('hidden');
            document.getElementById('hud').classList.add('flex');
            document.getElementById('crosshair').classList.remove('hidden');

            const levels = getAllLevelsSorted();
            const startLvl = levels.find(l => l.id === save.currentLevelId) || levels[0];
            buildDistrictScene(startLvl);
            showToast(`🎯 ${startLvl.districtName}: Skanna Peters ledtrådar & hacka generatorn!`, 'bg-cyan-700/95');
            akAutoScreen();
            const dueNow = getDueSkillsForReview().length;
            if (dueNow > 0) {
                setTimeout(() => showToast(`🔁 ${dueNow} delmoment väntar på repetition – öppna kartan (M) och kör Spindel-Skanning!`, 'bg-indigo-700/95'), 3200);
            }
            if (save.totalAnswered >= 40 && Date.now() - (save.lastBackup || 0) > 14 * 864e5) {
                setTimeout(() => showToast('💾 Dags att spara en säkerhetskopia – tryck på "Mina framsteg".', 'bg-emerald-700/95'), 6500);
            }
        });

        document.getElementById('btn-interact').addEventListener('click', (e) => {
            e.stopPropagation();
            if (appState.nearbyInteractable) triggerInteraction(appState.nearbyInteractable);
        });

        document.getElementById('btn-mobile-shoot').addEventListener('touchstart', (e) => { e.preventDefault(); firing = true; shootWeb(); }, { passive: false });
        document.getElementById('btn-mobile-shoot').addEventListener('touchend', (e) => { e.preventDefault(); firing = false; }, { passive: false });
        document.getElementById('hud-weapon').addEventListener('click', (e) => { e.stopPropagation(); cycleWeapon(1); });
        document.getElementById('btn-mobile-zip').addEventListener('touchstart', (e) => { e.preventDefault(); webZip(); }, { passive: false });
        document.getElementById('btn-mobile-shoot').addEventListener('click', shootWeb);
        document.getElementById('btn-mobile-zip').addEventListener('click', webZip);
        document.getElementById('bh-quit').addEventListener('click', (e) => { e.stopPropagation(); if (bossFight) { endBossFight(); showToast('🏳️ Du drog dig tillbaka. Bossen väntar på kartan.', 'bg-slate-700/95'); } });
        document.getElementById('fluid-cta').addEventListener('click', (e) => { e.stopPropagation(); closeNonBlockingModals(); startRefillSession(); });
        document.getElementById('btn-refill').addEventListener('click', (e) => { e.stopPropagation(); closeNonBlockingModals(); startRefillSession(); });
        document.getElementById('btn-mobile-jump').addEventListener('touchstart', (e) => {
            e.preventDefault(); e.stopPropagation(); audio.init(); triggerJump();
        }, { passive: false });
        document.getElementById('btn-mobile-jump').addEventListener('click', (e) => {
            e.stopPropagation(); audio.init(); triggerJump();
        });

        document.getElementById('btn-close-clue').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-clue-ok').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-open-map').addEventListener('click', (e) => { e.stopPropagation(); openMapModal(); });
        document.getElementById('btn-close-map').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-trigger-review').addEventListener('click', startSpacedReviewSession);
        document.getElementById('btn-open-log').addEventListener('click', (e) => { e.stopPropagation(); openLogModal(); });
        document.getElementById('btn-close-log').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-close-math').addEventListener('click', closeNonBlockingModals);

        document.getElementById('btn-toggle-sound').addEventListener('click', (e) => {
            e.stopPropagation();
            audio.enabled = !audio.enabled;
            e.currentTarget.textContent = audio.enabled ? '🔊' : '🔇';
        });

        document.getElementById('math-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = document.getElementById('math-answer-input').value;
            if (!String(val).trim()) return;
            evaluateAnswer(val);
        });

        document.getElementById('btn-next-question').addEventListener('click', () => {
            if (!questionLocked) return;
            mathDone++;
            loadNextMathQuestion();
        });

        document.getElementById('btn-math-negate').addEventListener('click', () => {
            const inp = document.getElementById('math-answer-input');
            if (inp.disabled) return;
            const v = inp.value.trim();
            inp.value = /^[-−–]/.test(v) ? v.replace(/^[-−–]\s*/, '') : '-' + v;
            inp.focus();
        });

        document.getElementById('tab-support-hints').addEventListener('click', () => setSupportTab('hints'));
        document.getElementById('btn-toggle-handbook').addEventListener('click', () => setSupportTab('handbook'));
        document.getElementById('btn-toggle-scratchpad').addEventListener('click', () => setSupportTab('pad'));

        document.getElementById('btn-show-hint').addEventListener('click', showNextLadderStep);

        document.getElementById('btn-read-aloud').addEventListener('click', () => {
            if (!currentTask) return;
            let t = currentTask.prompt;
            if (currentTask.inputType === 'choice' && Array.isArray(currentTask.choices)) t += '. Alternativ: ' + currentTask.choices.join(', ');
            speech.say(t);
        });
        document.getElementById('btn-read-clue').addEventListener('click', () => {
            speech.say(document.getElementById('clue-title').textContent + '. ' + document.getElementById('clue-body').textContent);
        });
        document.getElementById('btn-flag-task').addEventListener('click', () => {
            if (!currentTask || !currentSkillItem) return;
            const added = addFlag({
                by: 'elev', skillId: currentSkillItem.skill.skillId, skillName: currentSkillItem.skill.name,
                levelName: currentSkillItem.level.districtName, prompt: currentTask.prompt,
                correctAnswer: String(currentTask.correctAnswer), comment: ''
            });
            showToast(added ? '⚑ Tack! Din lärare får se uppgiften.' : '⚑ Uppgiften är redan flaggad.', 'bg-amber-600/90');
        });

        document.getElementById('btn-pad-pen').addEventListener('click', () => { padEraser = false; });
        document.getElementById('btn-pad-eraser').addEventListener('click', () => { padEraser = true; });
        document.getElementById('btn-pad-clear').addEventListener('click', clearScratchpad);

        // Teacher PIN & Dashboard
        document.getElementById('btn-open-teacher').addEventListener('click', (e) => {
            e.stopPropagation();
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('pin-input').value = '';
            document.getElementById('pin-error').textContent = '';
            document.getElementById('modal-pin').classList.remove('hidden');
            setTimeout(() => document.getElementById('pin-input').focus(), 60);
        });
        document.getElementById('btn-close-pin').addEventListener('click', closeNonBlockingModals);
        document.getElementById('pin-form').addEventListener('submit', (e) => {
            e.preventDefault();
            if (document.getElementById('pin-input').value.trim() === (save.pin || DEFAULT_PIN)) {
                document.getElementById('modal-pin').classList.add('hidden');
                renderTeacherDashboard();
                document.getElementById('modal-teacher').classList.remove('hidden');
            } else {
                document.getElementById('pin-error').textContent = 'Fel PIN-kod';
            }
        });
        document.getElementById('btn-close-teacher').addEventListener('click', closeNonBlockingModals);

        document.getElementById('btn-open-progress').addEventListener('click', (e) => { e.stopPropagation(); openProgressModal(); });
        document.getElementById('btn-open-shop').addEventListener('click', (e) => { e.stopPropagation(); openShop(); });
        document.getElementById('btn-open-code').addEventListener('click', (e) => { e.stopPropagation(); openCode(); });
        document.getElementById('btn-close-code').addEventListener('click', closeCode);
        document.getElementById('code-run').addEventListener('click', () => codeRun());
        document.getElementById('code-reset').addEventListener('click', () => { codeStop(); codeDraw(null); codeStatus('Bygg ditt program och tryck ▶ Kör.', 'idle'); });
        document.getElementById('code-clear').addEventListener('click', () => { if (codeS.running) return; codeS.prog = []; codeS.target = []; codeRender(); codeDraw(null); });
        document.getElementById('code-speed').addEventListener('click', () => { codeS.fast = !codeS.fast; document.getElementById('code-speed').textContent = codeS.fast ? '⚡ Snabbt' : '🐢 Lugnt'; });
        document.getElementById('code-next').addEventListener('click', () => codeNext());
        document.getElementById('btn-tool-weapons').addEventListener('click', () => {
            teacherAllWeapons = !teacherAllWeapons; refreshWeaponHud(); refreshWeaponModel();
            showToast(teacherAllWeapons ? '🔫 Alla vapen är upplåsta för test – tills sidan laddas om. Eleven behåller sina riktiga framsteg.' : '🔫 Testläget för vapen är avstängt.', 'bg-rose-700/95');
        });
        document.getElementById('btn-close-shop').addEventListener('click', () => { document.getElementById('modal-shop').classList.add('hidden'); appState.modalOpen = false; });
        document.querySelectorAll('.shop-tab').forEach(b => b.addEventListener('click', () => { shopTab = b.dataset.shoptab; renderShop(); }));
        document.getElementById('btn-close-progress').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-open-begrepp').addEventListener('click', (e) => { e.stopPropagation(); openBegrepp(); });
        document.getElementById('btn-close-begrepp').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-print-begrepp').addEventListener('click', printBegrepp);
        document.getElementById('btn-open-dojo').addEventListener('click', (e) => { e.stopPropagation(); openDojo(); });
        document.getElementById('btn-close-dojo').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-open-daily').addEventListener('click', (e) => { e.stopPropagation(); closeNonBlockingModals(); startSpacedReviewSession(); });
        document.getElementById('btn-backup-download').addEventListener('click', downloadBackup);
        document.getElementById('backup-file').addEventListener('change', (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => { restoreBackupFromText(String(r.result || '')); e.target.value = ''; };
            r.readAsText(f);
        });
        document.getElementById('unlock-form').addEventListener('submit', (e) => {
            e.preventDefault();
            applyUnlockCode(document.getElementById('unlock-code-input').value);
        });
        document.getElementById('name-form').addEventListener('submit', (e) => {
            e.preventDefault();
            save.studentName = document.getElementById('progress-name').value.trim().slice(0, 30);
            persistSave();
            showToast('👤 Namnet är sparat.', 'bg-cyan-600/95');
        });
        document.getElementById('btn-tool-unlock').addEventListener('click', openUnlockTool);
        document.getElementById('btn-tool-review').addEventListener('click', openReviewTool);
        document.getElementById('btn-tool-stencil').addEventListener('click', () => openStencilTool());
        document.getElementById('btn-tool-class').addEventListener('click', openClassTool);
        document.getElementById('btn-close-tool').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-tool-back').addEventListener('click', () => {
            document.getElementById('modal-tool').classList.add('hidden');
            renderTeacherDashboard();
            document.getElementById('modal-teacher').classList.remove('hidden');
            appState.modalOpen = true;
        });

        document.getElementById('btn-change-pin').addEventListener('click', () => {
            const p = window.prompt('Ny PIN-kod för lärarvyn (4–6 siffror):', '');
            if (p === null) return;
            if (!/^\d{4,6}$/.test(p.trim())) { showToast('PIN-koden måste vara 4–6 siffror.', 'bg-red-600/90'); return; }
            save.pin = p.trim();
            persistSave();
            showToast('🔑 Ny PIN-kod sparad på den här enheten.', 'bg-purple-600/90');
        });

        document.getElementById('btn-copy-report').addEventListener('click', () => {
            const text = buildTeacherReportText();
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text)
                    .then(() => showToast('📋 Rapport kopierad till urklipp!', 'bg-cyan-600/95'))
                    .catch(() => {});
                return;
            }
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            try {
                document.execCommand('copy');
                showToast('📋 Rapport kopierad till urklipp!', 'bg-cyan-600/95');
            } catch (e) {}
            ta.remove();
        });

        document.getElementById('btn-print-report').addEventListener('click', () => {
            window.print();
        });

        let confirmResetArmed = false;
        document.getElementById('btn-reset-save').addEventListener('click', (e) => {
            if (!confirmResetArmed) {
                confirmResetArmed = true;
                e.currentTarget.textContent = '⚠️ Klicka igen för att nollställa';
                setTimeout(() => {
                    confirmResetArmed = false;
                    const btn = document.getElementById('btn-reset-save');
                    if (btn) btn.textContent = '🗑️ Nollställ';
                }, 4000);
                return;
            }
            const keepPin = save.pin;
            localStorage.removeItem(SAVE_KEY);
            save = loadSave();
            save.pin = keepPin || DEFAULT_PIN;
            persistSave();
            confirmResetArmed = false;
            e.currentTarget.textContent = '🗑️ Nollställ';
            renderTeacherDashboard();
            buildDistrictScene(getAllLevelsSorted()[0]);
            showToast('🗑️ Elevdata har nollställts.', 'bg-red-600/90');
        });

        document.getElementById('btn-victory-continue').addEventListener('click', () => {
            closeNonBlockingModals();
            const target = victoryTarget || activeLevel;
            victoryTarget = null;
            buildDistrictScene(target);
        });

        // Pekskärmar: visa joystick & hoppknapp oavsett skärmbredd (iPad i liggande läge är ≥ 1024 px)
        if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) {
            document.getElementById('mobile-joystick-zone').classList.remove('lg:hidden');
            document.getElementById('mobile-jump-wrap').classList.remove('lg:hidden');
            if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
                document.getElementById('desktop-controls-guide').classList.remove('lg:flex');
            }
        }


        // =====================================================================
        // MINA FRAMSTEG: SÄKERHETSKOPIA, LÄRARKOD, NAMN
        // =====================================================================
        function renderProgressModal() {
            const levels = getAllLevelsSorted();
            const totalSkills = levels.reduce((n, l) => n + (l.skills || []).length, 0);
            const mastered = Object.values(save.skillStats).filter(st => st.box >= 3).length;
            const acc = save.totalAnswered > 0 ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : 0;
            document.getElementById('progress-summary').innerHTML = `
                <div class="grid grid-cols-2 gap-2 text-center">
                    <div><div class="text-2xl font-black text-white">${save.totalAnswered}</div><div class="text-[11px] text-slate-400">uppgifter besvarade</div></div>
                    <div><div class="text-2xl font-black text-emerald-400">${acc}%</div><div class="text-[11px] text-slate-400">rätt på första försöket</div></div>
                    <div><div class="text-2xl font-black text-cyan-300">${save.completedLevels.length} / ${levels.length}</div><div class="text-[11px] text-slate-400">distrikt klara</div></div>
                    <div><div class="text-2xl font-black text-amber-300">${mastered} / ${totalSkills}</div><div class="text-[11px] text-slate-400">delmoment som sitter</div></div>
                    <div class="col-span-2"><div class="text-2xl font-black text-fuchsia-300">${begreppStats().found} / ${begreppStats().total}</div><div class="text-[11px] text-slate-400">begreppskort hittade</div></div>
                    <div class="col-span-2"><div class="text-lg font-black text-fuchsia-200">🕷️ Rang ${rankInfo(save.xp).rank}: ${rankInfo(save.xp).name}</div><div class="text-[11px] text-slate-400">${save.xp} XP · 🔥 ${save.streak.count} ${save.streak.count === 1 ? 'dag' : 'dagar'} i rad · 👹 ${save.bossesBeaten.length} ${save.bossesBeaten.length === 1 ? 'boss' : 'bossar'} besegrad${save.bossesBeaten.length === 1 ? '' : 'e'}</div></div>
                </div>`;
            const st = document.getElementById('storage-status');
            const last = save.lastBackup ? new Date(save.lastBackup).toLocaleDateString('sv-SE') : 'aldrig';
            st.textContent = `Senaste säkerhetskopia: ${last}.` + (storagePersisted === true ? ' Webbläsaren har lovat att inte rensa sparningen automatiskt.' : '');
            if (navigator.storage && navigator.storage.persisted) {
                navigator.storage.persisted().then(p => { if (p) st.textContent = `Senaste säkerhetskopia: ${last}. Webbläsaren har lovat att inte rensa sparningen automatiskt.`; }).catch(() => {});
            }
            document.getElementById('progress-name').value = save.studentName || '';
            const us = document.getElementById('unlock-status');
            const opened = levels.filter(l => save.teacherUnlocked.includes(l.id)).map(l => l.districtName);
            us.textContent = opened.length ? `Öppnat av din lärare: ${opened.join(', ')}.` : 'Ingen kod använd ännu.';
        }
        function openProgressModal() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            renderProgressModal();
            document.getElementById('modal-progress').classList.remove('hidden');
        }
        function slugName(s) {
            return String(s || 'elev').toLowerCase().replace(/å/g, 'a').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'elev';
        }
        function downloadBackup() {
            save.lastBackup = Date.now();
            persistSave();
            const data = { app: 'spider-matte', format: SAVE_FORMAT, exportedAt: new Date().toISOString(), save };
            const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `spider-matte-${slugName(save.studentName)}-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            renderProgressModal();
            showToast('💾 Säkerhetskopian är sparad i Hämtade filer.', 'bg-emerald-600/95');
        }
        function restoreBackupFromText(text) {
            let data;
            try { data = JSON.parse(text); } catch (e) { data = null; }
            if (!data || data.app !== 'spider-matte' || !data.save || typeof data.save !== 'object') {
                showToast('Filen är inte en säkerhetskopia från spelet.', 'bg-red-600/90');
                return false;
            }
            const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('sv-SE') : 'okänt datum';
            if (!window.confirm(`Läsa in säkerhetskopian från ${when}? Den ersätter framstegen på den här datorn.`)) return false;
            const keepPin = save.pin;
            save = normalizeSave(data.save);
            if (!save.pin) save.pin = keepPin || DEFAULT_PIN;
            persistSave();
            const levels = getAllLevelsSorted();
            buildDistrictScene(levels.find(l => l.id === save.currentLevelId) || levels[0]);
            renderProgressModal();
            showToast('✅ Säkerhetskopian är inläst.', 'bg-emerald-600/95');
            return true;
        }
        function applyUnlockCode(code) {
            const res = decodeUnlockCode(code);
            const us = document.getElementById('unlock-status');
            if (!res) { us.textContent = '❌ Koden stämmer inte. Kontrollera att du skrev rätt.'; return false; }
            save.teacherUnlocked = res.ids;
            save.settings.blitz = !res.blitzOff;
            persistSave();
            renderProgressModal();
            showToast(`🔓 Koden är använd: ${res.ids.length} distrikt öppna.`, 'bg-indigo-600/95');
            return true;
        }

        // =====================================================================
        // LÄRARVERKTYG: UPPLÅSNING, GRANSKNING, STENCIL
        // =====================================================================
        function openTool(title, html) {
            document.getElementById('modal-teacher').classList.add('hidden');
            document.getElementById('tool-title').textContent = title;
            document.getElementById('tool-body').innerHTML = html;
            document.getElementById('modal-tool').classList.remove('hidden');
            appState.modalOpen = true;
        }
        const selCls = 'px-3 py-2 rounded-xl bg-slate-950 border border-white/20 text-sm font-bold text-white';
        const btnCls = 'btn-game px-3 py-2 rounded-xl text-xs font-bold';

        function openUnlockTool() {
            const levels = getAllLevelsSorted();
            openTool('UPPLÅSNING 🔓', `
                <p class="text-slate-300">Kryssa i de distrikt som eleverna ska kunna spela, även om de inte har klarat föregående distrikt. Ge eleverna koden. De skriver in den under 💾 Mina framsteg.</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${levels.map((l, i) => `
                    <label class="flex items-center gap-2 bg-slate-900/80 rounded-xl px-3 py-2 border border-white/10">
                        <input type="checkbox" class="ul-lvl w-4 h-4" value="${escHtml(l.id)}" ${i === 0 ? 'checked disabled' : ''}>
                        <span><b>${i + 1}. ${escHtml(l.districtName)}</b> <span class="text-slate-400 text-xs">${escHtml(l.lgrTopic)}</span></span>
                    </label>`).join('')}</div>
                <label class="flex items-center gap-2"><input id="ul-blitz-off" type="checkbox" class="w-4 h-4"> Stäng av blixtläget (tidtagning) i Web-Dojo</label>
                <div class="flex flex-wrap gap-2">
                    <button id="ul-all" class="${btnCls} bg-slate-800 hover:bg-slate-700">Markera alla</button>
                    <button id="ul-none" class="${btnCls} bg-slate-800 hover:bg-slate-700">Avmarkera alla</button>
                </div>
                <div class="bg-indigo-950/60 border border-indigo-400/50 rounded-2xl p-4 text-center">
                    <div class="text-xs text-indigo-200 mb-1">Kod till eleverna</div>
                    <div id="ul-code" class="font-math text-5xl tracking-widest text-white"></div>
                    <button id="ul-copy" class="${btnCls} bg-indigo-600 hover:bg-indigo-500 mt-2">📋 Kopiera koden</button>
                </div>`);
            const update = () => {
                const ids = Array.from(document.querySelectorAll('.ul-lvl')).filter(c => c.checked && !c.disabled).map(c => c.value);
                document.getElementById('ul-code').textContent = encodeUnlockCode(ids, document.getElementById('ul-blitz-off').checked);
            };
            document.querySelectorAll('.ul-lvl, #ul-blitz-off').forEach(c => c.addEventListener('change', update));
            document.getElementById('ul-all').onclick = () => { document.querySelectorAll('.ul-lvl').forEach(c => { c.checked = true; }); update(); };
            document.getElementById('ul-none').onclick = () => { document.querySelectorAll('.ul-lvl').forEach(c => { if (!c.disabled) c.checked = false; }); update(); };
            document.getElementById('ul-copy').onclick = () => {
                const code = document.getElementById('ul-code').textContent;
                if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(() => showToast('📋 Koden är kopierad.', 'bg-indigo-600/95')).catch(() => {});
                else showToast(`Koden är ${code}`, 'bg-indigo-600/95');
            };
            update();
        }

        let reviewTask = null, reviewSkill = null, reviewLevel = null;
        function levelSkillSelectors(prefix) {
            const levels = getAllLevelsSorted();
            return `<label class="flex flex-col gap-1 text-xs text-slate-300">Distrikt
                    <select id="${prefix}-level" class="${selCls}">${levels.map((l, i) => `<option value="${i}">${i + 1}. ${escHtml(l.districtName)}</option>`).join('')}</select></label>`;
        }
        function openReviewTool() {
            openTool('GRANSKNINGSLÄGE 🔎', `
                <p class="text-slate-300">Här ser du slumpade uppgifter med facit och alla stödsteg. Flagga det som verkar fel, oklart eller för svårt. Flaggorna visas i lärarvyn och i rapporten.</p>
                <div class="flex flex-wrap gap-2 items-end">
                    ${levelSkillSelectors('rv')}
                    <label class="flex flex-col gap-1 text-xs text-slate-300">Delmoment <select id="rv-skill" class="${selCls}"></select></label>
                    <label class="flex flex-col gap-1 text-xs text-slate-300">Nivå <select id="rv-niva" class="${selCls}"><option value="1">1 – lätt</option><option value="2">2 – mellan</option><option value="3">3 – svår</option></select></label>
                    <button id="rv-new" class="${btnCls} bg-cyan-600 hover:bg-cyan-500">↻ Ny uppgift</button>
                </div>
                <div id="rv-card"></div>`);
            const lvlSel = document.getElementById('rv-level'), skSel = document.getElementById('rv-skill');
            const fillSkills = () => {
                const lvl = getAllLevelsSorted()[Number(lvlSel.value)];
                skSel.innerHTML = (lvl.skills || []).map((s, i) => `<option value="${i}">${escHtml(s.name)}</option>`).join('');
                renderReviewCard();
            };
            lvlSel.onchange = fillSkills;
            skSel.onchange = renderReviewCard;
            document.getElementById('rv-new').onclick = renderReviewCard;
            document.getElementById('rv-niva').onchange = renderReviewCard;
            fillSkills();
        }
        function renderReviewCard() {
            reviewLevel = getAllLevelsSorted()[Number(document.getElementById('rv-level').value)];
            reviewSkill = reviewLevel.skills[Number(document.getElementById('rv-skill').value) || 0];
            reviewTask = reviewSkill.generate({ niva: Number(document.getElementById('rv-niva').value) || 1 });
            const t = reviewTask;
            const ladder = buildLadder(t);
            const choices = t.inputType === 'choice' && Array.isArray(t.choices)
                ? `<div class="flex flex-wrap gap-1.5 mt-2">${t.choices.map(c => `<span class="px-2.5 py-1 rounded-lg border ${c === t.correctAnswer ? 'border-emerald-400 text-emerald-300' : 'border-white/20 text-slate-200'}">${escHtml(c)}</span>`).join('')}</div>` : '';
            document.getElementById('rv-card').innerHTML = `
                <div class="bg-slate-900/85 rounded-2xl p-4 border border-white/10 space-y-3">
                    ${t.visualHtml ? `<div class="bg-slate-950 rounded-xl p-2">${t.visualHtml}</div>` : ''}
                    <div class="text-base font-bold text-white">${escHtml(t.prompt)}</div>
                    ${choices}
                    ${t.interactive ? '<div id="rv-iv" class="max-w-lg"></div>' : ''}
                    <div class="text-emerald-300 font-bold">Facit: ${escHtml(t.correctAnswer)} ${escHtml(t.unit || '')}</div>
                    <div class="text-[11px] ${lixOf(t.prompt) > 35 ? 'text-amber-300' : 'text-slate-400'}">Läsbarhet (LIX): ${Math.round(lixOf(t.prompt))} – mål under 35${t.interactive ? ' · Interaktiv uppgift: eleven svarar i modellen' : ''}${t.reason ? ' · Resonemangsuppgift' : ''}</div>
                    <ol class="list-decimal pl-5 space-y-1 text-slate-200">${ladder.map(s => `<li><b class="text-amber-300">${escHtml(s.name)}:</b> ${s.kind === 'text' ? escHtml(s.text) : (s.kind === 'html' ? s.html : s.steps.map(x => escHtml(x.label) + ' → ' + escHtml(x.answer)).join('; '))}</li>`).join('')}</ol>
                    <div class="flex flex-wrap gap-2">
                        <button id="rv-flag" class="${btnCls} bg-amber-600 hover:bg-amber-500">⚑ Flagga den här</button>
                        <button id="rv-next" class="${btnCls} bg-cyan-600 hover:bg-cyan-500">↻ Ny uppgift</button>
                    </div>
                </div>`;
            if (t.interactive && window.SPIDER_IV) window.SPIDER_IV.mount(document.getElementById('rv-iv'), Object.assign({}, t.interactive, { showValue: true }), () => {});
            document.getElementById('rv-next').onclick = renderReviewCard;
            document.getElementById('rv-flag').onclick = () => {
                const comment = window.prompt('Vad är fel eller oklart? (valfritt)', '') || '';
                addFlag({ by: 'lärare', skillId: reviewSkill.skillId, skillName: reviewSkill.name, levelName: reviewLevel.districtName, prompt: t.prompt, correctAnswer: String(t.correctAnswer), comment });
                showToast('⚑ Flaggad. Syns i lärarvyn och i rapporten.', 'bg-amber-600/95');
            };
        }

        function openStencilTool(preLvl, preSk) {
            openTool('STENCILGENERATOR 📝', `
                <p class="text-slate-300">Skapa ett arbetsblad med nya uppgifter från spelets generatorer. Facit hamnar på en egen sida. Bladet öppnas i en ny flik där du skriver ut eller sparar som PDF.</p>
                <div class="flex flex-wrap gap-2 items-end">
                    ${levelSkillSelectors('st')}
                    <label class="flex flex-col gap-1 text-xs text-slate-300">Uppgifter per delmoment
                        <select id="st-count" class="${selCls}"><option>2</option><option selected>3</option><option>4</option><option>6</option><option>8</option></select></label>
                    <label class="flex flex-col gap-1 text-xs text-slate-300">Nivå
                        <select id="st-niva" class="${selCls}"><option value="0">Blandad (lätt → svår)</option><option value="1">1 – lätt</option><option value="2">2 – mellan</option><option value="3">3 – svår</option></select></label>
                    <label class="flex items-center gap-2 text-xs text-slate-300"><input id="st-key" type="checkbox" class="w-4 h-4" checked> Facit</label>
                </div>
                <div id="st-skills" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>
                <button id="st-make" class="${btnCls} bg-emerald-600 hover:bg-emerald-500 text-sm">📝 Skapa stencil</button>`);
            const lvlSel = document.getElementById('st-level');
            const fill = () => {
                const lvl = getAllLevelsSorted()[Number(lvlSel.value)];
                document.getElementById('st-skills').innerHTML = (lvl.skills || []).map((s, i) => `
                    <label class="flex items-center gap-2 bg-slate-900/80 rounded-xl px-3 py-2 border border-white/10"><input type="checkbox" class="st-sk w-4 h-4" value="${i}" checked> ${escHtml(s.name)}</label>`).join('');
            };
            lvlSel.onchange = fill;
            fill();
            if (typeof preLvl === 'number') {
                lvlSel.value = String(preLvl); fill();
                if (typeof preSk === 'number') document.querySelectorAll('.st-sk').forEach(c => { c.checked = Number(c.value) === preSk; });
            }
            document.getElementById('st-make').onclick = () => {
                const lvl = getAllLevelsSorted()[Number(lvlSel.value)];
                const skills = Array.from(document.querySelectorAll('.st-sk')).filter(c => c.checked).map(c => lvl.skills[Number(c.value)]);
                if (!skills.length) { showToast('Välj minst ett delmoment.', 'bg-red-600/90'); return; }
                makeStencil(lvl, skills, Number(document.getElementById('st-count').value), document.getElementById('st-key').checked);
            };
        }

        function buildStencilHtml(lvl, skills, perSkill, withKey) {
            const items = [];
            const nivSel = document.getElementById('st-niva');
            const fixedNiva = nivSel ? Number(nivSel.value) : 0;
            skills.forEach(sk => { for (let i = 0; i < perSkill; i++) items.push({ sk, t: sk.generate({ noInteractive: true, niva: fixedNiva || Math.min(3, 1 + Math.floor(i * 3 / perSkill)) }) }); });
            const abs = p => { try { return new URL(p, window.location.href).href; } catch (e) { return p; } };
            const taskHtml = items.map((it, i) => {
                const t = it.t;
                const choices = t.inputType === 'choice' && Array.isArray(t.choices)
                    ? `<div class="choices">${t.choices.map(c => `<span>☐ ${escHtml(c)}</span>`).join('')}</div>` : '<div class="ans">Svar: </div>';
                return `<div class="task"><div class="q"><b>${i + 1}.</b> ${escHtml(t.prompt)}</div>${t.visualHtml ? `<div class="vis">${t.visualHtml}</div>` : ''}${choices}</div>`;
            }).join('');
            const keyHtml = withKey ? `<section class="key"><h2>Facit – ${escHtml(lvl.districtName)}</h2><ol>${items.map(it => {
                const h = Array.isArray(it.t.hints) ? it.t.hints : [];
                return `<li><b>${escHtml(it.t.correctAnswer)} ${escHtml(it.t.unit || '')}</b>${h.length ? ` <span class="sol">– ${escHtml(h[h.length - 1])}</span>` : ''}</li>`;
            }).join('')}</ol></section>` : '';
            return `<!DOCTYPE html><html lang="sv"><head><meta charset="UTF-8"><title>Stencil – ${escHtml(lvl.districtName)}</title>
<link rel="stylesheet" href="${abs('vendor/tailwind.css')}"><link rel="stylesheet" href="${abs('vendor/fonts/fonts.css')}">
<style>
body{font-family:Atkinson Hyperlegible, Inter, sans-serif;color:#0f172a;background:#fff;margin:28px;font-size:15px}
h1{font-size:22px;margin:0 0 4px} h2{font-size:18px} .meta{color:#475569;margin-bottom:6px} .lines{display:flex;gap:40px;margin:8px 0 16px}
.task{break-inside:avoid;border:1px solid #cbd5e1;border-radius:12px;padding:12px 14px;margin:10px 0}
.q{margin-bottom:8px;line-height:1.45}
.vis{background:#0f172a;color:#f8fafc;border-radius:10px;padding:6px;max-width:380px;filter:invert(1) hue-rotate(180deg);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.vis svg{max-height:165px;width:100%;height:auto}
.ans{margin-top:12px;border-bottom:1px solid #94a3b8;height:26px;width:65%;color:#64748b}
.choices{display:flex;flex-wrap:wrap;gap:18px;margin-top:10px}
.key{break-before:page;page-break-before:always} .key li{margin:6px 0} .sol{color:#334155}
.noprint{margin-bottom:14px} .noprint button{font:inherit;font-weight:700;padding:8px 14px;border-radius:10px;border:0;background:#0f172a;color:#fff;cursor:pointer}
@media print{.noprint{display:none} body{margin:12mm}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">🖨️ Skriv ut / spara som PDF</button></div>
<h1>${escHtml(lvl.districtName)} – ${escHtml(skills.map(s => s.name).join(', '))}</h1>
<div class="meta">${escHtml(lvl.lgrTopic)}</div>
<div class="lines"><span>Namn: ______________________</span><span>Datum: ____________</span></div>
${taskHtml}${keyHtml}</body></html>`;
        }
        function makeStencil(lvl, skills, perSkill, withKey) {
            const w = window.open('', '_blank');
            if (!w) { showToast('Webbläsaren stoppade fönstret. Tillåt popup-fönster för spelet.', 'bg-red-600/90'); return; }
            w.document.open();
            w.document.write(buildStencilHtml(lvl, skills, perSkill, withKey));
            w.document.close();
        }

        // =====================================================================
        // KLASSÖVERSIKT: läraren läser in elevernas säkerhetskopior (stannar på lärarens dator)
        // =====================================================================
        const CLASS_KEY = 'spider_class_v1';
        const ST_ICON = ['⚪', '🔴', '🟡', '🟢'];
        const ST_CELL = ['bg-slate-800 text-slate-500', 'bg-red-600/85 text-white', 'bg-amber-400/85 text-slate-950', 'bg-emerald-600/85 text-white'];
        const ST_TXT = ['Ej tränad', 'Behöver stöd', 'På gång', 'Behärskar'];
        function loadClass() {
            try { const c = JSON.parse(localStorage.getItem(CLASS_KEY) || 'null'); if (c && Array.isArray(c.students)) return c; } catch (e) {}
            return { students: [] };
        }
        function storeClass(c) {
            try { localStorage.setItem(CLASS_KEY, JSON.stringify(c)); } catch (e) { showToast('Klasslistan kunde inte sparas på datorn.', 'bg-red-600/90'); }
        }
        function skillStatusOf(st) {
            if (!st || !st.attempts) return 0;
            if (st.box >= 3) return 3;
            return st.correct > 0 ? 2 : 1;
        }
        function slimStudent(data, fileName) {
            const sv0 = normalizeSave(data.save);
            const stats = {};
            Object.keys(sv0.skillStats).forEach(k => {
                const x = sv0.skillStats[k] || {};
                stats[k] = { box: x.box || 0, attempts: x.attempts || 0, correct: x.correct || 0, hintsUsed: x.hintsUsed || 0 };
            });
            return {
                name: (sv0.studentName || String(fileName || 'Elev').replace(/\.json$/i, '')).slice(0, 30),
                exportedAt: data.exportedAt || new Date(0).toISOString(),
                totalAnswered: sv0.totalAnswered, totalCorrect: sv0.totalCorrect,
                completedLevels: sv0.completedLevels.slice(),
                skillStats: stats,
                misconceptions: sv0.misconceptions.slice(0, 200).map(m => ({ diagnosis: m.diagnosis, skillName: m.skillName })),
                flags: sv0.flags.length,
                ak: akSlim(sv0)
            };
        }
        function importClassFiles(fileList) {
            const files = Array.from(fileList || []);
            return Promise.all(files.map(f => new Promise(res => {
                const r = new FileReader();
                r.onload = () => { let d = null; try { d = JSON.parse(String(r.result || '')); } catch (e) {} res({ f, d }); };
                r.onerror = () => res({ f, d: null });
                r.readAsText(f);
            }))).then(list => {
                const c = loadClass();
                let added = 0, updated = 0, bad = 0, older = 0;
                list.forEach(({ f, d }) => {
                    if (!d || d.app !== 'spider-matte' || !d.save || typeof d.save !== 'object') { bad++; return; }
                    const st = slimStudent(d, f.name);
                    const i = c.students.findIndex(x => x.name.toLowerCase() === st.name.toLowerCase());
                    if (i < 0) { c.students.push(st); added++; }
                    else if (st.exportedAt >= c.students[i].exportedAt) { c.students[i] = st; updated++; }
                    else older++;
                });
                c.students.sort((a, b) => a.name.localeCompare(b.name, 'sv'));
                storeClass(c);
                return { added, updated, bad, older };
            });
        }
        function classAnalysis(c) {
            const levels = getAllLevelsSorted();
            const skills = [];
            levels.forEach((l, li) => (l.skills || []).forEach((sk, si) => skills.push({ l, li, sk, si })));
            const rows = skills.map(x => {
                const sts = c.students.map(st => skillStatusOf(st.skillStats[x.sk.skillId]));
                return Object.assign({}, x, { sts, red: sts.filter(v => v === 1).length, yellow: sts.filter(v => v === 2).length, green: sts.filter(v => v === 3).length, none: sts.filter(v => v === 0).length });
            });
            const weak = rows.filter(r => r.red + r.yellow > 0).sort((a, b) => (b.red * 2 + b.yellow) - (a.red * 2 + a.yellow)).slice(0, 6);
            const mis = {};
            c.students.forEach(st => {
                const seen = new Set();
                st.misconceptions.forEach(m => {
                    const k = m.diagnosis + '||' + m.skillName;
                    if (!mis[k]) mis[k] = { diagnosis: m.diagnosis, skillName: m.skillName, times: 0, students: 0 };
                    mis[k].times++;
                    if (!seen.has(k)) { seen.add(k); mis[k].students++; }
                });
            });
            const misList = Object.values(mis).sort((a, b) => b.students - a.students || b.times - a.times).slice(0, 10);
            return { rows, weak, misList };
        }
        const fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) || d.getTime() === 0 ? '–' : d.toLocaleDateString('sv-SE'); };
        const daysAgo = (iso) => (Date.now() - new Date(iso).getTime()) / 86400000;
        function openClassTool() {
            openTool('KLASSÖVERSIKT 👥', `
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-white/10 text-slate-300 space-y-1">
                    <p><b class="text-white">Så får du in eleverna:</b> eleven trycker 💾 Mina framsteg → Spara säkerhetskopia och lämnar filen till dig. Välj sedan alla filer här på en gång.</p>
                    <p class="text-xs text-slate-400">Filerna läses bara på den här datorn. Inget skickas någonstans. Läser du in en nyare fil från samma elev ersätts den gamla.</p>
                </div>
                <div class="flex flex-wrap gap-2 items-center">
                    <label class="${btnCls} bg-cyan-600 hover:bg-cyan-500 cursor-pointer">📂 Välj elevfiler<input id="cl-files" type="file" accept=".json,application/json" multiple class="hidden"></label>
                    <button id="cl-print" class="${btnCls} bg-slate-800 hover:bg-slate-700">🖨️ Skriv ut översikten</button>
                    <button id="cl-clear" class="${btnCls} bg-slate-800 hover:bg-red-700">🗑️ Töm klasslistan</button>
                    <span id="cl-status" class="text-xs text-slate-300"></span>
                </div>
                <div id="cl-body" class="space-y-4"></div>`);
            document.getElementById('cl-files').onchange = (e) => {
                importClassFiles(e.target.files).then(r => {
                    document.getElementById('cl-status').textContent = `✅ ${r.added} nya, ${r.updated} uppdaterade` + (r.older ? `, ${r.older} äldre filer hoppades över` : '') + (r.bad ? ` · ❌ ${r.bad} ${r.bad === 1 ? 'fil var inte en säkerhetskopia' : 'filer var inte säkerhetskopior'} från spelet` : '');
                    e.target.value = '';
                    renderClassBody();
                });
            };
            document.getElementById('cl-clear').onclick = () => {
                if (!window.confirm('Ta bort alla elever från klassöversikten på den här datorn? Elevernas egna framsteg påverkas inte.')) return;
                storeClass({ students: [] });
                renderClassBody();
            };
            document.getElementById('cl-print').onclick = () => {
                const c = loadClass();
                if (!c.students.length) { showToast('Läs in elevfiler först.', 'bg-red-600/90'); return; }
                const w = window.open('', '_blank');
                if (!w) { showToast('Webbläsaren stoppade fönstret. Tillåt popup-fönster för spelet.', 'bg-red-600/90'); return; }
                w.document.open(); w.document.write(buildClassPrintHtml(c)); w.document.close();
            };
            renderClassBody();
        }
        function renderClassBody() {
            const c = loadClass(), body = document.getElementById('cl-body');
            if (!body) return;
            if (!c.students.length) { body.innerHTML = '<p class="text-slate-400">Inga elever inlästa ännu.</p>'; return; }
            const A = classAnalysis(c);
            const studentRows = c.students.map(st => {
                const acc = st.totalAnswered ? Math.round(st.totalCorrect / st.totalAnswered * 100) : 0;
                const g = Object.values(st.skillStats).filter(x => skillStatusOf(x) === 3).length;
                const r = Object.values(st.skillStats).filter(x => skillStatusOf(x) === 1).length;
                const old = daysAgo(st.exportedAt) > 14;
                return `<tr class="border-t border-white/5"><td class="py-1.5 pr-3 font-bold text-white">${escHtml(st.name)}</td><td class="pr-3 ${old ? 'text-amber-300' : 'text-slate-300'}">${fmtDate(st.exportedAt)}${old ? ' ⚠️' : ''}</td><td class="pr-3">${st.totalAnswered}</td><td class="pr-3">${acc}%</td><td class="pr-3">${st.completedLevels.length}</td><td class="pr-3 text-emerald-300 font-bold">${g}</td><td class="text-red-300 font-bold">${r}</td></tr>`;
            }).join('');
            const weakHtml = A.weak.length ? A.weak.map(w => {
                const names = c.students.filter((st, i) => w.sts[i] === 1).map(st => st.name);
                return `<div class="bg-slate-950/60 rounded-xl p-3 border border-white/5 flex flex-wrap items-center justify-between gap-2">
                    <div><div class="font-bold text-white">${escHtml(w.sk.name)} <span class="text-slate-400 font-normal text-xs">${escHtml(w.l.districtName)}</span></div>
                    <div class="text-xs mt-0.5"><span class="text-red-300">🔴 ${w.red}</span> · <span class="text-amber-300">🟡 ${w.yellow}</span> · <span class="text-emerald-300">🟢 ${w.green}</span> · <span class="text-slate-400">⚪ ${w.none}</span></div>
                    ${names.length ? `<div class="text-xs text-red-200 mt-0.5">Behöver stöd: ${names.map(escHtml).join(', ')}</div>` : ''}</div>
                    <button class="cl-stencil ${btnCls} bg-emerald-700 hover:bg-emerald-600" data-l="${w.li}" data-s="${w.si}">📝 Stencil</button></div>`;
            }).join('') : '<p class="text-slate-400">Inga delmoment med 🔴 eller 🟡 ännu.</p>';
            const head = c.students.map(st => `<th class="px-1 pb-1 font-bold text-[10px] text-slate-300 align-bottom" title="${escHtml(st.name)}"><div style="writing-mode:vertical-rl;transform:rotate(180deg);max-height:90px;overflow:hidden">${escHtml(st.name)}</div></th>`).join('');
            let lastL = null;
            const matrix = A.rows.map(r => {
                const sep = r.l !== lastL ? `<tr><td colspan="${c.students.length + 1}" class="pt-2 pb-1 text-[11px] font-bold text-cyan-300">${escHtml(r.l.districtName)}</td></tr>` : '';
                lastL = r.l;
                return sep + `<tr><td class="pr-2 py-0.5 text-xs text-slate-200 whitespace-nowrap">${escHtml(r.sk.name)}</td>${r.sts.map((v, i) => `<td class="p-0.5"><div class="w-6 h-6 rounded-md ${ST_CELL[v]} text-[10px] flex items-center justify-center" title="${escHtml(c.students[i].name)}: ${ST_TXT[v]}">${v === 3 ? '✓' : v === 1 ? '!' : v === 2 ? '~' : ''}</div></td>`).join('')}</tr>`;
            }).join('');
            const misHtml = A.misList.length ? A.misList.map(m => `<div class="bg-red-950/35 border border-red-400/30 rounded-xl px-3 py-2"><div class="text-amber-200 font-semibold">→ ${escHtml(m.diagnosis)}</div><div class="text-[11px] text-slate-400">${escHtml(m.skillName)} · ${m.students} elev${m.students === 1 ? '' : 'er'} · ${m.times} gånger</div></div>`).join('') : '<p class="text-slate-400">Inga loggade fel.</p>';
            body.innerHTML = `
                <section><h3 class="font-bold text-white mb-1">Elever (${c.students.length})</h3>
                    <div class="overflow-x-auto"><table class="text-xs sm:text-sm text-slate-200 w-full"><thead class="text-left text-[11px] text-slate-400"><tr><th class="pr-3">Namn</th><th class="pr-3">Fil sparad</th><th class="pr-3">Besvarade</th><th class="pr-3">Rätt 1:a</th><th class="pr-3">Distrikt</th><th class="pr-3">🟢</th><th>🔴</th></tr></thead><tbody>${studentRows}</tbody></table></div>
                    <p class="text-[11px] text-slate-400 mt-1">⚠️ = filen är äldre än 14 dagar. Be eleven spara en ny säkerhetskopia.</p></section>
                ${kpClassHtml(c)}
                ${akClassHtml(c)}
                <section><h3 class="font-bold text-white mb-1">Behöver genomgång först</h3><div class="space-y-2">${weakHtml}</div></section>
                <section><h3 class="font-bold text-white mb-1">Alla delmoment</h3>
                    <div class="text-[11px] text-slate-400 mb-1">🟢 ✓ Behärskar · 🟡 ~ På gång · 🔴 ! Behöver stöd · ⚪ Ej tränad</div>
                    <div class="overflow-x-auto"><table><thead><tr><th></th>${head}</tr></thead><tbody>${matrix}</tbody></table></div></section>
                <section><h3 class="font-bold text-white mb-1">Vanligaste felen i klassen</h3><div class="space-y-2 text-xs sm:text-sm">${misHtml}</div></section>`;
            body.querySelectorAll('.cl-stencil').forEach(b => { b.onclick = () => openStencilTool(Number(b.dataset.l), Number(b.dataset.s)); });
        }
        function buildClassPrintHtml(c) {
            const A = classAnalysis(c);
            const col = ['#e2e8f0', '#fca5a5', '#fde68a', '#86efac'];
            const mark = ['', '!', '~', '✓'];
            let lastL = null;
            const rows = A.rows.map(r => {
                const sep = r.l !== lastL ? `<tr><td colspan="${c.students.length + 1}" class="dist">${escHtml(r.l.districtName)}</td></tr>` : '';
                lastL = r.l;
                return sep + `<tr><td class="sk">${escHtml(r.sk.name)}</td>${r.sts.map(v => `<td class="c" style="background:${col[v]}">${mark[v]}</td>`).join('')}</tr>`;
            }).join('');
            return `<!DOCTYPE html><html lang="sv"><head><meta charset="UTF-8"><title>Klassöversikt</title><style>
body{font-family:Atkinson Hyperlegible, Inter, sans-serif;color:#0f172a;margin:24px;font-size:13px} h1{font-size:20px;margin:0 0 4px}
table{border-collapse:collapse} th.n{writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px;padding:2px;max-height:110px}
td.c{width:20px;height:20px;text-align:center;border:1px solid #fff;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}
td.sk{padding-right:8px;white-space:nowrap} td.dist{font-weight:700;padding-top:8px;color:#0369a1}
.leg span{display:inline-block;padding:1px 6px;margin-right:6px;border-radius:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.noprint button{font:inherit;font-weight:700;padding:8px 14px;border-radius:10px;border:0;background:#0f172a;color:#fff;cursor:pointer;margin-bottom:12px}
li{margin:3px 0} @media print{.noprint{display:none} body{margin:10mm}}
</style></head><body><div class="noprint"><button onclick="window.print()">🖨️ Skriv ut / spara som PDF</button></div>
<h1>Klassöversikt – ${new Date().toLocaleDateString('sv-SE')}</h1>
<div class="leg"><span style="background:${col[3]}">✓ Behärskar</span><span style="background:${col[2]}">~ På gång</span><span style="background:${col[1]}">! Behöver stöd</span><span style="background:${col[0]}">Ej tränad</span></div>
<table><thead><tr><th></th>${c.students.map(st => `<th class="n">${escHtml(st.name)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
${akClassPrint(c)}<h2 style="font-size:16px;margin-top:18px">Behöver genomgång först</h2><ol>${A.weak.map(w => `<li><b>${escHtml(w.sk.name)}</b> (${escHtml(w.l.districtName)}): ${w.red} behöver stöd, ${w.yellow} på gång${c.students.filter((st, i) => w.sts[i] === 1).length ? ' – ' + c.students.filter((st, i) => w.sts[i] === 1).map(st => escHtml(st.name)).join(', ') : ''}</li>`).join('')}</ol>
<h2 style="font-size:16px">Vanligaste felen</h2><ol>${A.misList.map(m => `<li>${escHtml(m.diagnosis)} <i>(${escHtml(m.skillName)}, ${m.students} elever)</i></li>`).join('')}</ol>
</body></html>`;
        }

        // =====================================================================
        // BEGREPPSKORT
        // =====================================================================
        const BEGREPP = Array.isArray(window.SPIDER_BEGREPP) ? window.SPIDER_BEGREPP : [];
        function begreppStatus(card) {
            const known = card.skills.filter(id => getAllLevelsSorted().some(l => (l.skills || []).some(sk => sk.skillId === id)));
            if (!known.length) return 0;
            const sts = known.map(id => save.skillStats[id] || {});
            if (sts.every(st => (st.box || 0) >= 3)) return 2;
            return sts.some(st => (st.correct || 0) > 0) ? 1 : 0;
        }
        function begreppStats() {
            let found = 0, gold = 0;
            BEGREPP.forEach(c => { const v = begreppStatus(c); if (v) found++; if (v === 2) gold++; });
            return { found, gold, total: BEGREPP.length };
        }
        function begreppBild(card) {
            const M = window.SPIDER_MODELS;
            if (!card.bild || !M || !M[card.bild[0]]) return '';
            try { return M[card.bild[0]](card.bild[1]); } catch (e) { return ''; }
        }
        function skillNameOf(id) {
            for (const l of getAllLevelsSorted()) for (const sk of (l.skills || [])) if (sk.skillId === id) return { name: sk.name, district: l.districtName };
            return null;
        }
        function begreppForSkillHtml(skillId) {
            const cards = BEGREPP.filter(c => c.skills.includes(skillId));
            if (!cards.length) return '';
            return '<div class="mt-3 pt-2 border-t border-blue-400/30"><div class="font-bold text-fuchsia-300 mb-1">📚 Begrepp</div>' + cards.map(c =>
                `<div class="bg-slate-950/50 rounded-lg p-2 mb-1.5"><div class="font-bold text-white">${c.ikon || ''} ${escHtml(c.ord)}</div><div>${escHtml(c.forklaring)}</div><div class="text-amber-200 text-xs mt-0.5">Exempel: ${escHtml(c.exempel)}</div>${begreppBild(c) ? `<div class="mt-1 max-w-xs">${begreppBild(c)}</div>` : ''}</div>`).join('') + '</div>';
        }
        let begreppFilter = 'alla';
        function openBegrepp() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            renderBegrepp();
            document.getElementById('modal-begrepp').classList.remove('hidden');
        }
        function renderBegrepp() {
            const st = begreppStats();
            document.getElementById('begrepp-count').textContent = `Du har hittat ${st.found} av ${st.total} kort. ${st.gold} är guld (begreppet sitter). Träna ett delmoment för att hitta dess kort.`;
            const levels = getAllLevelsSorted();
            const chips = [{ id: 'alla', name: 'Alla' }].concat(levels.map(l => ({ id: l.id, name: l.districtName })));
            const fEl = document.getElementById('begrepp-filter');
            fEl.innerHTML = chips.map(c => `<button data-f="${escHtml(c.id)}" class="btn-game px-2.5 py-1 rounded-full text-xs font-bold ${begreppFilter === c.id ? 'bg-fuchsia-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${escHtml(c.name)}</button>`).join('');
            fEl.querySelectorAll('button').forEach(b => { b.onclick = () => { begreppFilter = b.dataset.f; document.getElementById('begrepp-detail').classList.add('hidden'); renderBegrepp(); }; });
            const lvl = levels.find(l => l.id === begreppFilter);
            const ids = lvl ? (lvl.skills || []).map(sk => sk.skillId) : null;
            const list = BEGREPP.filter(c => !ids || c.skills.some(id => ids.includes(id)));
            document.getElementById('begrepp-grid').innerHTML = list.map(c => {
                const v = begreppStatus(c);
                if (!v) {
                    const sk = skillNameOf(c.skills[0]);
                    return `<div class="rounded-2xl border-2 border-dashed border-white/15 bg-slate-900/50 p-3 text-center min-h-[120px] flex flex-col items-center justify-center"><div class="text-3xl opacity-40">❓</div><div class="text-[11px] text-slate-400 mt-1">Träna ${escHtml(sk ? sk.name : 'delmomentet')}${sk ? ' i ' + escHtml(sk.district) : ''}</div></div>`;
                }
                return `<button data-id="${escHtml(c.id)}" class="begrepp-card btn-game text-left rounded-2xl border-2 ${v === 2 ? 'border-amber-300 bg-amber-500/15 shadow-[0_0_18px_rgba(251,191,36,0.35)]' : 'border-fuchsia-400/50 bg-slate-900/80'} p-3 min-h-[120px] flex flex-col"><div class="text-3xl">${c.ikon || '📘'}</div><div class="font-bold text-white text-sm mt-1">${escHtml(c.ord)}${v === 2 ? ' ⭐' : ''}</div><div class="text-[11px] text-slate-300 mt-0.5 line-clamp-3">${escHtml(c.forklaring)}</div></button>`;
            }).join('');
            document.querySelectorAll('.begrepp-card').forEach(b => { b.onclick = () => showBegreppDetail(b.dataset.id); });
        }
        function showBegreppDetail(id) {
            const c = BEGREPP.find(x => x.id === id);
            if (!c) return;
            const v = begreppStatus(c);
            const sk = c.skills.map(skillNameOf).filter(Boolean).map(x => x.name);
            const el = document.getElementById('begrepp-detail');
            el.innerHTML = `<div class="rounded-2xl border-2 ${v === 2 ? 'border-amber-300' : 'border-fuchsia-400/60'} bg-slate-900/90 p-4 flex flex-col sm:flex-row gap-4">
                <div class="flex-1 space-y-1.5">
                    <div class="flex items-center gap-2"><span class="text-4xl">${c.ikon || '📘'}</span><span class="font-comic text-3xl text-white">${escHtml(c.ord)}</span>
                    <button id="begrepp-say" class="btn-game ml-auto px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-cyan-700 text-sm" title="Läs upp">🔊</button>
                    <button id="begrepp-close-detail" class="btn-game px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm">✕</button></div>
                    <div class="text-base text-slate-100">${escHtml(c.forklaring)}</div>
                    <div class="text-amber-200 font-semibold">Exempel: ${escHtml(c.exempel)}</div>
                    <div class="text-[11px] text-slate-400">${v === 2 ? '⭐ Guld – det här sitter!' : 'Blir guld när du behärskar'}: ${escHtml(sk.join(', '))}</div>
                </div>
                ${begreppBild(c) ? `<div class="sm:w-80 bg-slate-950/70 rounded-xl p-2 flex items-center">${begreppBild(c)}</div>` : ''}
            </div>`;
            el.classList.remove('hidden');
            document.getElementById('begrepp-say').onclick = () => speech.say(`${c.ord}. ${c.forklaring} Exempel: ${c.exempel}`);
            document.getElementById('begrepp-close-detail').onclick = () => el.classList.add('hidden');
            el.scrollIntoView({ block: 'nearest' });
        }
        function checkNewBegrepp() {
            const fresh = BEGREPP.filter(c => begreppStatus(c) > 0 && !save.begreppSeen.includes(c.id));
            if (!fresh.length) return;
            fresh.forEach(c => save.begreppSeen.push(c.id));
            persistSave();
            showToast(`📚 Nytt begreppskort: ${fresh.map(c => c.ord).join(', ')}! Tryck B för att se det.`, 'bg-fuchsia-700/95');
        }
        function printBegrepp() {
            const w = window.open('', '_blank');
            if (!w) { showToast('Webbläsaren stoppade fönstret. Tillåt popup-fönster för spelet.', 'bg-red-600/90'); return; }
            const cards = BEGREPP.map(c => `<div class="card"><div class="h"><span class="i">${c.ikon || ''}</span> ${escHtml(c.ord)}</div><div class="f">${escHtml(c.forklaring)}</div><div class="e">Exempel: ${escHtml(c.exempel)}</div>${begreppBild(c) ? `<div class="vis">${begreppBild(c)}</div>` : ''}</div>`).join('');
            w.document.open();
            w.document.write(`<!DOCTYPE html><html lang="sv"><head><meta charset="UTF-8"><title>Begreppskort</title><style>
body{font-family:Atkinson Hyperlegible, Inter, sans-serif;color:#0f172a;margin:20px} h1{font-size:20px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px} .card{border:2px solid #a21caf;border-radius:14px;padding:10px 12px;break-inside:avoid}
.h{font-size:19px;font-weight:800} .i{font-size:22px} .f{margin:4px 0;font-size:14px;line-height:1.4} .e{font-size:13px;color:#92400e;font-weight:600}
.vis{margin-top:6px;background:#0f172a;border-radius:10px;padding:4px;filter:invert(1) hue-rotate(180deg);-webkit-print-color-adjust:exact;print-color-adjust:exact} .vis svg{max-height:120px;width:100%}
.noprint button{font:inherit;font-weight:700;padding:8px 14px;border-radius:10px;border:0;background:#0f172a;color:#fff;cursor:pointer;margin-bottom:12px}
@media print{.noprint{display:none} body{margin:10mm}}
</style></head><body><div class="noprint"><button onclick="window.print()">🖨️ Skriv ut / spara som PDF</button></div><h1>Begreppskort – matematik åk 4–6</h1><div class="grid">${cards}</div></body></html>`);
            w.document.close();
        }

        // =====================================================================
        // XP OCH RANG (50 ranger – långsam progression som räcker i flera år)
        // =====================================================================
        const RANK_NAMES = ['Spindelrekryt', 'Nätspinnare', 'Takklättrare', 'Svingtalang', 'Nätväktare', 'Kvartershjälte', 'Stadsbeskyddare', 'Spindelagent', 'Mästerspindel', 'Legendarisk spindel'];
        const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
        const rankCost = (r) => 60 + 40 * r;          // XP från rang r till r + 1
        function rankInfo(xp) {
            let r = 1, left = xp;
            while (r < 50 && left >= rankCost(r)) { left -= rankCost(r); r++; }
            const need = r < 50 ? rankCost(r) : 1;
            return { rank: r, name: RANK_NAMES[Math.floor((r - 1) / 5)] + ' ' + ROMAN[(r - 1) % 5], into: r < 50 ? left : need, need, pct: r < 50 ? Math.round(left / need * 100) : 100 };
        }
        function addXP(n) {
            if (!(n > 0)) return;
            const before = rankInfo(save.xp).rank;
            save.xp += n;
            const after = rankInfo(save.xp);
            persistSave();
            refreshMetaHud();
            if (after.rank > before) {
                audio.playSuccess();
                showToast(`🕷️ NY RANG! Du är nu rang ${after.rank}: ${after.name}!`, 'bg-fuchsia-700/95');
            }
        }

        // =====================================================================
        // DAGLIG SERIE – helger räknas inte, en frysdag per vecka
        // =====================================================================
        const dayStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        function isoWeek(d) {
            const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
            const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
            const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
            return t.getUTCFullYear() + '-' + Math.ceil(((t - y0) / 86400000 + 1) / 7);
        }
        function schoolDaysMissed(lastStr, today) {
            // Antal vardagar mellan senaste speldag och idag (exklusive båda)
            const [y, m, d] = lastStr.split('-').map(Number);
            const cur = new Date(y, m - 1, d); let missed = 0;
            for (let i = 0; i < 60; i++) {
                cur.setDate(cur.getDate() + 1);
                if (dayStr(cur) === dayStr(today)) return missed;
                const wd = cur.getDay(); if (wd !== 0 && wd !== 6) missed++;
            }
            return 99;
        }
        function markPlayedToday(now) {
            const today = now || new Date(), t = dayStr(today), st = save.streak;
            if (st.last === t) return;
            if (!st.last) st.count = 1;
            else {
                const missed = schoolDaysMissed(st.last, today);
                if (missed === 0) st.count += 1;
                else if (missed === 1 && st.freezeWeek !== isoWeek(today)) { st.count += 1; st.freezeWeek = isoWeek(today); showToast('🧊 Frysdag användes – din serie lever vidare!', 'bg-sky-700/95'); }
                else st.count = 1;
            }
            st.last = t;
            persistSave();
            if ([3, 5, 10, 20, 30, 50, 100].includes(st.count)) showToast(`🔥 ${st.count} dagar i rad! Starkt jobbat!`, 'bg-orange-600/95');
        }
        function refreshMetaHud() {
            refreshFluidHud();
            akHud();
            const r = rankInfo(save.xp);
            const set = (id, f) => { const el = document.getElementById(id); if (el) f(el); };
            set('hud-rank', el => { el.textContent = `🕷️ Rang ${r.rank} · ${r.name}`; el.title = `${save.xp} XP · ${r.into} / ${r.need} till nästa rang`; });
            set('hud-xp-bar', el => { el.style.width = r.pct + '%'; });
            set('hud-streak', el => { el.textContent = `🔥 ${save.streak.count}`; });
            set('hud-due-count', el => { const n = getDueSkillsForReview().length; el.textContent = String(n); el.classList.toggle('hidden', n === 0); });
        }

        // =====================================================================
        // BOSSAR – en per distrikt, blandar distriktets delmoment med tidigare
        // =====================================================================
        const BOSSES = {
            level1: { name: 'Neonroboten', emoji: '🤖' }, d2_midtown: { name: 'Taxameter-Titanen', emoji: '🚕' }, d3_chinatown: { name: 'Lyktdraken', emoji: '🐉' },
            level3: { name: 'Labbklonen', emoji: '🧪' }, level2: { name: 'Tornhackaren', emoji: '🏙️' }, level4: { name: 'Tryckpress-golemen', emoji: '📰' },
            level5: { name: 'Karusellkraken', emoji: '🎠' }, level6: { name: 'Doctor Octopus', emoji: '🦑' },
            d5_brooklyn: { name: 'Brotrollet', emoji: '🌉' }, d7_hamnen: { name: 'Hamnkraken', emoji: '🐙' },
            d9_wallstreet: { name: 'Börshajen', emoji: '🦈' }, d10_queens: { name: 'Glob-golemen', emoji: '🌐' }
        };
        const bossFor = (lvl) => BOSSES[lvl.id] || { name: 'Doc Ocks robot', emoji: '👹' };
        let bossHP = 0, bossMax = 0, bossLevel = null;
        function startBossSession(lvl) {
            const shuffled = (arr) => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
            const own = shuffled((lvl.skills || []).map(sk => ({ level: lvl, skill: sk }))).slice(0, 6);
            const levels = getAllLevelsSorted(), idx = levels.indexOf(lvl);
            const earlier = shuffled(levels.slice(0, Math.max(0, idx)).filter(l => save.completedLevels.includes(l.id)).flatMap(l => (l.skills || []).map(sk => ({ level: l, skill: sk })))).slice(0, 2);
            mathMode = 'boss';
            bossLevel = lvl;
            mathQueue = shuffled(own.concat(earlier));
            bossMax = bossHP = mathQueue.length;
            mathDone = 0;
            appState.modalOpen = true;
            const B = bossFor(lvl);
            document.getElementById('math-mode-badge').textContent = '👹 BOSSFIGHT';
            document.getElementById('boss-emoji').textContent = B.emoji;
            document.getElementById('boss-name').textContent = B.name;
            document.getElementById('boss-hp').style.width = '100%';
            document.getElementById('boss-bar').classList.remove('hidden'); document.getElementById('boss-bar').classList.add('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            showToast(`${B.emoji} ${B.name} dyker upp! Varje rätt svar är ett nätskott!`, 'bg-red-700/95');
            loadNextMathQuestion();
        }
        function bossHit() {
            bossHP = Math.max(0, bossHP - 1);
            const bar = document.getElementById('boss-hp');
            bar.style.width = (bossMax ? bossHP / bossMax * 100 : 0) + '%';
            const em = document.getElementById('boss-emoji');
            em.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px) rotate(-8deg)' }, { transform: 'translateX(6px) rotate(8deg)' }, { transform: 'translateX(0)' }], { duration: 350 });
        }
        function showDistrictSaved(lvl) {
            if (bossFight || appState.modalOpen) { setTimeout(() => showDistrictSaved(lvl), 1500); return; }
            const levels = getAllLevelsSorted(), next = levels[levels.indexOf(lvl) + 1] || null;
            victoryTarget = next || lvl;
            closeNonBlockingModals();
            document.getElementById('victory-title').textContent = next ? `${lvl.districtName.toUpperCase()} ÄR RÄDDAT!` : (THEME.finaleTitle || 'HELA NEW YORK ÄR RÄDDAT! 🏆');
            document.getElementById('victory-body').textContent = lvl.storyOutro || (next ? `Snyggt jobbat! Nästa distrikt, ${next.districtName}, väntar.` : 'Du har räddat hela New York!');
            document.getElementById('btn-victory-continue').textContent = next ? `TILL ${next.districtName.toUpperCase()} →` : 'TILLBAKA TILL MANHATTAN ✓';
            document.getElementById('modal-victory').classList.remove('hidden');
        }
        function bossDefeated() {
            appState.modalOpen = false;
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            const lvl = bossLevel || activeLevel, B = bossFor(lvl);
            const first = !save.bossesBeaten.includes(lvl.id);
            if (first) save.bossesBeaten.push(lvl.id);
            persistSave();
            addXP(first ? 60 : 20);
            if (first) setTimeout(() => showDistrictSaved(lvl), 2200);
            audio.playVictory ? audio.playVictory() : audio.playSuccess();
            showToast(first ? `🏆 ${B.name} är besegrad! +60 XP` : `🏆 ${B.name} besegrad igen! +20 XP`, 'bg-amber-600/95');
        }

        // =====================================================================
        // WEB-DOJO – snabbträning, bara mot eget rekord, tidtagning valfri
        // =====================================================================
        const R_ = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
        const DOJO = [
            { id: 't25', name: 'Tabeller 2–5', icon: '✖️', req: 'md_tabeller', gen: () => { const a = R_(2, 5), b = R_(1, 10); return { q: `${a} · ${b}`, a: a * b }; } },
            { id: 't69', name: 'Tabeller 6–9', icon: '✖️', req: 'md_tabeller', gen: () => { const a = R_(6, 9), b = R_(2, 10); return { q: `${a} · ${b}`, a: a * b }; } },
            { id: 'tall', name: 'Alla tabeller', icon: '🔥', req: 'md_tabeller', gen: () => { const a = R_(2, 10), b = R_(2, 10); return { q: `${a} · ${b}`, a: a * b }; } },
            { id: 'div', name: 'Division i tabellerna', icon: '➗', req: 'md_division', gen: () => { const a = R_(2, 10), b = R_(2, 10); return { q: `${a * b} / ${a}`, a: b }; } },
            { id: 'k10', name: 'Talkompisar', icon: '🤝', req: 'as_talkompisar', gen: () => Math.random() < 0.5 ? (() => { const a = R_(1, 9); return { q: `${a} + ? = 10`, a: 10 - a }; })() : (() => { const a = R_(11, 89); return { q: `${a} + ? = 100`, a: 100 - a }; })() },
            { id: 'pm20', name: 'Plus och minus inom 20', icon: '➕', req: 'as_huvud_add', gen: () => { const a = R_(2, 18), b = R_(1, 20 - a); return Math.random() < 0.5 ? { q: `${a} + ${b}`, a: a + b } : { q: `${a + b} − ${b}`, a: a }; } },
            { id: 'pm100', name: 'Plus och minus inom 100', icon: '💯', req: 'as_huvud_sub', gen: () => { const a = R_(11, 80), b = R_(5, 99 - a); return Math.random() < 0.5 ? { q: `${a} + ${b}`, a: a + b } : { q: `${a + b} − ${b}`, a: a }; } }
        ];
        const DOJO_SECONDS = 60, DOJO_UNTIMED = 20;
        let dojo = null;
        function dojoUnlocked(m) { const st = save.skillStats[m.req]; return !!(st && st.correct > 0); }
        function skillName(id) { for (const l of getAllLevelsSorted()) for (const sk of (l.skills || [])) if (sk.skillId === id) return sk.name; return id; }
        function stopDojo() { if (dojo && dojo.timer) clearInterval(dojo.timer); dojo = null; }
        function openDojo() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            renderDojoMenu();
            document.getElementById('modal-dojo').classList.remove('hidden');
        }
        function renderDojoMenu() {
            const timedAllowed = save.settings.blitz !== false;
            const body = document.getElementById('dojo-body');
            body.innerHTML = `
                <div class="flex flex-wrap gap-2 items-center mb-3 text-sm">
                    <span class="text-slate-300 font-bold">Läge:</span>
                    ${timedAllowed ? `<label class="flex items-center gap-1.5 bg-slate-800 rounded-xl px-3 py-1.5 cursor-pointer"><input type="radio" name="dojo-time" value="timed" checked> ⏱️ På tid (${DOJO_SECONDS} s)</label>` : ''}
                    <label class="flex items-center gap-1.5 bg-slate-800 rounded-xl px-3 py-1.5 cursor-pointer"><input type="radio" name="dojo-time" value="calm" ${timedAllowed ? '' : 'checked'}> 🧘 Utan tid (${DOJO_UNTIMED} uppgifter)</label>
                    ${timedAllowed ? '' : '<span class="text-[11px] text-slate-400">Tidtagningen är avstängd av läraren.</span>'}
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${DOJO.map(m => {
                    const ok = dojoUnlocked(m), rec = save.dojo.records[m.id];
                    return ok ? `<button data-m="${m.id}" class="dojo-mode btn-game text-left rounded-2xl border-2 border-orange-400/50 bg-slate-900/80 hover:bg-orange-900/40 p-3"><div class="text-2xl">${m.icon}</div><div class="font-bold text-white">${m.name}</div><div class="text-[11px] text-orange-200 mt-0.5">${rec ? `🏅 Ditt rekord: ${rec} rätt på ${DOJO_SECONDS} s` : 'Inget rekord än'}</div></button>`
                        : `<div class="rounded-2xl border-2 border-dashed border-white/15 bg-slate-900/50 p-3 opacity-70"><div class="text-2xl">🔒</div><div class="font-bold text-slate-300">${m.name}</div><div class="text-[11px] text-slate-400 mt-0.5">Klara "${escHtml(skillName(m.req))}" en gång först.</div></div>`;
                }).join('')}</div>`;
            body.querySelectorAll('.dojo-mode').forEach(b => {
                b.onclick = () => { const v = (document.querySelector('input[name="dojo-time"]:checked') || {}).value || 'calm'; startDojo(DOJO.find(m => m.id === b.dataset.m), v === 'timed'); };
            });
        }
        function startDojo(mode, timed) {
            stopDojo();
            dojo = { mode, timed, right: 0, wrong: 0, n: 0, left: DOJO_SECONDS, cur: null, timer: null, busy: false };
            const body = document.getElementById('dojo-body');
            body.innerHTML = `
                <div class="flex items-center justify-between text-sm font-bold mb-2"><span class="text-orange-200">${mode.icon} ${mode.name}</span><span id="dojo-status" class="text-slate-200"></span></div>
                ${timed ? '<div class="h-2 rounded-full bg-slate-800 overflow-hidden mb-3"><div id="dojo-timebar" class="h-full bg-orange-400 transition-all duration-1000 ease-linear" style="width:100%"></div></div>' : ''}
                <div id="dojo-q" class="font-math text-6xl text-center text-white py-6 select-none">Redo?</div>
                <form id="dojo-form" class="flex gap-2 max-w-sm mx-auto" autocomplete="off">
                    <input id="dojo-input" inputmode="numeric" class="flex-1 rounded-xl bg-slate-950 border-2 border-orange-400/60 px-4 py-3 text-2xl font-bold text-white text-center outline-none focus:border-orange-300" placeholder="Svar">
                    <button class="btn-game px-5 rounded-xl bg-orange-500 hover:bg-orange-400 font-black text-slate-950">OK</button>
                </form>
                <div id="dojo-fb" class="text-center h-6 mt-2 text-sm font-bold"></div>
                <div class="text-center mt-3"><button id="dojo-quit" class="btn-game px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold">Avsluta</button></div>`;
            const inp = document.getElementById('dojo-input');
            document.getElementById('dojo-form').onsubmit = (e) => { e.preventDefault(); dojoAnswer(inp.value); };
            document.getElementById('dojo-quit').onclick = () => { stopDojo(); renderDojoMenu(); };
            let c = 3; const q = document.getElementById('dojo-q');
            q.textContent = c; inp.disabled = true;
            const cd = setInterval(() => {
                if (!dojo) { clearInterval(cd); return; }
                c--; if (c > 0) { q.textContent = c; return; }
                clearInterval(cd);
                inp.disabled = false; inp.focus();
                if (timed) dojo.timer = setInterval(() => {
                    if (!dojo) return;
                    dojo.left--; const tb = document.getElementById('dojo-timebar'); if (tb) tb.style.width = (dojo.left / DOJO_SECONDS * 100) + '%';
                    dojoStatus(); if (dojo.left <= 0) endDojo();
                }, 1000);
                dojoNext();
            }, 650);
            dojoStatus();
        }
        function dojoStatus() { const el = document.getElementById('dojo-status'); if (el && dojo) el.textContent = dojo.timed ? `✅ ${dojo.right}  ·  ⏱️ ${dojo.left} s` : `✅ ${dojo.right}  ·  ${dojo.n} / ${DOJO_UNTIMED}`; }
        function dojoNext() {
            if (!dojo) return;
            if (!dojo.timed && dojo.n >= DOJO_UNTIMED) { endDojo(); return; }
            let t; do { t = dojo.mode.gen(); } while (dojo.cur && t.q === dojo.cur.q);
            dojo.cur = t;
            document.getElementById('dojo-q').textContent = t.q + ' = ?';
            const inp = document.getElementById('dojo-input'); inp.value = ''; inp.focus();
            dojoStatus();
        }
        function dojoAnswer(v) {
            if (!dojo || dojo.busy || !dojo.cur || !String(v).trim()) return;
            const n = Number(String(v).trim().replace(/\s+/g, '').replace(',', '.').replace(/[−–]/g, '-'));
            const fb = document.getElementById('dojo-fb');
            dojo.n++;
            if (n === dojo.cur.a) {
                dojo.right++; fb.className = 'text-center h-6 mt-2 text-sm font-bold text-emerald-300'; fb.textContent = '✓';
                dojoNext();
            } else {
                dojo.wrong++; dojo.busy = true;
                fb.className = 'text-center h-6 mt-2 text-sm font-bold text-red-300'; fb.textContent = `${dojo.cur.q} = ${dojo.cur.a}`;
                setTimeout(() => { if (!dojo) return; dojo.busy = false; fb.textContent = ''; dojoNext(); }, 900);
            }
        }
        function endDojo() {
            if (!dojo) return;
            const d = dojo; stopDojo();
            let recTxt = '';
            if (d.timed) {
                const old = save.dojo.records[d.mode.id] || 0;
                if (d.right > old) { save.dojo.records[d.mode.id] = d.right; recTxt = old ? `🏅 NYTT REKORD! Förra rekordet var ${old}.` : '🏅 Ditt första rekord!'; }
                else recTxt = `Ditt rekord är ${old}. ${old - d.right <= 2 ? 'Så nära!' : 'Fortsätt öva – snabbheten kommer!'}`;
            }
            if (d.right > 0) { addXP(d.right); addFluid(d.right); }
            markPlayedToday();
            persistSave(); refreshMetaHud();
            document.getElementById('dojo-body').innerHTML = `
                <div class="text-center py-4">
                    <div class="font-math text-5xl text-orange-300">${d.right} rätt</div>
                    <div class="text-slate-300 mt-1">${d.timed ? `på ${DOJO_SECONDS} sekunder` : `av ${d.n} uppgifter`} · ${d.wrong} fel · +${d.right} XP</div>
                    ${recTxt ? `<div class="mt-3 font-bold text-amber-200">${recTxt}</div>` : ''}
                    <div class="flex gap-2 justify-center mt-5">
                        <button id="dojo-again" class="btn-game px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 font-black text-slate-950">Kör igen</button>
                        <button id="dojo-menu" class="btn-game px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold">Välj annat</button>
                    </div>
                </div>`;
            document.getElementById('dojo-again').onclick = () => startDojo(d.mode, d.timed);
            document.getElementById('dojo-menu').onclick = renderDojoMenu;
        }

        // =====================================================================
        // NÄTVÄTSKA – MATTEN ÄR BRÄNSLET
        // =====================================================================
        const WEB_SHOT_COST = 2, WEB_ZIP_COST = 5;
        function addFluid(n) {
            if (!(n > 0)) return;
            const before = save.webFluid;
            save.webFluid = Math.min(100, save.webFluid + n * (save.settings.fluidRate || 1));
            persistSave(); refreshFluidHud();
            if (before < 100 && save.webFluid >= 100) showToast('🕸️ Nätvätskan är full!', 'bg-slate-700/95');
        }
        function useFluid(n) {
            if (save.webFluid < n) {
                audio.playError();
                showToast('🕸️ Nätvätskan är slut! Klicka på den orange knappen mitt på skärmen (eller tryck L).', 'bg-amber-600/95'); refreshFluidCta();
                return false;
            }
            save.webFluid -= n; refreshFluidHud();
            clearTimeout(useFluid.t); useFluid.t = setTimeout(persistSave, 800);
            return true;
        }
        function refreshFluidCta() {
            const el = document.getElementById('fluid-cta'); if (!el) return;
            const show = appState.started && !appState.modalOpen && save.webFluid < WEB_SHOT_COST;
            if (show === el.classList.contains('hidden')) el.classList.toggle('hidden', !show);
        }
        function refreshFluidHud() {
            const f = Math.round(save.webFluid);
            const a = document.getElementById('hud-fluid'), b = document.getElementById('hud-fluid-bar'), c = document.getElementById('hud-coins');
            try { ptLastHud = ''; ptHud(); } catch (e) { if (a) a.textContent = ''; }
            if (c) c.textContent = `🪙 ${save.coins}`;
        }
        // Tre snabba uppgifter från distriktet (förfallna och svaga först)
        function startRefillSession() {
            const lvl = activeLevel, now = Date.now();
            const sk = (lvl.skills || []).slice().map(x => { const st = save.skillStats[x.skillId] || {}; return [((st.nextDue || 0) <= now ? 0 : 5) + (st.box || 0) + Math.random() * 2, x]; }).sort((a, b) => a[0] - b[0]).map(p => p[1]);
            mathMode = 'refill';
            mathQueue = sk.slice(0, 3).map(x => ({ level: lvl, skill: x }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '⏱️ MER SPELTID';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }

        // ---------------- siktlinje ----------------
        const raycaster = new THREE.Raycaster();
        function lookDir() {
            return new THREE.Vector3(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch)).normalize();
        }
        function handPos() {
            if (hand && hand.visible && camera.position.distanceTo(player.pos) < 2) { camera.updateMatrixWorld(true); return hand.userData.shooter.getWorldPosition(new THREE.Vector3()); }
            const d = lookDir(), r = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
            return player.pos.clone().addScaledVector(d, 0.8).addScaledVector(r, 0.35).add(new THREE.Vector3(0, -0.35, 0));
        }
        const webMat = new THREE.LineBasicMaterial({ color: 0xffffff });
        function webLine(a, b, life, mat) {
            const g = new THREE.BufferGeometry().setFromPoints([a, b]);
            const l = new THREE.Line(g, mat || webMat); scene.add(l);
            webLines.push({ l, life, max: life });
            return l;
        }
        let webLines = [], webShots = [], drones = [];

        // ---------------- skjuta nät ----------------
        const shotGeo = new THREE.SphereGeometry(0.28, 8, 6), shotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        function shootWeb() {
            if (!appState.started || appState.modalOpen) return;
            audio.init();
            const W = currentWeapon();
            if (weaponCd > 0) return;
            if (!useFluid(W.cost)) { firing = false; return; }
            weaponCd = W.rate;
            fireWeapon(W);
        }

        // ---------------- nätdrag upp på tak ----------------
        function webZip() {
            if (!appState.started || appState.modalOpen || player.zip) return;
            audio.init();
            if (!worldInfo || !worldInfo.zipMeshes) return;
            raycaster.set(camera.position, lookDir()); raycaster.far = gadgetOn('dragare') ? 140 : 90;
            const hit = raycaster.intersectObjects(worldInfo.zipMeshes, false)[0];
            if (!hit) { showToast('🪝 Sikta på ett hus för att dra dig upp på taket.', 'bg-slate-700/95'); return; }
            if (!useFluid(WEB_ZIP_COST)) return;
            const z = hit.object.userData.zip, r = z.rect;
            const tx = THREE.MathUtils.clamp(hit.point.x, r[0] + 1.2, r[1] - 1.2), tz = THREE.MathUtils.clamp(hit.point.z, r[2] + 1.2, r[3] - 1.2);
            const to = new THREE.Vector3(tx, z.topY + player.eyeHeight + 0.05, tz);
            const from = player.pos.clone();
            player.zip = { from, to, anchor: hit.point.clone(), t: 0, dur: Math.max(0.35, from.distanceTo(to) / (gadgetOn('dragare') ? 75 : 48)) };
            player.zip.line = webLine(handPos(), hit.point.clone(), 999);
            audio.playWeb();
        }
        function applyZip(dt) {
            const zp = player.zip;
            zp.t += dt / zp.dur;
            const k = Math.min(1, zp.t), e = k * k * (3 - 2 * k);
            const lift = Math.sin(k * Math.PI) * 3;
            player.pos.set(zp.from.x + (zp.to.x - zp.from.x) * e, zp.from.y + (zp.to.y - zp.from.y) * e + lift, zp.from.z + (zp.to.z - zp.from.z) * e);
            player.vy = 0; player.onGround = false;
            if (zp.line) { const pts = zp.line.geometry.attributes.position; pts.setXYZ(0, player.pos.x, player.pos.y - 0.4, player.pos.z); pts.needsUpdate = true; }
            if (k >= 1) {
                if (zp.line) { scene.remove(zp.line); zp.line.geometry.dispose(); webLines = webLines.filter(w => w.l !== zp.line); }
                player.zip = null; player.vy = 0;
            }
        }

        // ---------------- Doc Ocks drönare ----------------
        const DRONE_N = 6;
        function spawnDrones() {
            drones.forEach(d => { scene.remove(d.g); });
            drones = [];
            const spots = (worldInfo && worldInfo.droneSpots) || [[0, -20], [20, 0], [-20, 0]];
            const accent = new THREE.Color(activeLevel.accentColor || 0x38bdf8);
            for (let i = 0; i < DRONE_N; i++) {
                const sp = spots[i % spots.length];
                const g = new THREE.Group();
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.3 }));
                const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 6, 20), new THREE.MeshBasicMaterial({ color: accent })); ring.rotation.x = Math.PI / 2;
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 })); eye.position.set(0, -0.1, 0.8);
                const r1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.25), new THREE.MeshBasicMaterial({ color: 0x94a3b8 })); r1.position.y = 0.95;
                g.add(body, ring, eye, r1);
                scene.add(g);
                drones.push({ g, eye, rotor: r1, cx: sp[0], cz: sp[1], rad: 5 + Math.random() * 7, h: (sp[2] != null ? sp[2] : 5) + Math.random() * 3, ph: Math.random() * 6.28, sp: 0.35 + Math.random() * 0.3, state: 'fly', vy: 0, t: 0 });
            }
            refreshDroneHud();
        }
        function refreshDroneHud() {
            const el = document.getElementById('hud-drones'); if (!el) return;
            const left = drones.filter(d => d.state === 'fly').length;
            el.textContent = drones.length ? (left ? `🤖 Doc Ocks drönare kvar: ${left} / ${drones.length}` : '✅ Alla drönare nedskjutna!') : '';
        }
        function droneDown(d) {
            d.state = 'fall'; d.vy = 0; d.t = 0;
            const wrap = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
            d.g.add(wrap); d.eye.material.color.set(0x334155);
            save.coins += 2; persistSave(); refreshFluidHud(); refreshDroneHud();
            audio.playHit();
            const left = drones.filter(x => x.state === 'fly').length;
            if (!left) { save.coins += 10; persistSave(); refreshFluidHud(); showToast('🏆 Alla drönare i distriktet är nedskjutna! +10 🪙', 'bg-amber-600/95'); }
            else showToast(`🕸️ Träff! Drönaren är inspunnen. +2 🪙`, 'bg-slate-700/95');
        }

        // ---------------- varje bildruta ----------------
        function updateWebCombat(dt) {
            updateHand(dt);
            weaponCd = Math.max(0, weaponCd - dt);
            if (firing && weaponCd <= 0) { if (document.pointerLockElement === canvas || keys['KeyX'] || isTouchFiring()) shootWeb(); else firing = false; }
            if (mission) updateMission(dt);
            if (m2 && bossFight) m2End(); updateMission2(dt); updateHazards();
            updateRadio();
            updateNpcs();
            updateGuide(dt);
            ptTick(dt);
            guideColors();
            if (chase) updateChase(dt);
            if (race) updateRace(dt);
            updateGang(dt);
            if (bossFight) updateBossFight(dt);
            const t = performance.now() * 0.001;
            for (const d of drones) {
                if (d.state === 'fly') {
                    const dx = player.pos.x - d.g.position.x, dz = player.pos.z - d.g.position.z, dist = Math.hypot(dx, dz);
                    let x = d.cx + Math.cos(t * d.sp + d.ph) * d.rad, z = d.cz + Math.sin(t * d.sp + d.ph) * d.rad, y = d.h + Math.sin(t * 2 + d.ph) * 0.6;
                    // Nära spelaren: drönaren kommer fram och spanar (ofarlig)
                    if (dist < 22) {
                        // Ställer sig i en ring runt spelaren (9–12 m bort), var och en på sin egen plats
                        const a = d.ph + t * 0.25, rr = 9 + (d.rad % 3);
                        const tx = player.pos.x + Math.cos(a) * rr, tz = player.pos.z + Math.sin(a) * rr;
                        const k = Math.min(1, dt * 1.5);
                        x = d.g.position.x + (tx - d.g.position.x) * k; z = d.g.position.z + (tz - d.g.position.z) * k;
                    }
                    d.g.position.set(x, y, z);
                    { const ex = x - player.pos.x, ey = y - player.pos.y, ez = z - player.pos.z, ed = Math.hypot(ex, ey, ez); if (ed < 5 && ed > 0.01) { const k = 5 / ed; d.g.position.set(player.pos.x + ex * k, player.pos.y + ey * k, player.pos.z + ez * k); } }
                    d.g.lookAt(player.pos.x, y, player.pos.z);
                    d.rotor.rotation.y += dt * 25;
                    d.eye.material.color.setHex(dist < 22 && Math.sin(t * 10) > 0 ? 0xfca5a5 : 0xef4444);
                } else if (d.state === 'fall') {
                    d.vy -= 25 * dt; d.g.position.y = Math.max(0.9, d.g.position.y + d.vy * dt); d.g.rotation.z += dt * 3; d.t += dt;
                    if (d.t > 3) { d.state = 'gone'; scene.remove(d.g); }
                }
            }
            for (let i = webShots.length - 1; i >= 0; i--) {
                const w = webShots[i];
                const prev = w.m.position.clone();
                if (w.grav) w.v.y -= w.grav * dt;
                w.life -= dt;
                if (w.grow) { const k = 1 + (w.max - w.life) * w.grow; w.m.scale.setScalar(k); w.m.material.opacity = Math.max(0, w.life / w.max); }
                if (w.orient) w.m.lookAt(w.m.position.clone().add(w.v));
                shotDmg = w.dmg || 1; shotColor = w.color || null;
                let done = false;
                const nSub = Math.max(1, Math.ceil(w.v.length() * dt / 0.9));
                for (let k = 0; k < nSub && !done; k++) {
                    w.m.position.addScaledVector(w.v, dt / nSub);
                    for (const d of drones) if (d.state === 'fly' && d.g.visible && d.g.position.distanceTo(w.m.position) < (gadgetOn('magnet') ? 3.0 : 1.9)) { droneDown(d); done = true; break; }
                    if (!done && bossFight && bossMinionHit(w.m.position)) done = true;
                    if (!done && bossFight && bossStyleHit2(w.m.position)) done = true;
                    if (!done && bossFight && bossShotHit(w.m.position)) done = true;
                    if (!done && m2 && m2ShotHit(w.m.position)) done = true;
                    if (!done && mission && missionShotHit(w.m.position)) done = true;
                    if (!done && chase && chaseShotHit(w.m.position)) done = true;
                    if (!done && gangShotHit(w.m.position)) done = true;
                    if (!done) for (const p of platforms) { const q = w.m.position; if (q.x > p.minX && q.x < p.maxX && q.z > p.minZ && q.z < p.maxZ && q.y < p.topY) { done = true; break; } }
                }
                if (w.life <= 0 || w.m.position.y < 0.1) done = true;
                if (w.trail !== false) webLine(prev, w.m.position.clone(), 0.18, w.trailMat);
                if (done) { scene.remove(w.m); webShots.splice(i, 1); }
            }
            for (let i = webLines.length - 1; i >= 0; i--) {
                const w = webLines[i]; if (w.max >= 999) continue;
                w.life -= dt; if (w.life <= 0) { scene.remove(w.l); w.l.geometry.dispose(); webLines.splice(i, 1); }
            }
        }

        // =====================================================================
        // BOSSFIGHT I REALTID
        // =====================================================================
        var bossFight = null, pendingBoss = null;
        const BOSS_CENTER = { x: 0, z: -8 }, BOSS_WEB_DMG = 4;
        const bossHeartsMax = () => gadgetOn('hjarta') ? 5 : 4;
        function bossDifficulty(lvl) {
            const i = Math.max(0, getAllLevelsSorted().indexOf(lvl));
            return { orbEvery: Math.max(1.5, 3.3 - i * 0.16), burst: lvl.id === 'level6' ? 3 : i >= 5 ? 2 : 1, orbSpeed: 14 + Math.min(6, i) };
        }
        function textSprite(text, color) {
            const c = document.createElement('canvas'); c.width = 768; c.height = 128;
            const x = c.getContext('2d');
            x.fillStyle = 'rgba(2,6,23,0.75)'; x.fillRect(0, 14, 768, 100);
            x.font = "bold 60px 'Atkinson Hyperlegible', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillStyle = color; x.fillText(text, 384, 66);
            const tex = new THREE.CanvasTexture(c);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
            sp.scale.set(12, 2, 1);
            return sp;
        }
        function makeBossModel(lvl, B) {
            const i = Math.max(0, getAllLevelsSorted().indexOf(lvl));
            const accent = new THREE.Color(lvl.accentColor || 0xef4444);
            const g = new THREE.Group();
            const geos = [() => new THREE.IcosahedronGeometry(2.6, 0), () => new THREE.BoxGeometry(4, 3.4, 4), () => new THREE.OctahedronGeometry(2.9, 0), () => new THREE.DodecahedronGeometry(2.6, 0)];
            const coreMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35, roughness: 0.45, emissive: 0x000000, flatShading: true });
            const core = new THREE.Mesh(geos[i % geos.length](), coreMat);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 32), new THREE.MeshBasicMaterial({ color: accent })); ring.rotation.x = Math.PI / 2;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 })); eye.position.set(0, 0.3, 2.5);
            const shield = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.28, depthWrite: false }));
            shield.visible = false;
            const label = textSprite(`${B.emoji} ${B.name}`, '#fde68a'); label.position.y = 5.6;
            g.add(core, ring, eye, shield, label);
            const tent = [], tMat = new THREE.MeshStandardMaterial({ color: 0xa8b3c4, metalness: 0.3, roughness: 0.4 }), tipMat = new THREE.MeshBasicMaterial({ color: accent });
            for (let c = 0; c < 4; c++) {
                const chain = [];
                for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55 - k * 0.04, 8, 6), k === 6 ? tipMat : tMat); g.add(m); chain.push(m); }
                tent.push(chain);
            }
            scene.add(g);
            return { g, core, ring, eye, shield, tent };
        }
        function startBossFight(lvl) {
            if (lvl.id !== activeLevel.id) buildDistrictScene(lvl);
            closeNonBlockingModals();
            if (bossFight) endBossFight();
            if ((save.bossRetry || {})[lvl.id]) { openBossRetry(lvl); return; }
            const B = bossFor(lvl), D = bossDifficulty(lvl);
            const shuffled = (arr) => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
            const own = shuffled((lvl.skills || []).map(sk => ({ level: lvl, skill: sk })));
            const levels = getAllLevelsSorted(), idx = levels.indexOf(lvl);
            const earlier = shuffled(levels.slice(0, Math.max(0, idx)).filter(l => save.completedLevels.includes(l.id)).flatMap(l => (l.skills || []).map(sk => ({ level: l, skill: sk })))).slice(0, 2);
            let pool = shuffled(own.slice(0, 6 - earlier.length).concat(earlier));
            while (pool.length < 6 && own.length) pool.push(own[pool.length % own.length]);
            const m = makeBossModel(lvl, B);
            bossLevel = lvl;
            bossFight = { lvl, B, D, m, g: m.g, hp: 100, phaseStart: 100, shield: false, shieldsDone: 0, hearts: bossHeartsMax(), inv: 0, t: 0, flash: 0,
                nextOrb: 2.5, nextWave: 8, warned: false, orbs: [], waves: [], bombs: [], pool, state: 'fight', bombCharge: 0, waitT: 0, blockMsgT: 0,
                php: bossPhpMax(), phase: 1, weakT: 0, weakPending: 0, zones: [], nextZone: 6, heals: [], nextHeal: 14 };
            drones.forEach(d => { d.g.visible = false; });
            if (worldInfo && worldInfo.bossCenter) player.pos.set(BOSS_CENTER.x, player.eyeHeight, BOSS_CENTER.z + 14); else player.pos.set(0, player.eyeHeight, 20);
            player.vy = 0; player.yaw = 0; player.pitch = 0.2; player.zip = null;
            document.getElementById('boss-hud').classList.remove('hidden');
            refreshBossHud(bossIntroText(lvl));
            audio.playError();
            showToast(`${B.emoji} ${B.name} är här!`, 'bg-red-700/95');
        }
        function endBossFight() {
            const F = bossFight; if (!F) return;
            bossStyleClear(F); bossStyleClear2(F); bossStyleClear3(F);
            scene.remove(F.g);
            F.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
            F.orbs.forEach(o => scene.remove(o.m)); F.waves.forEach(w => scene.remove(w.m)); F.bombs.forEach(b => scene.remove(b.m));
            bossFight = null;
            document.getElementById('boss-hud').classList.add('hidden');
            drones.forEach(d => { d.g.visible = true; });
        }
        function refreshBossHud(msg) {
            const F = bossFight; if (!F) return;
            document.getElementById('bh-name').textContent = `${F.B.emoji} ${F.B.name} · Fas ${F.phase || 1}${F.weakT > 0 ? ' ⭐' : ''}`;
            const hh = document.getElementById('bh-hearts'); hh.textContent = `❤️ ${Math.max(0, Math.round(F.php))} HP`; hh.className = 'text-sm whitespace-nowrap font-black ' + (F.php <= 30 ? 'text-red-400 animate-pulse' : F.php <= 60 ? 'text-amber-300' : 'text-emerald-300');
            const hp = document.getElementById('bh-hp');
            hp.style.width = Math.max(0, F.hp) + '%';
            hp.className = 'h-full transition-all duration-200 ' + (F.shield ? 'bg-gradient-to-r from-sky-500 to-blue-300' : 'bg-gradient-to-r from-red-600 to-orange-400');
            if (msg !== undefined) document.getElementById('bh-msg').textContent = msg;
        }
        function bossDamage(n) {
            const F = bossFight; if (!F || F.state === 'dying') return;
            const mult = F.weakT > 0 ? 3 : 1;
            F.hp = Math.max(0, F.hp - n * mult); F.flash = 0.15;
            audio.playHit();
            if (F.phase === 1 && F.hp <= 66) { F.phase = 2; F.D = Object.assign({}, F.D, { orbEvery: F.D.orbEvery * 0.85 }); showToast(`${F.B.emoji} FAS 2! ${F.B.name} blir arg – akta dig för de röda cirklarna!`, 'bg-red-700/95'); }
            else if (F.phase === 2 && F.hp <= 33) { F.phase = 3; F.D = Object.assign({}, F.D, { orbEvery: F.D.orbEvery * 0.85, burst: F.D.burst + 1 }); showToast(`${F.B.emoji} SISTA FASEN! Allt går snabbare – håll ut!`, 'bg-red-700/95'); }
            if (F.hp <= 0) {
                F.state = 'dying'; F.dieT = 1.6;
                bossClearFx(F);
                refreshBossHud('💥 Bossen faller!');
                return;
            }
            refreshBossHud();
        }
        function raiseShield() {
            const F = bossFight;
            F.shield = true; F.state = 'shieldwait'; F.waitT = 1.8;
            F.orbs.forEach(o => scene.remove(o.m)); F.orbs = []; F.waves.forEach(w => scene.remove(w.m)); F.waves = [];
            refreshBossHud('🛡️ Sköld! Nät biter inte. Ladda NÄTBOMBEN med matte …');
            showToast('🛡️ Bossen sätter upp en sköld! Bara en nätbomb krossar den – ladda den med matte!', 'bg-sky-700/95');
        }
        function startShieldSession() {
            const F = bossFight; if (!F) return;
            mathMode = 'bossshield';
            const a = (F.shieldsDone * 3) % F.pool.length;
            mathQueue = [0, 1, 2].map(k => F.pool[(a + k) % F.pool.length]);
            const mq = bossMechItems(F.lvl, F.shieldsDone); if (mq) mathQueue = mq;
            mathDone = 0; F.bombCharge = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '💣 LADDA NÄTBOMBEN';
            document.getElementById('boss-emoji').textContent = F.B.emoji;
            document.getElementById('boss-name').textContent = `${F.B.name} – sköld uppe`;
            document.getElementById('boss-hp').style.width = F.hp + '%';
            document.getElementById('boss-bar').classList.remove('hidden'); document.getElementById('boss-bar').classList.add('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
            bossMechIntro();
        }
        function bossChargeHit() {
            bossMechAmmo();
            const em = document.getElementById('boss-emoji');
            if (em && em.animate) em.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 });
        }
        function endShieldSession() {
            appState.modalOpen = false;
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            const F = bossFight; if (!F) return;
            F.shield = false; F.state = 'fight'; F.shieldsDone++;
            F.phaseStart = F.shieldsDone === 1 ? 66 : F.shieldsDone === 2 ? 33 : 12;
            F.nextOrb = 2.2; F.nextWave = 6;
            const dmg = Math.round(6 + 4 * F.bombCharge);
            const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 1 }));
            b.position.copy(F.g.position); scene.add(b); F.bombs.push({ m: b, t: 0 });
            audio.playSuccess();
            showToast(`💣 NÄTBOMB! Skölden krossas – ${dmg} i skada!`, 'bg-emerald-600/95');
            bossDamage(dmg);
            refreshBossHud('Skölden är borta – skjut igen!');
        }
        function bossShotHit(p) {
            const F = bossFight; if (!F) return false;
            for (let i = F.orbs.length - 1; i >= 0; i--) if (F.orbs[i].m.position.distanceTo(p) < 1.5) { scene.remove(F.orbs[i].m); F.orbs.splice(i, 1); audio.playWeb(); return true; }
            if (F.state === 'dying') return false;
            if (F.g.position.distanceTo(p) < (gadgetOn('magnet') ? 5.4 : 4.4)) {
                if (F.shield) { if (F.blockMsgT <= 0) { refreshBossHud('🛡️ Skölden stoppar nätet! Ladda nätbomben med matte.'); F.blockMsgT = 1.5; } return true; }
                bossDamage(BOSS_WEB_DMG * shotDmg);
                return true;
            }
            return false;
        }
        function bossHurtPlayer(dmg) {
            const F = bossFight; if (!F || F.inv > 0 || F.state === 'dying') return;
            F.php = Math.max(0, F.php - (dmg || 18)); F.inv = 1.0;
            const fl = document.getElementById('hurt-flash'); fl.style.opacity = '0.45'; setTimeout(() => { fl.style.opacity = '0'; }, 160);
            audio.playError();
            if (F.php <= 0) { bossLose(); return; }
            refreshBossHud(`Aj! ${Math.round(F.php)} HP kvar.`);
        }
        function fireOrb(k) {
            const F = bossFight;
            const from = F.g.position.clone().add(new THREE.Vector3(0, -1.2, 0));
            const side = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)).multiplyScalar((k - (F.D.burst - 1) / 2) * 2.6);
            const to = player.pos.clone().add(new THREE.Vector3(0, -0.9, 0)).add(side);
            const v = to.sub(from).normalize().multiplyScalar(F.D.orbSpeed);
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
            const glow = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.35, depthWrite: false }));
            m.add(glow); m.position.copy(from); scene.add(m);
            F.orbs.push({ m, v, life: 6 });
        }
        function spawnWave() {
            const F = bossFight;
            const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
            m.rotation.x = -Math.PI / 2; m.position.set(F.g.position.x, 0.25, F.g.position.z); scene.add(m);
            F.waves.push({ m, r: 1, cx: F.g.position.x, cz: F.g.position.z, hit: false });
            F.weakPending = 1.8;
        }
        function bossWin() {
            const F = bossFight; if (!F) return;
            const first = !save.bossesBeaten.includes(F.lvl.id), name = F.B.name;
            endBossFight();
            bossDefeated();
            save.coins += first ? 25 : 8; persistSave(); refreshFluidHud();
            showToast(`🏆 ${name} är besegrad! +${first ? 60 : 20} XP och +${first ? 25 : 8} 🪙`, 'bg-amber-600/95');
        }
        function updateBossFight(dt) {
            const F = bossFight; F.t += dt; const t = F.t;
            F.inv = Math.max(0, F.inv - dt); F.blockMsgT -= dt;
            // Nätbombens ljusklot
            for (let i = F.bombs.length - 1; i >= 0; i--) { const b = F.bombs[i]; b.t += dt; b.m.scale.setScalar(1 + b.t * 14); b.m.material.opacity = Math.max(0, 1 - b.t / 0.7); if (b.t > 0.7) { scene.remove(b.m); F.bombs.splice(i, 1); } }
            if (F.state === 'dying') {
                F.g.rotation.y += dt * 7; F.g.position.y = Math.max(1, F.g.position.y - dt * 5); F.g.scale.multiplyScalar(Math.max(0.2, 1 - dt * 0.8));
                F.dieT -= dt; if (F.dieT <= 0) bossWin();
                return;
            }
            // Flyger i en oval över torget och vänder sig mot spelaren
            const ang = t * 0.33, R = F.shieldsDone >= 2 ? 13 : 10;
            F.g.position.set(BOSS_CENTER.x + Math.cos(ang) * R, 10 + Math.sin(t * 1.3) * 1.2, BOSS_CENTER.z + Math.sin(ang) * R * 0.7);
            F.g.lookAt(player.pos.x, F.g.position.y, player.pos.z);
            F.m.ring.rotation.z += dt * 2;
            F.m.tent.forEach((chain, c) => {
                const a = c * Math.PI / 2 + Math.PI / 4;
                chain.forEach((m, k) => { const q = k / 6; m.position.set(Math.cos(a) * (2 + q * 4) + Math.sin(t * 1.7 + c) * q, -1 - q * 5 + Math.sin(t * 2.2 + c + q * 3) * 0.9 * q, Math.sin(a) * (2 + q * 4) + Math.cos(t * 1.9 + c) * q); });
            });
            F.m.shield.visible = F.shield; if (F.shield) F.m.shield.scale.setScalar(1 + Math.sin(t * 6) * 0.04);
            F.flash -= dt; F.m.core.material.emissive.setHex(F.flash > 0 ? 0xb91c1c : F.weakT > 0 ? (Math.sin(t * 18) > 0 ? 0xfacc15 : 0xb45309) : 0x000000);
            F.m.eye.material.color.setHex(F.shield ? 0x60a5fa : 0xef4444);
            // Klot
            const body = player.pos.clone(); body.y -= 1.1;
            for (let i = F.orbs.length - 1; i >= 0; i--) {
                const o = F.orbs[i]; o.m.position.addScaledVector(o.v, dt); o.life -= dt;
                let gone = o.life <= 0 || o.m.position.y < 0.3;
                if (!gone && o.m.position.distanceTo(body) < 1.5) { bossHurtPlayer(18); gone = true; }
                if (gone) { scene.remove(o.m); F.orbs.splice(i, 1); }
            }
            // Chockvågor – hoppa över dem
            const feet = player.pos.y - player.eyeHeight;
            for (let i = F.waves.length - 1; i >= 0; i--) {
                const w = F.waves[i]; w.r += 13 * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0.2, 0.85 - w.r / 45);
                const d = Math.hypot(player.pos.x - w.cx, player.pos.z - w.cz);
                if (!w.hit && Math.abs(d - w.r) < 1.1 && feet < 0.9) { w.hit = true; bossHurtPlayer(25); }
                if (w.r > 36) { scene.remove(w.m); F.waves.splice(i, 1); }
            }
            if (F.state === 'shieldwait') {
                F.waitT -= dt;
                if (F.waitT <= 0) { F.waitT = 1.8; startShieldSession(); }
                return;
            }
            bossExtra(dt);
            bossStyleExtra(dt); bossStyleExtra2(dt); bossStyleExtra3(dt);
            if (!bossHas('wave')) { F.nextWave = 99; F.warned = true; }
            F.nextOrb -= dt;
            if (F.nextOrb <= 0) { F.nextOrb = F.D.orbEvery * (0.8 + Math.random() * 0.4); for (let k = 0; k < F.D.burst; k++) fireOrb(k); }
            F.nextWave -= dt;
            if (F.nextWave <= 1.3 && !F.warned) { F.warned = true; refreshBossHud('⚠️ CHOCKVÅG! Hoppa över ringen (mellanslag)!'); }
            if (F.nextWave <= 0) { F.nextWave = (F.shieldsDone >= 2 ? 5 : 8) + Math.random() * 3; F.warned = false; spawnWave(); setTimeout(() => { if (bossFight === F && F.state === 'fight') refreshBossHud(F.shield ? undefined : 'Skjut nät på bossen!'); }, 2500); }
        }

        // =====================================================================
        // SPINDELBUTIKEN – dräkter och prylar för 🪙 (inget kan förloras)
        // =====================================================================
        const SUITS = [
            { id: 'classic', name: 'Klassiska dräkten', icon: '🕷️', price: 0, glove: 0xdc2626, arm: 0x1d4ed8, stripe: 0x111827, web: 0xffffff, desc: 'Röd och blå – där allt började.' },
            { id: 'noir', name: 'Noir-dräkten', icon: '🎩', price: 60, glove: 0x6b7280, arm: 0x1f2937, stripe: 0x9ca3af, web: 0xd1d5db, desc: 'Grå detektiv från en svartvit stad.' },
            { id: 'smyg', name: 'Smygdräkten', icon: '🥷', price: 90, glove: 0x0f172a, arm: 0x1e3a8a, stripe: 0x22d3ee, web: 0x67e8f9, desc: 'Mörkblå med cyanfärgat nät.' },
            { id: 'symbiot', name: 'Symbiot-dräkten', icon: '🖤', price: 120, glove: 0x0a0a0a, arm: 0x111111, stripe: 0xf8fafc, web: 0xf8fafc, desc: 'Helsvart med en vit spindel.' },
            { id: 'gnista', name: 'Gnist-dräkten', icon: '⚡', price: 150, glove: 0x111111, arm: 0x7f1d1d, stripe: 0xef4444, web: 0xfca5a5, desc: 'Svart och röd – nätet glöder.' },
            { id: 'jarn', name: 'Järnspindeln', icon: '🤖', price: 200, glove: 0xb91c1c, arm: 0xca8a04, stripe: 0xfacc15, web: 0xfde047, desc: 'Guld och rött med metallarmar.' },
            { id: 'arktis', name: 'Arktis-dräkten', icon: '❄️', price: 250, glove: 0xe2e8f0, arm: 0x7dd3fc, stripe: 0x0ea5e9, web: 0xbae6fd, desc: 'Isvit med iskallt nät.' },
            { id: 'guld', name: 'Guldspindeln', icon: '👑', price: 400, glove: 0xeab308, arm: 0xa16207, stripe: 0xfef08a, web: 0xfacc15, desc: 'För den som räknat riktigt mycket.' }
        ];
        const GADGETS = [
            { id: 'radar', name: 'Drönarradar', icon: '📡', price: 30, desc: 'Visar Doc Ocks drönare som röda prickar på radarn.' },
            { id: 'fjader', name: 'Fjäderskor', icon: '🦘', price: 40, desc: 'Hoppa ungefär 50 % högre.' },
            { id: 'turbo', name: 'Turbo-sneakers', icon: '👟', price: 50, desc: 'Springer ännu snabbare med Shift.' },
            { id: 'dragare', name: 'Snabb-dragare', icon: '🪝', price: 70, desc: 'Nätdraget når längre och går snabbare.' },
            { id: 'magnet', name: 'Nätmagnet', icon: '🧲', price: 80, desc: 'Nätet träffar lättare – siktet blir större.' },
            { id: 'hjarta', name: 'Extra hjärta', icon: '❤️', price: 100, desc: 'Fem hjärtan i bossfighter i stället för fyra.' },
            { id: 'dubbel', name: 'Dubbelskott', icon: '🕸️', price: 150, desc: 'Skjuter två nät samtidigt för samma vätska.' }
        ];
        let shopTab = 'suits';
        function gadgetOn(id) { return !!(save.owned && save.owned.includes('g_' + id) && save.gadgets[id] !== false); }
        function currentSuit() { return SUITS.find(x => x.id === save.suit) || SUITS[0]; }
        function openShop() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            renderShop();
            document.getElementById('modal-shop').classList.remove('hidden');
        }
        function renderShop() {
            document.getElementById('shop-coins').textContent = `🪙 ${save.coins}`;
            document.querySelectorAll('.shop-tab').forEach(b => { const on = b.dataset.shoptab === shopTab; b.className = `shop-tab btn-game px-3 py-1.5 rounded-xl text-xs font-bold ${on ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`; });
            const body = document.getElementById('shop-body'); body.innerHTML = '';
            if (shopTab === 'weapons') { renderWeaponShop(body); return; }
            const list = shopTab === 'suits' ? SUITS : GADGETS;
            for (const it of list) {
                const key = shopTab === 'suits' ? it.id : 'g_' + it.id;
                const owned = save.owned.includes(key);
                const card = document.createElement('div');
                card.className = 'rounded-2xl bg-slate-900/80 border border-white/10 p-3 flex flex-col gap-2';
                let swatch = '';
                if (shopTab === 'suits') {
                    const hx = (n) => '#' + n.toString(16).padStart(6, '0');
                    swatch = `<div class="flex gap-1">${[it.glove, it.arm, it.stripe, it.web].map(c => `<span class="w-5 h-5 rounded-full border border-white/30" style="background:${hx(c)}"></span>`).join('')}</div>`;
                }
                card.innerHTML = `<div class="flex items-center gap-2"><span class="text-3xl">${it.icon}</span><div><div class="font-bold text-white text-sm">${it.name}</div><div class="text-[11px] text-slate-300">${it.desc}</div></div></div>${swatch}`;
                const btn = document.createElement('button');
                btn.className = 'btn-game w-full py-2 rounded-xl text-xs font-black mt-auto';
                if (!owned) {
                    const can = save.coins >= it.price;
                    btn.textContent = can ? `Köp för 🪙 ${it.price}` : `🪙 ${it.price} – du behöver ${it.price - save.coins} till`;
                    btn.className += can ? ' bg-amber-500 hover:bg-amber-400 text-slate-950' : ' bg-slate-700 text-slate-400 cursor-not-allowed';
                    btn.disabled = !can;
                    btn.onclick = () => buyItem(key, it);
                } else if (shopTab === 'suits') {
                    const worn = save.suit === it.id;
                    btn.textContent = worn ? '✓ Du har den på dig' : 'Ta på dig';
                    btn.className += worn ? ' bg-emerald-700 text-white' : ' bg-cyan-600 hover:bg-cyan-500 text-white';
                    btn.onclick = () => { save.suit = it.id; persistSave(); applySuit(); renderShop(); };
                } else {
                    const on = save.gadgets[it.id] !== false;
                    btn.textContent = on ? '✓ Påslagen (klicka för att stänga av)' : 'Avstängd (klicka för att slå på)';
                    btn.className += on ? ' bg-emerald-700 hover:bg-emerald-600 text-white' : ' bg-slate-700 hover:bg-slate-600 text-slate-200';
                    btn.onclick = () => { save.gadgets[it.id] = !on; persistSave(); renderShop(); };
                }
                card.appendChild(btn);
                body.appendChild(card);
            }
        }
        function buyItem(key, it) {
            if (save.owned.includes(key) || save.coins < it.price) return;
            save.coins -= it.price;
            save.owned.push(key);
            if (!key.startsWith('g_')) save.suit = it.id; else save.gadgets[it.id] = true;
            persistSave(); refreshFluidHud(); applySuit();
            audio.playSuccess();
            showToast(`🛍️ Du köpte ${it.icon} ${it.name}!`, 'bg-amber-600/95');
            renderShop();
        }

        // ---------------- handen med nätskjutaren (syns i bild) ----------------
        let hand = null, handKick = 0;
        function buildHand() {
            if (!camera.parent) scene.add(camera);
            hand = new THREE.Group();
            const mk = (geo) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }));
            hand.userData.arm = mk(new THREE.BoxGeometry(0.16, 0.16, 0.5)); hand.userData.arm.position.set(0, 0, 0.2);
            hand.userData.glove = mk(new THREE.BoxGeometry(0.19, 0.13, 0.2)); hand.userData.glove.position.set(0, 0.01, -0.13);
            hand.userData.stripe = mk(new THREE.BoxGeometry(0.17, 0.03, 0.36)); hand.userData.stripe.position.set(0, 0.09, 0.22);
            hand.userData.shooter = mk(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 10)); hand.userData.shooter.rotation.x = Math.PI / 2; hand.userData.shooter.position.set(0, -0.1, -0.08);
            hand.add(hand.userData.arm, hand.userData.glove, hand.userData.stripe, hand.userData.shooter);
            hand.position.set(0.3, -0.26, -0.9); hand.rotation.set(0.15, 0.22, 0); hand.scale.setScalar(0.65);
            hand.visible = false;
            camera.add(hand);
            const lamp = new THREE.PointLight(0xffffff, 0.45, 3); lamp.position.set(0.3, 0.2, 0); camera.add(lamp);
            applySuit();
        }
        function applySuit() {
            refreshWeaponModel();
            const S = currentSuit();
            webMat.color.setHex(S.web); shotMat.color.setHex(S.web);
            if (!hand) return;
            hand.userData.glove.material.color.setHex(S.glove);
            hand.userData.arm.material.color.setHex(S.arm);
            hand.userData.stripe.material.color.setHex(S.stripe);
            hand.userData.shooter.material.color.setHex(0x94a3b8);
        }
        function updateHand(dt) {
            if (!hand) buildHand();
            hand.visible = true;
            handKick = Math.max(0, handKick - dt);
            const bob = Math.sin(performance.now() * 0.006) * 0.008;
            hand.position.set(0.3, -0.26 + bob, -0.9 + handKick * 0.6);
        }

        // =====================================================================
        // HEMLIGT UPPDRAG – Doc Ocks labb under staden (ligger vid x = 400)
        // =====================================================================
        const MX = 400, M_H = 9, M_ENTRY = { x: -14, z: 22 };
        let mission = null, pendingDoor = null;
        function mBox(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); districtGroup.add(m); return m; }
        function mPlat(x0, x1, z0, z1, h) { const p = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, topY: h }; platforms.push(p); return p; }
        function buildMission(level) {
            const accent = new THREE.Color(level.accentColor || 0x22d3ee);
            const wallM = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.3 });
            const stripM = new THREE.MeshBasicMaterial({ color: accent });
            const doorM = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4, metalness: 0.5, emissive: 0x450a0a });
            // Golv och tak
            const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 118), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
            floor.rotation.x = -Math.PI / 2; floor.position.set(MX, 0.02, -56); districtGroup.add(floor);
            const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 118), new THREE.MeshStandardMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
            ceil.rotation.x = Math.PI / 2; ceil.position.set(MX, M_H, -56); districtGroup.add(ceil);
            for (let z = -4; z > -112; z -= 8) mBox(6, 0.15, 0.6, stripM, MX, M_H - 0.1, z);
            // Väggar [x0, x1, z0, z1] relativt MX
            const W = [
                [-9, -8, -14, 1], [8, 9, -14, 1], [-9, 9, 0, 1], [-9, -3, -15, -14], [3, 9, -15, -14],
                [-4, -3, -43, -15], [3, 4, -43, -15],
                [-11, -3, -44, -43], [3, 11, -44, -43], [-11, -10, -64, -43], [10, 11, -64, -43], [-11, -3, -65, -64], [3, 11, -65, -64],
                [-8, -7, -94, -65], [7, 8, -94, -65], [-8, -3, -95, -94], [3, 8, -95, -94],
                [-9, -8, -112, -95], [8, 9, -112, -95], [-9, 9, -113, -112]
            ];
            for (const [a, b, c, d] of W) {
                const x0 = MX + a, x1 = MX + b;
                mBox(x1 - x0, M_H, d - c, wallM, (x0 + x1) / 2, M_H / 2, (c + d) / 2);
                for (const y of [1.1, 6]) mBox(x1 - x0 + 0.06, 0.12, d - c + 0.06, stripM, (x0 + x1) / 2, y, (c + d) / 2);
                mPlat(x0, x1, c, d, M_H);
                if (worldInfo) worldInfo.radarRects.push([x0, x1, c, d]);
            }
            // Dörrar
            const doors = {};
            const mkDoor = (id, z0, text) => {
                const m = mBox(6, M_H, 1, doorM, MX, M_H / 2, z0 + 0.5);
                const sign = textSprite(text, '#fde68a'); sign.scale.set(6, 1, 1); sign.position.set(0, -0.5, 0.75); m.add(sign);
                doors[id] = { id, z0, m, p: null, open: false };
            };
            mkDoor('A', -15, '🔐 KODLÅS'); mkDoor('B', -65, '🚨 LARMLÅST'); mkDoor('C', -95, '🔐 KODLÅS');
            // Laserstrålar i korridoren
            const beamM = new THREE.MeshBasicMaterial({ color: 0xff1f1f });
            [[-24, 1.3, 0], [-35, 1.8, 2]].forEach(([bz, sp, ph]) => {
                const g = new THREE.Group(); g.position.set(MX, 0, bz);
                const beam = new THREE.Mesh(new THREE.BoxGeometry(6, 0.16, 0.16), beamM); beam.position.y = 0.75; g.add(beam);
                const glow = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0.25, depthWrite: false })); glow.position.y = 0.75; g.add(glow);
                districtGroup.add(g);
                lasers.push({ mesh: g, baseZ: bz, rangeZ: 4.5, speed: sp, phase: ph });
            });
            // Kameradrönare med ljuskägla
            const cams = [[-5, -50, 4, 0.8], [4, -55, 5, 1.0], [0, -60, 6, 0.7]].map(([ox, z, amp, sp], i) => {
                const g = new THREE.Group();
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 }));
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 })); eye.position.y = -0.7;
                const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.8, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
                cone.position.y = -2.4;
                g.add(body, eye, cone); districtGroup.add(g);
                return { g, cone, eye, cx: MX + ox, cz: z, amp, sp, ph: i * 2, alive: true, vy: 0 };
            });
            // Strömförande golv och pelare
            const zapM = new THREE.MeshBasicMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.7 });
            const zap = new THREE.Mesh(new THREE.PlaneGeometry(14, 25), zapM); zap.rotation.x = -Math.PI / 2; zap.position.set(MX, 0.05, -79); districtGroup.add(zap);
            for (let z = -67; z > -92; z -= 2.5) mBox(14, 0.03, 0.12, new THREE.MeshBasicMaterial({ color: 0xfacc15 }), MX, 0.07, z);
            const pillarM = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.3 });
            [[0, -69, 1.2], [-3, -73, 2.0], [2, -77, 1.2], [-2, -81, 2.4], [2, -85, 1.6], [0, -89, 1.2]].forEach(([ox, z, h]) => {
                mBox(2.4, h, 2.4, pillarM, MX + ox, h / 2, z);
                mBox(2.5, 0.08, 2.5, stripM, MX + ox, h + 0.02, z);
                mPlat(MX + ox - 1.2, MX + ox + 1.2, z - 1.2, z + 1.2, h);
            });
            // Valvet
            const chest = new THREE.Group(); chest.position.set(MX, 0, -106);
            const gold = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.25, emissive: 0x4d3800 });
            const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.5), gold); base.position.y = 0.6;
            const lid = new THREE.Group(); lid.position.set(0, 1.2, -0.75);
            const lidM = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 1.6), gold); lidM.position.set(0, 0.2, 0.75); lid.add(lidM);
            chest.add(base, lid); districtGroup.add(chest);
            const glowRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 6, 30), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); glowRing.rotation.x = Math.PI / 2; glowRing.position.set(MX, 0.1, -106); glowRing.userData.spin = true; districtGroup.add(glowRing);
            // Portal ut
            const portal = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.15, 8, 30), new THREE.MeshBasicMaterial({ color: 0xa78bfa })); portal.position.set(MX, 2, -110.5); portal.visible = false; districtGroup.add(portal);
            // Ingången i staden: lila ring på torget
            const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.18, 8, 32), new THREE.MeshBasicMaterial({ color: 0xa855f7 })); ring.rotation.x = Math.PI / 2; ring.position.set(M_ENTRY.x, 0.12, M_ENTRY.z); districtGroup.add(ring);
            const hatch = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.6 })); hatch.position.set(M_ENTRY.x, 0.06, M_ENTRY.z); districtGroup.add(hatch);
            const beamUp = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 14, 8), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.35, depthWrite: false })); beamUp.position.set(M_ENTRY.x, 7, M_ENTRY.z); districtGroup.add(beamUp);
            const done = save.missionsDone.includes(level.id);
            interactables.push({ type: 'mission', id: 'm_entry', pos: new THREE.Vector3(M_ENTRY.x, 0, M_ENTRY.z), radarColor: '#a855f7',
                label: done ? '🕳️ HEMLIGT UPPDRAG: Smyg in i labbet igen (F)' : '🕳️ HEMLIGT UPPDRAG: Ta dig in i Doc Ocks labb (F)', onUse: enterMission });
            mission = { level, doors, cams, zapM, chest, lid, portal, inside: false, chestOpen: false, zapCd: 0, spotCd: 0, objective: '' };
            mission.exitObj = { type: 'mission', id: 'm_exit', pos: new THREE.Vector3(MX, 0, -110.5), radarColor: '#a78bfa', label: '🌀 TILLBAKA TILL STADEN (F)', onUse: leaveMission };
            mission.leaveObj = { type: 'mission', id: 'm_leave', pos: new THREE.Vector3(MX - 6, 0, -1), radarColor: '#a78bfa', label: '🚪 LÄMNA LABBET (F)', onUse: leaveMission };
            mission.chestObj = { type: 'mission', id: 'm_chest', pos: new THREE.Vector3(MX, 0, -104), radarColor: '#facc15', label: '🎁 ÖPPNA VALVET (F)', onUse: openVault };
            resetMission();
        }
        function doorObj(d) {
            if (!d.obj) d.obj = { type: 'door', id: 'm_door' + d.id, pos: new THREE.Vector3(MX, 0, d.z0 + 2.4), radarColor: '#ef4444',
                label: '🔐 KODLÅS: Lös 2 uppgifter för att öppna (F)', onUse: () => startDoorSession(d) };
            return d.obj;
        }
        function addI(o) { if (!interactables.includes(o)) interactables.push(o); }
        function removeI(o) { interactables = interactables.filter(x => x !== o); }
        function resetMission() {
            const M = mission;
            for (const d of Object.values(M.doors)) {
                d.open = false; d.m.position.y = M_H / 2;
                if (!d.p || !platforms.includes(d.p)) d.p = mPlat(MX - 3, MX + 3, d.z0, d.z0 + 1, M_H);
                if (d.id !== 'B') addI(doorObj(d));
            }
            M.cams.forEach(c => { c.alive = true; c.g.visible = true; c.cone.visible = true; c.g.rotation.set(0, 0, 0); c.vy = 0; });
            M.chestOpen = false; M.lid.rotation.x = 0; M.portal.visible = false;
            removeI(M.exitObj); addI(M.chestObj); addI(M.leaveObj);
        }
        function enterMission() {
            if (bossFight) endBossFight();
            resetMission();
            mission.inside = true;
            player.pos.set(MX, player.eyeHeight, -4); player.vy = 0; player.yaw = 0; player.pitch = 0; player.zip = null;
            audio.playJump();
            showToast('🕳️ Du är inne i Doc Ocks labb! Ta dig fram till valvet.', 'bg-violet-700/95');
        }
        function leaveMission() {
            mission.inside = false;
            player.pos.set(M_ENTRY.x, player.eyeHeight, M_ENTRY.z - 4); player.vy = 0; player.yaw = 0; player.zip = null;
            document.getElementById('hud-mission').classList.add('hidden');
            showToast('🏙️ Tillbaka på torget.', 'bg-slate-700/95');
        }
        function startDoorSession(d) {
            const lvl = activeLevel, now = Date.now();
            const sk = (lvl.skills || []).slice().map(x => { const st = save.skillStats[x.skillId] || {}; return [((st.nextDue || 0) <= now ? 0 : 5) + (st.box || 0) + Math.random() * 3, x]; }).sort((a, b) => a[0] - b[0]).map(q => q[1]);
            if (!sk.length) { openDoor(d); return; }
            mathMode = 'door'; pendingDoor = d;
            mathQueue = sk.slice(0, 2).map(x => ({ level: lvl, skill: x }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🔐 KODLÅS';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }
        function openDoor(d) {
            if (!d || d.open) return;
            d.open = true;
            { const i = platforms.indexOf(d.p); if (i >= 0) platforms.splice(i, 1); } d.p = null;
            if (d.obj) removeI(d.obj);
            audio.playSuccess();
            showToast(d.id === 'B' ? '🚨 Larmet är avstängt – dörren glider upp!' : '🔓 Koden stämmer! Dörren glider upp.', 'bg-emerald-600/95');
        }
        function openVault() {
            const M = mission; if (M.chestOpen) return;
            M.chestOpen = true; removeI(M.chestObj); addI(M.exitObj); M.portal.visible = true;
            const first = !save.missionsDone.includes(M.level.id);
            if (first) save.missionsDone.push(M.level.id);
            const coins = first ? 30 : 10;
            save.coins += coins; persistSave(); refreshFluidHud();
            addXP(first ? 30 : 10);
            audio.playSuccess();
            showToast(`🎁 Valvet är öppnat! +${coins} 🪙 och +${first ? 30 : 10} XP. Gå in i portalen för att komma ut.`, 'bg-amber-600/95');
        }
        function missionShotHit(p) {
            const M = mission; if (!M || !M.inside) return false;
            const r = gadgetOn('magnet') ? 2.6 : 1.6;
            for (const c of M.cams) if (c.alive && c.g.position.distanceTo(p) < r) {
                c.alive = false; c.cone.visible = false; c.eye.material.color.setHex(0x334155); c.vy = 0;
                audio.playHit();
                const left = M.cams.filter(x => x.alive).length;
                if (!left) openDoor(M.doors.B); else showToast(`📷 Kameradrönare nere! ${left} kvar.`, 'bg-slate-700/95');
                return true;
            }
            return false;
        }
        function missionObjective() {
            const M = mission, D = M.doors;
            if (!D.A.open) return '🎯 Gå fram till dörren och lös KODLÅSET (F)';
            if (player.pos.z > -43) return '🎯 Hoppa över laserstrålarna (mellanslag)';
            if (!D.B.open) return `🎯 Skjut ner kameradrönarna (${M.cams.filter(c => !c.alive).length}/3) – gå inte in i ljuset!`;
            if (!D.C.open) return '🎯 Golvet är strömförande! Hoppa på pelarna till KODLÅSET';
            if (!M.chestOpen) return '🎯 Öppna valvet (F)';
            return '🎯 Gå in i portalen för att komma ut';
        }
        function updateMission(dt) {
            const M = mission, t = performance.now() * 0.001;
            for (const d of Object.values(M.doors)) if (d.open && d.m.position.y < M_H * 1.5) d.m.position.y = Math.min(M_H * 1.5, d.m.position.y + dt * 9);
            M.lid.rotation.x = M.chestOpen ? Math.max(-1.9, M.lid.rotation.x - dt * 3) : 0;
            M.portal.rotation.y += dt * 2;
            M.zapM.opacity = 0.45 + Math.sin(t * 9) * 0.2;
            const inside = player.pos.x > 300;
            M.inside = inside;
            const hud = document.getElementById('hud-mission');
            if (inside) { const o = missionObjective(); if (o !== M.objective) { M.objective = o; hud.textContent = o; } hud.classList.remove('hidden'); }
            else if (!hud.classList.contains('hidden')) { hud.classList.add('hidden'); M.objective = ''; }
            M.zapCd -= dt; M.spotCd -= dt;
            const feet = player.pos.y - player.eyeHeight;
            for (const c of M.cams) {
                if (c.alive) {
                    c.g.position.set(c.cx + Math.sin(t * c.sp + c.ph) * c.amp, 5.2, c.cz + Math.cos(t * c.sp * 0.7 + c.ph) * 1.5);
                    c.cone.material.opacity = 0.14 + Math.sin(t * 6 + c.ph) * 0.05;
                    if (inside && M.spotCd <= 0 && Math.hypot(player.pos.x - c.g.position.x, player.pos.z - c.g.position.z) < 2.2 && feet < 3) {
                        M.spotCd = 1.5;
                        player.pos.set(MX, player.eyeHeight, -45.5); player.vy = 0; player.yaw = 0;
                        audio.playError();
                        showToast('🚨 Upptäckt! Skjut ner kameradrönarna innan de ser dig.', 'bg-red-600/95');
                    }
                } else if (c.g.position.y > 0.8) {
                    c.vy -= 20 * dt; c.g.position.y = Math.max(0.8, c.g.position.y + c.vy * dt); c.g.rotation.z += dt * 4;
                }
            }
            if (inside && M.zapCd <= 0 && feet < 0.05 && player.pos.z < -66.5 && player.pos.z > -91.5 && Math.abs(player.pos.x - MX) < 7) {
                M.zapCd = 1.0;
                player.pos.set(MX, player.eyeHeight, -65.7); player.vy = 0; player.yaw = 0;
                const fl = document.getElementById('hurt-flash'); fl.style.opacity = '0.35'; setTimeout(() => { fl.style.opacity = '0'; }, 160);
                audio.playError();
                showToast('⚡ Bzzt! Golvet är strömförande – hoppa på pelarna!', 'bg-red-600/95');
            }
        }

        // =====================================================================
        // BILJAKT – Doc Ocks skåpbil runt ringvägen
        // =====================================================================
        const CH_R = 37, CH_LEN = CH_R * 8, CH_HITS = 8, CH_TIME = 75, RADIO = { x: 14, z: 24 };
        let chase = null, pendingChase = false, radioLights = [];
        function chasePoint(s) {
            s = ((s % CH_LEN) + CH_LEN) % CH_LEN;
            const side = Math.floor(s / (2 * CH_R)), u = (s % (2 * CH_R)) - CH_R;
            if (side === 0) return new THREE.Vector3(u, 0, -CH_R);
            if (side === 1) return new THREE.Vector3(CH_R, 0, u);
            if (side === 2) return new THREE.Vector3(-u, 0, CH_R);
            return new THREE.Vector3(-CH_R, 0, -u);
        }
        function buildRadio(level) {
            const g = new THREE.Group(); g.position.set(RADIO.x, 0, RADIO.z);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })); pole.position.y = 1.6;
            const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.4 })); box.position.y = 2.4;
            const red = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 })); red.position.set(-0.3, 3.05, 0);
            const blue = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); blue.position.set(0.3, 3.05, 0);
            const sign = textSprite('📻 POLISRADIO', '#bfdbfe'); sign.scale.set(5, 0.85, 1); sign.position.y = 4;
            g.add(pole, box, red, blue, sign); districtGroup.add(g);
            radioLights = [red, blue];
            interactables.push({ type: 'chase', id: 'radio', pos: new THREE.Vector3(RADIO.x, 0, RADIO.z), radarColor: '#3b82f6',
                label: '📻 POLISRADIO: Starta en biljakt (F)', onUse: startChase });
        }
        function updateRadio() {
            if (radioLights.length < 2) return;
            const on = Math.floor(performance.now() / (chase && chase.state === 'run' ? 180 : 600)) % 2 === 0;
            radioLights[0].material.color.setHex(on ? 0xef4444 : 0x450a0a);
            radioLights[1].material.color.setHex(on ? 0x1e1b4b : 0x3b82f6);
        }
        function makeVan() {
            const g = new THREE.Group();
            const bodyM = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.4, roughness: 0.5 });
            const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 4.2), bodyM); body.position.set(0, 1.5, -0.4);
            const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 1.4), bodyM); cab.position.set(0, 1.2, 2.3);
            const glass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.05), new THREE.MeshBasicMaterial({ color: 0x0f172a })); glass.position.set(0, 1.6, 3.02);
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.35, 4.25), new THREE.MeshBasicMaterial({ color: 0xf97316 })); stripe.position.set(0, 1.4, -0.4);
            const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.05), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); l1.position.set(-0.8, 0.9, 3.02);
            const l2 = l1.clone(); l2.position.x = 0.8;
            g.add(body, cab, glass, stripe, l1, l2);
            const wheels = [];
            for (const [x, z] of [[-1.25, 1.9], [1.25, 1.9], [-1.25, -1.6], [1.25, -1.6]]) {
                const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), new THREE.MeshStandardMaterial({ color: 0x111827 }));
                w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); wheels.push(w);
            }
            const sign = textSprite('🚐 DOC OCK', '#fdba74'); sign.scale.set(5, 0.85, 1); sign.position.y = 4.2; g.add(sign);
            districtGroup.add(g);
            return { g, wheels };
        }
        function startChase() {
            if (bossFight) { showToast('👹 Besegra bossen först!', 'bg-slate-700/95'); return; }
            if (chase) { showToast('🚐 Jakten pågår redan – skjut nät på skåpbilen!', 'bg-slate-700/95'); return; }
            if (save.webFluid < 16) {
                pendingChase = true;
                showToast('🕸️ Du behöver nätvätska till jakten! Lös 3 uppgifter först.', 'bg-amber-600/95');
                startRefillSession();
                return;
            }
            const i = Math.max(0, getAllLevelsSorted().indexOf(activeLevel));
            const v = makeVan();
            // Bilen startar på motsatt sida av kvarteret
            let s0 = 0, best = -1;
            for (let s = 0; s < CH_LEN; s += 8) { const q = chasePoint(s); const d = Math.hypot(q.x - player.pos.x, q.z - player.pos.z); if (d > best) { best = d; s0 = s; } }
            chase = { ...v, s: s0, speed: 10 + i * 0.45, hits: 0, state: 'run', t: CH_TIME, pushCd: 0, hud: '' };
            chase.obj = { type: 'chase', id: 'van', pos: new THREE.Vector3(), radarColor: '#f43f5e', label: '🚐 Skjut nät på skåpbilen!', onUse: () => {
                if (chase && chase.state === 'stopped') startVanSession();
                else showToast('🕸️ Skjut nät på bilen tills den stannar!', 'bg-slate-700/95');
            } };
            interactables.push(chase.obj);
            placeVan(0);
            audio.playError();
            showToast(`🚨 Polisradion: Doc Ocks skåpbil flyr runt kvarteret! Skjut nät på den ${CH_HITS} gånger innan tiden tar slut.`, 'bg-rose-700/95');
        }
        function placeVan(dt) {
            const C = chase;
            const p = chasePoint(C.s), ahead = chasePoint(C.s + 3);
            C.g.position.set(p.x, 0, p.z);
            C.g.lookAt(ahead.x, 0, ahead.z);
            C.wheels.forEach(w => { w.rotation.x += dt * C.speed * 2; });
            C.obj.pos.set(p.x, 0, p.z);
        }
        function endChase() {
            const C = chase; if (!C) return;
            districtGroup.remove(C.g);
            interactables = interactables.filter(o => o !== C.obj);
            chase = null;
            document.getElementById('hud-chase').classList.add('hidden');
        }
        function chaseShotHit(p) {
            const C = chase; if (!C || C.state === 'done') return false;
            const c = C.g.position.clone(); c.y = 1.4;
            if (c.distanceTo(p) > (gadgetOn('magnet') ? 4.2 : 3.2)) return false;
            if (C.state !== 'run') return true;
            C.hits = Math.min(CH_HITS, C.hits + shotDmg);
            const blob = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.3, 8, 6), new THREE.MeshBasicMaterial({ color: currentSuit().web, wireframe: true }));
            blob.position.set((Math.random() - 0.5) * 2.4, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 4.5); C.g.add(blob);
            audio.playHit();
            if (C.hits >= CH_HITS) {
                C.state = 'stopped';
                C.obj.label = '🔓 BAKDÖRREN: Lös 2 uppgifter för att öppna låset (F)';
                audio.playSuccess();
                showToast('🕸️ Skåpbilen är fastspunnen! Spring fram och öppna bakdörren (F).', 'bg-emerald-600/95');
            }
            return true;
        }
        function startVanSession() {
            const lvl = activeLevel, now = Date.now();
            const sk = (lvl.skills || []).slice().map(x => { const st = save.skillStats[x.skillId] || {}; return [((st.nextDue || 0) <= now ? 0 : 5) + (st.box || 0) + Math.random() * 3, x]; }).sort((a, b) => a[0] - b[0]).map(q => q[1]);
            if (!sk.length) { chaseWin(); return; }
            mathMode = 'van';
            mathQueue = sk.slice(0, 2).map(x => ({ level: lvl, skill: x }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🔓 BAKDÖRRENS LÅS';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }
        function chaseWin() {
            const C = chase; if (!C || C.state === 'done') return;
            C.state = 'done';
            const first = !save.chasesDone.includes(activeLevel.id);
            if (first) save.chasesDone.push(activeLevel.id);
            const coins = first ? 20 : 0;
            save.coins += coins; persistSave(); refreshFluidHud(); if (first) addXP(20);
            audio.playSuccess();
            showToast(first ? `📦 Bakdörren öppnas – du hittade Doc Ocks stulna energikristaller! +20 🪙 och +20 XP. Biljakten är klar ✔` : '📦 Snyggt kört! Biljakten var redan klar – belöningen får man bara en gång.', 'bg-amber-600/95');
            setTimeout(() => { if (chase === C) endChase(); }, 2500);
        }
        function updateChase(dt) {
            const C = chase;
            if (C.state === 'run') {
                C.t -= dt;
                C.s += C.speed * (1 - C.hits / (CH_HITS + 2)) * dt;
                placeVan(dt);
                C.pushCd -= dt;
                const dx = player.pos.x - C.g.position.x, dz = player.pos.z - C.g.position.z, d = Math.hypot(dx, dz);
                if (d < 2.8 && player.pos.y - player.eyeHeight < 2.2) {
                    const k = (2.8 - d) / Math.max(0.01, d);
                    player.pos.x += dx * k; player.pos.z += dz * k;
                    if (C.pushCd <= 0) { C.pushCd = 2; showToast('🚐 Akta bilen! Skjut på den på avstånd.', 'bg-slate-700/95'); }
                }
                if (C.t <= 0) {
                    endChase();
                    showToast('💨 Skåpbilen kom undan! Ingen fara – starta en ny jakt med polisradion.', 'bg-slate-700/95');
                    return;
                }
            } else C.g.rotation.z = Math.sin(performance.now() * 0.02) * 0.01;
            const txt = C.state === 'run' ? `🚐 Biljakt: ${Math.floor(C.hits)}/${CH_HITS} träffar · ⏱️ ${Math.ceil(C.t)} s` : C.state === 'stopped' ? '🚐 Bilen står still! Öppna bakdörren (F)' : '📦 Bytet är räddat!';
            if (txt !== C.hud) { C.hud = txt; const h = document.getElementById('hud-chase'); h.textContent = txt; h.classList.remove('hidden'); }
        }

        // =====================================================================
        // NÄTSVING – pendelfysik
        // =====================================================================
        let swingTipShown = false;
        function findSwingAnchor() {
            if (!worldInfo || !worldInfo.zipMeshes || player.pos.x > 300) return null;
            const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
            const feet = player.pos.y - player.eyeHeight;
            const ideal = player.pos.clone().addScaledVector(fwd, 16); ideal.y = Math.max(feet + 14, player.pos.y + 9);
            let best = null, bestScore = 1e9;
            for (const m of worldInfo.zipMeshes) {
                const z = m.userData.zip; if (!z || z.topY < feet + 6) continue;
                const r = z.rect;
                const ax = THREE.MathUtils.clamp(ideal.x, r[0], r[1]), az = THREE.MathUtils.clamp(ideal.z, r[2], r[3]);
                const a = new THREE.Vector3(ax, Math.min(z.topY, feet + 26), az);
                const toA = a.clone().sub(player.pos), dist = toA.length();
                if (dist < 6 || dist > 48) continue;
                const h = new THREE.Vector3(toA.x, 0, toA.z);
                const ahead = h.lengthSq() > 1 ? h.normalize().dot(fwd) : 1;
                if (ahead < -0.1) continue;
                const score = a.distanceTo(ideal) - ahead * 6;
                if (score < bestScore) { bestScore = score; best = a; }
            }
            return best;
        }
        function startSwing() {
            if (!appState.started || appState.modalOpen || player.swing || player.zip) return;
            audio.init();
            const a = findSwingAnchor();
            if (!a) { showToast('🕷️ Inget högt hus att fästa nätet i här. Spring närmare höga hus och titta framåt.', 'bg-slate-700/95'); return; }
            if (!useFluid(1)) return;
            const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
            const v = new THREE.Vector3(player.mom ? player.mom.x : 0, Math.max(player.vy, 0), player.mom ? player.mom.z : 0).addScaledVector(fwd, 9);
            if (player.onGround) v.y += 9;
            const d0 = player.pos.distanceTo(a);
            player.swing = { anchor: a, len: d0, target: d0 * (player.onGround ? 0.8 : 0.94), v, t: 0 };
            if (player.hv) player.hv.set(0, 0, 0);
            player.swing.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.006, 1, 5), new THREE.MeshBasicMaterial({ color: currentSuit().web }));
            scene.add(player.swing.rope); placeRope();
            audio.playWeb();
            if (!swingTipShown) { swingTipShown = true; showToast('🕷️ Håll inne för att svinga, släpp i rätt läge för att flyga vidare. Håll W för mer fart!', 'bg-slate-700/95'); }
        }
        function placeRope() {
            const S = player.swing; if (!S || !S.rope) return;
            const h = handPos(), d = S.anchor.clone().sub(h), L = d.length();
            S.rope.position.copy(h).addScaledVector(d, 0.5);
            S.rope.scale.set(1, L, 1);
            S.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        }
        function endSwing(boost) {
            const S = player.swing; if (!S) return;
            if (S.rope) { scene.remove(S.rope); S.rope.geometry.dispose(); }
            player.swing = null;
            player.vy = Math.min(26, (boost ? Math.max(S.v.y, 0) : S.v.y) + (boost || 0) + 3);
            if (!player.mom) player.mom = new THREE.Vector3();
            player.mom.set(S.v.x, 0, S.v.z);
            if (player.mom.length() > 32) player.mom.setLength(32);
            player.onGround = false;
        }
        function applySwing(dt) {
            const S = player.swing;
            S.t += dt;
            S.v.y -= 30 * dt;
            const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
            if (keys['KeyW'] || keys['ArrowUp'] || touch.y < -0.3) S.v.addScaledVector(fwd, 14 * dt);
            S.v.multiplyScalar(1 - 0.06 * dt);
            S.target = Math.max(5, S.target - 1.2 * dt);
            S.len = Math.max(S.target, S.len - 16 * dt);
            const np = player.pos.clone().addScaledVector(S.v, dt);
            const d = np.clone().sub(S.anchor), L = d.length();
            if (L > S.len) {
                d.multiplyScalar(S.len / L); np.copy(S.anchor).add(d);
                const n = d.normalize(), vr = S.v.dot(n);
                if (vr > 0) S.v.addScaledVector(n, -vr);
            }
            // Golv och hus
            let blocked = false;
            const feet = np.y - player.eyeHeight;
            if (feet < 0.05) { np.y = player.eyeHeight + 0.05; if (S.v.y < 0) S.v.y = 0; }
            for (const p of platforms) {
                if (feet >= p.topY - 0.3) continue;
                if (np.x > p.minX - 0.45 && np.x < p.maxX + 0.45 && np.z > p.minZ - 0.45 && np.z < p.maxZ + 0.45) { blocked = true; break; }
            }
            const B = worldInfo ? worldInfo.bound : 35.5;
            if (Math.abs(np.x) > B || Math.abs(np.z) > B) blocked = true;
            if (blocked) { S.v.set(0, Math.min(S.v.y, 0), 0); endSwing(0); if (player.mom) player.mom.set(0, 0, 0); return; }
            player.pos.copy(np); player.vy = 0; player.onGround = false;
            placeRope();
            if (S.t > 4.5) endSwing(0);
        }

        // =====================================================================
        // TAKRACE – 7 ringar över stan
        // =====================================================================
        const RACE_START = { x: 66, z: 14, y: 6 };
        let race = null, pendingRace = false;
        function buildRaceStart(level) {
            const g = new THREE.Group(); g.position.set(RACE_START.x, RACE_START.y, RACE_START.z);
            const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); flag.position.set(0.7, 2.6, 0);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8 })); pole.position.y = 1.55;
            const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); pad.position.y = 0.05;
            const sign = textSprite('🏁 TAKRACE', '#fde047'); sign.scale.set(5, 0.85, 1); sign.position.y = 4;
            g.add(flag, pole, pad, sign); districtGroup.add(g);
            raceCourse = buildRaceCourse();
            interactables.push({ type: 'race', id: 'race', pos: new THREE.Vector3(RACE_START.x, RACE_START.y, RACE_START.z), radarColor: '#facc15',
                label: '🏁 TAKRACE: Tryck F och svinga genom de 7 gula ringarna', onUse: startRace });
        }
        function pickRaceRings() {
            const cands = (worldInfo && worldInfo.zipMeshes || []).map(m => { const z = m.userData.zip, r = z.rect; return { x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, top: z.topY }; })
                .filter(c => c.top >= 9 && c.top <= 34 && Math.abs(c.x) < 100 && Math.abs(c.z) < 100 && Math.hypot(c.x, c.z) > 46 && Math.hypot(c.x, c.z) < 95);
            const ang = (c) => Math.atan2(c.z, c.x);
            const a0 = Math.atan2(RACE_START.z, RACE_START.x), used = new Set(), rings = [];
            for (let k = 1; k <= 6; k++) {
                const target = a0 - k * Math.PI / 3.5;
                let best = null, bd = 1e9;
                cands.forEach((c, i) => { if (used.has(i)) return; let d = Math.abs(Math.atan2(Math.sin(ang(c) - target), Math.cos(ang(c) - target))); if (d < bd) { bd = d; best = i; } });
                if (best === null) break;
                used.add(best); const c = cands[best];
                rings.push(new THREE.Vector3(c.x, c.top + 4, c.z));
            }
            rings.push(new THREE.Vector3(RACE_START.x, RACE_START.y + 3, RACE_START.z));
            return rings;
        }
        let raceCourse = null;
        function buildRaceCourse() {
            const pts = pickRaceRings();
            let D = 0, prev = new THREE.Vector3(RACE_START.x, RACE_START.y, RACE_START.z);
            const rings = pts.map((pos) => {
                D += prev.distanceTo(pos);
                const m = new THREE.Mesh(new THREE.TorusGeometry(3, 0.3, 8, 36), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45 }));
                m.position.copy(pos); m.lookAt(prev.x, pos.y, prev.z); districtGroup.add(m);
                const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 60, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.35, depthWrite: false }));
                beam.position.set(pos.x, pos.y + 30, pos.z); beam.visible = false; districtGroup.add(beam);
                prev = pos;
                return { pos, m, beam };
            });
            return { rings, D };
        }
        function startRace() {
            if (bossFight || chase) { showToast('🏁 Avsluta striden eller jakten först!', 'bg-slate-700/95'); return; }
            if (race) return;
            if (save.webFluid < 15) {
                pendingRace = true;
                showToast('🕸️ Du behöver nätvätska till racet! Lös 3 uppgifter för att fylla på först.', 'bg-amber-600/95');
                startRefillSession();
                return;
            }
            if (!raceCourse) raceCourse = buildRaceCourse();
            const { rings, D } = raceCourse;
            const gold = Math.round(D / 15), silver = Math.round(D / 11), bronze = Math.round(D / 8), limit = Math.round(D / 5.5);
            race = { rings, next: 0, t: 0, state: 'run', gold, silver, bronze, limit, hud: '' };
            highlightRing();
            audio.playSuccess();
            showToast(`🏁 KÖR! Flyg genom den lysande ringen – håll V (eller högerklick) för att svinga. 🥇 under ${gold} s`, 'bg-yellow-600/95');
        }
        function highlightRing() {
            if (!raceCourse) return;
            raceCourse.rings.forEach((r, i) => {
                if (!race) { r.m.material.color.setHex(0xfacc15); r.m.material.opacity = 0.45; r.beam.visible = false; return; }
                const on = i === race.next;
                r.m.material.color.setHex(on ? 0xfacc15 : i < race.next ? 0x22c55e : 0x94a3b8);
                r.m.material.opacity = on ? 1 : i < race.next ? 0.25 : 0.4;
                r.beam.visible = on;
            });
        }
        function endRace() {
            if (!race) return;
            race = null;
            highlightRing();
            document.getElementById('hud-race').classList.add('hidden');
        }
        function finishRace() {
            const R = race, t = R.t, id = activeLevel.id;
            const medal = t <= R.gold ? 3 : t <= R.silver ? 2 : t <= R.bronze ? 1 : 0;
            const prev = save.raceBest[id] || { t: null, medal: 0 };
            const coinsFor = [3, 6, 12, 20];
            const coins = medal > prev.medal ? coinsFor[medal] : 3;
            save.raceBest[id] = { t: prev.t === null ? t : Math.min(prev.t, t), medal: Math.max(prev.medal, medal) };
            save.coins += coins; persistSave(); refreshFluidHud(); addXP(5 + medal * 5);
            audio.playSuccess();
            const name = ['Mål!', '🥉 Brons!', '🥈 Silver!', '🥇 GULD!'][medal];
            showToast(`${name} Tid ${t.toFixed(1)} s${prev.t !== null && t < prev.t ? ' – nytt rekord!' : ''} +${coins} 🪙`, 'bg-yellow-600/95');
            endRace();
        }
        function updateRace(dt) {
            const R = race; if (R.state !== 'run') return;
            R.t += dt;
            const ring = R.rings[R.next];
            ring.m.rotation.z += dt;
            if (player.pos.distanceTo(ring.pos) < 3.8) {
                R.next++; audio.playScan();
                if (R.next >= R.rings.length) { finishRace(); return; }
                highlightRing();
            }
            if (R.t > R.limit) { endRace(); showToast('⏱️ Tiden tog slut! Ingen fara – starta igen vid flaggan på taket.', 'bg-slate-700/95'); return; }
            const medal = R.t <= R.gold ? '🥇' : R.t <= R.silver ? '🥈' : R.t <= R.bronze ? '🥉' : '⏱️';
            const txt = `🏁 Ring ${R.next + 1}/${R.rings.length} · ${medal} ${R.t.toFixed(0)} s (🥇 ${R.gold} s)`;
            if (txt !== R.hud) { R.hud = txt; const h = document.getElementById('hud-race'); h.textContent = txt; h.classList.remove('hidden'); }
        }

        // =====================================================================
        // DOC OCKS GÄNG – hejdukar som slåss tillbaka (ingen permanent förlust)
        // =====================================================================
        const GANG_HP = 3, CITY_HEARTS = 5, GANG_RANGE = 26;
        const GANG_LINES = [[-28, -31.5, -10, -31.5], [10, -31.5, 28, -31.5], [10, 31.5, 28, 31.5], [31.5, -26, 31.5, -8], [-31.5, 8, -31.5, 26]];
        let gang = [], gangBalls = [], cityHearts = CITY_HEARTS, cityInv = 0, gangHud = '';
        function makeHench(accent) {
            const g = new THREE.Group();
            const suit = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.6 });
            const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
            const skin = new THREE.MeshStandardMaterial({ color: 0xd6a77a, roughness: 0.7 });
            const acc = new THREE.MeshBasicMaterial({ color: accent });
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.45), suit); torso.position.y = 1.35;
            const belt = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.47), acc); belt.position.y = 0.95;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), skin); head.position.y = 2.05;
            const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.1), acc); goggles.position.set(0, 2.1, 0.22);
            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark); cap.position.y = 2.1;
            const pack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.3), dark); pack.position.set(0, 1.4, -0.37);
            const mini1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), acc); mini1.position.set(-0.22, 1.85, -0.4); mini1.rotation.z = 0.5;
            const mini2 = mini1.clone(); mini2.position.x = 0.22; mini2.rotation.z = -0.5;
            const mk = (w, h, d, m, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.y = -h / 2; piv.add(b); g.add(piv); return piv; };
            const armL = mk(0.2, 0.75, 0.22, suit, -0.52, 1.75), armR = mk(0.2, 0.75, 0.22, suit, 0.52, 1.75);
            const legL = mk(0.27, 0.9, 0.3, dark, -0.2, 0.9), legR = mk(0.27, 0.9, 0.3, dark, 0.2, 0.9);
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc084fc })); orb.position.set(0, -0.8, 0.1); armR.add(orb);
            g.add(torso, belt, head, goggles, cap, pack, mini1, mini2);
            districtGroup.add(g);
            return { g, armL, armR, legL, legR, orb };
        }
        function spawnGang() {
            gang = []; gangBalls = []; cityHearts = CITY_HEARTS; cityInv = 0; gangHud = '';
            const accent = new THREE.Color(activeLevel.accentColor || 0xa855f7);
            GANG_LINES.forEach((L, i) => {
                const h = makeHench(accent);
                const hp = { ...h, a: new THREE.Vector3(L[0], 0, L[1]), b: new THREE.Vector3(L[2], 0, L[3]), u: Math.random(), dirU: 1, hp: GANG_HP, state: 'patrol', cd: 1 + Math.random() * 2, throwT: 0, walkT: Math.random() * 6, wraps: [] };
                hp.g.position.lerpVectors(hp.a, hp.b, hp.u);
                gang.push(hp);
            });
            refreshGangHud();
        }
        function refreshGangHud() {
            const el = document.getElementById('hud-gang'); if (!el) return;
            const left = gang.filter(h => h.state !== 'webbed').length;
            const fighting = gang.some(h => h.state === 'aggro') || cityHearts < CITY_HEARTS;
            const txt = !gang.length ? '' : left === 0 ? '✅ Doc Ocks gäng är inspunnet!' :
                `🦹 Hejdukar kvar: ${left}/${gang.length}` + (fighting ? ` · ${'❤️'.repeat(cityHearts)}${'🖤'.repeat(CITY_HEARTS - cityHearts)}` : '');
            if (txt !== gangHud) { gangHud = txt; el.textContent = txt; el.classList.toggle('hidden', !txt); }
        }
        function throwBall(h) {
            const from = h.g.position.clone(); from.y = 2.3;
            const to = player.pos.clone(); to.y -= 0.9;
            const flat = Math.hypot(to.x - from.x, to.z - from.z), T = Math.max(0.6, flat / 15), G = 14;
            const v = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y + 0.5 * G * T * T) / T, (to.z - from.z) / T);
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
            const glow = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 6), new THREE.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0.3, depthWrite: false }));
            m.add(glow); m.position.copy(from); districtGroup.add(m);
            gangBalls.push({ m, v, life: 5 });
            h.throwT = 0.35;
        }
        function gangHurtPlayer(from) {
            if (cityInv > 0) return;
            cityHearts--; cityInv = 1.2;
            const fl = document.getElementById('hurt-flash'); fl.style.opacity = '0.4'; setTimeout(() => { fl.style.opacity = '0'; }, 160);
            audio.playError();
            const push = player.pos.clone().sub(from); push.y = 0; if (push.lengthSq() < 0.01) push.set(0, 0, 1);
            if (!player.mom) player.mom = new THREE.Vector3();
            player.mom.copy(push.setLength(9)); player.vy = 6; player.onGround = false;
            if (cityHearts <= 0) {
                cityHearts = CITY_HEARTS; cityInv = 2.5;
                gangBalls.forEach(b => districtGroup.remove(b.m)); gangBalls = [];
                gang.forEach(h => { if (h.state !== 'webbed') { h.hp = GANG_HP; h.state = 'patrol'; h.wraps.forEach(w => h.g.remove(w)); h.wraps = []; } });
                const sp = worldInfo ? worldInfo.spawn : { x: 0, z: 12 };
                player.pos.set(sp.x, player.eyeHeight, sp.z); player.mom.set(0, 0, 0); player.vy = 0;
                showToast('🕷️ Spindeln tar ett andetag! Hejdukarna du spunnit in sitter kvar – inget är förlorat.', 'bg-slate-700/95');
            } else showToast(`💥 Träffad! Hoppa eller spring åt sidan för att undvika kloten.`, 'bg-fuchsia-700/95');
            refreshGangHud();
        }
        function gangShotHit(p) {
            for (let i = gangBalls.length - 1; i >= 0; i--) if (gangBalls[i].m.position.distanceTo(p) < 1.1) { districtGroup.remove(gangBalls[i].m); gangBalls.splice(i, 1); audio.playWeb(); return true; }
            const r = gadgetOn('magnet') ? 1.6 : 1.0;
            for (const h of gang) {
                if (h.state === 'webbed' || !h.g.visible) continue;
                const c = h.g.position.clone(); c.y = 1.3;
                if (Math.abs(p.x - c.x) < r && Math.abs(p.z - c.z) < r && p.y > 0 && p.y < 2.5) {
                    h.hp -= shotDmg; h.state = 'aggro'; h.cd = Math.max(h.cd, 0.8);
                    const w = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: shotColor || currentSuit().web, wireframe: true }));
                    if (h.wraps.length > 8) { h.g.remove(h.wraps.shift()); }
                    w.position.set((Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 1.4, (Math.random() - 0.5) * 0.5); h.g.add(w); h.wraps.push(w);
                    audio.playHit();
                    if (h.hp <= 0) {
                        h.state = 'webbed'; h.fall = 0;
                        const cocoon = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: currentSuit().web, wireframe: true }));
                        cocoon.scale.set(0.6, 1.25, 0.6); cocoon.position.y = 1.2; h.g.add(cocoon);
                        save.coins += 3;
                        const left = gang.filter(x => x.state !== 'webbed').length;
                        if (!left) { save.coins += 15; addXP(15); showToast('🏆 Hela Doc Ocks gäng är inspunnet! +15 🪙 extra', 'bg-amber-600/95'); }
                        else showToast(`🕸️ Hejduken är inspunnen! +3 🪙 · ${left} kvar`, 'bg-slate-700/95');
                        persistSave(); refreshFluidHud();
                    }
                    refreshGangHud();
                    return true;
                }
            }
            return false;
        }
        function updateGang(dt) {
            if (!gang.length || window.__noGang) return;
            const active = !bossFight && player.pos.x < 300;
            cityInv = Math.max(0, cityInv - dt);
            for (const h of gang) {
                h.g.visible = !bossFight;
                if (h.state === 'webbed') {
                    if (h.fall < 1) { h.fall = Math.min(1, h.fall + dt * 2.5); h.g.rotation.x = -h.fall * Math.PI / 2; h.g.position.y = h.fall * 0.3; }
                    continue;
                }
                const dx = player.pos.x - h.g.position.x, dz = player.pos.z - h.g.position.z, d = Math.hypot(dx, dz);
                if (active && d < GANG_RANGE) h.state = 'aggro'; else if (d > GANG_RANGE + 8 || !active) h.state = 'patrol';
                const len = h.a.distanceTo(h.b);
                let moving = false;
                if (h.state === 'patrol') {
                    h.u += h.dirU * dt * 1.6 / len; if (h.u > 1) { h.u = 1; h.dirU = -1; } if (h.u < 0) { h.u = 0; h.dirU = 1; }
                    moving = true;
                    const look = h.dirU > 0 ? h.b : h.a; h.g.lookAt(look.x, h.g.position.y, look.z);
                } else {
                    // Sidosteg längs sin linje mot spelaren, vänd sig mot spelaren och kasta
                    const ab = h.b.clone().sub(h.a), t = THREE.MathUtils.clamp(((player.pos.x - h.a.x) * ab.x + (player.pos.z - h.a.z) * ab.z) / ab.lengthSq(), 0, 1);
                    const step = THREE.MathUtils.clamp(t - h.u, -dt * 2.2 / len, dt * 2.2 / len); h.u += step; moving = Math.abs(step) > 1e-4;
                    h.g.lookAt(player.pos.x, h.g.position.y, player.pos.z);
                    h.cd -= dt;
                    if (h.cd <= 0) { h.cd = 2.2 + Math.random() * 1.2; throwBall(h); }
                }
                h.g.position.lerpVectors(h.a, h.b, h.u);
                h.walkT += dt * (moving ? 9 : 0);
                const sw = moving ? Math.sin(h.walkT) * 0.6 : 0;
                h.legL.rotation.x = sw; h.legR.rotation.x = -sw; h.armL.rotation.x = -sw * 0.7;
                h.throwT = Math.max(0, h.throwT - dt);
                h.armR.rotation.x = h.state === 'aggro' ? (h.throwT > 0 ? -2.6 + h.throwT * 4 : -0.5 - Math.max(0, 0.8 - h.cd) * 2) : sw * 0.7;
                h.orb.visible = h.state === 'aggro';
            }
            const body = player.pos.clone(); body.y -= 1.0;
            for (let i = gangBalls.length - 1; i >= 0; i--) {
                const b = gangBalls[i]; b.v.y -= 14 * dt; b.m.position.addScaledVector(b.v, dt); b.life -= dt;
                let gone = b.life <= 0 || b.m.position.y < 0.2;
                if (!gone && active && b.m.position.distanceTo(body) < 1.25) { gangHurtPlayer(b.m.position); gone = true; }
                if (!gone) for (const p of platforms) { const q = b.m.position; if (q.x > p.minX && q.x < p.maxX && q.z > p.minZ && q.z < p.maxZ && q.y < p.topY) { gone = true; break; } }
                if (gone) { districtGroup.remove(b.m); gangBalls.splice(i, 1); }
            }
            refreshGangHud();
        }

        // =====================================================================
        // VAPEN – låses upp med lösta uppgifter (matten är nyckeln)
        // =====================================================================
        const WEAPONS = [
            { id: 'pistol', name: 'Nätpistol', icon: '🕸️', need: 0, cost: 2, rate: 0.28, dmg: 1, speed: 75, life: 1.2, desc: 'Ett nätskott i taget. Pålitlig.' },
            { id: 'bage', name: 'Nätbåge', icon: '🏹', need: 100, cost: 3, rate: 0.6, dmg: 3, speed: 62, life: 2.5, grav: 9, desc: 'Pilar i en båge. Långsam men stark – en pil räcker för en hejduk.' },
            { id: 'automat', name: 'Automatnät', icon: '🔫', need: 200, cost: 1, rate: 0.1, dmg: 0.6, speed: 90, life: 1.0, spread: 0.025, desc: 'Håll inne – sprutar nätskott i snabb takt.' },
            { id: 'eld', name: 'Eldkastare', icon: '🔥', need: 350, cost: 0.35, rate: 0.06, dmg: 0.3, speed: 28, life: 0.45, spread: 0.09, desc: 'Kort räckvidd men en hel ström av lågor. Håll inne!' },
            { id: 'blixt', name: 'Blixtkanon', icon: '⚡', need: 500, cost: 6, rate: 0.9, dmg: 5, speed: 160, life: 0.6, desc: 'Ett jätteskott med blixt. Mäktigast av alla.' }
        ];
        let firing = false, weaponCd = 0, shotDmg = 1, shotColor = null, weaponModels = null;
        const weaponTrailMats = { pistol: null, bage: new THREE.LineBasicMaterial({ color: 0xd6d3d1 }), automat: null, eld: null, blixt: new THREE.LineBasicMaterial({ color: 0xfde047 }) };
        function isTouchFiring() { return firing && !finePointer; }
        let teacherAllWeapons = false;
        function weaponUnlocked(W) { return teacherAllWeapons || (save.solvedTotal || 0) >= W.need; }
        function currentWeapon() { const W = WEAPONS.find(w => w.id === save.weapon); return W && weaponUnlocked(W) ? W : WEAPONS[0]; }
        function bumpSolved() {
            ptAdd();
            const before = save.solvedTotal || 0;
            save.solvedTotal = before + 1;
            const W = WEAPONS.find(w => w.need > 0 && before < w.need && save.solvedTotal >= w.need);
            if (W) setTimeout(() => showToast(`🎉 Nytt vapen upplåst: ${W.icon} ${W.name}! Tryck ${WEAPONS.indexOf(W) + 1} för att byta.`, 'bg-emerald-600/95'), 400);
            refreshWeaponHud();
        }
        function selectWeaponIndex(i) {
            const W = WEAPONS[i]; if (!W) return;
            if (!weaponUnlocked(W)) { showToast(`🔒 ${W.icon} ${W.name} låses upp efter ${W.need} lösta uppgifter. Du har löst ${save.solvedTotal || 0}.`, 'bg-slate-700/95'); return; }
            save.weapon = W.id; persistSave(); refreshWeaponHud(); refreshWeaponModel();
            showToast(`${W.icon} ${W.name}`, 'bg-slate-700/95');
        }
        function cycleWeapon(dir) {
            const open = WEAPONS.filter(weaponUnlocked);
            if (open.length < 2) { const nx = WEAPONS.find(w => !weaponUnlocked(w)); if (nx) showToast(`🔒 Nästa vapen: ${nx.icon} ${nx.name} efter ${nx.need} lösta uppgifter (du har ${save.solvedTotal || 0}).`, 'bg-slate-700/95'); return; }
            const i = open.indexOf(currentWeapon());
            const W = open[(i + dir + open.length) % open.length];
            selectWeaponIndex(WEAPONS.indexOf(W));
        }
        function refreshWeaponHud() {
            const el = document.getElementById('hud-weapon'); if (!el) return;
            const W = currentWeapon(), nx = WEAPONS.find(w => !weaponUnlocked(w));
            el.innerHTML = `${W.icon} ${W.name}` + (nx ? ` <span class="text-slate-400 font-semibold">· nästa ${nx.icon} ${save.solvedTotal || 0}/${nx.need}</span>` : ' <span class="text-emerald-300">· alla upplåsta!</span>');
        }
        function fireWeapon(W) {
            const dir = lookDir(), origin = handPos();
            const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
            const offs = (gadgetOn('dubbel') && (W.id === 'pistol' || W.id === 'automat')) ? [-0.6, 0.6] : [0];
            for (const off of offs) {
                const d = dir.clone();
                if (W.spread) d.add(new THREE.Vector3((Math.random() - 0.5) * 2 * W.spread, (Math.random() - 0.5) * 2 * W.spread, (Math.random() - 0.5) * 2 * W.spread)).normalize();
                let m, extra = {};
                if (W.id === 'bage') {
                    m = new THREE.Group();
                    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), new THREE.MeshBasicMaterial({ color: 0x92400e }));
                    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.2), new THREE.MeshBasicMaterial({ color: 0xe5e7eb })); tip.position.z = 0.6;
                    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 })); feather.position.z = -0.5;
                    m.add(stick, tip, feather);
                    extra = { grav: W.grav, orient: true, trailMat: weaponTrailMats.bage, color: 0xd6d3d1 };
                } else if (W.id === 'eld') {
                    m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xf97316 : 0xfacc15, transparent: true, opacity: 1 }));
                    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
                    extra = { grow: 5, trail: false, color: 0xf97316 };
                } else if (W.id === 'blixt') {
                    m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
                    extra = { trailMat: weaponTrailMats.blixt, color: 0xfde047 };
                } else {
                    m = new THREE.Mesh(shotGeo, shotMat);
                    if (W.id === 'automat') m.scale.setScalar(0.7);
                }
                m.position.copy(origin).addScaledVector(right, off); scene.add(m);
                webShots.push(Object.assign({ m, v: d.multiplyScalar(W.speed), life: W.life, max: W.life, from: m.position.clone(), dmg: W.dmg }, extra));
            }
            handKick = W.id === 'eld' ? 0.03 : W.id === 'automat' ? 0.05 : W.id === 'blixt' ? 0.25 : 0.12;
            if (W.id === 'eld') { if (Math.random() < 0.3) audio.playWeb(); } else if (W.id === 'blixt') audio.playHit(); else audio.playWeb();
        }
        // Blockiga vapenmodeller på handen
        function buildWeaponModels() {
            if (!hand) return null;
            const box = (w, h, d, c, x, y, z, grp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set(x, y, z); grp.add(m); return m; };
            const M = {};
            M.pistol = new THREE.Group();
            M.bage = new THREE.Group();
            for (let k = -3; k <= 3; k++) box(0.07, 0.12, 0.07, 0x92400e, 0, k * 0.11, -0.28 - (9 - k * k) * 0.012, M.bage);
            box(0.015, 0.75, 0.015, 0xf5f5f4, 0, 0, -0.2, M.bage);
            M.automat = new THREE.Group();
            box(0.16, 0.16, 0.55, 0x52525b, 0, -0.02, -0.4, M.automat);
            box(0.07, 0.07, 0.35, 0x18181b, 0, 0.02, -0.82, M.automat);
            box(0.09, 0.09, 0.06, 0xf97316, 0, 0.02, -1.0, M.automat);
            box(0.1, 0.22, 0.1, 0x3f3f46, 0, -0.18, -0.38, M.automat);
            M.eld = new THREE.Group();
            box(0.2, 0.2, 0.45, 0xdc2626, 0, -0.16, -0.12, M.eld);
            box(0.08, 0.08, 0.5, 0x27272a, 0, 0.02, -0.5, M.eld);
            box(0.12, 0.12, 0.08, 0xf97316, 0, 0.02, -0.78, M.eld);
            M.eldFlame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x60a5fa })); M.eldFlame.position.set(0, 0.02, -0.86); M.eld.add(M.eldFlame);
            M.blixt = new THREE.Group();
            box(0.22, 0.22, 0.6, 0x1d4ed8, 0, 0, -0.42, M.blixt);
            for (const z of [-0.3, -0.45, -0.6]) box(0.27, 0.05, 0.05, 0xfacc15, 0, 0, z, M.blixt);
            M.blixtTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xfde047 })); M.blixtTip.position.set(0, 0, -0.78); M.blixt.add(M.blixtTip);
            for (const id of ['pistol', 'bage', 'automat', 'eld', 'blixt']) { M[id].visible = false; M[id].position.set(0, id === 'bage' ? 0.05 : 0.2, -0.05); M[id].scale.setScalar(id === 'bage' ? 1.3 : 1.3); hand.add(M[id]); }
            return M;
        }
        function refreshWeaponModel() {
            if (!hand) return;
            if (!weaponModels) weaponModels = buildWeaponModels();
            const W = currentWeapon();
            for (const id of ['pistol', 'bage', 'automat', 'eld', 'blixt']) weaponModels[id].visible = id === W.id;
            refreshWeaponHud();
        }
        function renderWeaponShop(body) {
            const solved = save.solvedTotal || 0;
            const intro = document.createElement('div');
            intro.className = 'sm:col-span-2 lg:col-span-3 rounded-2xl bg-emerald-900/40 border border-emerald-400/40 p-3 text-sm text-emerald-100';
            intro.innerHTML = `🧠 Vapen låses upp med <b>lösta uppgifter</b>, inte med mynt. Du har löst <b class="text-white text-base">${solved}</b> uppgifter.`;
            body.appendChild(intro);
            WEAPONS.forEach((W, i) => {
                const open = solved >= W.need, cur = currentWeapon().id === W.id;
                const card = document.createElement('div');
                card.className = 'rounded-2xl bg-slate-900/80 border ' + (cur ? 'border-emerald-400' : 'border-white/10') + ' p-3 flex flex-col gap-2';
                const pct = Math.min(100, W.need ? solved / W.need * 100 : 100);
                card.innerHTML = `<div class="flex items-center gap-2"><span class="text-3xl">${open ? W.icon : '🔒'}</span><div><div class="font-bold text-white text-sm">${i + 1}. ${W.name}</div><div class="text-[11px] text-slate-300">${W.desc}</div></div></div>
                    <div class="text-[11px] text-slate-400">Skada ${W.dmg} · Nätvätska ${W.cost} per skott</div>` +
                    (open ? '' : `<div><div class="h-2.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-500 to-cyan-400" style="width:${pct}%"></div></div><div class="text-[11px] text-slate-300 mt-1">${solved} / ${W.need} lösta uppgifter</div></div>`);
                const btn = document.createElement('button');
                btn.className = 'btn-game w-full py-2 rounded-xl text-xs font-black mt-auto ' + (cur ? 'bg-emerald-700 text-white' : open ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-slate-700 text-slate-400 cursor-not-allowed');
                btn.textContent = cur ? '✓ Du använder det' : open ? 'Använd' : `🔒 ${W.need - solved} uppgifter kvar`;
                btn.disabled = !open || cur;
                btn.onclick = () => { selectWeaponIndex(i); renderShop(); };
                card.appendChild(btn);
                body.appendChild(card);
            });
        }

        // =====================================================================
        // KODVERKSTADEN – blockprogrammering på rutnät
        // =====================================================================
        const codeS = { level: null, prog: [], target: [], running: false, timer: null, fast: false, lastRes: null, solvedNow: false };
        const CODE_LABEL = { F: '⬆️ Gå fram', L: '↰ Sväng vänster', R: '↱ Sväng höger' };
        function codeLevelOpen(i) { const Ls = SPIDER_CODE.LEVELS; return i === 0 || !!save.code.best[Ls[i - 1].id]; }
        function openCode() {
            if (!window.SPIDER_CODE) return;
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('modal-code').classList.remove('hidden');
            if (!codeS.level) {
                const Ls = SPIDER_CODE.LEVELS;
                const i = Ls.findIndex(L => !save.code.best[L.id]);
                codeLoad(i < 0 ? 'slump' : Ls[i].id);
            } else { codeRender(); codeDraw(null); }
        }
        function closeCode() { codeStop(); document.getElementById('modal-code').classList.add('hidden'); appState.modalOpen = false; }
        function codeLoad(id) {
            codeStop();
            const L = id === 'slump' ? SPIDER_CODE.randomLevel() : SPIDER_CODE.LEVELS.find(x => x.id === id);
            codeS.level = L; codeS.prog = L.start ? SPIDER_CODE.clone(L.start) : []; codeS.target = []; codeS.solvedNow = false;
            document.getElementById('code-next').classList.add('hidden');
            document.getElementById('code-story').innerHTML = `<span class="text-cyan-300">${L.ch <= 4 ? 'Kapitel ' + L.ch + ' · ' + SPIDER_CODE.CHAPTERS[L.ch] : '🎲 Slumpbana'} – ${L.name}</span><br><span class="font-normal">${L.story}</span>` +
                (L.max ? `<br><span class="text-amber-300">Max ${L.max} block.</span>` : '') + (L.par ? `<br><span class="text-amber-300">⭐⭐⭐ om du klarar den med ${L.par} block eller färre.</span>` : '');
            codeStatus(L.debug ? '🐞 Kör programmet först och se vad som händer. Laga sedan buggen.' : 'Bygg ditt program och tryck ▶ Kör.', 'idle');
            codeRenderLevels(); codeRender(); codeDraw(null);
        }
        function codeRenderLevels() {
            const el = document.getElementById('code-levels'), Ls = SPIDER_CODE.LEVELS;
            let html = '', ch = 0;
            Ls.forEach((L, i) => {
                if (L.ch !== ch) { ch = L.ch; html += `<span class="ml-1 mr-0.5 font-bold text-slate-300">${ch}. ${SPIDER_CODE.CHAPTERS[ch]}:</span>`; }
                const b = save.code.best[L.id], open = codeLevelOpen(i) || !!b, cur = codeS.level && codeS.level.id === L.id;
                html += `<button data-code-level="${L.id}" ${open ? '' : 'disabled'} class="btn-game px-2 py-1 rounded-lg font-bold ${cur ? 'bg-cyan-500 text-slate-950' : b ? 'bg-emerald-800 text-emerald-100' : open ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}" title="${L.name}">${open ? '' : '🔒'}${i + 1}${b ? ' ' + '⭐'.repeat(b.stars) : ''}</button>`;
            });
            const rOpen = Object.keys(save.code.best).length >= 3;
            html += `<button data-code-level="slump" ${rOpen ? '' : 'disabled'} class="btn-game ml-2 px-2.5 py-1 rounded-lg font-bold ${codeS.level && codeS.level.id === 'slump' ? 'bg-cyan-500 text-slate-950' : rOpen ? 'bg-violet-700 text-white hover:bg-violet-600' : 'bg-slate-800 text-slate-500'}" title="Oändligt många banor – öppnas efter 3 klarade">🎲 Slumpbana${save.code.random ? ' (' + save.code.random + ')' : ''}</button>`;
            el.innerHTML = html;
            el.querySelectorAll('[data-code-level]').forEach(b => b.addEventListener('click', () => codeLoad(b.dataset.codeLevel)));
        }
        function codeGet(path) { let list = codeS.prog, node = null; for (const i of path) { node = list[i]; list = node.body; } return { node, list }; }
        function codeDepth(path) { return path.length; }
        function codeStatus(msg, kind) {
            const el = document.getElementById('code-status');
            el.innerHTML = msg;
            el.className = 'rounded-2xl p-3 text-sm font-bold border ' + (kind === 'ok' ? 'bg-emerald-900/70 border-emerald-400/60 text-emerald-100' : kind === 'bad' ? 'bg-red-950/70 border-red-400/60 text-red-100' : kind === 'run' ? 'bg-cyan-950/70 border-cyan-400/50 text-cyan-100' : 'bg-slate-900/80 border-white/10 text-slate-200');
        }
        function codeAdd(t) {
            if (codeS.running) return;
            const L = codeS.level, n = SPIDER_CODE.count(codeS.prog);
            if (L.max && n >= L.max) { codeStatus(`Du har redan ${L.max} block – det är max på den här banan. Ta bort något eller använd en loop.`, 'bad'); return; }
            if (n >= 40) return;
            const { list } = codeS.target.length ? { list: codeGet(codeS.target).node.body } : { list: codeS.prog };
            if (t === 'loop') {
                if (codeS.target.length >= 2) { codeStatus('Max två loopar i varandra.', 'bad'); return; }
                list.push({ t: 'loop', n: 3, body: [] });
                codeS.target = codeS.target.concat(list.length - 1);
            } else list.push({ t });
            codeRender(); codeDraw(null);
        }
        function codeRemove(path) {
            if (codeS.running) return;
            const parent = path.length > 1 ? codeGet(path.slice(0, -1)).node.body : codeS.prog;
            parent.splice(path[path.length - 1], 1);
            const tp = codeS.target.join('.'), pp = path.join('.');
            if (tp === pp || tp.startsWith(pp + '.')) codeS.target = path.slice(0, -1);
            else if (codeS.target.length >= path.length && codeS.target.slice(0, path.length - 1).join('.') === path.slice(0, -1).join('.') && codeS.target[path.length - 1] > path[path.length - 1]) codeS.target[path.length - 1]--;
            codeRender(); codeDraw(null);
        }
        function codeBlockHtml(list, prefix) {
            return list.map((node, i) => {
                const path = prefix.concat(i), ps = path.join('.');
                const x = `<button data-code-del="${ps}" class="ml-auto w-6 h-6 rounded-md bg-black/30 hover:bg-red-600 text-xs font-black" title="Ta bort">✕</button>`;
                if (node.t === 'loop') {
                    const sel = codeS.target.join('.') === ps;
                    return `<div data-code-path="${ps}" class="code-blk rounded-xl border-2 ${sel ? 'border-amber-300 ring-2 ring-amber-300/50' : 'border-violet-400/60'} bg-violet-900/50 p-1.5 my-1">
                        <div class="flex items-center gap-1.5 text-sm font-bold text-violet-100 cursor-pointer" data-code-sel="${ps}">🔁 Upprepa
                            <button data-code-n="${ps}" data-d="-1" class="w-6 h-6 rounded-md bg-violet-700 hover:bg-violet-600">−</button>
                            <span class="w-6 text-center text-base text-white">${node.n}</span>
                            <button data-code-n="${ps}" data-d="1" class="w-6 h-6 rounded-md bg-violet-700 hover:bg-violet-600">+</button>
                            gånger ${x}
                        </div>
                        <div class="pl-3 border-l-4 border-violet-400/50 ml-1 mt-1 min-h-[30px]">${node.body.length ? codeBlockHtml(node.body, path) : `<div class="text-[11px] text-violet-200/80 py-1.5" data-code-sel="${ps}">${sel ? '⬅ Klicka på block till vänster – de hamnar här inne' : 'Tom loop – klicka här för att fylla den'}</div>`}</div>
                    </div>`;
                }
                const col = node.t === 'F' ? 'bg-emerald-700 border-emerald-400/60' : 'bg-sky-700 border-sky-400/60';
                return `<div data-code-path="${ps}" class="code-blk flex items-center gap-2 rounded-xl border ${col} px-2.5 py-1.5 my-1 text-sm font-bold text-white">${CODE_LABEL[node.t]}${x}</div>`;
            }).join('');
        }
        function codeRender() {
            const L = codeS.level; if (!L) return;
            const pal = document.getElementById('code-palette');
            const tools = L.tools;
            pal.innerHTML = tools.map(t => `<button data-code-add="${t}" class="btn-game py-3 rounded-xl text-sm font-black text-white border-2 ${t === 'F' ? 'bg-emerald-600 border-emerald-300' : t === 'loop' ? 'bg-violet-600 border-violet-300 col-span-2' : 'bg-sky-600 border-sky-300'}">${t === 'loop' ? '🔁 Upprepa (loop)' : CODE_LABEL[t]}</button>`).join('');
            pal.querySelectorAll('[data-code-add]').forEach(b => b.addEventListener('click', () => codeAdd(b.dataset.codeAdd)));
            const prog = document.getElementById('code-program');
            const mainSel = codeS.target.length === 0;
            prog.innerHTML = `<div data-code-sel="" class="rounded-xl border-2 ${mainSel ? 'border-amber-300' : 'border-white/10'} bg-slate-950/60 p-2 min-h-[120px] max-h-[46vh] overflow-y-auto">
                <div class="text-[11px] font-bold text-slate-400 cursor-pointer" data-code-sel="">▶ När programmet startar:</div>
                ${codeS.prog.length ? codeBlockHtml(codeS.prog, []) : '<div class="text-xs text-slate-400 py-3">Inga block än. Klicka på ett block ovanför.</div>'}
            </div>`;
            prog.querySelectorAll('[data-code-del]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); codeRemove(b.dataset.codeDel.split('.').map(Number)); }));
            prog.querySelectorAll('[data-code-n]').forEach(b => b.addEventListener('click', (e) => {
                e.stopPropagation(); if (codeS.running) return;
                const node = codeGet(b.dataset.codeN.split('.').map(Number)).node;
                node.n = Math.max(2, Math.min(12, node.n + Number(b.dataset.d))); codeRender(); codeDraw(null);
            }));
            prog.querySelectorAll('[data-code-sel]').forEach(b => b.addEventListener('click', (e) => {
                e.stopPropagation(); if (codeS.running) return;
                codeS.target = b.dataset.codeSel === '' ? [] : b.dataset.codeSel.split('.').map(Number); codeRender();
            }));
            const n = SPIDER_CODE.count(codeS.prog);
            document.getElementById('code-count').innerHTML = `Block: <span class="${L.max && n > L.max ? 'text-red-300' : 'text-white'}">${n}</span>${L.max ? ' / max ' + L.max : ''}`;
            document.getElementById('code-target-hint').textContent = codeS.target.length ? '🟨 Nya block hamnar inne i loopen med gul ram. Klicka på "▶ När programmet startar" för att lägga block efter loopen.' : 'Nya block läggs sist i programmet.';
        }
        function codeHighlight(path, bad) {
            document.querySelectorAll('#code-program .code-blk').forEach(el => el.classList.remove('ring-4', 'ring-cyan-300', 'ring-red-400'));
            if (!path) return;
            const el = document.querySelector(`#code-program [data-code-path="${path.join('.')}"]`);
            if (el) { el.classList.add('ring-4', bad ? 'ring-red-400' : 'ring-cyan-300'); el.scrollIntoView({ block: 'nearest' }); }
        }
        function codeDraw(frame, trailUpTo) {
            const L = codeS.level; if (!L) return;
            const P = SPIDER_CODE.parse(L);
            const cs = Math.max(30, Math.min(58, Math.floor(540 / P.W), Math.floor(380 / P.H)));
            const W = P.W * cs, H = P.H * cs;
            const fr = frame || { x: P.start.x, y: P.start.y, d: L.dir, got: [] };
            let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto" font-family="Atkinson Hyperlegible, Inter, sans-serif">`;
            for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
                const c = P.cell(x, y), X = x * cs, Y = y * cs;
                if (c === '#') {
                    svg += `<rect x="${X + 1}" y="${Y + 1}" width="${cs - 2}" height="${cs - 2}" rx="4" fill="#475569"/>`;
                    for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 2; wx++) svg += `<rect x="${X + cs * (0.2 + wx * 0.38)}" y="${Y + cs * (0.2 + wy * 0.38)}" width="${cs * 0.22}" height="${cs * 0.22}" fill="#facc15" opacity="0.55"/>`;
                } else svg += `<rect x="${X + 1}" y="${Y + 1}" width="${cs - 2}" height="${cs - 2}" rx="4" fill="#1e293b" stroke="#334155"/>`;
            }
            if (trailUpTo) trailUpTo.forEach(t => { svg += `<circle cx="${t.x * cs + cs / 2}" cy="${t.y * cs + cs / 2}" r="${cs * 0.09}" fill="#22d3ee" opacity="0.6"/>`; });
            svg += `<rect x="${P.start.x * cs + 4}" y="${P.start.y * cs + 4}" width="${cs - 8}" height="${cs - 8}" rx="6" fill="none" stroke="#38bdf8" stroke-dasharray="4 3" opacity="0.6"/>`;
            P.gems.forEach((g, gi) => { if (!fr.got.includes(gi)) svg += `<text x="${g.x * cs + cs / 2}" y="${g.y * cs + cs * 0.68}" text-anchor="middle" font-size="${cs * 0.55}">💎</text>`; });
            if (P.goal) svg += `<text x="${P.goal.x * cs + cs / 2}" y="${P.goal.y * cs + cs * 0.7}" text-anchor="middle" font-size="${cs * 0.6}">🔑</text>`;
            const rot = { N: 0, E: 90, S: 180, W: 270 }[fr.d];
            svg += `<g transform="translate(${fr.x * cs + cs / 2} ${fr.y * cs + cs / 2}) rotate(${rot})">
                <circle r="${cs * 0.36}" fill="#dc2626" stroke="#1d4ed8" stroke-width="${cs * 0.08}"/>
                <polygon points="0,${-cs * 0.3} ${cs * 0.2},${cs * 0.12} ${-cs * 0.2},${cs * 0.12}" fill="#fff"/>
            </g>`;
            if (frame && frame.crash) {
                const cx = Math.max(0, Math.min(P.W - 1, frame.crash.x)), cy = Math.max(0, Math.min(P.H - 1, frame.crash.y));
                const mx = (frame.x + (frame.crash.x - frame.x) * 0.5) * cs + cs / 2, my = (frame.y + (frame.crash.y - frame.y) * 0.5) * cs + cs / 2;
                svg += `<text x="${mx}" y="${my + cs * 0.2}" text-anchor="middle" font-size="${cs * 0.6}">💥</text>`;
                void cx; void cy;
            }
            svg += '</svg>';
            document.getElementById('code-board').innerHTML = svg;
        }
        function codeStop() { if (codeS.timer) clearInterval(codeS.timer); codeS.timer = null; codeS.running = false; codeHighlight(null); }
        function codeRun() {
            if (codeS.running) return;
            const L = codeS.level; if (!L) return;
            if (!codeS.prog.length) { codeStatus('Programmet är tomt. Klicka på block först.', 'bad'); return; }
            if (L.max && SPIDER_CODE.count(codeS.prog) > L.max) { codeStatus(`För många block! Max ${L.max} på den här banan.`, 'bad'); return; }
            const res = SPIDER_CODE.run(L, codeS.prog, 300);
            codeS.running = true; codeS.lastRes = res;
            codeStatus('▶ Programmet kör …', 'run');
            let i = 0;
            const tick = () => {
                const fr = res.trace[i];
                codeDraw(fr, res.trace.slice(0, i + 1));
                codeHighlight(fr.path, !!fr.crash);
                i++;
                if (i >= res.trace.length) { clearInterval(codeS.timer); codeS.timer = null; codeS.running = false; codeFinish(res); }
            };
            tick();
            codeS.timer = setInterval(tick, codeS.fast ? 110 : 380);
        }
        function codeFinish(res) {
            const L = codeS.level, r = res.result;
            if (!r.ok) {
                codeHighlight(r.path || null, true);
                const msg = { wall: '💥 Krasch! Boten körde in i ett hus vid det röda blocket. Ändra programmet och försök igen.',
                    out: '💥 Boten körde utanför kartan vid det röda blocket.',
                    short: 'Programmet tog slut innan boten kom fram till nyckelkortet 🔑. Lägg till fler block.',
                    gems: 'Boten har inte tagit alla diamanter 💎 än. Ändra vägen så att den plockar alla.',
                    limit: 'Programmet kör för länge. Kolla antalet i loopen.' }[r.reason] || 'Inte riktigt – försök igen!';
                codeStatus(msg, 'bad');
                audio.playError();
                return;
            }
            const n = SPIDER_CODE.count(codeS.prog), st = SPIDER_CODE.stars(L, codeS.prog);
            const prev = L.id === 'slump' ? null : save.code.best[L.id];
            let reward = '';
            if (L.id === 'slump') {
                save.code.random++; bumpSolved(); addFluid(8); save.coins += 2 + (st === 3 ? 1 : 0); addXP(8);
                reward = `+1 löst uppgift · +8 🕸️ · +${2 + (st === 3 ? 1 : 0)} 🪙`;
            } else if (!prev) {
                save.code.best[L.id] = { stars: st, blocks: n }; bumpSolved(); addFluid(10); save.coins += 3 + (st === 3 ? 2 : 0); addXP(12);
                reward = `+1 löst uppgift · +10 🕸️ · +${3 + (st === 3 ? 2 : 0)} 🪙`;
            } else {
                if (st > prev.stars) { if (st === 3) { save.coins += 2; reward = '+2 🪙 för tre stjärnor!'; } }
                save.code.best[L.id] = { stars: Math.max(prev.stars, st), blocks: Math.min(prev.blocks, n) };
            }
            persistSave(); refreshFluidHud();
            audio.playSuccess();
            const par = L.par || SPIDER_CODE.count(L.sol);
            codeStatus(`🎉 Klart! ${'⭐'.repeat(st)}${'☆'.repeat(3 - st)} Du använde ${n} block${st < 3 ? ` – går det med ${par}?` : '.'}${reward ? '<br><span class="text-amber-200">' + reward + '</span>' : ''}`, 'ok');
            document.getElementById('code-next').classList.remove('hidden');
            codeRenderLevels();
        }
        function codeNext() {
            const Ls = SPIDER_CODE.LEVELS, L = codeS.level;
            if (!L || L.id === 'slump') { codeLoad('slump'); return; }
            const i = Ls.findIndex(x => x.id === L.id);
            codeLoad(i + 1 < Ls.length ? Ls[i + 1].id : 'slump');
        }

        function applyTheme() {
            if (THEME.documentTitle) document.title = THEME.documentTitle;
            const st = document.getElementById('start-title');
            if (THEME.title && st) st.textContent = THEME.title;
            const si = document.getElementById('start-intro');
            if (THEME.startIntroHtml && si) si.innerHTML = THEME.startIntroHtml;
            const sb = document.getElementById('btn-start-game');
            if (THEME.startButton && sb) sb.textContent = THEME.startButton;
        }
        applyTheme();
        refreshMetaHud();

        // Show resume info if save exists
        document.getElementById('student-name-input').value = save.studentName || '';
        if (save.totalAnswered > 0) {
            const info = document.getElementById('start-resume-info');
            info.textContent = `✓ Sparat framsteg hittades: ${save.completedLevels.length} distrikt klara, ${save.totalAnswered} besvarade uppgifter.`;
            info.classList.remove('hidden');
        }

        // =====================================================================
        // 9. MAIN ANIMATION & PHYSICS LOOP
        // =====================================================================
        const clock = new THREE.Clock();
        let lastLaserToast = 0;
        let lastInteractLabel = '';

        let camSmoothY = null;
        function updateGame(dt) {
            // Keyboard turn (Q / E)
            if (keys['KeyQ']) player.yaw += 2.1 * dt;
            if (keys['KeyE']) player.yaw -= 2.1 * dt;

            let moveZ = 0, moveX = 0;
            if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
            if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;

            if (Math.abs(touch.x) > 0.08 || Math.abs(touch.y) > 0.08) {
                moveX += touch.x;
                moveZ -= touch.y;
            }

            const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
            const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
            const dir = new THREE.Vector3().addScaledVector(forward, moveZ).addScaledVector(right, moveX);
            if (dir.lengthSq() > 1) dir.normalize();

            const runSpeed = (player.swing ? 0 : 1) * player.speed * (keys['ShiftLeft'] || keys['ShiftRight'] ? (gadgetOn('turbo') ? 2.0 : 1.6) : 1);
            if (!player.hv) player.hv = new THREE.Vector3();
            player.hv.lerp(dir.clone().multiplyScalar(runSpeed), 1 - Math.exp(-(player.onGround ? 16 : 7) * dt));
            player.pos.addScaledVector(player.hv, dt);
            if (player.mom && !player.swing) {
                player.pos.x += player.mom.x * dt; player.pos.z += player.mom.z * dt;
                player.mom.multiplyScalar(Math.pow(player.onGround ? 0.02 : 0.82, dt));
                if (player.mom.lengthSq() < 0.05) player.mom.set(0, 0, 0);
            }
            if (player.pos.x > 300) {
                player.pos.x = THREE.MathUtils.clamp(player.pos.x, MX - 11, MX + 11);
                player.pos.z = THREE.MathUtils.clamp(player.pos.z, -113, 1);
            } else {
                const BND = worldInfo ? worldInfo.bound : 35.5;
                player.pos.x = THREE.MathUtils.clamp(player.pos.x, -BND, BND);
                player.pos.z = THREE.MathUtils.clamp(player.pos.z, -BND, BND);
            }

            // Sidokollision: man kan inte gå in i en plattform, bara hoppa upp på den
            const feetNow = player.pos.y - player.eyeHeight;
            for (const p of platforms) {
                if (feetNow >= p.topY - 0.45) continue;
                const r = 0.45;
                const x0 = p.minX - r, x1 = p.maxX + r, z0 = p.minZ - r, z1 = p.maxZ + r;
                if (player.pos.x > x0 && player.pos.x < x1 && player.pos.z > z0 && player.pos.z < z1) {
                    if (!player.onGround && !player.swing && !player.zip && p.topY - feetNow <= 1.15 && player.vy > -14) {
                        player.pos.y = p.topY + player.eyeHeight; player.vy = 0;
                        continue;
                    }
                    const pen = [player.pos.x - x0, x1 - player.pos.x, player.pos.z - z0, z1 - player.pos.z];
                    const i = pen.indexOf(Math.min(...pen));
                    if (i === 0) player.pos.x = x0; else if (i === 1) player.pos.x = x1;
                    else if (i === 2) player.pos.z = z0; else player.pos.z = z1;
                    if (player.hv) { if (i < 2) player.hv.x = 0; else player.hv.z = 0; }
                    if (player.mom) player.mom.set(0, 0, 0);
                }
            }

            // Gravity & Platform Landing Physics
            if (!player.swing) player.vy -= 34 * dt;
            const feetYBefore = player.pos.y - player.eyeHeight;
            let feetY = feetYBefore + player.vy * dt;
            let supportY = 0;

            for (const p of platforms) {
                const pad = 0.55;
                if (player.pos.x >= p.minX - pad && player.pos.x <= p.maxX + pad &&
                    player.pos.z >= p.minZ - pad && player.pos.z <= p.maxZ + pad) {
                    if (feetYBefore >= p.topY - 0.45 && player.vy <= 0) {
                        supportY = Math.max(supportY, p.topY);
                    }
                }
            }

            if (feetY <= supportY) {
                feetY = supportY;
                player.vy = 0;
                player.onGround = true;
            } else {
                player.onGround = false;
            }
            if (player.onGround) {
                player.groundT = 0;
                if (player.jumpBuf > 0) { player.jumpBuf = 0; player.vy = 13.8 * (gadgetOn('fjader') ? 1.22 : 1); player.onGround = false; player.groundT = 1; audio.playJump(); }
            } else player.groundT = (player.groundT || 0) + dt;
            player.jumpBuf = Math.max(0, (player.jumpBuf || 0) - dt);
            player.pos.y = feetY + player.eyeHeight;
            if (player.zip) applyZip(dt);
            if (player.swing) applySwing(dt);

            // Moving Security Laser Check (Jump over it!)
            for (const l of lasers) {
                const lz = l.mesh.position.z;
                if (Math.abs(player.pos.x - l.mesh.position.x) < (worldInfo ? 3.2 : 10.8) && Math.abs(player.pos.z - lz) < 0.9 && feetY < 1.35) {
                    player.pos.z = lz + (player.pos.z >= lz ? 2.4 : -2.4);
                    player.vy = 7;
                    player.onGround = false;
                    audio.playError();
                    const nowMs = performance.now();
                    if (nowMs - lastLaserToast > 2500) {
                        lastLaserToast = nowMs;
                        showToast('⚡ Hoppa över lasern med MELLANSLAG!', 'bg-red-600/90');
                    }
                }
            }

            if (worldInfo && window.SPIDER_WORLD) window.SPIDER_WORLD.update(dt, { player, toast: showToast });
            updateWebCombat(dt);
            { const r = document.getElementById('web-reticle'); if (r) r.classList.toggle('hidden', !appState.started || appState.modalOpen); }
            const bob = (player.onGround && dir.lengthSq() > 0.05) ? Math.sin(performance.now() * 0.01) * 0.08 : 0;
            if (camSmoothY === null || Math.abs(player.pos.y - camSmoothY) > 6 || !player.onGround) camSmoothY = player.pos.y;
            else camSmoothY += (player.pos.y - camSmoothY) * (1 - Math.exp(-dt * 14));
            camera.position.set(player.pos.x, camSmoothY + bob, player.pos.z);
            {
                const sp = player.swing ? player.swing.v.length() : (player.hv ? player.hv.length() : 0) + (player.mom ? player.mom.length() : 0);
                const fovT = 68 + THREE.MathUtils.clamp((sp - 15) * 0.7, 0, 14);
                if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * (1 - Math.exp(-dt * 5)); camera.updateProjectionMatrix(); }
            }

            const lookTarget = new THREE.Vector3(
                player.pos.x - Math.sin(player.yaw) * Math.cos(player.pitch) * 10,
                camera.position.y + Math.sin(player.pitch) * 10,
                player.pos.z - Math.cos(player.yaw) * Math.cos(player.pitch) * 10
            );
            camera.lookAt(lookTarget);

            // Check nearest interactable (3D distance so elevated clues require jumping up!)
            let closest = null;
            let bestDist = 6.5;
            for (const obj of interactables) {
                const dHoriz = Math.hypot(obj.pos.x - player.pos.x, obj.pos.z - player.pos.z);
                const dVert = Math.abs(obj.pos.y - feetY);
                if (dHoriz < bestDist && dVert < 2.2) {
                    bestDist = dHoriz;
                    closest = obj;
                }
            }
            appState.nearbyInteractable = closest;

            const btn = document.getElementById('btn-interact');
            const label = closest
                ? (closest.label ? closest.label : closest.type === 'clue' ? `🔍 SKANNA: ${closest.data.title} (F)` : '⚡ HACKA ENERGIGENERATORN (F)')
                : '';
            if (label !== lastInteractLabel) {
                lastInteractLabel = label;
                btn.classList.toggle('hidden', !closest);
                if (closest) btn.textContent = label;
            }

            // Animate District Props
            const t = performance.now() * 0.001;
            districtGroup.traverse(child => {
                if (child.userData.float) {
                    child.position.y = 2.3 + Math.sin(t * 2.5) * 0.22;
                    child.rotation.y += dt * 1.4;
                }
                if (child.userData.spin) {
                    child.rotation.z += dt * 1.2;
                }
            });
            for (const l of lasers) {
                l.mesh.position.z = l.baseZ + Math.sin(t * l.speed + l.phase) * l.rangeZ;
            }
            horizonGroup.traverse(child => {
                if (child.userData.spin) child.rotation.y += dt * 0.5;
            });

            drawRadar();
        }

        function animate() {
            requestAnimationFrame(animate);
            refreshFluidCta();
            refreshLockHint();
            const dt = Math.min(clock.getDelta(), 0.05);

            if (appState.started && !appState.modalOpen) {
                updateGame(dt);
            } else if (!appState.started) {
                const t = performance.now() * 0.00025;
                camera.position.set(Math.sin(t) * 70, 38, Math.cos(t) * 70);
                camera.lookAt(0, 8, -30);
            }

            renderer.render(scene, camera);
        }

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // =====================================================================
        // SPINDELAKADEMIN · SPINDELSINNE-TESTET (BAS-SCREENING) · FÖRKUNSKAPSLÄNKAR · TRÄFFSÄKERHETSSTYRNING
        // Allt sparas lokalt i save.ak.
        // =====================================================================
        const AK = window.SPIDER_AKADEMI || { skills: [], prereqsFor: () => [] };
        const AK_LEVEL = { id: 'akademin', districtName: 'Spindelakademin', lgrTopic: 'Grunder från lågstadiet (åk 1–3)', skills: AK.skills, order: 0 };
        const akById = (id) => AK.skills.find(s => s.skillId === id);
        const AK_KID = { saker: '⭐⭐⭐ Sitter', pavag: '⭐⭐ På väg', lucka: '⭐ Träna mer' };
        const AK_TEACH = { saker: 'Säker', pavag: 'På väg', lucka: 'Lucka' };
        const AK_CHIP = { saker: 'bg-emerald-600/80 text-white', pavag: 'bg-amber-500/90 text-slate-950', lucka: 'bg-red-600/85 text-white', none: 'bg-slate-700 text-slate-300' };
        const AK_ENCOURAGE = [
            'Klurigt nu! Hjärnan växer mest när det är svårt.',
            'Även Spider-Man missar ibland. Det viktiga är att han reser sig igen!',
            'Fel svar är en del av träningen – nu vet du mer än nyss.',
            'Ta det lugnt och läs uppgiften en gång till. Du fixar det!'
        ];
        let akTouched = [];
        let akAfter = null;
        let akSkipRoute = false;
        let akEncourage = false;
        let akClosed = null;
        let akIntro = null;
        let currentNiva = 1;
        let screen = null;

        function akOf(sv) {
            if (!sv.ak || typeof sv.ak !== 'object') sv.ak = {};
            const a = sv.ak;
            if (!a.gaps || typeof a.gaps !== 'object') a.gaps = {};
            if (!Array.isArray(a.history)) a.history = [];
            if (!Array.isArray(a.routes)) a.routes = [];
            a.flow = Object.assign({ recent: [], ease: 0, wrongRun: 0, lastRoute: {} }, (a.flow && typeof a.flow === 'object') ? a.flow : {});
            if (!Array.isArray(a.flow.recent)) a.flow.recent = [];
            if (!a.flow.lastRoute || typeof a.flow.lastRoute !== 'object') a.flow.lastRoute = {};
            return a;
        }
        const akState = () => akOf(save);
        function isSakerIn(stats, id) {
            const st = stats[id];
            return !!st && ((st.box || 0) >= 3 || (st.streak || 0) >= 4);
        }
        const isSaker = (id) => isSakerIn(save.skillStats, id);
        // Läge nu för ett grundområde: säker / på väg / lucka / null (ej testad)
        function akStatusIn(sv, id) {
            const a = akOf(sv);
            if (isSakerIn(sv.skillStats, id)) return 'saker';
            const g = a.gaps[id];
            const st = sv.skillStats[id] || {};
            if (g) return g.lvl === 'lucka' && (st.streak || 0) >= 1 ? 'pavag' : (g.lvl || 'pavag');
            const last = a.history[a.history.length - 1];
            if (last && last.res[id]) return last.res[id];
            return st.attempts ? 'pavag' : null;
        }
        const akStatus = (id) => akStatusIn(save, id);
        function akOpenGaps() {
            const a = akState();
            return Object.keys(a.gaps).filter(id => akById(id) && !isSaker(id))
                .sort((x, y) => ((a.gaps[x].lvl === 'lucka' ? 0 : 1) - (a.gaps[y].lvl === 'lucka' ? 0 : 1)) || (((save.skillStats[x] || {}).nextDue || 0) - ((save.skillStats[y] || {}).nextDue || 0)));
        }
        function akHud() {
            const el = document.getElementById('hud-gap-count');
            if (!el) return;
            let n = 0;
            try { n = akOpenGaps().length; } catch (e) { return; } // anropas även innan modulen initierats
            el.textContent = String(n);
            el.classList.toggle('hidden', n === 0);
        }

        // ---------------- träffsäkerhet & nivå ----------------
        function akAccuracy() {
            const r = akState().flow.recent;
            return r.length ? r.reduce((s, v) => s + v, 0) / r.length : null;
        }
        function akOffset() {
            const r = akState().flow.recent;
            if (r.length < 6) return 0;
            const m = akAccuracy();
            return m < 0.6 ? -1 : m > 0.92 ? 1 : 0;
        }
        function effNiva(skillId) {
            const a = akState(), st = save.skillStats[skillId];
            let n = nivaFor(skillId);
            if (a.boost && !(st && st.attempts) && !/^ak_/.test(skillId)) n = Math.max(n, 2);
            n += akOffset();
            if (a.flow.ease > 0) { a.flow.ease--; n -= 1; }
            return Math.max(1, Math.min(3, n));
        }
        // Anropas i början av recordAttempt
        function akOnAttempt(skill, isCorrect, hints, attemptNo) {
            const a = akState(), f = a.flow, st = getSkillStat(skill.skillId);
            if (!attemptNo) {
                const v = isCorrect ? (hints === 0 ? 1 : hints >= 3 ? 0.25 : 0.5) : 0;
                f.recent.push(v);
                while (f.recent.length > 10) f.recent.shift();
                if (isCorrect && hints === 0) { st.streak = (st.streak || 0) + 1; st.stuck = 0; } else st.streak = 0;
                if (v === 0) {
                    f.wrongRun = (f.wrongRun || 0) + 1;
                    if (f.wrongRun >= 3) { f.wrongRun = 0; f.ease = 2; akEncourage = true; }
                } else f.wrongRun = 0;
            }
            if (isCorrect && (hints >= 3 || attemptNo >= 2)) st.stuck = (st.stuck || 0) + 1;
            if (isCorrect && a.gaps[skill.skillId] && isSaker(skill.skillId)) {
                delete a.gaps[skill.skillId];
                akClosed = skill.name;
                save.coins += 15;
                setTimeout(akHud, 0);
            }
        }
        // Anropas i slutet av evaluateAnswer
        function akAfterEval() {
            const fb = document.getElementById('math-feedback-box');
            if (akEncourage) {
                akEncourage = false;
                fb.innerHTML += `<div class="mt-2 text-cyan-200">💪 ${AK_ENCOURAGE[Math.floor(Math.random() * AK_ENCOURAGE.length)]} De närmaste uppgifterna blir lite lättare.</div>`;
            }
            if (akClosed) {
                fb.innerHTML += `<div class="mt-2 text-emerald-200">🎓 Grunden sitter nu: <b>${escHtml(akClosed)}</b>! +15 🪙</div>`;
                akClosed = null;
            }
        }
        // Konkret modell direkt i uppgiften vid grundträning på nivå 1
        function akShowModel(vis) {
            if (!currentSkillItem || !currentSkillItem.grund || currentNiva !== 1 || !currentTask.modelStep) return;
            vis.innerHTML = `<div class="w-full flex flex-col items-center gap-2">${vis.innerHTML ? `<div>${vis.innerHTML}</div>` : ''}<div class="w-full max-w-lg rounded-xl bg-slate-950/50 border border-indigo-400/30 p-2"><div class="text-[11px] font-bold text-indigo-300 mb-1">🧱 Modell som hjälp</div>${currentTask.modelStep}</div></div>`;
            vis.classList.remove('hidden');
        }

        // ---------------- blandning i generatorn ----------------
        function akMix(items) {
            const g = akOpenGaps();
            if (!g.length || !items.length) return items;
            const a = akState();
            const n = Math.min(g.length, a.gaps[g[0]].lvl === 'lucka' ? 2 : 1);
            a.mixTurn = (a.mixTurn || 0) + 1;
            const chosen = [];
            for (let k = 0; k < g.length && chosen.length < n; k++) {
                const id = g[(a.mixTurn + k) % g.length];
                if (!chosen.includes(id)) chosen.push(id);
            }
            const out = items.slice(0, Math.max(3, items.length - n));
            chosen.forEach((id, k) => out.splice(Math.min(out.length, 1 + k * 3), 0, { level: AK_LEVEL, skill: akById(id), grund: true }));
            return out;
        }

        // ---------------- grundträning ----------------
        function startAkademiSession(ids, opts) {
            opts = opts || {};
            const list = ids.map(akById).filter(Boolean);
            if (!list.length) return;
            const n = opts.n || 5;
            closeNonBlockingModals();
            mathMode = 'akademi';
            mathQueue = [];
            for (let k = 0; k < n; k++) mathQueue.push({ level: AK_LEVEL, skill: list[k % list.length], grund: true });
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = opts.badge || '🎓 SPINDELAKADEMIN';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
            if (opts.intro) {
                const fb = document.getElementById('math-feedback-box');
                fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-indigo-950/70 border-indigo-400/70 text-indigo-100';
                fb.innerHTML = '🎓 ' + escHtml(opts.intro);
                fb.classList.remove('hidden');
            }
        }
        function akFinish() {
            appState.modalOpen = false;
            persistSave();
            audio.playSuccess();
            akHud();
            if (akAfter) {
                const r = akAfter; akAfter = null;
                mathMode = r.mode;
                akSkipRoute = true;
                showToast(`🎓 Grunden tränad! Tillbaka till ${r.from} – nu sitter det bättre.`, 'bg-indigo-700/95');
                finishMathSession();
                return;
            }
            save.coins += 5; persistSave(); refreshFluidHud();
            showToast('🎓 Bra tränat i Akademin! +5 🪙', 'bg-indigo-700/95');
            setTimeout(() => { if (!appState.modalOpen) openAkademi(); }, 400);
        }
        // Körde eleven fast (lösningen behövdes eller fel två gånger) på samma delmoment två gånger?
        // Då skickas eleven till grunden först och sedan tillbaka.
        function akRouteAfter(touched) {
            const a = akState(), now = Date.now();
            const seen = new Set();
            for (const it of touched) {
                if (!it || !it.skill || it.grund || seen.has(it.skill.skillId)) continue;
                seen.add(it.skill.skillId);
                const st = save.skillStats[it.skill.skillId];
                if (!st || (st.stuck || 0) < 2) continue;
                st.stuck = 0;
                const pre = (AK.prereqsFor(it.skill.skillId, it.level ? it.level.id : '') || []).map(akById).filter(Boolean)
                    .find(p => !isSaker(p.skillId) && now - (a.flow.lastRoute[p.skillId] || 0) > 30 * 60000);
                if (!pre) continue;
                a.flow.lastRoute[pre.skillId] = now;
                if (!a.gaps[pre.skillId]) a.gaps[pre.skillId] = { since: now, src: 'route', lvl: 'pavag', from: it.skill.name };
                a.routes.push({ ts: now, from: it.skill.name, to: pre.name });
                a.routes = a.routes.slice(-20);
                akAfter = { mode: mathMode, from: it.skill.name };
                persistSave();
                startAkademiSession([pre.skillId], { n: 3, badge: '🎓 GRUNDEN FÖRST: ' + pre.name.toUpperCase(), intro: `Du körde fast på "${it.skill.name}". Vi tränar grunden – ${pre.name} – i 3 snabba uppgifter. Sen tillbaka!` });
                return true;
            }
            persistSave();
            return false;
        }

        // ---------------- Akademi-menyn ----------------
        function openAkademi() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            renderAkademi();
            document.getElementById('modal-akademi').classList.remove('hidden');
        }
        function renderAkademi() {
            const a = akState(), gaps = akOpenGaps();
            const needTest = !!a.screen || a.redo || !a.history.length;
            const top = `<div class="flex flex-wrap gap-2">
                ${needTest ? `<button id="ak-test" class="btn-game px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-blue-600 text-white text-sm font-black border border-white/40">🕷️ ${a.screen ? 'Fortsätt Spindelsinne-testet' : 'Gör Spindelsinne-testet'}</button>` : ''}
                ${gaps.length ? `<button id="ak-gaps" class="btn-game px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black border border-white/30">⚡ Träna det jag behöver (${gaps.length})</button>` : ''}
            </div>`;
            const cards = AK.skills.map(sk => {
                const s = akStatus(sk.skillId), st = save.skillStats[sk.skillId] || {};
                const streak = Math.min(4, st.streak || 0);
                return `<div class="bg-slate-900/80 rounded-2xl p-3 border ${gaps.includes(sk.skillId) ? 'border-indigo-400/70' : 'border-white/10'} flex items-center gap-3">
                    <div class="text-3xl">${sk.ikon || '📘'}</div>
                    <div class="flex-1 min-w-0">
                        <div class="font-bold text-white text-sm leading-tight">${escHtml(sk.name)}</div>
                        <div class="mt-1 flex items-center gap-2 flex-wrap"><span class="px-2 py-0.5 rounded-full text-[11px] font-black ${AK_CHIP[s || 'none']}">${s ? AK_KID[s] : 'Inte testad'}</span>
                        ${s === 'saker' ? '' : `<span class="text-[11px] text-slate-400">Rätt i rad: ${'●'.repeat(streak)}${'○'.repeat(4 - streak)}</span>`}</div>
                    </div>
                    <button class="ak-train btn-game px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black" data-id="${sk.skillId}">Träna</button>
                </div>`;
            }).join('');
            document.getElementById('ak-body').innerHTML = `${top}
                <p class="text-xs text-slate-300">Fyra rätt i rad utan ledtråd = <b class="text-emerald-300">⭐⭐⭐ Sitter</b>. Grunderna gör resten av matten mycket lättare – och ger 🪙!</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cards}</div>`;
            const t = document.getElementById('ak-test'); if (t) t.onclick = () => openScreening();
            const g = document.getElementById('ak-gaps'); if (g) g.onclick = () => startAkademiSession(gaps.slice(0, 3), { n: 6, badge: '🎓 AKADEMIN · MINA LUCKOR' });
            document.querySelectorAll('#ak-body .ak-train').forEach(b => { b.onclick = () => startAkademiSession([b.dataset.id], { n: 5 }); });
        }

        // ---------------- Spindelsinne-testet ----------------
        function screenCheck(task, raw) {
            const norm = (v) => {
                let s = String(v == null ? '' : v).trim().toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(',', '.');
                if (task.inputType === 'number') s = s.replace(/^([-+]?\d+(?:\.\d+)?)[a-zåäö²³%°]+\.?$/, '$1');
                return s;
            };
            const u = norm(raw), e = norm(task.correctAnswer);
            if (!u) return false;
            if (u === e) return true;
            if (Array.isArray(task.acceptAnswers) && task.acceptAnswers.some(x => norm(x) === u)) return true;
            return task.inputType === 'number' && NUMERIC_RE.test(u) && NUMERIC_RE.test(e) && Math.abs(Number(u) - Number(e)) < 0.001;
        }
        function openScreening() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('modal-screen').classList.remove('hidden');
            const a = akState();
            screen = null;
            document.getElementById('scr-bar').style.width = (a.screen ? Math.round(a.screen.i / AK.skills.length * 100) : 0) + '%';
            document.getElementById('scr-sub').textContent = 'Inget prov – vi ställer in spelet efter dig';
            document.getElementById('scr-body').innerHTML = `
                <div class="text-center space-y-3">
                    <div class="text-6xl">🕷️</div>
                    <p class="text-lg font-bold text-white">${a.screen ? 'Välkommen tillbaka! Vi fortsätter där du slutade.' : 'Hej! Spider-Man vill känna av vad du redan kan.'}</p>
                    <div class="text-sm text-slate-300 space-y-1 max-w-md mx-auto text-left">
                        <p>• Det är <b>inget prov</b>. Svaren ställer in spelet så att det blir lagom svårt för just dig.</p>
                        <p>• Ungefär 24 uppgifter. Du ser inte om svaret blev rätt – gör bara ditt bästa.</p>
                        <p>• Vet du inte? Tryck <b>🤷 Vet inte</b>. Det är helt okej!</p>
                        <p>• 🔊 läser upp uppgiften. ✕ pausar – testet sparas.</p>
                        <p>• När du är klar: <b>+50 🪙</b> och full nätvätska!</p>
                    </div>
                    <button id="scr-go" class="btn-game px-8 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-blue-600 text-white font-comic text-2xl border-2 border-white/70">${a.screen ? 'FORTSÄTT ▶' : 'STARTA ▶'}</button>
                </div>`;
            document.getElementById('scr-go').onclick = () => {
                if (!a.screen) a.screen = { startedAt: Date.now(), i: 0, step: 2, res: {}, log: [] };
                persistSave();
                screenNext();
            };
        }
        function screenNext() {
            const a = akState(), s = a.screen;
            if (!s) return;
            if (s.i >= AK.skills.length) { screenFinish(); return; }
            const sk = AK.skills[s.i];
            let task = null;
            try { task = sk.generate({ niva: s.step }); } catch (e) {}
            if (!task) { s.res[sk.skillId] = 'pavag'; s.i++; s.step = 2; screenNext(); return; }
            screen = { sk, task, niva: s.step, locked: false };
            document.getElementById('scr-bar').style.width = Math.round((s.i + (s.step === 2 ? 0 : 0.5)) / AK.skills.length * 100) + '%';
            document.getElementById('scr-sub').textContent = `Område ${s.i + 1} av ${AK.skills.length}: ${sk.name}`;
            const isChoice = task.inputType === 'choice' && Array.isArray(task.choices);
            document.getElementById('scr-body').innerHTML = `
                <div class="text-lg sm:text-xl font-bold text-white font-math leading-snug">${escHtml(task.prompt)}</div>
                ${task.visualHtml ? `<div class="bg-slate-950/40 rounded-2xl p-3 border border-white/10">${task.visualHtml}</div>` : ''}
                ${isChoice ? `<div id="scr-choices" class="grid grid-cols-1 sm:grid-cols-2 gap-2">${task.choices.map((ch, i) => `<button type="button" data-i="${i}" class="scr-ch btn-game py-3 px-4 rounded-xl bg-slate-800 hover:bg-blue-600 border border-white/20 text-base font-bold text-white text-left font-math">${escHtml(ch)}</button>`).join('')}</div>`
                    : `<form id="scr-form" class="flex gap-2 items-stretch"><input id="scr-input" autocomplete="off" inputmode="${task.inputType === 'number' ? 'decimal' : 'text'}" class="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-slate-950 border-2 border-cyan-400/60 text-xl font-bold text-white font-math" placeholder="Ditt svar">${task.unit ? `<span class="self-center text-slate-300 font-bold">${escHtml(task.unit)}</span>` : ''}<button type="submit" class="btn-game px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-600 text-white font-black">Svara</button></form>`}
                <div class="flex items-center justify-between gap-2"><button id="scr-dunno" type="button" class="btn-game px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/20 text-sm font-bold text-slate-200">🤷 Vet inte</button><span id="scr-flash" class="text-sm font-bold text-cyan-300"></span></div>`;
            if (isChoice) document.querySelectorAll('#scr-body .scr-ch').forEach(b => { b.onclick = () => screenAnswer(task.choices[Number(b.dataset.i)]); });
            else {
                const inp = document.getElementById('scr-input');
                document.getElementById('scr-form').onsubmit = (e) => { e.preventDefault(); if (String(inp.value).trim()) screenAnswer(inp.value); };
                setTimeout(() => inp.focus(), 50);
            }
            document.getElementById('scr-dunno').onclick = () => screenAnswer(null);
        }
        function screenAnswer(raw) {
            const a = akState(), s = a.screen;
            if (!s || !screen || screen.locked) return;
            screen.locked = true;
            const ok = raw != null && screenCheck(screen.task, raw);
            const id = screen.sk.skillId;
            s.log.push({ id, niva: screen.niva, ok, ans: raw == null ? 'vet inte' : String(raw).slice(0, 30), facit: String(screen.task.correctAnswer), q: String(screen.task.prompt).slice(0, 140) });
            if (s.step === 2) s.step = ok ? 3 : 1;
            else { s.res[id] = s.step === 3 ? (ok ? 'saker' : 'pavag') : (ok ? 'pavag' : 'lucka'); s.i++; s.step = 2; }
            persistSave();
            document.querySelectorAll('#scr-body button, #scr-body input').forEach(el => { el.disabled = true; });
            const fl = document.getElementById('scr-flash');
            if (fl) fl.textContent = '✔ Sparat!';
            setTimeout(screenNext, 380);
        }
        function screenFinish() {
            const a = akState(), s = a.screen;
            if (!s) return;
            const res = s.res;
            a.history.push({ date: new Date().toISOString(), res, log: s.log.slice(-40) });
            a.history = a.history.slice(-6);
            a.screen = null;
            a.redo = false;
            AK.skills.forEach(sk => {
                const id = sk.skillId, r = res[id] || 'pavag', st = getSkillStat(id);
                if (r === 'saker') {
                    delete a.gaps[id];
                    if (!st.attempts) st.box = Math.max(st.box || 0, 3);
                } else {
                    a.gaps[id] = { since: Date.now(), src: 'screening', lvl: r };
                    st.streak = 0;
                    if ((st.box || 0) >= 3) st.box = 1;
                    if (!st.attempts) st.box = r === 'pavag' ? 1 : 0;
                }
            });
            const nS = AK.skills.filter(sk => res[sk.skillId] === 'saker').length;
            a.boost = nS >= 10;
            save.coins += 50;
            addXP(40);
            persistSave();
            addFluid(100);
            refreshFluidHud();
            akHud();
            screen = null;
            document.getElementById('scr-bar').style.width = '100%';
            document.getElementById('scr-sub').textContent = 'Klart!';
            const nG = AK.skills.length - nS;
            document.getElementById('scr-body').innerHTML = `
                <div class="text-center space-y-3">
                    <div class="text-6xl">🕸️✨</div>
                    <p class="font-comic text-3xl text-amber-300 comic-shadow">SPINDELSINNET ÄR INSTÄLLT!</p>
                    <p class="text-white font-bold">+50 🪙 · full nätvätska · spelet är nu anpassat efter dig.</p>
                    <p class="text-sm text-slate-300">${nS} områden sitter redan! ${nG ? `${nG} områden tränar vi lite extra – de dyker upp i spelet och i 🎓 Akademin.` : 'Starkt jobbat!'}</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-left">${AK.skills.map(sk => `<div class="bg-slate-900/80 rounded-xl px-3 py-1.5 text-xs flex items-center justify-between gap-2 border border-white/10"><span class="text-slate-200">${sk.ikon} ${escHtml(sk.name)}</span><span class="font-black ${res[sk.skillId] === 'saker' ? 'text-emerald-300' : res[sk.skillId] === 'pavag' ? 'text-amber-300' : 'text-red-300'}">${'⭐'.repeat(res[sk.skillId] === 'saker' ? 3 : res[sk.skillId] === 'pavag' ? 2 : 1)}</span></div>`).join('')}</div>
                    <div class="flex flex-wrap justify-center gap-2 pt-1">
                        <button id="scr-play" class="btn-game px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-600 text-white font-black border border-white/50">🕷️ Till spelet</button>
                        <button id="scr-ak" class="btn-game px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black border border-white/30">🎓 Öppna Akademin</button>
                    </div>
                </div>`;
            document.getElementById('scr-play').onclick = () => closeNonBlockingModals();
            document.getElementById('scr-ak').onclick = () => openAkademi();
        }
        function akAutoScreen() {
            const a = akState();
            if (a.skip || !AK.skills.length || window.__noScreen) return;
            if (a.history.length && !a.screen && !a.redo) return;
            setTimeout(() => { if (!appState.modalOpen) openScreening(); }, 1300);
        }

        // ---------------- Lärarvy, rapport, klassöversikt ----------------
        const akFmt = (iso) => { const d = new Date(iso); return isNaN(d) ? '–' : d.toLocaleDateString('sv-SE'); };
        function akChip(s) { return `<span class="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-black ${AK_CHIP[s || 'none']}">${s ? AK_TEACH[s] : '–'}</span>`; }
        function akRenderTeacher() {
            const body = document.getElementById('teacher-ak-body');
            if (!body) return;
            const a = akState(), hist = a.history.slice(-3), last = a.history[a.history.length - 1];
            const acc = akAccuracy(), off = akOffset();
            const nS = last ? AK.skills.filter(sk => last.res[sk.skillId] === 'saker').length : 0;
            const status = a.screen ? `<b class="text-amber-300">Pågår</b> – område ${a.screen.i + 1} av ${AK.skills.length}.`
                : last ? `Senast gjord <b class="text-white">${akFmt(last.date)}</b>: ${nS}/${AK.skills.length} områden säkra.${a.boost ? ' Startnivån i distrikten är höjd (≥ 10 säkra).' : ''}${a.redo ? ' <b class="text-amber-300">Ny screening väntar.</b>' : ''}`
                : (a.skip ? 'Screeningen är <b>avstängd</b> för den här eleven.' : 'Inte gjord ännu. Startar automatiskt nästa gång eleven trycker Spela.');
            const rows = AK.skills.map(sk => {
                const st = save.skillStats[sk.skillId] || {};
                return `<tr class="border-t border-white/5"><td class="py-1 pr-3 text-slate-200 whitespace-nowrap">${sk.ikon} ${escHtml(sk.name)}</td>${hist.map(h => `<td class="pr-2">${akChip(h.res[sk.skillId])}</td>`).join('')}<td class="pr-2">${akChip(akStatus(sk.skillId))}</td><td class="text-slate-400 whitespace-nowrap">${st.correct || 0}/${st.attempts || 0}</td></tr>`;
            }).join('');
            const routes = a.routes.slice(-5).reverse().map(r => `<li>${akFmt(r.ts)}: körde fast på <b class="text-white">${escHtml(r.from)}</b> → grundträning i <b class="text-indigo-200">${escHtml(r.to)}</b></li>`).join('');
            const misses = last ? (last.log || []).filter(l => !l.ok).slice(0, 8).map(l => `<li><b class="text-white">${escHtml((akById(l.id) || {}).name || l.id)}</b> (nivå ${l.niva}): svarade <b class="text-red-300">${escHtml(l.ans)}</b>, rätt <b class="text-emerald-300">${escHtml(l.facit)}</b></li>`).join('') : '';
            body.innerHTML = `
                <p class="text-slate-300">${status}</p>
                <p class="text-slate-300">Träffsäkerhet senaste ${a.flow.recent.length} uppgifterna: <b class="text-white">${acc == null ? '–' : Math.round(acc * 100) + ' %'}</b> · Nivåstyrning: <b class="${off < 0 ? 'text-amber-300' : off > 0 ? 'text-cyan-300' : 'text-emerald-300'}">${off < 0 ? 'lättare (under 60 %)' : off > 0 ? 'svårare (över 92 %)' : 'normal'}</b> <span class="text-slate-500">· mål 75–85 %</span></p>
                <div class="overflow-x-auto"><table class="text-xs w-full"><thead class="text-left text-[11px] text-slate-400"><tr><th class="pr-3">Område (åk 1–3)</th>${hist.map(h => `<th class="pr-2">${akFmt(h.date)}</th>`).join('')}<th class="pr-2">Nu</th><th>Akademi rätt</th></tr></thead><tbody>${rows}</tbody></table></div>
                <p class="text-[11px] text-slate-400">Säker = rätt på nivå 2 och 3. På väg = rätt på nivå 1 eller 2. Lucka = fel även på nivå 1. "Nu" uppdateras när eleven tränar (säker = 4 rätt i rad utan ledtråd). Luckor blandas in i generatorn tills de sitter.</p>
                ${misses ? `<div><div class="font-bold text-red-300 text-xs mb-1">Fel i senaste screeningen</div><ul class="list-disc pl-5 text-xs text-slate-300 space-y-0.5">${misses}</ul></div>` : ''}
                ${routes ? `<div><div class="font-bold text-indigo-300 text-xs mb-1">Förkunskapslänkar (senaste)</div><ul class="list-disc pl-5 text-xs text-slate-300 space-y-0.5">${routes}</ul></div>` : ''}`;
            const card = document.createElement('div');
            card.className = 'bg-slate-900/80 rounded-2xl p-3 border border-white/10';
            card.innerHTML = `<div class="text-[11px] text-slate-400 font-bold uppercase">Grundluckor</div><div class="text-2xl font-black text-indigo-300 mt-0.5">${akOpenGaps().length} / ${AK.skills.length}</div><div class="text-[11px] text-slate-400">${last ? 'screening ' + akFmt(last.date) : 'ingen screening ännu'}</div>`;
            document.getElementById('teacher-summary-cards').appendChild(card);
            const sk = document.getElementById('btn-ak-skip');
            sk.textContent = a.skip ? '▶️ Slå på screening' : '⏭️ Hoppa över screening';
        }
        function akReportLines(lines) {
            const a = akState(), last = a.history[a.history.length - 1];
            lines.push('--- BAS-SCREENING: GRUNDER FRÅN LÅGSTADIET ---');
            if (!last) lines.push(a.screen ? 'Screeningen pågår.' : 'Ingen screening gjord ännu.');
            else {
                lines.push(`Senaste screening: ${akFmt(last.date)}${a.history.length > 1 ? ` (tidigare: ${a.history.slice(0, -1).map(h => akFmt(h.date)).join(', ')})` : ''}`);
                AK.skills.forEach(sk => {
                    const first = a.history[0].res[sk.skillId];
                    lines.push(`• ${sk.name}: ${AK_TEACH[last.res[sk.skillId]] || '–'}${a.history.length > 1 ? ` (första: ${AK_TEACH[first] || '–'})` : ''} · nu: ${AK_TEACH[akStatus(sk.skillId)] || '–'}`);
                });
            }
            const acc = akAccuracy();
            lines.push(`Träffsäkerhet senaste uppgifterna: ${acc == null ? '–' : Math.round(acc * 100) + ' %'} (mål 75–85 %). Öppna grundluckor: ${akOpenGaps().map(id => akById(id).name).join(', ') || 'inga'}.`);
            lines.push('');
        }
        function akSlim(sv) {
            const a = akOf(sv), last = a.history[a.history.length - 1];
            const now = {};
            AK.skills.forEach(sk => { now[sk.skillId] = akStatusIn(sv, sk.skillId); });
            return { date: last ? last.date : null, res: last ? last.res : null, now };
        }
        function akClassRows(c) {
            return AK.skills.map(sk => {
                const names = { lucka: [], pavag: [], saker: [] };
                c.students.forEach(st => { const s = st.ak && st.ak.now ? st.ak.now[sk.skillId] : null; if (s) names[s].push(st.name); });
                return { sk, names };
            }).sort((x, y) => (y.names.lucka.length * 2 + y.names.pavag.length) - (x.names.lucka.length * 2 + x.names.pavag.length));
        }
        function akClassHtml(c) {
            if (!c.students.some(st => st.ak && st.ak.date)) return '';
            const rows = akClassRows(c).map(r => `<div class="bg-slate-950/60 rounded-xl p-2.5 border border-white/5"><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-bold text-white">${r.sk.ikon} ${escHtml(r.sk.name)}</span><span class="text-xs"><span class="text-red-300">Lucka ${r.names.lucka.length}</span> · <span class="text-amber-300">På väg ${r.names.pavag.length}</span> · <span class="text-emerald-300">Säker ${r.names.saker.length}</span></span></div>${r.names.lucka.length ? `<div class="text-xs text-red-200 mt-0.5">Lucka: ${r.names.lucka.map(escHtml).join(', ')}</div>` : ''}</div>`).join('');
            return `<section><h3 class="font-bold text-white mb-1">Grunder från lågstadiet (screening + Akademin, läget nu)</h3><div class="space-y-1.5">${rows}</div></section>`;
        }
        function akClassPrint(c) {
            if (!c.students.some(st => st.ak && st.ak.date)) return '';
            return `<h2 style="font-size:16px;margin-top:18px">Grunder från lågstadiet (läget nu)</h2><ol>${akClassRows(c).map(r => `<li><b>${escHtml(r.sk.name)}</b>: ${r.names.lucka.length} lucka, ${r.names.pavag.length} på väg, ${r.names.saker.length} säkra${r.names.lucka.length ? ' – lucka: ' + r.names.lucka.map(escHtml).join(', ') : ''}</li>`).join('')}</ol>`;
        }
        document.getElementById('btn-open-akademi').addEventListener('click', (e) => { e.stopPropagation(); openAkademi(); });
        document.getElementById('btn-close-akademi').addEventListener('click', closeNonBlockingModals);
        document.getElementById('btn-close-screen').addEventListener('click', () => { closeNonBlockingModals(); if (akState().screen) showToast('⏸️ Testet är pausat och sparat. Fortsätt i 🎓 Akademin.', 'bg-slate-700/95'); });
        document.getElementById('btn-scr-read').addEventListener('click', () => { if (screen) speech.say(screen.task.prompt); });
        document.getElementById('btn-ak-newscreen').addEventListener('click', () => {
            const a = akState(); a.redo = true; a.screen = null; a.skip = false; persistSave();
            showToast('📋 Ny screening startar nästa gång eleven trycker Spela (eller i 🎓 Akademin).', 'bg-indigo-700/95');
            renderTeacherDashboard();
        });
        document.getElementById('btn-ak-skip').addEventListener('click', () => {
            const a = akState(); a.skip = !a.skip; persistSave(); renderTeacherDashboard();
        });
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyU' && appState.started && !appState.modalOpen) { e.preventDefault(); openAkademi(); }
        });

        // =====================================================================
        // KURSPLANEN: täckning per punkt i lärarvyn, rapporten och klassöversikten
        // =====================================================================
        const KP_ALL = window.SPIDER_KURSPLANER || {};
        function kpCurrent() { return KP_ALL[save.kursplan] ? save.kursplan : 'lgr22'; }
        function kpApply() { if (window.SPIDER_APPLY_KURSPLAN) window.SPIDER_APPLY_KURSPLAN(kpCurrent()); }
        function kpCounts(statsOf, skills) {
            const c = [0, 0, 0, 0];
            skills.forEach(id => { c[skillStatusOf(statsOf(id))]++; });
            return c;
        }
        function kpBar(c, n) {
            const w = (k) => (n ? (c[k] / n * 100).toFixed(1) : 0) + '%';
            return `<div class="flex h-2.5 rounded-full overflow-hidden bg-slate-800 w-full"><div class="bg-emerald-500" style="width:${w(3)}"></div><div class="bg-amber-400" style="width:${w(2)}"></div><div class="bg-red-500" style="width:${w(1)}"></div></div>`;
        }
        function kpRenderTeacher() {
            const body = document.getElementById('teacher-kp-body');
            if (!body) return;
            const kp = KP_ALL[kpCurrent()];
            if (!kp) { body.innerHTML = ''; return; }
            const sel = document.getElementById('teacher-kp-select');
            sel.innerHTML = Object.values(KP_ALL).map(k => `<option value="${k.id}" ${k.id === kp.id ? 'selected' : ''}>${escHtml(k.name)}</option>`).join('');
            const statsOf = (id) => save.skillStats[id];
            body.innerHTML = kp.areas.map(a => `<div class="mb-2"><div class="font-bold text-cyan-200 text-xs uppercase tracking-wide mb-1">${escHtml(a.name)}</div>${a.points.map(p => {
                const c = kpCounts(statsOf, p.skills), n = p.skills.length;
                return `<div class="grid grid-cols-[1fr_auto] gap-x-3 items-center py-0.5"><div class="text-slate-200 text-xs"><b class="text-slate-400">${p.id}</b> ${escHtml(p.text)}</div><div class="text-[11px] text-slate-400 whitespace-nowrap">🟢 ${c[3]} · 🟡 ${c[2]} · 🔴 ${c[1]} / ${n}</div><div class="col-span-2">${kpBar(c, n)}</div></div>`;
            }).join('')}</div>`).join('');
        }
        function kpReportLines(lines) {
            const kp = KP_ALL[kpCurrent()];
            if (!kp) return;
            lines.push(`--- TÄCKNING MOT KURSPLANEN: ${kp.name} ---`);
            kp.areas.forEach(a => a.points.forEach(p => {
                const c = kpCounts((id) => save.skillStats[id], p.skills);
                lines.push(`• ${p.id} ${p.text}: behärskar ${c[3]}, på gång ${c[2]}, behöver stöd ${c[1]}, ej tränad ${c[0]} (av ${p.skills.length})`);
            }));
            lines.push('');
        }
        function kpClassHtml(c) {
            const kp = KP_ALL[kpCurrent()];
            if (!kp || !c.students.length) return '';
            const rows = kp.areas.map(a => a.points.map(p => {
                const tot = [0, 0, 0, 0];
                c.students.forEach(st => { const k = kpCounts((id) => (st.skillStats || {})[id], p.skills); for (let i = 0; i < 4; i++) tot[i] += k[i]; });
                const n = p.skills.length * c.students.length;
                return `<div class="py-0.5"><div class="flex justify-between gap-2 text-xs"><span class="text-slate-200"><b class="text-slate-400">${p.id}</b> ${escHtml(p.text)}</span><span class="text-slate-400 whitespace-nowrap">${n ? Math.round(tot[3] / n * 100) : 0} % behärskat</span></div>${kpBar(tot, n)}</div>`;
            }).join('')).join('');
            return `<section><h3 class="font-bold text-white mb-1">Kursplanen: ${escHtml(kp.name)} (hela klassen)</h3><div class="space-y-0.5">${rows}</div></section>`;
        }
        document.getElementById('teacher-kp-select').addEventListener('change', (e) => {
            save.kursplan = e.target.value; persistSave(); kpApply(); renderTeacherDashboard();
        });
        kpApply();

        // =====================================================================
        // RESONEMANG I ALLA DISTRIKT: "Vem har rätt?" och "Hitta felet"
        // Byggs automatiskt av uppgiftens kända missuppfattningar (rules). Ungefär var femte uppgift
        // på nivå 2–3 blir en resonemangsuppgift (högst 2 per pass).
        // =====================================================================
        const RS_NAMES = ['Miles', 'Gwen', 'Ned', 'MJ', 'Kamala', 'Peter'];
        let rsSession = 0;
        const rsPick = (a) => a[Math.floor(Math.random() * a.length)];
        const rsShuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
        function rsFmt(v, unit) {
            let s = typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',').replace(/^-/, '−') : String(v);
            if (/^-?\d{5,}$/.test(s)) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
            return unit ? s + ' ' + unit : s;
        }
        const rsKey = (t) => String(t).toLowerCase().replace(/[\d,.−-]+/g, '#').replace(/\s+/g, ' ').trim();
        function rsDistractors(skill, task, rightText) {
            const seen = new Set([rsKey(rightText)]), out = [];
            const addFrom = (rules) => (rules || []).forEach(r => { const k = rsKey(r[1]); if (r[1] && !seen.has(k)) { seen.add(k); out.push(r[1]); } });
            // Bara uppgiftens egna fel: de ger olika felaktiga svar och betyder därför olika saker.
            // (Fel från andra uppgifter kan vara samma misstag med andra ord – det förvirrar eleven.)
            addFrom(task.rules);
            // Uttalanden utan siffror först – de passar alltid
            return out.sort((a, b) => (/\d/.test(a) ? 1 : 0) - (/\d/.test(b) ? 1 : 0)).slice(0, 3);
        }
        function rsMaybe(task, item) {
            if (!task || !item || !item.skill || item.grund || task.interactive) return task;
            if (mathMode === 'akademi' || mathMode === 'refill' || mathMode === 'veckans') return task;
            const hasRules = Array.isArray(task.rules) && task.rules.length;
            if (!hasRules && !rsFallbackRule(task)) return task;
            if (!window.__rsForce) {
                if (window.__rsOff) return task;
                if ((task.niva || 1) < 2 || rsSession >= 2 || Math.random() > 0.22) return task;
            }
            const rule = hasRules ? rsPick(task.rules) : rsFallbackRule(task);
            if (!rule) return task;
            const isChoice = task.inputType === 'choice';
            const right = isChoice ? task.correctAnswer : rsFmt(task.correctAnswer, task.unit);
            const wrong = isChoice ? rule[0] : rsFmt(rule[0], task.unit);
            if (wrong === right) return task;
            const free = RS_NAMES.filter(n => !String(task.prompt).includes(n));
            const [wn, rn] = rsShuffle(free.length >= 2 ? free : RS_NAMES).slice(0, 2);
            const base = String(task.prompt).trim();
            let kind = !isChoice && hasRules && Math.random() < 0.5 ? 'fel' : 'vem';
            let dis = [];
            if (kind === 'fel') { dis = rsDistractors(item.skill, task, rule[1]); if (dis.length < 2) kind = 'vem'; }
            const t = Object.assign({}, task);
            t.reason = kind;
            t.inputType = 'choice';
            t.unit = '';
            t.rules = [];
            if (kind === 'vem') {
                const order = rsShuffle([[wn, wrong], [rn, right]]);
                t.prompt = `${base}\n${order[0][0]} ${isChoice ? 'valde' : 'fick'} ${order[0][1]}. ${order[1][0]} ${isChoice ? 'valde' : 'fick'} ${order[1][1]}. Vem har rätt?`;
                t.choices = [order[0][0], order[1][0], 'Båda', 'Ingen av dem'];
                t.correctAnswer = rn;
                const map = { [wn]: `Kolla ${wn}s svar: ${rule[1]}`, 'Båda': 'Svaren är olika – båda kan inte ha rätt. Räkna själv!', 'Ingen av dem': 'Räkna själv – ett av svaren stämmer.' };
                t.detectMisconception = (u) => (u && u !== rn ? (map[u] || null) : null);
                t.hints = ['Lös uppgiften själv först. Jämför sedan med deras svar.', (task.hints || [])[1] || 'Gör ett steg i taget.', `Rätt svar är ${right}, alltså har ${rn} rätt. ${wn}: ${rule[1]}`];
            } else {
                const opts = rsShuffle([rule[1]].concat(dis));
                t.prompt = `${base}\n${wn} fick svaret ${wrong}. Det är fel. Vilket misstag gjorde ${wn}?`;
                t.choices = opts;
                t.correctAnswer = rule[1];
                t.detectMisconception = (u) => (u && u !== rule[1] ? `Räkna själv och jämför med ${wrong}. Vad måste ${wn} ha gjort för att få just det svaret?` : null);
                t.hints = [`Räkna rätt svar själv först (det är inte ${wrong}).`, `Rätt svar är ${right}. Hur kan man få ${wrong} i stället?`, `${wn}s misstag: ${rule[1]}`];
            }
            rsSession++;
            return t;
        }
        // Uppgifter utan kända missuppfattningar: ett rimligt men fel svar att granska
        function rsFallbackRule(task) {
            if (task.inputType === 'choice') {
                const others = (task.choices || []).filter(c => c !== task.correctAnswer);
                return others.length ? [rsPick(others), 'Det svaret stämmer inte – kontrollera med uppgiften.'] : null;
            }
            if (task.inputType !== 'number') return null;
            const c = Number(String(task.correctAnswer).replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-'));
            if (!isFinite(c)) return null;
            const dec = (String(task.correctAnswer).split(/[.,]/)[1] || '').length;
            const st = dec ? Math.pow(10, -dec) : (Math.abs(c) >= 100 ? 10 : 1);
            const cand = [c + st, c - st, c * 10, c + 10 * st].filter(v => v !== c && (c < 0 || v >= 0) && !(task.unit === '%' && v > 100)).map(v => Math.round(v * 1e6) / 1e6);
            return cand.length ? [rsPick(cand), 'Räknade fel någonstans – räkna om steg för steg.'] : null;
        }
        function rsOnAttempt(task, isCorrect, attemptNo) {
            if (!task || !task.reason || attemptNo) return;
            if (!save.reasonStats || typeof save.reasonStats !== 'object') save.reasonStats = { attempts: 0, correct: 0, vem: [0, 0], fel: [0, 0] };
            const r = save.reasonStats;
            r.attempts++; if (isCorrect) r.correct++;
            r[task.reason] = r[task.reason] || [0, 0]; r[task.reason][0]++; if (isCorrect) r[task.reason][1]++;
        }
        function rsTeacherCard() {
            const r = save.reasonStats || { attempts: 0, correct: 0 };
            const card = document.createElement('div');
            card.className = 'bg-slate-900/80 rounded-2xl p-3 border border-white/10';
            card.innerHTML = `<div class="text-[11px] text-slate-400 font-bold uppercase">Resonemang</div><div class="text-2xl font-black text-fuchsia-300 mt-0.5">${r.attempts ? Math.round(r.correct / r.attempts * 100) + ' %' : '–'}</div><div class="text-[11px] text-slate-400">rätt på första försöket (${r.correct}/${r.attempts})</div>`;
            document.getElementById('teacher-summary-cards').appendChild(card);
        }
        function rsReportLines(lines) {
            const r = save.reasonStats || { attempts: 0, correct: 0 };
            lines.push(`Resonemang ("Vem har rätt?" och "Hitta felet"): ${r.correct}/${r.attempts} rätt på första försöket.`);
            lines.push('');
        }

        // =====================================================================
        // INTERAKTIVA MODELLER: eleven svarar genom att dra/klicka/måla i modellen
        // =====================================================================
        function ivMount(vis) {
            const input = document.getElementById('math-answer-input');
            input.classList.remove('hidden');
            if (!currentTask || !currentTask.interactive || !window.SPIDER_IV) return;
            input.classList.add('hidden');
            input.value = '';
            document.getElementById('btn-math-negate').classList.add('hidden');
            document.getElementById('math-unit-label').classList.add('hidden');
            const wrap = document.createElement('div');
            wrap.className = 'w-full flex flex-col items-center gap-2';
            if (vis.innerHTML.trim()) { const old = document.createElement('div'); old.className = 'w-full'; old.innerHTML = vis.innerHTML; wrap.appendChild(old); }
            vis.innerHTML = '';
            vis.appendChild(wrap);
            vis.classList.remove('hidden');
            const holder = document.createElement('div');
            holder.className = 'w-full max-w-lg';
            wrap.appendChild(holder);
            window.SPIDER_IV.mount(holder, currentTask.interactive, (v) => { if (!questionLocked) input.value = v; });
        }

        // =====================================================================
        // BOSSMEKANIKER: varje distrikts boss har en egen sköld-mekanik kopplad till distriktets matte.
        // Finalen i Oscorp Tower har tre faser med tre olika mekaniker.
        // =====================================================================
        const BOSS_MECH = {
            level1: { t: '🌉 TALLINJEBRON', intro: 'Neonroboten står på tallinjebron! Hoppa till rätt plats på bron – varje rätt hopp laddar nätbomben.', ids: ['tal_negativa', 'tal_tallinje_gradering'], iv: true },
            d2_midtown: { t: '🧮 UPPSTÄLLNINGEN', intro: 'Taxametern räknar baklänges! Ställ upp och räkna – varje rätt summa blir ett nätskott.', ids: ['as_skriftlig_add', 'as_skriftlig_sub'] },
            d3_chinatown: { t: '🧱 SKÖLDEN RUTA FÖR RUTA', intro: 'Lyktdrakens sköld är ett rutnät! Måla rätt antal rutor för att bryta den bit för bit.', ids: ['md_tabeller'], iv: true },
            level3: { t: '⚖️ BALANSVÅGEN', intro: 'Labbklonen gömmer sig bakom en våg! Balansera vågen – när den väger jämnt öppnas ett attackfönster.', ids: ['alg_eq_balance', 'alg_tvasteg', 'alg_prova'] },
            d5_brooklyn: { t: '🍕 DELA SKÖLDEN', intro: 'Brotrollets sköld är rund som en pizza! Färga exakt rätt bråkdel så spricker den.', ids: ['br_del_helhet'], iv: true },
            level2: { t: '🔦 RIKTA LASERN', intro: 'Tornhackaren blockerar allt utom en laser! Ställ in exakt rätt vinkel med gradskivan.', ids: ['geo_gradskiva'], iv: true },
            d7_hamnen: { t: '🧯 FYLL TANKARNA', intro: 'Hamnkraken sprutar eld! Fyll vattentankarna med exakt rätt volym för att släcka den.', ids: ['mt_volym'], iv: true },
            level4: { t: '🎯 FÖRUTSÄG LANDNINGEN', intro: 'Tryckpress-golemen hoppar runt! Räkna ut chansen – då vet du var den landar.', ids: ['prob_forvantat', 'prob_jamfora', 'prob_simulera'] },
            d9_wallstreet: { t: '💸 RABATTAMMUNITION', intro: 'Börshajen säljer nätpatroner på rea! Räkna rätt på rabatterna – varje rätt svar ger extra nätvätska.', ids: ['pct_rabatt_okning', 'pct_erbjudande'], ammo: true },
            d10_queens: { t: '🟦 BYGG PLATTFORMEN', intro: 'Glob-golemen står på en ö! Bygg en plattform med exakt rätt area för att nå fram.', ids: ['geo_rutor'], iv: true },
            level5: { t: '🧭 KOORDINATJAKTEN', intro: 'Karusellkraken snurrar runt i nöjesparken! Sätt ut rätt punkt i koordinatsystemet för att hitta den.', ids: ['rel_coordinates'], iv: true },
            level6: { final: true, phases: [
                { t: '🌉 FINAL FAS 1 – TALLINJEN', intro: 'Doctor Octopus! Fas 1: hoppa till rätt plats på tallinjen.', ids: ['tal_negativa', 'dec_tiondelar'], iv: true },
                { t: '🔦 FINAL FAS 2 – LASER OCH KARTA', intro: 'Fas 2: rikta lasern och hitta koordinaterna!', ids: ['geo_gradskiva', 'rel_coordinates'], iv: true },
                { t: '🧠 FINAL FAS 3 – PROBLEMLÖSNING', intro: 'Sista fasen! Lös Doc Ocks problem – det är bara du som kan rädda Spider-Man!', ids: ['ps_flersteg', 'ps_gissa_prova', 'ps_rimlighet'] }
            ] }
        };
        function bossMechFor(lvl, shieldIdx) {
            const M = BOSS_MECH[lvl && lvl.id];
            if (!M) return null;
            return M.final ? M.phases[Math.min(shieldIdx, M.phases.length - 1)] : M;
        }
        function bossMechItems(lvl, shieldIdx) {
            const M = bossMechFor(lvl, shieldIdx);
            if (!M) return null;
            const all = getAllLevelsSorted().flatMap(l => (l.skills || []).map(sk => ({ l, sk })));
            const found = M.ids.map(id => all.find(x => x.sk.skillId === id)).filter(Boolean);
            if (!found.length) return null;
            return [0, 1, 2].map(k => {
                const f = found[k % found.length], ivGen = M.iv && window.SPIDER_IV_TASKS && window.SPIDER_IV_TASKS[f.sk.skillId];
                const skill = ivGen ? Object.assign({}, f.sk, { generate: (o) => ivGen(o) }) : f.sk;
                return { level: f.l, skill, mech: true };
            });
        }
        function bossMechIntro() {
            const F = bossFight; if (!F) return;
            const M = bossMechFor(F.lvl, F.shieldsDone); if (!M) return;
            document.getElementById('math-mode-badge').textContent = M.t;
            const fb = document.getElementById('math-feedback-box');
            fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-red-950/70 border-red-400/70 text-red-100';
            fb.innerHTML = `${F.B.emoji} ${escHtml(M.intro)}`;
            fb.classList.remove('hidden');
        }
        function bossMechAmmo() {
            const F = bossFight; if (!F) return;
            const M = bossMechFor(F.lvl, F.shieldsDone);
            if (M && M.ammo) addFluid(8);
        }

        // =====================================================================
        // SIDOUPPDRAG MED INVÅNARE · VECKANS UTMANING · GENOMGÅNGSLÄGE FÖR PROJEKTORN
        // =====================================================================
        const exShuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
        const todayStr = () => new Date().toISOString().slice(0, 10);

        // ---------------- Sidouppdrag: invånare på torget behöver hjälp ----------------
        const NPC_PEOPLE = [
            { name: 'Fru Chen', emoji: '👵', color: 0xdb2777, line: 'Jag ska handla till hela släkten och har blivit alldeles snurrig av alla siffror. Kan du hjälpa mig?' },
            { name: 'Kiosk-Kalle', emoji: '🧔', color: 0x16a34a, line: 'Kunderna står i kö och min miniräknare har gått sönder! Snälla, räkna åt mig!' },
            { name: 'Bagaren Bea', emoji: '👩‍🍳', color: 0xf59e0b, line: 'Mina recept och beställningar har blandats ihop. Kan du reda ut det?' },
            { name: 'Taxi-Tony', emoji: '🚕', color: 0xeab308, line: 'Jag måste veta om jag hinner till alla kunder. Hjälper du mig att räkna?' },
            { name: 'Brevbäraren Bo', emoji: '📮', color: 0x2563eb, line: 'Paketen ska delas ut rättvist, men jag får det inte att gå ihop. Hjälp!' },
            { name: 'Glass-Gio', emoji: '🍦', color: 0x06b6d4, line: 'Värmen gör att alla vill ha glass – och jag hinner inte räkna. Vill du hjälpa till?' }
        ];
        const NPC_SPOTS = [{ x: -18, z: 22 }, { x: -24, z: -9 }];
        const NPC_RE = /text|ps_|vardag|rimlig|recept|erbjudande|rabatt|vaxel|tidtabell|jamforpris|uppskatta|fart|risk|money|pengar|overslag|egen_fraga|tidsskillnad|del_antal|forvantat/;
        let npcList = [], npcActive = null;
        function npcDoneToday(id) { const d = save.npcDone; return !!(d && d.date === todayStr() && (d.ids || []).includes(id)); }
        function buildNpcs(level) {
            npcList = [];
            if (!window.THREE) return;
            const seed = String(level.id).split('').reduce((s, c) => s + c.charCodeAt(0), 0);
            NPC_SPOTS.forEach((spot, i) => {
                const P = NPC_PEOPLE[(seed + i * 3) % NPC_PEOPLE.length], id = `npc_${level.id}_${i}`;
                const g = new THREE.Group(); g.position.set(spot.x, 0, spot.z);
                const skin = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
                const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.3), new THREE.MeshStandardMaterial({ color: 0x1f2937 })); legs.position.y = 0.45;
                const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.9, 10), new THREE.MeshStandardMaterial({ color: P.color, roughness: 0.6 })); body.position.y = 1.35;
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skin); head.position.y = 2.05;
                const bubble = textSprite('❗ BEHÖVER HJÄLP', '#fde047'); bubble.scale.set(3.6, 0.7, 1); bubble.position.y = 2.95;
                const nameTag = textSprite(`${P.emoji} ${P.name}`, '#e2e8f0'); nameTag.scale.set(3.2, 0.6, 1); nameTag.position.y = 2.5;
                g.add(legs, body, head, bubble, nameTag);
                districtGroup.add(g);
                const npc = { id, P, g, bubble, level };
                npcList.push(npc);
                interactables.push({ type: 'npc', id, pos: new THREE.Vector3(spot.x, 0, spot.z), radarColor: '#22c55e', label: `💬 ${P.name} behöver hjälp (F)`, onUse: () => startSideQuest(npc) });
            });
            updateNpcs(true);
        }
        let npcT = 0;
        function updateNpcs(force) {
            npcT += 0.016;
            npcList.forEach((n, i) => {
                const done = npcDoneToday(n.id);
                if (force || n.wasDone !== done) {
                    n.wasDone = done;
                    n.g.remove(n.bubble);
                    n.bubble = textSprite(done ? '✔ TACK!' : '❗ BEHÖVER HJÄLP', done ? '#86efac' : '#fde047'); n.bubble.scale.set(done ? 2.2 : 3.6, 0.7, 1); n.bubble.position.y = 2.95;
                    n.g.add(n.bubble);
                }
                n.bubble.position.y = 2.95 + Math.sin(npcT * 3 + i) * 0.12;
                n.g.rotation.y = Math.atan2(player.pos.x - n.g.position.x, player.pos.z - n.g.position.z);
            });
        }
        function startSideQuest(npc) {
            if (appState.modalOpen) return;
            const lvl = npc.level || activeLevel;
            const pool = (lvl.skills || []).filter(s => NPC_RE.test(s.skillId));
            const skills = exShuffle(pool.length >= 2 ? pool : (lvl.skills || [])).slice(0, 2);
            if (!skills.length) return;
            closeNonBlockingModals();
            npcActive = npc;
            mathMode = 'side';
            mathQueue = skills.map(sk => ({ level: lvl, skill: sk }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = `💬 ${npc.P.name.toUpperCase()}`;
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
            const fb = document.getElementById('math-feedback-box');
            fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-emerald-950/70 border-emerald-400/70 text-emerald-100';
            fb.innerHTML = `${npc.P.emoji} <b>${escHtml(npc.P.name)}:</b> "${escHtml(npc.P.line)}"`;
            fb.classList.remove('hidden');
        }
        function finishSideQuest() {
            appState.modalOpen = false;
            const npc = npcActive; npcActive = null;
            if (!npc) return;
            const first = !npcDoneToday(npc.id);
            if (!save.npcDone || save.npcDone.date !== todayStr()) save.npcDone = { date: todayStr(), ids: [] };
            if (first) { save.npcDone.ids.push(npc.id); save.coins += 12; addXP(25); }
            save.sideQuests = (save.sideQuests || 0) + 1;
            persistSave(); refreshMetaHud(); audio.playSuccess();
            showToast(`${npc.P.emoji} ${npc.P.name}: "Tack, du är en riktig hjälte!"${first ? ' +12 🪙' : ''}`, 'bg-emerald-700/95');
        }

        // ---------------- Veckans utmaning ----------------
        const WEEK_POOL = ['ps_flersteg', 'ps_gissa_prova', 'ps_monster', 'ps_tabell', 'ps_rita_bild', 'alg_tal_n', 'alg_figurmonster', 'rel_recept', 'pct_erbjudande', 'geo_sammansatt', 'comb_systematisk', 'prob_forvantat', 'alg_ekv_text', 'md_text', 'as_textuppgifter', 'mt_tidtabell', 'alg_tvasteg', 'rel_fart'];
        const WEEK_ICONS = ['🏆', '🥇', '💎', '🌟', '🚀', '🧠', '🦸', '👑'];
        function isoWeek(d) {
            const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
            const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
            const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
            return { year: t.getUTCFullYear(), week: Math.ceil(((t - y0) / 86400000 + 1) / 7) };
        }
        const weekKey = () => { const w = isoWeek(window.__weekDate ? new Date(window.__weekDate) : new Date()); return `${w.year}-v${w.week}`; };
        function seeded(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
        function withSeed(seed, fn) { const R = Math.random; Math.random = seeded(seed); try { return fn(); } finally { Math.random = R; } }
        function weekSeed() { return weekKey().split('').reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); }
        function weekSkills() {
            const all = getAllLevelsSorted().flatMap(l => (l.skills || []).map(sk => ({ l, sk }))).filter(x => WEEK_POOL.includes(x.sk.skillId));
            return withSeed(weekSeed(), () => exShuffle(all).slice(0, 3));
        }
        function weekDone() { return (save.weeklyCards || []).some(c => c.week === weekKey()); }
        function openWeekly() {
            closeNonBlockingModals();
            appState.modalOpen = true;
            const cards = save.weeklyCards || [];
            const list = weekSkills();
            document.getElementById('wk-body').innerHTML = `
                <p class="text-sm text-slate-200">Varje vecka kommer <b>tre kluriga uppgifter</b> – samma för alla i klassen, så ni kan prata om dem efteråt. Klarar du alla tre får du <b>veckans sällsynta kort</b> och <b>+40 🪙</b>.</p>
                <div class="bg-slate-900/80 rounded-2xl p-3 border border-amber-400/40"><div class="text-xs text-amber-300 font-bold uppercase">Vecka ${escHtml(weekKey().split('-v')[1])}</div>
                <ul class="text-sm text-slate-200 mt-1 space-y-0.5">${list.map(x => `<li>🧩 ${escHtml(x.sk.name)} <span class="text-slate-500 text-xs">(${escHtml(x.l.districtName)})</span></li>`).join('')}</ul></div>
                ${weekDone() ? '<p class="text-emerald-300 font-bold">✔ Klar den här veckan! Du kan spela igen för att öva, men kortet får du bara en gång.</p>' : ''}
                <button id="wk-go" class="btn-game w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-red-600 text-white font-comic text-2xl border-2 border-white/60">${weekDone() ? 'ÖVA IGEN ▶' : 'ANTA UTMANINGEN ▶'}</button>
                <div><div class="text-xs text-slate-400 font-bold uppercase mb-1">Dina sällsynta kort (${cards.length})</div>
                <div class="flex flex-wrap gap-2">${cards.length ? cards.map(c => `<div class="px-3 py-2 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 text-xs font-black border-2 border-white/60 shadow-lg">${c.icon} ${escHtml(c.title)}</div>`).join('') : '<span class="text-xs text-slate-500">Inga än – klara veckans utmaning!</span>'}</div></div>`;
            document.getElementById('wk-go').onclick = () => startWeekly();
            document.getElementById('modal-weekly').classList.remove('hidden');
        }
        function startWeekly() {
            const list = weekSkills(), seed = weekSeed();
            if (!list.length) return;
            closeNonBlockingModals();
            mathMode = 'veckans';
            mathQueue = list.map((x, k) => ({ level: x.l, skill: Object.assign({}, x.sk, { generate: () => withSeed(seed + 101 * (k + 1), () => x.sk.generate({ niva: 3, noInteractive: true, allowRepeat: true })) }) }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🏆 VECKANS UTMANING';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }
        function finishWeekly() {
            appState.modalOpen = false;
            if (!weekDone()) {
                const n = (save.weeklyCards || []).length;
                save.weeklyCards = (save.weeklyCards || []).concat([{ week: weekKey(), title: `Veckans mästare v.${weekKey().split('-v')[1]}`, icon: WEEK_ICONS[n % WEEK_ICONS.length] }]);
                save.coins += 40; addXP(60);
                showToast('🏆 Veckans utmaning klarad! Du fick ett sällsynt kort och +40 🪙!', 'bg-amber-600/95');
            } else showToast('🏆 Bra övat! Kortet har du redan den här veckan.', 'bg-amber-600/95');
            persistSave(); refreshMetaHud(); audio.playSuccess();
            setTimeout(() => { if (!appState.modalOpen) openWeekly(); }, 500);
        }

        // ---------------- Genomgångsläge för projektorn ----------------
        let gmTask = null, gmHint = 0;
        function gmLevels() { return getAllLevelsSorted(); }
        function openGenomgang() {
            const ls = gmLevels();
            const selL = document.getElementById('gm-level');
            selL.innerHTML = ls.map((l, i) => `<option value="${i}">${i + 1}. ${escHtml(l.districtName)}</option>`).join('');
            const idx = Math.max(0, ls.indexOf(activeLevel)); selL.value = String(idx);
            gmFillSkills();
            document.getElementById('modal-genomgang').classList.remove('hidden');
            appState.modalOpen = true;
            gmLesson();
        }
        function gmFillSkills() {
            const l = gmLevels()[Number(document.getElementById('gm-level').value) || 0];
            document.getElementById('gm-skill').innerHTML = (l.skills || []).map((s, i) => `<option value="${i}">${escHtml(s.name)}</option>`).join('');
        }
        function gmSkill() { const l = gmLevels()[Number(document.getElementById('gm-level').value) || 0]; return { l, sk: (l.skills || [])[Number(document.getElementById('gm-skill').value) || 0] }; }
        function gmLesson() {
            const { sk } = gmSkill(); if (!sk) return;
            gmTask = null;
            document.getElementById('gm-stage').innerHTML = `<div class="text-cyan-300 font-black text-2xl mb-3">📖 ${escHtml(sk.name)}</div><div class="text-xl text-slate-100 leading-relaxed space-y-3">${sk.handbookHtml || ''}</div><div class="mt-4 text-base">${begreppForSkillHtml(sk.skillId)}</div>`;
        }
        function gmNew() {
            const { sk } = gmSkill(); if (!sk) return;
            const niva = Number(document.getElementById('gm-niva').value) || 1;
            gmTask = sk.generate({ niva, noInteractive: !document.getElementById('gm-iv').checked });
            gmHint = 0;
            const st = document.getElementById('gm-stage');
            st.innerHTML = `<div class="text-3xl sm:text-4xl font-bold text-white font-math leading-snug" style="white-space:pre-line">${escHtml(gmTask.prompt)}</div>
                ${gmTask.visualHtml ? `<div class="gm-vis mt-4 bg-slate-900/70 rounded-2xl p-4">${gmTask.visualHtml}</div>` : ''}
                ${gmTask.choices ? `<div class="mt-4 grid grid-cols-2 gap-3">${gmTask.choices.map(c => `<div class="px-4 py-3 rounded-2xl bg-slate-800 border border-white/20 text-2xl font-bold text-white">${escHtml(c)}</div>`).join('')}</div>` : ''}
                <div id="gm-iv-holder" class="mt-4 max-w-2xl mx-auto"></div>
                <div id="gm-extra" class="mt-4 space-y-3"></div>`;
            if (gmTask.interactive && window.SPIDER_IV) window.SPIDER_IV.mount(document.getElementById('gm-iv-holder'), Object.assign({}, gmTask.interactive, { showValue: true }), () => {});
        }
        function gmAdd(html) { const ex = document.getElementById('gm-extra'); if (ex) ex.insertAdjacentHTML('beforeend', html); }
        function gmModel() { if (!gmTask) gmNew(); if (gmTask.modelStep) gmAdd(`<div class="gm-vis bg-slate-900/70 rounded-2xl p-4"><div class="text-indigo-300 font-bold mb-1">🧱 Modell</div>${gmTask.modelStep}</div>`); else gmAdd('<div class="text-slate-400 text-xl">Den här uppgiften har ingen extra modell – använd bilden ovan.</div>'); }
        function gmNextHint() { if (!gmTask) gmNew(); const h = (gmTask.hints || [])[gmHint]; if (h) { gmAdd(`<div class="text-2xl text-amber-200">💡 ${escHtml(h)}</div>`); gmHint++; } }
        function gmAnswer() { if (!gmTask) gmNew(); gmAdd(`<div class="text-4xl font-black text-emerald-300 font-math">✅ ${escHtml(gmTask.correctAnswer)}${gmTask.unit ? ' ' + escHtml(gmTask.unit) : ''}</div>`); }
        document.getElementById('btn-open-genomgang').addEventListener('click', () => { document.getElementById('modal-teacher').classList.add('hidden'); openGenomgang(); });
        document.getElementById('gm-level').addEventListener('change', () => { gmFillSkills(); gmLesson(); });
        document.getElementById('gm-skill').addEventListener('change', gmLesson);
        document.getElementById('gm-lesson').addEventListener('click', gmLesson);
        document.getElementById('gm-new').addEventListener('click', gmNew);
        document.getElementById('gm-model').addEventListener('click', gmModel);
        document.getElementById('gm-hint').addEventListener('click', gmNextHint);
        document.getElementById('gm-answer').addEventListener('click', gmAnswer);
        document.getElementById('gm-close').addEventListener('click', () => { document.getElementById('modal-genomgang').classList.add('hidden'); appState.modalOpen = false; });
        document.getElementById('btn-open-weekly').addEventListener('click', (e) => { e.stopPropagation(); openWeekly(); });
        document.getElementById('btn-close-weekly').addEventListener('click', closeNonBlockingModals);

        function lixOf(t) {
            const clean = String(t).replace(/<[^>]+>/g, ' ');
            const words = clean.match(/[A-Za-zÅÄÖåäöÉé]+/g) || [];
            const sentences = Math.max(1, (clean.match(/[.!?:]+(\s|$)/g) || []).length);
            return words.length ? words.length / sentences + 100 * words.filter(w => w.length > 6).length / words.length : 0;
        }
        // =====================================================================
        // VÄGVISNING: ett tydligt mål i taget, pil mot målet, ljuspelare i staden och blinkande minikarta
        // Ordning i varje distrikt: ledtrådar → generatorn (matte) → biljakten → labbet → bossen → nästa distrikt
        // =====================================================================
        let guide = { t: 0, target: null, text: '', step: 0, steps: 5, pillar: null, ring: null, last: '' };
        let bossBeacon = null;
        function guideBuildPillar() {
            if (guide.pillar || !window.THREE) return;
            const mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
            guide.pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 70, 16, 1, true), mat);
            guide.ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 32), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
            guide.ring.rotation.x = Math.PI / 2;
            scene.add(guide.pillar, guide.ring);
        }
        function buildBossBeacon(level) {
            bossBeacon = null;
            if (!window.THREE) return;
            const g = new THREE.Group(); g.position.set(BOSS_CENTER.x, 0, BOSS_CENTER.z);
            const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.2, 32), new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0x7f1d1d, roughness: 0.5 })); pad.position.y = 0.1;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.2, 8, 40), new THREE.MeshBasicMaterial({ color: 0xef4444 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
            const B = bossFor(level);
            const sign = textSprite(`${B.emoji} BOSSEN VÄNTAR`, '#fca5a5'); sign.scale.set(5.5, 0.95, 1); sign.position.y = 3.2;
            g.add(pad, ring, sign); g.visible = false;
            districtGroup.add(g);
            bossBeacon = { g, ring, level, obj: { type: 'boss', id: 'boss_' + level.id, pos: new THREE.Vector3(BOSS_CENTER.x, 0, BOSS_CENTER.z), radarColor: '#ef4444', label: `${B.emoji} BOSSFIGHT: ${B.name} (F)`, onUse: () => startBossFight(level) }, added: false };
        }
        function guideTargets() {
            const T = guideTargets0();
            if (T && !T.total) T.total = 3 + (interactables.some(o => o.id === 'radio') ? 1 : 0) + (interactables.some(o => o.id === 'm_entry') ? 1 : 0) + (m2Obj ? 1 : 0);
            return T;
        }
        function guideTargets0() {
            const lvl = activeLevel; if (!lvl) return null;
            const clues = interactables.filter(o => o.type === 'clue');
            const left = clues.filter(o => !save.collectedClues.includes(o.id));
            const gen = interactables.find(o => o.type === 'generator');
            const radio = interactables.find(o => o.id === 'radio');
            const mEntry = interactables.find(o => o.id === 'm_entry');
            const done = save.completedLevels.includes(lvl.id);
            const near = (arr) => arr.slice().sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0];
            if (m2) { const tot = 3 + (radio ? 1 : 0) + (mEntry ? 1 : 0) + 1; return { step: tot - 1, total: tot, obj: m2.target ? { pos: m2.target } : null, text: m2.hud, icon: m2.def.icon }; }
            if (left.length) return { step: 1, obj: near(left), text: `Skanna Peters ledtrådar (${clues.length - left.length}/${clues.length})`, icon: '🔍' };
            if (!done && gen) { const cr = skillsCracked(lvl); return { step: 2, obj: gen, text: cr.done ? `Hacka generatorn igen – ${cr.done} av ${cr.total} koder knäckta` : 'Hacka generatorn med matte – då öppnas vägen till bossen', icon: '⚡' }; }
            let n = 2; const total = 3 + (radio ? 1 : 0) + (mEntry ? 1 : 0) + (m2Obj ? 1 : 0);
            if (radio) { n++; if (!save.chasesDone.includes(lvl.id)) return { step: n, total, obj: radio, text: 'Gå till polisradion och stoppa Doc Ocks skåpbil', icon: '📻' }; }
            if (mEntry) { n++; if (!save.missionsDone.includes(lvl.id)) return { step: n, total, obj: mEntry, text: 'Smyg in i Doc Ocks hemliga labb', icon: '🕳️' }; }
            if (m2Obj) { n++; if (!m2Done(lvl.id)) return { step: n, total, obj: m2Obj, text: `${m2Def.name}: gå in i den orange ringen`, icon: m2Def.icon }; }
            n++;
            if (!save.bossesBeaten.includes(lvl.id) && bossBeacon) return { step: n, total, obj: bossBeacon.obj, text: `Besegra ${bossFor(lvl).name}!${(save.bossRetry || {})[lvl.id] ? ' (lös 5 uppgifter för en ny chans)' : ''}`, icon: bossFor(lvl).emoji };
            const levels = getAllLevelsSorted(), next = levels[levels.indexOf(lvl) + 1];
            return { step: 99, obj: null, text: next ? `Distriktet är räddat! Öppna kartan (M) och åk till ${next.districtName}` : 'Hela New York är räddat! Du är en riktig hjälte!', icon: '🗺️' };
        }
        function guideArrow(p) {
            const dx = p.x - player.pos.x, dz = p.z - player.pos.z;
            const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
            const a = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
            return ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
        }
        function updateGuide(dt) {
            guide.t += dt;
            const lvl = activeLevel;
            // Bossens plats syns när generatorn är hackad
            if (bossBeacon) {
                const show = save.completedLevels.includes(lvl.id) && !bossFight;
                bossBeacon.g.visible = show;
                if (show && !bossBeacon.added) { interactables.push(bossBeacon.obj); bossBeacon.added = true; }
                if (!show && bossBeacon.added) { interactables = interactables.filter(o => o !== bossBeacon.obj); bossBeacon.added = false; }
                if (show) bossBeacon.ring.scale.setScalar(1 + Math.sin(guide.t * 4) * 0.06);
            }
            const el = document.getElementById('hud-goal');
            if (!el) return;
            if (bossFight || mission && mission.inside || !appState.started) { el.classList.add('hidden'); if (guide.pillar) guide.pillar.visible = guide.ring.visible = false; return; }
            const T = guideTargets();
            guide.target = T && T.obj ? T.obj.pos : null;
            guideBuildPillar();
            if (guide.pillar) {
                const vis = !!guide.target;
                guide.pillar.visible = guide.ring.visible = vis;
                if (vis) {
                    guide.pillar.position.set(guide.target.x, 35, guide.target.z);
                    guide.pillar.material.opacity = 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(guide.t * 4));
                    guide.ring.position.set(guide.target.x, 0.3, guide.target.z);
                    guide.ring.scale.setScalar(1 + 0.25 * (0.5 + 0.5 * Math.sin(guide.t * 4)));
                }
            }
            if (!T) { el.classList.add('hidden'); return; }
            const dist = guide.target ? Math.round(Math.hypot(guide.target.x - player.pos.x, guide.target.z - player.pos.z)) : 0;
            const html = `<div class="text-[10px] font-black uppercase tracking-widest text-amber-300">🎯 Uppdrag ${Math.min(T.step, T.total || 5)} av ${T.total || 5}</div><div class="text-sm sm:text-base font-bold text-white leading-tight">${T.icon} ${escHtml(T.text)}</div>${guide.target ? `<div class="text-xs font-bold text-amber-200 mt-0.5">${guideArrow(guide.target)} ${dist} m – följ det gula ljuset</div>` : ''}`;
            if (html !== guide.last) { el.innerHTML = html; guide.last = html; }
            el.classList.remove('hidden');
        }
        // Blinkande ring runt målet på minikartan
        function guideRadar(ctx, cx, cy, scale) {
            if (!guide.target || bossFight) return;
            const dx = (guide.target.x - player.pos.x) * scale, dz = (guide.target.z - player.pos.z) * scale, d = Math.hypot(dx, dz), maxR = cx - 9;
            const rx = cx + (d > maxR ? dx / d * maxR : dx), ry = cy + (d > maxR ? dz / d * maxR : dz);
            const p = 0.5 + 0.5 * Math.sin(performance.now() / 160);
            ctx.strokeStyle = `rgba(253,224,71,${0.5 + 0.5 * p})`; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(rx, ry, 6 + 4 * p, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
        }
        // Klara uppdrag blir gröna på kartan
        function guideColors() {
            const lvl = activeLevel; if (!lvl) return;
            interactables.forEach(o => {
                if (o.id === 'radio') { o.radarColor = save.chasesDone.includes(lvl.id) ? '#10b981' : '#3b82f6'; if (save.chasesDone.includes(lvl.id)) o.label = '📻 POLISRADIO ✔ klar – kör igen för skojs skull (F)'; }
                if (o.id === 'm_entry') o.radarColor = save.missionsDone.includes(lvl.id) ? '#10b981' : '#a855f7';
                if (o.id === 'm2') { const ok = m2Done(lvl.id); o.radarColor = ok ? '#10b981' : '#f97316'; if (ok && m2Def) o.label = `${m2Def.icon} ${m2Def.name} ✔ klar – kör igen för skojs skull (F)`; }
                if (o.type === 'npc') o.radarColor = npcDoneToday(o.id) ? '#10b981' : '#22c55e';
            });
        }

        // =====================================================================
        // SPELTID I STÄLLET FÖR NÄTVÄTSKA: varje rätt löst uppgift ger speltid (standard 1 min).
        // Obegränsat med skott. Timern står still under bossfighter.
        // MINI-LEKTION: efter tre fel på samma uppgift spelas en animerad genomgång upp.
        // =====================================================================
        const PT_MAX = 30 * 60, PT_START = 3 * 60;
        let ptWarned = false, ptSaveT = 0, ptJust = 0, ptLastHud = '';
        const ptFmt = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
        function ptPerTask() { const v = Number((save.settings || {}).minPerTask); return (isFinite(v) && v > 0 ? v : 1) * 60; }
        function ptInit() { if (typeof save.playSec !== 'number' || !isFinite(save.playSec)) save.playSec = PT_START; }
        function ptAdd() { ptInit(); const add = ptPerTask(); save.playSec = Math.min(PT_MAX, save.playSec + add); ptJust += add; ptHud(); }
        function ptHud() {
            ptInit();
            const s = save.playSec, txt = `⏱️ Speltid ${ptFmt(s)}`;
            const a = document.getElementById('hud-fluid'), b = document.getElementById('hud-fluid-bar'), btn = document.getElementById('btn-refill');
            if (txt === ptLastHud) return;
            ptLastHud = txt;
            if (a) { a.textContent = txt; a.className = s <= 30 ? 'text-red-300 font-black animate-pulse text-sm' : s <= 60 ? 'text-amber-300 font-black text-sm' : 'text-cyan-200 font-black text-sm'; }
            if (b) { b.style.width = Math.min(100, s / 600 * 100) + '%'; b.className = 'h-full rounded-full transition-all duration-300 ' + (s <= 60 ? 'bg-gradient-to-r from-red-500 to-amber-400' : 'bg-gradient-to-r from-cyan-400 to-emerald-400'); }
            if (btn) { btn.textContent = '➕ MER TID (L)'; btn.classList.toggle('animate-bounce', s <= 30); btn.title = 'Lös uppgifter – varje rätt svar ger mer speltid'; }
        }
        function ptTick(dt) {
            ptInit();
            if (!window.__keepFluid) save.webFluid = 100;
            if (bossFight || window.__ptOff) { ptHud(); return; }
            save.playSec = Math.max(0, save.playSec - dt);
            ptSaveT += dt; if (ptSaveT > 10) { ptSaveT = 0; persistSave(); }
            if (save.playSec > 60) ptWarned = false;
            else if (!ptWarned && save.playSec > 0) { ptWarned = true; showToast('⏱️ 1 minut speltid kvar!', 'bg-amber-600/95'); }
            if (save.playSec <= 0) ptTimeout();
            ptHud();
        }
        function ptTimeout() {
            if (appState.modalOpen || chase && chase.state === 'stopped') return;
            persistSave();
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('pt-per').textContent = ptPerTask() >= 60 ? `${ptPerTask() / 60} min` : `${ptPerTask()} sekunder`;
            document.getElementById('modal-timeout').classList.remove('hidden');
        }
        function ptAfterEval() {
            if (!ptJust) return;
            const fb = document.getElementById('math-feedback-box');
            fb.innerHTML += `<div class="mt-1 text-cyan-200">⏱️ +${ptFmt(ptJust)} speltid (du har ${ptFmt(save.playSec)})</div>`;
            ptJust = 0;
        }

        // ---------------- Mini-lektion ----------------
        let lsTask = null, lsItems = [], lsIdx = 0, lsTimer = null;
        function lsMaybe() {
            if (questionLocked || !currentTask || currentAttemptNo < 3 || lsTask === currentTask) return;
            showLesson(currentTask, currentSkillItem);
        }
        function showLesson(task, item) {
            lsTask = task;
            save.lessons = save.lessons || {};
            save.lessons[item.skill.skillId] = (save.lessons[item.skill.skillId] || 0) + 1;
            persistSave();
            const ans = `${task.correctAnswer}${task.unit ? ' ' + task.unit : ''}`;
            lsItems = [];
            (task.hints || []).slice(0, 2).forEach(h => lsItems.push({ kind: 'hint', text: h }));
            (task.steps || []).forEach(st => lsItems.push({ kind: 'step', text: `${st.label} ${st.answer}` }));
            lsItems.push({ kind: 'answer', text: `Svaret är ${ans}` });
            const model = task.modelStep || task.visualHtml || '';
            document.getElementById('ls-title').textContent = item.skill.name;
            document.getElementById('ls-prompt').textContent = task.prompt;
            document.getElementById('ls-model').innerHTML = model ? `<div class="ls-model-inner">${model}</div>` : '';
            document.getElementById('ls-model').classList.toggle('hidden', !model);
            document.getElementById('ls-steps').innerHTML = '';
            document.getElementById('ls-done').disabled = true;
            document.getElementById('ls-done').classList.add('opacity-50');
            document.getElementById('modal-lesson').classList.remove('hidden');
            lsAnimateModel();
            lsIdx = 0; clearInterval(lsTimer);
            setTimeout(lsNext, 900);
            lsTimer = setInterval(lsNext, 2600);
        }
        function lsAnimateModel() {
            const box = document.querySelector('#ls-model .ls-model-inner'); if (!box) return;
            let i = 0;
            box.querySelectorAll('svg > *, svg g > *').forEach(el => {
                if (el.tagName === 'defs' || el.tagName === 'g') return;
                el.classList.remove('ls-pop'); void el.getBoundingClientRect();
                el.style.animationDelay = (i++ * 70) + 'ms'; el.classList.add('ls-pop');
            });
            box.querySelectorAll(':scope > div > *:not(svg), :scope > *:not(svg)').forEach((el, k) => { el.style.animationDelay = (k * 200) + 'ms'; el.classList.add('ls-pop'); });
        }
        function lsNext() {
            if (lsIdx >= lsItems.length) { clearInterval(lsTimer); const d = document.getElementById('ls-done'); d.disabled = false; d.classList.remove('opacity-50'); return; }
            const it = lsItems[lsIdx++];
            const col = it.kind === 'answer' ? 'bg-emerald-900/70 border-emerald-400 text-emerald-100 text-lg' : it.kind === 'step' ? 'bg-indigo-950/70 border-indigo-400/60 text-indigo-100' : 'bg-amber-950/60 border-amber-400/60 text-amber-100';
            document.getElementById('ls-steps').insertAdjacentHTML('beforeend', `<div class="ls-pop rounded-xl border p-2.5 font-bold font-math ${col}">${it.kind === 'answer' ? '✅' : it.kind === 'step' ? `${lsIdx - (lsItems.filter(x => x.kind === 'hint').length)}.` : '💡'} ${escHtml(it.text)}</div>`);
            const st = document.getElementById('ls-steps'); st.scrollTop = st.scrollHeight;
            if (save.settings && save.settings.lessonVoice !== false && typeof speech !== 'undefined' && speech.say) { try { speech.say(it.text); } catch (e) {} }
            if (lsIdx >= lsItems.length) { clearInterval(lsTimer); const d = document.getElementById('ls-done'); d.disabled = false; d.classList.remove('opacity-50'); }
        }
        function lsReplay() { if (lsTask) { document.getElementById('ls-steps').innerHTML = ''; lsIdx = 0; clearInterval(lsTimer); lsAnimateModel(); setTimeout(lsNext, 600); lsTimer = setInterval(lsNext, 2600); } }
        function lsClose() {
            clearInterval(lsTimer);
            try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
            document.getElementById('modal-lesson').classList.add('hidden');
            // En liknande uppgift med nya tal, lite enklare
            akState().flow.ease = Math.max(akState().flow.ease || 0, 1);
            mathQueue = mathQueue.filter(x => x !== currentSkillItem);
            mathQueue.unshift(currentSkillItem);
            loadNextMathQuestion();
            const fb = document.getElementById('math-feedback-box');
            fb.className = 'rounded-2xl p-3 text-xs sm:text-sm font-semibold border bg-indigo-950/70 border-indigo-400/70 text-indigo-100';
            fb.innerHTML = '🎬 Nu provar du en liknande uppgift med nya tal. Gör som i lektionen!';
            fb.classList.remove('hidden');
        }
        document.getElementById('ls-next').addEventListener('click', () => { clearInterval(lsTimer); lsNext(); if (lsIdx < lsItems.length) lsTimer = setInterval(lsNext, 2600); });
        document.getElementById('ls-replay').addEventListener('click', lsReplay);
        document.getElementById('ls-done').addEventListener('click', lsClose);
        document.getElementById('pt-go').addEventListener('click', () => { document.getElementById('modal-timeout').classList.add('hidden'); appState.modalOpen = false; startRefillSession(); });
        document.getElementById('teacher-pt-select').addEventListener('change', (e) => { save.settings = save.settings || {}; save.settings.minPerTask = Number(e.target.value); persistSave(); showToast('⏱️ Speltid per rätt uppgift ändrad.', 'bg-cyan-700/95'); });
        function ptTeacherInit() { const s = document.getElementById('teacher-pt-select'); if (s) s.value = String((save.settings || {}).minPerTask || 1); }
        function lsReportLines(lines) {
            const L = save.lessons || {}, ids = Object.keys(L).sort((a, b) => L[b] - L[a]);
            lines.push(`Mini-lektioner efter tre fel på samma uppgift: ${ids.length ? ids.slice(0, 8).map(id => { const sk = getAllLevelsSorted().flatMap(l => l.skills).concat(AK.skills).find(s => s.skillId === id); return `${sk ? sk.name : id} (${L[id]})`; }).join(', ') : 'inga'}.`);
            lines.push('');
        }

        // =====================================================================
        // BOSSFIGHT SOM REN ACTION: HP för både boss och spelare, tre faser, svag punkt, man kan förlora.
        // Förlorar man krävs 5 lösta uppgifter för en ny chans.
        // =====================================================================
        const BOSS_PHP_BASE = 100;
        const bossPhpMax = () => BOSS_PHP_BASE + (gadgetOn('hjarta') ? 25 : 0);
        function bossExtra(dt) {
            const F = bossFight; if (!F) return;
            // Svag punkt efter chockvågen
            if (F.weakPending > 0) { F.weakPending -= dt; if (F.weakPending <= 0) { F.weakT = 3.5; refreshBossHud('⭐ SVAG PUNKT! Kärnan lyser – 3× skada, skjut NU!'); audio.playScan(); } }
            if (F.weakT > 0) { F.weakT -= dt; if (F.weakT <= 0) refreshBossHud('Undvik attackerna och vänta på nästa svaga punkt!'); }
            // Fas 2–3: röda nedslagszoner – spring ur cirkeln
            if (F.phase >= 2) {
                F.nextZone -= dt;
                if (F.nextZone <= 0) {
                    F.nextZone = (F.phase >= 3 ? 4.5 : 6.5) + Math.random() * 2;
                    const n = F.phase >= 3 ? 4 : 3;
                    for (let k = 0; k < n; k++) {
                        const a = Math.random() * Math.PI * 2, r = k === 0 ? 0.5 : 4 + Math.random() * 7;
                        const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
                        const m = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.25, depthWrite: false }));
                        m.rotation.x = -Math.PI / 2; m.position.set(x, 0.2, z); scene.add(m);
                        F.zones.push({ m, x, z, t: 1.4, boom: 0 });
                    }
                    refreshBossHud('🔴 Röda cirklar – spring ut ur dem!');
                }
            }
            for (let i = F.zones.length - 1; i >= 0; i--) {
                const Z = F.zones[i];
                if (Z.boom > 0) { Z.boom -= dt; Z.m.material.opacity = Math.max(0, Z.boom * 2); if (Z.boom <= 0) { scene.remove(Z.m); F.zones.splice(i, 1); } continue; }
                Z.t -= dt; Z.m.material.opacity = 0.25 + 0.5 * (1 - Z.t / 1.4) * (0.6 + 0.4 * Math.sin(F.t * 30));
                if (Z.t <= 0) {
                    Z.boom = 0.35; Z.m.material.color.setHex(0xfde047); Z.m.material.opacity = 0.8;
                    if (Math.hypot(player.pos.x - Z.x, player.pos.z - Z.z) < 3 && player.pos.y - player.eyeHeight < 2.5) bossHurtPlayer(20);
                }
            }
            // Hjärtan att plocka upp
            F.nextHeal -= dt;
            if (F.nextHeal <= 0 && F.php < bossPhpMax() && F.heals.length < 2) {
                F.nextHeal = 15 + Math.random() * 6;
                const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 8;
                const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
                m.position.set(BOSS_CENTER.x + Math.cos(a) * r, 1.2, BOSS_CENTER.z + (worldInfo && worldInfo.healOff != null ? worldInfo.healOff : 18) + Math.sin(a) * r * 0.6); scene.add(m);
                F.heals.push({ m });
            }
            for (let i = F.heals.length - 1; i >= 0; i--) {
                const h = F.heals[i]; h.m.rotation.y += dt * 3; h.m.position.y = 1.2 + Math.sin(F.t * 3 + i) * 0.25;
                if (Math.hypot(player.pos.x - h.m.position.x, player.pos.z - h.m.position.z) < 2) {
                    scene.remove(h.m); F.heals.splice(i, 1);
                    F.php = Math.min(bossPhpMax(), F.php + 25); audio.playSuccess(); refreshBossHud('💚 +25 HP!');
                }
            }
        }
        function bossClearFx(F) {
            F.orbs.forEach(o => scene.remove(o.m)); F.orbs = [];
            F.waves.forEach(w => scene.remove(w.m)); F.waves = [];
            (F.zones || []).forEach(z => scene.remove(z.m)); F.zones = [];
            (F.heals || []).forEach(h => scene.remove(h.m)); F.heals = [];
        }
        function bossLose() {
            const F = bossFight; if (!F) return;
            const lvl = F.lvl, B = F.B;
            bossClearFx(F);
            endBossFight();
            save.bossRetry = save.bossRetry || {}; save.bossRetry[lvl.id] = true;
            save.bossLosses = (save.bossLosses || 0) + 1;
            persistSave();
            audio.playError();
            openBossRetry(lvl, `💀 ${B.emoji} ${B.name} vann den här gången!`);
        }
        function openBossRetry(lvl, title) {
            closeNonBlockingModals();
            appState.modalOpen = true;
            const B = bossFor(lvl);
            document.getElementById('br-title').textContent = title || `${B.emoji} Ny chans mot ${B.name}`;
            document.getElementById('br-go').onclick = () => { document.getElementById('modal-bossretry').classList.add('hidden'); startBossRetrySession(lvl); };
            document.getElementById('modal-bossretry').classList.remove('hidden');
        }
        let bossRetryLvl = null;
        function startBossRetrySession(lvl) {
            const now = Date.now();
            const sk = (lvl.skills || []).slice().map(x => { const st = save.skillStats[x.skillId] || {}; return [((st.nextDue || 0) <= now ? 0 : 5) + (st.box || 0) + Math.random() * 3, x]; }).sort((a, b) => a[0] - b[0]).map(q => q[1]);
            if (!sk.length) { delete save.bossRetry[lvl.id]; startBossFight(lvl); return; }
            bossRetryLvl = lvl;
            mathMode = 'bossretry';
            mathQueue = [0, 1, 2, 3, 4].map(k => ({ level: lvl, skill: sk[k % sk.length] }));
            mathDone = 0;
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🔁 NY CHANS – 5 UPPGIFTER';
            document.getElementById('boss-bar').classList.add('hidden'); document.getElementById('boss-bar').classList.remove('flex');
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }
        function finishBossRetry() {
            appState.modalOpen = false;
            const lvl = bossRetryLvl || activeLevel; bossRetryLvl = null;
            if (save.bossRetry) delete save.bossRetry[lvl.id];
            persistSave();
            showToast('💪 Du har laddat om! Nu kör vi igen!', 'bg-emerald-600/95');
            setTimeout(() => startBossFight(lvl), 700);
        }

        // =====================================================================
        // DISTRIKTENS EGNA UPPDRAG (mission2) och BOSSARNAS EGNA ATTACKER
        // =====================================================================
        let m2 = null, m2Def = null, m2Obj = null;
        function m2Kill(o) { if (!o) return; scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose()); }); }
        const m2Done = (id) => (save.m2Done || []).includes(id);
        function buildMission2(level) {
            m2End(true); m2Def = (worldInfo && worldInfo.mission2) || null; m2Obj = null;
            if (!m2Def) return;
            const s = m2Def.start, g = new THREE.Group(); g.position.set(s.x, 0, s.z);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.2, 8, 36), new THREE.MeshBasicMaterial({ color: 0xf97316 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2;
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14, 8), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.35, depthWrite: false })); beam.position.y = 7;
            const sign = textSprite(`${m2Def.icon} ${m2Def.name.toUpperCase()}`, '#fdba74'); sign.scale.set(5.5, 0.95, 1); sign.position.y = 3.4;
            g.add(ring, beam, sign); districtGroup.add(g);
            m2Obj = { type: 'm2', id: 'm2', pos: new THREE.Vector3(s.x, 0, s.z), radarColor: '#f97316', label: `${m2Def.icon} UPPDRAG: ${m2Def.name} – gå in i ringen eller tryck F`, onUse: startMission2 };
            interactables.push(m2Obj);
        }
        function m2Add(o) { scene.add(o); m2.objs.push(o); return o; }
        function startMission2() {
            if (m2 || bossFight || chase || mission || !m2Def) return;
            m2 = { def: m2Def, t: m2Def.time || 0, objs: [], hud: '', target: null };
            M2_KINDS[m2Def.kind].start(m2);
            audio.playScan();
            showToast(`${m2Def.icon} ${m2Def.name}: ${m2Def.intro}`, 'bg-orange-700/95');
        }
        let m2Cool = 0;
        function updateMission2(dt) {
            if (m2) { M2_KINDS[m2.def.kind].update(m2, dt); return; }
            m2Cool -= dt;
            if (m2Obj && m2Def && m2Cool <= 0 && !appState.modalOpen && !bossFight && !chase && !m2Done(activeLevel.id)
                && Math.hypot(player.pos.x - m2Obj.pos.x, player.pos.z - m2Obj.pos.z) < 2 && feetY() < 1.5) { const g = guideTargets(); if (g && g.obj === m2Obj) { m2Cool = 4; startMission2(); } }
        }
        function m2ShotHit(p) { return !!(m2 && M2_KINDS[m2.def.kind].shot && M2_KINDS[m2.def.kind].shot(m2, p)); }
        function m2End(silent) { interactables = interactables.filter(o => !o.m2tmp); if (!m2) return; m2Cool = 5; m2.objs.forEach(o => m2Kill(o)); m2 = null; }
        function m2Win() {
            const d = m2.def, lvl = activeLevel, first = !m2Done(lvl.id);
            m2End();
            if (first) { save.m2Done = (save.m2Done || []).concat([lvl.id]); save.coins += 25; addXP(40); }
            persistSave(); refreshMetaHud();
            audio.playVictory ? audio.playVictory() : audio.playSuccess();
            showToast(first ? `🏆 ${d.icon} ${d.name} klart! +25 🪙 +40 XP` : `🏆 ${d.name} klart igen – snyggt!`, 'bg-emerald-600/95');
        }
        function m2Fail(msg) {
            const d = m2.def; m2End();
            audio.playError();
            showToast(`${d.icon} ${msg} Gå till den orange ringen och försök igen!`, 'bg-red-700/95');
        }
        const feetY = () => player.pos.y - player.eyeHeight;
        const M2_KINDS = {
            // ---------- Takloppet: ringar uppe på taken, mot klockan ----------
            takrace: {
                start(m) {
                    m.idx = 0; m.rings = m.def.course.map((c, i) => {
                        const r = m2Add(new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.22, 8, 30), new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfacc15 : 0x64748b })));
                        r.position.set(c.x, c.y + 1.8, c.z); return r;
                    });
                },
                update(m, dt) {
                    m.t -= dt;
                    const c = m.def.course[m.idx], r = m.rings[m.idx];
                    r.rotation.y += dt * 2; r.scale.setScalar(1 + Math.sin(performance.now() / 150) * 0.08);
                    m.target = new THREE.Vector3(c.x, c.y, c.z);
                    if (Math.hypot(player.pos.x - c.x, player.pos.z - c.z) < 3.2 && Math.abs(feetY() - c.y) < 2.2) {
                        r.material.color.setHex(0x10b981); r.scale.setScalar(1); audio.playScan(); m.idx++;
                        if (m.idx >= m.def.course.length) { m2Win(); return; }
                        m.rings[m.idx].material.color.setHex(0xfacc15);
                        showToast(`🏙️ Ring ${m.idx}/${m.def.course.length}!`, 'bg-emerald-700/90');
                    }
                    m.hud = `🏙️ Takloppet · ring ${m.idx + 1} av ${m.def.course.length} · ⏱️ ${Math.ceil(m.t)} s`;
                    if (m.t <= 0) m2Fail('Tiden tog slut!');
                }
            },
            // ---------- Lyktjakten: skjut ner lyktdrönare som flyr ----------
            lyktor: {
                start(m) {
                    const spots = m.def.spots.slice().sort(() => Math.random() - 0.5).slice(0, m.def.n);
                    m.down = 0;
                    m.lan = spots.map((s, i) => {
                        const g = new THREE.Group();
                        const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff3b1f }));
                        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); top.position.y = 0.8;
                        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); eye.position.set(0, 0, 0.7);
                        g.add(body, top, eye); g.position.set(s.x, s.y, s.z); m2Add(g);
                        return { g, home: new THREE.Vector3(s.x, s.y, s.z), alive: true, ph: i };
                    });
                },
                update(m, dt) {
                    m.t -= dt;
                    const B = (worldInfo ? worldInfo.bound : 60) - 6;
                    let near = null, nd = 1e9;
                    m.lan.forEach(L => {
                        if (!L.alive) { if (L.pop > 0) { L.pop -= dt; L.g.scale.setScalar(1 + (0.4 - L.pop) * 6); if (L.pop <= 0) L.g.visible = false; } return; }
                        const p = L.g.position, dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
                        if (d < 10) { p.x += dx / d * 4.2 * dt; p.z += dz / d * 4.2 * dt; }
                        else p.lerp(L.home, Math.min(1, dt * 0.3));
                        p.x = Math.max(-B, Math.min(B, p.x)); p.z = Math.max(-B, Math.min(B, p.z));
                        p.y = L.home.y + Math.sin(performance.now() / 400 + L.ph) * 0.6;
                        L.g.lookAt(player.pos.x, p.y, player.pos.z);
                        if (d < nd) { nd = d; near = p; }
                    });
                    m.target = near ? near.clone() : null;
                    m.hud = `🏮 Lyktjakten · ${m.down} av ${m.lan.length} nedskjutna · ⏱️ ${Math.ceil(m.t)} s`;
                    if (m.t <= 0) m2Fail('Lyktorna kom undan!');
                },
                shot(m, p) {
                    for (const L of m.lan) if (L.alive && L.g.position.distanceTo(p) < 1.9) {
                        L.alive = false; L.pop = 0.4; m.down++; audio.playHit();
                        if (m.down >= m.lan.length) setTimeout(() => { if (m2 === m) m2Win(); }, 300);
                        return true;
                    }
                    return false;
                }
            },
            // ---------- Skydda Spindelträdet: vågor av robotbaggar ----------
            skydda: {
                start(m) { m.wave = 0; m.leaks = 0; m.bugs = []; m.toSpawn = m.def.waves[0]; m.spawnT = 2; m.pause = 0; },
                update(m, dt) {
                    const C = m.def.center;
                    if (m.pause > 0) { m.pause -= dt; if (m.pause <= 0) showToast(`🪲 Våg ${m.wave + 1} kommer!`, 'bg-red-700/90'); }
                    else if (m.toSpawn > 0) {
                        m.spawnT -= dt;
                        if (m.spawnT <= 0) {
                            m.spawnT = 1.3; m.toSpawn--;
                            const s = m.def.spawns[Math.floor(Math.random() * m.def.spawns.length)];
                            const g = new THREE.Group();
                            const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshStandardMaterial({ color: 0x14532d, metalness: 0.6, roughness: 0.3 })); body.scale.set(1, 0.6, 1.3);
                            const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0xef4444 })); e1.position.set(0.3, 0.25, 1.05);
                            const e2 = e1.clone(); e2.position.x = -0.3;
                            g.add(body, e1, e2); g.position.set(s[0] + (Math.random() - 0.5) * 6, 0.6, s[1] + (Math.random() - 0.5) * 6); m2Add(g);
                            m.bugs.push({ g, hp: 2, v: 3.2 + m.wave * 0.5 });
                        }
                    }
                    for (let i = m.bugs.length - 1; i >= 0; i--) {
                        const b = m.bugs[i], p = b.g.position, dx = C.x - p.x, dz = C.z - p.z, d = Math.hypot(dx, dz);
                        p.x += dx / d * b.v * dt; p.z += dz / d * b.v * dt; p.y = 0.6 + Math.abs(Math.sin(performance.now() / 90 + i)) * 0.15;
                        b.g.rotation.y = Math.atan2(dx, dz);
                        if (d < 3) { m2Kill(b.g); m.bugs.splice(i, 1); m.leaks++; audio.playError(); if (m.leaks >= 5) { m2Fail('Baggarna gnagde på trädet för många gånger!'); return; } }
                    }
                    if (!m.toSpawn && !m.bugs.length && m.pause <= 0) {
                        m.wave++;
                        if (m.wave >= m.def.waves.length) { m2Win(); return; }
                        m.toSpawn = m.def.waves[m.wave]; m.pause = 3; m.spawnT = 0.5;
                    }
                    const nb = m.bugs.slice().sort((a, b) => a.g.position.distanceTo(player.pos) - b.g.position.distanceTo(player.pos))[0];
                    m.target = nb ? nb.g.position.clone() : new THREE.Vector3(C.x, 0, C.z);
                    m.hud = `🌳 Våg ${Math.min(m.wave + 1, m.def.waves.length)} av ${m.def.waves.length} · baggar kvar ${m.bugs.length + m.toSpawn} · trädet tål ${5 - m.leaks} till`;
                },
                shot(m, p) {
                    for (let i = 0; i < m.bugs.length; i++) { const b = m.bugs[i]; if (b.g.position.distanceTo(p) < 1.7) { b.hp -= shotDmg || 1; audio.playHit(); if (b.hp <= 0) { m2Kill(b.g); m.bugs.splice(i, 1); } return true; } }
                    return false;
                }
            }
        };

        // ---------------- Bossarnas egna attacker ----------------
        const BOSS_STYLE = { level1: ['wave'], d2_midtown: ['charge'], d3_chinatown: ['sweep'], level3: ['minions'] };
        const bossHas = (k) => { const F = bossFight; if (F && F.lvl.id === 'level6') return k === 'tentacles' || (k === 'charge' && F.phase >= 2) || (k === 'rain' && F.phase >= 3); const st = F && BOSS_STYLE[F.lvl.id]; return st ? st.includes(k) : k === 'wave'; };
        function bossStyleExtra(dt) {
            const F = bossFight; if (!F || F.state === 'dying') return;
            const bp = F.g.position;
            // Laddning: bossen siktar och rusar rakt mot spelaren
            if (bossHas('charge')) {
                F.nextCharge = (F.nextCharge == null ? 4 : F.nextCharge) - dt;
                if (!F.ch && F.nextCharge <= 0) {
                    const from = new THREE.Vector3(bp.x, 2.2, bp.z), dir = new THREE.Vector3(player.pos.x - bp.x, 0, player.pos.z - bp.z); const L = Math.min(40, dir.length() + 8); dir.normalize();
                    const strip = new THREE.Mesh(new THREE.PlaneGeometry(3, L), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35, depthWrite: false }));
                    strip.rotation.x = -Math.PI / 2; strip.rotation.z = -Math.atan2(dir.x, dir.z) + Math.PI; strip.position.set(from.x + dir.x * L / 2, 0.15, from.z + dir.z * L / 2); scene.add(strip);
                    F.ch = { t: 0, from, dir, L, strip, stage: 'aim' };
                    refreshBossHud('🚕 Bossen siktar – spring åt sidan!');
                }
                if (F.ch) {
                    const c = F.ch; c.t += dt;
                    if (c.stage === 'aim') { bp.lerp(c.from, Math.min(1, dt * 4)); c.strip.material.opacity = 0.25 + 0.3 * Math.abs(Math.sin(c.t * 12)); if (c.t > 1.2) { c.stage = 'dash'; c.t = 0; } }
                    else if (c.stage === 'dash') {
                        const s = Math.min(c.L, c.t * 32); bp.set(c.from.x + c.dir.x * s, 2.2, c.from.z + c.dir.z * s);
                        if (Math.hypot(player.pos.x - bp.x, player.pos.z - bp.z) < 3 && feetY() < 3) bossHurtPlayer(28);
                        if (s >= c.L) { c.stage = 'tired'; c.t = 0; m2Kill(c.strip); F.weakPending = 0.2; }
                    } else if (c.stage === 'tired') { bp.y = 2.2; if (c.t > 3.7) { F.ch = null; F.nextCharge = (F.phase >= 3 ? 4 : 6) + Math.random() * 2; } }
                }
            }
            // Eldsvep: en eldstråle sveper runt bossen – hoppa över den
            if (bossHas('sweep')) {
                F.nextSweep = (F.nextSweep == null ? 5 : F.nextSweep) - dt;
                if (!F.sw && F.nextSweep <= 0) {
                    const beam = new THREE.Mesh(new THREE.BoxGeometry(30, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.85 }));
                    beam.geometry.translate(15, 0, 0); beam.visible = false; scene.add(beam);
                    F.sw = { t: 0, beam, a0: Math.atan2(player.pos.z - bp.z, player.pos.x - bp.x) + Math.PI * 0.8, dirS: Math.random() < 0.5 ? 1 : -1 };
                    refreshBossHud('🔥 Draken andas eld – HOPPA när strålen kommer!');
                }
                if (F.sw) {
                    const S = F.sw; S.t += dt;
                    bp.set(BOSS_CENTER.x, 3, BOSS_CENTER.z);
                    if (S.t > 1.0) {
                        S.beam.visible = true;
                        const a = S.a0 + S.dirS * (S.t - 1) / 3.2 * Math.PI * 2 * (F.phase >= 3 ? 1.3 : 1);
                        S.beam.position.set(bp.x, 0.9, bp.z); S.beam.rotation.y = -a;
                        const pa = Math.atan2(player.pos.z - bp.z, player.pos.x - bp.x), dd = Math.hypot(player.pos.x - bp.x, player.pos.z - bp.z);
                        let diff = Math.abs(((pa - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
                        if (dd < 30 && diff < 0.12 && feetY() < 1.4) bossHurtPlayer(22);
                    }
                    if (S.t > 4.2) { m2Kill(S.beam); F.sw = null; F.nextSweep = (F.phase >= 3 ? 5 : 7) + Math.random() * 2; F.weakPending = 0.2; }
                }
            }
            // Kloner: små labbkloner springer mot spelaren
            if (bossHas('minions')) {
                F.minions = F.minions || [];
                F.nextMin = (F.nextMin == null ? 4 : F.nextMin) - dt;
                if (F.nextMin <= 0 && !F.minions.length) {
                    const n = F.phase >= 3 ? 5 : F.phase >= 2 ? 4 : 3;
                    for (let i = 0; i < n; i++) {
                        const g = new THREE.Group();
                        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x14532d }));
                        b.position.y = 0.9; const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), new THREE.MeshBasicMaterial({ color: 0xef4444 })); e.position.set(0, 1.4, 0.4);
                        g.add(b, e); const a = i / n * Math.PI * 2; g.position.set(bp.x + Math.cos(a) * 3, 0, bp.z + Math.sin(a) * 3); scene.add(g);
                        F.minions.push({ g, v: 5 + Math.random() });
                    }
                    refreshBossHud('🧪 Små kloner! Skjut dem innan de når dig.');
                }
                for (let i = F.minions.length - 1; i >= 0; i--) {
                    const M = F.minions[i], p = M.g.position, dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz);
                    p.x += dx / d * M.v * dt; p.z += dz / d * M.v * dt; M.g.rotation.y = Math.atan2(dx, dz);
                    if (d < 1.4) { m2Kill(M.g); F.minions.splice(i, 1); bossHurtPlayer(12); if (!F.minions.length) { F.nextMin = 6; F.weakPending = 0.2; } }
                }
            }
        }
        function bossMinionHit(p) {
            const F = bossFight; if (!F || !F.minions) return false;
            for (let i = 0; i < F.minions.length; i++) if (F.minions[i].g.position.distanceTo(p) < 1.4 || new THREE.Vector3(F.minions[i].g.position.x, 0.9, F.minions[i].g.position.z).distanceTo(p) < 1.3) {
                m2Kill(F.minions[i].g); F.minions.splice(i, 1); audio.playHit();
                if (!F.minions.length) { F.nextMin = (F.phase >= 3 ? 4 : 6); F.weakPending = 0.2; }
                return true;
            }
            return false;
        }
        function bossStyleClear(F) {
            if (F.ch && F.ch.strip) m2Kill(F.ch.strip); F.ch = null;
            if (F.sw && F.sw.beam) m2Kill(F.sw.beam); F.sw = null;
            (F.minions || []).forEach(M => m2Kill(M.g)); F.minions = [];
        }
        // =====================================================================
        // SÄSONG 2: uppdragen fånga / stiger / lasta / smyg, bossattackerna slam / rain / tentacles / paperwall,
        // och vattenfaran (faller man av bron eller kajen börjar man om på säker mark)
        // =====================================================================
        const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
        const inRect = (r, x, z, pad) => x > r[0] + (pad || 0) && x < r[1] - (pad || 0) && z > r[2] + (pad || 0) && z < r[3] - (pad || 0);
        let hzLast = null;
        function updateHazards() {
            const w = worldInfo; if (!w || !w.safe || player.pos.x > 300) return;
            const x = player.pos.x, z = player.pos.z, f = feetY();
            if (w.safe.some(r => inRect(r, x, z))) { if (f < 0.6 && w.safe.some(r => inRect(r, x, z, 1.5))) hzLast = { x, z }; return; }
            if (f > 0.3) return;
            const p = hzLast || w.spawn;
            player.pos.set(p.x, player.eyeHeight + 0.1, p.z); player.vy = 0; if (player.mom) player.mom.set(0, 0, 0); if (player.hv) player.hv.set(0, 0, 0);
            audio.playError(); showToast(w.resetMsg || 'Hoppsan! Tillbaka på säker mark.', 'bg-sky-700/95');
        }
        function ring2(r, color, op) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.8, r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op || 0.7, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
        function disc(r, color, op) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op || 0.3, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
        function pathAt(pts, s) {
            const seg = []; let L = 0;
            for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, l, s0: L }); L += l; }
            s = ((s % L) + L) % L; const q = seg.find(g => s >= g.s0 && s <= g.s0 + g.l) || seg[seg.length - 1], f = (s - q.s0) / q.l;
            return { x: q.a[0] + (q.b[0] - q.a[0]) * f, z: q.a[1] + (q.b[1] - q.a[1]) * f, dx: (q.b[0] - q.a[0]) / q.l, dz: (q.b[1] - q.a[1]) / q.l };
        }
        Object.assign(M2_KINDS, {
            // ---------- Rädda lasten: spring in under fallande lådor ----------
            fanga: {
                start(m) { m.caught = 0; m.missed = 0; m.i = 0; m.next = 1.5; m.cur = null; },
                update(m, dt) {
                    const d = m.def;
                    if (!m.cur) {
                        m.next -= dt;
                        if (m.next <= 0 && m.i < d.n) {
                            let p = null;
                            for (let k = 0; k < 40 && !p; k++) { const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 12, x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r; if (d.safe.some(R => inRect(R, x, z, 2))) p = { x, z }; }
                            if (!p) p = { x: player.pos.x, z: player.pos.z };
                            const rg = m2Add(ring2(2.6, 0xfacc15, 0.9)); rg.position.set(p.x, 0.12, p.z);
                            const sh = m2Add(disc(2.6, 0xfacc15, 0.18)); sh.position.set(p.x, 0.1, p.z);
                            const cr = m2Add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })));
                            const chute = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })); chute.position.y = 3; cr.add(chute);
                            cr.position.set(p.x, 34, p.z);
                            m.cur = { p, rg, sh, cr, t: 0, T: Math.max(2.6, 4 - m.i * 0.12) }; m.i++;
                        }
                    } else {
                        const c = m.cur; c.t += dt; const f = Math.min(1, c.t / c.T);
                        c.cr.position.y = 34 * (1 - f) + 0.8 * f; c.cr.rotation.y += dt;
                        c.rg.scale.setScalar(1.4 - 0.4 * f); c.sh.material.opacity = 0.12 + 0.3 * f;
                        if (f >= 1) {
                            const ok = Math.hypot(player.pos.x - c.p.x, player.pos.z - c.p.z) < 2.8 && feetY() < 3;
                            [c.rg, c.sh, c.cr].forEach(o => m2Kill(o));
                            if (ok) { m.caught++; audio.playScan(); showToast(`📦 Fångad! ${m.caught}/${d.need}`, 'bg-emerald-700/90'); }
                            else { m.missed++; audio.playError(); showToast(`📦 Lådan föll i floden (${m.missed}/${d.n - d.need + 1})`, 'bg-red-700/90'); }
                            m.cur = null; m.next = 0.7;
                            if (m.caught >= d.need) { m2Win(); return; }
                            if (m.missed > d.n - d.need) { m2Fail('För många lådor föll i floden!'); return; }
                        }
                    }
                    m.target = m.cur ? v3(m.cur.p.x, 0, m.cur.p.z) : null;
                    m.hud = `📦 Fångade ${m.caught} av ${d.need} · tappade ${m.missed} (max ${d.n - d.need})`;
                }
            },
            // ---------- Klättra före slemmet ----------
            stiger: {
                start(m) {
                    m.y = 0; m.t = 0;
                    m.slime = m2Add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })));
                    m.slime.rotation.x = -Math.PI / 2; m.slime.position.y = -1;
                },
                update(m, dt) {
                    const d = m.def, f = feetY(); m.t += dt;
                    if (m.t > d.delay) m.y += d.rate * dt;
                    m.slime.position.y = Math.max(-1, m.y); m.slime.material.opacity = 0.45 + 0.1 * Math.sin(m.t * 3);
                    if (f >= d.roof.y - 0.4 && inRect(d.roof.rect, player.pos.x, player.pos.z)) { m2Win(); return; }
                    if (m.y > 0.05 && f < m.y - 0.15) { m2Fail('Slemmet nådde dina fötter!'); return; }
                    m.target = v3(0, d.roof.y, 0);
                    m.hud = m.t < d.delay ? `🧗 Slemmet börjar stiga om ${Math.ceil(d.delay - m.t)} s – spring till byggställningen!` : `🧗 Slemmet ${m.y.toFixed(1)} m · du ${f.toFixed(1)} m · taket ${d.roof.y} m`;
                }
            },
            // ---------- Lasta rätt: bär lådorna till piren med samma färg ----------
            lasta: {
                start(m) {
                    const d = m.def; m.t = d.time; m.done = 0; m.carry = null; m.warnT = 0;
                    m.zones = d.zones.map(z => { const pad = m2Add(disc(3.4, z.color, 0.5)); pad.position.set(z.x, 0.08, z.z); const rg = m2Add(ring2(3.6, z.color, 0.9)); rg.position.set(z.x, 0.1, z.z);
                        const beam = m2Add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 20, 8), new THREE.MeshBasicMaterial({ color: z.color, transparent: true, opacity: 0.35, depthWrite: false }))); beam.position.set(z.x, 10, z.z); return Object.assign({ rg }, z); });
                    const order = [0, 0, 1, 1, 2, 2].sort(() => Math.random() - 0.5);
                    m.crates = d.crates.map(([x, z], i) => {
                        const zc = d.zones[order[i]];
                        const mesh = m2Add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: zc.color, roughness: 0.6, emissive: zc.color, emissiveIntensity: 0.25 })));
                        mesh.position.set(x, 0.75, z);
                        const C = { mesh, zi: order[i], done: false };
                        C.obj = { type: 'm2crate', m2tmp: true, id: 'm2c' + i, pos: v3(x, 0, z), radarColor: '#' + new THREE.Color(zc.color).getHexString(), label: `📦 Lyft den ${zc.name} lådan (F)`, onUse: () => {
                            if (!m2 || m2 !== m) return; if (m.carry) { showToast('Du bär redan en låda – lämna den först!', 'bg-amber-600/95'); return; }
                            m.carry = C; interactables = interactables.filter(o => o !== C.obj); audio.playScan(); showToast(`📦 Bär den till den ${zc.name} piren!`, 'bg-sky-700/90');
                        } };
                        interactables.push(C.obj); return C;
                    });
                },
                update(m, dt) {
                    const d = m.def; m.t -= dt; m.warnT -= dt;
                    if (m.carry) {
                        const fw = v3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
                        m.carry.mesh.position.set(player.pos.x + fw.x * 1.6, player.pos.y - 0.9, player.pos.z + fw.z * 1.6); m.carry.mesh.rotation.y = player.yaw;
                        for (let i = 0; i < m.zones.length; i++) { const z = m.zones[i];
                            if (Math.hypot(player.pos.x - z.x, player.pos.z - z.z) < 3.8 && feetY() < 1.5) {
                                if (i === m.carry.zi) { m.carry.done = true; m.carry.mesh.position.set(z.x + (m.done % 3 - 1) * 1.7, 0.75 + Math.floor(m.done / 3) * 1.5, z.z); m.carry = null; m.done++; audio.playScan(); showToast(`🏗️ Rätt pir! ${m.done}/6`, 'bg-emerald-700/90'); if (m.done >= 6) { m2Win(); return; } }
                                else if (m.warnT <= 0) { m.warnT = 2; audio.playError(); showToast(`Fel pir – det här är den ${z.name}.`, 'bg-red-700/90'); }
                            } }
                    }
                    m.zones.forEach(z => z.rg.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 160)));
                    const left = m.crates.filter(c => !c.done && c !== m.carry);
                    m.target = m.carry ? v3(m.zones[m.carry.zi].x, 0, m.zones[m.carry.zi].z) : (left.sort((a, b) => a.mesh.position.distanceTo(player.pos) - b.mesh.position.distanceTo(player.pos))[0] || {}).mesh?.position.clone() || null;
                    m.hud = m.carry ? `🏗️ Bär lådan till den ${m.zones[m.carry.zi].name} piren · ${m.done}/6 · ⏱️ ${Math.ceil(m.t)} s` : `🏗️ Hämta en låda (F) · ${m.done}/6 lastade · ⏱️ ${Math.ceil(m.t)} s`;
                    if (m.t <= 0) m2Fail('Fartyget fick åka utan sin last!');
                }
            },
            // ---------- Smyg genom tryckeriet ----------
            smyg: {
                start(m) {
                    const d = m.def; m.got = 0; m.strikes = 0; m.inv = 1.5;
                    m.photos = d.photos.map(([x, y, z]) => { const g = m2Add(new THREE.Group()); const env = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.65), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
                        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.25, depthWrite: false })); g.add(env, glow); g.position.set(x, y + 1, z); return { g, y: y + 1, got: false }; });
                    m.robots = d.robots.map((pts, i) => {
                        const g = m2Add(new THREE.Group());
                        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 2, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })); body.position.y = 1;
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 })); head.position.y = 2.4;
                        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); eye.position.set(0, 2.5, 0.5);
                        g.add(body, head, eye);
                        const spot = m2Add(disc(4.5, 0xfef08a, 0.28));
                        return { g, eye, spot, pts, s: i * 13, v: 4 + i * 0.4, alarm: 0 };
                    });
                },
                update(m, dt) {
                    const d = m.def; m.inv -= dt;
                    const t = performance.now() / 1000;
                    m.photos.forEach(P => { if (P.got) return; P.g.position.y = P.y + Math.sin(t * 2.5) * 0.25; P.g.rotation.y += dt * 1.5;
                        if (P.g.position.distanceTo(v3(player.pos.x, feetY() + 0.9, player.pos.z)) < 2) { P.got = true; m2Kill(P.g); m.got++; audio.playScan(); showToast(`📸 Foto ${m.got}/${m.photos.length}!`, 'bg-emerald-700/90'); } });
                    if (m.got >= m.photos.length) { m2Win(); return; }
                    for (const R of m.robots) {
                        R.s += R.v * dt; const p = pathAt(R.pts, R.s);
                        R.g.position.set(p.x, 0, p.z); R.g.rotation.y = Math.atan2(p.dx, p.dz);
                        const sx = p.x + p.dx * 5, sz = p.z + p.dz * 5; R.spot.position.set(sx, 0.06, sz);
                        R.alarm -= dt; R.spot.material.color.setHex(R.alarm > 0 ? 0xef4444 : 0xfef08a); R.eye.material.color.setHex(R.alarm > 0 ? 0xef4444 : 0xfacc15);
                        if (m.inv <= 0 && feetY() < 3 && Math.hypot(player.pos.x - sx, player.pos.z - sz) < 4.5) {
                            R.alarm = 1.5; m.strikes++; m.inv = 2.5; audio.playError();
                            if (m.strikes >= d.strikes) { m2Fail('Vaktrobotarna såg dig för många gånger!'); return; }
                            showToast(`🚨 UPPTÄCKT! (${m.strikes}/${d.strikes}) Tillbaka till hissen.`, 'bg-red-700/95');
                            player.pos.set(d.start.x, player.eyeHeight + 0.1, d.start.z + 4); player.vy = 0; if (player.hv) player.hv.set(0, 0, 0);
                        }
                    }
                    const left = m.photos.filter(P => !P.got).sort((a, b) => a.g.position.distanceTo(player.pos) - b.g.position.distanceTo(player.pos));
                    m.target = left[0] ? v3(left[0].g.position.x, left[0].y - 1, left[0].g.position.z) : null;
                    m.hud = `🕵️ Foton ${m.got} av ${m.photos.length} · upptäckt ${m.strikes} av ${d.strikes} – undvik ljuskäglorna`;
                }
            }
        });
        Object.assign(BOSS_STYLE, { d5_brooklyn: ['slam'], level2: ['rain'], d7_hamnen: ['tentacles'], level4: ['paperwall'] });
        function bossStyleExtra2(dt) {
            const F = bossFight; if (!F || F.state === 'dying') return;
            const bp = F.g.position, f = feetY();
            // Brotrollet: hoppar upp och landar där du står
            if (bossHas('slam')) {
                F.nextSlam = (F.nextSlam == null ? 4 : F.nextSlam) - dt;
                if (!F.sl && F.nextSlam <= 0) { const mk = ring2(4.5, 0xef4444, 0.85); mk.position.set(player.pos.x, 0.15, player.pos.z); scene.add(mk); F.sl = { t: 0, stage: 'up', mk, from: bp.clone() }; refreshBossHud('🌉 Brotrollet hoppar – spring ur den röda ringen!'); }
                if (F.sl) { const S = F.sl; S.t += dt;
                    if (S.stage === 'up') { bp.lerp(v3(S.mk.position.x, 26, S.mk.position.z), Math.min(1, dt * 3)); if (S.t < 0.9) S.mk.position.set(player.pos.x, 0.15, player.pos.z); S.mk.scale.setScalar(1 + 0.1 * Math.sin(S.t * 20)); if (S.t > 1.7) { S.stage = 'down'; S.t = 0; } }
                    else if (S.stage === 'down') { bp.set(S.mk.position.x, Math.max(2, 26 - S.t * 110), S.mk.position.z); if (bp.y <= 2) { S.stage = 'stuck'; S.t = 0; audio.playHit(); if (Math.hypot(player.pos.x - bp.x, player.pos.z - bp.z) < 4.5 && f < 2) bossHurtPlayer(30); m2Kill(S.mk); S.wave = ring2(1, 0xfbbf24, 0.8); S.wave.position.set(bp.x, 0.2, bp.z); scene.add(S.wave); F.weakPending = 0.2; } }
                    else { bp.y = 2; if (S.wave) { S.wave.scale.setScalar(1 + S.t * 14); S.wave.material.opacity = Math.max(0, 0.8 - S.t); }
                        if (S.t > 3.6) { if (S.wave) m2Kill(S.wave); F.sl = null; F.nextSlam = (F.phase >= 3 ? 3.5 : 5) + Math.random() * 2; } }
                }
            }
            // Tornhackaren: tegelregn från himlen
            if (bossHas('rain')) {
                F.nextRain = (F.nextRain == null ? 4 : F.nextRain) - dt; F.bricks = F.bricks || [];
                if (F.nextRain <= 0 && F.rainT == null) { F.rainT = F.phase >= 3 ? 5 : 4; F.rainEvery = 0; refreshBossHud('🧱 Tegelregn! Håll dig undan skuggorna.'); }
                if (F.rainT != null) { F.rainT -= dt; F.rainEvery -= dt;
                    if (F.rainEvery <= 0) { F.rainEvery = F.phase >= 3 ? 0.18 : 0.26; const a = Math.random() * Math.PI * 2, r = Math.random() < 0.3 ? 0 : 2 + Math.random() * 12;
                        const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r, sh = disc(1.9, 0x000000, 0.45); sh.position.set(x, 0.1, z); scene.add(sh);
                        const br = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: 0x9a3412 })); br.position.set(x, 30, z); scene.add(br); F.bricks.push({ x, z, sh, br, t: 0 }); }
                    if (F.rainT <= 0) { F.rainT = null; F.nextRain = (F.phase >= 3 ? 4 : 6) + Math.random() * 2; F.weakPending = 1.2; } }
                for (let i = F.bricks.length - 1; i >= 0; i--) { const b = F.bricks[i]; b.t += dt; b.br.position.y = 30 - b.t * 27; b.br.rotation.x += dt * 6; b.sh.material.opacity = 0.2 + 0.4 * Math.min(1, b.t);
                    if (b.br.position.y <= 0.4) { if (Math.hypot(player.pos.x - b.x, player.pos.z - b.z) < 1.9 && f < 2.5) bossHurtPlayer(14); m2Kill(b.br); m2Kill(b.sh); F.bricks.splice(i, 1); } }
            }
            // Hamnkraken: tentakler skjuter upp ur marken (skjut dem!)
            if (bossHas('tentacles')) {
                F.nextTent = (F.nextTent == null ? 4 : F.nextTent) - dt; F.tents = F.tents || [];
                if (F.nextTent <= 0 && !F.tents.length) {
                    const n = F.phase >= 3 ? 5 : F.phase >= 2 ? 4 : 3;
                    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 4 + Math.random() * 8, x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
                        const rip = ring2(1.8, 0xa855f7, 0.9); rip.position.set(x, 0.15, z); scene.add(rip);
                        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 8, 10), new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x3b0764, roughness: 0.6 })); m.position.set(x, -4, z); scene.add(m);
                        F.tents.push({ x, z, rip, m, t: 0, hp: 3 }); }
                    refreshBossHud('🐙 Tentakler! Spring undan ringarna – skjut tentaklerna för att öppna svaga punkten.');
                }
                for (let i = F.tents.length - 1; i >= 0; i--) { const T = F.tents[i]; T.t += dt;
                    if (T.t < 1.1) T.rip.scale.setScalar(1 + 0.3 * Math.sin(T.t * 18));
                    else { if (T.rip.parent) m2Kill(T.rip); T.m.position.y = Math.min(4, -4 + (T.t - 1.1) * 40); T.m.rotation.z = Math.sin(T.t * 3 + i) * 0.15;
                        if (Math.hypot(player.pos.x - T.x, player.pos.z - T.z) < 1.6 && f < 7) bossHurtPlayer(18); }
                    if (T.t > 6) { m2Kill(T.m); m2Kill(T.rip); F.tents.splice(i, 1); if (!F.tents.length) F.nextTent = (F.phase >= 3 ? 3.5 : 5); } }
            }
            // Tryckpress-golemen: tidningsväggar rullar över golvet – hitta luckan
            if (bossHas('paperwall')) {
                F.nextWall = (F.nextWall == null ? 4 : F.nextWall) - dt; F.walls = F.walls || [];
                if (F.nextWall <= 0 && !F.walls.length) {
                    const n = F.phase >= 3 ? 2 : 1;
                    for (let i = 0; i < n; i++) {
                        const axis = Math.random() < 0.5 ? 'x' : 'z', dir = Math.random() < 0.5 ? 1 : -1, gap = -10 + Math.random() * 20, len = 44, G = 6;
                        const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.9 });
                        const a = (gap - G / 2) - (-len / 2), b = len / 2 - (gap + G / 2);
                        const s1 = new THREE.Mesh(new THREE.BoxGeometry(a, 4, 1.2), mat); s1.position.set(-len / 2 + a / 2, 2, 0);
                        const s2 = new THREE.Mesh(new THREE.BoxGeometry(b, 4, 1.2), mat); s2.position.set(gap + G / 2 + b / 2, 2, 0);
                        const gm = new THREE.Mesh(new THREE.PlaneGeometry(G, 4), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); gm.position.set(gap, 2, 0);
                        g.add(s1, s2, gm); if (axis === 'x') g.rotation.y = Math.PI / 2; scene.add(g);
                        F.walls.push({ g, axis, dir, gap, G, pos: -dir * (24 + i * 14), v: F.phase >= 3 ? 9 : 7 });
                    }
                    refreshBossHud('📰 Tidningsvägg! Ställ dig i den gröna luckan.');
                }
                for (let i = F.walls.length - 1; i >= 0; i--) { const Wl = F.walls[i]; Wl.pos += Wl.dir * Wl.v * dt;
                    const along = Wl.axis === 'z' ? player.pos.z - BOSS_CENTER.z : player.pos.x - BOSS_CENTER.x, lat = Wl.axis === 'z' ? player.pos.x - BOSS_CENTER.x : -(player.pos.z - BOSS_CENTER.z);
                    if (Wl.axis === 'z') Wl.g.position.set(BOSS_CENTER.x, 0, BOSS_CENTER.z + Wl.pos); else Wl.g.position.set(BOSS_CENTER.x + Wl.pos, 0, BOSS_CENTER.z);
                    if (Math.abs(along - Wl.pos) < 1.1 && Math.abs(lat) < 22 && Math.abs(lat - Wl.gap) > Wl.G / 2 - 0.4 && f < 4) bossHurtPlayer(22);
                    if (Math.abs(Wl.pos) > 26 && Math.sign(Wl.pos) === Wl.dir) { m2Kill(Wl.g); F.walls.splice(i, 1); if (!F.walls.length) { F.nextWall = (F.phase >= 3 ? 4 : 6); F.weakPending = 0.2; } } }
            }
        }
        function bossStyleHit2(p) {
            const F = bossFight; if (!F || !F.tents) return false;
            for (const T of F.tents) if (T.t > 1.3 && T.hp > 0 && Math.hypot(p.x - T.x, p.z - T.z) < 1.4 && p.y < 8) {
                T.hp--; audio.playHit(); T.m.material.emissive.setHex(0xf0abfc); setTimeout(() => T.m.material.emissive.setHex(0x3b0764), 120);
                if (T.hp <= 0) { T.t = 6.1; F.weakPending = 0.2; }
                return true;
            }
            return false;
        }
        function bossStyleClear2(F) {
            if (F.sl) { m2Kill(F.sl.mk); if (F.sl.wave) m2Kill(F.sl.wave); } F.sl = null;
            (F.bricks || []).forEach(b => { m2Kill(b.br); m2Kill(b.sh); }); F.bricks = []; F.rainT = null;
            (F.tents || []).forEach(T => { m2Kill(T.m); m2Kill(T.rip); }); F.tents = [];
            (F.walls || []).forEach(w => m2Kill(w.g)); F.walls = [];
        }
        const BOSS_TIPS = {
            wave: 'Skjut nät på bossen! Undvik kloten och hoppa över chockvågorna – efter en våg lyser den svaga punkten.',
            charge: 'Bossen siktar och rusar rakt mot dig – spring åt sidan när strimman lyser. Efter rusningen är den trött: skjut!',
            sweep: 'Eldstrålen sveper runt gården – hoppa över den! Efter svepet lyser den svaga punkten.',
            minions: 'Skjut de små klonerna innan de når dig – när alla är borta lyser bossens svaga punkt.',
            slam: 'Brotrollet hoppar upp och landar där du står – spring ur den röda ringen! Efter landningen sitter det fast: skjut!',
            rain: 'Tegel regnar från himlen – håll dig borta från skuggorna. Efter regnet lyser den svaga punkten.',
            tentacles: 'Tentakler skjuter upp där ringarna syns – spring undan och skjut ner en tentakel för att öppna svaga punkten.',
            paperwall: 'Tidningsväggar rullar över golvet – ställ dig i den gröna luckan. När väggen passerat lyser den svaga punkten.'
        };
        function bossIntroText(lvl) { const st = BOSS_STYLE[lvl.id]; return BOSS_TIPS[st ? st[0] : 'wave'] || BOSS_TIPS.wave; }
        // =====================================================================
        // SÄSONG 3: uppdragen guldrush / spana / berg / reaktor, bossattackerna spiral / rolling / carousel och finalen
        // =====================================================================
        Object.assign(M2_KINDS, {
            // ---------- Guldrushen: plocka fler mynt än Börshajens robotar ----------
            guldrush: {
                start(m) {
                    const d = m.def; m.me = 0; m.them = 0;
                    const coinM = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2, emissive: 0xa16207, emissiveIntensity: 0.6 });
                    m.coins = d.coins.map(([x, z]) => { const c = m2Add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 18), coinM)); c.rotation.x = Math.PI / 2; c.position.set(x, 1.1, z); return { c, x, z, taken: false }; });
                    m.rivals = d.rivals.map(([x, z]) => { const g = m2Add(new THREE.Group());
                        const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.7, roughness: 0.3 }));
                        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.2, 4), new THREE.MeshStandardMaterial({ color: 0x115e59 })); fin.position.y = 0.9;
                        const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), new THREE.MeshBasicMaterial({ color: 0xef4444 })); e.position.set(0, 0.2, 0.75);
                        g.add(b, fin, e); g.position.set(x, 5, z); return { g, e, stun: 0, v: 4.2 }; });
                },
                update(m, dt) {
                    const d = m.def, t = performance.now() / 1000;
                    m.coins.forEach(C => { if (C.taken) return; C.c.rotation.z += dt * 3; C.c.position.y = 1.1 + Math.sin(t * 3 + C.x) * 0.15;
                        if (Math.hypot(player.pos.x - C.x, player.pos.z - C.z) < 1.8 && feetY() < 2.5) { C.taken = true; m2Kill(C.c); m.me++; audio.playScan(); } });
                    for (const R of m.rivals) {
                        R.stun -= dt; R.e.material.color.setHex(R.stun > 0 ? 0x64748b : 0xef4444);
                        if (R.stun > 0) { R.g.rotation.y += dt * 8; continue; }
                        const free = m.coins.filter(C => !C.taken); if (!free.length) break;
                        const tg = free.sort((a, b) => Math.hypot(a.x - R.g.position.x, a.z - R.g.position.z) - Math.hypot(b.x - R.g.position.x, b.z - R.g.position.z))[0];
                        const dx = tg.x - R.g.position.x, dz = tg.z - R.g.position.z, dd = Math.hypot(dx, dz);
                        R.g.position.x += dx / dd * R.v * dt; R.g.position.z += dz / dd * R.v * dt; R.g.position.y = dd < 3 ? Math.max(1.4, R.g.position.y - dt * 6) : Math.min(5, R.g.position.y + dt * 4);
                        R.g.rotation.y = Math.atan2(dx, dz);
                        if (dd < 1.2) { tg.taken = true; m2Kill(tg.c); m.them++; }
                    }
                    if (m.me >= d.need) { m2Win(); return; }
                    if (m.them >= d.rivalWin || !m.coins.some(C => !C.taken)) { m2Fail('Börshajens robotar tog för många mynt!'); return; }
                    const free = m.coins.filter(C => !C.taken).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z));
                    m.target = free[0] ? v3(free[0].x, 0, free[0].z) : null;
                    m.hud = `🪙 Du ${m.me} av ${d.need} · Robotarna ${m.them} av ${d.rivalWin} – skjut dem för att stoppa dem!`;
                },
                shot(m, p) { for (const R of m.rivals) if (R.g.position.distanceTo(p) < 1.6) { R.stun = 3; audio.playHit(); return true; } return false; }
            },
            // ---------- Spionjakten: signalmätare, varmt och kallt ----------
            spana: {
                start(m) {
                    const d = m.def; m.t = d.time; m.found = 0;
                    m.bots = d.bots.map(([x, z]) => { const g = m2Add(new THREE.Group());
                        const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7 }));
                        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0x94a3b8 })); ant.position.y = 0.75;
                        const led = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 })); led.position.y = 1.2;
                        g.add(b, ant, led); g.position.set(x, 0.3, z); g.visible = false; return { g, led, x, z, found: false }; });
                },
                update(m, dt) {
                    const d = m.def; m.t -= dt;
                    let best = 1e9;
                    m.bots.forEach(Bt => { if (Bt.found) return; const dd = Math.hypot(player.pos.x - Bt.x, player.pos.z - Bt.z); best = Math.min(best, dd);
                        Bt.g.visible = dd < 9; Bt.led.visible = Math.floor(performance.now() / 250) % 2 === 0;
                        if (dd < 2.6 && feetY() < 2) { Bt.found = true; m2Kill(Bt.g); m.found++; audio.playScan(); showToast(`📡 Spionrobot fångad! ${m.found}/${m.bots.length}`, 'bg-emerald-700/90'); } });
                    if (m.found >= m.bots.length) { m2Win(); return; }
                    if (m.t <= 0) { m2Fail('Spionrobotarna hann skicka sina bilder!'); return; }
                    const bars = best < 6 ? 5 : best < 12 ? 4 : best < 22 ? 3 : best < 35 ? 2 : 1;
                    m.signal = bars; m.target = null;
                    if (bars !== m.lastBars) { m.lastBars = bars; if (bars >= 4) audio.playScan(); }
                    m.hud = `📡 Signal ${'▮'.repeat(bars)}${'▯'.repeat(5 - bars)} ${['', 'iskallt', 'kallt', 'ljummet', 'varmt', 'HETT!'][bars]} · ${m.found}/${m.bots.length} fångade · ⏱️ ${Math.ceil(m.t)} s`;
                }
            },
            // ---------- Berg-och-dalbanan: åk och skjut ----------
            berg: {
                start(m) {
                    const d = m.def; m.u = 0; m.hits = 0;
                    m.curve = new THREE.CatmullRomCurve3(d.track.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
                    m.cart = m2Add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 3), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 })));
                    m.balls = d.targets.map(([x, y, z], i) => { const g = m2Add(new THREE.Group());
                        const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: [0xef4444, 0xa855f7, 0x22c55e, 0x3b82f6][i % 4], roughness: 0.3, emissive: 0x111111 }));
                        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a })); eye.position.z = 0.9;
                        g.add(bl, eye); g.position.set(x, y, z); return { g, alive: true, y, ph: i }; });
                    const tg0 = m.curve.getTangentAt(0); player.yaw = Math.atan2(-tg0.x, -tg0.z); player.pitch = -0.1;
                },
                update(m, dt) {
                    const d = m.def;
                    m.u = Math.min(1, m.u + dt / d.time);
                    const p = m.curve.getPointAt(m.u % 1), tg = m.curve.getTangentAt(m.u % 1);
                    m.cart.position.set(p.x, p.y + 0.5, p.z); m.cart.rotation.y = Math.atan2(tg.x, tg.z);
                    player.pos.set(p.x, p.y + 1 + player.eyeHeight, p.z); player.vy = 0; player.onGround = true; if (player.hv) player.hv.set(0, 0, 0); if (player.mom) player.mom.set(0, 0, 0);
                    m.balls.forEach(B => { if (B.alive) { B.g.position.y = B.y + Math.sin(performance.now() / 500 + B.ph) * 0.6; B.g.lookAt(player.pos); } else if (B.pop > 0) { B.pop -= dt; B.g.scale.setScalar(1 + (0.3 - B.pop) * 8); if (B.pop <= 0) B.g.visible = false; } });
                    m.target = null;
                    m.hud = `🎢 Träffar ${m.hits} av ${d.need} · ballonger kvar ${m.balls.filter(B => B.alive).length} · ${Math.round(m.u * 100)} % av banan`;
                    if (m.u >= 1) {
                        const s = d.start; player.pos.set(s.x + 3, player.eyeHeight + 0.1, s.z + 3); player.vy = 0;
                        if (m.hits >= d.need) m2Win(); else m2Fail(`Du träffade ${m.hits} – det behövs ${d.need}.`);
                    }
                },
                shot(m, p) { for (const B of m.balls) if (B.alive && B.g.position.distanceTo(p) < 1.7) { B.alive = false; B.pop = 0.3; m.hits++; audio.playHit(); return true; } return false; }
            },
            // ---------- Reaktorn: minnesordning på plattorna ----------
            reaktor: {
                start(m) {
                    const d = m.def; m.round = 0; m.miss = 0;
                    m.pads = d.pads.map(P => { const disc0 = m2Add(disc(3, P.color, 0.25)); disc0.position.set(P.x, 0.06, P.z); const rg = m2Add(ring2(3.2, P.color, 0.9)); rg.position.set(P.x, 0.08, P.z);
                        const beam = m2Add(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: P.color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))); beam.position.set(P.x, 7, P.z);
                        return Object.assign({ disc: disc0, beam }, P); });
                    this.newRound(m);
                },
                newRound(m) { const n = m.def.rounds[m.round]; m.seq = []; for (let i = 0; i < n; i++) { let r; do { r = Math.floor(Math.random() * 4); } while (i && r === m.seq[i - 1]); m.seq.push(r); } this.show(m); },
                show(m) { m.state = 'show'; m.st = -0.8; m.pos = 0; m.on = -1; },
                update(m, dt) {
                    const d = m.def;
                    m.pads.forEach((P, i) => { const lit = m.on === i; P.beam.material.opacity = lit ? 0.45 : 0; P.disc.material.opacity = lit ? 0.85 : 0.25; });
                    if (m.state === 'show') {
                        m.st += dt; const step = 0.95, k = Math.floor(m.st / step), inStep = m.st - k * step;
                        m.on = m.st >= 0 && k < m.seq.length && inStep < 0.7 ? m.seq[k] : -1;
                        if (m.on >= 0 && m.lastOn !== k) { m.lastOn = k; audio.playScan(); }
                        if (m.st >= 0 && k >= m.seq.length) { m.state = 'input'; m.pos = 0; m.onPad = -1; m.lastOn = -1; }
                        m.hud = `☢️ Runda ${m.round + 1} av ${d.rounds.length} · titta noga på plattorna…`;
                    } else {
                        const pi = m.pads.findIndex(P => Math.hypot(player.pos.x - P.x, player.pos.z - P.z) < 3 && feetY() < 1.2);
                        m.on = pi;
                        if (pi >= 0 && pi !== m.onPad) {
                            if (pi === m.seq[m.pos]) { m.pos++; audio.playScan();
                                if (m.pos >= m.seq.length) { m.round++; if (m.round >= d.rounds.length) { m2Win(); return; } showToast(`☢️ Rätt kod! Runda ${m.round + 1} – nu ${d.rounds[m.round]} steg.`, 'bg-emerald-700/90'); this.newRound(m); }
                            } else { m.miss++; audio.playError(); if (m.miss >= d.maxMiss) { m2Fail('Reaktorn larmar – fel kod för många gånger!'); return; } showToast(`Fel platta! (${m.miss}/${d.maxMiss}) Titta igen.`, 'bg-red-700/90'); this.show(m); }
                        }
                        m.onPad = pi;
                        if (m.state === 'input') m.hud = `☢️ Runda ${m.round + 1} av ${d.rounds.length} · steg ${m.pos + 1} av ${m.seq.length} – spring till plattorna i rätt ordning · fel ${m.miss}/${d.maxMiss}`;
                    }
                    m.target = null;
                }
            }
        });
        Object.assign(BOSS_STYLE, { d9_wallstreet: ['spiral'], d10_queens: ['rolling'], level5: ['carousel'], level6: ['final'] });
        Object.assign(BOSS_TIPS, {
            spiral: 'Börshajen sprutar guldkulor i en spiral – leta upp luckorna och spring igenom. Efter spiralen lyser den svaga punkten.',
            rolling: 'Glob-golemen rullar jätteklot mot dig – kliv åt sidan, de går inte att hoppa över! Efter kloten lyser den svaga punkten.',
            carousel: 'Karusellarmarna snurrar runt kraken – spring med i luckan mellan armarna. När karusellen stannar lyser den svaga punkten.',
            final: 'Doctor Octopus! Tentakler i fas 1, rusningar i fas 2 och tegelregn i fas 3. Använd allt du lärt dig!'
        });
        function bossStyleExtra3(dt) {
            const F = bossFight; if (!F || F.state === 'dying') return;
            const bp = F.g.position, f = feetY();
            F.shots3 = F.shots3 || [];
            // Börshajen: spiral av guldkulor
            if (bossHas('spiral')) {
                F.nextSp = (F.nextSp == null ? 4 : F.nextSp) - dt;
                if (F.nextSp <= 0 && F.spT == null) { F.spT = F.phase >= 3 ? 5 : 4; F.spA = Math.random() * 6; F.spE = 0; refreshBossHud('🦈 Guldspiral! Spring genom luckorna.'); }
                if (F.spT != null) { F.spT -= dt; F.spE -= dt;
                    if (F.spE <= 0) { F.spE = 0.11; const arms = F.phase >= 2 ? 3 : 2;
                        for (let a = 0; a < arms; a++) { const ang = F.spA + a * Math.PI * 2 / arms, m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
                            m.position.set(BOSS_CENTER.x, 1.5, BOSS_CENTER.z); scene.add(m); F.shots3.push({ m, vx: Math.cos(ang) * 11, vz: Math.sin(ang) * 11, t: 0 }); }
                        F.spA += 0.32; }
                    if (F.spT <= 0) { F.spT = null; F.nextSp = (F.phase >= 3 ? 4 : 6) + Math.random() * 2; F.weakPending = 1.0; } }
            }
            // Glob-golemen: rullande klot
            if (bossHas('rolling')) {
                F.nextRoll = (F.nextRoll == null ? 4 : F.nextRoll) - dt;
                if (F.nextRoll <= 0) { const n = F.phase >= 3 ? 5 : 3, base = Math.atan2(player.pos.z - BOSS_CENTER.z, player.pos.x - BOSS_CENTER.x);
                    for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * 0.32, m = new THREE.Mesh(new THREE.SphereGeometry(2, 14, 10), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4, wireframe: i % 2 === 1 }));
                        const sx = BOSS_CENTER.x - Math.cos(ang) * 6, sz = BOSS_CENTER.z - Math.sin(ang) * 6; m.position.set(sx, 2, sz); scene.add(m); F.shots3.push({ m, vx: Math.cos(ang) * 14, vz: Math.sin(ang) * 14, t: 0, r: 2.6, roll: true, dmg: 25 }); }
                    F.nextRoll = (F.phase >= 3 ? 4.5 : 6) + Math.random() * 1.5; F.weakPending = 3.2; refreshBossHud('🌐 Jätteklot! Kliv åt sidan.'); }
            }
            // Karusellkraken: snurrande armar
            if (bossHas('carousel')) {
                F.nextCar = (F.nextCar == null ? 4 : F.nextCar) - dt;
                if (F.nextCar <= 0 && !F.car) { const arms = F.phase >= 3 ? 4 : 3, g = new THREE.Group(); g.position.set(BOSS_CENTER.x, 0, BOSS_CENTER.z);
                    const balls = []; for (let a = 0; a < arms; a++) for (let r = 4; r <= 22; r += 2.2) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: [0xf472b6, 0xfacc15, 0x38bdf8, 0xa3e635][a] })); const ang = a / arms * Math.PI * 2; m.position.set(Math.cos(ang) * r, 1.5, Math.sin(ang) * r); g.add(m); balls.push(m); }
                    scene.add(g); F.car = { g, balls, t: 0, v: (Math.random() < 0.5 ? 1 : -1) * (F.phase >= 3 ? 1.1 : 0.8) }; refreshBossHud('🎠 Karusellen snurrar! Spring med i luckan.'); }
                if (F.car) { const C = F.car; C.t += dt; C.g.rotation.y += C.v * dt * Math.min(1, C.t / 1.2);
                    if (C.t > 1.2) for (const m of C.balls) { const w = m.getWorldPosition(new THREE.Vector3()); if (Math.hypot(player.pos.x - w.x, player.pos.z - w.z) < 1.5 && f < 2.6) { bossHurtPlayer(16); break; } }
                    if (C.t > 7) { m2Kill(C.g); F.car = null; F.nextCar = (F.phase >= 3 ? 3.5 : 5) + Math.random() * 2; F.weakPending = 0.2; } }
            }
            for (let i = F.shots3.length - 1; i >= 0; i--) { const S = F.shots3[i]; S.t += dt; S.m.position.x += S.vx * dt; S.m.position.z += S.vz * dt; if (S.roll) S.m.rotation.x += dt * 7;
                const r = S.r || 1.1; if (Math.hypot(player.pos.x - S.m.position.x, player.pos.z - S.m.position.z) < r && f < (S.roll ? 3.6 : 2.4)) { bossHurtPlayer(S.dmg || 12); if (!S.roll) { m2Kill(S.m); F.shots3.splice(i, 1); continue; } }
                if (S.t > 4.5) { m2Kill(S.m); F.shots3.splice(i, 1); } }
        }
        function bossStyleClear3(F) {
            (F.shots3 || []).forEach(S => m2Kill(S.m)); F.shots3 = []; F.spT = null;
            if (F.car) m2Kill(F.car.g); F.car = null;
        }

        // Distriktets egen planlösning: bossarena, NPC:er, gäng, himmel
        let wlDef = null;
        function applyWorldLayout(wi) {
            if (!wlDef) wlDef = { mEntry: { x: M_ENTRY.x, z: M_ENTRY.z }, radio: { x: RADIO.x, z: RADIO.z }, boss: { x: BOSS_CENTER.x, z: BOSS_CENTER.z }, npc: NPC_SPOTS.map(o => ({ x: o.x, z: o.z })), gang: GANG_LINES.map(a => a.slice()) };
            const w = wi || {}, set = (o, src) => { o.x = src.x; o.z = src.z; };
            set(BOSS_CENTER, w.bossCenter || wlDef.boss); set(M_ENTRY, w.mEntry || wlDef.mEntry); set(RADIO, w.radioPos || wlDef.radio);
            const npc = w.npcSpots || wlDef.npc; NPC_SPOTS.forEach((o, i) => set(o, npc[i % npc.length]));
            GANG_LINES.length = 0; (w.gangLines || wlDef.gang).forEach(a => GANG_LINES.push(a.slice()));
            const sky = w.sky || { bg: 0x091024, fog: 0x0b1530, density: 0.0052 };
            scene.background = new THREE.Color(sky.bg); scene.fog = new THREE.FogExp2(sky.fog, sky.density);
        }

        window.onload = function() {
            buildDistrictScene(getAllLevelsSorted()[0]);
            animate();
        };
})();
