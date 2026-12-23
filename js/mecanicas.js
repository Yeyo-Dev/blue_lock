// mecanicas.js — Mecánicas por stats y rasgos tácticos (se carga ANTES de jugador.js)
// Todos los valores de ajuste viven en MECH. Pon MECH.enabled.<x> = false para apagar una mecánica.
const MECH = {
    enabled: { duelConEnt: true, dribbleDash: true, carrySpeed: true, turnInertia: true, fonDegrade: true,
               antiSteal: true, leadPass: true, synergies: true, header: true, antiDribble: true,
               manMarker: true, sniper: true, ghost: true,
               aerialTouch: true, secondWind: true, quickRelease: true, slide: true, clearance: true, gkRebound: true },
    carryPenalty: 0.11,        // -11% velocidad punta con balón (se reduce con CON)
    dribbleDashPx: 16,         // impulso de regate (px/frame equivalentes, escala con ACE)
    dribbleStun: 28,
    antiDribble: { minAce: 75, minStamina: 15, cooldown: 90, cost: 8 },
    header: { range: 240, cooldown: 40, frames: 10 },   // Cabeceador: remate aéreo más rápido (10 frames en vez de 18)
    sniperRange: 370, normalRange: 330,
    ghostDelay: 36             // frames (0.6 s a 60 fps)
};

