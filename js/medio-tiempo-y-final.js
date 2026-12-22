// medio-tiempo-y-final.js — Medio tiempo, inicio y final del partido, banca

// ===================== MEDIO TIEMPO =====================
let htSubOut = [];
let htSubOutRed = [];   // PVP: cambios del equipo rojo (celular rojo)
function redIsHuman() { return !aiVsAi && typeof REMOTE !== 'undefined' && REMOTE.red.connected; }      // por cada jugador de banca: índice en blueTeamSetup del que sale (-1 = sin cambio)
let lastMatchStartSetup = null;
let lastMatchStartBench = [];
let lastMatchStartRival = null;

function openHalftime() {
    halftimeDone = true;
    isPaused = true;
    kickoffResumeTimer = 0;
    pauseBtn.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    // Guardar el estado exacto en que se detuvo el juego
    snapshotPlayerStats();
    // Sincronizar las posiciones que ves con lo que hay en cancha
    htSubOut = blueBench.map(() => -1);
    htSubOutRed = rivalBench.map(() => -1);
    document.getElementById('htScoreBlue').innerText = score.blue;
    document.getElementById('htScoreRed').innerText = score.red;
    renderHalftime();
    renderHalftimeRed();
    const m = document.getElementById('halftimeModal');
    m.classList.remove('hidden');
    m.classList.add('flex');
}

function getSnapStamina(team, charId) {
    const snap = persistentPlayerStats[`${team}_${charId}`];
    return snap ? Math.round(snap.stamina) : 100;
}

function renderHalftime() {
    const roles = ROLE_SETS[currentMode] || ROLE_SETS['3'];
    const cont = document.getElementById('htTacticsContainer');
    cont.innerHTML = '';
    blueTeamSetup.forEach((item, index) => {
        const row = document.createElement('div');
        const isOut = htSubOut.includes(index);
        row.className = "flex items-center justify-between bg-gray-800/80 px-3 py-1.5 rounded-xl border " + (isOut ? 'border-amber-500/70 opacity-60' : 'border-gray-700');
        const st = getSnapStamina('blue', item.char.id);
        const stNext = Math.min(100, st + 10);
        const stCol = stNext < 35 ? 'text-rose-400' : (stNext < 65 ? 'text-amber-300' : 'text-emerald-300');
        const info = document.createElement('div');
        info.className = "text-xs font-bold text-white";
        info.innerHTML = `#${item.char.num} ${item.char.name} ${isOut ? '<span class="text-amber-300">(sale)</span>' : ''}<div class="text-[10px] font-semibold ${stCol}">Stamina ${st} → ${stNext}</div>`;
        const sel = document.createElement('select');
        sel.className = "bg-gray-900 text-cyan-300 p-1 rounded-lg border border-gray-600 w-20 font-bold text-center text-xs";
        roles.forEach(r => {
            const o = document.createElement('option');
            o.value = r; o.innerText = r;
            if (r === item.role) o.selected = true;
            sel.appendChild(o);
        });
        sel.addEventListener('change', (e) => {
            const newRole = e.target.value;
            // Igual que en la pizarra: puedes repetir posiciones (ej. 3 CB); solo LW/RW se intercambian
            resolveSideConflict(blueTeamSetup, index, newRole, item.role);
            item.role = newRole;
            renderHalftime();
        });
        row.appendChild(info);
        row.appendChild(sel);
        cont.appendChild(row);
    });

    const subSec = document.getElementById('htSubSection');
    const body = document.getElementById('htSubBody');
    if (!blueBench.length || subUsed || currentMode === 'test') {
        subSec.classList.toggle('hidden', !subUsed);
        body.innerHTML = subUsed ? '<span class="text-gray-400">Ya hiciste tus cambios.</span>' : '';
        return;
    }
    subSec.classList.remove('hidden');
    body.innerHTML = '';
    blueBench.forEach((bc, k) => {
        const line = document.createElement('div');
        line.className = "flex items-center justify-between gap-2 mb-1";
        line.innerHTML = `<span>Entra <b class="text-emerald-300">${bc.name}</b> (${bc.grl}) por:</span>`;
        const outSel = document.createElement('select');
        outSel.className = "bg-gray-900 text-white p-1.5 rounded-lg border border-gray-600 text-xs font-medium";
        const none = document.createElement('option');
        none.value = '-1'; none.innerText = 'No hacer cambio';
        outSel.appendChild(none);
        blueTeamSetup.forEach((item, i) => {
            const o = document.createElement('option');
            o.value = String(i);
            o.innerText = `${item.char.short} (${item.role}) · ${getSnapStamina('blue', item.char.id)}%`;
            if (htSubOut.some((v, kk) => kk !== k && v === i)) o.disabled = true;
            outSel.appendChild(o);
        });
        outSel.value = String(htSubOut[k]);
        outSel.addEventListener('change', (e) => {
            htSubOut[k] = parseInt(e.target.value, 10);
            renderHalftime();
        });
        line.appendChild(outSel);
        body.appendChild(line);
    });
}

