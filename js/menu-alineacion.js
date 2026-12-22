// menu-alineacion.js — Menú previo: vista previa, alineación, tácticas, post-partido
let wizStep = 0;   // 0 Partida · 1 Tu equipo · 2 Rival · 3 Confirmar

// ==========================================
// VISTA PREVIA 3D + STATS DEL EGOÍSTA SELECCIONADO (solo tu equipo)
// ==========================================
var CharPreview = (function () {
    const canvas = document.getElementById('charPreviewCanvas');
    const statsBox = document.getElementById('charPreviewStats');
    const kitLabel = document.getElementById('charPreviewKit');
    const panelEl = document.getElementById('charPreviewPanel');

    let renderer = null, pScene = null, pCam = null, model = null, disc = null;
    let glFailed = false, running = false, frameSkip = 0;
    let spin = 0, dragging = false, lastX = 0, lastW = 0, lastH = 0;
    let activeIdx = 0, shownKey = null;

    // Escala de color: rojo oscuro (bajo) → azul celeste (alto)
    const COLOR_STOPS = [
        [0.00, [127, 29, 29]],   // #7f1d1d rojo oscuro
        [0.30, [239, 68, 68]],   // #ef4444 rojo
        [0.55, [250, 204, 21]],  // #facc15 amarillo
        [0.80, [52, 211, 153]],  // #34d399 verde
        [1.00, [56, 189, 248]]   // #38bdf8 azul celeste
    ];
    function statColor(v) {
        const t = Math.max(0, Math.min(1, (v - 45) / 54));
        for (let i = 1; i < COLOR_STOPS.length; i++) {
            const [t1, c1] = COLOR_STOPS[i];
            if (t <= t1) {
                const [t0, c0] = COLOR_STOPS[i - 1];
                const k = (t - t0) / (t1 - t0);
                const r = Math.round(c0[0] + (c1[0] - c0[0]) * k);
                const g = Math.round(c0[1] + (c1[1] - c0[1]) * k);
                const b = Math.round(c0[2] + (c1[2] - c0[2]) * k);
                return `rgb(${r},${g},${b})`;
            }
        }
        return 'rgb(56,189,248)';
    }

    const PHYS = [['vel', 'VEL'], ['ace', 'ACE'], ['fon', 'FON'], ['pot', 'POT']];
    const TECH = [['con', 'CON'], ['pas', 'PAS'], ['dis', 'DIS'], ['ent', 'ENT']];

    function rowHTML(c, key, label) {
        const v = c[key];
        const col = statColor(v);
        const w = Math.max(4, Math.min(100, ((v - 40) / 59) * 100));
        return `<div class="flex items-center gap-1.5 leading-none mb-[3px]">
            <span class="w-7 text-[9px] font-extrabold text-gray-400">${label}</span>
            <div class="flex-1 h-[6px] bg-gray-900 rounded-full overflow-hidden">
                <div style="width:${w}%;background:${col};box-shadow:0 0 6px ${col}" class="h-full rounded-full"></div>
            </div>
            <span class="w-5 text-right text-[11px] font-black" style="color:${col}">${v}</span>
        </div>`;
    }

    function legColor(v) { return v >= 5 ? '#facc15' : (v >= 4 ? '#4ade80' : (v >= 3 ? '#22d3ee' : '#94a3b8')); }
    function renderStats(c) {
        const traits = (c.traits || []).map(t => {
            const m = TRAIT_META[t];
            return m ? `<span class="px-1.5 py-[1px] rounded-full text-[8px] font-bold border" style="color:${m.color};border-color:${m.color}66">${m.icon} ${m.label}</span>` : '';
        }).join('');
        const grlCol = statColor(c.grl);
        const tier = cardTier(c.grl);
        const panel = canvas.closest('#charPreviewPanel');
        if (panel) {
            panel.style.background = tier.bg;
            panel.style.borderColor = tier.color;
            panel.style.boxShadow = `0 0 16px ${tier.glow}`;
            panel.classList.toggle('tier-special', tier.id === 'special');
        }
        statsBox.innerHTML = `
            <div class="flex items-start justify-between gap-1 mb-1">
                <div class="min-w-0">
                    <div class="text-[12px] font-black text-white truncate leading-tight">${c.name}</div>
                    <div class="mb-0.5"><span class="tier-tag" style="color:${tier.text}">${tier.icon} Carta ${tier.name}</span></div>
                    <div class="text-[9px] text-gray-400 font-bold">#${c.num} · ${c.short}${c.nat ? ' · ' + (NATIONS[c.nat] ? NATIONS[c.nat].flag + ' ' : '') + c.nat : ''}${c.pos ? ' · ' + c.pos : ''}</div>
                </div>
                <div class="shrink-0 text-center rounded-md px-1.5 py-0.5 border" style="border-color:${tier.color};background:${tier.optBg}">
                    <div class="text-[7px] font-bold text-gray-300 leading-none">GRL</div>
                    <div class="text-[15px] font-black leading-none" style="color:${tier.text}">${c.grl}</div>
                </div>
            </div>
            <div class="text-[8px] font-extrabold text-cyan-400/80 uppercase tracking-widest mb-[2px]">Físicos</div>
            ${PHYS.map(([k, l]) => rowHTML(c, k, l)).join('')}
            <div class="text-[8px] font-extrabold text-cyan-400/80 uppercase tracking-widest mt-1 mb-[2px]">Técnicos</div>
            ${TECH.map(([k, l]) => rowHTML(c, k, l)).join('')}
            <div class="text-[8px] font-extrabold text-cyan-400/80 uppercase tracking-widest mt-1 mb-[2px]">Piernas</div>
            <div class="flex gap-2 text-[10px] font-black text-white">
                <span>🦵 Izq <span style="color:${legColor(c.L_leg)}">${'★'.repeat(c.L_leg || 0)}</span><span class="text-gray-600">${'★'.repeat(5 - (c.L_leg || 0))}</span></span>
                <span>Der <span style="color:${legColor(c.R_leg)}">${'★'.repeat(c.R_leg || 0)}</span><span class="text-gray-600">${'★'.repeat(5 - (c.R_leg || 0))}</span></span>
            </div>
            <div class="flex flex-wrap gap-1 mt-1">${traits}</div>`;
    }

    function ensureGL() {
        if (renderer) return true;
        if (glFailed) return false;
        try {
            renderer = new THREE.WebGLRenderer({
                canvas, alpha: true, antialias: !isLowEndDevice, powerPreference: 'low-power'
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowEndDevice ? 1 : 1.75));
            renderer.setClearColor(0x000000, 0);

            pScene = new THREE.Scene();
            pScene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
            const key = new THREE.DirectionalLight(0xffffff, 0.95);
            key.position.set(4, 8, 10);
            pScene.add(key);
            const rim = new THREE.DirectionalLight(0x60a5fa, 0.55);
            rim.position.set(-6, 5, -6);
            pScene.add(rim);

            pCam = new THREE.PerspectiveCamera(28, 104 / 176, 0.1, 60);
            pCam.position.set(0, 2.1, 9.8);
            pCam.lookAt(0, 1.75, 0);

            // Plataforma circular bajo el personaje
            disc = new THREE.Mesh(
                new THREE.CylinderGeometry(1.35, 1.35, 0.06, 28),
                new THREE.MeshBasicMaterial({ color: 0x0e7490, transparent: true, opacity: 0.55 })
            );
            disc.position.y = -0.04;
            pScene.add(disc);
            return true;
        } catch (err) {
            console.warn('Vista previa 3D no disponible:', err);
            glFailed = true;
            renderer = null;
            canvas.parentElement.classList.add('hidden');
            return false;
        }
    }

    function clearModel() {
        if (!model) return;
        pScene.remove(model);
        model = null;   // geometrías y materiales son compartidos/cacheados: no se liberan
    }

    function buildModel(charData, team) {
        clearModel();
        const built = buildPlayer3DMesh({ charData, isGK: false, team: team || 'blue' });
        // buildPlayer3DMesh la agrega a la escena del juego: la movemos al preview
        scene.remove(built.root);
        if (built.labelSprite) {
            built.root.remove(built.labelSprite);
            if (built.labelSprite.material) {
                if (built.labelSprite.material.map) built.labelSprite.material.map.dispose();
                built.labelSprite.material.dispose();
            }
        }
        built.root.rotation.y = spin;
        pScene.add(built.root);
        model = built.root;
    }

    function isVisible() {
        return !document.hidden
            && !preMatchMenu.classList.contains('hidden')
            && panelEl.offsetParent !== null;
    }

    function resizeIfNeeded() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return false;
        if (w !== lastW || h !== lastH) {
            lastW = w; lastH = h;
            renderer.setSize(w, h, false);
            pCam.aspect = w / h;
            pCam.updateProjectionMatrix();
        }
        return true;
    }

    function loop() {
        if (!renderer || !isVisible()) { running = false; return; }
        requestAnimationFrame(loop);
        if (isLowEndDevice && (frameSkip ^= 1)) return;   // 30 fps en gama baja
        if (!resizeIfNeeded()) return;
        if (model) {
            if (!dragging) spin += 0.012;
            model.rotation.y = spin;
        }
        renderer.render(pScene, pCam);
    }
    function start() {
        if (running || !renderer) return;
        running = true;
        requestAnimationFrame(loop);
    }

    // Arrastre horizontal para girar el modelo
    canvas.addEventListener('pointerdown', (e) => {
        dragging = true; lastX = e.clientX;
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        spin += (e.clientX - lastX) * 0.02;
        lastX = e.clientX;
    });
    const endDrag = () => { dragging = false; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Reactivar el bucle al volver a la página 1 / al menú
    setInterval(() => { if (!running && renderer && isVisible()) start(); }, 400);

    let activeTeam = 'blue';
    function highlightSlot(idx) {
        const rows = (activeTeam === 'red' ? document.getElementById('rivalSlotsContainer') : slotsContainer).children;
        for (let i = 0; i < rows.length; i++) {
            rows[i].style.borderColor = (i === idx) ? '#22d3ee' : '';
        }
    }
    function display(c, team) {
        activeTeam = team;
        renderStats(c);
        const kid = team === 'red' && typeof rivalKitIdFor === 'function' ? rivalKitIdFor() : KitSystem.currentKitId;
        kitLabel.innerText = (KitSystem.catalog[kid] || {}).name || '';
        if (!ensureGL()) return;
        const key = `${c.id}_${team}_${kid}`;
        if (key !== shownKey || !model) {
            shownKey = key;
            try { buildModel(c, team); } catch (err) { console.warn('No se pudo armar el preview:', err); }
        }
        start();
    }
    function showChar(c, team, idx) {
        if (!c) return;
        activeTeam = team; activeIdx = idx || 0;
        highlightSlot(activeIdx);
        display(c, team);
    }

    function show(idx) {
        const selects = document.querySelectorAll('.player-slot');
        if (!selects.length) return;
        activeTeam = 'blue';
        activeIdx = Math.max(0, Math.min(idx, selects.length - 1));
        const c = characterDB[selects[activeIdx].value];
        if (!c) return;
        highlightSlot(activeIdx);
        display(c, 'blue');
    }

    return {
        show, showChar, reset() { shownKey = null; },
        refresh() { shownKey = null; if (activeTeam === 'red') { const it = rivalTeamSetup[activeIdx]; if (it) showChar(it.char, 'red', activeIdx); } else show(activeIdx); },
        get index() { return activeIdx; }
    };
})();

