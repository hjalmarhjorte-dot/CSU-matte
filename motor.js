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
            ['completedLevels', 'collectedClues', 'misconceptions', 'flags', 'teacherUnlocked'].forEach(k => {
                if (!Array.isArray(s[k])) s[k] = [];
            });
            if (!s.skillStats || typeof s.skillStats !== 'object') s.skillStats = {};
            s.settings = Object.assign({ blitz: true }, s.settings || {});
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
            const st = getSkillStat(skill.skillId);
            const first = !attemptNo;
            if (first) {
                st.attempts++;
                save.totalAnswered++;
            }

            const now = Date.now();
            if (isCorrect) {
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
        scene.fog = new THREE.FogExp2(0x0b1530, 0.0085);

        const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 500);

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
                const dist = 95 + (i % 3) * 28;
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
            tower.position.set(0, 82.5, -145);
            skylineGroup.add(tower);

            // Spider-Man's Energy Cage at top of Oscorp Tower
            const cage = new THREE.Mesh(
                new THREE.OctahedronGeometry(11, 1),
                new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true })
            );
            cage.position.set(0, 178, -145);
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
                const elevated = (idx % 2 === 1);
                const baseY = elevated ? 2.4 : 0;

                if (elevated) {
                    addPlatform(clue.pos.x, clue.pos.z, 5.2, 2.4, 5.2);
                    const stepDirX = clue.pos.x > 0 ? -1 : 1;
                    const stepDirZ = clue.pos.z > 0 ? -1 : 1;
                    addPlatform(clue.pos.x + stepDirX * 4.2, clue.pos.z + stepDirZ * 1.2, 3.2, 1.2, 3.2);
                }

                const group = new THREE.Group();
                group.position.set(clue.pos.x, baseY, clue.pos.z);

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
                    pos: new THREE.Vector3(clue.pos.x, baseY, clue.pos.z),
                    mesh: group,
                    holo,
                    beam,
                    data: clue
                });
            });

            // Moving Security Laser Barrier in front of the Generator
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

            // Main Energy Generator (North side: x=0, z=-29)
            const isCompleted = save.completedLevels.includes(level.id);
            const genGroup = new THREE.Group();
            genGroup.position.set(0, 0, -29);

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
                pos: new THREE.Vector3(0, 0, -29),
                mesh: genGroup,
                core: genCore,
                ring: genRing,
                data: level
            });

            // Reset player at (0, 0) facing North (-Z)
            player.pos.set(0, 2.2, 0);
            player.vy = 0;
            player.onGround = true;
            player.yaw = 0;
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
            if (player.onGround) {
                player.vy = 13.8;
                player.onGround = false;
                audio.playJump();
            }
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
            } else if (e.code === 'KeyF' && appState.nearbyInteractable) {
                e.preventDefault();
                triggerInteraction(appState.nearbyInteractable);
            } else if (e.code === 'KeyM') {
                e.preventDefault();
                openMapModal();
            }
        });

        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // Drag-to-look with mouse on canvas
        let isDraggingMouse = false;
        let lastMouseX = 0, lastMouseY = 0;

        canvas.addEventListener('mousedown', (e) => {
            if (!appState.started || appState.modalOpen) return;
            audio.init();
            isDraggingMouse = true;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDraggingMouse || appState.modalOpen) return;
            const dx = e.clientX - lastMouseX;
            const dy = e.clientY - lastMouseY;
            player.yaw -= dx * 0.005;
            player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.004, -0.75, 0.75);
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        window.addEventListener('mouseup', () => { isDraggingMouse = false; });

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

        function startGeneratorSession(level) {
            const skills = level.skills || [];
            if (skills.length === 0) return;
            mathMode = 'generator';
            mathQueue = skills.map(sk => ({ level, skill: sk }));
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
            mathQueue = due.slice(0, 4).map(d => ({ level: d.level, skill: d.skill }));
            mathDone = 0;
            closeNonBlockingModals();
            appState.modalOpen = true;
            document.getElementById('math-mode-badge').textContent = '🔁 SPINDEL-SKANNING (REPETITION)';
            document.getElementById('modal-math').classList.remove('hidden');
            loadNextMathQuestion();
        }

        function loadNextMathQuestion() {
            if (mathQueue.length === 0) {
                finishMathSession();
                return;
            }
            currentSkillItem = mathQueue.shift();
            currentTask = currentSkillItem.skill.generate();
            currentHintsShown = 0;
            currentAttemptNo = 0;
            currentLadder = buildLadder(currentTask);
            solutionShown = false;
            if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
            questionLocked = false;

            updateProgressPill();
            document.getElementById('math-skill-title').textContent = currentSkillItem.skill.name;
            document.getElementById('math-prompt').textContent = currentTask.prompt;

            const vis = document.getElementById('math-visual');
            if (currentTask.visualHtml) {
                vis.innerHTML = currentTask.visualHtml;
                vis.classList.remove('hidden');
            } else {
                vis.innerHTML = '';
                vis.classList.add('hidden');
            }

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

            // Reset Handbook & Support Tabs
            document.getElementById('math-handbook-box').innerHTML = currentSkillItem.skill.handbookHtml || '<p>Ingen handbokstext tillgänglig.</p>';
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
        }

        function finishMathSession() {
            document.getElementById('modal-math').classList.add('hidden');
            if (mathMode === 'review') {
                appState.modalOpen = false;
                audio.playSuccess();
                showToast('🔁 Spindel-Skanning klar! Ditt långtidsminne har stärkts!', 'bg-emerald-600/95');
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
            victoryTarget = nextLevel || activeLevel;
            persistSave();

            audio.playSuccess();
            document.getElementById('victory-title').textContent = nextLevel ? 'GENERATORN AVSTÄNGD!' : (THEME.finaleTitle || 'UPPDRAGET KLART! 🏆');
            document.getElementById('victory-body').textContent = activeLevel.storyOutro || 'Snyggt jobbat! Nästa distrikt är nu upplåst.';
            document.getElementById('btn-victory-continue').textContent = nextLevel ? `TILL ${nextLevel.districtName.toUpperCase()} →` : 'TILLBAKA TILL MANHATTAN ✓';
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

            const scale = 1.45;
            for (const obj of interactables) {
                const dx = (obj.pos.x - player.pos.x) * scale;
                const dz = (obj.pos.z - player.pos.z) * scale;
                const d = Math.hypot(dx, dz);
                const maxR = cx - 8;
                const rx = cx + (d > maxR ? (dx / d) * maxR : dx);
                const ry = cy + (d > maxR ? (dz / d) * maxR : dz);

                if (obj.type === 'generator') {
                    ctx.fillStyle = save.completedLevels.includes(activeLevel.id) ? '#10b981' : '#f59e0b';
                    ctx.beginPath(); ctx.arc(rx, ry, 5.5, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = save.collectedClues.includes(obj.id) ? '#10b981' : '#38bdf8';
                    ctx.beginPath(); ctx.arc(rx, ry, 3.8, 0, Math.PI * 2); ctx.fill();
                }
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
            lines.push('');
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

        function renderTeacherDashboard() {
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
            if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
            ['modal-clue', 'modal-map', 'modal-log', 'modal-pin', 'modal-teacher', 'modal-victory', 'modal-math', 'modal-progress', 'modal-tool'].forEach(id => {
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
        document.getElementById('btn-close-progress').addEventListener('click', closeNonBlockingModals);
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
                    <div id="ul-code" class="font-comic text-5xl tracking-widest text-white"></div>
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
            fillSkills();
        }
        function renderReviewCard() {
            reviewLevel = getAllLevelsSorted()[Number(document.getElementById('rv-level').value)];
            reviewSkill = reviewLevel.skills[Number(document.getElementById('rv-skill').value) || 0];
            reviewTask = reviewSkill.generate();
            const t = reviewTask;
            const ladder = buildLadder(t);
            const choices = t.inputType === 'choice' && Array.isArray(t.choices)
                ? `<div class="flex flex-wrap gap-1.5 mt-2">${t.choices.map(c => `<span class="px-2.5 py-1 rounded-lg border ${c === t.correctAnswer ? 'border-emerald-400 text-emerald-300' : 'border-white/20 text-slate-200'}">${escHtml(c)}</span>`).join('')}</div>` : '';
            document.getElementById('rv-card').innerHTML = `
                <div class="bg-slate-900/85 rounded-2xl p-4 border border-white/10 space-y-3">
                    ${t.visualHtml ? `<div class="bg-slate-950 rounded-xl p-2">${t.visualHtml}</div>` : ''}
                    <div class="text-base font-bold text-white">${escHtml(t.prompt)}</div>
                    ${choices}
                    <div class="text-emerald-300 font-bold">Facit: ${escHtml(t.correctAnswer)} ${escHtml(t.unit || '')}</div>
                    <ol class="list-decimal pl-5 space-y-1 text-slate-200">${ladder.map(s => `<li><b class="text-amber-300">${escHtml(s.name)}:</b> ${s.kind === 'text' ? escHtml(s.text) : (s.kind === 'html' ? s.html : s.steps.map(x => escHtml(x.label) + ' → ' + escHtml(x.answer)).join('; '))}</li>`).join('')}</ol>
                    <div class="flex flex-wrap gap-2">
                        <button id="rv-flag" class="${btnCls} bg-amber-600 hover:bg-amber-500">⚑ Flagga den här</button>
                        <button id="rv-next" class="${btnCls} bg-cyan-600 hover:bg-cyan-500">↻ Ny uppgift</button>
                    </div>
                </div>`;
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
            skills.forEach(sk => { for (let i = 0; i < perSkill; i++) items.push({ sk, t: sk.generate() }); });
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
body{font-family:Inter,system-ui,sans-serif;color:#0f172a;background:#fff;margin:28px;font-size:15px}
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
                flags: sv0.flags.length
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
body{font-family:Inter,system-ui,sans-serif;color:#0f172a;margin:24px;font-size:13px} h1{font-size:20px;margin:0 0 4px}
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
<h2 style="font-size:16px;margin-top:18px">Behöver genomgång först</h2><ol>${A.weak.map(w => `<li><b>${escHtml(w.sk.name)}</b> (${escHtml(w.l.districtName)}): ${w.red} behöver stöd, ${w.yellow} på gång${c.students.filter((st, i) => w.sts[i] === 1).length ? ' – ' + c.students.filter((st, i) => w.sts[i] === 1).map(st => escHtml(st.name)).join(', ') : ''}</li>`).join('')}</ol>
<h2 style="font-size:16px">Vanligaste felen</h2><ol>${A.misList.map(m => `<li>${escHtml(m.diagnosis)} <i>(${escHtml(m.skillName)}, ${m.students} elever)</i></li>`).join('')}</ol>
</body></html>`;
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

            player.pos.addScaledVector(dir, player.speed * dt);
            player.pos.x = THREE.MathUtils.clamp(player.pos.x, -35.5, 35.5);
            player.pos.z = THREE.MathUtils.clamp(player.pos.z, -35.5, 35.5);

            // Sidokollision: man kan inte gå in i en plattform, bara hoppa upp på den
            const feetNow = player.pos.y - player.eyeHeight;
            for (const p of platforms) {
                if (feetNow >= p.topY - 0.45) continue;
                const r = 0.45;
                const x0 = p.minX - r, x1 = p.maxX + r, z0 = p.minZ - r, z1 = p.maxZ + r;
                if (player.pos.x > x0 && player.pos.x < x1 && player.pos.z > z0 && player.pos.z < z1) {
                    const pen = [player.pos.x - x0, x1 - player.pos.x, player.pos.z - z0, z1 - player.pos.z];
                    const i = pen.indexOf(Math.min(...pen));
                    if (i === 0) player.pos.x = x0; else if (i === 1) player.pos.x = x1;
                    else if (i === 2) player.pos.z = z0; else player.pos.z = z1;
                }
            }

            // Gravity & Platform Landing Physics
            player.vy -= 34 * dt;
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
            player.pos.y = feetY + player.eyeHeight;

            // Moving Security Laser Check (Jump over it!)
            for (const l of lasers) {
                const lz = l.mesh.position.z;
                if (Math.abs(player.pos.x) < 10.8 && Math.abs(player.pos.z - lz) < 0.9 && feetY < 1.35) {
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

            const bob = (player.onGround && dir.lengthSq() > 0.05) ? Math.sin(performance.now() * 0.01) * 0.08 : 0;
            camera.position.set(player.pos.x, player.pos.y + bob, player.pos.z);

            const lookTarget = new THREE.Vector3(
                player.pos.x - Math.sin(player.yaw) * Math.cos(player.pitch) * 10,
                player.pos.y + Math.sin(player.pitch) * 10,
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
                ? (closest.type === 'clue' ? `🔍 SKANNA: ${closest.data.title} (F)` : '⚡ HACKA ENERGIGENERATORN (F)')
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
            const dt = Math.min(clock.getDelta(), 0.05);

            if (appState.started && !appState.modalOpen) {
                updateGame(dt);
            } else if (!appState.started) {
                const t = performance.now() * 0.00025;
                camera.position.set(Math.sin(t) * 32, 18, Math.cos(t) * 32);
                camera.lookAt(0, 6, -28);
            }

            renderer.render(scene, camera);
        }

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.onload = function() {
            buildDistrictScene(getAllLevelsSorted()[0]);
            animate();
        };
})();
