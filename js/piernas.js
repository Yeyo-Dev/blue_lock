// piernas.js — Pierna hábil de cada personaje (L_leg / R_leg, escala 1 a 5)
// 1 = 20 %, 2 = 40 %, 3 = 60 %, 4 = 80 %, 5 = 100 % de su 'dis' (disparo) o 'pas' (pase) al golpear con esa pierna.
// EDITA ESTA TABLA: [pierna izquierda, pierna derecha]. Quien no aparezca usa LEG_DEFAULT (diestro).
// Ojo: son valores iniciales míos; corrígelos con lo que sepas de cada personaje.
// Como en EA FC: izq 3 / der 5 = diestro; izq 5 / der 3 = zurdo; 5 y 5 = ambidiestro.
const LEG_DEFAULT = [3, 5];                 // casi todos son diestros
const LEG_BY_ID = {
    noa: [5, 5], nanase: [5, 5], shidou: [5, 5],          // ambidiestros
    hiori: [5, 3], kunigami: [5, 3], zantetsu: [5, 3],    // zurdos
    isagi: [4, 5],                                         // diestro con la izquierda trabajada
    sae: [5, 4],                                           // zurdo (izq 5, der 4)
    kuso: [5, 3]                                           // zurdo
};

const LEG_PCT = { 1: 0.2, 2: 0.4, 3: 0.6, 4: 0.8, 5: 1.0 };

(function applyLegs() {
    Object.keys(characterDB).forEach(id => {
        const c = characterDB[id];
        const [l, r] = LEG_BY_ID[id] || LEG_DEFAULT;
        if (c.L_leg === undefined) c.L_leg = l;
        if (c.R_leg === undefined) c.R_leg = r;
        c.foot = c.L_leg > c.R_leg ? 'zurdo' : (c.R_leg > c.L_leg ? 'diestro' : 'ambidiestro');
    });
})();

function legPct(rating) { return LEG_PCT[Math.max(1, Math.min(5, Math.round(rating || 1)))]; }

// Ángulo relativo (-PI..PI) entre la dirección del tiro y hacia donde mira el cuerpo; + = hacia la derecha del jugador
function relAngle(a, ref) {
    let d = a - ref;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
}

// Elige la pierna según el ángulo: al frente ambas sirven (gana la de mayor calificación);
// si el tiro sale muy hacia un costado, la pierna de ese lado queda incómoda y se usa la contraria.
// (zurdo tirando fuerte a 90° a su izquierda -> usa la derecha)
const LEG_COMFORT = Math.PI / 3;   // 60° desde el frente
// Inercia de giro: si venías girando (sentido horario → pierna izquierda, antihorario → derecha) esa pierna
// "aprovecha el impulso": su zona cómoda se amplía y se prefiere aunque la otra tenga algo más de calificación.
const TURN = { thresh: 0.03, gain: 0.35, decay: 0.965, extra: Math.PI / 6 };   // rad/frame suavizado, buffer ~0.3 s
function pickLeg(charData, shotAngle, bodyAngle, momentum = 0) {
    const L = charData.L_leg || 1, R = charData.R_leg || 1;
    const rel = relAngle(shotAngle, bodyAngle);
    const trivela = charData.traits && charData.traits.includes('trivela');
    const behind = Math.abs(rel) > Math.PI * 0.75;
    const mom = Math.abs(momentum) >= TURN.thresh ? (momentum > 0 ? 'L' : 'R') : null;   // horario (+) = izquierda
    const leftOk = rel > -(LEG_COMFORT + (mom === 'L' ? TURN.extra : 0)) || behind;     // la izquierda no llega a tiros muy a la izquierda
    const rightOk = rel < (LEG_COMFORT + (mom === 'R' ? TURN.extra : 0)) || behind;     // la derecha no llega a tiros muy a la derecha
    if (trivela) {   // Trivela: sigue con su mejor pierna aunque el ángulo sea incómodo, con un 85 % de precisión
        const bestSide = L >= R ? 'L' : 'R', r = bestSide === 'L' ? L : R;
        const awkward = bestSide === 'L' ? !leftOk : !rightOk;
        return { side: bestSide, rating: r, pct: legPct(r), acc: awkward ? 0.85 : 1, trivela: awkward };
    }
    let side;
    if (mom && ((mom === 'L' && leftOk) || (mom === 'R' && rightOk))) side = mom;   // impulso del giro
    else if (leftOk && rightOk) side = L === R ? (rel >= 0 ? 'L' : 'R') : (L > R ? 'L' : 'R');
    else side = leftOk ? 'L' : 'R';
    let rating = side === 'L' ? L : R;
    if (behind) rating = Math.max(1, rating - 1);   // de espaldas a la portería se pierde algo
    return { side, rating, pct: legPct(rating), acc: 1 };
}

// Curva natural del golpeo: ningún tiro sale 100 % recto. Con la zurda se abre un poco a la derecha (+) y con la diestra a la izquierda (-).
// Es casi imperceptible (~2-3° en un tiro largo). Ajusta LEG_DRIFT (0 = sin efecto).
const LEG_DRIFT = 0.36;
function legDrift(leg) { return leg.side === 'L' ? LEG_DRIFT : -LEG_DRIFT; }
