// control-remoto.js — Celulares como control (vía servidor.js + pad.html)
// El equipo AZUL usa las mismas entradas globales que teclado/gamepad (keys, analogJoy, pendingTouches).
// El equipo ROJO tiene sus propias entradas (REMOTE.red) para que un segundo celular lo controle.
const _KEYS1 = keys, _JOY1 = analogJoy, _PT1 = pendingTouches;   // alias para Player.update (ver jugador.js)

function _newInput() {
    return {
        keys: { w: false, a: false, s: false, d: false, Shift: false, j: false, k: false, kDown: false, kRel: false, l: false, ' ': false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false },
        joy: { active: false, x: 0, y: 0 },
        touches: { ' ': false, j: false, k: false, l: false }
    };
}
const REMOTE = {
    ws: null, enabled: false,
    blue: { connected: false, prev: 0, ..._newInput() },
    red:  { connected: false, prev: 0, ..._newInput() }
};
// El azul comparte la entrada global; el rojo usa la propia
REMOTE.blue.keys = _KEYS1; REMOTE.blue.joy = _JOY1; REMOTE.blue.touches = _PT1;

const _remArrowTimers = { blue: null, red: null };
function remoteArrows(R, team, ang) {
    const k = R.keys; k.ArrowUp = k.ArrowDown = k.ArrowLeft = k.ArrowRight = false;
    if (ang === null) return;
    if (Math.abs(ang) < Math.PI / 4) k.ArrowRight = true;
    else if (Math.abs(ang) > 3 * Math.PI / 4) k.ArrowLeft = true;
    else if (ang > 0) k.ArrowDown = true; else k.ArrowUp = true;
    clearTimeout(_remArrowTimers[team]);
    _remArrowTimers[team] = setTimeout(() => { k.ArrowUp = k.ArrowDown = k.ArrowLeft = k.ArrowRight = false; }, 350);
}

// Mensajes de pad.html: estado continuo {x,y,sp} y eventos {t:'act'|'sw'|'pause'} (igual que el control táctil de la pantalla)
function remoteApply(m) {
    const team = m.s === 'red' ? 'red' : 'blue';
    if (typeof MenuNav !== 'undefined' && MenuNav.active() && m.t !== 'who') { MenuNav.remote(m, team); return; }   // en menús, el celular navega
    const R = REMOTE[team];
    if (m.t === 'pause') { document.getElementById('pauseBtn').click(); return; }
    if (m.t === 'sw') { if (typeof Replay !== 'undefined' && Replay.active) { Replay.skip(); return; } R.touches[' '] = true; return; }
    if (m.t === 'g') { remoteGesture(R, team, m); return; }
    if (m.t === 'kd') { R.keys.kDown = true; return; }      // el botón DIS se está manteniendo (carga)
    if (m.t === 'act') {                                   // tap al soltar, con gesto opcional (ángulo en rad)
        const ang = (typeof m.a === 'number') ? m.a : null;
        if (m.k === 'l') { pendingDribbleDir = ang; R.touches.l = true; }
        else if (m.k === 'j' || m.k === 'k') { pendingGestureAngle = ang; remoteArrows(R, team, ang); R.touches[m.k] = true; if (m.k === 'k') { R.keys.kDown = false; R.keys.kRel = true; } }
        return;
    }
    if (typeof m.x !== 'number') return;
    const mag = Math.hypot(m.x, m.y);
    R.joy.active = mag > 0.05; R.joy.x = R.joy.active ? m.x : 0; R.joy.y = R.joy.active ? m.y : 0;
    R.keys.w = m.y < -0.4; R.keys.s = m.y > 0.4; R.keys.a = m.x < -0.4; R.keys.d = m.x > 0.4;
    R.keys.Shift = !!m.sp;
}