function syncUniquePlayerSlots(changedSelect = null) {
    if (allowDupes) {
        document.querySelectorAll('.player-slot').forEach(s => Array.from(s.options).forEach(o => o.disabled = false));
        return;
    }
    const selects = Array.from(document.querySelectorAll('.player-slot'));
    const roster = getFieldRoster();

    if (changedSelect) {
        const chosen = changedSelect.value;
        selects.forEach(s => {
            if (s !== changedSelect && s.value === chosen) {
                const used = new Set(selects.map(x => x.value));
                const free = roster.find(c => !used.has(c.id));
                if (free) s.value = free.id;
            }
        });
    }

    const chosenIds = new Set(selects.map(s => s.value));
    selects.forEach(s => {
        Array.from(s.options).forEach(opt => {
            opt.disabled = chosenIds.has(opt.value) && opt.value !== s.value;
        });
    });
}

function generateSlots(randomize = false) {
    slotsContainer.innerHTML = '';
    let count = modeCount(currentMode);
    let roster = getFieldRoster();

    let initialIds = savedSlotIds ? [...savedSlotIds] : [...defaultStarterIds];
    if (randomize) {
        initialIds = [...roster].sort(() => Math.random() - 0.5).slice(0, count).map(c => c.id);
    }
    // Solo ids que existan en la lista disponible (p. ej. en Eliminatorias no están el NPC ni el Top 5)
    const validIds = new Set(roster.map(c => c.id));
    initialIds = initialIds.filter(id => validIds.has(id));

    if (typeof populateGkSelect === 'function') populateGkSelect();
    if (typeof populateBlueTeamSelect === 'function') populateBlueTeamSelect();
    for (let i = 0; i < count; i++) {
        let div = document.createElement('div');
        div.className = "flex items-center justify-between bg-gray-800/80 px-3 py-1.5 rounded-xl border border-blue-900/50 w-full";

        let label = document.createElement('span');
        label.className = "slot-label text-[11px] font-bold text-blue-300";
        label.innerText = `Jugador ${i + 1}`;

        let select = document.createElement('select');
        select.className = "player-slot bg-gray-900 text-white p-1.5 rounded-lg border border-gray-600 w-44 outline-none focus:border-blue-400 text-xs font-medium";

        roster.forEach(char => {
            let opt = document.createElement('option');
            opt.value = char.id;
            opt.innerText = charLabel(char); styleTierOption(opt, char);
            select.appendChild(opt);
        });

        const targetId = (initialIds[i] && characterDB[initialIds[i]] && !characterDB[initialIds[i]].isGK)
            ? initialIds[i]
            : roster[i % roster.length].id;
        select.value = targetId;

        select.addEventListener('change', () => {
            bluePresetRoles = null; blueTeamId = 'custom';
            const bts = document.getElementById('blueTeamSelect'); if (bts) bts.value = 'custom';
            syncUniquePlayerSlots(select);
            saveUserPreferences();
            CharPreview.show(i);
            if (wizStep === 1) refreshTeamStep(false);
        });
        // Al tocar/enfocar un slot, el panel muestra a ese egoísta
        div.addEventListener('pointerdown', () => CharPreview.show(i));
        select.addEventListener('focus', () => CharPreview.show(i));

        const roleSel = document.createElement('select');
        roleSel.className = "slot-role bg-gray-900 text-cyan-300 p-1.5 rounded-lg border border-gray-600 w-16 font-bold text-center text-xs";
        roleSel.addEventListener('change', (e) => {
            const item = blueTeamSetup[i]; if (!item) return;
            const newRole = e.target.value, oldRole = item.role;
            resolveSideConflict(blueTeamSetup, i, newRole, oldRole);
            item.role = newRole;
            renderSlotRoles();
            drawFormationPreview();
        });
        const wrap = document.createElement('div');
        wrap.className = "flex items-center gap-1.5";
        wrap.appendChild(select); wrap.appendChild(roleSel);
        div.appendChild(label);
        div.appendChild(wrap);
        slotsContainer.appendChild(div);
    }
    syncUniquePlayerSlots();
    saveUserPreferences();
    CharPreview.show(CharPreview.index);
    if (wizStep === 1) refreshTeamStep(true);
}
// Portero titular (solo 11 vs 11)
let blueGkId = 'gaga_gk';
const GK_CHOICES = ['gaga_gk', 'bl_man', 'fukaku', 'renoir', 'agbim', 'bachman', 'iemon', 'canali', 'moro', 'mgk', 'rooke'];
const GK_EMERGENCY = [];   // sin jugadores de campo de emergencia (Aiku y Aryu quitados)
function populateGkSelect() {
    const row = document.getElementById('gkRow');
    const sel = document.getElementById('gkSelect');
    if (!row || !sel) return;
    row.classList.toggle('hidden', currentMode !== '11');
    sel.innerHTML = '';
    const mk = (id, extra) => {
        const c = characterDB[id]; if (!c) return;
        const o = document.createElement('option');
        o.value = id; o.innerText = `#${c.num} ${c.name}${extra || ''} (GRL ${c.grl})`;
        sel.appendChild(o);
    };
    GK_CHOICES.forEach(id => mk(id));
    const og = document.createElement('optgroup'); og.label = 'Jugador de campo de emergencia';
    if (GK_EMERGENCY.length) sel.appendChild(og);
    GK_EMERGENCY.forEach(id => { const c = characterDB[id]; if (!c) return; const o = document.createElement('option'); o.value = id; o.innerText = `#${c.num} ${c.name} (de portero)`; og.appendChild(o); });
    if (![...GK_CHOICES, ...GK_EMERGENCY].includes(blueGkId)) blueGkId = 'gaga_gk';
    sel.value = blueGkId;
}
document.getElementById('gkSelect').addEventListener('change', e => { blueGkId = e.target.value; });
// Datos del portero para la cancha (copia con isGK forzado, sirve también para el jugador de emergencia)
let rivalGkId = null;   // portero del equipo predefinido rival (11 vs 11)
let rivalGkChoice = 'auto';   // elección manual del portero rival ('auto' = el del equipo)
function populateRivalGkSelect() {
    const row = document.getElementById('rivalGkRow'), sel = document.getElementById('rivalGkSelect');
    if (!row || !sel) return;
    row.classList.toggle('hidden', currentMode !== '11');
    sel.innerHTML = '';
    const a = document.createElement('option'); a.value = 'auto'; a.innerText = 'Automático (el del equipo)'; sel.appendChild(a);
    GK_CHOICES.forEach(id => { const c = characterDB[id]; if (!c) return; const o = document.createElement('option'); o.value = id; o.innerText = `#${c.num} ${c.name} (GRL ${c.grl})`; sel.appendChild(o); });
    if (rivalGkChoice !== 'auto' && !GK_CHOICES.includes(rivalGkChoice)) rivalGkChoice = 'auto';
    sel.value = rivalGkChoice;
}
document.getElementById('rivalGkSelect').addEventListener('change', e => { rivalGkChoice = e.target.value; });
function gkCharFor(team) {
    if (currentMode !== '11') return { ...characterDB['bl_man'], isGK: true };
    let id;
    if (team === 'blue') id = blueGkId;
    else {
        if (rivalGkChoice !== 'auto' && characterDB[rivalGkChoice] && rivalGkChoice !== blueGkId) return { ...characterDB[rivalGkChoice], isGK: true };
        id = (rivalGkId && characterDB[rivalGkId] && rivalGkId !== blueGkId) ? rivalGkId : null;
        if (!id) id = GK_CHOICES.find(g => g !== blueGkId && characterDB[g]) || 'bl_man';
    }
    return { ...characterDB[id], isGK: true };
}

