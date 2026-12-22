// estado-partido.js — Estado del partido, marcador, goles y UI de estadísticas

// ==========================================
// 9. LÓGICA DEL JUEGO Y REACCIONES EN BANCA
// ==========================================
let matchTimer = MATCH_DURATION_SEC;
let simTimerAccum = 0;
let matchStats = { blue: { goals: {}, assists: {} }, red: { goals: {}, assists: {} } };

// Persistencia de stats individuales entre reinicios de posición (goles no deben borrar ratings)
let persistentPlayerStats = {};
let skipNextStatsSnapshot = false;
// Medio tiempo y cambios
let halftimeDone = false;
let blueBench = [];           // banca local: cambios elegidos (1 por modo, 3 en 11 vs 11)
let rivalBench = [];          // banca rival (se aplican en el medio tiempo)
let rivalBenchTouched = false;
let subUsed = false;          // ya se hicieron los cambios del medio tiempo
function subLimit() { return currentMode === '11' ? 3 : 1; }
let retiredPlayers = [];      // jugadores que salieron de cambio (para el informe final)

function snapshotPlayerStats() {
    if (skipNextStatsSnapshot) { skipNextStatsSnapshot = false; return; }
    const _cnt = {};
    for (const p of players) {
        const k0 = `${p.team}_${p.charData.id}`; _cnt[k0] = (_cnt[k0] || 0) + 1;
        persistentPlayerStats[statKey(p, _cnt[k0])] = {
            matchRating: p.matchRating,
            perfStats: { ...p.perfStats },
            stamina: p.stamina,
            celebrateEnd: p.celebrateEnd || 0
        };
    }
}

function statKey(p, n) { return `${p.team}_${p.charData.id}` + (n > 1 ? `#${n}` : ''); }
function restorePlayerStats(p) {
    let n = 1;
    for (const q of players) { if (q === p) break; if (q.team === p.team && q.charData.id === p.charData.id) n++; }
    const snap = persistentPlayerStats[statKey(p, n)];
    if (snap) {
        p.matchRating = snap.matchRating;
        p.perfStats = { ...snap.perfStats };
        // Ligera recuperación de stamina tras el gol, sin recarga completa
        const bonus = snap.staminaBonus !== undefined ? snap.staminaBonus : 10;
        const floor = snap.staminaFloor !== undefined ? snap.staminaFloor : 35;
        p.stamina = Math.max(floor, Math.min(100, snap.stamina + bonus));
        p.celebrateEnd = snap.celebrateEnd || 0;
    }
}
let teamAnalytics = {
    blue: { possessionFrames: 0, shots: 0, shotsOnTarget: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0 },
    red:  { possessionFrames: 0, shots: 0, shotsOnTarget: 0, passesAttempted: 0, passesCompleted: 0, tackles: 0, dribbles: 0 }
};
let isMatchEnded = false;
let kickoffResumeTimer = 0;
// Festejo de gol en curso (lógica en festejos.js)
const celebrationState = { active: false, timer: 0, elapsed: 0, team: null, scorer: null, assister: null, type: 'solo', joined: false, poseStarted: false };

let benchPlayers = [];
let benchReactionTimer = 0;
let benchLastScoringTeam = null;

// Caché de DOM para evitar escrituras repetidas en cada fotograma
const domCache = {
    hudVisible: false,
    hudName: '',
    hudVel: '',
    hudCon: '',
    hudPot: '',
    hudEnt: '',
    timerText: formatMatchClock(MATCH_DURATION_SEC),
    timerUrgent: false,
    touchHasBall: null
};

const pauseBtn = document.getElementById('pauseBtn');
const pauseOverlay = document.getElementById('pauseOverlay');
const pauseText = document.getElementById('pauseText');

pauseBtn.addEventListener('click', () => {
    if (isMatchEnded) return;
    isPaused = !isPaused;
    if (!isPaused) kickoffResumeTimer = 0;
    pauseBtn.innerText = isPaused ? "Reanudar" : "Pausar";
    if (isPaused) {
        pauseText.innerHTML = "PAUSA";
        pauseOverlay.classList.remove('hidden');
    } else {
        pauseOverlay.classList.add('hidden');
    }
});