// Panel del equipo ROJO (solo cuando un celular lo controla)
function renderHalftimeRed() {
    const wrap = document.getElementById('htRedWrap');
    if (!wrap) return;
    const pvp = redIsHuman();
    wrap.classList.toggle('hidden', !pvp);
    // PVP: dos tarjetas lado a lado (local izquierda, rival derecha); si no, una sola
    document.getElementById('htCard').classList.toggle('max-w-md', !pvp);
    document.getElementById('htCard').classList.toggle('max-w-5xl', pvp);
    document.getElementById('htCols').className = pvp ? 'grid grid-cols-1 md:grid-cols-2 gap-3 mb-3' : '';
    document.getElementById('htBlueCol').className = pvp ? 'text-left bg-gray-950/60 border border-blue-500/40 rounded-xl p-3' : '';
    wrap.className = pvp ? 'text-left bg-gray-950/60 border border-rose-500/40 rounded-xl p-3' : 'hidden';
    if (!pvp) return;
    const roles = ROLE_SETS[currentMode] || ROLE_SETS['3'];
    const cont = document.getElementById('htTacticsContainerRed');
    cont.innerHTML = '';
    rivalTeamSetup.forEach((item, index) => {
        const row = document.createElement('div');
        const isOut = htSubOutRed.includes(index);
        row.className = "flex items-center justify-between bg-gray-800/80 px-3 py-1.5 rounded-xl border " + (isOut ? 'border-amber-500/70 opacity-60' : 'border-gray-700');
        const st = getSnapStamina('red', item.char.id);
        const stNext = Math.min(100, st + 10);
        const stCol = stNext < 35 ? 'text-rose-400' : (stNext < 65 ? 'text-amber-300' : 'text-emerald-300');
        const info = document.createElement('div');
        info.className = "text-xs font-bold text-white";
        info.innerHTML = `#${item.char.num} ${item.char.name} ${isOut ? '<span class="text-amber-300">(sale)</span>' : ''}<div class="text-[10px] font-semibold ${stCol}">Stamina ${st} → ${stNext}</div>`;
        const sel = document.createElement('select');
        sel.className = "bg-gray-900 text-rose-300 p-1 rounded-lg border border-gray-600 w-20 font-bold text-center text-xs";
        roles.forEach(r => { const o = document.createElement('option'); o.value = r; o.innerText = r; if (r === item.role) o.selected = true; sel.appendChild(o); });
        sel.addEventListener('change', e => { resolveSideConflict(rivalTeamSetup, index, e.target.value, item.role); item.role = e.target.value; renderHalftimeRed(); });
        row.appendChild(info); row.appendChild(sel); cont.appendChild(row);
    });
    const body = document.getElementById('htSubBodyRed');
    if (!rivalBench.length || subUsed || currentMode === 'test') { body.innerHTML = subUsed ? '<span class="text-gray-400">Ya hicieron los cambios.</span>' : '<span class="text-gray-400">Sin banca.</span>'; return; }
    body.innerHTML = '';
    rivalBench.forEach((bc, k) => {
        const line = document.createElement('div');
        line.className = "flex items-center justify-between gap-2 mb-1";
        line.innerHTML = `<span>Entra <b class="text-emerald-300">${bc.name}</b> (${bc.grl}) por:</span>`;
        const outSel = document.createElement('select');
        outSel.className = "bg-gray-900 text-white p-1.5 rounded-lg border border-gray-600 text-xs font-medium";
        const none = document.createElement('option'); none.value = '-1'; none.innerText = 'No hacer cambio'; outSel.appendChild(none);
        rivalTeamSetup.forEach((item, i) => {
            const o = document.createElement('option'); o.value = String(i);
            o.innerText = `${item.char.short} (${item.role}) · ${getSnapStamina('red', item.char.id)}%`;
            if (htSubOutRed.some((v, kk) => kk !== k && v === i)) o.disabled = true;
            outSel.appendChild(o);
        });
        outSel.value = String(htSubOutRed[k]);
        outSel.addEventListener('change', e => { htSubOutRed[k] = parseInt(e.target.value, 10); renderHalftimeRed(); });
        line.appendChild(outSel); body.appendChild(line);
    });
}

document.getElementById('htRecommendBtn').addEventListener('click', () => {
    // Recomienda pensando en quién estará en cancha (si hay cambio, cuenta al que entra)
    const chars = blueTeamSetup.map((b, i) => { const k = htSubOut.indexOf(i); return (k >= 0 && blueBench[k]) ? blueBench[k] : b.char; });
    const rec = assignRoles(chars, currentMode);
    blueTeamSetup.forEach((b, i) => { b.role = rec[i].role; });
    renderHalftime();
});