// ---- Equipo predefinido para TU lado (usa las mismas plantillas que el rival) ----
let blueTeamId = 'custom';
let bluePresetRoles = null;   // { idPersonaje: rol } mientras no cambies a nadie a mano
function populateBlueTeamSelect() {
    const row = document.getElementById('blueTeamRow'), sel = document.getElementById('blueTeamSelect');
    if (!row || !sel) return;
    const teams = getRivalTeamList();
    row.classList.toggle('hidden', teams.length === 0 || currentMode === 'test' || (typeof Elim !== 'undefined' && Elim.setupOn));
    sel.innerHTML = '<option value="custom">✏️ Personalizado</option>';
    teams.forEach(t => { const o = document.createElement('option'); o.value = t.id; o.innerText = t.name; sel.appendChild(o); });
    if (blueTeamId !== 'custom' && !getRivalTeamById(blueTeamId)) { blueTeamId = 'custom'; bluePresetRoles = null; }
    sel.value = blueTeamId;
}
document.getElementById('blueTeamSelect').addEventListener('change', e => {
    blueTeamId = e.target.value;
    if (blueTeamId === 'custom') { bluePresetRoles = null; return; }
    const team = getRivalTeamById(blueTeamId); if (!team) return;
    // Evita repetir personajes que ya tiene el rival
    const rivalIds = new Set(rivalTeamSetup.map(r => r.char.id));
    const setup = buildPresetRivalSetup(team, rivalIds, false);
    bluePresetRoles = {};
    setup.forEach(s => { bluePresetRoles[s.char.id] = s.role; });
    savedSlotIds = setup.map(s => s.char.id);
    // Los NPC no son elegibles en los slots: se sustituyen por jugadores libres cercanos (ya lo hace buildPresetRivalSetup para ausentes; aquí solo NPC)
    const roster = getFieldRoster();
    const used = new Set();
    savedSlotIds = setup.map(s => {
        let c = s.char;
        if (c.isNpc || !roster.includes(c) || used.has(c.id)) {
            const pool = roster.filter(r => !used.has(r.id) && !rivalIds.has(r.id) && !setup.some(x => x.char === r));
            c = pool.sort((a, b) => roleFitness(b, s.role) - roleFitness(a, s.role))[0] || roster[0];
            delete bluePresetRoles[s.char.id]; bluePresetRoles[c.id] = s.role;
        }
        used.add(c.id);
        return c.id;
    });
    if (team.gk && [...GK_CHOICES, ...GK_EMERGENCY].includes(team.gk)) blueGkId = team.gk;
    generateSlots();
});

