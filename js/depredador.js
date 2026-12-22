// depredador.js — Rasgo DEPREDADOR 🐺 (y la parte "zonas de gol" del Genio).
// Zonas de alta probabilidad de gol cerca del área chica: 2 de SEGUNDO PALO (una por lado, tiro al palo lejano) y 1 CENTRAL
// (sombrero si el portero está cerca; si no, tiro al ángulo lejos del portero).
// Al llegar el balón propio al último cuarto de cancha se "tira el dado" por jugador:
//   Depredador 85% · Genio 15% · ambos 95% (p. ej. Kaiser). Si sale activo:
//   - IA: corre a su zona y, al tener el balón dentro, remata con muy poco error. Los compañeros le buscan el pase.
//   - Tú: ves las zonas en el piso como círculos rojos (estilo marca de pase); si disparas dentro de una, el ángulo se acomoda solo.
const PRED = {
    pPredator: 0.85, pGenius: 0.15, pBoth: 0.95,
    radius: 30,            // radio de la zona (en unidades de cancha 1280 de ancho; escala con el campo)
    noiseMult: 0.25,       // el error del disparo se reduce a 25% dentro de la zona
    passBonus: 55          // bonus al elegir pase hacia un depredador ya en su zona
};
const Predator = {
    st: { blue: null, red: null },
    state(team) {
        return this.st[team] || (this.st[team] = { rolled: false, active: {}, assign: {}, lostAt: 0, assignAt: 0 });
    },
    chance(p) {
        if (!p || p.isGK || !p.hasTrait) return 0;
        const a = p.hasTrait('predator'), b = p.hasTrait('genius');
        return a && b ? PRED.pBoth : (a ? PRED.pPredator : (b ? PRED.pGenius : 0));
    },
    k() { return FIELD_WIDTH / 1280; },
    R() { return PRED.radius * this.k(); },
    zones(team) {
        const k = this.k(), dir = team === 'blue' ? 1 : -1, gx = team === 'blue' ? FIELD_WIDTH : 0;
        return [
            { id: 'F_top', kind: 'far',    x: gx - dir * 92 * k,  y: GOAL_Y_START - 6 * k },
            { id: 'F_bot', kind: 'far',    x: gx - dir * 92 * k,  y: GOAL_Y_END + 6 * k },
            { id: 'C',     kind: 'center', x: gx - dir * 140 * k, y: FIELD_HEIGHT / 2 }
        ];
    },
    // Llamar desde cualquier jugador: es idempotente por frame (el dado se tira una sola vez por ataque)
    tick(team, ball, players) {
        const S = this.state(team), now = performance.now();
        const poss = ball.possessor;
        const q = team === 'blue' ? ball.x >= FIELD_WIDTH * 0.75 : ball.x <= FIELD_WIDTH * 0.25;
        if (poss && poss.team === team && q) {
            S.lostAt = 0;
            if (!S.rolled) {
                S.rolled = true; S.active = {}; S.assign = {}; S.assignAt = 0;
                players.forEach(p => {
                    if (p.team === team && !p.isGK) { const c = this.chance(p); if (c > 0 && Math.random() < c) S.active[p.charData.id] = true; }
                });
            }
            if (S.rolled && now - S.assignAt > 350) { S.assignAt = now; this.assignZones(team, ball, players); }
        } else if (S.rolled) {
            if (!S.lostAt) S.lostAt = now;
            else if (now - S.lostAt > 700) { S.rolled = false; S.active = {}; S.assign = {}; }
        }
        return S;
    },
    assignZones(team, ball, players) {
        const S = this.state(team), Z = this.zones(team), mid = Math.abs(ball.y - FIELD_HEIGHT / 2) < 70 * this.k();
        const pref = mid ? ['C', 'F_top', 'F_bot'] : (ball.y < FIELD_HEIGHT / 2 ? ['F_bot', 'C', 'F_top'] : ['F_top', 'C', 'F_bot']);
        const act = players.filter(p => p.team === team && S.active[p.charData.id]);
        const zoneOf = id => Z.find(z => z.id === id);
        // El que está más cerca de su zona preferida elige primero
        act.sort((a, b) => Math.hypot(a.x - zoneOf(pref[0]).x, a.y - zoneOf(pref[0]).y) - Math.hypot(b.x - zoneOf(pref[0]).x, b.y - zoneOf(pref[0]).y));
        const taken = new Set(); S.assign = {};
        act.forEach(p => {
            const id = pref.find(z => !taken.has(z)); if (!id) return;
            taken.add(id); S.assign[p.charData.id] = id;
        });
    },
    // Zona asignada a un jugador activo (IA y humano) o null
    zoneFor(p, ball, players) {
        if (!this.chance(p)) return null;
        const S = this.tick(p.team, ball, players);
        if (!S.rolled || !S.active[p.charData.id]) return null;
        const id = S.assign[p.charData.id];
        return id ? this.zones(p.team).find(z => z.id === id) : null;
    },
    inZone(p, z) { return !!z && Math.hypot(p.x - z.x, p.y - z.y) <= this.R(); },
    // Plan de disparo desde una zona: ángulo y si va por arriba (sombrero)
    plan(p, z, players) {
        const gx = p.team === 'blue' ? FIELD_WIDTH : 0, k = this.k();
        const gk = players.find(o => o.team !== p.team && o.isGK);
        let ty, lob = false;
        if (z.kind === 'far') {
            ty = z.id === 'F_top' ? GOAL_Y_END - 9 : GOAL_Y_START + 9;            // al palo lejano
        } else if (gk && Math.hypot(gk.x - p.x, gk.y - p.y) < 105 * k) {
            ty = FIELD_HEIGHT / 2; lob = true;                                    // sombrero por encima del portero
        } else {
            ty = (gk && gk.y < FIELD_HEIGHT / 2) ? GOAL_Y_END - 9 : GOAL_Y_START + 9;   // al ángulo, lejos del portero
        }
        return { angle: Math.atan2(ty - p.y, gx - p.x), lob };
    },
    // IA con balón: ¿tiene que ir a su zona o rematar ya?  -> { zone, fire } | null
    carrierPlan(p, ball, players) {
        const z = this.zoneFor(p, ball, players);
        if (!z) return null;
        return { zone: z, fire: this.inZone(p, z) };
    },
    fire(p, ball, players) {
        const z = this.zoneFor(p, ball, players) || this.zones(p.team).find(zz => this.inZone(p, zz));
        if (!z) return false;
        const pl = this.plan(p, z, players);
        let ang = pl.angle;
        const leg = p.legFor(ang);
        ang += Mech.shotNoise(p) * ((1 + (5 - leg.rating) * 0.25) / (leg.acc || 1)) * PRED.noiseMult;
        const pwr = p.shotForceLeg(leg.pct) * Mech.shotMult(p) * (pl.lob ? 0.8 : 1);
        ball.kick(Math.cos(ang) * pwr, Math.sin(ang) * pwr, true, pl.lob, 0, (p.power + p.stats.dis) / 2);
        p.kickAngle = ang; p.facingAngle = ang; p.visualState = 'kick'; p.actionTimer = Mech.kickTimer(p);
        return true;
    },
    // Humano: si dispara dentro de una zona activa, devuelve el plan (ángulo/sombrero); si no, null
    humanPlan(p, ball, players) {
        if (!this.zoneFor(p, ball, players) && !(this.chance(p) && this.state(p.team).rolled && this.state(p.team).active[p.charData.id])) return null;
        const z = this.zones(p.team).find(zz => this.inZone(p, zz));
        return z ? this.plan(p, z, players) : null;
    },
    passBonus(carrier, mate, ball, players) {
        const z = this.zoneFor(mate, ball, players);
        return (z && Math.hypot(mate.x - z.x, mate.y - z.y) < this.R() * 1.6) ? PRED.passBonus : 0;
    },
    // Zonas a dibujar para el jugador humano (o [])
    visibleZones(p, ball, players) {
        if (!p || !this.chance(p)) return [];
        const S = this.tick(p.team, ball, players);
        return (S.rolled && S.active[p.charData.id]) ? this.zones(p.team) : [];
    }
};