document.getElementById('htContinueBtn').addEventListener('click', () => {
    // 1) Cambio: el que sale se va a la banca y queda en el informe final
    if (!subUsed) {
        let any = false;
        htSubOut.forEach((outIdx, k) => {
            if (outIdx < 0 || !blueBench[k]) return;
            const outItem = blueTeamSetup[outIdx];
            const snap = persistentPlayerStats[`blue_${outItem.char.id}`];
            retiredPlayers.push({
                team: 'blue',
                charData: outItem.char,
                role: outItem.role,
                matchRating: snap ? snap.matchRating : 5.0,
                perfStats: snap ? { ...snap.perfStats } : { goals: 0, assists: 0, passes: 0, tackles: 0, dribbles: 0, saves: 0 },
                subbedOut: true
            });
            const incoming = blueBench[k];
            blueBench[k] = outItem.char;
            outItem.char = incoming;
            any = true;
        });
        // El rival: con celular rojo (PVP) elige sus cambios; si es IA, cambia a sus más cansados por su banca
        if (redIsHuman()) {
            htSubOutRed.forEach((outIdx, k) => {
                if (outIdx < 0 || !rivalBench[k]) return;
                const outItem = rivalTeamSetup[outIdx];
                const snap = persistentPlayerStats[`red_${outItem.char.id}`];
                retiredPlayers.push({
                    team: 'red', charData: outItem.char, role: outItem.role,
                    matchRating: snap ? snap.matchRating : 5.0,
                    perfStats: snap ? { ...snap.perfStats } : { goals: 0, assists: 0, passes: 0, tackles: 0, dribbles: 0, saves: 0 },
                    subbedOut: true
                });
                const incoming = rivalBench[k];
                rivalBench[k] = outItem.char; outItem.char = incoming; any = true;
            });
        } else if (autoSwapTeam('red')) any = true;
        if (any) subUsed = true;
    }
    // 2) Stamina: tus jugadores +10 respecto a donde se detuvo; el rival sigue igual
    for (const key in persistentPlayerStats) {
        const snap = persistentPlayerStats[key];
        if (key.startsWith('blue_') || (key.startsWith('red_') && redIsHuman())) { snap.staminaBonus = 10; snap.staminaFloor = 0; }
        else { snap.staminaBonus = 0; snap.staminaFloor = 0; }
    }
    // 3) Segundo tiempo: reiniciar posiciones con el snapshot ya tomado
    const m = document.getElementById('halftimeModal');
    m.classList.add('hidden');
    m.classList.remove('flex');
    skipNextStatsSnapshot = true;
    resetPositions(true);
    // Los siguientes goles vuelven a la regla normal (+10, mínimo 35)
    for (const key in persistentPlayerStats) {
        delete persistentPlayerStats[key].staminaBonus;
        delete persistentPlayerStats[key].staminaFloor;
    }
    pauseBtn.classList.remove('hidden');
    pauseBtn.innerText = "Pausar";
});

// Cambios automáticos de un equipo (plan del equipo predefinido o, si no hay, los más cansados por la banca)
function autoSwapTeam(team) {
    const setup = team === 'blue' ? blueTeamSetup : rivalTeamSetup;
    const bench = team === 'blue' ? blueBench : rivalBench;
    const tid = team === 'blue' ? blueTeamId : rivalTeamId;
    let any = false;
    const preset = (tid !== 'custom' && !Elim.running) ? getRivalTeamById(tid) : null;
    if (preset && preset.second) {
        // Plan de medio tiempo del equipo predefinido (p. ej. Inglaterra U-20): cambios fijos + nueva formación
        const sec = preset.second, otherSetup = team === 'blue' ? rivalTeamSetup : blueTeamSetup;
        const otherIds = new Set(otherSetup.map(b => b.char.id));
        sec.out.forEach((outId, k) => {
            const inC = characterDB[sec.in[k]]; const slot = setup.find(r => r.char.id === outId);
            if (!slot || !inC || otherIds.has(inC.id)) return;
            const bi = bench.findIndex(c => c.id === inC.id);
            if (bi >= 0) bench[bi] = slot.char; else bench.push(slot.char);
            slot.char = inC; any = true;
        });
        setup.forEach(r => { if (sec.roles[r.char.id]) r.role = sec.roles[r.char.id]; });
    } else {
        const taken = new Set();
        bench.slice().forEach(bc => {
            let best = -1, bestSt = 999;
            setup.forEach((r, i) => {
                if (taken.has(i)) return;
                const st = getSnapStamina(team, r.char.id);
                if (st < bestSt) { bestSt = st; best = i; }
            });
            if (best >= 0 && bestSt < 90) {
                taken.add(best);
                const prev = setup[best].char;
                setup[best].char = bc;
                bench[bench.indexOf(bc)] = prev;
                any = true;
            }
        });
    }
    return any;
}

