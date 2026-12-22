// fx-y-preferencias.js — Efectos visuales, velocidad y preferencias guardadas

// ==========================================
// 10. GESTIÓN DEL PARTIDO, ROSTER Y PREFERENCIAS
// ==========================================
let ball;
let players = [];
let score = { blue: 0, red: 0 };
let isPaused = true;
let activeBluePlayer = null;
let manualOverride = false;
let blueTeamSetup = [];

let staminaPickups = [];
let pickupTimer = 0;
let currentMode = '3';
let aiVsAi = false;   // IA vs IA: ambos equipos los controla la IA (sirve para observar cualquier modo)
let currentDifficulty = 'facil';
// Dificultad: facil (antes Amistoso), medio (antes Competencia), dificil (rival presiona, intercepta y combina más)
function normalizeDifficulty(v) { return v === 'amistoso' ? 'facil' : (v === 'competencia' ? 'medio' : v); }
function hardAI(p) { return currentDifficulty === 'dificil' && (aiVsAi || (p && p.team === 'red')); }

let gameSpeed = 0.35;
// Estamina: ajustes de ritmo de cansancio
const STAMINA = { sprint: 0.6, jogRecover: 0.3, lockLow: 28, lockHigh: 55 };
// sprint = multiplicador del gasto al correr · jogRecover = parte de la recuperación que se obtiene trotando
// lockLow/lockHigh = la IA deja de esprintar bajo lockLow y vuelve a hacerlo sobre lockHigh
let frameRemainder = 0;
// Conversión de probabilidades: referencia = 21 updates/s (60 × gameSpeed 0.35)
function frameProbToPerSec(pFrame) { return 1 - Math.pow(1 - Math.min(0.999, pFrame), 21); }
function perSecToFrameProb(pSec) { const sps = Math.max(1, 60 * gameSpeed); return 1 - Math.pow(1 - Math.min(0.999999, pSec), 1 / sps); }

const passLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const passLinePoints = [new THREE.Vector3(), new THREE.Vector3()];
const passLine3D = new THREE.Line(passLineGeo, new THREE.LineBasicMaterial({ color: 0x4ade80 }));
passLine3D.visible = false;
scene.add(passLine3D);

const passRing3D = new THREE.Mesh(
    new THREE.RingGeometry(1.3, 1.6, 28),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
);
passRing3D.rotation.x = -Math.PI / 2;
passRing3D.position.y = 0.05;
passRing3D.visible = false;
scene.add(passRing3D);

// Zonas de Depredador/Genio (círculos rojos en el piso, mismo estilo que la marca de pase)
const predRings3D = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 36), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.visible = false; scene.add(m); return m;
});

// Sistema de FX: ondas de choque expansivas (regates, entradas, goles)
const fxShockwaves = [];
function spawnShockwave(x2d, y2d, colorHex = 0xfbbf24) {
    const m = new THREE.Mesh(
        SharedGeo.dribbleRing,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(to3DX(x2d), 0.08, to3DZ(y2d));
    scene.add(m);
    fxShockwaves.push({ mesh: m, life: 26, maxLife: 26 });
}
function updateFX3D() {
    for (let i = fxShockwaves.length - 1; i >= 0; i--) {
        const fx = fxShockwaves[i];
        fx.life--;
        const p = 1 - fx.life / fx.maxLife;
        const s = 0.6 + p * 2.6;
        fx.mesh.scale.set(s, s, 1);
        fx.mesh.material.opacity = 0.8 * (1 - p);
        if (fx.life <= 0) {
            scene.remove(fx.mesh);
            fx.mesh.material.dispose();
            fxShockwaves.splice(i, 1);
        }
    }
}

const modeSelect = document.getElementById('modeSelect');
const difficultySelect = document.getElementById('difficultySelect');
const kitSelect = document.getElementById('kitSelect');
const rivalKitSelect = document.getElementById('rivalKitSelect');

// Llena los dos selectores de uniforme desde KitSystem.catalog, agrupados
function populateKitSelects() {
    const groups = [
        ['Trajes de entrenamiento', k => k.type === 'training'],
        ['Equipos', k => k.type !== 'training']
    ];
    for (const sel of [kitSelect, rivalKitSelect]) {
        sel.querySelectorAll('optgroup').forEach(g => g.remove());
        for (const [label, test] of groups) {
            const og = document.createElement('optgroup');
            og.label = label;
            Object.values(KitSystem.catalog).filter(test).forEach(k => {
                const opt = document.createElement('option');
                opt.value = k.id;
                opt.textContent = k.name;
                og.appendChild(opt);
            });
            sel.appendChild(og);
        }
    }
}

// Un uniforme elegido por un equipo queda bloqueado para el otro
function syncKitLocks() {
    for (const opt of rivalKitSelect.options) {
        const taken = opt.value === KitSystem.currentKitId;
        opt.disabled = taken;
        opt.textContent = (KitSystem.catalog[opt.value] ? KitSystem.catalog[opt.value].name : opt.textContent.replace(' 🔒', '')) + (taken ? ' 🔒' : '');
    }
    for (const opt of kitSelect.options) {
        const taken = KitSystem.rivalKitSelection !== 'auto' && opt.value === KitSystem.rivalKitSelection;
        opt.disabled = taken;
        opt.textContent = KitSystem.catalog[opt.value].name + (taken ? ' 🔒' : '');
    }
}
populateKitSelects();
kitSelect.value = KitSystem.currentKitId;
rivalKitSelect.value = KitSystem.rivalKitSelection;
const slotsContainer = document.getElementById('slotsContainer');
const preMatchMenu = document.getElementById('preMatchMenu');
let rivalTeamSetup = [];
let rivalTeamId = 'custom';   // 'custom' = Personalizado (eliges a cada rival)
let rivalTeamReplacements = [];

const defaultStarterIds = ['isagi', 'bachira', 'nagi', 'chigiri', 'kunigami', 'reo', 'aiku'];

const STORAGE_KEY = 'bluelock_dreams_3d_prefs_v1';
let savedSlotIds = null;
let savedSubId = null;
let savedSubIds = [];

function saveUserPreferences() {
    // Eliminatorias no pisa tus preferencias del modo libre
    if (typeof Elim !== 'undefined' && (Elim.setupOn || Elim.running)) return;
    try {
        const slotSelects = document.querySelectorAll('.player-slot');
        const squadIds = slotSelects.length > 0
            ? Array.from(slotSelects).map(s => s.value)
            : (savedSlotIds || defaultStarterIds);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            mode: currentMode,
            difficulty: currentDifficulty,
            kit: KitSystem.currentKitId,
            rivalKit: KitSystem.rivalKitSelection,
            squad: squadIds,
            rivalTeam: rivalTeamId,
            subId: savedSubId,
            subIds: blueBench.map(c => c.id)
        }));
    } catch (_) {}
}