generateSlots();
populateGkSelect();

// ---- Asistente por pasos ----
function syncBlueSetupFromSlots(full) {
    const chars = Array.from(document.querySelectorAll('.player-slot')).map(sel => characterDB[sel.value] || characterDB['isagi']);
    if (!full && blueTeamSetup.length === chars.length) {
        blueTeamSetup.forEach((b, i) => { b.char = chars[i]; });   // mismo rol, nuevo personaje
        return chars;
    }
    blueTeamSetup = assignRoles(chars, currentMode);
    if (bluePresetRoles && chars.every(c => bluePresetRoles[c.id])) {
        blueTeamSetup = chars.map(c => ({ char: c, role: bluePresetRoles[c.id] }));
    }
    return chars;
}
function renderSlotRoles() {
    const roles = currentMode === 'test' ? ['ST'] : (ROLE_SETS[currentMode] || ROLE_SETS['3']);
    Array.from(slotsContainer.children).forEach((row, i) => {
        const item = blueTeamSetup[i]; if (!item) return;
        const lbl = row.querySelector('.slot-label'), rs = row.querySelector('.slot-role');
        if (lbl) lbl.innerText = `Jugador ${i + 1} (${item.role})`;
        if (rs) {
            rs.innerHTML = '';
            roles.forEach(r => { const o = document.createElement('option'); o.value = r; o.innerText = r; rs.appendChild(o); });
            rs.value = item.role;
        }
    });
    const syn = document.getElementById('slotSyn');
    const act = SynergySystem.detectActivePairs(blueTeamSetup.map(b => b.char.id));
    syn.innerHTML = act.length ? `<div class="bg-cyan-950/85 border border-cyan-400/60 rounded-xl px-2.5 py-1.5 text-left"><div class="text-[9px] font-extrabold uppercase tracking-wider text-cyan-300 mb-0.5">Reacciones Químicas Activas</div>${act.map(x => `<span class="inline-block bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 rounded-full px-2 py-0.5 text-[10px] font-bold mr-1 mb-0.5">⚡ ${synergyLabel(x)}</span>`).join('')}</div>` : '';
}
function refreshTeamStep(full) {
    syncBlueSetupFromSlots(full);
    populateSubSelect();
    renderSlotRoles();
    pitchMode = 'own';
    drawFormationPreview();
}
function moveWidget(id, hostId) {
    const el = document.getElementById(id), host = document.getElementById(hostId);
    if (el && host && el.parentElement !== host) host.appendChild(el);
}
const STEP_PAGES = ['pageMode', 'page1', 'pageRival', 'page2'];
function goStep(n) {
    const prev = wizStep;
    wizStep = n;
    STEP_PAGES.forEach((p, i) => document.getElementById(p).classList.toggle('hidden', i !== n));
    document.querySelectorAll('#wizSteps .wiz-step').forEach((el, i) => {
        el.classList.toggle('on', i === n);
        el.classList.toggle('done', i < n);
    });
    const menu = document.getElementById('preMatchMenu'); if (menu) menu.scrollTop = 0;
    if (n === 1) {
        moveWidget('charPreviewPanel', 'h1Preview'); moveWidget('wPitch', 'h1Pitch'); moveWidget('wSubs', 'h1Subs');
        refreshTeamStep(prev === 0 || blueTeamSetup.length !== document.querySelectorAll('.player-slot').length);
        CharPreview.reset(); CharPreview.show(CharPreview.index);
    } else if (n === 2) {
        moveWidget('charPreviewPanel', 'h2Preview'); moveWidget('wPitch', 'h2Pitch'); moveWidget('rivalSquadSection', 'h2Rival');
        buildDefaultRivalSetup(false);
        renderRivalSlots(); populateRivalSubs();
        pitchMode = 'rival';
        drawFormationPreview();
        if (rivalTeamSetup[0]) CharPreview.showChar(rivalTeamSetup[0].char, 'red', 0);
    } else if (n === 3) {
        moveWidget('wPitch', 'h3Pitch'); moveWidget('wTactics', 'h3Tactics'); moveWidget('wSubs', 'h3Subs'); moveWidget('rivalSquadSection', 'h3Rival');
        if (Elim.running || Elim.setupOn) buildDefaultRivalSetup(false);
        populateSubSelect(); renderTactics(); renderRivalSlots(); populateRivalSubs();
        pitchMode = 'both';
        drawFormationPreview();
        Elim.renderBanner();
    }
}
document.getElementById('nextModeBtn').addEventListener('click', () => goStep(1));
document.getElementById('backModeBtn').addEventListener('click', () => goStep(0));
document.getElementById('backTeamBtn').addEventListener('click', () => goStep(1));
document.getElementById('nextRivalBtn').addEventListener('click', () => goStep(3));
document.getElementById('nextBtn').addEventListener('click', () => {
    const chars = syncBlueSetupFromSlots(false);
    if (Elim.setupOn) Elim.begin(chars.map(c => c.id));   // arranca la partida de Eliminatorias
    populateSubSelect();
    buildDefaultRivalSetup(false);
    saveUserPreferences();
    goStep(Elim.setupOn || Elim.running ? 3 : 2);
});
document.getElementById('backPage1Btn').addEventListener('click', () => {
    goStep(Elim.setupOn || Elim.running ? 1 : 2);
});