// Gestos del celular: el significado depende de si tienes el balón
function remoteGesture(R, team, m) {
    const P = team === 'red' ? (typeof activeRedPlayer !== 'undefined' ? activeRedPlayer : null) : (typeof activeBluePlayer !== 'undefined' ? activeBluePlayer : null);
    if (!P) return;
    const hasBall = ball.possessor === P;
    const aim = typeof P.aimAngle === 'number' ? P.aimAngle : (team === 'blue' ? 0 : Math.PI);
    const ang = (typeof m.a === 'number') ? m.a : null;
    const airNear = !ball.possessor && ball.z > 5 && distance(P.x, P.y, ball.x, ball.y) < 170;
    if (m.g === 'tap') {
        if (hasBall) { pendingGestureAngle = null; R.touches.j = true; }          // pase
        else if (typeof Replay !== 'undefined' && Replay.active) Replay.skip();
        else R.touches[' '] = true;                                              // cambiar de jugador
    } else if (m.g === 'swipe') {
        if (hasBall) {
            // adelante/atrás = tiro recto; izquierda/derecha respecto a hacia dónde apuntas = rosca
            let a = null;
            if (ang !== null) { const rel = classifyRelativeAngle(ang, aim); if (rel === 'left' || rel === 'right') a = ang; else a = null; }
            pendingGestureAngle = a === null ? null : a;
            if (a === null) { R.keys.ArrowUp = R.keys.ArrowDown = R.keys.ArrowLeft = R.keys.ArrowRight = false; } else remoteArrows(R, team, a);
            R.keys.kDown = false; R.keys.kRel = true;
        } else if (airNear && ang !== null) {                                    // cabezazo / chilena hacia donde deslizas
            pendingGestureAngle = ang; remoteArrows(R, team, ang); R.touches.j = true; R.keys.kDown = false;
        } else {                                                                 // entrada
            R.keys.kDown = false; R.keys.ArrowUp = R.keys.ArrowDown = R.keys.ArrowLeft = R.keys.ArrowRight = false; R.touches.k = true;
        }
    } else if (m.g === 'lob') {
        if (hasBall) { pendingGestureAngle = aim; remoteArrows(R, team, aim); R.keys.kDown = false; R.keys.kRel = true; }   // tiro con globo
        else remoteGesture(R, team, { g: 'swipe', a: m.a });
    } else if (m.g === 'feint') {
        R.keys.kDown = false;
        if (hasBall) feintBait(P);
    }
}

function remoteReset(R) {
    R.prev = 0; R.joy.active = false; R.joy.x = 0; R.joy.y = 0;
    for (const k in R.keys) R.keys[k] = false;
}

// Dos celulares conectados (azul + rojo) => modo PVP automático
let _pvpAuto = false;
function remotePvpCheck() {
    const sel = document.getElementById('controlSelect'); if (!sel) return;
    const both = REMOTE.blue.connected && REMOTE.red.connected;
    if (both && sel.value !== 'pvp' && sel.value !== 'ai') {
        sel.value = 'pvp'; _pvpAuto = true; sel.dispatchEvent(new Event('change'));
        if (typeof gamepadToast === 'function') gamepadToast('👥 Dos celulares: modo PVP');
    } else if (!both && _pvpAuto && sel.value === 'pvp') {
        sel.value = 'human'; _pvpAuto = false; sel.dispatchEvent(new Event('change'));
    }
}

function remoteUpdateUI() {
    remotePvpCheck();
    const e = id => document.getElementById(id);
    if (!e('remBlueSt')) return;
    e('remBlueSt').textContent = REMOTE.blue.connected ? '✅ Conectado' : '⏳ Esperando…';
    e('remRedSt').textContent = REMOTE.red.connected ? '✅ Conectado' : '⏳ Esperando…';
    e('remoteBtn').textContent = '📱' + ((REMOTE.blue.connected || REMOTE.red.connected) ? ' ✔' : '');
}

function remoteConnect() {
    if (!/^https?:$/.test(location.protocol)) return false;        // abierto como archivo: no hay servidor
    try {
        const ws = new WebSocket('ws://' + location.host + '/ws?role=host');
        REMOTE.ws = ws;
        ws.onopen = () => { REMOTE.enabled = true; };
        ws.onmessage = ev => {
            let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
            if (m.t === 'join') { REMOTE[m.s].connected = true; remoteUpdateUI(); if (typeof gamepadToast === 'function') gamepadToast('📱 Celular ' + (m.s === 'red' ? 'ROJO' : 'AZUL') + ' conectado'); return; }
            if (m.t === 'leave') { REMOTE[m.s].connected = false; remoteReset(REMOTE[m.s]); remoteUpdateUI(); return; }
            remoteApply(m);
        };
        ws.onclose = () => { REMOTE.enabled = false; REMOTE.blue.connected = false; REMOTE.red.connected = false; remoteUpdateUI(); setTimeout(remoteConnect, 2000); };
    } catch (_) { return false; }
    return true;
}

