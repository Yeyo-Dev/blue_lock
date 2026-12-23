// jugador.js — Clase Player (movimiento, IA, habilidades)

// Ajustes de posicionamiento: cuánto suben los defensas (fracción del largo de cancha) y cuánto bajan los delanteros
const DEF_PUSH = { lastMan: 0.42, cb: 0.50, fb: 0.54, cbSide: 0.42 };
const ATT_DROP = { finalThird: 0.62, stLow: 0.36, stTrack: 170 };

// Doblez natural de rodillas y codos a partir de la rotación de muslo/brazo (x>0 en la pierna = hacia atrás)
function applyJointBend(rig) {
    const { leftLeg, rightLeg, leftArm, rightArm, leftKnee, rightKnee, leftElbow, rightElbow } = rig;
    if (!leftKnee) return;
    const knee = (leg, k) => { const x = leg.rotation.x; k.rotation.x = Math.min(2.4, 0.1 + Math.max(0, x) * 1.25 + Math.max(0, -x) * 0.22); };
    const elbow = (arm, e) => {
        const x = arm.rotation.x;
        let b = 0.25 + 0.7 * Math.min(1, Math.max(0, -x)) + Math.max(0, x) * 0.2;
        if (Math.abs(x) > 1.4 || Math.abs(arm.rotation.z) > 1.8) b = 0.12;     // brazos estirados (portero en vuelo, festejo)
        e.rotation.x = -Math.min(2.0, b);
    };
    knee(leftLeg, leftKnee); knee(rightLeg, rightKnee); elbow(leftArm, leftElbow); elbow(rightArm, rightElbow);
}

class Player {
    constructor(x, y, color, team, charData, role) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.radius = currentMode === '7' ? 9.5 : 12;   // 7v7: jugadores más chicos = más espacio
        this.color = color;
        this.team = team;
        this.charData = charData;
        this.baseStats = { ...charData };
        this.stats = { ...charData };
        this.traits = charData.traits || [];
        this.isGK = charData.isGK;
        // Variantes (CBL/CBR/LM/RM): `role` guarda el rol BASE (LB/RB/LW/RW) para toda la lógica; `variant` ajusta el comportamiento
        const fullRole = role || (this.isGK ? 'GK' : 'CM');
        this.variant = (typeof ROLE_BASE !== 'undefined' && ROLE_BASE[fullRole]) ? fullRole : null;
        this.role = this.variant ? ROLE_BASE[fullRole] : fullRole;
        this.deepFB = !!this.variant && this.variant[0] === 'C';     // lateral-central: muy defensivo
        this.wideMid = !!this.variant && !this.deepFB;               // interior de banda (LM/RM)

        // Estado del Camaleón (Reo Mikage)
        this.copiedStatKey = null;
        this.copiedFromShort = null;
        this.copyBadge = '';
        this.copyEvalTimer = 0;

        // Temporizadores de Sinergias y Rasgos
        this.synergyPulseTimer = 0;
        this.wallPassWindow = 0;
        this.wallPassPartner = null;
        this.wallPassRunTimer = 0;
        this.chemShotBoost = 0;
        this.chemConBoost = 0;
        this.chemPotBoost = 0;
        this.defWallActive = false;

        this.recalcDerivedPhysics();
        this.currentSpeed = this.baseSpeed;
        this.sprintBurstTimer = 0;

        this.stamina = 100;
        this.facingAngle = team === 'blue' ? 0 : Math.PI;
        this.isActive = false;
        this.kickCooldown = 0;
        this.stunTimer = 0;
        this.holdTimer = 0;

        this.headerTargetAngle = null;
        this.airAction = null;

        this.isDribbling = 0;
        this.dribbleCooldown = 0;
        this.aimAngle = this.facingAngle;
        this.passTarget = null;
        this.dribbleType = 1;

        this.tackleAngle = this.facingAngle;
        this.impactAngle = this.facingAngle;
        this.kickAngle = this.facingAngle;
        this.diveAngle = this.facingAngle;
        this.knockbackVx = 0;
        this.knockbackVy = 0;

        this.animFrame = 0;
        this.visualState = 'idle';
        this.actionTimer = 0;

        // Calificación del partido (inicia en 5.0) y contadores individuales
        this.matchRating = 5.0;
        this.perfStats = {
            goals: 0,
            assists: 0,
            passes: 0,
            tackles: 0,
            dribbles: 0,
            saves: 0
        };
        this.dribbleBurst = 0;      // ráfaga de velocidad tras regate exitoso
        this.burstCooldown = 0;     // evita encadenar ráfagas (1 cada ~2.5 s de juego)
        this.dribbleCooldownMax = 1; // para el anillo de recarga del botón REG
        this.celebrateEnd = 0;      // fin de la celebración (ms, performance.now)
        this._chemPhysActive = false; // estado previo de boosts químicos (evita recalc por frame)

