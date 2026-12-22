// simulacion.js — Reinicio de posiciones, update(), cámara y render

function resetPositions(autoStart = true) {
    if (typeof Replay !== 'undefined') Replay.clear();
    applyFieldForMode(currentMode);
    celebrationState.active = false;
    KitSystem.assignRivalKit();
    snapshotPlayerStats();
    if (ball) ball.destroy3D();
    players.forEach(p => p.destroy3D());
    staminaPickups.forEach(pck => {
        scene.remove(pck.mesh);
        if (pck.mesh.geometry) pck.mesh.geometry.dispose();
        if (pck.mesh.material) pck.mesh.material.dispose();
    });

    ball = new Ball(FIELD_WIDTH / 2, FIELD_HEIGHT / 2);
    players = [];
    staminaPickups = [];
    pickupTimer = (currentMode === '7' || currentMode === '11') ? 260 : 320;

    // Blue Lock Man en ambas porterías (Gin Gagamaru queda guardado en characterDB['gaga_gk'])
    const gkChar = characterDB['bl_man'];

    // Helper: crea jugador restaurando sus stats persistentes del partido
    const addPlayer = (px, py, col, tm, cd, rl) => {
        const np = new Player(px, py, col, tm, cd, rl);
        restorePlayerStats(np);
        players.push(np);
        return np;
    };

    const gkX = currentMode === '11' ? 35 : 30;
    if (currentMode !== 'test') {
        addPlayer(gkX, FIELD_HEIGHT / 2, '#1E3A8A', 'blue', gkCharFor('blue'), 'GK');
    }
    addPlayer(FIELD_WIDTH - gkX, FIELD_HEIGHT / 2, '#7F1D1D', 'red', gkCharFor('red'), 'GK');

    if (blueTeamSetup.length === 0) {
        let count = modeCount(currentMode);
        let defaultChars = defaultStarterIds.slice(0, count).map(id => characterDB[id]);
        blueTeamSetup = assignRoles(defaultChars, currentMode);
    }

    const usedIds = new Set();
    const blueCoords = computeLineupFieldCoords(blueTeamSetup, false, false);
    blueCoords.forEach(({ item, fx, fy }) => {
        usedIds.add(item.char.id);
        addPlayer(fx, fy, '#2563EB', 'blue', item.char, item.role);
    });

    if (currentMode !== 'test') {
        if (rivalTeamSetup.length === 0) {
            buildDefaultRivalSetup(false);
        }
        const redCoords = computeLineupFieldCoords(rivalTeamSetup, true, false);
        redCoords.forEach(({ item, fx, fy }) => {
            usedIds.add(item.char.id);
            addPlayer(fx, fy, '#DC2626', 'red', item.char, item.role);
        });
    }

    rebuildBenchPlayers(usedIds);

    isPaused = true;
    kickoffResumeTimer = autoStart ? 54 : 0; // ~900 ms a 60 pasos/s, respetando pausa manual
}

function switchRandomPlayer() {
    let blues = players.filter(p => p.team === 'blue' && !p.isGK);
    // Con muchos jugadores alterna solo entre los 3 más cercanos al balón
    if (blues.length > 5 && ball) {
        const near = [...blues].sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y)).slice(0, 3);
        const ci = near.indexOf(activeBluePlayer);
        activeBluePlayer = near[(ci + 1) % near.length];
        manualOverride = true;
        return;
    }
    if (blues.length > 1) {
        let currentIndex = blues.indexOf(activeBluePlayer);
        let nextIndex = (currentIndex + 1) % blues.length;
        activeBluePlayer = blues[nextIndex];
        manualOverride = true;
    }
}

function checkCollisions() {
    for (let i = 0; i < players.length; i++) {
        for (let j = i + 1; j < players.length; j++) {
            let p1 = players[i];
            let p2 = players[j];
            if (p1.team !== p2.team && (p1.isDribbling > 0 || p2.isDribbling > 0)) continue;

            let dist = distance(p1.x, p1.y, p2.x, p2.y);
            let minDist = p1.radius + p2.radius;
            let zDiff = Math.abs(p1.z - p2.z);

            if (dist < minDist && zDiff < 20) {
                let overlap = minDist - dist;
                let angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
                p1.x -= Math.cos(angle) * (overlap / 2);
                p1.y -= Math.sin(angle) * (overlap / 2);
                p2.x += Math.cos(angle) * (overlap / 2);
                p2.y += Math.sin(angle) * (overlap / 2);
            }
        }
    }
}

