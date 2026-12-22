// repeticion.js — Repetición instantánea del gol (buffer circular de instantáneas + 3 cámaras)
//
// Cada update() de la simulación guarda una "instantánea" (posición, pose y animación de los 22 jugadores y del balón)
// en un buffer circular. Tras el gol el buffer se congela, se juega el festejo y, al terminar, se reproduce el clip
// con las 3 cámaras del juego (TV, seguimiento, aérea). Después se hace el saque normal.
//
// No se re-simula: se escriben las instantáneas en los objetos Player/Ball y el render normal los dibuja.
const REPLAY = {
    enabled: true,
    capacity: 200,        // instantáneas en el buffer (~9 s de juego a gameSpeed 0.35)
    clipFrames: 120,      // cuántas se usan en la repetición (las últimas)
    celebFrames: 10,      // instantáneas extra del inicio del festejo (1 cada 3 pasos)
    // Cámara (cameraMode), rate = instantáneas por paso de 60 Hz, tail = solo las últimas N (0 = clip completo)
    segments: [
        { cam: 0, rate: 0.6, tail: 0,  label: 'Cámara TV' },
        { cam: 1, rate: 0.5, tail: 0,  label: 'Seguimiento' },
        { cam: 2, rate: 0.25, tail: 60, label: 'Aérea · cámara lenta' }
    ]
};

