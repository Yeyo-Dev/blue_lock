// config.js — Constantes del juego y mapeo 2D -> 3D
let allowDupes = true; // permitir repetir jugadores (en un mismo equipo y entre equipos)

// ==========================================
// 1. CONSTANTES DE JUEGO Y MAPEO 2D -> 3D
// ==========================================
// Dimensiones de la cancha: cambian según el modo (ver applyFieldForMode en estadio.js)
let FIELD_WIDTH = 800;
let FIELD_HEIGHT = 450;
let GOAL_WIDTH = 120;
let GOAL_Y_START = (FIELD_HEIGHT - GOAL_WIDTH) / 2; // 165
let GOAL_Y_END = GOAL_Y_START + GOAL_WIDTH;        // 285
let GOAL_Z_MAX = 35;                                // altura máxima de balón que cuenta como gol (travesaño)
const FIELD_PRESETS = {
    small: { w: 800,  h: 450, g: 120 },   // 2v2, 3v3, 4v4, test
    '5':   { w: 920,  h: 510, g: 132 },
    '7':   { w: 1040, h: 570, g: 144 },
    '11':  { w: 1280, h: 720, g: 172 }    // cancha oficial
};
function fieldPresetKey(mode) { return (mode === '5' || mode === '7' || mode === '11') ? mode : 'small'; }

const SCALE = 0.1;
// Reloj del partido: el marcador muestra 90 "segundos" pero el partido dura 5 minutos reales
// (cada segundo del marcador = 3.33 s reales). Se detiene en pausas, goles y saques.
const MATCH_DURATION_SEC = 90 * 60;      // lo que muestra el marcador: 90 minutos de fútbol (en segundos)
const MATCH_REAL_DURATION_SEC = 300;     // lo que dura de verdad
const MATCH_HALF_SEC = MATCH_DURATION_SEC / 2;
const CLOCK_TICK_MS = (MATCH_REAL_DURATION_SEC * 1000) / MATCH_DURATION_SEC; // ≈55.6 ms reales por segundo de partido
// Reloj estilo transmisión: cuenta hacia arriba 00:00 → 90:00 (matchTimer guarda lo que falta)
function formatMatchClock(remainingSec) {
    const elapsed = Math.max(0, MATCH_DURATION_SEC - remainingSec);
    const m = Math.floor(elapsed / 60);
    const sec = elapsed % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
function to3DX(x) { return (x - FIELD_WIDTH / 2) * SCALE; }
function to3DZ(y) { return (y - FIELD_HEIGHT / 2) * SCALE; }
function to3DY(z) { return z * SCALE; }

const keys = { w: false, a: false, s: false, d: false, Shift: false, j: false, k: false, kDown: false, kRel: false, l: false, ' ': false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };
// Cola de pulsaciones táctiles que persisten hasta que la simulación las consuma
const pendingTouches = { ' ': false, j: false, k: false, l: false };
const analogJoy = { active: false, x: 0, y: 0 };
let pendingDribbleDir = null;  // dirección del gesto de regate (rad), consumida al ejecutar
let pendingGestureAngle = null; // ángulo exacto del último gesto de PAS/DIS (rad), consumido al ejecutar
let dribbleDragDir = null;     // dirección actual mientras se arrastra REG

// Indicador visual de gesto (botón + arrastre tipo joystick, estilo FC Mobile)
const dragIndicatorEl = document.getElementById('dragIndicator');
const diLineEl = dragIndicatorEl.querySelector('.di-line');
const diLabelEl = dragIndicatorEl.querySelector('.di-label');
const DRAG_INDICATOR_OFFSET_Y = 72; // se dibuja por encima del pulgar para que no quede tapado

// Qué hará el gesto actual, según quién tiene el balón y hacia dónde mira el jugador activo
function getGestureLabel(keyId, angle, mag) {
    const p = activeBluePlayer;
    if (!p) return '';
    const hasBall = !!(ball && ball.possessor === p);
    if (keyId === 'l') {
        if (!hasBall) return '';
        if (mag <= 0) return 'REGATE';
        const rel = classifyRelativeAngle(angle, p.facingAngle);
        return rel === 'forward' ? 'RAINBOW' : (rel === 'backward' ? 'RULETA' : 'ELÁSTICO');
    }
    if (!hasBall) {
        if (mag <= 0) return keyId === 'j' ? 'CARGA' : 'ENTRADA';
        return keyId === 'j' ? 'CABEZAZO' : 'SALTO';
    }
    if (mag <= 0) return keyId === 'j' ? 'PASE' : 'TIRO';
    const rel = classifyRelativeAngle(angle, p.aimAngle);
    if (rel === 'backward') return 'AMAGO';
    if (keyId === 'j') return rel === 'forward' ? 'GLOBO' : 'PASE CON EFECTO';
    return rel === 'forward' ? 'TIRO GLOBO' : 'TIRO CON EFECTO';
}

function showDragIndicator(x, y, keyId = null) {
    dragIndicatorEl.style.display = 'block';
    updateDragIndicator(x, y, 0, 0, keyId);
}
function updateDragIndicator(x, y, angle, mag, keyId = null) {
    dragIndicatorEl.style.left = x + 'px';
    dragIndicatorEl.style.top = Math.max(60, y - DRAG_INDICATOR_OFFSET_Y) + 'px';
    diLineEl.style.width = (26 + mag * 52) + 'px';
    diLineEl.style.transform = `rotate(${angle}rad)`;
    diLineEl.style.background = mag > 0 ? 'rgba(56, 189, 248, 0.95)' : 'rgba(255, 255, 255, 0.4)';
    const label = keyId ? getGestureLabel(keyId, angle, mag) : '';
    if (diLabelEl.textContent !== label) diLabelEl.textContent = label;
    diLabelEl.classList.toggle('is-gesture', mag > 0);
}
function hideDragIndicator() {
    dragIndicatorEl.style.display = 'none';
}

// Cuánto se cierra la rosca por frame (0.035 era demasiado cerrada). Menor = arco más abierto y progresivo.
const CURVE_K = 0.018;
