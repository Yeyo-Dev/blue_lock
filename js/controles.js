// controles.js — Controles de teclado, táctiles y control de juegos (gamepad)

// ==========================================
// 4. CONTROLES DE TECLADO, TÁCTILES Y GAMEPAD
// ==========================================
const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
if (isTouchDevice) {
    document.getElementById('touchControls').classList.remove('hidden');
}

let joystickTouchId = null;
let joystickCenter = { x: 0, y: 0 };
const joystickBase = document.getElementById('joystickBase');
const joystickKnob = document.getElementById('joystickKnob');

function resetJoystick() {
    joystickTouchId = null;
    analogJoy.active = false;
    analogJoy.x = 0;
    analogJoy.y = 0;
    keys.w = false; keys.s = false; keys.a = false; keys.d = false;
    joystickKnob.style.transform = `translate(0px, 0px)`;
}

joystickBase.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (joystickTouchId !== null) return;
    const t = e.changedTouches[0];
    joystickTouchId = t.identifier;
    analogJoy.active = true;
    let rect = joystickBase.getBoundingClientRect();
    joystickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    handleTouchMove(t);
}, { passive: false });

window.addEventListener('touchmove', (e) => {
    if (joystickTouchId === null) return;
    for (let t of e.changedTouches) {
        if (t.identifier === joystickTouchId) {
            e.preventDefault();
            handleTouchMove(t);
            break;
        }
    }
}, { passive: false });

function endJoystickIfNeeded(e) {
    if (joystickTouchId === null) return;
    for (let t of e.changedTouches) {
        if (t.identifier === joystickTouchId) {
            resetJoystick();
            break;
        }
    }
}
window.addEventListener('touchend', endJoystickIfNeeded);
window.addEventListener('touchcancel', endJoystickIfNeeded);

function handleTouchMove(touch) {
    let dx = touch.clientX - joystickCenter.x;
    let dy = touch.clientY - joystickCenter.y;
    let dist = Math.hypot(dx, dy);
    let maxRadius = 45;
    if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
        dist = maxRadius;
    }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;

    const deadzone = 7;
    if (dist > deadzone) {
        const mag = Math.min(1, (dist - deadzone) / (maxRadius - deadzone));
        analogJoy.x = (dx / dist) * mag;
        analogJoy.y = (dy / dist) * mag;
    } else {
        analogJoy.x = 0;
        analogJoy.y = 0;
    }

    let threshold = 12;
    keys.w = dy < -threshold;
    keys.s = dy > threshold;
    keys.a = dx < -threshold;
    keys.d = dx > threshold;
}

document.getElementById('touchSwitch').addEventListener('touchstart', (e) => { 
    e.preventDefault(); 
    if (!document.getElementById('touchSwitch').disabled) {
        pendingTouches[' '] = true;
    }
});
const touchSprintBtn = document.getElementById('touchSprint');
touchSprintBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys.Shift = true; });
touchSprintBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys.Shift = false; });
touchSprintBtn.addEventListener('touchcancel', () => { keys.Shift = false; });

// REG gestual: tap = regate aleatorio, mantener + arrastrar = regate dirigido
const touchDribbleBtn = document.getElementById('touchDribble');
let dribbleTouchStart = null;
touchDribbleBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    dribbleTouchStart = { x: t.clientX, y: t.clientY, id: t.identifier };
    dribbleDragDir = null;
    showDragIndicator(t.clientX, t.clientY, 'l');
}, { passive: false });
touchDribbleBtn.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!dribbleTouchStart) return;
    let t = null;
    for (const ct of e.changedTouches) { if (ct.identifier === dribbleTouchStart.id) { t = ct; break; } }
    if (!t) return;
    const dx = t.clientX - dribbleTouchStart.x;
    const dy = t.clientY - dribbleTouchStart.y;
    const mag = Math.hypot(dx, dy);
    const deadzone = 24;
    if (mag > deadzone) {
        const ang = Math.atan2(dy, dx);
        dribbleDragDir = ang;
        updateDragIndicator(dribbleTouchStart.x, dribbleTouchStart.y, ang, Math.min(1, (mag - deadzone) / 60), 'l');
    } else {
        dribbleDragDir = null;
        updateDragIndicator(dribbleTouchStart.x, dribbleTouchStart.y, 0, 0, 'l');
    }
}, { passive: false });
touchDribbleBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (!dribbleTouchStart) return;
    let mine = false;
    for (const ct of e.changedTouches) { if (ct.identifier === dribbleTouchStart.id) { mine = true; break; } }
    if (!mine) return;
    pendingTouches.l = true;
    pendingDribbleDir = dribbleDragDir;   // null = tap simple, ángulo = gesto
    dribbleDragDir = null;
    dribbleTouchStart = null;
    hideDragIndicator();
    if (navigator.vibrate) navigator.vibrate(10);
});
touchDribbleBtn.addEventListener('touchcancel', () => {
    dribbleDragDir = null;
    dribbleTouchStart = null;
    hideDragIndicator();
});