let activeRedPlayer = null, manualOverrideRed = false;
const _autoSw = { blue: 0, red: 0 };   // frame del último cambio automático (por equipo)
let _simFrame = 0;
// Cambio automático con histéresis: solo cambia si el candidato lo vale (mucho más cerca de donde va el balón)
// y pasó un tiempo mínimo desde el último cambio. Evita el "parpadeo" entre dos jugadores cercanos.
function pickAutoSwitch(team, current) {
    _simFrame++;
    const bx = ball.x + ball.vx * 8, by = ball.y + ball.vy * 8;       // hacia dónde va el balón
    const score = p => distance(p.x, p.y, ball.x, ball.y) * 0.5 + distance(p.x, p.y, bx, by) * 0.5;
    let best = null, bs = Infinity;
    for (const p of players) if (p.team === team && !p.isGK) { const s = score(p); if (s < bs) { bs = s; best = p; } }
    if (!best) return null;
    if (!current || !players.includes(current) || current.isGK) { _autoSw[team] = _simFrame; return best; }
    if (best === current) return current;
    const cs = score(current);
    const margin = Math.max(28, cs * 0.3);                            // debe ser claramente mejor
    if (cs - bs > margin && _simFrame - _autoSw[team] > 30) { _autoSw[team] = _simFrame; return best; }
    return current;
}
function update() {
    if (aiVsAi) {
        activeBluePlayer = null;
        manualOverride = false;
        for (let p of players) {
            if (p.team === 'blue') p.isActive = false;
        }
    } else {
        if (keys[' '] || pendingTouches[' ']) {
            let hasBall = (activeBluePlayer && ball.possessor === activeBluePlayer);
            if (!hasBall) switchRandomPlayer();
            keys[' '] = false;
            pendingTouches[' '] = false;
        }

        for (let p of players) {
            if (p.team === 'blue') p.isActive = false;
        }

        let closestBlue = null;
        let minDist = Infinity;

        if (ball.possessor && ball.possessor.team === 'blue' && !ball.possessor.isGK) {
            activeBluePlayer = ball.possessor;
            manualOverride = false;
        } else if (!manualOverride) {
            const cand = pickAutoSwitch('blue', activeBluePlayer);
            if (cand) activeBluePlayer = cand;
        }
    }

    // Equipo ROJO controlado por un celular (REMOTE.red): mismo esquema que el azul
    for (const p of players) if (p.team === 'red') p.isActive = false;
    if (REMOTE.red.connected && !aiVsAi) {
        const rk = REMOTE.red.keys, rt = REMOTE.red.touches;
        if (rk[' '] || rt[' ']) {
            if (!(activeRedPlayer && ball.possessor === activeRedPlayer)) {
                const reds = players.filter(p => p.team === 'red' && !p.isGK);
                const near = [...reds].sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y)).slice(0, 3);
                const ci = near.indexOf(activeRedPlayer);
                activeRedPlayer = near[(ci + 1) % near.length];
                manualOverrideRed = true;
            }
            rk[' '] = false; rt[' '] = false;
        }
        if (ball.possessor && ball.possessor.team === 'red' && !ball.possessor.isGK) {
            activeRedPlayer = ball.possessor; manualOverrideRed = false;
        } else if (!manualOverrideRed || !activeRedPlayer) {
            const cand = pickAutoSwitch('red', activeRedPlayer);
            if (cand) activeRedPlayer = cand;
        }
        if (activeRedPlayer && players.includes(activeRedPlayer)) activeRedPlayer.isActive = true;
    } else { activeRedPlayer = null; }

    if (isTouchDevice) {
        let hasBall = Boolean(activeBluePlayer && ball.possessor === activeBluePlayer);
        if (domCache.touchHasBall !== hasBall) {
            domCache.touchHasBall = hasBall;
            const btnJ = document.getElementById('touchJ');
            const btnK = document.getElementById('touchK');
            const btnSwitch = document.getElementById('touchSwitch');

            if (hasBall) {
                btnJ.innerHTML = 'PAS<span class="absolute text-[8px] top-1">⬆️</span><span class="absolute text-[8px] bottom-1">⬇️</span>';
                btnK.innerHTML = 'DIS<span class="absolute text-[8px] top-1">⬆️</span><span class="absolute text-[8px] bottom-1">⬇️</span>';
                btnSwitch.style.backgroundColor = '#6B7280';
                btnSwitch.style.opacity = '0.5';
                btnSwitch.disabled = true;
            } else {
                btnJ.innerHTML = 'HOM<span class="absolute text-[8px] top-1">⬆️</span><span class="absolute text-[8px] bottom-1">⬇️</span>';
                btnK.innerHTML = 'ENT<span class="absolute text-[8px] top-1">⬆️</span><span class="absolute text-[8px] bottom-1">⬇️</span>';
                btnSwitch.style.backgroundColor = '#2563EB';
                btnSwitch.style.opacity = '0.8';
                btnSwitch.disabled = false;
            }
        }
    }

    if (pickupTimer > 0) pickupTimer--;
    let outfieldPlayers = players.filter(p => !p.isGK);
    const is7 = currentMode === '7';
    const is11 = currentMode === '11';
    const is5 = currentMode === '5';
    // Los puntos amarillos aparecen cuando un tercio de los jugadores de campo está cansado (≤ 55),
    // en oleadas de 3 (3v3), 4 (5v5) o 5 (7v7). Pueden convivir hasta 2 oleadas en cancha.
    const tired = outfieldPlayers.filter(p => p.stamina <= 55).length;
    let spawnCondition = outfieldPlayers.length > 0 && tired >= Math.max(1, Math.ceil(outfieldPlayers.length / 3));
    if (is11) {
        // 11v11: solo si el promedio de estamina de tu línea defensiva u ofensiva cae por debajo de 25%
        const avgOf = roles => { const l = outfieldPlayers.filter(p => p.team === 'blue' && roles.includes(p.role)); return l.length ? l.reduce((a, p) => a + p.stamina, 0) / l.length : 100; };
        spawnCondition = avgOf(['CB', 'LB', 'RB', 'CDM']) < 25 || avgOf(['ST', 'LW', 'RW']) < 25;
    }
    const waveSize = is11 ? 4 : is7 ? 5 : ((is5 || currentMode === '4') ? 4 : 3);

    if (spawnCondition && staminaPickups.length <= waveSize && pickupTimer <= 0) {
        for (let i = 0; i < waveSize; i++) {
            let px, py;
            do {
                px = 50 + Math.random() * (FIELD_WIDTH - 100);
                py = 50 + Math.random() * (FIELD_HEIGHT - 100);
            } while (distance(px, py, ball.x, ball.y) < 160);

            const pMesh = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.8, 0),
                new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
            );
            pMesh.position.set(to3DX(px), 1.0, to3DZ(py));
            scene.add(pMesh);
            staminaPickups.push({ x: px, y: py, radius: 15, mesh: pMesh });
        }
        pickupTimer = is7 ? 260 : 320;   // ~12-20 s reales entre oleadas
    }

    for (let i = staminaPickups.length - 1; i >= 0; i--) {
        let pck = staminaPickups[i];
        pck.mesh.rotation.y += 0.05;
        let taker = players.find(p => !p.isGK && distance(p.x, p.y, pck.x, pck.y) < p.radius + pck.radius && p.z < 10);
        if (taker) {
            taker.stamina = Math.min(100, taker.stamina + 40);
            scene.remove(pck.mesh);
            if (pck.mesh.geometry) pck.mesh.geometry.dispose();
            if (pck.mesh.material) pck.mesh.material.dispose();
            staminaPickups.splice(i, 1);
        }
    }

    if (activeBluePlayer) {
        activeBluePlayer.isActive = true;
        const hud = document.getElementById('statsHUD');
        if (!domCache.hudVisible) {
            hud.classList.remove('hidden');
            domCache.hudVisible = true;
        }
        const nextName = `#${activeBluePlayer.charData.num} ${activeBluePlayer.charData.name}`;
        if (domCache.hudName !== nextName) {
            domCache.hudName = nextName;
            document.getElementById('hudName').innerText = nextName;
        }
        const vStr = String(activeBluePlayer.stats.vel);
        const cStr = String(activeBluePlayer.stats.con);
        const pStr = String(activeBluePlayer.stats.pot);
        const eStr = String(activeBluePlayer.stats.ent);
        if (domCache.hudVel !== vStr) { domCache.hudVel = vStr; document.getElementById('hudVel').innerText = vStr; }
        if (domCache.hudCon !== cStr) { domCache.hudCon = cStr; document.getElementById('hudCon').innerText = cStr; }
        if (domCache.hudPot !== pStr) { domCache.hudPot = pStr; document.getElementById('hudPot').innerText = pStr; }
        if (domCache.hudEnt !== eStr) { domCache.hudEnt = eStr; document.getElementById('hudEnt').innerText = eStr; }
    } else if (domCache.hudVisible) {
        document.getElementById('statsHUD').classList.add('hidden');
        domCache.hudVisible = false;
    }

    for (let p of players) { p.update(ball, activeBluePlayer, players); }
    checkCollisions();
    ball.update();
    Replay.capture();

    if (ball.possessor) {
        teamAnalytics[ball.possessor.team].possessionFrames++;
    } else if (ball.lastTeam) {
        teamAnalytics[ball.lastTeam].possessionFrames++;
    }
}

