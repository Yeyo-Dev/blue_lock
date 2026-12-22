// balon.js — Clase Ball (física del balón)

class Ball {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.radius = 6;
        this.friction = 0.97;
        this.possessor = null;
        this.lastTeam = null;
        this.curveKicker = null;
        this.curveActive = false;
        this.curveForce = 0;
        this.isPowerShot = false;
        this.touchHistory = [];
        this.recentTeamTouches = { blue: [], red: [] };
        this.passInFlight = false;
        this.popZ = 0; // elevación visual del balón durante trucos

        const ballRadius3D = 0.55;
        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(ballRadius3D, 20, 20),
            new THREE.MeshStandardMaterial({ map: createSoccerBallTexture(), roughness: 0.35 })
        );
        this.mesh.castShadow = true;
        scene.add(this.mesh);

        this.shadowBlob = new THREE.Mesh(
            new THREE.CircleGeometry(0.65, 16),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
        );
        this.shadowBlob.rotation.x = -Math.PI / 2;
        this.shadowBlob.position.y = 0.03;
        scene.add(this.shadowBlob);

        const trajGeo = new THREE.BufferGeometry().setFromPoints(new Array(35).fill(new THREE.Vector3()));
        this.trajPoints = new Array(35).fill(null).map(() => new THREE.Vector3());
        this.trajLine = new THREE.Line(
            trajGeo,
            new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
        );
        this.trajLine.visible = false;
        scene.add(this.trajLine);
    }

    destroy3D() {
        scene.remove(this.mesh);
        scene.remove(this.shadowBlob);
        scene.remove(this.trajLine);
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) {
            if (this.mesh.material.map) this.mesh.material.map.dispose();
            this.mesh.material.dispose();
        }
        if (this.shadowBlob.geometry) this.shadowBlob.geometry.dispose();
        if (this.shadowBlob.material) this.shadowBlob.material.dispose();
        if (this.trajLine.geometry) this.trajLine.geometry.dispose();
        if (this.trajLine.material) this.trajLine.material.dispose();
    }

    registerTouch(player) {
        if (player.isGK) return;
        const now = Date.now();

        // Guardar historial persistente por equipo (últimos 2 jugadores distintos en los últimos 9 segundos)
        const teamHist = this.recentTeamTouches[player.team];
        if (teamHist.length > 0 && teamHist[teamHist.length - 1].player === player) {
            teamHist[teamHist.length - 1].time = now;
        } else {
            if (teamHist.length > 0 && (now - teamHist[teamHist.length - 1].time) > 9000) {
                this.recentTeamTouches[player.team] = [];
            }
            this.recentTeamTouches[player.team].push({ player: player, time: now });
            if (this.recentTeamTouches[player.team].length > 2) {
                this.recentTeamTouches[player.team].shift();
            }
        }

        if (this.touchHistory.length > 0 && this.touchHistory[this.touchHistory.length - 1].player === player) {
            this.touchHistory[this.touchHistory.length - 1].time = now;
            return;
        }
        if (this.touchHistory.length > 0) {
            const prevTouch = this.touchHistory[this.touchHistory.length - 1];
            if (prevTouch.player.team === player.team) {
                if (this.passInFlight) {
                    teamAnalytics[player.team].passesCompleted++;
                    prevTouch.player.recordMatchEvent('passCompleted');
                    this.passInFlight = false;
                }
                SynergySystem.onPass(prevTouch.player, player);
            } else {
                if (this.passInFlight) {
                    prevTouch.player.recordMatchEvent('passFailed');
                    this.passInFlight = false;
                }
                this.touchHistory = [];
            }
        }
        this.touchHistory.push({ player: player, time: now });
        if (this.touchHistory.length > 2) this.touchHistory.shift();
    }

    update() {
        if (celebrationState.active) return;   // balón quieto en la red durante el festejo
        if (this.possessor) {
            const offset = this.possessor.radius + this.radius + 2;
            let ballAngle = this.possessor.facingAngle;
            let rainbowZ = 0, rainbowDist = 0;

            if (this.possessor.isDribbling > 0 && this.possessor.z > 0.5) this.possessor.isDribbling = 0;   // en el aire el balón no orbita
            if (this.possessor.isDribbling > 0) {
                const progress = 1 - (this.possessor.isDribbling / 22);
                const dType = this.possessor.dribbleType;
                if (dType === 3) {
                    ballAngle -= progress * Math.PI * 2;
                } else if (dType === 2) {
                    const step = Math.floor(progress * 4) % 4;
                    ballAngle += (step * Math.PI) / 2;
                } else if (dType === 4) {
                    // Elástico: doble zigzag rápido
                    ballAngle += Math.sin(progress * Math.PI * 4) * 0.95;
                } else if (dType === 5) {
                    // Rainbow: el balón sube por encima de la cabeza y cae un poco más adelante (ya NO orbita el cuerpo)
                    rainbowZ = Math.sin(progress * Math.PI) * 17;
                    rainbowDist = Math.sin(progress * Math.PI) * 0.55 - progress * 0.1;
                } else {
                    ballAngle += Math.sin(progress * Math.PI * 2) * 0.8;
                }
            }

            const offs = offset * (1 + rainbowDist);
            this.x = this.possessor.x + Math.cos(ballAngle) * offs;
            this.y = this.possessor.y + Math.sin(ballAngle) * offs;
            this.z = this.possessor.z + (this.popZ || 0) + rainbowZ;
            if (this.popZ > 0) this.popZ = Math.max(0, this.popZ - 0.55);
            this.vx = 0;
            this.vy = 0;
            this.vz = 0;
        } else {
            if (this.curveActive && this.curveKicker) {
                let speed = Math.hypot(this.vx, this.vy);
                if (speed > 3) {
                    let currentAngle = Math.atan2(this.vy, this.vx);
                    let curveAssist = (this.curveKicker.stats.dis / 99) * CURVE_K * this.curveForce;
                    currentAngle += curveAssist;
                    this.vx = Math.cos(currentAngle) * speed;
                    this.vy = Math.sin(currentAngle) * speed;
                }
            }

            this.vx *= this.friction;
            this.vy *= this.friction;
            this.x += this.vx;
            this.y += this.vy;

            this.z += this.vz;
            if (this.z > 0) {
                let gravity = 0.5;
                if (this.isPowerShot && this.vz < 0) {
                    gravity = 0.62;
                }
                this.vz -= gravity;
            } else {
                this.z = 0;
                this.isPowerShot = false;
                if (this.vz < -2.5) this.vz *= -0.55;
                else this.vz = 0;
            }

            const postRadius = 6;
            const posts = [
                { x: 0, y: GOAL_Y_START }, { x: 0, y: GOAL_Y_END },
                { x: FIELD_WIDTH, y: GOAL_Y_START }, { x: FIELD_WIDTH, y: GOAL_Y_END }
            ];
            for (let p of posts) {
                let dx = this.x - p.x;
                let dy = this.y - p.y;
                let dist = Math.hypot(dx, dy);
                if (dist < this.radius + postRadius && this.z < 25) {
                    let angle = Math.atan2(dy, dx);
                    let overlap = this.radius + postRadius - dist;
                    this.x += Math.cos(angle) * overlap;
                    this.y += Math.sin(angle) * overlap;
                    let nx = dx / dist;
                    let ny = dy / dist;
                    let dot = this.vx * nx + this.vy * ny;
                    this.vx -= 2 * dot * nx;
                    this.vy -= 2 * dot * ny;
                }
            }

            if (this.y - this.radius < 0) { this.y = this.radius; this.vy *= -1; }
            if (this.y + this.radius > FIELD_HEIGHT) { this.y = FIELD_HEIGHT - this.radius; this.vy *= -1; }

            if (this.x - this.radius < 0) {
                if (this.y > GOAL_Y_START && this.y < GOAL_Y_END && this.z < GOAL_Z_MAX) {
                    score.red++;
                    document.getElementById('scoreRed').innerText = score.red;
                    afterGoalScored('red', processGoal('red'));
                } else {
                    this.x = this.radius; this.vx *= -1;
                }
            }
            if (this.x + this.radius > FIELD_WIDTH) {
                if (this.y > GOAL_Y_START && this.y < GOAL_Y_END && this.z < GOAL_Z_MAX) {
                    score.blue++;
                    document.getElementById('scoreBlue').innerText = score.blue;
                    afterGoalScored('blue', processGoal('blue'));
                } else {
                    this.x = FIELD_WIDTH - this.radius; this.vx *= -1;
                }
            }
        }
    }

    sync3D() {
        const wx = to3DX(this.x);
        const wz = to3DZ(this.y);
        const wy = 0.55 + to3DY(this.z);

        this.mesh.position.set(wx, wy, wz);
        if (this.possessor) {
            const pSpeed = Math.hypot(this.possessor.vx, this.possessor.vy);
            this.mesh.rotation.z -= Math.cos(this.possessor.facingAngle) * pSpeed * 0.15;
            this.mesh.rotation.x += Math.sin(this.possessor.facingAngle) * pSpeed * 0.15;
        } else {
            this.mesh.rotation.z -= this.vx * 0.12;
            this.mesh.rotation.x += this.vy * 0.12;
        }

        this.shadowBlob.position.set(wx, 0.03, wz);
        const shadowScale = Math.max(0.4, 1 - this.z * 0.015);
        this.shadowBlob.scale.set(shadowScale, shadowScale, 1);

        let speed = Math.hypot(this.vx, this.vy);
        if (!this.possessor && (speed > 2.5 || this.vz > 1)) {
            this.trajLine.visible = true;
            let tx = this.x, ty = this.y, tz = this.z;
            let tvx = this.vx, tvy = this.vy, tvz = this.vz;
            for (let i = 0; i < 35; i++) {
                if (this.curveActive && this.curveKicker) {
                    let curSpeed = Math.hypot(tvx, tvy);
                    if (curSpeed > 3) {
                        let ang = Math.atan2(tvy, tvx) + (this.curveKicker.stats.dis / 99) * CURVE_K * this.curveForce;
                        tvx = Math.cos(ang) * curSpeed;
                        tvy = Math.sin(ang) * curSpeed;
                    }
                }
                tx += tvx; ty += tvy; tz += tvz;
                tvx *= this.friction; tvy *= this.friction;
                if (tz > 0) {
                    let grav = (this.isPowerShot && tvz < 0) ? 0.62 : 0.5;
                    tvz -= grav;
                } else {
                    tz = 0;
                    if (tvz < -2.5) tvz *= -0.55;
                    else tvz = 0;
                }
                this.trajPoints[i].set(to3DX(tx), 0.55 + to3DY(tz), to3DZ(ty));
            }
            this.trajLine.geometry.setFromPoints(this.trajPoints);
        } else {
            this.trajLine.visible = false;
        }
    }

    kick(vx, vy, isShot = false, isLob = false, curveForce = 0, shotPowerStat = 80) {
        const kicker = this.possessor;
        if (kicker) {
            const tId = kicker.team;
            if (isShot) {
                teamAnalytics[tId].shots++;
                const goalX = tId === 'blue' ? FIELD_WIDTH : 0;
                const dxG = goalX - kicker.x;
                const ang = Math.atan2(vy, vx);
                const cosA = Math.cos(ang);
                let onTarget = false;
                if (((tId === 'blue' && dxG > 0 && cosA > 0.1) || (tId === 'red' && dxG < 0 && cosA < -0.1))) {
                    const projY = kicker.y + Math.tan(ang) * dxG;
                    if (projY >= GOAL_Y_START - 8 && projY <= GOAL_Y_END + 8) {
                        onTarget = true;
                    }
                }
                if (onTarget) {
                    teamAnalytics[tId].shotsOnTarget++;
                    kicker.recordMatchEvent('shotOnTarget');
                }
                this.passInFlight = false;
            } else if (!kicker.isGK) {
                teamAnalytics[tId].passesAttempted++;
                this.passInFlight = true;
            }

            this.possessor.kickCooldown = 20;
            this.lastTeam = this.possessor.team;
            this.curveKicker = this.possessor;
            this.curveActive = isShot || curveForce !== 0;
            this.possessor = null;
        } else {
            this.curveActive = false;
            this.curveKicker = null;
            this.passInFlight = false;
        }
        this.vx = vx;
        this.vy = vy;
        this.isPowerShot = isShot && !isLob;
        if (isLob) {
            this.vz = 9 + Math.random() * 2;
        } else if (isShot) {
            this.vz = 3.2 + (shotPowerStat / 99) * 1.6;
        } else {
            this.vz = 1.1;
        }
        this.curveForce = curveForce;
        this.friction = (isShot && this.curveKicker && this.curveKicker.hasTrait && this.curveKicker.hasTrait('sniper') && MECH.enabled.sniper) ? 0.979 : 0.97;
    }
}