// IA vs IA: llena las bancas automáticamente (mejores GRL libres, o la banca del equipo predefinido)
function autoFillBenches() {
    if (currentMode === 'test' || Elim.running) return;
    const lim = subLimit();
    const used = new Set([...blueTeamSetup.map(b => b.char.id), ...rivalTeamSetup.map(b => b.char.id)]);
    if (currentMode === '11') { used.add(blueGkId); const rg = gkCharFor('red'); if (rg) used.add(rg.id); }
    const fill = (tid) => {
        const bench = [];
        const pre = tid !== 'custom' ? getRivalTeamById(tid) : null;
        if (pre && pre.bench) pre.bench.forEach(id => { const c = characterDB[id]; if (c && !used.has(c.id) && bench.length < lim) { bench.push(c); used.add(c.id); } });
        const pool = getFieldRoster().filter(c => !c.isNpc && !used.has(c.id)).sort((a, b) => b.grl - a.grl);
        while (bench.length < lim && pool.length) { const c = pool.shift(); bench.push(c); used.add(c.id); }
        return bench;
    };
    // Respeta la banca que elegiste; solo completa la que esté vacía
    if (!blueBench.length) blueBench = fill(blueTeamId);
    if (!rivalBench.length) rivalBench = fill(rivalTeamId);
}

// IA vs IA: pausa de "medio tiempo", cambios automáticos de ambos equipos y regreso al saque inicial a los 2 s
function aiVsAiHalftime() {
    halftimeDone = true;
    isPaused = true;
    kickoffResumeTimer = 0;
    pauseBtn.classList.add('hidden');
    snapshotPlayerStats();
    const banner = document.getElementById('aiHalftimeBanner');
    document.getElementById('aiHtScore').innerText = `${score.blue} - ${score.red}`;
    banner.classList.remove('hidden'); banner.classList.add('flex');
    setTimeout(() => {
        const sb = autoSwapTeam('blue'), sr = autoSwapTeam('red');
        if (sb || sr) subUsed = true;   // para restaurar las alineaciones originales en el siguiente partido
        for (const key in persistentPlayerStats) { persistentPlayerStats[key].staminaBonus = 10; persistentPlayerStats[key].staminaFloor = 0; }
        banner.classList.add('hidden'); banner.classList.remove('flex');
        skipNextStatsSnapshot = true;
        resetPositions(true);
        for (const key in persistentPlayerStats) { delete persistentPlayerStats[key].staminaBonus; delete persistentPlayerStats[key].staminaFloor; }
        isPaused = false;
        pauseBtn.classList.remove('hidden'); pauseBtn.innerText = "Pausar";
    }, 2000);
}

function startGame() {
    applyFieldForMode(currentMode);
    // Partido nuevo: stats en cero (y no tomar snapshot de los jugadores del partido anterior)
    persistentPlayerStats = {};
    skipNextStatsSnapshot = true;
    halftimeDone = false;
    retiredPlayers = [];
    // Si hubo un cambio en el partido anterior, restaurar alineación original
    if (subUsed && lastMatchStartSetup) {
        blueTeamSetup = lastMatchStartSetup.map(b => ({ char: b.char, role: b.role }));
        blueBench = [...lastMatchStartBench];
        if (lastMatchStartRival) { rivalTeamSetup = lastMatchStartRival.setup.map(b => ({ char: b.char, role: b.role })); rivalBench = [...lastMatchStartRival.bench]; }
    }
    subUsed = false;
    if (aiVsAi) autoFillBenches();
    lastMatchStartSetup = blueTeamSetup.map(b => ({ char: b.char, role: b.role }));
    lastMatchStartBench = [...blueBench];
    lastMatchStartRival = { setup: rivalTeamSetup.map(b => ({ char: b.char, role: b.role })), bench: [...rivalBench] };
    const halftimeEl = document.getElementById('halftimeModal');
    halftimeEl.classList.add('hidden');
    halftimeEl.classList.remove('flex');
    const rivalTeam = rivalTeamId !== 'custom' ? getRivalTeamById(rivalTeamId) : null;
    document.getElementById('rivalNameLabel').innerText = Elim.running ? Elim.rival.short : (rivalTeam ? rivalTeam.short : 'RIVAL');
    KitSystem.newMatch();   // en "Automático" el rival estrena uniforme al azar en cada partido nuevo
    resetPositions(false);

    matchStats = { blue: { goals: {}, assists: {} }, red: { goals: {}, assists: {} } };
    teamAnalytics = {
        blue: { possessionFrames: 0, shots: 0, shotsOnTarget: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0 },
        red:  { possessionFrames: 0, shots: 0, shotsOnTarget: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0 }
    };
    updateStatsUI();
    isMatchEnded = false;
    kickoffResumeTimer = 0;

    pauseBtn.classList.remove('hidden');
    pauseBtn.innerText = "Pausar";
    pauseOverlay.classList.add('hidden');
    document.getElementById('postMatchModal').classList.add('hidden');

    matchTimer = MATCH_DURATION_SEC;
    simTimerAccum = 0;
    domCache.timerText = formatMatchClock(MATCH_DURATION_SEC);
    domCache.timerUrgent = false;
    const timerEl = document.getElementById('matchTimerUI');
    timerEl.innerText = formatMatchClock(MATCH_DURATION_SEC);
    timerEl.classList.remove('text-red-500');

    gameSpeed = currentMode === '7' ? 0.22 : (currentMode === 'test' ? 0.35 : 0.35);
    qualityDowngraded = false;
    fpsSampleFrames = 0;
    fpsSampleTime = 0;
    currentPixelRatio = Math.min(window.devicePixelRatio || 1, isLowEndDevice ? 1.15 : 1.5);
    renderer.setPixelRatio(currentPixelRatio);
    syncRendererSize();
    isPaused = false;
}