let touchStartPos = { j: null, k: null };
const touchGestureAngle = { j: null, k: null };
let arrowClearTimer = null;
function clearGestureArrows() {
    keys.ArrowUp = false; keys.ArrowDown = false; keys.ArrowLeft = false; keys.ArrowRight = false;
}
function handleActionMove(keyId, touchObj) {
    if (!touchStartPos[keyId]) return;
    let dx = touchObj.clientX - touchStartPos[keyId].x;
    let dy = touchObj.clientY - touchStartPos[keyId].y;
    clearGestureArrows();
    const deadzone = 24;
    let mag = Math.hypot(dx, dy);
    if (mag > deadzone) {
        let angle = Math.atan2(dy, dx);
        if (Math.abs(angle) < Math.PI/4) keys.ArrowRight = true;
        else if (Math.abs(angle) > 3*Math.PI/4) keys.ArrowLeft = true;
        else if (angle > 0) keys.ArrowDown = true;
        else keys.ArrowUp = true;
        touchGestureAngle[keyId] = angle;
        updateDragIndicator(touchStartPos[keyId].x, touchStartPos[keyId].y, angle, Math.min(1, (mag - deadzone) / 60), keyId);
    } else {
        touchGestureAngle[keyId] = null;
        updateDragIndicator(touchStartPos[keyId].x, touchStartPos[keyId].y, 0, 0, keyId);
    }
}
function handleActionEnd(keyId) {
    // Las flechas del gesto se mantienen hasta que la simulación consuma la acción
    // (la sim las limpia al ejecutarla). Red de seguridad: si nadie las consumió, se limpian solas.
    pendingTouches[keyId] = true;
    pendingGestureAngle = touchGestureAngle[keyId];
    touchGestureAngle[keyId] = null;
    touchStartPos[keyId] = null;
    hideDragIndicator();
    if (arrowClearTimer) clearTimeout(arrowClearTimer);
    arrowClearTimer = setTimeout(() => {
        arrowClearTimer = null;
        if (!touchStartPos.j && !touchStartPos.k) { clearGestureArrows(); pendingGestureAngle = null; }
    }, 350);
}
function handleActionCancel(keyId) {
    clearGestureArrows();
    touchGestureAngle[keyId] = null;
    touchStartPos[keyId] = null;
    hideDragIndicator();
}

// Botones de acción estilo FC Mobile: tap = acción, mantener+arrastrar = gesto direccional
function bindActionButton(btnId, keyId) {
    const btn = document.getElementById(btnId);
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        // Arreglo 1.2: cada toque nuevo empieza sin flechas residuales del gesto anterior
        if (arrowClearTimer) { clearTimeout(arrowClearTimer); arrowClearTimer = null; }
        clearGestureArrows();
        pendingGestureAngle = null;
        touchGestureAngle[keyId] = null;
        touchStartPos[keyId] = { x: t.clientX, y: t.clientY, id: t.identifier };
        showDragIndicator(t.clientX, t.clientY, keyId);
        if (keyId === 'k') keys.kDown = true;
    }, { passive: false });
    btn.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
            if (touchStartPos[keyId] && t.identifier === touchStartPos[keyId].id) {
                handleActionMove(keyId, t);
                break;
            }
        }
    }, { passive: false });
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
            if (touchStartPos[keyId] && t.identifier === touchStartPos[keyId].id) {
                handleActionEnd(keyId);
                if (keyId === 'k') { keys.kDown = false; keys.kRel = true; }
                if (navigator.vibrate) navigator.vibrate(12);
                break;
            }
        }
    });
    btn.addEventListener('touchcancel', (e) => {
        for (const t of e.changedTouches) {
            if (touchStartPos[keyId] && t.identifier === touchStartPos[keyId].id) {
                handleActionCancel(keyId);
                if (keyId === 'k') keys.kDown = false;
                break;
            }
        }
    });
}
bindActionButton('touchJ', 'j');
bindActionButton('touchK', 'k');

window.addEventListener('blur', () => {
    keys.Shift = false;
    resetJoystick();
    resetGamepadInput();
});

window.addEventListener('keydown', (e) => {
    let key = e.key === 'Shift' ? 'Shift' : (e.key.startsWith('Arrow') ? e.key : e.key.toLowerCase());
    if (keys.hasOwnProperty(key)) keys[key] = true;
    if (key === 'k') keys.kDown = true;                      // disparo: mantener = cargar
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', (e) => {
    let key = e.key === 'Shift' ? 'Shift' : (e.key.startsWith('Arrow') ? e.key : e.key.toLowerCase());
    if (keys.hasOwnProperty(key)) keys[key] = false;
    if (key === 'k' && keys.kDown) { keys.kDown = false; keys.kRel = true; }   // al soltar se ejecuta el disparo
});

