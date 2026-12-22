// bucle-principal.js — Bucle principal de paso fijo y arranque

// ==========================================
// 11. BUCLE PRINCIPAL DE PASO FIJO Y CALIDAD ADAPTABLE
// ==========================================
const FIXED_STEP_MS = 1000 / 60;
let lastFrameTime = performance.now();
let timeAccumulator = 0;
let fpsSampleFrames = 0;
let fpsSampleTime = 0;
let qualityDowngraded = false;

function stepSimulation() {
    if (Replay.active) { Replay.step(); return; }   // repetición del gol: la simulación no avanza
    // Reanudación segura tras saque de gol (solo si el usuario no pausó manualmente)
    if (kickoffResumeTimer > 0) {
        if (pauseOverlay.classList.contains('hidden') && !isMatchEnded && preMatchMenu.classList.contains('hidden')) {
            kickoffResumeTimer--;
            if (kickoffResumeTimer <= 0) {
                isPaused = false;
            }
        }
        return;
    }

    if (isPaused || isMatchEnded) return;

    // Festejo de gol: el reloj no corre, pero todos se mueven y se animan
    if (celebrationState.active) { updateGoalCelebration(); return; }

    // Cronómetro: tiempo real de juego (sin contar pausas), escalado al marcador de 90
    simTimerAccum += FIXED_STEP_MS;
    if (simTimerAccum >= CLOCK_TICK_MS) {
        simTimerAccum -= CLOCK_TICK_MS;
        if (matchTimer > 0) {
            matchTimer--;
            const tStr = formatMatchClock(matchTimer);
            if (domCache.timerText !== tStr) {
                domCache.timerText = tStr;
                document.getElementById('matchTimerUI').innerText = tStr;
            }
            if (matchTimer <= 5 * 60 && !domCache.timerUrgent) {   // últimos 5 minutos en rojo
                domCache.timerUrgent = true;
                document.getElementById('matchTimerUI').classList.add('text-red-500');
            }
            if (matchTimer <= 0) {
                endGame();
                return;
            }
            if (!halftimeDone && matchTimer === MATCH_HALF_SEC) {
                if (aiVsAi) aiVsAiHalftime(); else openHalftime();
                return;
            }
        }
    }

    if (gameSpeed < 1) {
        frameRemainder += gameSpeed;
        if (frameRemainder >= 1) {
            update();
            frameRemainder -= 1;
        }
    } else {
        for (let i = 0; i < gameSpeed; i++) {
            update();
        }
    }
}

function gameLoop(now) {
    // Solicitar el siguiente cuadro al inicio para evitar congelamientos ante errores
    requestAnimationFrame(gameLoop);

    try {
        const rawDelta = now - lastFrameTime;
        lastFrameTime = now;
        const clampedDelta = Math.min(rawDelta, 100);

        // Ajuste adaptable de resolución si los FPS caen en móvil
        if (!isPaused && !qualityDowngraded) {
            fpsSampleFrames++;
            fpsSampleTime += clampedDelta;
            if (fpsSampleTime >= 2500) {
                const avgFps = (fpsSampleFrames * 1000) / fpsSampleTime;
                if (avgFps < 36 && currentPixelRatio > 1.0) {
                    currentPixelRatio = 1.0;
                    renderer.setPixelRatio(1.0);
                    syncRendererSize();
                    qualityDowngraded = true;
                }
                fpsSampleFrames = 0;
                fpsSampleTime = 0;
            }
        }

        timeAccumulator += clampedDelta;
        let subSteps = 0;
        while (timeAccumulator >= FIXED_STEP_MS && subSteps < 5) {
            stepSimulation();
            timeAccumulator -= FIXED_STEP_MS;
            subSteps++;
        }

        render3D();
        if (typeof Minimap !== 'undefined') Minimap.draw();
    } catch (err) {
        console.error("Error recuperado en gameLoop:", err);
    }
}

applyFieldForMode(currentMode);
resetPositions(false);
requestAnimationFrame(gameLoop);