function loadUserPreferences() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const prefs = JSON.parse(raw);
        if (prefs.mode && ['2', '3', '4', '5', '7', '11', 'test', 'test3v3'].includes(prefs.mode)) {
            currentMode = prefs.mode === 'test3v3' ? '3' : prefs.mode;
            modeSelect.value = prefs.mode;
        }
        const _pd = normalizeDifficulty(prefs.difficulty);
        if (_pd && ['facil', 'medio', 'dificil'].includes(_pd)) {
            currentDifficulty = _pd;
            difficultySelect.value = _pd;
        }
        const savedKit = KitSystem.normalizeKitId(prefs.kit, 'blue');
        if (savedKit && KitSystem.catalog[savedKit]) {
            KitSystem.currentKitId = savedKit;
            kitSelect.value = savedKit;
        }
        const savedRivalKit = KitSystem.normalizeKitId(prefs.rivalKit, 'red');
        if (savedRivalKit && (savedRivalKit === 'auto' || KitSystem.catalog[savedRivalKit])) {
            // Si coincide con el tuyo (preferencias viejas), vuelve a Automático
            KitSystem.rivalKitSelection = (savedRivalKit === KitSystem.currentKitId) ? 'auto' : savedRivalKit;
            rivalKitSelect.value = KitSystem.rivalKitSelection;
        }
        if (Array.isArray(prefs.squad) && prefs.squad.length > 0) {
            savedSlotIds = prefs.squad;
        }
        if (typeof prefs.rivalTeam === 'string') rivalTeamId = prefs.rivalTeam;
        if (typeof prefs.subId === 'string' && characterDB[prefs.subId]) savedSubId = prefs.subId;
        if (Array.isArray(prefs.subIds)) savedSubIds = prefs.subIds.filter(id => characterDB[id]);
    } catch (_) {}
}
loadUserPreferences();
syncKitLocks();

document.getElementById('controlSelect').addEventListener('change', e => { aiVsAi = e.target.value === 'ai'; });
modeSelect.addEventListener('change', (e) => {
    currentMode = e.target.value;
    blueTeamId = 'custom'; bluePresetRoles = null; rivalGkId = null;
    const expected = modeCount(currentMode);
    if (!savedSlotIds || savedSlotIds.length !== expected) savedSlotIds = null;
    rivalTeamSetup = [];
    if (rivalTeamId !== 'custom' && !getRivalTeamById(rivalTeamId)) {
        const first = getRivalTeamList()[0];
        rivalTeamId = first ? first.id : 'custom';
    }
    generateSlots();
    saveUserPreferences();
});

difficultySelect.addEventListener('change', (e) => {
    currentDifficulty = e.target.value;
    saveUserPreferences();
});

kitSelect.addEventListener('change', (e) => {
    KitSystem.currentKitId = e.target.value;
    syncKitLocks();
    saveUserPreferences();
    if (typeof CharPreview !== 'undefined' && CharPreview) CharPreview.refresh();
});

rivalKitSelect.addEventListener('change', (e) => {
    KitSystem.rivalKitSelection = e.target.value;
    syncKitLocks();
    saveUserPreferences();
});

document.getElementById('randomSquadBtn').addEventListener('click', () => {
    savedSlotIds = null;
    generateSlots(true);
});

document.getElementById('randomRivalBtn').addEventListener('click', () => {
    rivalTeamId = 'custom';
    saveUserPreferences();
    buildDefaultRivalSetup(true);
    renderRivalSlots();
    drawFormationPreview();
});

function getFieldRoster() {
    const all = sortByName(Object.values(characterDB).filter(c => !c.isGK));
    // En Eliminatorias no se puede elegir al NPC ni al Top 5 Mundial (rival de la final)
    if (typeof Elim !== 'undefined' && Elim.setupOn) {
        return all.filter(c => !c.isNpc && !ELIM_FINAL_IDS.includes(c.id));
    }
    return all;
}