function populateRivalTeamSelect() {
    const selEl = document.getElementById('rivalTeamSelect');
    const teams = getRivalTeamList();
    if (rivalTeamId !== 'custom' && !getRivalTeamById(rivalTeamId)) rivalTeamId = 'custom';
    selEl.innerHTML = '';
    teams.forEach(t => {
        const o = document.createElement('option');
        o.value = t.id;
        o.innerText = t.name;
        selEl.appendChild(o);
    });
    const oc = document.createElement('option');
    oc.value = 'custom';
    oc.innerText = '✏️ Personalizado';
    selEl.appendChild(oc);
    selEl.value = rivalTeamId;
}
document.getElementById('rivalTeamSelect').addEventListener('change', (e) => {
    rivalTeamId = e.target.value;
    saveUserPreferences();
    if (rivalTeamId === 'custom') {
        // Conserva la plantilla actual como punto de partida editable
        rivalTeamReplacements = [];
    } else {
        buildDefaultRivalSetup(false);
    }
    rivalBenchTouched = false; rivalBench = [];
    renderRivalSlots(); populateRivalSubs();
    drawFormationPreview();
    if (wizStep === 2 && rivalTeamSetup[0]) CharPreview.showChar(rivalTeamSetup[0].char, 'red', 0);
});

// ---- Banca: N cambios (1 por modo, 3 en 11 vs 11), para ti y para el rival ----
function buildBenchPickers(listId, bench, excludeIds, onChange) {
    const list = document.getElementById(listId);
    const lim = subLimit();
    list.innerHTML = '';
    const roster = getFieldRoster().filter(c => allowDupes || !excludeIds.has(c.id));
    for (let i = 0; i < lim; i++) {
        const sel = document.createElement('select');
        sel.className = "bench-pick bg-gray-900 text-white p-1.5 rounded-lg border border-gray-600 w-full outline-none focus:border-amber-400 text-xs font-medium";
        const none = document.createElement('option');
        none.value = ''; none.innerText = `Cambio ${i + 1}: sin cambio`;
        sel.appendChild(none);
        roster.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.innerText = charLabel(c); styleTierOption(o, c); sel.appendChild(o); });
        sel.value = bench[i] ? bench[i].id : '';
        sel.addEventListener('change', () => {
            const ids = Array.from(list.querySelectorAll('select')).map(x => x.value).filter(Boolean);
            onChange(ids.map(id => characterDB[id]));
        });
        list.appendChild(sel);
    }
}

function populateSubSelect() {
    const section = document.getElementById('subPickSection');
    if (currentMode === 'test' || Elim.running) {   // en Eliminatorias no hay banca
        section.classList.add('hidden');
        blueBench = [];
        return;
    }
    section.classList.remove('hidden');
    const lim = subLimit();
    document.getElementById('subLimitLbl').textContent = `· ${lim} ${lim > 1 ? 'cambios' : 'cambio'}`;
    const starters = new Set(blueTeamSetup.map(b => b.char.id));
    let cur = blueBench.filter(c => allowDupes || !starters.has(c.id)).slice(0, lim);
    if (!cur.length && savedSubIds.length) cur = savedSubIds.map(id => characterDB[id]).filter(c => c && (allowDupes || !starters.has(c.id))).slice(0, lim);
    if (!cur.length && savedSubId && characterDB[savedSubId] && (allowDupes || !starters.has(savedSubId))) cur = [characterDB[savedSubId]];
    blueBench = cur;
    buildBenchPickers('subPickList', blueBench, starters, (chars) => {
        blueBench = chars.slice(0, subLimit());
        savedSubId = blueBench[0] ? blueBench[0].id : null;
        saveUserPreferences();
        if (rivalTeamId !== 'custom') buildDefaultRivalSetup(false);
        renderRivalSlots(); populateRivalSubs();
        drawFormationPreview();
    });
}

function populateRivalSubs() {
    const section = document.getElementById('rivalSubSection');
    populateRivalGkSelect();
    if (currentMode === 'test' || Elim.running) { section.classList.add('hidden'); rivalBench = []; return; }
    section.classList.remove('hidden');
    const lim = subLimit();
    document.getElementById('rivalSubLimitLbl').textContent = `· ${lim} ${lim > 1 ? 'cambios' : 'cambio'}`;
    const used = new Set([...blueTeamSetup.map(b => b.char.id), ...blueBench.map(c => c.id), ...rivalTeamSetup.map(r => r.char.id)]);
    rivalBench = rivalBench.filter(c => allowDupes || !used.has(c.id)).slice(0, lim);
    const presetT = rivalTeamId !== 'custom' ? getRivalTeamById(rivalTeamId) : null;
    if (!rivalBench.length && !rivalBenchTouched && presetT && presetT.bench) {
        rivalBench = presetT.bench.map(id => characterDB[id]).filter(c => c && (allowDupes || !used.has(c.id))).slice(0, lim);
    }
    if (!rivalBench.length && !rivalBenchTouched) {
        // Banca automática: los mejores GRL libres (alfabético dentro del grupo se ve en el selector)
        const pool = getFieldRoster().filter(c => !c.isNpc && !used.has(c.id)).sort((a, b) => b.grl - a.grl);
        rivalBench = pool.slice(0, lim);
    }
    buildBenchPickers('rivalSubList', rivalBench, used, (chars) => {
        rivalBench = chars.slice(0, subLimit()); rivalBenchTouched = true;
    });
}
function rivalKitIdFor() { KitSystem.assignRivalKit(); return KitSystem.rivalKitId; }

['recommendRolesBtn', 'recommendRolesBtn1'].forEach(id => document.getElementById(id).addEventListener('click', () => {
    blueTeamSetup = assignRoles(blueTeamSetup.map(b => b.char), currentMode);
    renderTactics(); renderSlotRoles();
    drawFormationPreview();
}));