// ==========================================
// 4B. CONTROL DE JUEGOS (Xbox / PlayStation / genérico)
// ==========================================
// Usa la Gamepad API del navegador. El control se detecta al presionar cualquier botón.
// Mapeo (nombres Xbox / PlayStation):
//   Stick izquierdo ........ Mover (analógico: inclinar poco = caminar)
//   Stick derecho / D-pad .. Dirección de la acción especial (= flechas del teclado)
//   A / ✕ .................. J  Pase  (defensa: hombro / salto)
//   B / ○ .................. K  Tiro  (defensa: entrada / salto)
//   X / □ .................. L  Regate (con stick derecho = regate dirigido)
//   Y / △  o  LB / L1 ...... Espacio: cambiar de jugador
//   RT / R2  o  RB / R1 .... Sprint (mantener)
//   Start / Options ........ Pausar / Reanudar
//   Back / Share ........... Cambiar cámara
// Para cambiar un botón, edita GAMEPAD_MAP (los números son del "standard mapping").
const GAMEPAD_MAP = {
    pass:    [0],      // A / ✕
    shoot:   [1],      // B / ○
    dribble: [2],      // X / □
    switch:  [3, 4],   // Y / △, LB / L1
    sprint:  [5, 7],   // RB / R1, RT / R2
    camera:  [8],      // Back / Share
    pause:   [9],      // Start / Options
    dpadUp: 12, dpadDown: 13, dpadLeft: 14, dpadRight: 15,
};
const GAMEPAD_STICK_DEADZONE = 0.22;   // zona muerta del stick izquierdo (0-1)
const GAMEPAD_AIM_DEADZONE = 0.5;      // el stick derecho cuenta como dirección a partir de aquí

let gamepadIndex = null;           // control activo
let gamepadOwnsJoystick = false;   // el stick izquierdo está escribiendo en analogJoy
const gpPrev = {};                 // estado anterior de cada acción (para detectar "recién presionado")
let gpPrevArrows = '';             // flechas que el control tenía activas en el cuadro anterior

function gamepadToast(text) {
    let el = document.getElementById('gamepadToast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'gamepadToast';
        el.style.cssText = 'position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);z-index:60;' +
            'background:rgba(10,15,28,.9);color:#cbd5e1;border:1px solid rgba(34,211,238,.4);border-radius:999px;' +
            'padding:.4rem 1rem;font:700 .8rem Inter,sans-serif;pointer-events:none;transition:opacity .4s;';
        document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 2200);
}

window.addEventListener('gamepadconnected', (e) => {
    if (gamepadIndex === null) gamepadIndex = e.gamepad.index;
    gamepadToast('🎮 Control conectado');
    // Con control no hacen falta los botones táctiles en pantalla
    document.getElementById('touchControls').classList.add('hidden');
});
window.addEventListener('gamepaddisconnected', (e) => {
    if (e.gamepad.index !== gamepadIndex) return;
    resetGamepadInput();
    gamepadIndex = null;
    gamepadToast('🎮 Control desconectado');
    if (isTouchDevice) document.getElementById('touchControls').classList.remove('hidden');
});

function resetGamepadInput() {
    if (gamepadOwnsJoystick) {
        analogJoy.active = false; analogJoy.x = 0; analogJoy.y = 0;
        gamepadOwnsJoystick = false;
    }
    if (gpPrev.sprint) keys.Shift = false;
    if (gpPrev.pass) keys.j = false;
    if (gpPrev.shoot) keys.k = false;
    if (gpPrev.dribble) keys.l = false;
    if (gpPrevArrows) { clearGestureArrows(); gpPrevArrows = ''; }
    for (const k in gpPrev) gpPrev[k] = false;
}

function getActiveGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    if (gamepadIndex !== null && pads[gamepadIndex]) return pads[gamepadIndex];
    for (const p of pads) {             // por si el evento "connected" no llegó
        if (p && p.connected) { gamepadIndex = p.index; return p; }
    }
    return null;
}