        this.rig = buildPlayer3DMesh(this);
        if (currentMode === '7') this.rig.root.scale.setScalar(0.8);
        this.lastHudTick = 0;
    }

    recordMatchEvent(type) {
        const isFwd = (this.role === 'ST' || this.role === 'LW' || this.role === 'RW');
        const isMid = (this.role === 'CM' || this.role === 'CAM' || this.role === 'CDM');
        const isDef = (this.role === 'CB');

        let delta = 0;
        if (type === 'goal') {
            this.perfStats.goals++;
            delta = this.isGK ? 2.0 : (isDef ? 1.70 : (isMid ? 1.50 : 1.35));
        } else if (type === 'assist') {
            this.perfStats.assists++;
            delta = this.isGK ? 1.5 : (isDef ? 1.25 : (isMid ? 1.15 : 0.95));
        } else if (type === 'passCompleted') {
            this.perfStats.passes++;
            delta = isMid ? 0.16 : (isDef ? 0.14 : 0.10);
        } else if (type === 'passFailed') {
            delta = isFwd ? -0.07 : -0.10;
        } else if (type === 'dribble') {
            this.perfStats.dribbles++;
            delta = isFwd ? 0.35 : (isMid ? 0.30 : 0.25);
        } else if (type === 'tackle') {
            this.perfStats.tackles++;
            delta = isDef ? 0.55 : (isMid ? 0.40 : 0.25);
        } else if (type === 'save') {
            this.perfStats.saves++;
            delta = 0.65;
        } else if (type === 'shotOnTarget') {
            delta = isFwd ? 0.20 : 0.18;
        } else if (type === 'dispossessed') {
            delta = isDef ? -0.20 : -0.14;
        } else if (type === 'goalConceded') {
            delta = this.isGK ? -0.45 : (isDef ? -0.28 : (isMid ? -0.14 : -0.08));
        }

        this.matchRating = Math.max(3.0, Math.min(10.0, this.matchRating + delta));
    }

    // Pierna que usa para golpear hacia `angle` y su porcentaje (ver piernas.js)
    // Bloqueo: un balón rival que viene fuerte (tiro) se desvía en vez de controlarse.
    // Barriéndote desvías cualquier balón rival en movimiento; de pie solo controlas tiros flojos (según `con`).
    blockIncoming(ball) {
        if (!ball.lastTeam || ball.lastTeam === this.team) return false;
        const bs = Math.hypot(ball.vx, ball.vy);
        const sliding = this.visualState === 'tackle' && this.actionTimer > 0;
        const conF = this.stats.con / 99;
        let block = false;
        if (sliding) block = bs > 3.5;
        else if (bs > 9) block = Math.random() > (bs > 13 ? 0.05 : 0.15 + 0.4 * conF);
        else if (bs > 6.5 && ball.isPowerShot) block = Math.random() > 0.35 + 0.45 * conF;
        if (!block) return false;
        const base = Math.atan2(ball.vy, ball.vx) + Math.PI + (Math.random() - 0.5) * (sliding ? 1.8 : 1.3);
        const sp = bs * (sliding ? 0.38 : 0.45);
        ball.vx = Math.cos(base) * sp; ball.vy = Math.sin(base) * sp;
        if (!sliding) ball.vz += 1.5;
        ball.possessor = null; ball.lastTeam = this.team; ball.passInFlight = false;
        ball.curveActive = false; ball.isPowerShot = false;
        this.kickCooldown = 12;
        ball.registerTouch(this);
        spawnShockwave(this.x, this.y, 0xe2e8f0);
        return true;
    }

    legFor(angle) { return pickLeg(this.charData, angle, this.facingAngle, this.turnMomentum || 0); }
    shotForceLeg(pct) {
        const effDis = Math.min(99, this.stats.dis + (this.chemShotBoost > 0 ? 7 : 0));
        return calcStat(effDis * pct, 8.8, 18.2, 2.7);
    }
    passForceLeg(pct) {
        const effPas = Math.min(99, this.stats.pas + (this.hasTrait('genius') ? 4 : 0));
        return calcStat(effPas * pct, 7.6, 18.8, 2.65);
    }

    hasTrait(traitId) {
        return this.traits.includes(traitId);
    }

    recalcDerivedPhysics() {
        const effDis = Math.min(99, this.stats.dis + (this.chemShotBoost > 0 ? 7 : 0));
        const effPas = Math.min(99, this.stats.pas + (this.hasTrait('genius') ? 4 : 0));
        const effEnt = Math.min(99, this.stats.ent + (this.defWallActive ? 6 : 0) + (this.hasTrait('anchor') ? 3 : 0));
        const effPot = Math.min(99, this.stats.pot + (this.chemPotBoost > 0 ? 7 : 0) + (this.defWallActive ? 5 : 0));

        this.baseSpeed = this.isGK ? 2.5 : calcStat(this.stats.vel, 1.55, 3.35, 2.5);
        this.sprintSpeed = this.isGK ? 3.5 : calcStat(this.stats.vel, 2.15, 5.25, 2.7);
        this.accelBurstSpeed = this.isGK ? 3.5 : calcStat(this.stats.ace, 2.05, 5.45, 2.6);
        if (!this.isGK && Mech.synVelAce(this)) { this.sprintSpeed *= 1.04; this.accelBurstSpeed *= 1.06; }

        this.passForce = calcStat(effPas, 7.6, 18.8, 2.65);
        this.shootForce = calcStat(effDis, 8.8, 18.2, 2.7);
        this.tackleForce = calcStat(effEnt, 4.5, 11.5, 2.5);
        this.power = effPot;
    }

    // Lógica del Camaleón (Reo Mikage): copia al 95% una stat técnica según el contexto táctico
    evaluateCopycat(ball, players) {
        if (!this.hasTrait('copycat') || this.isGK) return;
        if (this.copyEvalTimer > 0) {
            this.copyEvalTimer--;
            return;
        }
        this.copyEvalTimer = 18; // Reevalúa cada ~0.3s

        const oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
        const distToOppGoal = Math.abs(oppGoalX - this.x);
        const teamHasBall = (ball.possessor && ball.possessor.team === this.team) || (!ball.possessor && ball.lastTeam === this.team);

        // Determinar qué stat le conviene más según la fase del partido
        let desiredStat = 'pas';
        if (!teamHasBall) {
            desiredStat = 'ent'; // Fase defensiva -> copiar entrada
        } else if (ball.possessor === this) {
            let nearOpp = false;
            for (let opp of players) {
                if (opp.team !== this.team && !opp.isGK && distance(this.x, this.y, opp.x, opp.y) < 75) {
                    nearOpp = true;
                    break;
                }
            }
            if (distToOppGoal < 280) {
                desiredStat = 'dis'; // Cerca del área rival -> copiar disparo
            } else if (nearOpp) {
                desiredStat = 'con'; // Bajo presión -> copiar control/regate
            } else {
                desiredStat = 'pas'; // Construcción -> copiar pase
            }
        } else {
            desiredStat = distToOppGoal < 260 ? 'dis' : 'pas';
        }

        // Buscar el jugador con mayor valor en esa stat dentro del rango (260px compañeros, 150px rivales)
        let bestCandidate = null;
        let bestCopiedVal = this.baseStats[desiredStat];

        for (let other of players) {
            if (other === this || other.isGK || other.hasTrait('copycat')) continue;
            const maxRange = (other.team === this.team) ? 260 : 150;
            if (distance(this.x, this.y, other.x, other.y) <= maxRange) {
                const rawVal = other.baseStats ? other.baseStats[desiredStat] : other.stats[desiredStat];
                const copiedVal = Math.round(rawVal * 0.95);
                if (copiedVal > bestCopiedVal) {
                    bestCopiedVal = copiedVal;
                    bestCandidate = other;
                }
            }
        }

        // Restaurar stats base y aplicar solo la habilidad copiada activa
        this.stats.con = this.baseStats.con;
        this.stats.pas = this.baseStats.pas;
        this.stats.dis = this.baseStats.dis;
        this.stats.ent = this.baseStats.ent;

        if (bestCandidate) {
            this.stats[desiredStat] = bestCopiedVal;
            this.copiedStatKey = desiredStat;
            this.copiedFromShort = bestCandidate.charData.short;
            this.copyBadge = `${desiredStat.toUpperCase()}_${bestCandidate.charData.short}`;
        } else {
            this.copiedStatKey = null;
            this.copiedFromShort = null;
            this.copyBadge = '';
        }
        this.recalcDerivedPhysics();
    }

    knockDown(attackerX, attackerY, duration = 35, knockSpeed = 2.6) {
        this.stunTimer = duration;
        this.visualState = 'fallen';
        this.impactAngle = Math.atan2(this.y - attackerY, this.x - attackerX);
        this.knockbackVx = Math.cos(this.impactAngle) * knockSpeed;
        this.knockbackVy = Math.sin(this.impactAngle) * knockSpeed;
        if (this.z === 0) this.vz = 1.6;
    }

    destroy3D() {
        scene.remove(this.rig.root);
        if (this.rig.labelSprite) {
            if (this.rig.labelSprite.material.map) this.rig.labelSprite.material.map.dispose();
            this.rig.labelSprite.material.dispose();
        }
    }

    jump(isDefensive = false) {
        if (this.z === 0) {
            let potFactor = Math.pow(this.stats.pot / 99, 2.5);
            let jumpForce = 2.0 + potFactor * 6.5;
            if (this.hasTrait('acrobatic')) jumpForce *= 1.12;
            if (isDefensive) jumpForce += (this.stats.ent / 99) * 2.5;
            this.vz = jumpForce;
            this.visualState = 'jump';
        }
    }

    update(ball, activePlayer, players) {
        // Entradas del jugador: el rojo usa las de su celular (REMOTE.red); el azul, teclado/gamepad/celular azul
        const keys = this.team === 'red' ? REMOTE.red.keys : _KEYS1;
        const analogJoy = this.team === 'red' ? REMOTE.red.joy : _JOY1;
        const pendingTouches = this.team === 'red' ? REMOTE.red.touches : _PT1;
        if (ball.possessor === this) {
            ball.registerTouch(this);
        }

        // Inercia de giro (para elegir pierna): giro suavizado de la dirección de carrera; se desvanece al detenerse
        {
            const spd = Math.hypot(this.vx, this.vy);
            if (spd > 0.5) {
                const h = Math.atan2(this.vy, this.vx);
                if (this.lastRunHeading !== undefined) {
                    let d = h - this.lastRunHeading;
                    while (d > Math.PI) d -= 2 * Math.PI;
                    while (d < -Math.PI) d += 2 * Math.PI;
                    this.turnMomentum = (this.turnMomentum || 0) * TURN.decay + d * TURN.gain * (1 - TURN.decay) * 8;
                }
                this.lastRunHeading = h;
            } else {
                this.turnMomentum = (this.turnMomentum || 0) * TURN.decay;
                this.lastRunHeading = undefined;
            }
        }
        if (this.kickCooldown > 0) this.kickCooldown--;
        if (this.dribbleCooldown > 0) this.dribbleCooldown--;
        if (this.burstCooldown > 0) this.burstCooldown--;
        if (this.isDribbling > 0) this.isDribbling--;
        if (this.actionTimer > 0) this.actionTimer--;
        if (this.synergyPulseTimer > 0) this.synergyPulseTimer--;
        if (this.wallPassWindow > 0) {
            this.wallPassWindow--;
            if (this.wallPassWindow === 0) this.wallPassPartner = null;
        }
        if (this.wallPassRunTimer > 0) this.wallPassRunTimer--;
        if (this.chemShotBoost > 0) this.chemShotBoost--;
        if (this.chemConBoost > 0) this.chemConBoost--;
        if (this.chemPotBoost > 0) this.chemPotBoost--;

        // Evaluar Camaleón (Reo) y Sinergia de Muralla Defensiva
        this.evaluateCopycat(ball, players);

        let wasDefWall = this.defWallActive;
        this.defWallActive = false;
        if (!this.isGK) {
            const mySynergies = SynergySystem.getTeammateSynergies(this, players);
            const ownGoalX = this.team === 'blue' ? 0 : FIELD_WIDTH;
            const inOwnHalf = Math.abs(this.x - ownGoalX) < FIELD_WIDTH * 0.52;
            for (let item of mySynergies) {
                if (item.syn.type === 'defensive_wall' && inOwnHalf && distance(this.x, this.y, item.mate.x, item.mate.y) < 145) {
                    this.defWallActive = true;
                    break;
                }
            }
        }
        const chemPhysNow = (this.chemShotBoost > 0) || (this.chemPotBoost > 0);
        if (wasDefWall !== this.defWallActive || chemPhysNow !== this._chemPhysActive) {
            this._chemPhysActive = chemPhysNow;
            this.recalcDerivedPhysics();
        }

        if (this.stunTimer > 0) {
            this.stunTimer--;
            this.x += this.knockbackVx;
            this.y += this.knockbackVy;
            this.knockbackVx *= 0.85;
            this.knockbackVy *= 0.85;
            this.x = Math.max(this.radius, Math.min(FIELD_WIDTH - this.radius, this.x));
            this.y = Math.max(this.radius, Math.min(FIELD_HEIGHT - this.radius, this.y));

            this.vx = 0;
            this.vy = 0;
            if (this.z <= 0) this.visualState = this.stunTimer > 12 ? 'fallen' : 'stunned';
        }

        if (this.stunTimer <= 0 || this.z > 0) {
            this.z += this.vz;
            if (this.z > 0) {
                this.vz -= 0.6;
            } else {
                this.z = 0;
                this.vz = 0;
                this.headerTargetAngle = null;
                this.airAction = null;
            }
        }

        if (this.antiDribbleCd > 0) this.antiDribbleCd--;
        if (this.headerCd > 0) this.headerCd--;
        if (this.firstTimeWin > 0) this.firstTimeWin--;
        if (this.shadowDashTimer > 0) {
            this.shadowDashTimer--;
            const sdSp = this.sprintSpeed * 1.5;
            this.x = Math.max(this.radius, Math.min(FIELD_WIDTH - this.radius, this.x + Math.cos(this.shadowDashAngle) * sdSp));
            this.y = Math.max(this.radius, Math.min(FIELD_HEIGHT - this.radius, this.y + Math.sin(this.shadowDashAngle) * sdSp));
            this.facingAngle = this.shadowDashAngle;
            this.visualState = 'sprint';
        }

        if (this.stunTimer > 0) return;

        // Escalado exponencial en resistencia: los maestros apenas se cansan y recuperan rápido
        const effCon = Math.min(99, this.stats.con + (this.chemConBoost > 0 ? 8 : 0) + (this.hasTrait('maestro') ? 3 : 0));
        const effEnt = Math.min(99, this.stats.ent + (this.defWallActive ? 6 : 0) + (this.hasTrait('anchor') ? 3 : 0));

        const fonNorm = Math.max(0, Math.min(1, (this.stats.fon - 50) / 49));
        const velNorm = Math.max(0, Math.min(1, (this.stats.vel - 50) / 49));
        const aceNorm = Math.max(0, Math.min(1, (this.stats.ace - 50) / 49));
        const conNorm = Math.max(0, Math.min(1, (effCon - 50) / 49));
        const entNorm = Math.max(0, Math.min(1, (effEnt - 50) / 49));

        const fonExp = Math.pow(fonNorm, 2.8);
        const velExp = Math.pow(velNorm, 2.5);
        const aceExp = Math.pow(aceNorm, 2.5);
        const enduranceFactor = fonExp * 0.72 + (velExp * 0.5 + aceExp * 0.5) * 0.28;

        // Rasgo 'winger' (Bandero): ahorro de estamina y extra de velocidad pegado a la banda
        const onFlank = (this.y < 92 || this.y > FIELD_HEIGHT - 92);
        const wingerBonus = (this.hasTrait('winger') && onFlank);

        // Gasto reducido ~28% para que la stamina rinda todo el partido de 5 minutos
        let sprintCost = Math.max(0.013, 0.30 * (1 - enduranceFactor * 0.94)) * (wingerBonus ? 0.65 : 1.0);
        sprintCost *= STAMINA.sprint;
        let walkCost = Math.max(0.0014, 0.034 * (1 - fonExp * 0.92));
        let tackleCost = Math.max(2.5, 22 * (1 - Math.pow(entNorm, 2.4) * 0.85));
        let dribbleCost = Math.max(1.0, 14 * (1 - Math.pow(conNorm, 2.4) * 0.88));
        let diveCost = Math.max(2.0, 13 - velExp * 7);

        // Recuperación +35% (sobre todo cuando caminas o estás quieto)
        let recoveryRate = (0.08 + (this.stamina / 100) * 0.34 + fonExp * 0.52 + (velExp + aceExp) * 0.08) * 1.35;

        let exhaustFactor = 1.0;
        if (this.stamina < 15) exhaustFactor = 0.38;
        else if (this.stamina < 40) exhaustFactor = 0.68;
        else if (this.stamina < 70) exhaustFactor = 0.90;

        let opposingGKHasBall = (ball.possessor && ball.possessor.isGK && ball.possessor.team !== this.team);

        if (this.isGK) {
            let maxHoldTime = (currentMode === '2' || currentMode === '3') ? 45 : 22;

            if (ball.possessor === this) {
                this.stamina = Math.min(100, this.stamina + recoveryRate);
                this.holdTimer++;
                if (this.holdTimer >= maxHoldTime) {
                    let angle = this.team === 'blue' ? 0 : Math.PI;
                    angle += (Math.random() - 0.5) * 0.5;
                    ball.kick(Math.cos(angle) * 12, Math.sin(angle) * 12, false, true);
                    this.holdTimer = 0;
                }
            } else {
                this.holdTimer = 0;
                let targetX = this.startX;
                let targetY = ball.y;

                // Portero lee la dirección del apuntado del rival con balón (como el cursor en DLS): cuando va a tirar,
                // se adelanta hacia donde apunta. No lee la rosca, y nunca es perfecto (depende de sus reflejos).
                const shooter = ball.possessor && ball.possessor.team !== this.team && !ball.possessor.isGK ? ball.possessor : null;
                if (shooter) {
                    const gx = this.team === 'blue' ? 0 : FIELD_WIDTH, dxg = gx - shooter.x, ca = Math.cos(shooter.aimAngle);
                    if (Math.abs(dxg) < FIELD_WIDTH * 0.36 && ca * Math.sign(dxg) > 0.2) {
                        const yAim = shooter.y + Math.sin(shooter.aimAngle) * (dxg / ca);
                        const charging = (shooter.shotCharge || 0) >= SHOT.quick;
                        const skill = (this.stats.ace + this.stats.vel) / 198;
                        const w = (charging ? 1 : 0.5) * (0.25 + 0.45 * skill);
                        targetY = targetY * (1 - w) + Math.max(GOAL_Y_START - 15, Math.min(GOAL_Y_END + 15, yAim)) * w;
                    }
                }

                // Zona restringida del portero para evitar que salga demasiado lejos del área
                // En 11v11 el área chica es más grande: más profundidad y ancho (hasta ~1.5 veces el arco)
                const big = FIELD_WIDTH >= 1200;
                const gkDepth = big ? 128 : 85;
                const gkSide = big ? 74 : 22;
                let minX = this.team === 'blue' ? 8 : FIELD_WIDTH - gkDepth;
                let maxX = this.team === 'blue' ? gkDepth : FIELD_WIDTH - 8;
                let minY = GOAL_Y_START - gkSide;
                let maxY = GOAL_Y_END + gkSide;

                if (ball.x >= minX && ball.x <= maxX && ball.y >= minY && ball.y <= maxY) {
                    targetX = ball.x;
                    targetY = ball.y;
                    if (!ball.possessor && distance(this.x, this.y, ball.x, ball.y) < 26) {
                        let pullAngle = Math.atan2(this.y - ball.y, this.x - ball.x);
                        ball.vx += Math.cos(pullAngle) * 0.4;
                        ball.vy += Math.sin(pullAngle) * 0.4;
                    }
                }

                const ballInGKZone = (ball.x >= minX - 15 && ball.x <= maxX + 15 && ball.y >= minY - 15 && ball.y <= maxY + 15);
                if (!ball.possessor && ballInGKZone && distance(this.x, this.y, ball.x, ball.y) < 88 && Math.hypot(ball.vx, ball.vy) > 4.5 && ball.z < 26) {
                    if (this.actionTimer <= 0 && this.stamina > diveCost * 1.5 && this.z === 0) {
                        this.visualState = 'dive';
                        this.actionTimer = 24;
                        this.stamina = Math.max(0, this.stamina - (diveCost * 1.5));

                        let predX = ball.x + ball.vx * 5;
                        let predY = ball.y + ball.vy * 5;
                        let diveAngle = Math.atan2(predY - this.y, predX - this.x);
                        this.diveAngle = diveAngle;
                        this.facingAngle = diveAngle;

                        let diveSpeed = 4.0 + (this.stats.vel / 99) * 2.0;
                        this.vx = Math.cos(diveAngle) * diveSpeed;
                        this.vy = Math.sin(diveAngle) * diveSpeed;
                        this.vz = 3.5 + (this.stats.pot / 99) * 1.0;

                        let distToBall = distance(this.x, this.y, ball.x, ball.y);
                        if (distToBall < 48) {
                            this.recordMatchEvent('save');
                            if (distToBall > 28) {
                                ball.vx *= -0.45;
                                ball.vy *= -0.45;
                                ball.vx += (Math.random() - 0.5) * 1.8;
                                ball.vy += (Math.random() - 0.5) * 1.8;
                            } else {
                                let pullAngle = Math.atan2(this.y - ball.y, this.x - ball.x);
                                ball.vx += Math.cos(pullAngle) * 1.2;
                                ball.vy += Math.sin(pullAngle) * 1.2;
                            }
                        }
                    }
                }

                if (this.visualState === 'dive' && (this.z > 0 || this.actionTimer > 10)) {
                    this.vx *= 0.95;
                    this.vy *= 0.95;
                    this.stamina = Math.min(100, Math.max(0, this.stamina - walkCost + Mech.secondWind(this)));
                } else {
                    targetX = Math.max(minX, Math.min(maxX, targetX));
                    targetY = Math.max(minY, Math.min(maxY, targetY));

                    let isMovingGK = distance(this.x, this.y, targetX, targetY) > 5;
                    if (isMovingGK) this.stamina = Math.min(100, Math.max(0, this.stamina - walkCost + Mech.secondWind(this)));
                    else this.stamina = Math.min(100, this.stamina + recoveryRate);

                    this.moveTo(targetX, targetY, this.baseSpeed * exhaustFactor);
                }
            }
        }
        else if (this.isActive && !aiVsAi && (this.team === 'blue' || REMOTE.red.connected)) {
            // Sin balón: sprint pegado al rival con balón = hombro automático repetido (presión)
            this.pressCd = (this.pressCd || 0) - 1;
            const _car = ball.possessor;
            if (_car && _car !== this && _car.team !== this.team && !_car.isGK && keys.Shift && this.z === 0 && this.pressCd <= 0 &&
                !(this.stunTimer > 0) && distance(this.x, this.y, _car.x, _car.y) < 36) {
                pendingTouches.j = true; this.pressCd = 24;
            }
            // Balón aéreo que viene hacia ti: salta solo a controlarlo
            if (!ball.possessor && ball.z > 12 && this.z === 0 && this.stamina > 10 && !(this.stunTimer > 0) && this.visualState !== 'tackle') {
                const toMe = (this.x - ball.x) * ball.vx + (this.y - ball.y) * ball.vy;
                if (toMe > 0 && distance(this.x, this.y, ball.x + ball.vx * 5, ball.y + ball.vy * 5) < 58 && distance(this.x, this.y, ball.x, ball.y) < 120) {
                    this.stamina -= 4; this.jump(false); this.airAction = 'control'; this.headerTargetAngle = null;
                    const ja = Math.atan2(ball.y + ball.vy * 5 - this.y, ball.x + ball.vx * 5 - this.x);
                    this.vx = Math.cos(ja) * this.sprintSpeed * 0.7; this.vy = Math.sin(ja) * this.sprintSpeed * 0.7;
                }
            }
            let dx = 0, dy = 0;
            if (analogJoy.active && (analogJoy.x !== 0 || analogJoy.y !== 0)) {
                dx = analogJoy.x;
                dy = analogJoy.y;
            } else {
                if (keys.w) dy -= 1;
                if (keys.s) dy += 1;
                if (keys.a) dx -= 1;
                if (keys.d) dx += 1;
            }

            if (dx !== 0 || dy !== 0) {
                this.aimAngle = Math.atan2(dy, dx);
            } else if (!ball.possessor) {
                this.aimAngle = this.team === 'blue' ? 0 : Math.PI;
            }

            // Cargando el disparo: el personaje se queda quieto y el stick/WASD solo da la dirección (aimAngle)
            if (ball.possessor === this && keys.kDown && (this.shotCharge || 0) >= SHOT.quick) { dx = 0; dy = 0; }
            let targetSpeed = this.baseSpeed;
            let isMoving = (dx !== 0 || dy !== 0);
            const joyMag = analogJoy.active ? Math.min(1, Math.hypot(dx, dy)) : 1;

            if (keys.Shift && this.stamina > 0 && isMoving) {
                if (this.sprintBurstTimer === 0) {
                    this.sprintBurstTimer = 26;
                }
                if (this.sprintBurstTimer > 1) {
                    this.sprintBurstTimer--;
                    const burstBlend = (this.sprintBurstTimer - 1) / 25;
                    targetSpeed = this.sprintSpeed * (1 - burstBlend) + this.accelBurstSpeed * burstBlend;
                } else {
                    targetSpeed = this.sprintSpeed;
                }
                if (wingerBonus) targetSpeed *= 1.08;
                this.stamina = Math.max(0, this.stamina - sprintCost);
            } else if (isMoving) {
                this.sprintBurstTimer = 0;
                targetSpeed = this.baseSpeed * (0.45 + 0.55 * joyMag) * (wingerBonus ? 1.06 : 1.0);
                this.stamina = Math.min(100, Math.max(0, this.stamina - walkCost + Mech.secondWind(this) + recoveryRate * STAMINA.jogRecover));
            } else {
                this.sprintBurstTimer = 0;
                this.stamina = Math.min(100, this.stamina + recoveryRate);
            }

            targetSpeed *= exhaustFactor;
            if (ball.possessor === this) targetSpeed *= Mech.carryMult(this, !!keys.Shift);

            let accelFactor = 0.045 + Math.pow(aceNorm, 2.4) * 0.30;
            this.currentSpeed += (targetSpeed - this.currentSpeed) * accelFactor;

            if (this.z <= 0) {
                if (dx !== 0 || dy !== 0) {
                    const length = Math.hypot(dx, dy);
                    const newHeading = Math.atan2(dy, dx);
                    if (ball.possessor === this && this.moveHeading !== undefined && this.currentSpeed > this.baseSpeed * 0.8) {
                        this.currentSpeed *= Mech.turnFactor(this, this.moveHeading, newHeading);
                    }
                    this.moveHeading = newHeading;
                    this.vx = (dx / length) * this.currentSpeed;
                    this.vy = (dy / length) * this.currentSpeed;
                } else {
                    this.vx = 0;
                    this.vy = 0;
                    this.currentSpeed = this.baseSpeed;
                }
            } else {
                if (dx !== 0 || dy !== 0) {
                    const length = Math.hypot(dx, dy);
                    this.vx += (dx / length) * 0.3;
                    this.vy += (dy / length) * 0.3;
                    let maxAirSpeed = this.sprintSpeed + 2;
                    let airSpeed = Math.hypot(this.vx, this.vy);
                    if (airSpeed > maxAirSpeed) {
                        this.vx = (this.vx / airSpeed) * maxAirSpeed;
                        this.vy = (this.vy / airSpeed) * maxAirSpeed;
                    }
                }
            }

            if (ball.possessor !== this) {
                this.shotCharge = 0; keys.kRel = false;
                if (this.isActive) { const _z = document.getElementById(this.team === 'red' ? 'zoneRed' : 'zoneBlue'); if (_z) _z.style.display = 'none'; }
                const _b = document.getElementById(this.team === 'red' ? 'chgRed' : 'chgBlue'); if (_b && this.isActive) _b.style.display = 'none';
            }
            if (ball.possessor === this) {
                this.passTarget = null;
                let bestScore = -Infinity;
                for (let p of players) {
                    if (p.team === this.team && p !== this && !p.isGK) {
                        let d = distance(this.x, this.y, p.x, p.y);
                        let score = -d * 0.1;
                        let angleToP = Math.atan2(p.y - this.y, p.x - this.x);
                        let angleDiff = Math.abs(angleToP - this.aimAngle);
                        if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
                        score -= angleDiff * 50;
                        if (SynergySystem.getPairBetween(this.charData.id, p.charData.id)) {
                            score += 18;
                        }
                        if (score > bestScore && angleDiff < Math.PI / 2) { bestScore = score; this.passTarget = p; }
                    }
                }
            }

            if (ball.possessor === this) {
                if (this.isActive) {   // etiqueta de zona de tiro (verde / amarilla / roja) en el HUD
                    const zt = document.getElementById(this.team === 'red' ? 'zoneRed' : 'zoneBlue'), sz = Mech.shotZone(this).zone;
                    if (zt && zt.dataset.z !== sz) {
                        zt.dataset.z = sz;
                        zt.textContent = sz === 'green' ? 'ZONA VERDE' : (sz === 'yellow' ? 'ZONA AMARILLA' : 'ZONA ROJA');
                        zt.style.color = sz === 'green' ? '#4ade80' : (sz === 'yellow' ? '#facc15' : '#f87171');
                    }
                    if (zt) zt.style.display = 'block';
                }
                // Carga del disparo: mientras mantienes DIS suma frames (se puede seguir apuntando con el stick)
                if (keys.kDown) this.shotCharge = Math.min(SHOT.maxCharge + 30, (this.shotCharge || 0) + 1);
                { const bar = document.getElementById(this.team === 'red' ? 'chgRed' : 'chgBlue');
                  if (bar) { const c = this.shotCharge || 0, on = keys.kDown && c >= SHOT.quick;
                    bar.style.display = on ? 'block' : 'none';
                    if (on) bar.firstElementChild.style.width = (100 * Math.min(1, (c - SHOT.quick) / (SHOT.maxCharge - SHOT.quick))) + '%'; } }
                if (keys.kDown && this.shotCharge >= SHOT.maxCharge + 15) { keys.kDown = false; keys.kRel = true; }   // suelta sola si te pasas
                if (keys.j || keys.kRel || pendingTouches.j || pendingTouches.k) {
                    const pressedJ = keys.j || pendingTouches.j;
                    const pressedK = keys.kRel;
                    pendingTouches.j = false;
                    pendingTouches.k = false;
                    keys.kRel = false;

                    // Táctil: usa el ángulo exacto del gesto relativo al apuntado; teclado: flechas
                    let advInput = (pendingGestureAngle !== null)
                        ? classifyRelativeAngle(pendingGestureAngle, this.aimAngle)
                        : getAdvancedInput(this.aimAngle);
                    pendingGestureAngle = null;
                    let isLob = (advInput === 'forward');
                    let isFake = (advInput === 'backward');
                    let curveForce = (advInput === 'right') ? 1 : (advInput === 'left' ? -1 : 0);

                    if (isFake && !feintReady(this)) {
                        keys.j = false; keys.k = false;
                    } else if (isFake) {
                        this.stamina = Math.max(0, this.stamina - 15);
                        this.visualState = 'dribble';
                        this.actionTimer = 15;
                        for (let opp of players) {
                            if (opp.team !== this.team && distance(this.x, this.y, opp.x, opp.y) < 100) {
                                if (opp.isGK) {
                                    if (opp.stamina > 5 && opp.z === 0) {
                                        opp.stamina -= 5;
                                        opp.visualState = 'dive';
                                        opp.actionTimer = 25;
                                        let diveAngle = Math.atan2(this.y - opp.y, this.x - opp.x);
                                        opp.diveAngle = diveAngle;
                                        opp.facingAngle = diveAngle;
                                        opp.vx = Math.cos(diveAngle) * 3.5;
                                        opp.vy = Math.sin(diveAngle) * 3.5;
                                        opp.vz = 3.8;
                                    }
                                } else {
                                    if (opp.z === 0) {
                                        opp.jump(true);
                                        opp.stunTimer = 20;
                                    }
                                }
                            }
                        }
                        keys.j = false; keys.k = false;
                        keys.ArrowUp = false; keys.ArrowDown = false; keys.ArrowLeft = false; keys.ArrowRight = false;
                    } else {
                        if (pressedJ && this.passTarget) {
                            if (isLob || curveForce !== 0) this.stamina = Math.max(0, this.stamina - 10);
                            const _lp = Mech.leadPoint(this, this.passTarget);
                            let angle = Math.atan2(_lp.y - this.y, _lp.x - this.x) + Mech.passNoise(this);
                            const synPair = SynergySystem.getPairBetween(this.charData.id, this.passTarget.charData.id);
                            const synPassMult = synPair ? 1.14 : 1.0;
                            const _lgH = this.legFor(angle), _pfH = this.passForceLeg(_lgH.pct);
                            ball.kick(Math.cos(angle) * _pfH * synPassMult * (isLob ? 0.75 : 1), Math.sin(angle) * _pfH * synPassMult * (isLob ? 0.75 : 1), false, isLob, curveForce);
                            if (this.team === "red") manualOverrideRed = false; else manualOverride = false;
                            this.kickAngle = angle;
                            this.facingAngle = angle;
                            this.visualState = 'kick';
                            this.actionTimer = 14;
                        }
                        if (pressedK) {
                            if (isLob || curveForce !== 0) this.stamina = Math.max(0, this.stamina - 12);

                            let shotAngle = this.aimAngle;
                            const chargeFrames = this.shotCharge || 0;
                            const chargedShot = chargeFrames >= SHOT.quick;
                            const chargeT = chargedShot ? (Math.min(chargeFrames, SHOT.maxCharge) - SHOT.quick) / (SHOT.maxCharge - SHOT.quick) : 0;
                            this.shotCharge = 0;
                            if (chargedShot) this.stamina = Math.max(0, this.stamina - 6 - chargeT * 6);
                            // Disparo rápido: conserva la ayuda de apuntado al palo; el cargado respeta el ángulo que diste
                            // Depredador/Genio: dentro de una zona roja el ángulo se acomoda solo (segundo palo / ángulo / sombrero)
                            const predH = Predator.humanPlan(this, ball, players);
                            if (predH) { shotAngle = predH.angle; isLob = predH.lob; curveForce = 0; }
                            if (curveForce !== 0 && !chargedShot) {
                                let isTopHalf = this.y < FIELD_HEIGHT / 2;
                                let targetGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                                let curveTowardsBottom = (this.team === 'blue' && curveForce === 1) || (this.team === 'red' && curveForce === -1);
                                let curveTowardsTop = (this.team === 'blue' && curveForce === -1) || (this.team === 'red' && curveForce === 1);

                                if (isTopHalf && curveTowardsBottom) {
                                    shotAngle = Math.atan2((GOAL_Y_END - 5) - this.y, targetGoalX - this.x);
                                } else if (!isTopHalf && curveTowardsTop) {
                                    shotAngle = Math.atan2((GOAL_Y_START + 5) - this.y, targetGoalX - this.x);
                                }
                            }

                            // Asistencia magnética de disparo proporcional al stat 'dis'
                            const goalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                            const dxGoal = goalX - this.x;
                            if (!chargedShot && !predH && ((this.team === 'blue' && dxGoal > 0) || (this.team === 'red' && dxGoal < 0))) {
                                const cosA = Math.cos(shotAngle);
                                if (Math.abs(cosA) > 0.15) {
                                    const projectedY = this.y + Math.tan(shotAngle) * dxGoal;
                                    const effDisVal = Math.min(99, this.stats.dis + (this.chemShotBoost > 0 ? 7 : 0));
                                    const disAssist = Math.pow(Math.max(0, (effDisVal - 55) / 44), 2.2);
                                    const assistWindow = 32 + disAssist * 95;
                                    const safeTop = GOAL_Y_START + 10;
                                    const safeBottom = GOAL_Y_END - 10;
                                    if (projectedY < safeTop && projectedY > safeTop - assistWindow) {
                                        const correctedY = projectedY + (safeTop - projectedY) * (0.45 + disAssist * 0.52);
                                        shotAngle = Math.atan2(correctedY - this.y, dxGoal);
                                    } else if (projectedY > safeBottom && projectedY < safeBottom + assistWindow) {
                                        const correctedY = projectedY - (projectedY - safeBottom) * (0.45 + disAssist * 0.52);
                                        shotAngle = Math.atan2(correctedY - this.y, dxGoal);
                                    }
                                }
                            }

                            let powerRating = (this.power + this.stats.dis) / 2;
                            // Pierna: se elige según el ángulo; su calificación (1-5) escala dis; la floja es menos precisa
                            const leg = this.legFor(shotAngle);
                            const legNoise = (1 + (5 - leg.rating) * 0.25 + chargeT * 0.5) / (leg.acc || 1);
                            shotAngle += Mech.shotNoise(this) * legNoise * Mech.shotZone(this).noise * (predH ? PRED.noiseMult : 1);
                            const pwr = this.shotForceLeg(leg.pct) * Mech.shotMult(this) * (1 + (SHOT.maxMult - 1) * chargeT) * (isLob ? 0.8 : 1);
                            ball.kick(Math.cos(shotAngle) * pwr, Math.sin(shotAngle) * pwr, true, isLob, curveForce * Mech.curveMult(this) + legDrift(leg), powerRating);
                            this.lastLeg = leg.side; this.lastShotCharged = chargedShot;
                            if (this.team === "red") manualOverrideRed = false; else manualOverride = false;
                            this.kickAngle = shotAngle;
                            this.facingAngle = shotAngle;
                            this.visualState = 'kick';
                            this.actionTimer = Mech.kickTimer(this);
                        }
                        keys.j = false; keys.k = false;
                        keys.ArrowUp = false; keys.ArrowDown = false; keys.ArrowLeft = false; keys.ArrowRight = false;
                    }
                }

                if ((keys.l || pendingTouches.l) && this.z > 0) pendingTouches.l = false;   // no se regatea en el aire
                if ((keys.l || pendingTouches.l) && this.z === 0 && this.dribbleCooldown <= 0 && this.stamina >= dribbleCost) {
                    pendingTouches.l = false;
                    // Si vino de un gesto con dirección (botón REG arrastrado), regatea hacia allá
                    const dragDir = pendingDribbleDir;
                    pendingDribbleDir = null;
                    // El TIPO de regate depende del gesto relativo a hacia dónde mira el jugador
                    // (adelante = rainbow, atrás = ruleta, lados = elástico); la SALIDA va hacia donde arrastraste.
                    let gestureDribbleType = null;
                    if (dragDir !== null && dragDir !== undefined) {
                        const rel = classifyRelativeAngle(dragDir, this.facingAngle);
                        gestureDribbleType = rel === 'forward' ? 5 : (rel === 'backward' ? 2 : 4);
                        this.facingAngle = dragDir;
                        this.aimAngle = dragDir;
                    }
                    this.stamina -= dribbleCost;
                    this.isDribbling = 22;
                    // Mayor stat de control = regate mucho más frecuente y amplio (Lavinho / Bachira)
                    this.dribbleCooldown = Math.max(9, Math.round(Math.max(13, Math.round(50 - Math.pow(conNorm, 2.2) * 36)) * (this.charData.dribbleCdMult || 1)));
                    this.dribbleCooldownMax = this.dribbleCooldown;
                    this.visualState = 'dribble';
                    this.actionTimer = 22;
                    if (gestureDribbleType !== null) {
                        this.dribbleType = gestureDribbleType;
                    } else {
                        this.dribbleType = Math.floor(Math.random() * 4) + 1;
                    }
                    let combinedPot = getCombinedStat(this, 'pot') + Math.pow(conNorm, 2.0) * 18;
                    const dribbleRange = 46 + Math.pow(conNorm, 2.0) * 30;
                    let beatAnyOpp = Mech.resolveDribble(this, players, ball, dribbleRange, 24);
                    const legacyDuel = (beatAnyOpp === null);
                    if (legacyDuel) beatAnyOpp = false;
                    for (let opp of (legacyDuel ? players : [])) {
                        if (opp.team !== this.team && distance(this.x, this.y, opp.x, opp.y) < dribbleRange) {
                            let oppPot = getCombinedStat(opp, 'pot');
                            if (combinedPot + (Math.random() * 10) > oppPot) {
                                beatAnyOpp = true;
                                opp.knockDown(this.x, this.y, 24, 2.8);
                                if (ball.possessor === opp) {
                                    ball.possessor = null;
                                    ball.lastTeam = this.team;
                                    ball.vx = (Math.random() - 0.5) * 4;
                                    ball.vy = (Math.random() - 0.5) * 4;
                                }
                            }
                        }
                    }
                    if (beatAnyOpp) {
                        if (this.burstCooldown <= 0) {
                            this.dribbleBurst = 14;
                            this.burstCooldown = 55;
                        }
                        if (this.dribbleType === 5 && ball.possessor === this) ball.popZ = 6.5;
                        spawnShockwave(this.x, this.y, 0xfbbf24);
                        teamAnalytics[this.team].dribbles++;
                        this.recordMatchEvent('dribble');
                    }
                    keys.l = false;
                } else {
                    pendingTouches.l = false;
                    pendingDribbleDir = null;
                }
            } else {
                let dirX = 0, dirY = 0;
                if (keys.ArrowUp) dirY -= 1;
                if (keys.ArrowDown) dirY += 1;
                if (keys.ArrowLeft) dirX -= 1;
                if (keys.ArrowRight) dirX += 1;
                let hasDirection = (dirX !== 0 || dirY !== 0);
                let jumpAngle = hasDirection ? Math.atan2(dirY, dirX) : 0;

                if (keys.j || pendingTouches.j) {
                    pendingTouches.j = false;
                    if (hasDirection && this.z === 0) {
                        if (this.stamina > 5) {
                            this.stamina -= 5;
                            this.jump(true);
                            let jumpSpeedH = this.sprintSpeed * 0.8;
                            this.vx = Math.cos(jumpAngle) * jumpSpeedH;
                            this.vy = Math.sin(jumpAngle) * jumpSpeedH;
                            this.headerTargetAngle = jumpAngle;
                            this.airAction = 'deflect';
                        }
                    } else if (this.z === 0) {
                        let combinedPot = getCombinedStat(this, 'pot') + (Mech.synEntPot(this) ? 14 : 0);
                        this.visualState = 'shoulder';
                        this.actionTimer = 15;
                        for (let opp of players) {
                            if (opp.team !== this.team && distance(this.x, this.y, opp.x, opp.y) < 40) {
                                let isOppDribbling = opp.isDribbling > 0;
                                let dribbleAdvantage = isOppDribbling ? (opp.stats.con / 99) * 30 : 0;
                                let oppPot = getCombinedStat(opp, 'pot');
                                if (combinedPot + (Math.random() * 15) > oppPot + dribbleAdvantage) {
                                    opp.knockDown(this.x, this.y, 16, 2.4);
                                    if (ball.possessor === opp) {
                                        ball.possessor = null;
                                        ball.lastTeam = this.team;
                                        ball.vx = (Math.random() - 0.5) * 4;
                                        ball.vy = (Math.random() - 0.5) * 4;
                                    }
                                }
                            }
                        }
                    }
                    keys.j = false;
                    keys.ArrowUp = false; keys.ArrowDown = false; keys.ArrowLeft = false; keys.ArrowRight = false;
                }
                if (keys.k || pendingTouches.k) {
                    pendingTouches.k = false;
                    if (hasDirection && this.z === 0) {
                        if (this.stamina > 10) {
                            this.stamina -= 10;
                            this.jump(true);
                            let jumpSpeedH = this.sprintSpeed * 0.8;
                            this.vx = Math.cos(jumpAngle) * jumpSpeedH;
                            this.vy = Math.sin(jumpAngle) * jumpSpeedH;
                            this.headerTargetAngle = null;
                            this.airAction = 'control';
                        }
                    } else if (this.z === 0) {
                        if (this.stamina > tackleCost) {
                            this.stamina -= tackleCost;
                            this.visualState = 'tackle';
                            this.actionTimer = 20;

                            let tAngle = (Math.hypot(this.vx, this.vy) > 0.1) ? Math.atan2(this.vy, this.vx) : this.aimAngle;
                            let nearestOpp = players.find(o => o.team !== this.team && distance(this.x, this.y, o.x, o.y) < 55);
                            if (nearestOpp) tAngle = Math.atan2(nearestOpp.y - this.y, nearestOpp.x - this.x);
                            this.tackleAngle = tAngle;
                            this.facingAngle = tAngle;
                            this.vx = Math.cos(tAngle) * (this.sprintSpeed * SLIDE.dash);
                            this.vy = Math.sin(tAngle) * (this.sprintSpeed * SLIDE.dash);

                            for (let opp of players) {
                                if (opp.team !== this.team && distance(this.x, this.y, opp.x, opp.y) < SLIDE.reach) {
                                    let isOppDribbling = opp.isDribbling > 0;
                                    let dribbleAdvantage = isOppDribbling ? (opp.stats.con / 99) * 34 : 0;
                                    let hitChance = 28 + Math.pow(entNorm, 2.0) * 68 - dribbleAdvantage - (opp.isDribbling > 0 ? 0 : Mech.stealShield(opp));
                                    if (Math.random() * 100 < hitChance) {
                                        const oppHadBall = ball.possessor === opp;   // si ya la soltó (tiro/pase), barrerlo NO te da el balón
                                        if (oppHadBall) {
                                            opp.recordMatchEvent('dispossessed');
                                            teamAnalytics[this.team].tackles++;
                                            this.recordMatchEvent('tackle');
                                        }
                                        spawnShockwave(this.x, this.y, 0xe2e8f0);
                                        opp.knockDown(this.x, this.y, 40, 3.2);
                                        if (!oppHadBall) continue;
                                        if (this.team === "red") manualOverrideRed = false; else manualOverride = false;
                                        const cleanStealProb = Math.min(0.98, 0.25 + Math.pow(entNorm, 2.0) * 0.72 + Mech.cleanBonus(this));
                                        if (Math.random() < cleanStealProb) {
                                            ball.possessor = this;
                                            ball.lastTeam = this.team;
                                            ball.registerTouch(this);
                                        } else {
                                            ball.possessor = null;
                                            ball.lastTeam = this.team;
                                            const knockForce = (6.5 + (this.power / 99) * 5.0) * Mech.clumsy(this);
                                            ball.vx = Math.cos(tAngle) * knockForce;
                                            ball.vy = Math.sin(tAngle) * knockForce;
                                            ball.vz = 1.6;
                                        }
                                    } else {
                                        this.stunTimer = Mech.failStun(this);
                                    }
                                }
                            }
                        }
                    }
                    keys.k = false;
                    keys.ArrowUp = false; keys.ArrowDown = false; keys.ArrowLeft = false; keys.ArrowRight = false;
                }
                pendingTouches.l = false;
            }
        }
        else {
            let isMoving = Math.hypot(this.vx, this.vy) > 0.1;
            let aiSpeedBase = this.baseSpeed * (hardAI(this) ? 0.86 : 0.82);
            let distToBall = distance(this.x, this.y, ball.x, ball.y);
            let outfieldTeammates = players.filter(p => p.team === this.team && !p.isGK);
            let opponents = players.filter(p => p.team !== this.team && !p.isGK);

            // Rasgo 'trickster' (Barou, Shidou, Bachira, Lavinho): devorar/robar balón a un compañero cerca del área rival
            if (this.hasTrait('trickster') && ball.possessor && ball.possessor !== this && ball.possessor.team === this.team && !ball.possessor.isGK && !ball.possessor.isActive) {
                const oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                if (Math.abs(oppGoalX - this.x) < 230 && distance(this.x, this.y, ball.possessor.x, ball.possessor.y) < 32 && this.kickCooldown === 0 && Math.random() < perSecToFrameProb(frameProbToPerSec(0.025))) {
                    ball.possessor = this;
                    ball.lastTeam = this.team;
                    this.chemShotBoost = 90;
                    this.synergyPulseTimer = 45;
                    this.recalcDerivedPhysics();
                }
            }

            let closestTeammate = outfieldTeammates.reduce((prev, curr) =>
                distance(curr.x, curr.y, ball.x, ball.y) < distance(prev.x, prev.y, ball.x, ball.y) ? curr : prev
            );

            let closestOpp = opponents.length > 0 ? opponents.reduce((prev, curr) =>
                distance(this.x, this.y, curr.x, curr.y) < distance(this.x, this.y, prev.x, prev.y) ? curr : prev
            ) : null;
            let distToClosestOpp = closestOpp ? distance(this.x, this.y, closestOpp.x, closestOpp.y) : Infinity;

            let teamHasInitiative = (ball.possessor && ball.possessor.team === this.team) || (!ball.possessor && ball.lastTeam === this.team);
            let oppHasInitiative = (ball.possessor && ball.possessor.team !== this.team) || (!ball.possessor && ball.lastTeam !== this.team);

            let shouldSprint = false;
            // Histéresis: al bajar de lockLow la IA deja de esprintar hasta recuperar lockHigh (el portador del balón sí puede)
            if (this.sprintLock && this.stamina > STAMINA.lockHigh) this.sprintLock = false;
            else if (!this.sprintLock && this.stamina < STAMINA.lockLow) this.sprintLock = true;
            if (this.stamina > 12 && (!this.sprintLock || ball.possessor === this)) {
                if (this.wallPassRunTimer > 0) {
                    shouldSprint = true;
                } else if (ball.possessor === this) {
                    let oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                    let distToOppGoal = Math.abs(oppGoalX - this.x);
                    let beingChased = distToClosestOpp < 135;
                    let counterAttackSpace = distToOppGoal > 140 && distToClosestOpp > 75 && this.stats.vel >= 78;
                    if (beingChased || counterAttackSpace) shouldSprint = true;
                } else if (!ball.possessor && this === closestTeammate && distToBall > 30) {
                    shouldSprint = true;
                } else if (oppHasInitiative) {
                    let focusTarget = ball.possessor || ball;
                    let distToCarrier = distance(this.x, this.y, focusTarget.x, focusTarget.y);
                    let ownGoalX = this.team === 'blue' ? 0 : FIELD_WIDTH;
                    let ballNearOwnGoal = Math.abs(ball.x - ownGoalX) < 340;
                    let carrierBehindMe = (this.team === 'blue' && focusTarget.x < this.x + 25) || (this.team === 'red' && focusTarget.x > this.x - 25);

                    if (this === closestTeammate || carrierBehindMe || (ballNearOwnGoal && distToCarrier < 280) || distToCarrier < 190) {
                        shouldSprint = true;
                    }
                } else if (teamHasInitiative && (this.role === 'LW' || this.role === 'RW' || this.role === 'ST' || this.role === 'CAM')) {
                    let oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                    if (Math.abs(oppGoalX - this.x) > 150 && this.stamina > 25) {
                        shouldSprint = true;
                    }
                }
            }

            // 11v11: fatiga por bloques — defensas solo esprintan con el balón en su mitad; delanteros descansan sin balón
            if (currentMode === '11' && shouldSprint && ball.possessor !== this && this.wallPassRunTimer <= 0) {
                const ownHalfBall = this.team === 'blue' ? ball.x < FIELD_WIDTH * 0.55 : ball.x > FIELD_WIDTH * 0.45;
                if (['CB', 'LB', 'RB', 'CDM'].includes(this.role) && !ownHalfBall) shouldSprint = false;
                if (['ST', 'LW', 'RW'].includes(this.role) && oppHasInitiative && this !== closestTeammate) shouldSprint = false;
            }

            if (shouldSprint && isMoving) {
                if (this.sprintBurstTimer === 0) {
                    this.sprintBurstTimer = 26;
                }
                let activePace = this.sprintSpeed;
                if (this.sprintBurstTimer > 1) {
                    this.sprintBurstTimer--;
                    const burstBlend = (this.sprintBurstTimer - 1) / 25;
                    activePace = this.sprintSpeed * (1 - burstBlend) + this.accelBurstSpeed * burstBlend;
                }
                if (wingerBonus) activePace *= 1.08;
                let paceFactor = 0.84 + velExp * 0.22;
                aiSpeedBase = activePace * paceFactor;
                this.stamina = Math.max(0, this.stamina - sprintCost);
            } else if (isMoving) {
                this.sprintBurstTimer = 0;
                if (wingerBonus) aiSpeedBase *= 1.05;
                this.stamina = Math.min(100, Math.max(0, this.stamina - walkCost + Mech.secondWind(this) + recoveryRate * STAMINA.jogRecover));
            } else {
                this.sprintBurstTimer = 0;
                this.stamina = Math.min(100, this.stamina + recoveryRate);
            }

            aiSpeedBase *= exhaustFactor;
            if (this.ghostRunTimer > 0) this.ghostRunTimer--;
            if (MECH.enabled.ghost && !ball.possessor === false && ball.possessor.team !== this.team) {
                for (const g of opponents) {
                    if (g.ghostRunTimer > 0 && distance(this.x, this.y, g.x, g.y) < 170) { aiSpeedBase *= 0.6; break; }
                }
            }

            if (ball.possessor === this) {
                let oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                let oppGoalY = FIELD_HEIGHT / 2;
                let dirToGoal = this.team === 'blue' ? 1 : -1;

                let bestMate = null;
                let bestPassScore = -Infinity;
                let bestPassNeedsLob = false;

                const availableHealthyMates = outfieldTeammates.filter(m => m !== this && m.stamina >= 20);
                const candidateMates = availableHealthyMates.length > 0 ? availableHealthyMates : outfieldTeammates.filter(m => m !== this);

                let maxMateStamina = 0;
                for (let m of candidateMates) {
                    if (m.stamina > maxMateStamina) maxMateStamina = m.stamina;
                }

                for (let mate of candidateMates) {
                    let dMate = distance(this.x, this.y, mate.x, mate.y);
                    if (dMate < 48 || dMate > 390) continue;

                    const synPair = SynergySystem.getPairBetween(this.charData.id, mate.charData.id);
                    const isWallReturn = (this.wallPassWindow > 0 && this.wallPassPartner === mate);
                    const isPlaymakerToFinisher = (synPair && synPair.type === 'playmaker_finisher' && synPair.a === this.charData.id && synPair.b === mate.charData.id);

                    let mateOppDist = opponents.length > 0
                        ? Math.min(...opponents.map(o => distance(mate.x, mate.y, o.x, o.y)))
                        : 200;
                    // Con sinergia de asistidor o pared, se atreve a filtrar balones en espacios más reducidos
                    const minMarkDist = (isPlaymakerToFinisher || isWallReturn) ? 22 : 34;
                    if (mateOppDist < minMarkDist) continue;

                    let passAngle = Math.atan2(mate.y - this.y, mate.x - this.x);
                    let laneBlocked = opponents.some(o => {
                        let dOpp = distance(this.x, this.y, o.x, o.y);
                        if (dOpp >= dMate - 10) return false;
                        let angOpp = Math.atan2(o.y - this.y, o.x - this.x);
                        let diff = Math.abs(angOpp - passAngle);
                        if (diff > Math.PI) diff = 2 * Math.PI - diff;
                        return diff < 0.25;
                    });

                    let needsLob = laneBlocked && dMate >= 120 && mateOppDist > (isPlaymakerToFinisher ? 34 : 46);
                    if (laneBlocked && !needsLob) continue;

                    let advanceGain = (mate.x - this.x) * dirToGoal;
                    let mateGoalDist = distance(mate.x, mate.y, oppGoalX, oppGoalY);
                    let myGoalDist = distance(this.x, this.y, oppGoalX, oppGoalY);

                    let backwardPenalty = 0;
                    if (advanceGain < -15) {
                        backwardPenalty = distToClosestOpp > 62 ? -95 : -35;
                    }

                    let staminaBonus = (mate.stamina / 100) * 65;
                    if (mate.stamina >= maxMateStamina - 2) staminaBonus += 25;
                    if (mate.stamina < 20) staminaBonus -= 180;

                    let score = mateOppDist * 0.6 + advanceGain * 0.55 - dMate * 0.08 + staminaBonus + backwardPenalty;
                    if (mateGoalDist < myGoalDist - 25) score += 45;
                    if (distToClosestOpp < 68) score += 48;
                    if (needsLob) score += 18;

                    // Bonificación de Reacción Química en selección de pase
                    if (isWallReturn) score += 130;
                    else if (isPlaymakerToFinisher) score += 85;
                    else if (synPair) score += 45;
                    if (this.hasTrait('genius')) score += 20;
                    score += Predator.passBonus(this, mate, ball, players);
                    if (this.hasTrait('insecure') && mate.charData.grl >= Math.max(...outfieldTeammates.map(m => m.charData.grl))) score += 60;   // inseguro: busca al mejor

                    if (score > bestPassScore) {
                        bestPassScore = score;
                        bestMate = mate;
                        bestPassNeedsLob = needsLob;
                    }
                }

                if (currentDifficulty !== 'facil' || this.team === 'blue' || aiVsAi) {
                    if (this.dribbleCooldown <= 0 && this.stamina >= dribbleCost && distToClosestOpp < 58 && this.z === 0) {
                        let skillBias = 0.06 + (effCon / 99) * 0.075 + (this.hasTrait('trickster') || this.hasTrait('maestro') ? 0.03 : 0);
                        if (Math.random() < perSecToFrameProb(frameProbToPerSec(skillBias))) {
                            this.stamina -= dribbleCost;
                            this.isDribbling = 22;
                            this.dribbleCooldown = Math.max(11, Math.round(Math.max(16, Math.round(46 - conNorm * 26)) * (this.charData.dribbleCdMult || 1)));
                            this.dribbleCooldownMax = this.dribbleCooldown;
                            this.visualState = 'dribble';
                            this.actionTimer = 22;
                            this.dribbleType = Math.floor(Math.random() * 5) + 1;

                            let combinedPot = getCombinedStat(this, 'pot');
                            let aiBeatOpp = Mech.resolveDribble(this, players, ball, 46, 20);
                            const legacyAI = (aiBeatOpp === null);
                            if (legacyAI) aiBeatOpp = false;
                            for (let opp of (legacyAI ? players : [])) {
                                if (opp.team !== this.team && distance(this.x, this.y, opp.x, opp.y) < 42) {
                                    let oppPot = getCombinedStat(opp, 'pot');
                                    if (combinedPot + (Math.random() * 12) > oppPot) {
                                        aiBeatOpp = true;
                                        opp.knockDown(this.x, this.y, 20, 2.4);
                                    }
                                }
                            }
                            if (aiBeatOpp) {
                                if (this.burstCooldown <= 0) {
                                    this.dribbleBurst = 12;
                                    this.burstCooldown = 55;
                                }
                                // 6b: la IA también hace rainbow con el balón elevándose
                                if (this.dribbleType === 5 && ball.possessor === this) ball.popZ = 6.5;
                                spawnShockwave(this.x, this.y, 0xfbbf24);
                                teamAnalytics[this.team].dribbles++;
                                this.recordMatchEvent('dribble');
                            }
                        }
                    }

                    let targetMoveX = oppGoalX - (70 * dirToGoal);
                    let targetMoveY = this.y;

                    // Rasgo 'winger' (Bandero): corre por la banda solo con balón en mediocampo; al entrar al último cuarto recorta al centro
                    const inFinalThird = (this.team === 'blue') ? (this.x >= FIELD_WIDTH * 0.68) : (this.x <= FIELD_WIDTH * 0.32);
                    if (this.hasTrait('winger')) {
                        if (!inFinalThird) {
                            targetMoveY = this.y < FIELD_HEIGHT / 2 ? 48 : FIELD_HEIGHT - 48;
                        } else {
                            targetMoveY = FIELD_HEIGHT / 2 + (this.y < FIELD_HEIGHT / 2 ? -24 : 24);
                        }
                    }

                    if (distToClosestOpp < 72 && closestOpp) {
                        let dodgeDirY = this.y >= closestOpp.y ? 1 : -1;
                        if (this.y < 65) dodgeDirY = 1;
                        if (this.y > FIELD_HEIGHT - 65) dodgeDirY = -1;
                        targetMoveX = this.x + (115 * dirToGoal);
                        targetMoveY = this.y + dodgeDirY * 80;
                    } else if (!this.hasTrait('winger')) {
                        if (this.y < GOAL_Y_START - 25) targetMoveY = GOAL_Y_START + 12;
                        else if (this.y > GOAL_Y_END + 25) targetMoveY = GOAL_Y_END - 12;
                        else targetMoveY = this.y + Math.sin((this.x + this.y) * 0.03) * 24;
                    }

                    targetMoveX = Math.max(35, Math.min(FIELD_WIDTH - 35, targetMoveX));
                    targetMoveY = Math.max(35, Math.min(FIELD_HEIGHT - 35, targetMoveY));
                    this.moveTo(targetMoveX, targetMoveY, aiSpeedBase);

                    let actionTaken = false;
                    let distToGoal = distance(this.x, this.y, oppGoalX, oppGoalY);
                    // Despeje largo (POT): defensa presionado en su tercio
                    if (MECH.enabled.clearance && Math.abs(this.x - (this.team === 'blue' ? 0 : FIELD_WIDTH)) < 200 && distToClosestOpp < 50 &&
                        this.stats.pot >= 70 && Math.random() < perSecToFrameProb(frameProbToPerSec(0.10 + Mech.n(this.stats.pot) * 0.25))) {
                        const cAng = Math.atan2((FIELD_HEIGHT / 2 + (Math.random() - 0.5) * 220) - this.y, oppGoalX - this.x);
                        const cF = 11 + (this.stats.pot / 99) * 8;
                        ball.kick(Math.cos(cAng) * cF, Math.sin(cAng) * cF, false, true, 0);
                        this.kickAngle = cAng; this.facingAngle = cAng; this.visualState = 'kick'; this.actionTimer = 14;
                        actionTaken = true;
                    }

                    // Depredador/Genio activado con balón: va a su zona y remata desde ahí
                    const predPlan = !actionTaken ? Predator.carrierPlan(this, ball, players) : null;
                    if (predPlan) {
                        if (predPlan.fire) { if (Predator.fire(this, ball, players)) actionTaken = true; }
                        else this.moveTo(predPlan.zone.x, predPlan.zone.y, aiSpeedBase * 1.05);
                    }

                    let hasClearLaneToGoal = distToClosestOpp > 75 && distToGoal > 125;
                    let passChance = perSecToFrameProb(frameProbToPerSec(distToClosestOpp < 64 ? 0.095 : (hasClearLaneToGoal ? 0.022 : 0.042)));
                    // Velocistas/regateadores con buena estamina conservan el balón si tienen el carril libre
                    {
                        const cd = this.charData;
                        const skill = Math.max(cd.con || 0, ((cd.vel || 0) + (cd.ace || 0)) / 2);
                        let keepK = Math.max(0, Math.min(1, (this.stamina - 45) / 40)) * Math.max(0, Math.min(1, (skill - 70) / 25));
                        if (this.hasTrait('winger')) keepK = Math.min(1, keepK + 0.2);
                        if (distToClosestOpp > 58 && keepK > 0) passChance *= (1 - 0.85 * keepK);
                    }
                    if (hardAI(this)) passChance *= 1.3;   // difícil: juega a más pases
                    if (bestMate && this.firstTimeWin > 0) passChance = Math.max(passChance, 0.5);
                    if (bestMate && this.wallPassWindow > 0 && this.wallPassPartner === bestMate) {
                        passChance = perSecToFrameProb(frameProbToPerSec(0.24)); // Devolución rápida de pared
                    } else if (bestMate && SynergySystem.getPairBetween(this.charData.id, bestMate.charData.id)) {
                        passChance = Math.min(0.9, passChance + perSecToFrameProb(frameProbToPerSec(0.035)));
                    }

                    if (bestMate && bestPassScore > (hardAI(this) ? 36 : 42) && Math.random() < passChance) {
                        const _lpa = Mech.leadPoint(this, bestMate);
                        let pAngle = Math.atan2(_lpa.y - this.y, _lpa.x - this.x) + Mech.passNoise(this);
                        let dMate = distance(this.x, this.y, bestMate.x, bestMate.y);
                        let useLob = (bestPassNeedsLob || (dMate > 215 && Math.random() < 0.45)) && this.stamina > 15;
                        if (useLob) this.stamina = Math.max(0, this.stamina - 8);
                        const synPassMult = SynergySystem.getPairBetween(this.charData.id, bestMate.charData.id) ? 1.14 : 1.0;

                        const _lgP = this.legFor(pAngle), _pfL = this.passForceLeg(_lgP.pct);
                        ball.kick(
                            Math.cos(pAngle) * _pfL * synPassMult * (useLob ? 0.78 : 1.0),
                            Math.sin(pAngle) * _pfL * synPassMult * (useLob ? 0.78 : 1.0),
                            false,
                            useLob,
                            0
                        );
                        this.kickAngle = pAngle;
                        this.facingAngle = pAngle;
                        this.visualState = 'kick';
                        this.actionTimer = 14;
                        actionTaken = true;
                    }

                    if (!actionTaken && distToGoal < (MECH.enabled.sniper && this.hasTrait('sniper') ? MECH.sniperRange : MECH.normalRange)) {
                        let baseShotProb = distToGoal < 155 ? 0.075 : (distToGoal < 235 ? 0.045 : 0.024);
                        if (distToClosestOpp < 65 && distToGoal < 245) baseShotProb += 0.025;
                        if (this.chemShotBoost > 0 || this.hasTrait('trickster')) baseShotProb += 0.035;
                        baseShotProb = perSecToFrameProb(frameProbToPerSec(baseShotProb));

                        if (Math.random() < baseShotProb) {
                            let oppGK = players.find(p => p.team !== this.team && p.isGK);
                            let targetY = oppGoalY;

                            let cornerChoice = Math.random();
                            if (oppGK) {
                                if (cornerChoice < 0.65) {
                                    targetY = oppGK.y < FIELD_HEIGHT / 2
                                        ? GOAL_Y_END - (8 + Math.random() * 14)
                                        : GOAL_Y_START + (8 + Math.random() * 14);
                                } else {
                                    targetY = oppGK.y < FIELD_HEIGHT / 2
                                        ? GOAL_Y_START + (8 + Math.random() * 14)
                                        : GOAL_Y_END - (8 + Math.random() * 14);
                                }
                            } else {
                                targetY = Math.random() < 0.5
                                    ? GOAL_Y_START + (10 + Math.random() * 15)
                                    : GOAL_Y_END - (10 + Math.random() * 15);
                            }

                            let shotAngle = Math.atan2(targetY - this.y, oppGoalX - this.x);

                            // Asistencia magnética de disparo para IA según stat 'dis'
                            const dxGoalAI = oppGoalX - this.x;
                            const cosAI = Math.cos(shotAngle);
                            if (Math.abs(cosAI) > 0.15) {
                                const projYAI = this.y + Math.tan(shotAngle) * dxGoalAI;
                                const effDisAI = Math.min(99, this.stats.dis + (this.chemShotBoost > 0 ? 7 : 0));
                                const disAssistAI = Math.pow(Math.max(0, (effDisAI - 55) / 44), 2.2);
                                const winAI = 28 + disAssistAI * 85;
                                const safeT = GOAL_Y_START + 10;
                                const safeB = GOAL_Y_END - 10;
                                if (projYAI < safeT && projYAI > safeT - winAI) {
                                    const corrY = projYAI + (safeT - projYAI) * (0.45 + disAssistAI * 0.5);
                                    shotAngle = Math.atan2(corrY - this.y, dxGoalAI);
                                } else if (projYAI > safeB && projYAI < safeB + winAI) {
                                    const corrY = projYAI - (projYAI - safeB) * (0.45 + disAssistAI * 0.5);
                                    shotAngle = Math.atan2(corrY - this.y, dxGoalAI);
                                }
                            }

                            let curveForce = 0;
                            let isWideAngle = Math.abs(this.y - FIELD_HEIGHT / 2) > 55;
                            if ((isWideAngle || distToGoal > 185) && this.stamina > 20 && Math.random() < 0.55) {
                                this.stamina = Math.max(0, this.stamina - 8);
                                if (this.team === 'blue') {
                                    curveForce = this.y < FIELD_HEIGHT / 2 ? 1 : -1;
                                } else {
                                    curveForce = this.y < FIELD_HEIGHT / 2 ? -1 : 1;
                                }
                            }

                            // Pierna según el ángulo + disparo cargado ocasional (más fuerte, menos preciso)
                            const aiLeg = this.legFor(shotAngle);
                            const aiCharged = distToGoal > 130 && this.stamina > 25 && Math.random() < 0.35;
                            const aiT = aiCharged ? 0.4 + Math.random() * 0.6 : 0;
                            if (aiCharged) this.stamina = Math.max(0, this.stamina - 6);
                            const aiPwr = this.shotForceLeg(aiLeg.pct) * Mech.shotMult(this) * (1 + (SHOT.maxMult - 1) * aiT);
                            let aiCurveOff = false;
                            const aiCurve0 = curveForce * Mech.curveMult(this);
                            let aiCurve = aiCurve0;
                            if (curveForce !== 0) {
                                // Apunta al ángulo que, con esa rosca, entra por la esquina elegida (antes se iban afuera)
                                const solved = Mech.solveCurveAim(this, targetY, aiPwr, aiCurve, oppGoalX);
                                const cy = Mech.curveCrossY(this, solved, aiPwr, aiCurve, oppGoalX, this.hasTrait('sniper') && MECH.enabled.sniper);
                                if (cy !== null && Math.abs(cy - targetY) < 28) shotAngle = solved;
                                else { curveForce = 0; aiCurveOff = true; }   // la rosca no cuadra desde aquí: tiro recto
                            }
                            if (aiCurveOff) aiCurve = 0;
                            aiCurve += legDrift(aiLeg);   // curva natural de la pierna (no la compensa el solver)
                            shotAngle += Mech.shotNoise(this) * ((1 + (5 - aiLeg.rating) * 0.25 + aiT * 0.5) / (aiLeg.acc || 1)) * Mech.shotZone(this).noise;

                            let powerRating = (this.power + this.stats.dis) / 2;
                            ball.kick(
                                Math.cos(shotAngle) * aiPwr,
                                Math.sin(shotAngle) * aiPwr,
                                true,
                                false,
                                aiCurve,
                                powerRating
                            );
                            this.kickAngle = shotAngle;
                            this.facingAngle = shotAngle;
                            this.visualState = 'kick';
                            this.actionTimer = Mech.kickTimer(this);
                        }
                    }
                } else if (this.team === 'red' || aiVsAi) {
                    let goalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                    let goalY = FIELD_HEIGHT / 2;
                    this.moveTo(goalX, goalY, aiSpeedBase);

                    let distToGoal = Math.hypot(goalX - this.x, goalY - this.y);
                    let passed = false;
                    let hasClearLane = distToClosestOpp > 75 && distToGoal > 130;

                    let friendlyPassChance = perSecToFrameProb(frameProbToPerSec(distToClosestOpp < 62 ? 0.08 : (hasClearLane ? 0.02 : 0.036)));
                    if (bestMate && this.wallPassWindow > 0 && this.wallPassPartner === bestMate) {
                        friendlyPassChance = perSecToFrameProb(frameProbToPerSec(0.22));
                    }
                    if (bestMate && bestPassScore > 44 && Math.random() < friendlyPassChance) {
                        const _lpa = Mech.leadPoint(this, bestMate);
                        let pAngle = Math.atan2(_lpa.y - this.y, _lpa.x - this.x) + Mech.passNoise(this);
                        let dMate = distance(this.x, this.y, bestMate.x, bestMate.y);
                        let useLob = (bestPassNeedsLob || (dMate > 220 && Math.random() < 0.4)) && this.stamina > 15;
                        if (useLob) this.stamina = Math.max(0, this.stamina - 8);
                        const synPassMult = SynergySystem.getPairBetween(this.charData.id, bestMate.charData.id) ? 1.14 : 1.0;

                        const _lgP = this.legFor(pAngle), _pfL = this.passForceLeg(_lgP.pct);
                        ball.kick(
                            Math.cos(pAngle) * _pfL * synPassMult * (useLob ? 0.78 : 1.0),
                            Math.sin(pAngle) * _pfL * synPassMult * (useLob ? 0.78 : 1.0),
                            false,
                            useLob,
                            0
                        );
                        this.kickAngle = pAngle;
                        this.facingAngle = pAngle;
                        this.visualState = 'kick';
                        this.actionTimer = 14;
                        passed = true;
                    }

                    if (!passed && distToGoal < 250 && Math.random() < perSecToFrameProb(frameProbToPerSec(0.038))) {
                        let angle = Math.atan2(goalY - this.y, goalX - this.x);
                        let powerRating = (this.power + this.stats.dis) / 2;
                        const lg2 = this.legFor(angle), pw2 = this.shotForceLeg(lg2.pct);
                        angle += Mech.shotNoise(this) * ((1 + (5 - lg2.rating) * 0.25) / (lg2.acc || 1)) * Mech.shotZone(this).noise;
                        ball.kick(Math.cos(angle) * pw2, Math.sin(angle) * pw2, true, false, legDrift(lg2), powerRating);
                        this.kickAngle = angle;
                        this.facingAngle = angle;
                        this.visualState = 'kick';
                        this.actionTimer = Mech.kickTimer(this);
                    }
                }
            } else {
                let targetX = this.startX;
                let targetY = this.startY;
                let dir = this.team === 'blue' ? 1 : -1;

                let numST = outfieldTeammates.filter(p => p.role === 'ST').length + (this.role === 'ST' ? 1 : 0);
                let numCB = outfieldTeammates.filter(p => p.role === 'CB').length + (this.role === 'CB' ? 1 : 0);

                const mirrorMap = { 'LB': 'LW', 'RB': 'RW', 'CB': 'ST', 'ST': 'CB', 'LW': 'RW', 'RW': 'LW', 'CM': 'CM', 'CDM': 'CAM', 'CAM': 'CDM', 'GK': 'ST' };
                let mirrorOpp = opponents.find(o => o.role === mirrorMap[this.role]) || opponents[0];

                let furthestOppX = this.team === 'blue'
                    ? (opponents.length > 0 ? Math.min(...opponents.map(o => o.x)) : FIELD_WIDTH / 2)
                    : (opponents.length > 0 ? Math.max(...opponents.map(o => o.x)) : FIELD_WIDTH / 2);

                let lastManLineX = this.team === 'blue'
                    ? Math.max(75, Math.min(FIELD_WIDTH - 190, furthestOppX - 45))
                    : Math.min(FIELD_WIDTH - 75, Math.max(190, furthestOppX + 45));

                const teamCBs = outfieldTeammates.filter(p => p.role === 'CB');
                let designatedLastMan = null;
                if (teamCBs.length > 0) {
                    designatedLastMan = teamCBs.reduce((best, curr) => {
                        if (curr.stats.ent !== best.stats.ent) return curr.stats.ent > best.stats.ent ? curr : best;
                        return curr.stats.pot > best.stats.pot ? curr : best;
                    });
                } else {
                    const teamCMs = outfieldTeammates.filter(p => p.role === 'CM');
                    const fallbackPool = teamCMs.length > 0 ? teamCMs : outfieldTeammates;
                    if (fallbackPool.length > 0) {
                        designatedLastMan = fallbackPool.reduce((best, curr) => {
                            if (curr.stats.ent !== best.stats.ent) return curr.stats.ent > best.stats.ent ? curr : best;
                            return curr.stats.pot > best.stats.pot ? curr : best;
                        });
                    }
                }

                // Buscar pareja de Muralla Defensiva cercana si existe
                const defWallPartner = SynergySystem.getTeammateSynergies(this, players)
                    .find(s => s.syn.type === 'defensive_wall')?.mate || null;

                if (opposingGKHasBall && this.team !== ball.possessor.team) {
                    let retreatX = this.team === 'blue' ? FIELD_WIDTH * 0.35 : FIELD_WIDTH * 0.65;
                    targetX = retreatX;
                    targetY = this.startY;
                } else if (!ball.possessor && this === closestTeammate) {
                    let ballSpeed = Math.hypot(ball.vx, ball.vy);
                    if (ball.lastTeam === this.team && ballSpeed > 2.5 && distToBall > 38) {
                        let openSideY = this.y < FIELD_HEIGHT / 2 ? -26 : 26;
                        if (this.y < 55) openSideY = 26;
                        if (this.y > FIELD_HEIGHT - 55) openSideY = -26;
                        targetX = (ball.x + ball.vx * 6) + (28 * dir);
                        targetY = (ball.y + ball.vy * 6) + openSideY;
                    } else {
                        targetX = ball.z > 8 ? ball.x + ball.vx * 6 : ball.x;
                        targetY = ball.z > 8 ? ball.y + ball.vy * 6 : ball.y;
                    }
                } else if (oppHasInitiative) {
                    let focusTarget = ball.possessor || ball;
                    let ownGoalX = this.team === 'blue' ? 0 : FIELD_WIDTH;
                    let ownGoalY = FIELD_HEIGHT / 2;
                    let distToFocus = distance(this.x, this.y, focusTarget.x, focusTarget.y);

                    // Rasgo 'trickster': delantero baja impredeciblemente a presionar al mediocampo
                    const tricksterPress = (this.hasTrait('trickster') && this.role === 'ST' && distToFocus < 240);

                    // Rasgo 'man_marker': persigue al rival más peligroso (GRL + goles*12 + asist*8), por dentro
                    let markT = null;
                    if (MECH.enabled.manMarker && this.hasTrait('man_marker') && this !== closestTeammate && distToFocus > 52 && opponents.length) {
                        if (!this.markTarget || (this.evalTargetTimer = (this.evalTargetTimer || 0) - 1) <= 0) {
                            this.markTarget = Mech.pickMarkTarget(this, opponents);
                            this.evalTargetTimer = 60;
                        }
                        markT = this.markTarget;
                    }

                    if (this === closestTeammate || distToFocus < 52 || tricksterPress) {
                        targetX = focusTarget.x + (focusTarget.vx || 0) * 4;
                        targetY = focusTarget.y + (focusTarget.vy || 0) * 4;

                        const carrier = ball.possessor;
                        if (carrier && carrier.team !== this.team && !carrier.isGK && this.actionTimer <= 0 && distToFocus < 46 && ball.z < 20) {
                            let inDangerZone = Math.abs(carrier.x - ownGoalX) < 320;
                            let slideChance = perSecToFrameProb(frameProbToPerSec((inDangerZone ? 0.085 : 0.06) * (hardAI(this) ? 1.25 : 1)));
                            if (this.stamina > tackleCost && Math.random() < slideChance) {
                                this.visualState = 'tackle';
                                this.actionTimer = 20;
                                this.stamina -= tackleCost;

                                let tAngle = Math.atan2(carrier.y - this.y, carrier.x - this.x);
                                this.tackleAngle = tAngle;
                                this.facingAngle = tAngle;
                                this.vx = Math.cos(tAngle) * (this.sprintSpeed * SLIDE.dash);
                                this.vy = Math.sin(tAngle) * (this.sprintSpeed * SLIDE.dash);

                                let isOppDribbling = carrier.isDribbling > 0;
                                let dribbleAdvantage = isOppDribbling ? (carrier.stats.con / 99) * 32 : 0;
                                let aiHitChance = 26 + Math.pow(entNorm, 2.0) * 68 - dribbleAdvantage - Mech.stealShield(carrier);

                                if (Math.random() * 100 < aiHitChance) {
                                    if (ball.possessor === carrier) {
                                        carrier.recordMatchEvent('dispossessed');
                                    }
                                    teamAnalytics[this.team].tackles++;
                                    this.recordMatchEvent('tackle'); spawnShockwave(this.x, this.y, 0xe2e8f0);
                                    carrier.knockDown(this.x, this.y, 32, 3.0);
                                    const cleanStealProb = Math.min(0.98, 0.25 + Math.pow(entNorm, 2.0) * 0.72 + Mech.cleanBonus(this));
                                    if (Math.random() < cleanStealProb) {
                                        ball.possessor = this;
                                        ball.lastTeam = this.team;
                                        ball.registerTouch(this);
                                    } else {
                                        ball.possessor = null;
                                        ball.lastTeam = this.team;
                                        const knockForce = (6.5 + (this.power / 99) * 5.0) * Mech.clumsy(this);
                                        ball.vx = Math.cos(tAngle) * knockForce;
                                        ball.vy = Math.sin(tAngle) * knockForce;
                                        ball.vz = 1.6;
                                    }
                                } else {
                                    this.stunTimer = Mech.failStun(this);
                                }
                            }
                        }
                    } else if (markT) {
                        const mdx = ownGoalX - markT.x, mdy = ownGoalY - markT.y;
                        const md = Math.hypot(mdx, mdy) || 1;
                        const gap = 18 + (Math.abs(markT.vx) + Math.abs(markT.vy) > 2 ? 6 : 0);
                        targetX = markT.x + (mdx / md) * gap;
                        targetY = markT.y + (mdy / md) * gap;
                        if (!ball.possessor && ball.lastTeam !== this.team && distance(ball.x, ball.y, markT.x, markT.y) < 140) aiSpeedBase *= 1.12;
                    } else if (defWallPartner && defWallPartner === closestTeammate) {
                        // Sinergia de Muralla Defensiva: mientras la pareja presiona, este cubre la espalda y el ángulo de tiro
                        targetX = focusTarget.x * 0.55 + ownGoalX * 0.45;
                        targetY = focusTarget.y * 0.65 + ownGoalY * 0.35;
                    } else if (this === designatedLastMan || this.role === 'CB' || this.deepFB) {
                        targetX = lastManLineX;
                        targetY = FIELD_HEIGHT / 2 + (focusTarget.y - FIELD_HEIGHT / 2) * 0.45 + (this.startY - FIELD_HEIGHT / 2) * (this.deepFB ? 0.6 : 0.35);
                    } else if (this.role === 'LB' || this.role === 'RB') {
                        // Laterales: cubren su carril, sin pasar de su mitad de cancha ampliada
                        const fbMax = this.team === 'blue' ? FIELD_WIDTH * 0.58 : FIELD_WIDTH * 0.42;
                        targetX = focusTarget.x - (45 * dir);
                        targetX = this.team === 'blue' ? Math.min(fbMax, Math.max(lastManLineX, targetX)) : Math.max(fbMax, Math.min(lastManLineX, targetX));
                        targetY = this.startY * 0.6 + focusTarget.y * 0.4;
                    } else if (this.role === 'ST') {
                        // Delantero: aunque el equipo defienda, baja hacia el balón para ser salida de contra (no se queda arriba)
                        let outletLowX = FIELD_WIDTH * ATT_DROP.stLow;
                        let trackX = focusTarget.x + (ATT_DROP.stTrack * dir);
                        targetX = this.team === 'blue'
                            ? Math.max(outletLowX, Math.min(FIELD_WIDTH * 0.58, trackX))
                            : Math.min(FIELD_WIDTH - outletLowX, Math.max(FIELD_WIDTH * 0.42, trackX));
                        targetY = FIELD_HEIGHT / 2 + (focusTarget.y - FIELD_HEIGHT / 2) * 0.5;
                    } else if (Math.abs(focusTarget.x - ownGoalX) < 300 && (this.role === 'CDM' || distance(this.x, this.y, focusTarget.x, focusTarget.y) < 170)) {
                        targetX = focusTarget.x * 0.65 + ownGoalX * 0.35;
                        targetY = focusTarget.y * 0.65 + ownGoalY * 0.35;
                    } else {
                        let blockAnchorX = focusTarget.x - (55 * dir);
                        let roleOffset = 0;
                        if (this.role === 'CDM') roleOffset = -95 * dir;
                        else if (this.role === 'CM') roleOffset = -45 * dir;
                        else if (this.role === 'CAM') roleOffset = 15 * dir;
                        else if (this.role === 'LW' || this.role === 'RW') roleOffset = (this.wideMid ? -35 : 25) * dir;

                        targetX = blockAnchorX + roleOffset;
                        if (this.team === 'blue' && targetX < lastManLineX + 25) targetX = lastManLineX + 25;
                        if (this.team === 'red' && targetX > lastManLineX - 25) targetX = lastManLineX - 25;

                        let laneY = mirrorOpp ? (mirrorOpp.y * 0.55 + this.startY * 0.45) : this.startY;
                        targetY = laneY * 0.65 + focusTarget.y * 0.35;

                        if (distance(this.x, this.y, focusTarget.x, focusTarget.y) < 105) {
                            targetX = focusTarget.x - (30 * dir);
                            targetY = focusTarget.y;
                        }
                    }

                    // Sin balón en defensa: 'winger' se mueve libremente por toda la zona de media cancha sin quedarse pegado a la banda
                } else if (teamHasInitiative) {
                    let carrier = ball.possessor || ball;
                    let carrierX = carrier.x;
                    let carrierY = carrier.y;
                    let oppGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;

                    let threeQuarterLineX = this.team === 'blue' ? FIELD_WIDTH * 0.75 : FIELD_WIDTH * 0.25;
                    let hasAttackingSupport = outfieldTeammates.some(m =>
                        m !== this && distance(m.x, m.y, oppGoalX, FIELD_HEIGHT / 2) < 290
                    );

                    const attackers = outfieldTeammates.filter(p => p !== carrier && p !== designatedLastMan && p.role !== 'CB');
                    let farPostRunner = null;
                    // Solo hay "corredor de segundo palo" cuando el ataque ya está en el último tercio; si no, los delanteros bajan a recibir
                    const attackInFinalThird = this.team === 'blue' ? carrierX >= FIELD_WIDTH * ATT_DROP.finalThird : carrierX <= FIELD_WIDTH * (1 - ATT_DROP.finalThird);
                    if (attackers.length > 0 && attackInFinalThird) {
                        farPostRunner = attackers.reduce((best, curr) => {
                            let scoreCurr = (curr.role === 'ST' || curr.role === 'LW' || curr.role === 'RW' || curr.role === 'CAM' ? 40 : 0) - Math.abs(curr.x - oppGoalX) * 0.1;
                            let scoreBest = (best.role === 'ST' || best.role === 'LW' || best.role === 'RW' || best.role === 'CAM' ? 40 : 0) - Math.abs(best.x - oppGoalX) * 0.1;
                            return scoreCurr > scoreBest ? curr : best;
                        });
                    }

                    // Cazagoles: solo se activa con balón propio y el balón ya en el último cuarto (3/4 de cancha hacia el ataque)
                    const teamHasBall = !!(ball.possessor && ball.possessor.team === this.team);
                    const ballInFinalQuarter = this.team === 'blue' ? ball.x >= threeQuarterLineX : ball.x <= threeQuarterLineX;
                    const poacherActive = teamHasBall && ballInFinalQuarter;
                    // Inseguro: apoya al compañero de mayor nivel (GRL)
                    const starMate = this.hasTrait('insecure')
                        ? outfieldTeammates.filter(m => m !== this).reduce((b, m) => (!b || m.charData.grl > b.charData.grl) ? m : b, null)
                        : null;

                    const predZone = (ball.possessor && ball.possessor !== this) ? Predator.zoneFor(this, ball, players) : null;
                    if (predZone) {
                        // Depredador/Genio activado: se planta en su zona de gol esperando el pase
                        targetX = predZone.x; targetY = predZone.y;
                    } else if (this.wallPassRunTimer > 0) {
                        // Desmarque explosivo de pared hacia el espacio libre
                        targetX = carrierX + (145 * dir);
                        targetY = this.y < FIELD_HEIGHT / 2 ? Math.max(55, this.y - 45) : Math.min(FIELD_HEIGHT - 55, this.y + 45);
                    } else if (starMate && ball.possessor && ball.possessor !== this && this.role !== 'CB') {
                        // Inseguro: se pega al mejor jugador del equipo y le ofrece apoyo corto, alejado del rival más cercano
                        const sNear = opponents.length ? opponents.reduce((a, o) => distance(starMate.x, starMate.y, o.x, o.y) < distance(starMate.x, starMate.y, a.x, a.y) ? o : a) : null;
                        const side = sNear ? (sNear.y < starMate.y ? 1 : -1) : (this.y < starMate.y ? -1 : 1);
                        if (ball.possessor === starMate) {
                            targetX = starMate.x - 50 * dir;
                            targetY = starMate.y + side * 62;
                        } else {
                            targetX = starMate.x - 35 * dir;
                            targetY = starMate.y + side * 55;
                        }
                        targetY = Math.max(50, Math.min(FIELD_HEIGHT - 50, targetY));
                    } else if (this.hasTrait('genius') && ball.possessor && ball.possessor !== this && this.role !== 'CB' && this !== designatedLastMan && !this.hasTrait('ghost')) {
                        // Genio: se abre buscando la mejor línea de pase (sin rivales en el carril) y espacio libre
                        if ((this.laneCd = (this.laneCd || 0) - 1) <= 0 || !this.laneTarget) {
                            this.laneCd = 12;
                            let bestS = -Infinity, bestC = null;
                            const segDist = (px, py, ax, ay, bx, by) => {
                                const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
                                const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
                                return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
                            };
                            for (const f of [25, 65, 105]) for (const l of [-130, -75, 0, 75, 130]) {
                                const cx = Math.max(60, Math.min(FIELD_WIDTH - 60, carrierX + f * dir));
                                const cy = Math.max(50, Math.min(FIELD_HEIGHT - 50, carrierY + l));
                                if (!hasAttackingSupport && (this.team === 'blue' ? cx > threeQuarterLineX : cx < threeQuarterLineX)) continue;
                                let lane = 90, free = 90;
                                for (const o of opponents) {
                                    lane = Math.min(lane, segDist(o.x, o.y, carrierX, carrierY, cx, cy));
                                    free = Math.min(free, distance(o.x, o.y, cx, cy));
                                }
                                let sc = Math.min(lane, 60) * 2 + Math.min(free, 80) * 1.2 + f * 0.35 - distance(this.x, this.y, cx, cy) * 0.12;
                                for (const m of outfieldTeammates) if (m !== this && m !== carrier && distance(m.x, m.y, cx, cy) < 50) sc -= 40;
                                if (sc > bestS) { bestS = sc; bestC = { x: cx, y: cy }; }
                            }
                            this.laneTarget = bestC;
                        }
                        if (this.laneTarget) { targetX = this.laneTarget.x; targetY = this.laneTarget.y; }
                    } else if (MECH.enabled.ghost && this.hasTrait('ghost') && ball.possessor && ball.possessor !== this && this.role !== 'CB') {
                        // Rasgo 'ghost': se coloca a la altura/espalda del último defensor rival
                        const defXs = opponents.map(o => o.x);
                        const lastDefX = this.team === 'blue' ? Math.max(...defXs) : Math.min(...defXs);
                        targetX = this.team === 'blue' ? Math.min(FIELD_WIDTH - 85, lastDefX + 14) : Math.max(85, lastDefX - 14);
                        targetY = FIELD_HEIGHT / 2 + (carrierY - FIELD_HEIGHT / 2) * -0.35 + (this.startY - FIELD_HEIGHT / 2) * 0.3;
                        if ((this.ghostCd = (this.ghostCd || 0) - 1) <= 0 && Math.abs(this.x - targetX) > 60) {
                            this.ghostRunTimer = MECH.ghostDelay; this.ghostCd = 150;
                        }
                    } else if (this === designatedLastMan || this.role === 'CB') {
                        // Los centrales ya no suben tanto: tope en el medio campo (el último hombre, aún más atrás)
                        let supportAttackX = carrierX - (130 * dir);
                        const cbCapW = (this === designatedLastMan) ? DEF_PUSH.lastMan : DEF_PUSH.cb;
                        if (this.team === 'blue') {
                            const cap = FIELD_WIDTH * cbCapW;
                            targetX = Math.min(cap, Math.max(Math.min(lastManLineX, cap), supportAttackX));
                        } else {
                            const cap = FIELD_WIDTH * (1 - cbCapW);
                            targetX = Math.max(cap, Math.min(Math.max(lastManLineX, cap), supportAttackX));
                        }
                        targetY = FIELD_HEIGHT / 2 + (carrierY - FIELD_HEIGHT / 2) * 0.4 + (this.startY - FIELD_HEIGHT / 2) * 0.25;
                    } else if (this === farPostRunner || (this.hasTrait('poacher') && poacherActive)) {
                        let farPostX = this.team === 'blue' ? FIELD_WIDTH - 92 : 92;
                        let farPostY = carrierY < FIELD_HEIGHT / 2 ? GOAL_Y_END - 14 : GOAL_Y_START + 14;
                        if (this.team === 'blue') {
                            targetX = Math.min(FIELD_WIDTH - 80, Math.max(carrierX + 85, farPostX));
                            if (!hasAttackingSupport && targetX > threeQuarterLineX) targetX = threeQuarterLineX;
                        } else {
                            targetX = Math.max(80, Math.min(carrierX - 85, farPostX));
                            if (!hasAttackingSupport && targetX < threeQuarterLineX) targetX = threeQuarterLineX;
                        }
                        targetY = farPostY;
                    } else if (this.role === 'LB' || this.role === 'RB') {
                        // CBL/CBR: lateral-central, se queda por detrás del medio campo y cierra por dentro
                        const fbMax = this.deepFB ? (this.team === 'blue' ? FIELD_WIDTH * DEF_PUSH.cbSide : FIELD_WIDTH * (1 - DEF_PUSH.cbSide))
                                                  : (this.team === 'blue' ? FIELD_WIDTH * DEF_PUSH.fb : FIELD_WIDTH * (1 - DEF_PUSH.fb));
                        targetX = carrierX - ((this.deepFB ? 110 : 60) * dir);
                        targetX = this.team === 'blue' ? Math.min(fbMax, Math.max(this.startX, targetX)) : Math.max(fbMax, Math.min(this.startX, targetX));
                        targetY = this.startY;   // se queda vigilando su carril
                    } else if (this.role === 'CDM') {
                        targetX = carrierX - (85 * dir);
                        targetY = FIELD_HEIGHT / 2 + (ball.y - FIELD_HEIGHT / 2) * 0.45;
                    } else if (this.role === 'CM') {
                        let openFlankY = carrierY < FIELD_HEIGHT / 2 ? FIELD_HEIGHT - 85 : 85;
                        targetX = carrierX + (45 * dir);
                        targetY = openFlankY * 0.65 + (this.startY * 0.35);
                    } else if (this.role === 'CAM') {
                        targetX = carrierX + (75 * dir);
                        targetY = FIELD_HEIGHT / 2 + (ball.y - FIELD_HEIGHT / 2) * 0.3;
                    } else if (this.role === 'LW' || this.role === 'RW') {
                        let wingPush = numST === 1 ? 105 : (numCB <= 2 ? 55 : 75);
                        if (this.wideMid) wingPush *= 0.45;   // LM/RM: acompañan la jugada sin irse tan arriba
                        targetX = carrierX + (wingPush * dir);
                        if (!hasAttackingSupport) {
                            if (this.team === 'blue' && targetX > threeQuarterLineX) targetX = threeQuarterLineX;
                            if (this.team === 'red' && targetX < threeQuarterLineX) targetX = threeQuarterLineX;
                        }
                        if (this.wideMid) {   // tope: línea de 2/3 de cancha (más atrás que un extremo)
                            const wmMax = FIELD_WIDTH * 0.68;
                            if (this.team === 'blue' && targetX > wmMax) targetX = wmMax;
                            if (this.team === 'red' && targetX < FIELD_WIDTH - wmMax) targetX = FIELD_WIDTH - wmMax;
                        }
                        targetY = this.role === 'LW' ? (this.wideMid ? 80 : 58) : FIELD_HEIGHT - (this.wideMid ? 80 : 58);
                    } else if (this.role === 'ST') {
                        let edgeOfBox = this.team === 'blue' ? FIELD_WIDTH - 115 : 115;
                        targetX = carrierX + (120 * dir);
                        if (this.team === 'blue') {
                            let maxForwardX = hasAttackingSupport ? edgeOfBox : threeQuarterLineX;
                            if (targetX > maxForwardX) targetX = maxForwardX;
                        } else {
                            let maxForwardX = hasAttackingSupport ? edgeOfBox : threeQuarterLineX;
                            if (targetX < maxForwardX) targetX = maxForwardX;
                        }
                        targetY = FIELD_HEIGHT / 2 + (ball.y - FIELD_HEIGHT / 2) * 0.25;
                    }

                    if (ball.possessor !== this && opponents.length > 0) {
                        let nearestMark = opponents.reduce((prev, curr) =>
                            distance(this.x, this.y, curr.x, curr.y) < distance(this.x, this.y, prev.x, prev.y) ? curr : prev
                        );
                        const escapeDist = this.hasTrait('genius') ? 105 : 75;
                        if (nearestMark && distance(this.x, this.y, nearestMark.x, nearestMark.y) < escapeDist) {
                            let flankEscapeY = this.y < FIELD_HEIGHT / 2 ? -55 : 55;
                            if (this.y < 65) flankEscapeY = 55;
                            if (this.y > FIELD_HEIGHT - 65) flankEscapeY = -55;
                            targetX += (this.hasTrait('genius') ? 56 : 42) * dir;
                            targetY += flankEscapeY;
                        }
                    }
                }

                let predBallX = ball.x + ball.vx * 5;
                let predBallY = ball.y + ball.vy * 5;
                let distToPredBall = distance(this.x, this.y, predBallX, predBallY);

                if (!ball.possessor && ball.z > 12 && this.z === 0 && distToPredBall < 82) {
                    let isAerialPassForMe = (ball.lastTeam === this.team && this === closestTeammate);
                    let isAerialInterception = (ball.lastTeam !== this.team);

                    if ((isAerialPassForMe || isAerialInterception) && this.stamina > 12) {
                        let jumpChance = perSecToFrameProb(frameProbToPerSec((isAerialPassForMe ? 0.22 : (0.08 + (this.stats.ent / 99) * 0.14)) * (this.hasTrait('acrobatic') ? 1.3 : 1)));
                        if (Math.random() < jumpChance) {
                            this.stamina -= 5;
                            this.jump(isAerialInterception);
                            let jAngle = Math.atan2(predBallY - this.y, predBallX - this.x);
                            let jumpSpeedH = this.sprintSpeed * 0.85;
                            this.vx = Math.cos(jAngle) * jumpSpeedH;
                            this.vy = Math.sin(jAngle) * jumpSpeedH;

                            if (isAerialPassForMe) {
                                this.airAction = 'control';
                                this.headerTargetAngle = null;
                            } else {
                                let clearGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                                let clearAngle = Math.atan2((FIELD_HEIGHT / 2 + (Math.random() - 0.5) * 140) - this.y, clearGoalX - this.x);
                                if (this.stats.con > 82 && Math.random() < 0.45) {
                                    this.airAction = 'control';
                                    this.headerTargetAngle = null;
                                } else {
                                    this.airAction = 'deflect';
                                    this.headerTargetAngle = clearAngle;
                                }
                            }
                        }
                    }
                }

                targetX = Math.max(30, Math.min(FIELD_WIDTH - 30, targetX));
                targetY = Math.max(30, Math.min(FIELD_HEIGHT - 30, targetY));
                if (!(this.visualState === 'tackle' && this.actionTimer > 6)) {
                    this.moveTo(targetX, targetY, aiSpeedBase);
                }
            }
        }

        if (this.visualState === 'tackle' && this.actionTimer > 0) {
            this.vx *= 0.92;
            this.vy *= 0.92;
        }

        // Ráfaga de aceleración tras regate exitoso (la salida es parte del show)
        if (this.dribbleBurst > 0) {
            this.dribbleBurst--;
            if (this.stunTimer <= 0) {
                const bPush = 0.55 * exhaustFactor + 0.3;
                this.vx += Math.cos(this.facingAngle) * bPush;
                this.vy += Math.sin(this.facingAngle) * bPush;
                const bs = Math.hypot(this.vx, this.vy);
                const maxB = this.accelBurstSpeed * 1.10;
                if (bs > maxB) { this.vx = (this.vx / bs) * maxB; this.vy = (this.vy / bs) * maxB; }
            }
        }

        this.x += this.vx;
        this.y += this.vy;

        let speed = Math.hypot(this.vx, this.vy);
        if (speed > 0.1 && this.z <= 0 && this.visualState !== 'tackle' && this.visualState !== 'kick') {
            this.facingAngle = Math.atan2(this.vy, this.vx);
            this.animFrame += speed * 0.15;
        } else if (this.z <= 0) {
            this.animFrame = 0;
        }

        if (this.actionTimer <= 0 && this.stunTimer <= 0 && this.z <= 0) {
            if (speed > this.baseSpeed + 0.1) this.visualState = 'sprint';
            else if (speed > 0.1) this.visualState = 'walk';
            else this.visualState = 'idle';
        }

        this.x = Math.max(this.radius, Math.min(FIELD_WIDTH - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(FIELD_HEIGHT - this.radius, this.y));

        // Imán aéreo proporcional al control ('con') al saltar + radio de intercepción según entrada ('ent') y rasgo 'genius'
        const conFactor = Math.pow(Math.max(0, (effCon - 50) / 49), 2.1);
        const entFactor = Math.pow(Math.max(0, (effEnt - 50) / 49), 2.1);
        const geniusVisionBonus = this.hasTrait('genius') ? 7.5 : 0;

        if (!this.isGK && !ball.possessor && this.z > 3 && ball.z > 4) {
            const airMagnetRadius = 22 + conFactor * 44;
            const distAir = distance(this.x, this.y, ball.x, ball.y);
            if (distAir < airMagnetRadius && Math.abs(this.z - ball.z) < 28 + conFactor * 14) {
                const pullAngle = Math.atan2(this.y - ball.y, this.x - ball.x);
                const pullStrength = 0.8 + conFactor * 2.6;
                ball.vx += Math.cos(pullAngle) * pullStrength;
                ball.vy += Math.sin(pullAngle) * pullStrength;
                ball.vz += ((this.z + 6) - ball.z) * (0.08 + conFactor * 0.16);
            }
        }

        const interceptBonus = (!this.isGK && !ball.possessor && ball.lastTeam !== this.team && this.z <= 4)
            ? (entFactor * 9.5 + geniusVisionBonus) * (hardAI(this) ? 1.5 : 1) + (hardAI(this) ? 3 : 0)
            : 0;
        const airCatchBonus = (!this.isGK && this.z > 3) ? conFactor * 11.0 : 0;

        let catchRadius = this.isGK
            ? this.radius + ball.radius + 7
            : this.radius + ball.radius + 2 + interceptBonus + airCatchBonus;
        let zDiff = Math.abs(this.z - ball.z);
        let canCatchZ = (zDiff < (20 + (this.z > 3 ? conFactor * 12 : 0)));

        if (this.kickCooldown === 0 && distance(this.x, this.y, ball.x, ball.y) < catchRadius && canCatchZ) {
            if (this.isGK) {
                if (ball.possessor !== this && Mech.gkRebound(this, ball)) {
                    this.kickCooldown = 25;
                } else if (ball.possessor !== this) {
                    ball.possessor = this;
                    ball.lastTeam = this.team;
                    if (this.team === 'red') manualOverride = false;
                }
            } else {
                if (!ball.possessor) {
                    if (this.z > 5 && MECH.enabled.header && this.hasTrait('header_specialist') && ball.z > 8 && this.z > 6 &&
                        (this.headerCd || 0) <= 0 && Math.abs((this.team === 'blue' ? FIELD_WIDTH : 0) - this.x) < MECH.header.range) {
                        const hGoalX = this.team === 'blue' ? FIELD_WIDTH : 0;
                        const farY = this.y < FIELD_HEIGHT / 2 ? GOAL_Y_END - 14 : GOAL_Y_START + 14;
                        const hAng = Math.atan2(farY - this.y, hGoalX - this.x);
                        ball.possessor = this;                       // para que kick() registre el tiro
                        ball.kick(Math.cos(hAng) * this.shootForce * 1.08, Math.sin(hAng) * this.shootForce * 1.08, true, false, 0, this.power);
                        ball.vz = -(4.2 + (this.stats.pot / 99) * 2.5);
                        ball.curveActive = false;
                        ball.registerTouch(this);
                        this.kickAngle = hAng; this.facingAngle = hAng;
                        this.visualState = 'header'; this.actionTimer = MECH.header.frames; this.animMax = MECH.header.frames; this.headerCd = MECH.header.cooldown;
                        this.recordMatchEvent && this.recordMatchEvent('shotOnTarget');
                        if (this.team === 'red') manualOverride = false;
                    } else if (this.z > 5) {
                        const bicycleProb = ((this.stats.dis / 100) * 0.5) + (this.hasTrait('trickster') ? 0.25 : 0) + (this.hasTrait('acrobatic') ? 0.3 : 0);
                        const isShootingAir = (this.airAction === 'deflect' && this.headerTargetAngle !== null) ||
                                              !(this.airAction === 'control' || keys.k || (!this.isActive && Math.random() < 0.6));

                        let airVisual = null;
                        if (isShootingAir && Math.random() < bicycleProb) {
                            // Chilena: de espaldas al destino y giro casi completo
                            airVisual = 'bicycle';
                            this.visualState = 'bicycle';
                            this.actionTimer = 26; this.animMax = 26;
                            this.kickAngle = this.headerTargetAngle !== null ? this.headerTargetAngle : this.facingAngle;
                            if (this.vz < 2.2) this.vz = 2.6;
                        } else if (isShootingAir && ball.z >= 10) {
                            // Cabezazo: ráfaga corta (12 frames)
                            airVisual = 'header';
                            this.visualState = 'header';
                            this.actionTimer = 12; this.animMax = 12;
                            this.kickAngle = this.headerTargetAngle !== null ? this.headerTargetAngle : this.facingAngle;
                        }

                        if (this.airAction === 'deflect' && this.headerTargetAngle !== null) {
                            ball.possessor = null;
                            ball.lastTeam = this.team;
                            ball.passInFlight = false;
                            ball.registerTouch(this);
                            ball.vx = Math.cos(this.headerTargetAngle) * 12 * (this.hasTrait('acrobatic') ? 1.3 : 1);
                            ball.vy = Math.sin(this.headerTargetAngle) * 12 * (this.hasTrait('acrobatic') ? 1.3 : 1);
                            ball.vz = 3;
                            this.headerTargetAngle = null;
                        } else if (this.airAction === 'control' || keys.k || (!this.isActive && Math.random() < 0.6)) {
                            // Bajar el balón de un toque (estilo Nagi): usa la pose del antiguo "chilena" de frente
                            this.visualState = 'trap'; this.actionTimer = 18; this.animMax = 18;
                            this.kickAngle = this.facingAngle;
                            ball.lastTeam = this.team;
                            if (!Mech.aerialTouch(this, ball)) ball.possessor = this;
                            ball.registerTouch(this);
                        } else {
                            if (!airVisual && ball.z >= 10) {   // despeje de cabeza
                                this.visualState = 'header'; this.actionTimer = 12; this.animMax = 12;
                                this.kickAngle = Math.atan2(-ball.vy, -ball.vx);
                            }
                            ball.lastTeam = this.team;
                            ball.passInFlight = false;
                            ball.vx *= -1.5;
                            ball.vy *= -1.5;
                            ball.vz += 4;
                            ball.registerTouch(this);
                        }
                    } else if (this.blockIncoming(ball)) {
                        // Tiro/pase fuerte del rival: se desvía, no se queda pegado al pie
                    } else {
                        if (ball.passInFlight && ball.lastTeam === this.team && Mech.firstTime(this)) this.firstTimeWin = 12;
                        ball.possessor = this;
                        ball.lastTeam = this.team;
                        ball.registerTouch(this);
                    }
                    if (this.team === 'red') manualOverride = false;
                } else if (ball.possessor.team !== this.team && !ball.possessor.isGK && this.z < 5) {
                    let tackleChance = perSecToFrameProb(frameProbToPerSec(Math.max(0.004, 0.008 + Math.pow(entFactor, 1.35) * 0.075 - Mech.n(ball.possessor.stats.con) * 0.02) * (hardAI(this) ? 1.35 : 1)));
                    if (Math.random() < tackleChance) {
                        ball.possessor.recordMatchEvent('dispossessed');
                        teamAnalytics[this.team].tackles++;
                        this.recordMatchEvent('tackle'); spawnShockwave(this.x, this.y, 0xe2e8f0);
                        ball.possessor = this;
                        ball.lastTeam = this.team;
                        ball.registerTouch(this);
                        if (this.team === 'red') manualOverride = false;
                    }
                }
            }
        }
    }

    moveTo(tx, ty, speed) {
        if (this.z > 0) return;
        let dx = tx - this.x;
        let dy = ty - this.y;
        let dist = Math.hypot(dx, dy);
        if (dist > 5) {
            this.vx = (dx / dist) * speed;
            this.vy = (dy / dist) * speed;
        } else {
            this.vx = 0;
            this.vy = 0;
        }
    }

    sync3D() {
        const { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, activeRing, dribbleRing, aimArrow, labelSprite } = this.rig;

        root.position.set(to3DX(this.x), to3DY(this.z), to3DZ(this.y));

        const baseRotY = Math.PI / 2 - this.facingAngle;
        bodyPivot.rotation.order = 'YXZ';
        bodyPivot.rotation.set(0, baseRotY, 0);
        bodyPivot.position.set(0, 0, 0);

        leftLeg.rotation.set(0, 0, 0);
        rightLeg.rotation.set(0, 0, 0);
        for (const jn of [this.rig.leftKnee, this.rig.rightKnee, this.rig.leftElbow, this.rig.rightElbow]) if (jn) jn.rotation.set(0, 0, 0);
        leftArm.rotation.set(0, 0, 0.1);
        rightArm.rotation.set(0, 0, -0.1);

        dribbleRing.visible = this.isDribbling > 0;
        if (this.isDribbling > 0) {
            dribbleRing.rotation.z += 0.15;
        }

        if (this.visualState === 'walk' || this.visualState === 'sprint') {
            const mult = this.visualState === 'sprint' ? 1.85 : 1.2;
            const swing = Math.sin(this.animFrame * mult) * (this.visualState === 'sprint' ? 0.9 : 0.55);
            leftLeg.rotation.x = swing;
            rightLeg.rotation.x = -swing;
            leftArm.rotation.x = -swing * 0.8;
            rightArm.rotation.x = swing * 0.8;
            bodyPivot.position.y = Math.abs(Math.sin(this.animFrame * mult)) * 0.15;
            if (this.visualState === 'sprint') bodyPivot.rotation.x = 0.28;
        }
        else if (this.visualState === 'dribble') {
            const dMax = 22;
            const p = Math.max(0, Math.min(1, 1 - (this.actionTimer / dMax)));

            if (this.dribbleType === 3) {
                bodyPivot.rotation.y = baseRotY + p * Math.PI * 2;
                bodyPivot.position.y = Math.sin(p * Math.PI) * 0.28;
                bodyPivot.rotation.x = 0.15;
                leftArm.rotation.z = 0.85;
                rightArm.rotation.z = -0.85;
                leftLeg.rotation.x = Math.sin(p * Math.PI * 2) * 0.7;
                rightLeg.rotation.x = -Math.sin(p * Math.PI * 2) * 0.7;
            } else if (this.dribbleType === 2) {
                const step = Math.floor(p * 4) % 4;
                bodyPivot.rotation.y = baseRotY - step * (Math.PI / 2);
                bodyPivot.position.y = (step % 2 === 1) ? 0.22 : 0.05;
                bodyPivot.rotation.x = 0.2;
                leftArm.rotation.z = 0.65;
                rightArm.rotation.z = -0.65;
                leftLeg.rotation.x = (step % 2 === 0) ? 0.65 : -0.45;
                rightLeg.rotation.x = (step % 2 === 0) ? -0.45 : 0.65;
            } else if (this.dribbleType === 4) {
                // Elástico: giro rápido de cadera con doble toque
                const snap = Math.sin(p * Math.PI * 3);
                bodyPivot.rotation.y = baseRotY + snap * 0.9;
                bodyPivot.rotation.x = 0.3;
                bodyPivot.position.y = Math.abs(snap) * 0.18;
                leftArm.rotation.z = 0.85;
                rightArm.rotation.z = -0.85;
                leftLeg.rotation.x = snap * 0.85;
                rightLeg.rotation.x = -snap * 0.85;
            } else if (this.dribbleType === 5) {
                // Rainbow/caño: arco hacia atrás, elevación y pierna alta
                const arch = Math.sin(p * Math.PI);
                bodyPivot.rotation.x = -arch * 0.75 + 0.12;
                bodyPivot.rotation.z = Math.sin(p * Math.PI * 2) * 0.32;
                bodyPivot.position.y = arch * 0.55;
                rightLeg.rotation.x = -arch * 1.95;
                leftLeg.rotation.x = arch * 0.85;
                leftArm.rotation.z = 1.1;
                rightArm.rotation.z = -1.1;
                leftArm.rotation.x = -arch * 0.9;
                rightArm.rotation.x = -arch * 0.9;
            } else {
                const sway = Math.sin(p * Math.PI * 2);
                bodyPivot.rotation.z = sway * 0.45;
                bodyPivot.rotation.x = 0.22;
                bodyPivot.position.x = Math.cos(this.facingAngle + Math.PI / 2) * sway * 0.5;
                bodyPivot.position.z = Math.sin(this.facingAngle + Math.PI / 2) * sway * 0.5;
                leftArm.rotation.z = 0.5 + sway * 0.3;
                rightArm.rotation.z = -0.5 + sway * 0.3;
                leftLeg.rotation.x = sway * 0.6;
                rightLeg.rotation.x = -sway * 0.6;
            }
        }
        else if (this.visualState === 'kick') {
            const maxFrames = 16;
            const p = Math.max(0, Math.min(1, 1 - (this.actionTimer / maxFrames)));
            bodyPivot.rotation.y = Math.PI / 2 - this.kickAngle;

            let legSwing = 0;
            if (p < 0.35) {
                legSwing = (p / 0.35) * 0.95;
            } else if (p < 0.75) {
                const strikeP = (p - 0.35) / 0.40;
                legSwing = 0.95 - strikeP * 2.25;
            } else {
                const recP = (p - 0.75) / 0.25;
                legSwing = -1.3 * (1 - recP);
            }

            rightLeg.rotation.x = legSwing;
            leftLeg.rotation.x = 0.25;
            bodyPivot.rotation.x = legSwing * 0.22;
            bodyPivot.rotation.z = -0.18;
            leftArm.rotation.z = 0.85;
            leftArm.rotation.x = -0.4;
            rightArm.rotation.x = -legSwing * 0.5;
        }
        else if (this.visualState === 'trap') {
            // Control de un toque (Nagi): de frente al balón, pierna adelantada amortiguando
            const p = Math.max(0, Math.min(1, 1 - (this.actionTimer / (this.animMax || 18))));
            bodyPivot.rotation.y = Math.PI / 2 - this.kickAngle;
            const arch = Math.sin(p * Math.PI);
            bodyPivot.rotation.x = -arch * 1.3;
            bodyPivot.rotation.z = arch * 0.2;
            bodyPivot.position.y = 0.85 + arch * 0.55;
            rightLeg.rotation.x = -0.35 - Math.sin(p * Math.PI * 1.15) * 1.45;
            leftLeg.rotation.x = 0.55 - arch * 0.8;
            leftArm.rotation.z = 0.95; rightArm.rotation.z = -0.95;
            leftArm.rotation.x = arch * 0.5; rightArm.rotation.x = arch * 0.5;
        }
        else if (this.visualState === 'bicycle') {
            // Chilena: de ESPALDAS al destino, el cuerpo se tira hacia atrás casi un giro completo y las piernas tijeretean
            const p = Math.max(0, Math.min(1, 1 - (this.actionTimer / (this.animMax || 26))));
            bodyPivot.rotation.y = Math.PI / 2 - this.kickAngle + Math.PI;
            const arch = Math.sin(p * Math.PI);
            bodyPivot.rotation.x = -arch * 2.75;                 // ~157° de giro hacia atrás
            bodyPivot.rotation.z = arch * 0.12;
            bodyPivot.position.y = 0.95 + arch * 0.95;
            rightLeg.rotation.x = -0.2 - Math.sin(Math.min(1, p * 1.25) * Math.PI) * 2.3;   // pierna que remata, sube por encima
            leftLeg.rotation.x = 0.4 + Math.sin(Math.min(1, p * 1.25) * Math.PI) * 0.9;      // la otra tijeretea abajo
            leftArm.rotation.z = 1.0; rightArm.rotation.z = -1.0;
            leftArm.rotation.x = -arch * 0.9; rightArm.rotation.x = -arch * 0.9;
        }
        else if (this.visualState === 'celebrate_run') {
            const sw = Math.sin(this.animFrame * 1.85) * 0.9;
            leftLeg.rotation.x = sw; rightLeg.rotation.x = -sw;
            leftArm.rotation.z = 1.2; rightArm.rotation.z = -1.2;     // brazos abiertos como avión
            bodyPivot.rotation.x = 0.18;
            bodyPivot.position.y = Math.abs(sw) * 0.15;
        }
        else if (this.visualState === 'celebrate_pose') {
            const t = performance.now() * 0.001;
            switch (this.celebPose) {
                case 'kaiser':   // Kaiser Impact: brazo derecho al cielo, cabeza inclinada
                    rightArm.rotation.z = -2.9; leftArm.rotation.z = 0.25; bodyPivot.rotation.z = 0.12; bodyPivot.rotation.x = -0.1; break;
                case 'barou': case 'shidou':   // rodillas al suelo, rugido con brazos hacia atrás
                    bodyPivot.position.y = -0.55; bodyPivot.rotation.x = -0.35;
                    leftLeg.rotation.x = -1.3; rightLeg.rotation.x = -1.3;
                    leftArm.rotation.x = 0.9; rightArm.rotation.x = 0.9; leftArm.rotation.z = 0.7; rightArm.rotation.z = -0.7; break;
                case 'isagi': case 'rin':   // puño cerrado al frente
                    rightArm.rotation.x = -1.55; rightArm.rotation.z = -0.1; leftArm.rotation.z = 0.3;
                    bodyPivot.rotation.x = 0.1; break;
                case 'nagi':   // se deja caer sentado, una mano arriba sin esfuerzo
                    bodyPivot.position.y = -0.55; leftLeg.rotation.x = -1.45; rightLeg.rotation.x = -1.45;
                    rightArm.rotation.z = -2.5; leftArm.rotation.x = 0.3; bodyPivot.rotation.x = -0.12; break;
                default:   // brazos arriba con saltito
                    bodyPivot.position.y = Math.abs(Math.sin(t * 7)) * 0.5;
                    leftArm.rotation.z = 2.6; rightArm.rotation.z = -2.6;
            }
        }
        else if (this.visualState === 'piggyback_carrier') {
            const sw = Math.sin(this.animFrame * 1.2) * 0.5;
            leftLeg.rotation.x = sw; rightLeg.rotation.x = -sw;
            bodyPivot.rotation.x = 0.12;
            rightArm.rotation.z = -2.7;       // levanta un brazo celebrando
            leftArm.rotation.x = -0.5; leftArm.rotation.z = 0.35;
            bodyPivot.position.y = Math.abs(sw) * 0.1;
        }
        else if (this.visualState === 'piggyback_rider') {
            bodyPivot.rotation.x = 0.45;
            leftArm.rotation.x = -1.2; rightArm.rotation.x = -1.2;
            leftArm.rotation.z = 0.35; rightArm.rotation.z = -0.35;
            leftLeg.rotation.x = 0.65; rightLeg.rotation.x = 0.65;
        }
        else if (this.visualState === 'hug') {
            leftArm.rotation.x = -1.3; rightArm.rotation.x = -1.3;
            leftArm.rotation.z = 0.35; rightArm.rotation.z = -0.35;
            bodyPivot.rotation.x = 0.1;
            bodyPivot.position.y = this.z > 0 ? 0.1 : 0;
        }
        else if (this.visualState === 'celebrate_group') {
            const hop = Math.abs(Math.sin(performance.now() * 0.0125 + this.x * 0.05));
            bodyPivot.position.y = hop * 0.55;
            leftArm.rotation.z = 2.6; rightArm.rotation.z = -2.6;
        }
        else if (this.visualState === 'disappointed') {
            bodyPivot.rotation.x = 0.25;            // cabeza baja
            leftArm.rotation.z = 0.55; rightArm.rotation.z = -0.55;   // manos a la cintura
            leftArm.rotation.x = -0.35; rightArm.rotation.x = -0.35;
            const sp = Math.hypot(this.vx, this.vy);
            if (sp > 0.1) { const sw = Math.sin(this.animFrame * 1.1) * 0.35; leftLeg.rotation.x = sw; rightLeg.rotation.x = -sw; }
        }
        else if (this.visualState === 'header') {
            const p = Math.max(0, Math.min(1, 1 - (this.actionTimer / (this.animMax || 18))));
            bodyPivot.rotation.y = Math.PI / 2 - this.kickAngle;
            let lean;
            if (p < 0.35) lean = -(p / 0.35) * 0.55;                       // arco hacia atrás
            else if (p < 0.72) lean = -0.55 + ((p - 0.35) / 0.37) * 1.25;  // latigazo adelante
            else lean = 0.7 * (1 - (p - 0.72) / 0.28);                     // aterrizaje
            bodyPivot.rotation.x = lean;
            leftArm.rotation.z = 0.9; rightArm.rotation.z = -0.9;
            leftArm.rotation.x = -lean * 0.8; rightArm.rotation.x = -lean * 0.8;
            leftLeg.rotation.x = 0.35; rightLeg.rotation.x = -0.25;
        }
        else if (this.visualState === 'tackle') {
            bodyPivot.rotation.y = Math.PI / 2 - this.tackleAngle;
            bodyPivot.rotation.x = -Math.PI / 2.08;
            bodyPivot.rotation.z = 0.22;
            bodyPivot.position.y = 0.42;

            rightLeg.rotation.x = -0.25;
            leftLeg.rotation.x = 0.65;
            leftLeg.rotation.z = 0.25;
            leftArm.rotation.z = 0.75;
            rightArm.rotation.x = 0.5;
        }
        else if (this.visualState === 'fallen' || this.visualState === 'stunned') {
            bodyPivot.rotation.y = Math.PI / 2 - this.impactAngle;
            if (this.visualState === 'fallen') {
                bodyPivot.rotation.x = Math.PI / 2.05;
                bodyPivot.position.y = 0.42;
                leftArm.rotation.z = 0.6;
                rightArm.rotation.z = -0.6;
                leftLeg.rotation.z = 0.15;
                rightLeg.rotation.z = -0.15;
            } else {
                bodyPivot.rotation.x = Math.PI / 4;
                bodyPivot.position.y = 0.2;
                leftArm.rotation.x = -0.8;
                rightArm.rotation.x = -0.8;
            }
        }
        else if (this.visualState === 'dive') {
            bodyPivot.rotation.y = Math.PI / 2 - this.diveAngle;
            bodyPivot.rotation.x = Math.PI / 2.15;
            bodyPivot.rotation.z = 0.25;
            bodyPivot.position.y = 0.75;
            leftArm.rotation.x = -2.75;
            rightArm.rotation.x = -2.75;
            leftArm.rotation.z = 0.2;
            rightArm.rotation.z = -0.2;
            leftLeg.rotation.x = 0.25;
            rightLeg.rotation.x = -0.15;
        }
        else if (this.visualState === 'jump') {
            leftLeg.rotation.x = 0.45;
            rightLeg.rotation.x = -0.45;
            leftArm.rotation.z = 0.75;
            rightArm.rotation.z = -0.75;
        }

        // Celebración post-gol: saltos y brazos arriba (solo visual, no afecta la simulación)
        const nowMs = performance.now();
        if (this.celebrateEnd > nowMs) {
            const hop = Math.abs(Math.sin(nowMs * 0.0125 + this.x * 0.05));
            bodyPivot.position.y += hop * 0.9;
            leftArm.rotation.z = 2.6;
            rightArm.rotation.z = -2.6;
            leftLeg.rotation.x = hop * 0.5;
            rightLeg.rotation.x = -hop * 0.5;
        }

        // Rodillas y codos: se doblan según el balanceo de cada extremidad (si hay un clip del editor, él manda)
        if (typeof AnimClips !== 'undefined' && AnimClips.applyState(this)) { /* pose del editor aplicada */ }
        else applyJointBend(this.rig);

        activeRing.visible = this.isActive;
        activeRing.material = this.team === 'red' ? SharedMat.activeRingRed : SharedMat.activeRing;
        if (this.isActive && ball && ball.possessor === this) {
            aimArrow.visible = true;
            aimArrow.position.set(Math.cos(this.aimAngle) * 2.4, 0.15, Math.sin(this.aimAngle) * 2.4);
            aimArrow.rotation.y = Math.PI / 2 - this.aimAngle;
        } else {
            aimArrow.visible = false;
        }

        if (this.lastHudTick++ % 6 === 0) {
            const hasSynergyVisual = this.synergyPulseTimer > 0 || this.defWallActive || this.chemShotBoost > 0 || this.wallPassRunTimer > 0;
            labelSprite.userData.updateLabel(this.stamina, this.isActive, this.copyBadge, hasSynergyVisual);
        }
    }
}