function buildDefaultRivalSetup(forceRandom = false) {
    if (Elim.running) { Elim.applyRival(); return; }   // el rival lo genera el modo Eliminatorias
    if (currentMode === 'test') {
        rivalTeamSetup = [];
        return;
    }
    const count = modeCount(currentMode);
    const blueIds = getBlueReservedIds();
    const roster = getFieldRoster().filter(c => !blueIds.has(c.id));

    // Equipo predefinido elegido en la lista
    const presetTeam = (!forceRandom && rivalTeamId !== 'custom') ? getRivalTeamById(rivalTeamId) : null;
    if (presetTeam) {
        rivalTeamSetup = buildPresetRivalSetup(presetTeam);
        return;
    }
    rivalTeamReplacements = [];
    rivalGkId = null;

    if (!forceRandom && rivalTeamSetup.length === count && rivalTeamSetup.every(r => !blueIds.has(r.char.id))) {
        return;
    }

    let pool;
    if (forceRandom) {
        pool = [...roster].sort(() => Math.random() - 0.5).slice(0, count);
    } else {
        const priorityRivals = ['rin', 'sae', 'kaiser', 'shidou', 'barou', 'lorenzo', 'charles', 'ness', 'snuffy', 'noa'];
        pool = priorityRivals.filter(id => !blueIds.has(id)).map(id => characterDB[id]);
        if (pool.length < count) {
            const extra = roster.filter(c => !pool.includes(c));
            pool = pool.concat(extra);
        }
        pool = pool.slice(0, count);
    }
    rivalTeamSetup = assignRoles(pool, currentMode);
}

function renderRivalSlots() {
    const rivalSection = document.getElementById('rivalSquadSection');
    const rivalContainer = document.getElementById('rivalSlotsContainer');
    rivalContainer.innerHTML = '';

    if (currentMode === 'test') {
        rivalSection.classList.add('hidden');
        return;
    }
    rivalSection.classList.remove('hidden');

    const blueIds = getBlueReservedIds();
    const roster = getFieldRoster().filter(c => !blueIds.has(c.id));
    const isPreset = rivalTeamId !== 'custom';

    // Selector de equipo + nota de reemplazos
    populateRivalTeamSelect();
    const noteEl = document.getElementById('rivalTeamNote');
    if (isPreset && rivalTeamReplacements.length > 0) {
        noteEl.textContent = 'Ya usas a algunos: ' + rivalTeamReplacements.join(' · ');
        noteEl.classList.remove('hidden');
    } else {
        noteEl.classList.add('hidden');
    }

    rivalTeamSetup.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = "flex items-center justify-between bg-gray-800/80 px-3 py-1.5 rounded-xl border border-rose-900/50 w-full";

        row.addEventListener('pointerdown', () => { if (wizStep === 2) CharPreview.showChar(rivalTeamSetup[idx].char, 'red', idx); });
        const lbl = document.createElement('span');
        lbl.className = "text-[11px] font-bold text-rose-300";
        lbl.innerText = `Rival ${idx + 1} (${item.role})`;

        const sel = document.createElement('select');
        sel.className = "rival-slot bg-gray-900 text-white p-1.5 rounded-lg border border-gray-600 w-44 outline-none focus:border-rose-400 text-xs font-medium";

        const usedRivalIds = new Set(rivalTeamSetup.map((r, i) => i !== idx ? r.char.id : null));
        roster.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.innerText = charLabel(c); styleTierOption(opt, c);
            if (!allowDupes && usedRivalIds.has(c.id)) opt.disabled = true;
            if (c.id === item.char.id) opt.selected = true;
            sel.appendChild(opt);
        });

        sel.addEventListener('change', (e) => {
            const chosenChar = characterDB[e.target.value];
            if (chosenChar) {
                rivalTeamSetup[idx].char = chosenChar;
                renderRivalSlots();
                drawFormationPreview();
                if (wizStep === 2) CharPreview.showChar(chosenChar, 'red', idx);
            }
        });

        const rolesDisponibles = ROLE_SETS[currentMode] || ROLE_SETS['3'];
        const roleSel = document.createElement('select');
        roleSel.className = "bg-gray-900 text-rose-300 p-1.5 rounded-lg border border-gray-600 w-16 font-bold text-center text-xs";
        rolesDisponibles.forEach(r => {
            const rOpt = document.createElement('option');
            rOpt.value = r;
            rOpt.innerText = r;
            if (r === item.role) rOpt.selected = true;
            roleSel.appendChild(rOpt);
        });

        roleSel.addEventListener('change', (e) => {
            const newRole = e.target.value;
            const oldRole = item.role;
            resolveSideConflict(rivalTeamSetup, idx, newRole, oldRole);
            item.role = newRole;
            renderRivalSlots();
            drawFormationPreview();
        });

        const controlsWrap = document.createElement('div');
        controlsWrap.className = "flex items-center gap-1.5";
        if (isPreset) {
            const fixedName = document.createElement('span');
            fixedName.className = "w-44 text-xs font-bold text-white truncate text-right pr-1";
            fixedName.innerText = charLabel(item.char);
            controlsWrap.appendChild(fixedName);
        } else {
            controlsWrap.appendChild(sel);
        }
        controlsWrap.appendChild(roleSel);

        row.appendChild(lbl);
        row.appendChild(controlsWrap);
        rivalContainer.appendChild(row);
    });
}