const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function updateCamera3D() {
    if (!ball) return;
    const bx = to3DX(ball.x);
    const bz = to3DZ(ball.y);

    const kc = FIELD_HEIGHT / 450;   // la cámara TV sube y se aleja en canchas grandes
    if (typeof celebrationState !== 'undefined' && celebrationState.active && celebrationState.scorer) {
        const sc = celebrationState.scorer;
        const sx = to3DX(sc.x), sz = to3DZ(sc.y);
        _camTargetPos.set(sx + Math.cos(sc.facingAngle + 0.6) * 10, 6.5, sz + Math.sin(sc.facingAngle + 0.6) * 10 + 8);
        _camLookTarget.set(sx, 2.2, sz);
        camera.position.lerp(_camTargetPos, 0.07);
        camera.lookAt(_camLookTarget);
    } else if (cameraMode === 0) {
        const targetCamX = bx * 0.45;
        const targetCamZ = 44 * kc + bz * 0.25;
        _camTargetPos.set(targetCamX, 38 * kc, targetCamZ);
        _camLookTarget.set(bx * 0.55, 0, bz * 0.4);
        camera.position.lerp(_camTargetPos, 0.06);
        camera.lookAt(_camLookTarget);
    } else if (cameraMode === 1) {
        const targetCamX = bx * 0.75;
        const targetCamZ = bz * 0.65 + 26;
        _camTargetPos.set(targetCamX, 21, targetCamZ);
        _camLookTarget.set(bx, 1, bz);
        camera.position.lerp(_camTargetPos, 0.08);
        camera.lookAt(_camLookTarget);
    } else {
        _camTargetPos.set(0, 62 * kc, 12 * kc);
        _camLookTarget.set(0, 0, 0);
        camera.position.lerp(_camTargetPos, 0.06);
        camera.lookAt(_camLookTarget);
    }
}