const Replay = (function () {
    const NUM = ['x', 'y', 'z', 'vx', 'vy', 'facingAngle', 'animFrame', 'isDribbling', 'actionTimer', 'dribbleType',
        'kickAngle', 'aimAngle', 'tackleAngle', 'impactAngle', 'diveAngle', 'wallPassRunTimer', 'synergyPulseTimer', 'celebrateEnd', 'stamina'];
    const LERP = new Set(['x', 'y', 'z', 'animFrame']);        // se interpolan; los demás toman el frame anterior
    const ANGLE_LERP = new Set(['facingAngle']);                // interpolación por el camino corto
    const NN = NUM.length;
    const PSTRIDE = NN + 4;      // + isActive, defWallActive, visualState, celebPose
    const BSTRIDE = 8;           // x y z vx vy vz possessorIdx curveActive
    const strTable = [''];       // texto → índice (visualState / celebPose)
    const strIdx = {};
    const intern = s => { s = s || ''; let i = strIdx[s]; if (i === undefined) { i = strTable.length; strTable.push(s); strIdx[s] = i; } return i; };

    let buf = null, np = 0, frameSize = 0, head = 0, count = 0;
    let playersRef = null;
    let celebTaken = 0, celebStep = 0;
    let active = false, onDone = null;
    let segI = 0, pos = 0, segStart = 0, segEnd = 0, clipLen = 0, clipStart = 0;
    let savedCam = 0, savedActive = null, overlay = null;

    function ensure() {
        if (!playersRef || playersRef !== players || np !== players.length) {
            np = players.length; playersRef = players;
            frameSize = np * PSTRIDE + BSTRIDE;
            buf = new Float32Array(REPLAY.capacity * frameSize);
            head = 0; count = 0;
        }
    }

    function write(slot) {
        const o = slot * frameSize;
        for (let i = 0; i < np; i++) {
            const p = players[i], b = o + i * PSTRIDE;
            for (let k = 0; k < NN; k++) { const v = p[NUM[k]]; buf[b + k] = (typeof v === 'number' && isFinite(v)) ? v : 0; }
            buf[b + NN] = p.isActive ? 1 : 0;
            buf[b + NN + 1] = p.defWallActive ? 1 : 0;
            buf[b + NN + 2] = intern(p.visualState);
            buf[b + NN + 3] = intern(p.celebPose);
        }
        const bo = o + np * PSTRIDE;
        buf[bo] = ball.x; buf[bo + 1] = ball.y; buf[bo + 2] = ball.z; buf[bo + 3] = ball.vx; buf[bo + 4] = ball.vy; buf[bo + 5] = ball.vz;
        buf[bo + 6] = ball.possessor ? players.indexOf(ball.possessor) : -1;
        buf[bo + 7] = 0;
    }

    function push() {
        ensure();
        write(head);
        head = (head + 1) % REPLAY.capacity;
        if (count < REPLAY.capacity) count++;
    }

    // idx 0 = la más antigua del clip
    function slotOf(i) { return (head - clipLenAll() + i + REPLAY.capacity * 2) % REPLAY.capacity; }
    function clipLenAll() { return count; }

    function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }

    // Escribe en los objetos la instantánea fraccionaria `f` (índice dentro del clip)
    function apply(f) {
        const i0 = Math.max(0, Math.min(clipLen - 1, Math.floor(f)));
        const i1 = Math.min(clipLen - 1, i0 + 1);
        const t = Math.max(0, Math.min(1, f - i0));
        const s0 = slotOf(clipStart + i0) * frameSize, s1 = slotOf(clipStart + i1) * frameSize;
        for (let i = 0; i < np; i++) {
            const p = players[i], a = s0 + i * PSTRIDE, b = s1 + i * PSTRIDE;
            for (let k = 0; k < NN; k++) {
                const key = NUM[k];
                if (LERP.has(key)) p[key] = buf[a + k] + (buf[b + k] - buf[a + k]) * t;
                else if (ANGLE_LERP.has(key)) p[key] = lerpAngle(buf[a + k], buf[b + k], t);
                else p[key] = buf[a + k];
            }
            p.isActive = false;                      // sin anillo de jugador activo durante la repetición
            p.defWallActive = buf[a + NN + 1] > 0;
            p.visualState = strTable[buf[a + NN + 2]] || 'idle';
            p.celebPose = strTable[buf[a + NN + 3]] || null;
        }
        const ao = s0 + np * PSTRIDE, bo = s1 + np * PSTRIDE;
        ball.x = buf[ao] + (buf[bo] - buf[ao]) * t;
        ball.y = buf[ao + 1] + (buf[bo + 1] - buf[ao + 1]) * t;
        ball.z = buf[ao + 2] + (buf[bo + 2] - buf[ao + 2]) * t;
        ball.vx = buf[ao + 3]; ball.vy = buf[ao + 4]; ball.vz = buf[ao + 5];
        const pi = buf[ao + 6];
        ball.possessor = pi >= 0 ? players[pi] : null;
        ball.curveActive = false;
    }

    function buildOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'replayOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:35;display:none;touch-action:none;cursor:pointer;pointer-events:auto';
        overlay.innerHTML = `
            <div style="position:absolute;top:calc(env(safe-area-inset-top) + 74px);left:12px;display:flex;align-items:center;gap:8px;background:rgba(127,29,29,.88);color:#fff;font-weight:900;letter-spacing:.12em;font-size:13px;padding:5px 12px;border-radius:6px;border:1px solid #fca5a5">
                <span style="width:9px;height:9px;border-radius:50%;background:#fff;animation:rpBlink 1s infinite"></span>REPETICIÓN
                <span id="rpCam" style="font-weight:700;letter-spacing:.04em;opacity:.85"></span>
            </div>
            <div style="position:absolute;bottom:calc(env(safe-area-inset-bottom) + 14px);left:50%;transform:translateX(-50%);color:#e2e8f0;font-size:11px;font-weight:700;background:rgba(15,23,42,.7);padding:4px 12px;border-radius:99px">Toca / Espacio para saltar</div>
            <div style="position:absolute;bottom:0;left:0;height:4px;width:100%;background:rgba(255,255,255,.12)"><div id="rpBar" style="height:100%;width:0;background:#ef4444"></div></div>`;
        const st = document.createElement('style');
        st.textContent = '@keyframes rpBlink{0%,100%{opacity:1}50%{opacity:.2}}';
        document.head.appendChild(st);
        document.body.appendChild(overlay);
        overlay.addEventListener('pointerdown', e => { e.preventDefault(); skip(); });
        window.addEventListener('keydown', e => { if (active && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) { e.preventDefault(); skip(); } }, true);
        return overlay;
    }

    function setSegment(i) {
        segI = i;
        const seg = REPLAY.segments[i];
        segStart = seg.tail ? Math.max(0, clipLen - seg.tail) : 0;
        segEnd = clipLen - 1;
        pos = segStart;
        cameraMode = seg.cam;
        apply(pos);
        // Cámara ya colocada en la primera instantánea (sin deslizarse desde otra toma)
        if (ball) for (let k = 0; k < 60; k++) updateCamera3D();
        document.getElementById('rpCam').textContent = `· ${seg.label} (${i + 1}/${REPLAY.segments.length})`;
    }

    function start(done) {
        onDone = done;
        if (playersRef !== players || np !== players.length || !ball || count < 2) { if (done) done(); return; }   // los jugadores cambiaron: no hay clip válido
        clipLen = Math.min(count, REPLAY.clipFrames + REPLAY.celebFrames);
        clipStart = count - clipLen;
        savedCam = cameraMode; savedActive = activeBluePlayer;
        activeBluePlayer = null;
        active = true;
        buildOverlay().style.display = 'block';
        setSegment(0);
    }

    function finish() {
        if (!active) return;
        active = false;
        overlay.style.display = 'none';
        cameraMode = savedCam; activeBluePlayer = savedActive;
        // Descarta acciones tocadas durante la repetición
        if (typeof pendingTouches === 'object') for (const k in pendingTouches) pendingTouches[k] = false;
        const cb = onDone; onDone = null;
        if (cb) cb();
    }

    function skip() { finish(); }

    // Un paso de 60 Hz mientras dura la repetición
    function step() {
        if (playersRef !== players || np !== players.length) { finish(); return; }
        const seg = REPLAY.segments[segI];
        pos += seg.rate;
        if (pos >= segEnd) {
            if (segI + 1 < REPLAY.segments.length) { setSegment(segI + 1); return; }
            finish();
            return;
        }
        apply(pos);
        const total = REPLAY.segments.length;
        const frac = (segI + (pos - segStart) / Math.max(1, segEnd - segStart)) / total;
        document.getElementById('rpBar').style.width = (frac * 100).toFixed(1) + '%';
    }

    return {
        get active() { return active; },
        get frames() { return count; },
        clear() { head = 0; count = 0; celebTaken = 0; celebStep = 0; },
        // Cada update() de la simulación (juego en marcha)
        capture() {
            if (!REPLAY.enabled || active || !ball || !players.length) return;
            if (celebrationState.active) return;
            push();
        },
        // Pasos del festejo: una instantánea cada 3 pasos, solo al inicio
        captureCelebration() {
            if (!REPLAY.enabled || active || !ball) return;
            if (celebStep++ % 3 === 0 && celebTaken < REPLAY.celebFrames) { celebTaken++; push(); }
        },
        beginCelebration() { celebTaken = 0; celebStep = 0; },
        canPlay() { return REPLAY.enabled && count >= 30 && !isMatchEnded; },
        start, step, skip
    };
})();

(function () { const c = document.getElementById('replayChk'); if (c) c.addEventListener('change', () => { REPLAY.enabled = c.checked; }); })();