function computeLineupFieldCoords(setup, isRightSide, isPreview = false) {
    applyFieldForMode(currentMode);
    const kxF = FIELD_WIDTH / 800;
    const is11 = currentMode === '11';
    const roleTotals = {};
    setup.forEach(item => {
        roleTotals[item.role] = (roleTotals[item.role] || 0) + 1;
    });

    const roleSeen = {};
    const padY = isPreview ? 52 : 55;
    const usableH = FIELD_HEIGHT - padY * 2;

    return setup.map(item => {
        const idxInRole = roleSeen[item.role] || 0;
        roleSeen[item.role] = idxInRole + 1;
        const totalInRole = roleTotals[item.role];

        let fx = 200;
        let fy = padY + usableH * ((idxInRole + 1) / (totalInRole + 1));

        if (currentMode === 'test' && !isRightSide) {
            fx = FIELD_WIDTH / 2 - 100;
            fy = FIELD_HEIGHT / 2;
        } else if (is11) {
            // Cancha 1280x720: distribución del diseño 11 vs 11
            const FX = { CB: 150, CBL: 150, CBR: 150, LB: 190, RB: 190, CDM: 300, CM: 380, CAM: 455, LM: 400, RM: 400, LW: 520, RW: 520, ST: 585 };   // todo dentro de su mitad (640)
            fx = FX[item.role] || 520;
            if (item.role === 'LB') fy = 85;
            else if (item.role === 'RB') fy = FIELD_HEIGHT - 85;
            else if (item.role === 'CBL') fy = 170;
            else if (item.role === 'CBR') fy = FIELD_HEIGHT - 170;
            else if (item.role === 'LW') fy = 75;
            else if (item.role === 'RW') fy = FIELD_HEIGHT - 75;
            else if (item.role === 'LM') fy = 80;
            else if (item.role === 'RM') fy = FIELD_HEIGHT - 80;
        } else {
            if (item.role === 'CB')       fx = isPreview ? 88 : 85;
            else if (item.role === 'CDM') fx = isPreview ? 148 : 140;
            else if (item.role === 'CM')  fx = isPreview ? 205 : 200;
            else if (item.role === 'CAM') fx = isPreview ? 262 : 260;
            else if (item.role === 'LW')  { fx = 280; fy = isPreview ? 58 : 75; }
            else if (item.role === 'RW')  { fx = 280; fy = isPreview ? FIELD_HEIGHT - 58 : FIELD_HEIGHT - 75; }
            else if (item.role === 'LM')  { fx = 215; fy = isPreview ? 58 : 75; }
            else if (item.role === 'RM')  { fx = 215; fy = isPreview ? FIELD_HEIGHT - 58 : FIELD_HEIGHT - 75; }
            else if (item.role === 'ST')  fx = isPreview ? 335 : 340;
            fx *= kxF;
        }

        if (isRightSide) fx = FIELD_WIDTH - fx;
        return { item, fx, fy };
    });
}

function drawPlayerHeadOnCanvas(ctx, charData, cx, cy, r, ringColor) {
    const skinColors = { light: '#ffdcc4', tan: '#d49a6a', dark: '#5c3822' };
    const skinHex = skinColors[charData.skin] || skinColors.light;

    // Aro de equipo
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = ringColor;
    ctx.fill();

    // Rostro base
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = skinHex;
    ctx.fill();

    // Cabello estilizado en 2D (sólido, capas o degradado)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const pCol = charData.hair || '#111827';
    const sCol = charData.hairSecondary || pCol;

    if (charData.hairStyle === 'layered' && charData.hairSecondary) {
        ctx.fillStyle = sCol;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 1.25);
        ctx.fillStyle = pCol;
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.45, r * 1.05, r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (charData.hairStyle === 'gradient' && charData.hairSecondary) {
        const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r * 0.35);
        grad.addColorStop(0, pCol);
        grad.addColorStop(0.55, pCol);
        grad.addColorStop(1, sCol);
        ctx.fillStyle = grad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 1.22);
    } else {
        ctx.fillStyle = pCol;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 1.12);
    }

    // Ojos estilo anime
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - r * 0.34, cy + r * 0.22, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.34, cy + r * 0.22, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