function formatTime(seconds) {
    let m = Math.floor(seconds / 60);
    let s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function updateStatsUI() {
    const blueContainer = document.getElementById('blueStats');
    const redContainer = document.getElementById('redStats');
    function buildHTML(teamId) {
        let html = "";
        let stats = matchStats[teamId];
        let goalKeys = Object.keys(stats.goals);
        if (goalKeys.length > 0) {
            html += `<div class="mb-1 w-full"><strong>⚽ Goles</strong><br>`;
            goalKeys.forEach(scorer => {
                html += `<span>${scorer} (${stats.goals[scorer].join(' | ')})</span><br>`;
            });
            html += `</div>`;
        }
        let assistKeys = Object.keys(stats.assists);
        if (assistKeys.length > 0) {
            html += `<div class="w-full mt-1 border-t border-gray-600 pt-1"><strong>👟 Asistencias</strong><br>`;
            assistKeys.forEach(assist => {
                let count = stats.assists[assist];
                html += `<span>${assist} ${count > 1 ? 'x' + count : ''}</span><br>`;
            });
            html += `</div>`;
        }
        return html;
    }
    blueContainer.innerHTML = buildHTML('blue');
    redContainer.innerHTML = buildHTML('red');
}

function showGoalBanner() {
    const banner = document.getElementById('goalBanner');
    banner.classList.remove('opacity-0');
    setTimeout(() => banner.classList.add('opacity-0'), 1400);
}

function processGoal(scoringTeam) {
    showGoalBanner();
    spawnShockwave(ball.x, ball.y, scoringTeam === 'blue' ? 0x38bdf8 : 0xf87171);
    for (let p of players) {
        if (p.team === scoringTeam && !p.isGK) {
            // Se guarda en el snapshot de resetPositions y se reproduce durante la pausa del saque
            p.celebrateEnd = performance.now() + 1300 + Math.random() * 800;
        }
    }

    benchLastScoringTeam = scoringTeam;
    benchReactionTimer = 210;

    const concedingTeam = scoringTeam === 'blue' ? 'red' : 'blue';
    for (let p of players) {
        if (p.team === concedingTeam) {
            p.recordMatchEvent('goalConceded');
        }
    }

    let history = ball.touchHistory.filter(t => t.player.team === scoringTeam);
    let elapsed = MATCH_DURATION_SEC - matchTimer;
    let timeStr = `${Math.min(90, Math.floor(elapsed / 60) + 1)}'`;   // minuto del gol, estilo transmisión

    let scorerName = "Autogol";
    let assistName = null;
    let scorerPlayerObj = null, assistPlayerObj = null;

    // Usar touchHistory reciente o, como respaldo seguro, los últimos 2 jugadores del equipo anotador que tocaron el balón
    const recentTeamTouches = ball.recentTeamTouches ? ball.recentTeamTouches[scoringTeam] : [];
    const effectiveTouches = history.length > 0 ? history : recentTeamTouches;

    if (effectiveTouches.length > 0) {
        const scorerPlayer = effectiveTouches[effectiveTouches.length - 1].player;
        scorerName = scorerPlayer.charData.short;
        scorerPlayerObj = scorerPlayer;
        scorerPlayer.recordMatchEvent('goal');
        if (effectiveTouches.length > 1) {
            const assistPlayer = effectiveTouches[effectiveTouches.length - 2].player;
            assistName = assistPlayer.charData.short;
            if (assistName === scorerName) {
                assistName = null;
            } else {
                assistPlayer.recordMatchEvent('assist');
                assistPlayerObj = assistPlayer;
            }
        }
    }

    if (!matchStats[scoringTeam].goals[scorerName]) {
        matchStats[scoringTeam].goals[scorerName] = [];
    }
    matchStats[scoringTeam].goals[scorerName].push(timeStr);

    if (assistName) {
        matchStats[scoringTeam].assists[assistName] = (matchStats[scoringTeam].assists[assistName] || 0) + 1;
    }

    updateStatsUI();

    if (Math.abs(score.blue - score.red) >= 10) {
        endGame();
    }
    return { scorer: scorerPlayerObj, assister: assistPlayerObj };
}

function getCombinedStat(player, statName) {
    let total = player.stats[statName];
    for (let p of players) {
        if (p.team === player.team && p !== player && !p.isGK) {
            if (distance(p.x, p.y, player.x, player.y) < 60) {
                total += p.stats[statName] * 0.7;
            }
        }
    }
    return total;
}
