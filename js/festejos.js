// festejos.js — Cinemática jugable de festejo de gol (abrazos, salto a la espalda, carrera en solitario)
// Se activa tras cada gol (3.5 s). Cronómetro pausado, jugadores animados en tiempo real, cámara sobre el goleador.
const CELEBRATION = { enabled: true, frames: 210, runFrames: 100 };

function startGoalCelebration(scoringTeam, scorer, assister) {
    const cs = celebrationState;
    if (typeof Replay !== 'undefined') Replay.beginCelebration();
    cs.active = true; cs.timer = CELEBRATION.frames; cs.elapsed = 0; cs.team = scoringTeam;
    cs.scorer = scorer; cs.assister = assister; cs.joined = false; cs.poseStarted = false;
    cs.type = (assister && scorer) ? (scorer.stats.pot >= 75 ? 'assist_piggyback' : 'assist_hug') : 'solo';
    // El balón se queda quieto dentro de la red
    if (ball) { ball.possessor = null; ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0; ball.popZ = 0; ball.curveActive = false; }
    for (const p of players) {
        p.celebrateEnd = 0; p.stunTimer = 0; p.isDribbling = 0; p.actionTimer = 0; p.vx = 0; p.vy = 0;
        p.celebPose = null; p.isActive = false;
        if (p.z > 0) p.vz = Math.min(p.vz, 0);
        p.visualState = 'idle';
    }
    if (scorer) {
        scorer.facingAngle = Math.atan2((scorer.y < FIELD_HEIGHT / 2 ? 55 : FIELD_HEIGHT - 55) - scorer.y, (Math.max(140, Math.min(FIELD_WIDTH - 140, scorer.x)) - scorer.x) || 0.01);
    }
}

// Mueve a un jugador "a mano" (sus update() normales no corren durante el festejo)
function celebMove(p, tx, ty, speed, state) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d < 3) { p.vx = 0; p.vy = 0; return d; }
    p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
    p.x = Math.max(p.radius, Math.min(FIELD_WIDTH - p.radius, p.x + p.vx));
    p.y = Math.max(p.radius, Math.min(FIELD_HEIGHT - p.radius, p.y + p.vy));
    p.facingAngle = Math.atan2(p.vy, p.vx);
    p.animFrame += speed * 0.15;
    p.visualState = state || (speed > p.baseSpeed * 1.1 ? 'sprint' : 'walk');
    return d;
}

function celebGravity(p) {
    if (p.z > 0 || p.vz > 0) {
        p.z += p.vz; p.vz -= 0.6;
        if (p.z <= 0) { p.z = 0; p.vz = 0; }
    }
}