let pitchMode = 'both';   // 'own' (tu mitad, grande) | 'rival' (mitad rival) | 'both'
function drawFormationPreview() {
    const canvas = document.getElementById('formationCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const k = w / 380;               // escala de fuentes y cabezas
    const headR = pitchMode === 'both' ? 10 * k * 0.8 : 15 * k * 0.8;
    const half = pitchMode !== 'both';
    const showBlue = pitchMode !== 'rival', showRed = pitchMode !== 'own';

    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    const stripe = 38 * k;
    for (let x = 0; x < w; x += stripe) { if (Math.round(x / stripe) % 2 === 0) ctx.fillRect(x, 0, stripe, h); }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5 * k;
    const m = 8 * k;
    ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    const areaH = 88 * k * (half ? 1.15 : 1), areaW = 34 * k * (half ? 1.4 : 1);
    if (!half) {
        ctx.beginPath(); ctx.moveTo(w / 2, m); ctx.lineTo(w / 2, h - m); ctx.stroke();
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 24 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeRect(m, h / 2 - areaH / 2, areaW, areaH);
        ctx.strokeRect(w - m - areaW, h / 2 - areaH / 2, areaW, areaH);
    } else {
        // Media cancha: la línea central queda en el borde del lado contrario a la portería
        const left = pitchMode === 'own';
        ctx.beginPath(); ctx.arc(left ? w - m : m, h / 2, 40 * k, left ? Math.PI / 2 : -Math.PI / 2, left ? Math.PI * 1.5 : Math.PI / 2); ctx.stroke();
        ctx.strokeRect(left ? m : w - m - areaW, h / 2 - areaH / 2, areaW, areaH);
    }

    const mapToPreview = (setup, isRightSide) => {
        return computeLineupFieldCoords(setup, isRightSide, true).map(({ item, fx, fy }) => {
            let cx;
            if (half) {
                const local = isRightSide ? (FIELD_WIDTH - fx) : fx;          // distancia a su propia portería
                const t = local / (FIELD_WIDTH / 2);
                cx = isRightSide ? (w - 14 * k) - t * (w - 28 * k) : 14 * k + t * (w - 28 * k);
            } else cx = 14 * k + (fx / FIELD_WIDTH) * (w - 28 * k);
            return { ...item, cx, cy: 12 * k + (fy / FIELD_HEIGHT) * (h - 24 * k) };
        });
    };
    const blueNodes = showBlue ? mapToPreview(blueTeamSetup, false) : [];
    const redNodes = showRed ? mapToPreview(rivalTeamSetup, true) : [];

    const drawChemLinks = (nodes) => {
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
            if (SynergySystem.getPairBetween(nodes[i].char.id, nodes[j].char.id)) {
                ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2 * k; ctx.setLineDash([4 * k, 3 * k]);
                ctx.beginPath(); ctx.moveTo(nodes[i].cx, nodes[i].cy); ctx.lineTo(nodes[j].cx, nodes[j].cy); ctx.stroke(); ctx.restore();
            }
        }
    };
    drawChemLinks(blueNodes); drawChemLinks(redNodes);

    if (showBlue && currentMode !== 'test') drawPlayerHeadOnCanvas(ctx, gkCharFor('blue'), 22 * k * (half ? 1.2 : 1), h / 2, headR, '#3b82f6');
    if (showRed) drawPlayerHeadOnCanvas(ctx, gkCharFor('red'), w - 22 * k * (half ? 1.2 : 1), h / 2, headR, '#ef4444');

    const renderNodes = (nodes, ringCol) => {
        nodes.forEach(n => {
            drawPlayerHeadOnCanvas(ctx, n.char, n.cx, n.cy, headR, ringCol);
            const lw = 42 * k * (half ? 1.15 : 1), lh = 11 * k;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.fillRect(n.cx - lw / 2, n.cy + headR + 1 * k, lw, lh);
            ctx.fillStyle = cardTier(n.char.grl).text;
            ctx.font = `bold ${7.5 * k * (half ? 1.1 : 1)}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`${n.char.short}·${n.role}`, n.cx, n.cy + headR + 1 * k + lh - 2.5 * k);
        });
    };
    renderNodes(blueNodes, '#3b82f6');
    renderNodes(redNodes, '#ef4444');
}

function renderTactics() {
    const tacticsContainer = document.getElementById('tacticsContainer');
    tacticsContainer.innerHTML = '';

    const activeSynergies = SynergySystem.detectActivePairs(blueTeamSetup.map(b => b.char.id));
    if (activeSynergies.length > 0) {
        const synBanner = document.createElement('div');
        synBanner.className = "w-full bg-cyan-950/85 border border-cyan-400/60 rounded-xl px-2.5 py-1.5 mb-1 text-left shadow-md";
        const synListHtml = activeSynergies.map(s => `<span class="inline-block bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 rounded-full px-2 py-0.5 text-[10px] font-bold mr-1 mb-0.5">⚡ ${synergyLabel(s)}</span>`).join('');
        synBanner.innerHTML = `<div class="text-[9px] font-extrabold uppercase tracking-wider text-cyan-300 mb-0.5">Reacciones Químicas Activas</div><div>${synListHtml}</div>`;
        tacticsContainer.appendChild(synBanner);
    }

    let rolesDisponibles = ROLE_SETS[currentMode] || ROLE_SETS['3'];
    if (currentMode === 'test') rolesDisponibles = ['ST'];

    blueTeamSetup.forEach((item, index) => {
        let row = document.createElement('div');
        row.className = "flex items-center justify-between bg-gray-800/80 px-3 py-1.5 rounded-xl border border-gray-700 w-full";

        const traitBadges = (item.char.traits || []).map(tId => {
            const meta = TRAIT_META[tId];
            return meta ? `<span class="text-[9px] px-1 py-0.5 rounded bg-gray-900 border border-gray-600 text-gray-200 ml-1">${meta.icon} ${meta.label}</span>` : '';
        }).join('');

        let nameLabel = document.createElement('div');
        nameLabel.className = "text-left font-bold text-white text-xs flex flex-wrap items-center gap-y-0.5";
        nameLabel.innerHTML = `<span>${cardTier(item.char.grl).icon} #${item.char.num} ${item.char.name} ${tierChipHTML(item.char)}</span>${traitBadges}`;

        let roleSelect = document.createElement('select');
        roleSelect.className = "bg-gray-900 text-cyan-300 p-1 rounded-lg border border-gray-600 w-20 font-bold text-center text-xs";

        rolesDisponibles.forEach(r => {
            let opt = document.createElement('option');
            opt.value = r;
            opt.innerText = r;
            if (r === item.role) opt.selected = true;
            roleSelect.appendChild(opt);
        });

        roleSelect.addEventListener('change', (e) => {
            let newRole = e.target.value;
            let oldRole = item.role;
            resolveSideConflict(blueTeamSetup, index, newRole, oldRole);

            item.role = newRole;
            renderTactics();
            drawFormationPreview();
            if (typeof populateSubSelect === 'function') populateSubSelect();
        });

        row.appendChild(nameLabel);
        row.appendChild(roleSelect);
        tacticsContainer.appendChild(row);
    });
}

document.getElementById('startGameBtn').addEventListener('click', () => {
    preMatchMenu.classList.add('hidden');
    document.getElementById('postMatchModal').classList.add('hidden');
    syncRendererSize();
    score = { blue: 0, red: 0 };
    document.getElementById('scoreBlue').innerText = 0;
    document.getElementById('scoreRed').innerText = 0;
    startGame();
});

function handleRematchClick() {
    if (Elim.running) { Elim.afterMatch(); return; }   // en Eliminatorias "Continuar" abre el panel de resultado
    document.getElementById('postMatchModal').classList.add('hidden');
    syncRendererSize();
    score = { blue: 0, red: 0 };
    document.getElementById('scoreBlue').innerText = 0;
    document.getElementById('scoreRed').innerText = 0;
    startGame();
}

function restoreStartingLineup() {
    if (subUsed && lastMatchStartSetup) {
        blueTeamSetup = lastMatchStartSetup.map(b => ({ char: b.char, role: b.role }));
        blueBench = [...lastMatchStartBench];
        if (lastMatchStartRival) { rivalTeamSetup = lastMatchStartRival.setup.map(b => ({ char: b.char, role: b.role })); rivalBench = [...lastMatchStartRival.bench]; }
        subUsed = false;
    }
}

function handlePostMatchMenuClick() {
    restoreStartingLineup();
    document.getElementById('postMatchModal').classList.add('hidden');
    preMatchMenu.classList.remove('hidden');
    goStep(0);
    isPaused = true;
    kickoffResumeTimer = 0;
    pauseBtn.classList.add('hidden');
}

document.getElementById('pmRematchBtn').addEventListener('click', handleRematchClick);
document.getElementById('pmRematchBtn2').addEventListener('click', handleRematchClick);
document.getElementById('pmMenuBtn').addEventListener('click', handlePostMatchMenuClick);
document.getElementById('pmMenuBtn2').addEventListener('click', handlePostMatchMenuClick);

document.getElementById('pmToPitchBtn').addEventListener('click', () => {
    document.getElementById('pmPage1').classList.add('hidden');
    document.getElementById('pmPage2').classList.remove('hidden');
    drawPostMatchRatingsPitch(lastMatchGlobalMvp);
});

document.getElementById('pmBackStatsBtn').addEventListener('click', () => {
    document.getElementById('pmPage2').classList.add('hidden');
    document.getElementById('pmPage1').classList.remove('hidden');
});

document.getElementById('menuBtn').addEventListener('click', () => {
    if (Elim.running) {
        if (!confirm('¿Abandonar las Eliminatorias? Perderás tu progreso.')) return;
        Elim.end();
        return;
    }
    restoreStartingLineup();
    const htEl = document.getElementById('halftimeModal');
    htEl.classList.add('hidden');
    htEl.classList.remove('flex');
    document.getElementById('postMatchModal').classList.add('hidden');
    preMatchMenu.classList.remove('hidden');
    goStep(0);
    isPaused = true;
    kickoffResumeTimer = 0;
    pauseBtn.classList.add('hidden');
});