// Anillo de recarga del regate + atenuado cuando no tienes el balón
const regBtnEl = document.getElementById('touchDribble');
const regCooldownEl = document.getElementById('regCooldown');
let regUiKey = '';
function updateDribbleButtonUI() {
    const p = activeBluePlayer;
    const hasBall = !!(p && ball && ball.possessor === p);
    const frac = (p && p.dribbleCooldown > 0) ? Math.min(1, p.dribbleCooldown / Math.max(1, p.dribbleCooldownMax)) : 0;
    const q = Math.round(frac * 24);
    const key = (hasBall ? 1 : 0) + ':' + q;
    if (key === regUiKey) return;
    regUiKey = key;
    regBtnEl.style.opacity = hasBall ? '1' : '0.5';
    regCooldownEl.style.background = q > 0
        ? `conic-gradient(rgba(15, 23, 42, 0.8) ${(q / 24) * 360}deg, rgba(250, 204, 21, 0.95) 0)`
        : 'none';
}

let _lodFrame = 0;
function render3D() {
    updateFX3D();
    updateDribbleButtonUI();
    if (ball) ball.sync3D();
    _lodFrame++;
    const lod = players.length > 14 && ball;
    for (let p of players) {
        if (lod && (_lodFrame & 1) && p.z <= 0 && distance(p.x, p.y, ball.x, ball.y) > 380 && !(celebrationState.active)) continue;
        p.sync3D();
    }
    updateBench3D();

    if (activeBluePlayer && ball && ball.possessor === activeBluePlayer && activeBluePlayer.passTarget) {
        const pt = activeBluePlayer.passTarget;
        passRing3D.visible = true;
        passRing3D.position.set(to3DX(pt.x), 0.05, to3DZ(pt.y));

        passLine3D.visible = true;
        passLinePoints[0].set(to3DX(activeBluePlayer.x), 0.2, to3DZ(activeBluePlayer.y));
        passLinePoints[1].set(to3DX(pt.x), 0.2, to3DZ(pt.y));
        passLine3D.geometry.setFromPoints(passLinePoints);
    } else {
        passRing3D.visible = false;
        passLine3D.visible = false;
    }

    // Zonas de gol (Depredador/Genio activado en el jugador que controlas)
    {
        const pz = (typeof Predator !== 'undefined' && activeBluePlayer && ball) ? Predator.visibleZones(activeBluePlayer, ball, players) : [];
        const rr = Predator.R() * SCALE;
        predRings3D.forEach((m, i) => {
            const z = pz[i];
            if (!z) { m.visible = false; return; }
            m.visible = true; m.position.set(to3DX(z.x), 0.06, to3DZ(z.y)); m.scale.set(rr, rr, 1);
        });
    }

    updateCamera3D();
    renderer.render(scene, camera);
}