function updateGoalCelebration() {
    const cs = celebrationState;
    if (typeof Replay !== 'undefined') Replay.captureCelebration();
    cs.timer--; cs.elapsed++;
    const { scorer, assister, type } = cs;

    for (const p of players) celebGravity(p);

    // --- Goleador ---
    if (scorer) {
        const bandY = scorer.y < FIELD_HEIGHT / 2 ? 55 : FIELD_HEIGHT - 55;
        const bandX = Math.max(140, Math.min(FIELD_WIDTH - 140, scorer.x));
        if (!cs.joined) {
            if (cs.elapsed < CELEBRATION.runFrames) {
                const d = celebMove(scorer, bandX, bandY, scorer.baseSpeed * 1.15, 'celebrate_run');
                if (d < 14) cs.elapsed = Math.max(cs.elapsed, CELEBRATION.runFrames);
            } else {
                // Termina la carrera: pose firma
                if (!cs.poseStarted) {
                    cs.poseStarted = true;
                    scorer.celebPose = scorer.charData.id;
                    if (scorer.celebPose === 'isagi' || scorer.celebPose === 'rin') spawnShockwave(scorer.x, scorer.y, 0x22d3ee);
                }
                scorer.vx = 0; scorer.vy = 0;
                scorer.visualState = 'celebrate_pose';
            }
        }
    }

    // --- Asistidor ---
    if (assister && scorer) {
        const d = distance(assister.x, assister.y, scorer.x, scorer.y);
        if (!cs.joined && d > 22) {
            celebMove(assister, scorer.x, scorer.y, assister.sprintSpeed * 1.1, 'sprint');
        } else {
            if (!cs.joined) {
                cs.joined = true;
                if (type === 'assist_hug') { assister.vz = 3.2; scorer.vz = 3.2; }
            }
            if (type === 'assist_piggyback') {
                // Montado en la espalda mientras el goleador trota hacia la banda
                const bandY = scorer.y < FIELD_HEIGHT / 2 ? 55 : FIELD_HEIGHT - 55;
                celebMove(scorer, Math.max(140, Math.min(FIELD_WIDTH - 140, scorer.x)), bandY, scorer.baseSpeed * 0.55, 'piggyback_carrier');
                assister.x = scorer.x - Math.cos(scorer.facingAngle) * 10;
                assister.y = scorer.y - Math.sin(scorer.facingAngle) * 10;
                assister.z = 12; assister.vz = 0;
                assister.facingAngle = scorer.facingAngle;
                assister.visualState = 'piggyback_rider';
                scorer.visualState = 'piggyback_carrier';
            } else {
                assister.facingAngle = Math.atan2(scorer.y - assister.y, scorer.x - assister.x);
                scorer.facingAngle = Math.atan2(assister.y - scorer.y, assister.x - scorer.x);
                assister.visualState = 'hug'; scorer.visualState = 'hug';
                if (cs.elapsed % 45 === 0) { assister.vz = 3.2; scorer.vz = 3.2; }
            }
        }
    }

    // --- Compañeros: los más cercanos persiguen al goleador y lo rodean ---
    const mates = players.filter(p => p.team === cs.team && p !== scorer && p !== assister && !p.isGK && scorer)
        .sort((a, b) => distance(a.x, a.y, scorer.x, scorer.y) - distance(b.x, b.y, scorer.x, scorer.y));
    mates.forEach((p, i) => {
        const d = distance(p.x, p.y, scorer.x, scorer.y);
        if (i < (assister ? 2 : 3)) {
            const tx = scorer.x - Math.cos(scorer.facingAngle) * (24 + i * 10);
            const ty = scorer.y - Math.sin(scorer.facingAngle) * (24 + i * 10);
            if (d > 28) celebMove(p, tx, ty, p.sprintSpeed * 0.95, 'sprint');
            else {
                p.vx = 0; p.vy = 0;
                p.facingAngle = Math.atan2(scorer.y - p.y, scorer.x - p.x);
                p.visualState = 'celebrate_group';
                if (p.z === 0 && (cs.elapsed + i * 13) % 38 === 0) p.vz = 2.6;
            }
        } else if (d > 140) {
            celebMove(p, scorer.x, scorer.y, p.baseSpeed * 0.9, 'walk');
        } else {
            p.vx = 0; p.vy = 0; p.facingAngle = Math.atan2(scorer.y - p.y, scorer.x - p.x);
            p.visualState = 'celebrate_group';
        }
    });
    // Portero del equipo anotador: festeja sin moverse
    players.forEach(p => { if (p.isGK && p.team === cs.team) { p.vx = 0; p.vy = 0; p.visualState = 'celebrate_group'; } });

    // --- Equipo que recibió el gol: cabeza baja, caminando a su mitad ---
    const homeX = cs.team === 'blue' ? FIELD_WIDTH * 0.7 : FIELD_WIDTH * 0.3;
    players.forEach(p => {
        if (p.team === cs.team) return;
        if (p.isGK) { p.vx = 0; p.vy = 0; p.visualState = 'disappointed'; return; }
        const d = celebMove(p, homeX + (p.startX - FIELD_WIDTH / 2) * 0.1, p.startY, p.baseSpeed * 0.35, 'disappointed');
        if (d < 3) p.visualState = 'disappointed';
    });

    if (cs.timer <= 0) {
        cs.active = false;
        if (!isMatchEnded) {
            if (typeof Replay !== 'undefined' && Replay.canPlay()) Replay.start(() => resetPositions());
            else resetPositions();
        }
    }
}

// Llamado desde Ball.update tras sumar el gol
function afterGoalScored(scoringTeam, info) {
    if (CELEBRATION.enabled && info && info.scorer && !isMatchEnded) startGoalCelebration(scoringTeam, info.scorer, info.assister);
    else if (!isMatchEnded) resetPositions();
}