function gpButton(pad, list) {
    return list.some(i => pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
}

// Devuelve true solo en el cuadro en que la acción pasa de suelta a presionada
function gpEdge(name, isDown) {
    const pressedNow = isDown && !gpPrev[name];
    gpPrev[name] = isDown;
    return pressedNow;
}
function gpRelease(name, isDown) {
    return !isDown && gpPrev[name];
}

function pollGamepad() {
    requestAnimationFrame(pollGamepad);
    const pad = getActiveGamepad();
    if (!pad || document.hidden) return;
    // Menús: el control mueve el foco (A = OK, B = atrás) y no dispara acciones de juego
    if (typeof MenuNav !== 'undefined' && MenuNav.active()) {
        MenuNav.gamepad(pad, i => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5)));
        for (const [name, list] of Object.entries(GAMEPAD_MAP)) if (Array.isArray(list)) gpPrev[name] = gpButton(pad, list);
        return;
    }

    // --- Stick izquierdo: movimiento analógico ---
    const lx = pad.axes[0] || 0, ly = pad.axes[1] || 0;
    const lMag = Math.hypot(lx, ly);
    if (lMag > GAMEPAD_STICK_DEADZONE) {
        const mag = Math.min(1, (lMag - GAMEPAD_STICK_DEADZONE) / (1 - GAMEPAD_STICK_DEADZONE));
        analogJoy.active = true;
        analogJoy.x = (lx / lMag) * mag;
        analogJoy.y = (ly / lMag) * mag;
        gamepadOwnsJoystick = true;
    } else if (gamepadOwnsJoystick) {
        analogJoy.active = false; analogJoy.x = 0; analogJoy.y = 0;
        gamepadOwnsJoystick = false;
    }

    // --- Stick derecho y D-pad: dirección de acción especial (como las flechas) ---
    const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
    const rMag = Math.hypot(rx, ry);
    const aimAngle = rMag > GAMEPAD_AIM_DEADZONE ? Math.atan2(ry, rx) : null;
    let up = gpButton(pad, [GAMEPAD_MAP.dpadUp]), down = gpButton(pad, [GAMEPAD_MAP.dpadDown]);
    let left = gpButton(pad, [GAMEPAD_MAP.dpadLeft]), right = gpButton(pad, [GAMEPAD_MAP.dpadRight]);
    if (aimAngle !== null) {
        if (Math.abs(aimAngle) < Math.PI / 4) right = true;
        else if (Math.abs(aimAngle) > 3 * Math.PI / 4) left = true;
        else if (aimAngle > 0) down = true;
        else up = true;
    }
    const arrows = (up ? 'U' : '') + (down ? 'D' : '') + (left ? 'L' : '') + (right ? 'R' : '');
    if (arrows !== gpPrevArrows) {   // solo escribe cuando cambia, para no pelear con el teclado
        keys.ArrowUp = up; keys.ArrowDown = down; keys.ArrowLeft = left; keys.ArrowRight = right;
        gpPrevArrows = arrows;
    }

    // --- Botones de acción (J / K / L): igual que el teclado, más un "toque" que no se pierde ---
    const actions = [['pass', 'j'], ['shoot', 'k'], ['dribble', 'l']];
    for (const [name, key] of actions) {
        const down = gpButton(pad, GAMEPAD_MAP[name]);
        if (gpRelease(name, down)) {
            keys[key] = false;
            if (key === 'k' && keys.kDown) { keys.kDown = false; keys.kRel = true; pendingGestureAngle = aimAngle; }   // soltar = disparar
        }
        if (gpEdge(name, down)) {
            if (key === 'k') keys.kDown = true;
            keys[key] = true;
            pendingTouches[key] = true;
            if (key === 'l') {
                pendingDribbleDir = aimAngle;          // null = regate normal
            } else {
                pendingGestureAngle = aimAngle;        // ángulo exacto del stick derecho
                // Si nadie lo usó (p. ej. no tenías el balón), se descarta para no afectar la próxima jugada
                setTimeout(() => { if (pendingGestureAngle === aimAngle && !gpPrev.pass && !gpPrev.shoot) pendingGestureAngle = null; }, 350);
            }
        }
    }

    // --- Sprint (mantener) ---
    const sprintDown = gpButton(pad, GAMEPAD_MAP.sprint);
    if (sprintDown !== !!gpPrev.sprint) keys.Shift = sprintDown;
    gpPrev.sprint = sprintDown;

    // --- Cambiar de jugador ---
    if (gpEdge('switch', gpButton(pad, GAMEPAD_MAP.switch))) {
        const sw = document.getElementById('touchSwitch');
        if (!sw || !sw.disabled) pendingTouches[' '] = true;
    }

    // --- Pausa y cámara (simulan el clic en los botones del marcador) ---
    if (gpEdge('pause', gpButton(pad, GAMEPAD_MAP.pause))) {
        const btn = document.getElementById('pauseBtn');
        if (btn && !btn.classList.contains('hidden')) btn.click();
    }
    if (gpEdge('camera', gpButton(pad, GAMEPAD_MAP.camera))) {
        document.getElementById('camBtn').click();
    }
}
requestAnimationFrame(pollGamepad);