let lastMatchGlobalMvp = null;

function getKitPrimaryColorHex(kitId, teamSide) {
    return KitSystem.getPrimaryColor(kitId, teamSide);   // colores definidos en el catálogo (js/07)
}

function drawCrownIcon(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.lineTo(-13, -6);
    ctx.lineTo(-5, -1);
    ctx.lineTo(0, -9);
    ctx.lineTo(5, -1);
    ctx.lineTo(13, -6);
    ctx.lineTo(11, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Joyas pequeñas
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawPostMatchRatingsPitch(mvpPlayer) {
    const canvas = document.getElementById('postMatchPitchCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Césped con franjas
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    for (let x = 0; x < w; x += 46) {
        if ((x / 46) % 2 === 0) ctx.fillRect(x, 0, 46, h);
    }

    // Líneas de la cancha
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.beginPath();
    ctx.moveTo(w / 2, 10);
    ctx.lineTo(w / 2, h - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(10, h / 2 - 50, 40, 100);
    ctx.strokeRect(w - 50, h / 2 - 50, 40, 100);

    const blueKitCol = getKitPrimaryColorHex(KitSystem.currentKitId, 'blue');
    const redKitCol = getKitPrimaryColorHex(KitSystem.rivalKitId, 'red');

    // Posicionar cada jugador activo según su coordenada inicial táctica
    players.forEach(p => {
        const cx = 18 + (p.startX / FIELD_WIDTH) * (w - 36);
        const cy = 26 + (p.startY / FIELD_HEIGHT) * (h - 44);
        const isMvp = (mvpPlayer && p === mvpPlayer);
        const ringCol = isMvp ? '#facc15' : (p.team === 'blue' ? '#38bdf8' : '#f87171');
        const jerseyCol = p.team === 'blue' ? blueKitCol : redKitCol;

        // Hombros / camiseta debajo del rostro
        ctx.fillStyle = jerseyCol;
        ctx.beginPath();
        ctx.roundRect(cx - 12, cy + 7, 24, 9, 4);
        ctx.fill();
        ctx.strokeStyle = p.team === 'blue' ? '#1e3a8a' : '#7f1d1d';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Cabeza y cabello del personaje
        drawPlayerHeadOnCanvas(ctx, p.charData, cx, cy, 11, ringCol);

        // Emblema pentagonal del Blue Lock Man
        if (p.charData.isBlueLockMan) {
            ctx.save();
            ctx.translate(cx, cy - 38);
            ctx.fillStyle = p.team === 'blue' ? '#38bdf8' : '#f87171';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                const px = Math.cos(a) * 7;
                const py = Math.sin(a) * 7;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Etiqueta inferior con nombre corto y rol
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        ctx.roundRect(cx - 26, cy + 16, 52, 13, 4);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${p.charData.short}·${p.role}`, cx, cy + 25);

        // Píldora superior de calificación numérica
        const ratingStr = p.matchRating.toFixed(1);
        let pillBg = '#334155';
        let pillText = '#f8fafc';
        if (isMvp) {
            pillBg = '#facc15';
            pillText = '#0f172a';
        } else if (p.matchRating >= 8.0) {
            pillBg = '#10b981';
            pillText = '#052e16';
        } else if (p.matchRating >= 6.5) {
            pillBg = '#06b6d4';
            pillText = '#083344';
        }

        const pillW = isMvp ? 46 : 30;
        const pillY = cy - 26;
        ctx.fillStyle = pillBg;
        ctx.beginPath();
        ctx.roundRect(cx - pillW / 2, pillY, pillW, 13, 6);
        ctx.fill();
        ctx.strokeStyle = isMvp ? '#78350f' : 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = pillText;
        ctx.font = '900 9px Inter, sans-serif';
        ctx.fillText(isMvp ? `MVP ${ratingStr}` : ratingStr, cx, pillY + 9.5);

        // Corona dorada encima de la calificación si es el MVP del partido
        if (isMvp) {
            drawCrownIcon(ctx, cx, pillY - 7);
        }
    });
}

function endGame() {
    isPaused = true;
    isMatchEnded = true;
    kickoffResumeTimer = 0;
    pauseBtn.classList.add('hidden');
    pauseOverlay.classList.add('hidden');

    // Bono leve al equipo ganador
    const winningTeam = score.blue > score.red ? 'blue' : (score.red > score.blue ? 'red' : null);
    if (winningTeam) {
        players.concat(retiredPlayers).forEach(p => {
            if (p.team === winningTeam) {
                p.matchRating = Math.min(10.0, p.matchRating + 0.30);
            }
        });
    }

    const winnerTitle = score.blue > score.red ? "¡VICTORIA DEL LOCAL!" : (score.red > score.blue ? "¡VICTORIA DEL RIVAL!" : "¡EMPATE INTENSO!");
    document.getElementById('postMatchWinner').innerText = winnerTitle;
    document.getElementById('pmScoreBlue').innerText = score.blue;
    document.getElementById('pmScoreRed').innerText = score.red;

    // MVP Global del Partido: prioriza jugadores de campo (no Blue Lock Man) de ambos equipos
    const outfieldCandidates = players.concat(retiredPlayers).filter(p => !p.charData.isBlueLockMan);
    const mvpPool = outfieldCandidates.length > 0 ? outfieldCandidates : players;
    const allSorted = [...mvpPool].sort((a, b) => {
        if (Math.abs(b.matchRating - a.matchRating) > 0.01) return b.matchRating - a.matchRating;
        return (b.perfStats.goals * 2 + b.perfStats.assists) - (a.perfStats.goals * 2 + a.perfStats.assists);
    });
    const mvpPlayer = allSorted[0] || null;
    lastMatchGlobalMvp = mvpPlayer;

    const mvpBanner = document.getElementById('pmGlobalMvpBanner');
    if (mvpPlayer) {
        const teamLabel = mvpPlayer.team === 'blue' ? 'LOCAL' : 'RIVAL';
        const teamColor = mvpPlayer.team === 'blue' ? 'text-cyan-300' : 'text-rose-300';
        mvpBanner.innerHTML = `👑 MVP DEL PARTIDO: <span class="${teamColor}">${mvpPlayer.charData.name} (${teamLabel})</span> • <span class="text-white">${mvpPlayer.matchRating.toFixed(1)}</span>`;
    } else {
        mvpBanner.innerHTML = '';
    }

    // Calcular posesión
    const totalPoss = teamAnalytics.blue.possessionFrames + teamAnalytics.red.possessionFrames;
    const bluePossPct = totalPoss > 0 ? Math.round((teamAnalytics.blue.possessionFrames / totalPoss) * 100) : 50;
    const redPossPct = 100 - bluePossPct;

    const bA = teamAnalytics.blue;
    const rA = teamAnalytics.red;

    const statRows = [
        { label: 'Posesión de Balón', b: `${bluePossPct}%`, r: `${redPossPct}%`, pct: bluePossPct },
        { label: 'Tiros (A Puerta)', b: `${bA.shots} (${bA.shotsOnTarget})`, r: `${rA.shots} (${rA.shotsOnTarget})`, pct: (bA.shots + rA.shots) > 0 ? (bA.shots / (bA.shots + rA.shots)) * 100 : 50 },
        { label: 'Pases Completados', b: `${Math.min(bA.passesCompleted, bA.passesAttempted)}/${bA.passesAttempted}`, r: `${Math.min(rA.passesCompleted, rA.passesAttempted)}/${rA.passesAttempted}`, pct: (bA.passesCompleted + rA.passesCompleted) > 0 ? (bA.passesCompleted / (bA.passesCompleted + rA.passesCompleted)) * 100 : 50 },
        { label: 'Entradas y Robos', b: `${bA.tackles}`, r: `${rA.tackles}`, pct: (bA.tackles + rA.tackles) > 0 ? (bA.tackles / (bA.tackles + rA.tackles)) * 100 : 50 },
        { label: 'Regates Exitosos', b: `${bA.dribbles}`, r: `${rA.dribbles}`, pct: (bA.dribbles + rA.dribbles) > 0 ? (bA.dribbles / (bA.dribbles + rA.dribbles)) * 100 : 50 }
    ];

    // Construir tarjeta de Goles y Asistencias del partido en el informe final
    const buildTeamEventCard = (teamId, title, borderClass, titleClass) => {
        const st = matchStats[teamId];
        const gKeys = Object.keys(st.goals);
        const aKeys = Object.keys(st.assists);
        if (gKeys.length === 0 && aKeys.length === 0) {
            return `<div class="bg-gray-800/70 border ${borderClass} rounded-xl p-2 text-center text-gray-500 text-[11px]">Sin goles ni asistencias</div>`;
        }
        let content = `<div class="bg-gray-800/90 border ${borderClass} rounded-xl p-2">`;
        content += `<div class="text-[10px] font-extrabold uppercase tracking-wider ${titleClass} mb-1">${title}</div>`;
        gKeys.forEach(sc => {
            content += `<div class="text-[11px] text-white font-semibold">⚽ ${sc} <span class="text-gray-400">(${st.goals[sc].join(', ')})</span></div>`;
        });
        aKeys.forEach(as => {
            const cnt = st.assists[as];
            content += `<div class="text-[11px] text-cyan-200">👟 Asist: ${as}${cnt > 1 ? ' x' + cnt : ''}</div>`;
        });
        content += `</div>`;
        return content;
    };
    document.getElementById('pmGoalsAssistsSummary').innerHTML =
        buildTeamEventCard('blue', 'Eventos Local', 'border-blue-500/40', 'text-blue-400') +
        buildTeamEventCard('red', 'Eventos Rival', 'border-rose-500/40', 'text-rose-400');

    document.getElementById('pmTeamStats').innerHTML = statRows.map(row => `
        <div>
            <div class="flex justify-between font-bold text-gray-200 mb-0.5">
                <span class="text-blue-400">${row.b}</span>
                <span class="text-gray-400 text-[11px] uppercase">${row.label}</span>
                <span class="text-rose-400">${row.r}</span>
            </div>
            <div class="w-full h-1.5 bg-rose-500/60 rounded-full overflow-hidden">
                <div class="h-full bg-blue-500" style="width: ${Math.max(5, Math.min(95, row.pct))}%"></div>
            </div>
        </div>
    `).join('');

    // Ordenar calificaciones de tus jugadores (sin Blue Lock Man salvo modo especial)
    const blueFieldSorted = players.concat(retiredPlayers)
        .filter(p => p.team === 'blue' && !p.charData.isBlueLockMan)
        .sort((a, b) => b.matchRating - a.matchRating);
    const bestLocalPlayer = blueFieldSorted[0] || null;

    document.getElementById('pmRatingsList').innerHTML = blueFieldSorted.map(p => {
        const ratingVal = p.matchRating.toFixed(1);
        const isGlobalMvp = (mvpPlayer === p);
        const isBestLocal = (bestLocalPlayer === p);
        let badgeColor = 'bg-gray-700 text-gray-200';
        if (p.matchRating >= 8.5) badgeColor = 'bg-amber-500 text-gray-950';
        else if (p.matchRating >= 7.0) badgeColor = 'bg-emerald-500 text-gray-950';
        else if (p.matchRating >= 6.0) badgeColor = 'bg-cyan-500 text-gray-950';

        const detailLine = `G: ${p.perfStats.goals} • A: ${p.perfStats.assists} • PAS: ${p.perfStats.passes} • ENT: ${p.perfStats.tackles} • REG: ${p.perfStats.dribbles}`;

        let crownBadge = '';
        if (isGlobalMvp) {
            crownBadge = '<span class="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400 px-1.5 py-0.2 rounded-full font-extrabold">👑 MVP PARTIDO</span>';
        } else if (isBestLocal) {
            crownBadge = '<span class="text-[10px] bg-cyan-400/20 text-cyan-300 border border-cyan-400 px-1.5 py-0.2 rounded-full font-extrabold">⭐ MEJOR DEL EQUIPO</span>';
        }

        return `
            <div class="flex items-center justify-between bg-gray-800/90 px-3 py-2 rounded-xl border ${isGlobalMvp ? 'border-amber-400' : (isBestLocal ? 'border-cyan-400/70' : 'border-gray-700')}">
                <div>
                    <div class="font-bold text-xs sm:text-sm text-white flex flex-wrap items-center gap-1.5">
                        <span class="text-cyan-400">[${p.role}]</span>
                        <span>#${p.charData.num} ${p.charData.name}</span>
                        ${p.subbedOut ? '<span class="text-[10px] text-amber-300">🔁 salió</span>' : ''}
                        ${crownBadge}
                    </div>
                    <div class="text-[10px] sm:text-xs text-gray-400">${detailLine}</div>
                </div>
                <div class="px-2.5 py-1 rounded-lg font-black text-sm sm:text-base ${badgeColor}">
                    ${ratingVal}
                </div>
            </div>
        `;
    }).join('');

    // Banda de jugadores sustituidos (quién salió y con qué calificación)
    const subsBand = document.getElementById('pmSubsBand');
    const outList = retiredPlayers.filter(p => p.subbedOut && !p.charData.isBlueLockMan);
    if (outList.length) {
        subsBand.innerHTML = '<div class="text-[10px] font-extrabold text-amber-300 tracking-wider mb-1">🔁 JUGADORES SUSTITUIDOS</div>' +
            outList.map(p => {
                const r = p.matchRating;
                const col = r >= 8.5 ? 'bg-amber-500' : r >= 7 ? 'bg-emerald-500' : r >= 6 ? 'bg-cyan-500' : 'bg-gray-600';
                return `<div class="flex items-center justify-between bg-amber-500/10 border border-amber-400/60 rounded-lg px-3 py-1.5 mb-1">
                    <span class="text-xs sm:text-sm font-bold text-white">🔁 ${p.team === 'blue' ? '' : '(Rival) '}#${p.charData.num} ${p.charData.name} <span class="text-cyan-400">[${p.role}]</span></span>
                    <span class="px-2 py-0.5 rounded-md font-black text-sm text-gray-950 ${col}">${r.toFixed(1)}</span></div>`;
            }).join('');
        subsBand.classList.remove('hidden');
    } else { subsBand.innerHTML = ''; subsBand.classList.add('hidden'); }

    // Mostrar siempre primero la Pantalla 1 de estadísticas
    document.getElementById('pmPage1').classList.remove('hidden');
    document.getElementById('pmPage2').classList.add('hidden');

    if (Elim.running) Elim.onMatchEnd();   // Eliminatorias: "Continuar" lleva al resultado de la ronda

    const pmModal = document.getElementById('postMatchModal');
    pmModal.classList.remove('hidden');
    pmModal.classList.add('flex');
}

function rebuildBenchPlayers(usedIds) {
    benchPlayers.forEach(bp => {
        scene.remove(bp.root);
        if (bp.labelSprite) {
            if (bp.labelSprite.material.map) bp.labelSprite.material.map.dispose();
            bp.labelSprite.material.dispose();
        }
    });
    benchPlayers = [];

    const seatOffsets = [-3.4, 0, 3.4];
    const benchZ = -(FIELD_HEIGHT * SCALE / 2 + 2.7);
    const kxB = FIELD_WIDTH / 800;

    blueBench.forEach(c => usedIds.add(c.id)); rivalBench.forEach(c => usedIds.add(c.id));
    const availableSubs = getFieldRoster().filter(c => !usedIds.has(c.id));

    // Banca local: 3 asientos ocupados. Tu cambio (o el que salió) va al centro; los otros dos son suplentes.
    const benchFill = availableSubs.filter(c => !c.isNpc);
    let fillIdx = 0;
    const seatsFor = (bench, fillFn) => {
        const bs = bench.slice(0, 3);
        const seats = bs.length === 1 ? [fillFn(), bs[0], fillFn()] : [...bs];
        while (seats.length < 3) seats.push(fillFn());
        return seats;
    };
    const blueSeats = (blueBench.length && currentMode !== 'test' && !aiVsAi)
        ? seatsFor(blueBench, () => benchFill[fillIdx++])
        : [benchFill[fillIdx++], benchFill[fillIdx++], benchFill[fillIdx++]];
    blueSeats.forEach((charData, idx) => {
        if (charData) benchPlayers.push(buildBenchPlayer3DMesh(charData, 'blue', -16 * kxB + seatOffsets[idx], benchZ));
    });

    const redSeats = rivalBench.length ? seatsFor(rivalBench, () => benchFill[fillIdx++]) : benchFill.slice(fillIdx, fillIdx + 3);
    redSeats.forEach((charData, idx) => {
        if (!charData) return;
        const subRig = buildBenchPlayer3DMesh(charData, 'red', 16 * kxB + seatOffsets[idx], benchZ);
        benchPlayers.push(subRig);
    });
}

function updateBench3D() {
    if (benchPlayers.length === 0) return;
    const t = performance.now() * 0.004;
    if (benchReactionTimer > 0) benchReactionTimer--;

    benchPlayers.forEach((bp, idx) => {
        const isCelebrating = benchReactionTimer > 0 && benchLastScoringTeam === bp.team;
        if (isCelebrating) {
            const jumpOffset = Math.abs(Math.sin(t * 2.4 + idx)) * 0.65;
            bp.bodyPivot.position.y = 0.72 + jumpOffset;
            bp.leftArm.rotation.x = -2.45;
            bp.rightArm.rotation.x = -2.45;
        } else {
            bp.bodyPivot.position.y = Math.sin(t + idx) * 0.03;
            bp.leftArm.rotation.x = -0.42;
            bp.rightArm.rotation.x = -0.42;
        }
    });
}