// Disparo: toque rápido (< quick frames) o mantener para cargar (fuerza hasta x maxMult y se puede ir apuntando)
// Alcance de las zonas de tiro (fracción del largo de la cancha medida desde la portería)
// Barrida: impulso (x sprintSpeed) y alcance de contacto con el rival (px)
const SLIDE = { dash: 1.65, reach: 62 };
const SHOT_ZONES = { green: 0.15, yellow: 0.32 };
const SHOT = { quick: 5, maxCharge: 22, maxMult: 1.35 };
const Mech = {
    n(v) { return Math.max(0, Math.min(1, (v - 50) / 49)); },

    // Regate: CON del atacante vs ENT del defensor (POT ya no decide)
    duelWins(att, def) {
        if (!MECH.enabled.duelConEnt) return null;
        const c = this.n(att.stats.con), e = this.n(def.stats.ent);
        let atk = 45 + c * 50 + this.synCon(att) * 6;
        let dfn = 30 + e * 52 + (def.hasTrait('anchor') ? 3 : 0);
        if (def.isGK) dfn += 10;
        // probabilidad ~85–95% para CON 94–99 contra ENT medio
        const p = Math.max(0.08, Math.min(0.96, 0.5 + (atk - dfn) / 70));
        return Math.random() < p;
    },

    // anti_dribble: ignora el aturdimiento y reacciona con un dash
    tryAntiDribble(def, att) {
        const cfg = MECH.antiDribble;
        if (!MECH.enabled.antiDribble || !def.hasTrait('anti_dribble')) return false;
        if (def.stats.ace < cfg.minAce || def.stamina <= cfg.minStamina || (def.antiDribbleCd || 0) > 0) return false;
        def.antiDribbleCd = cfg.cooldown;
        def.stamina -= cfg.cost;
        def.shadowDashTimer = 14;
        const tx = att.x + Math.cos(att.facingAngle) * 38, ty = att.y + Math.sin(att.facingAngle) * 38;
        def.shadowDashAngle = Math.atan2(ty - def.y, tx - def.x);
        return true;
    },

    // Aplica el resultado de un regate a todos los rivales cercanos. Devuelve true si venció a alguien.
    resolveDribble(att, players, ball, range, knock) {
        let beat = false;
        for (const opp of players) {
            if (opp.team === att.team || distance(att.x, att.y, opp.x, opp.y) >= range) continue;
            if (this.tryAntiDribble(opp, att)) continue;           // el antirregate se libra
            let win = this.duelWins(att, opp);
            if (win === null) return null;                          // mecánica apagada → comportamiento original
            if (win) {
                beat = true;
                opp.knockDown(att.x, att.y, knock, 2.8);
                if (MECH.enabled.dribbleDash) opp.stunTimer = Math.max(opp.stunTimer, Math.round(knock * 0.5 + 8));
                if (ball.possessor === opp) {
                    ball.possessor = null; ball.lastTeam = att.team;
                    ball.vx = (Math.random() - 0.5) * 4; ball.vy = (Math.random() - 0.5) * 4;
                }
            }
        }
        if (beat && MECH.enabled.dribbleDash) {
            const a = this.n(att.stats.ace);
            att.vx += Math.cos(att.facingAngle) * (1.2 + a * 1.8);
            att.vy += Math.sin(att.facingAngle) * (1.2 + a * 1.8);
        }
        return beat;
    },

    // Multiplicador de velocidad al llevar balón (CON alto casi no pierde)
    carryMult(p, sprinting) {
        if (!MECH.enabled.carrySpeed || !sprinting) return 1;
        return 1 - MECH.carryPenalty * (1 - this.n(p.stats.con) * 0.85);
    },

    // Inercia de giro: devuelve factor de velocidad conservada tras un cambio de dirección
    turnFactor(p, prevAngle, newAngle) {
        if (!MECH.enabled.turnInertia) return 1;
        let d = Math.abs(newAngle - prevAngle);
        if (d > Math.PI) d = 2 * Math.PI - d;
        const deg = d * 180 / Math.PI;
        if (deg < 35) return 1;
        const keepMax = 0.45 + this.n(p.stats.con) * 0.20;          // CON 99 conserva ~65% en giro de 180°
        const keepMin = 0.05 + this.n(p.stats.con) * 0.40;          // con balón: CON bajo pierde 85-95%
        const t = Math.min(1, (deg - 35) / 85);
        return 1 - t * (1 - (keepMin + (keepMax - keepMin) * (1 - Math.min(1, (deg - 35) / 145))));
    },

    // FON bajo y poca estamina: degradación técnica (0..1)
    fatigue(p) {
        if (!MECH.enabled.fonDegrade) return 0;
        if (p.stamina >= 40 || p.stats.fon >= 72) return 0;
        return Math.min(1, (40 - p.stamina) / 40) * (1 - this.n(p.stats.fon) * 0.6);
    },

    // Escudo anti-robo: resta CON del portador al hitChance (0..100)
    stealShield(carrier) {
        return MECH.enabled.antiSteal ? this.n(carrier.stats.con) * 14 : 0;
    },

    // Pase adelantado a la carrera del receptor
    leadPoint(passer, mate) {
        if (!MECH.enabled.leadPass) return { x: mate.x, y: mate.y };
        const p = this.n(passer.stats.pas);
        const sp = Math.hypot(mate.vx, mate.vy);
        if (sp < 0.4) return { x: mate.x, y: mate.y };
        const lead = 25 + p * 30;
        return { x: mate.x + (mate.vx / sp) * lead, y: mate.y + (mate.vy / sp) * lead };
    },

    // Sinergias de stats (≥ umbral)
    synVelAce(p) { return MECH.enabled.synergies && p.stats.vel + p.stats.ace >= 180 && Math.min(p.stats.vel, p.stats.ace) >= 88; },
    synConDis(p) { return MECH.enabled.synergies && p.stats.con + p.stats.dis >= 180 && Math.min(p.stats.con, p.stats.dis) >= 88; },
    synPotDis(p) { return MECH.enabled.synergies && p.stats.pot + p.stats.dis >= 184 && Math.min(p.stats.pot, p.stats.dis) >= 90; },
    synPasCon(p) { return MECH.enabled.synergies && p.stats.pas + p.stats.con >= 180 && Math.min(p.stats.pas, p.stats.con) >= 88; },
    synEntPot(p) { return MECH.enabled.synergies && p.stats.ent + p.stats.pot >= 180 && Math.min(p.stats.ent, p.stats.pot) >= 88; },
    synCon(p) { return this.synConDis(p) ? 1 : 0; },

    // Objetivo del marcador (man_marker): mayor GRL + goles*12 + asistencias*8
    pickMarkTarget(p, opponents) {
        let best = null, bs = -Infinity;
        for (const o of opponents) {
            const s = (o.stats.grl || 80) + (o.perfStats ? o.perfStats.goals * 12 + o.perfStats.assists * 8 : 0);
            if (s > bs) { bs = s; best = o; }
        }
        return best;
    }
,
    passNoise(p) { return (Math.random() - 0.5) * this.fatigue(p) * 0.5; },
    // Simula la trayectoria del balón con rosca (misma física que Ball.update) y devuelve la Y donde cruza la línea de gol
    curveCrossY(p, ang, force, cf, goalX, sniper) {
        let x = p.x, y = p.y, vx = Math.cos(ang) * force, vy = Math.sin(ang) * force;
        const fr = sniper ? 0.979 : 0.97, k = (p.stats.dis / 99) * CURVE_K * cf;
        for (let i = 0; i < 160; i++) {
            const sp = Math.hypot(vx, vy);
            if (sp > 3 && cf !== 0) { const a = Math.atan2(vy, vx) + k; vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
            vx *= fr; vy *= fr;
            const nx = x + vx, ny = y + vy;
            if ((goalX > x && nx >= goalX) || (goalX < x && nx <= goalX)) return y + (ny - y) * ((goalX - x) / (nx - x));
            x = nx; y = ny;
            if (sp < 0.6) break;
        }
        return null;
    },
    // Ángulo de salida que, con esa rosca, termina en (goalX, targetY): apunta a un lado y deja que la rosca lo traiga
    solveCurveAim(p, targetY, force, cf, goalX) {
        const base = Math.atan2(targetY - p.y, goalX - p.x);
        const sniper = p.hasTrait && p.hasTrait('sniper') && MECH.enabled.sniper;
        let best = base, bestErr = Infinity;
        for (let d = -1.3; d <= 1.3; d += 0.02) {
            const y = this.curveCrossY(p, base + d, force, cf, goalX, sniper);
            if (y === null) continue;
            const err = Math.abs(y - targetY);
            if (err < bestErr) { bestErr = err; best = base + d; }
        }
        return best;
    },
    // Zonas de tiro (como DLS): verde = dentro del área; amarilla = rango medio (exige dis >= 75); roja = lejos (exige dis >= 88).
    // Fuera de la zona que su disparo permite, el tiro sale menos preciso.
    shotZone(p) {
        const goalX = p.team === 'blue' ? FIELD_WIDTH : 0;
        const dG = Math.abs(goalX - p.x), dy = Math.abs(p.y - FIELD_HEIGHT / 2);
        const dis = p.stats.dis;
        let zone, noise;
        if (dG <= SHOT_ZONES.green * FIELD_WIDTH && dy <= GOAL_WIDTH * 0.95) { zone = 'green'; noise = 0.7; }
        else if (dG <= SHOT_ZONES.yellow * FIELD_WIDTH) { zone = 'yellow'; noise = dis >= 75 ? 1.0 : 1 + Math.min(0.5, (75 - dis) / 60); }
        else { zone = 'red'; noise = dis >= 88 ? 1.3 : 1.6 + Math.min(0.8, (88 - dis) / 50); }
        return { zone, noise };
    },
    shotNoise(p) { return (Math.random() - 0.5) * this.fatigue(p) * 0.35; },
    shotMult(p) { return this.synPotDis(p) ? 1.07 : 1; },
    curveMult(p) { return (0.7 + p.stats.dis / 99 * 0.5) * (this.synConDis(p) ? 1.8 : 1); },

    // Primer toque aéreo: devuelve true si el balón se escapa (no queda controlado)
    aerialTouch(p, ball) {
        if (!MECH.enabled.aerialTouch) return false;
        if (p.hasTrait && p.hasTrait('acrobatic')) return false;     // Acrobático: el control aéreo nunca se le escapa
        const c = p.stats.con;
        if (c >= 90) return false;
        if (c >= 72) return Math.random() < 0.06;
        if (Math.random() < Math.min(0.85, 0.35 + (72 - c) / 22 * 0.5)) {
            const a = Math.random() * Math.PI * 2, d = 25 + Math.random() * 20;
            ball.possessor = null; ball.passInFlight = false;
            ball.vx = Math.cos(a) * d * 0.09; ball.vy = Math.sin(a) * d * 0.09; ball.vz = 1.8;
            p.kickCooldown = 12;
            return true;
        }
        return false;
    },

    // Segundo aire: FON alto recupera caminando
    secondWind(p) { return (MECH.enabled.secondWind && p.stats.fon >= 80) ? this.n(p.stats.fon) * 0.02 : 0; },

    // Disparo rápido: DIS>90 reduce la animación de tiro
    kickTimer(p) { return (MECH.enabled.quickRelease && p.stats.dis > 90) ? 10 : 16; },

    // Barrida: ENT<65 torpe, ENT>=90 limpia
    failStun(p) { return !MECH.enabled.slide ? 15 : (p.stats.ent < 65 ? 35 : (p.stats.ent >= 90 ? 6 : 15)); },
    cleanBonus(p) { return MECH.enabled.slide ? (p.stats.ent >= 90 ? 0.15 : (p.stats.ent < 65 ? -0.15 : 0)) : 0; },
    clumsy(p) { return (MECH.enabled.slide && p.stats.ent < 65) ? 1.7 : 1; },

    // Portero: tiro potente (POT>90) rebota largo hacia el área
    gkRebound(gk, ball) {
        if (!MECH.enabled.gkRebound || !ball.isPowerShot || !ball.curveKicker || ball.curveKicker.team === gk.team) return false;
        const pot = ball.curveKicker.stats.pot;
        if (pot <= 90 || Math.hypot(ball.vx, ball.vy) < 7) return false;
        if (Math.random() > 0.25 + (pot - 90) / 9 * 0.4) return false;
        const out = gk.team === 'blue' ? 1 : -1;
        ball.vx = out * (7 + Math.random() * 3); ball.vy = (Math.random() - 0.5) * 8; ball.vz = 2.5;
        ball.isPowerShot = false; ball.curveActive = false; ball.lastTeam = gk.team;
        return true;
    },

    // Primer toque (PAS>85 y CON>82) o arquitecto (PAS+CON)
    firstTime(p) { return p.stats.pas > 85 && p.stats.con > 82; }
};


// Finta (doble toque): el rival cercano se lanza a la entrada y el portero sale a interceptar antes de tiempo
const FEINT_CD_MS = 3500;
// Recarga de la finta: 1 uso y luego espera; el rasgo 'fintero' permite 5 seguidas (mín. 0.25 s entre cada una) antes de recargar
function feintReady(p) {
    const now = performance.now(), max = p.hasTrait('fintero') ? 5 : 1;
    if (p._feintAt && now - p._feintAt > FEINT_CD_MS) p._feintN = 0;
    if ((p._feintN || 0) >= max) return false;
    if (p._feintAt && now - p._feintAt < 250) return false;
    p._feintN = (p._feintN || 0) + 1; p._feintAt = now;
    return true;
}
function feintBait(p) {
    if (p.stamina < 12 || p.z > 0) return;
    if (!feintReady(p)) return;
    p.stamina -= p.hasTrait('fintero') ? 6 : 10;
    p.visualState = 'dribble'; p.actionTimer = 15;
    const humanOpp = o => o.isActive && !aiVsAi && (o.team === 'blue' || REMOTE.red.connected);
    for (const o of players) {
        if (o.team === p.team || humanOpp(o)) continue;
        const d = distance(p.x, p.y, o.x, o.y);
        const ang = Math.atan2(p.y - o.y, p.x - o.x);
        if (o.isGK) {
            if (d < 280 && o.z === 0 && o.stamina > 5) {
                o.stamina -= 6;
                o.visualState = 'dive'; o.actionTimer = 26;
                o.diveAngle = ang; o.facingAngle = ang;
                o.vx = Math.cos(ang) * 4.6; o.vy = Math.sin(ang) * 4.6; o.vz = 3.6;
                o.stunTimer = Math.max(o.stunTimer || 0, 26);
            }
        } else if (d < 135 && o.z === 0 && o.stamina > 6) {
            o.stamina -= 6;
            o.visualState = 'tackle'; o.actionTimer = 20;
            o.tackleAngle = ang; o.facingAngle = ang;
            o.vx = Math.cos(ang) * (o.sprintSpeed * SLIDE.dash); o.vy = Math.sin(ang) * (o.sprintSpeed * SLIDE.dash);
            o.stunTimer = Math.max(o.stunTimer || 0, 30);     // falló: tarda en levantarse
        }
    }
    if (p.burstCooldown <= 0) { p.dribbleBurst = 14; p.burstCooldown = 55; }
    spawnShockwave(p.x, p.y, 0xfbbf24);
}