async function remoteShowQR() {
    const modal = document.getElementById('remoteModal');
    modal.classList.remove('hidden');
    const note = document.getElementById('remNote');
    if (!/^https?:$/.test(location.protocol)) {
        note.innerHTML = 'Abre el juego desde el servidor: ejecuta <b>INICIAR.bat</b> (o <code>node servidor.js</code>) y entra a <b>http://localhost:3000</b>.';
        return;
    }
    let ips = [location.hostname], port = location.port || 80;
    try {
        const info = await (await fetch('/info')).json();
        port = info.port; if (info.ips.length) ips = info.ips;
    } catch (_) {}
    // IP elegible: si la primera no abre en el celular, prueba otra (se recuerda la última que usaste)
    const sel = document.getElementById('remIpSel');
    let saved = null; try { saved = localStorage.getItem('bl_remote_ip'); } catch (_) {}
    sel.innerHTML = '';
    ips.forEach(i => { const o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o); });
    const custom = document.createElement('option'); custom.value = '__custom'; custom.textContent = 'Otra IP…'; sel.appendChild(custom);
    if (saved && ips.includes(saved)) sel.value = saved;
    note.textContent = 'Celulares y PC en la misma red Wi-Fi. Si el QR no abre en el celular, cambia la IP aquí:';
    const draw = () => {
        let ip = sel.value;
        if (ip === '__custom') { ip = (prompt('IP de tu PC (ej. 192.168.1.73):', ips[0] || '') || '').trim() || ips[0]; sel.options[sel.options.length - 1].textContent = ip; sel.options[sel.options.length - 1].value = ip; sel.value = ip; }
        try { localStorage.setItem('bl_remote_ip', ip); } catch (_) {}
        remoteDrawQR(ip, port);
    };
    sel.onchange = draw;
    draw();
}
function remoteDrawQR(ip, port) {
    for (const [slot, box, txt] of [['blue', 'qrBlue', 'urlBlue'], ['red', 'qrRed', 'urlRed']]) {
        const url = `http://${ip}:${port}/pad.html?slot=${slot}`;
        document.getElementById(txt).textContent = url;
        const el = document.getElementById(box); el.innerHTML = '';
        if (typeof QRCode !== 'undefined') new QRCode(el, { text: url, width: 200, height: 200, colorDark: '#000000', colorLight: '#ffffff' });
    }
    remoteUpdateUI();
}

document.getElementById('remoteBtn').addEventListener('click', remoteShowQR);
document.getElementById('remoteClose').addEventListener('click', () => document.getElementById('remoteModal').classList.add('hidden'));
remoteConnect();

// ---- Nombre del jugador controlado, enviado a cada celular ----
(function () {
    const last = { blue: '', red: '', menu: null };
    setInterval(() => {
        const ws = REMOTE.ws;
        if (!ws || ws.readyState !== 1) return;
        const now = Date.now();
        const menuOn = typeof MenuNav !== 'undefined' && MenuNav.active();
        if (menuOn !== last.menu || (now % 3000 < 250 && menuOn)) { last.menu = menuOn; ws.send(JSON.stringify({ t: 'menu', on: menuOn })); }
        for (const team of ['blue', 'red']) {
            if (!REMOTE[team].connected) { last[team] = ''; continue; }
            const p = team === 'blue' ? (typeof activeBluePlayer !== 'undefined' ? activeBluePlayer : null)
                                      : (typeof activeRedPlayer !== 'undefined' ? activeRedPlayer : null);
            const c = p && p.charData;
            const key = c ? c.id + '|' + p.role : '-';
            if (key === last[team] && now % 3000 > 300) continue;     // cambio o refresco cada ~3 s
            last[team] = key;
            const tier = c && typeof cardTier === 'function' ? cardTier(c.grl) : null;
            const skinColors = { light: '#ffdcc4', tan: '#d49a6a', dark: '#5c3822' };
            const trs = c ? (p.traits || c.traits || []).map(t => (typeof TRAIT_META !== 'undefined' && TRAIT_META[t]) ? TRAIT_META[t].label : null).filter(Boolean).slice(0, 3) : [];
            ws.send(JSON.stringify({ t: 'who', s: team, n: c ? c.name : '', num: c ? c.num : '', role: p ? (p.variant || p.role || '') : '', grl: c ? c.grl : '', col: tier ? tier.text : '#fff',
                bg: tier ? tier.bg : '', bd: tier ? tier.color : '#fff', skin: c ? (skinColors[c.skin] || skinColors.light) : '', hair: c ? c.hair : '', hair2: c ? (c.hairSecondary || '') : '', gk: c ? !!c.isGK : false,
                st: c ? [c.vel, c.ace, c.fon, c.pot, c.con, c.pas, c.dis, c.ent] : [], tr: trs }));
        }
    }, 250);
})();
