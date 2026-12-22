// formaciones.js — Recomendación de posiciones y formaciones

// ---------------------------------------------------------------
// RECOMENDACIÓN DE POSICIONES: asignación óptima por aptitud
// (prueba todas las combinaciones jugador↔posición y elige la mejor)
// ---------------------------------------------------------------
const ROLE_SETS = {
    '2': ['CB', 'CM', 'ST'],
    '4': ['CB', 'CM', 'LW', 'RW', 'ST'],
    '7': ['CB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'],
    '11': ['LB', 'CBL', 'CB', 'CBR', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'],
    '5': ['CB', 'CM', 'LW', 'RW', 'ST'],
    '3': ['CB', 'CM', 'ST'],
    'test': ['ST']
};
// Variantes de banda: CBL/CBR = lateral que juega como central (más defensivo, no sube por la banda);
// LM/RM = interior de banda a la altura del medio campo (4-4-2 / 4-2-3-1). En juego se comportan como su rol base
// (LB/RB/LW/RW) con ajustes; solo puedes tener UNO por lado (LB o CBL, RB o CBR, LW o LM, RW o RM).
const ROLE_BASE = { CBL: 'LB', CBR: 'RB', LM: 'LW', RM: 'RW' };
const ROLE_SIDE = { LB: 'DL', CBL: 'DL', RB: 'DR', CBR: 'DR', LW: 'WL', LM: 'WL', RW: 'WR', RM: 'WR' };
function isSideRole(r) { return !!ROLE_SIDE[r]; }
// Al elegir `newRole` para setup[idx]: si otro jugador ya ocupa ese lado (con cualquier variante), intercambian roles
function resolveSideConflict(setup, idx, newRole, oldRole) {
    const g = ROLE_SIDE[newRole]; if (!g) return;
    const other = setup.find((b, k) => k !== idx && ROLE_SIDE[b.role] === g);
    if (other) other.role = oldRole;
}
const ROLE_WEIGHTS = {
    CBL: { ent: 0.42, fon: 0.22, pot: 0.18, vel: 0.12, pas: 0.06 },
    CBR: { ent: 0.42, fon: 0.22, pot: 0.18, vel: 0.12, pas: 0.06 },
    LM:  { vel: 0.25, pas: 0.25, con: 0.20, fon: 0.20, ace: 0.10 },
    RM:  { vel: 0.25, pas: 0.25, con: 0.20, fon: 0.20, ace: 0.10 },
    CB:  { ent: 0.45, fon: 0.25, pot: 0.20, vel: 0.10 },
    LB:  { ent: 0.30, vel: 0.25, fon: 0.25, pas: 0.10, pot: 0.10 },
    RB:  { ent: 0.30, vel: 0.25, fon: 0.25, pas: 0.10, pot: 0.10 },
    CDM: { ent: 0.35, pas: 0.30, fon: 0.20, pot: 0.15 },
    CM:  { pas: 0.40, con: 0.25, fon: 0.20, ent: 0.15 },
    CAM: { pas: 0.35, con: 0.35, dis: 0.20, ace: 0.10 },
    LW:  { vel: 0.40, ace: 0.25, con: 0.25, dis: 0.10 },
    RW:  { vel: 0.40, ace: 0.25, con: 0.25, dis: 0.10 },
    ST:  { dis: 0.50, pot: 0.20, ace: 0.15, con: 0.15 }
};
const ROLE_TRAIT_BONUS = {
    anchor:    { CB: 6, CDM: 5, LB: 3, RB: 3, CBL: 5, CBR: 5 },
    winger:    { LW: 7, RW: 7, LM: 4, RM: 4 },
    poacher:   { ST: 7 },
    genius:    { CM: 4, CAM: 5 },
    maestro:   { CAM: 4, CM: 3, LW: 2, RW: 2 },
    trickster: { LW: 3, RW: 3, CAM: 3 },
    copycat:   { CM: 2, CAM: 2 }
};
// Número de jugadores por lado según el modo ('2', '3', '4', '5', '7', 'test' = 1)
function modeCount(mode) {
    if (mode === 'test') return 1;
    const n = parseInt(mode, 10);
    if (n === 11) return 10;   // 10 jugadores de campo + portero elegible
    return (n >= 2 && n <= 7) ? n : 3;
}

function roleFitness(char, role) {
    const w = ROLE_WEIGHTS[role];
    if (!w) return 0;
    let score = 0;
    for (const k in w) score += (char[k] || 60) * w[k];
    (char.traits || []).forEach(t => {
        const tb = ROLE_TRAIT_BONUS[t];
        if (tb && tb[role]) score += tb[role];
    });
    return score;
}

// Plantillas de formación por modo (se permiten posiciones repetidas).
// La IA elige la plantilla + reparto que mejor aprovecha a tus jugadores.
const FORMATION_TEMPLATES = {
    '2': [
        ['CB', 'ST'],
        ['CM', 'ST'],
        ['ST', 'ST']
    ],
    '4': [
        ['CB', 'CM', 'LW', 'ST'],
        ['CB', 'CM', 'RW', 'ST'],
        ['CB', 'CB', 'CM', 'ST'],
        ['CB', 'CM', 'ST', 'ST'],
        ['CM', 'CM', 'ST', 'ST']
    ],
    '3': [
        ['CB', 'CM', 'ST'],
        ['CB', 'ST', 'ST'],
        ['CM', 'ST', 'ST'],
        ['CB', 'CB', 'ST'],
        ['CB', 'CM', 'CM']
    ],
    '5': [
        ['CB', 'CM', 'LW', 'RW', 'ST'],
        ['CB', 'CB', 'CB', 'CM', 'ST'],     // estilo Ubers
        ['CB', 'CB', 'CM', 'ST', 'ST'],
        ['CB', 'CM', 'CM', 'ST', 'ST'],
        ['CB', 'CM', 'RW', 'ST', 'ST'],
        ['CB', 'CM', 'LW', 'ST', 'ST']
    ],
    '7': [
        ['CB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'],
        ['CDM', 'CDM', 'CAM', 'CAM', 'ST', 'ST', 'ST'],   // estilo Bastard
        ['CDM', 'CDM', 'CAM', 'LW', 'RW', 'ST', 'ST'],    // estilo P.X.G
        ['CB', 'CB', 'CB', 'CB', 'CM', 'CAM', 'ST'],      // estilo Ubers
        ['CB', 'CB', 'CDM', 'CM', 'LW', 'RW', 'ST'],
        ['CB', 'CB', 'CDM', 'CAM', 'CAM', 'ST', 'ST'],
        ['CB', 'CDM', 'CM', 'CAM', 'RW', 'ST', 'ST']
    ],
    '11': [
        ['LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'],     // 4-3-3 / 4-2-3-1
        ['LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'RW', 'ST'],
        ['LB', 'CB', 'CB', 'RB', 'CDM', 'CAM', 'LW', 'RW', 'ST', 'ST'],
        ['LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'LM', 'RM', 'ST', 'ST'],       // 4-4-2
        ['LB', 'CB', 'CB', 'RB', 'CDM', 'CDM', 'LM', 'CAM', 'RM', 'ST'],    // 4-2-3-1 con interiores
        ['CB', 'CB', 'CB', 'CDM', 'CM', 'CM', 'LW', 'RW', 'ST', 'ST']       // 3-5-2
    ],
    'test': [['ST']]
};

function bestAssignmentForTemplate(list, slots) {
    const n = list.length;
    const fit = list.map(c => slots.map(r => roleFitness(c, r)));
    if (n > 7) {   // Con 10 jugadores la búsqueda exhaustiva es enorme: codicioso + mejora por intercambios
        let bestP = null, bestS = -Infinity;
        for (let restart = 0; restart < 14; restart++) {
            const perm = list.map((_, i) => i);
            if (restart > 0) perm.sort(() => Math.random() - 0.5);
            let improved = true, guard = 0;
            while (improved && guard++ < 40) {
                improved = false;
                for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
                    const before = fit[i][perm[i]] + fit[j][perm[j]];
                    const after = fit[i][perm[j]] + fit[j][perm[i]];
                    if (after > before + 1e-9) { const t = perm[i]; perm[i] = perm[j]; perm[j] = t; improved = true; }
                }
            }
            const sc = perm.reduce((a, r, i) => a + fit[i][r], 0);
            if (sc > bestS) { bestS = sc; bestP = perm.slice(); }
        }
        return { score: bestS, perm: bestP };
    }
    let best = -Infinity, bestPerm = null;
    const perm = [];
    const used = new Array(slots.length).fill(false);
    (function search(i, acc) {
        if (i === n) {
            if (acc > best) { best = acc; bestPerm = perm.slice(); }
            return;
        }
        const seenRole = new Set();
        for (let r = 0; r < slots.length; r++) {
            if (used[r] || seenRole.has(slots[r])) continue; // evita probar slots idénticos dos veces
            seenRole.add(slots[r]);
            used[r] = true; perm[i] = r;
            search(i + 1, acc + fit[i][r]);
            used[r] = false;
        }
    })(0, 0);
    return { score: best, perm: bestPerm };
}

function assignRoles(chars, mode) {
    const templates = FORMATION_TEMPLATES[mode] || FORMATION_TEMPLATES['3'];
    const size = templates[0].length;
    const list = chars.filter(Boolean).slice(0, size);
    if (list.length === 0) return [];
    let bestScore = -Infinity, bestSlots = templates[0], bestPerm = null;
    templates.forEach((tpl, ti) => {
        const slots = tpl.slice(0, list.length);
        const res = bestAssignmentForTemplate(list, slots);
        // Ligera preferencia por la formación clásica (índice 0) para no cambiar sin motivo
        const score = res.score + (ti === 0 ? 1.5 : 0);
        if (score > bestScore) { bestScore = score; bestSlots = slots; bestPerm = res.perm; }
    });
    return list.map((c, i) => ({ char: c, role: bestSlots[bestPerm[i]] }));
}

function assignRolesLegacy(chars, mode) {
    let pool = [...chars];
    let assigned = [];

    if (mode === '7') {
        pool.sort((a, b) => b.ent - a.ent);
        assigned.push({ char: pool.shift(), role: 'CB' });
        assigned.push({ char: pool.shift(), role: 'CDM' });

        pool.sort((a, b) => b.vel - a.vel);
        assigned.push({ char: pool.shift(), role: 'LW' });
        assigned.push({ char: pool.shift(), role: 'RW' });

        pool.sort((a, b) => b.dis - a.dis);
        assigned.push({ char: pool.shift(), role: 'ST' });

        pool.sort((a, b) => b.pas - a.pas);
        assigned.push({ char: pool.shift(), role: 'CAM' });
        assigned.push({ char: pool.shift(), role: 'CM' });
    } else if (mode === '5') {
        pool.sort((a, b) => (b.pas + b.dis + b.ent) - (a.pas + a.dis + a.ent));
        assigned.push({ char: pool.shift(), role: 'CM' });

        pool.sort((a, b) => b.vel - a.vel);
        assigned.push({ char: pool.shift(), role: 'LW' });
        assigned.push({ char: pool.shift(), role: 'RW' });

        pool.sort((a, b) => b.dis - a.dis);
        assigned.push({ char: pool.shift(), role: 'ST' });

        assigned.push({ char: pool.shift(), role: 'CB' });
    } else if (mode === 'test') {
        assigned.push({ char: pool.shift(), role: 'ST' });
    } else {
        pool.sort((a, b) => b.ent - a.ent);
        assigned.push({ char: pool.shift(), role: 'CB' });

        pool.sort((a, b) => b.dis - a.dis);
        assigned.push({ char: pool.shift(), role: 'ST' });

        assigned.push({ char: pool.shift(), role: 'CM' });
    }
    return assigned;
}
