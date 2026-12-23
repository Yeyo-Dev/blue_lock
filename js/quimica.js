// quimica.js — Rasgos y reacciones químicas (sinergias)

// ==========================================
// 5B. SISTEMA DE RASGOS Y REACCIONES QUÍMICAS (SINERGIAS)
// ==========================================
const TRAIT_META = {
    fintero:   { label: 'Fintero',    icon: '🎭', color: '#fbbf24' },
    copycat:   { label: 'Camaleón',   icon: '🦎', color: '#c084fc' },
    trickster: { label: 'Impredecible', icon: '🃏', color: '#f43f5e' },
    winger:    { label: 'Bandero',    icon: '⚡', color: '#38bdf8' },
    genius:    { label: 'Genio',      icon: '👁️', color: '#22d3ee' },
    poacher:   { label: 'Cazagoles',  icon: '🎯', color: '#f97316' },
    anchor:    { label: 'Muralla',    icon: '🛡️', color: '#34d399' },
    maestro:   { label: 'Virtuoso',   icon: '✨', color: '#facc15' },
    anti_dribble:      { label: 'Antirregate', icon: '🔒', color: '#60a5fa' },
    man_marker:        { label: 'Marcaje',     icon: '⛓️', color: '#fb7185' },
    header_specialist: { label: 'Cabeceador',  icon: '🦅', color: '#fbbf24' },
    acrobatic:         { label: 'Acrobático',  icon: '🤸', color: '#c084fc' },
    sniper:            { label: 'Francotirador', icon: '🔫', color: '#f87171' },
    insecure:          { label: 'Inseguro',    icon: '🫣', color: '#fda4af' },
    trivela:           { label: 'Trivela',     icon: '🌀', color: '#2dd4bf' },
    predator:          { label: 'Depredador',  icon: '🐺', color: '#ef4444' },
    ghost:             { label: 'Fantasma',    icon: '👻', color: '#a78bfa' }
};

const synergyDB = [
    // A. Sinergia de Paredes (wall_pass)
    { id: 'isagi_rin',       type: 'wall_pass',          a: 'isagi',   b: 'rin',      name: 'Dúo Egoísta (Pared)' },
    { id: 'isagi_bachira',   type: 'wall_pass',          a: 'isagi',   b: 'bachira',  name: 'Monstruo & Ego (Pared)' },
    { id: 'isagi_nagi',      type: 'wall_pass',          a: 'isagi',   b: 'nagi',     name: 'Despertar (Pared)' },
    { id: 'nagi_reo',        type: 'wall_pass',          a: 'nagi',    b: 'reo',      name: 'Dúo de Hakuhō (Pared)' },
    { id: 'noa_isagi',       type: 'wall_pass',          a: 'noa',     b: 'isagi',    name: 'Bastard Logic (Pared)' },
    { id: 'lavinho_bachira', type: 'wall_pass',          a: 'lavinho', b: 'bachira',  name: 'Ginga Dance (Pared)' },
    { id: 'luna_rin',        type: 'wall_pass',          a: 'luna',    b: 'rin',      name: 'Real Royale (Pared)' },
    { id: 'chigiri_zantetsu',type: 'wall_pass',          a: 'chigiri', b: 'zantetsu', name: 'Duelo de Velocidad (Pared)' },
    { id: 'isagi_chigiri',   type: 'wall_pass',          a: 'isagi',   b: 'chigiri',  name: 'Pantera & Ego (Pared)' },
    { id: 'isagi_barou',     type: 'wall_pass',          a: 'isagi',   b: 'barou',    name: 'Rey y Usurpador (Pared)' },
    { id: 'bachira_otoya',   type: 'wall_pass',          a: 'bachira', b: 'otoya',    name: 'Regate Fantasma (Pared)' },


    // B. Sinergia de Asistidor (playmaker_finisher: a = asistidor, b = finalizador)
    { id: 'sae_shidou',      type: 'playmaker_finisher', a: 'sae',     b: 'shidou',   name: 'Reacción Demoníaca (Asist.)' },
    { id: 'ness_kaiser',     type: 'playmaker_finisher', a: 'ness',    b: 'kaiser',   name: 'Ejecución Imperial (Asist.)' },
    { id: 'hiori_isagi',     type: 'playmaker_finisher', a: 'hiori',   b: 'isagi',    name: 'Reflejo Metavisión (Asist.)' },
    { id: 'charles_shidou',  type: 'playmaker_finisher', a: 'charles', b: 'shidou',   name: 'Caos Puro (Asist.)' },
    { id: 'charles_rin',     type: 'playmaker_finisher', a: 'charles', b: 'rin',      name: 'Conexión P.X.G (Asist.)' },
    { id: 'karasu_otoya',    type: 'playmaker_finisher', a: 'karasu',  b: 'otoya',    name: 'Sombra y Cuervo (Asist.)' },
    { id: 'cavasoz_blake',   type: 'playmaker_finisher', a: 'cavasoz', b: 'blake',    name: 'World Five Attack (Asist.)' },
    { id: 'prince_chigiri',  type: 'playmaker_finisher', a: 'prince',  b: 'chigiri',  name: 'Speed Rush (Asist.)' },
    { id: 'chigiri_kunigami',type: 'playmaker_finisher', a: 'chigiri', b: 'kunigami', name: 'Velocidad y Cañón (Asist.)' },
    { id: 'reo_kunigami',    type: 'playmaker_finisher', a: 'reo',     b: 'kunigami', name: 'Camaleón y Héroe (Asist.)' },
    { id: 'chigiri_otoya',   type: 'playmaker_finisher', a: 'chigiri', b: 'otoya',    name: 'Banda Roja (Asist.)' },
    { id: 'snuffy_barou',    type: 'playmaker_finisher', a: 'snuffy',  b: 'barou',    name: 'Táctica del Rey (Asist.)' },
    { id: 'hiori_rin',       type: 'playmaker_finisher', a: 'hiori',   b: 'rin',      name: 'Pase Perfecto (Asist.)' },
    { id: 'charles_loki',    type: 'playmaker_finisher', a: 'charles', b: 'loki',     name: 'Caos Francés (Asist.)' },
    { id: 'cavasoz_luna',    type: 'playmaker_finisher', a: 'cavasoz', b: 'luna',     name: 'Cadena World Five (Asist.)' },
    { id: 'sae_loki',        type: 'playmaker_finisher', a: 'sae',     b: 'loki',     name: 'New Gen XI (Asist.)' },
    { id: 'lockhart_teddy',  type: 'playmaker_finisher', a: 'lockhart',b: 'teddy',    name: 'Caballeros de Inglaterra (Asist.)' },
    { id: 'sae_sendo',       type: 'playmaker_finisher', a: 'sae',     b: 'sendo',    name: 'Sistema Itoshi U-20 (Asist.)' },
    { id: 'snuffy_sendo',    type: 'playmaker_finisher', a: 'snuffy',  b: 'sendo',    name: 'Motor de Ubers (Asist.)' },

    // C. Sinergia de Muralla Defensiva (defensive_wall)
    { id: 'aiku_niko',       type: 'defensive_wall',     a: 'aiku',    b: 'niko',     name: 'Torre de Vigilancia (Def.)' },
    { id: 'lorenzo_aiku',    type: 'defensive_wall',     a: 'lorenzo', b: 'aiku',     name: 'Cerbero Italiano (Def.)' },
    { id: 'snuffy_lorenzo',  type: 'defensive_wall',     a: 'snuffy',  b: 'lorenzo',  name: 'Estrategia Ubers (Def.)' },
    { id: 'hugo_karasu',     type: 'defensive_wall',     a: 'hugo',    b: 'karasu',   name: 'Equilibrio Táctico (Def.)' },
    { id: 'raichi_tokimitsu',type: 'defensive_wall',     a: 'raichi',  b: 'tokimitsu',name: 'Presión Inagotable (Def.)' },
    { id: 'aryu_niko',       type: 'defensive_wall',     a: 'aryu',    b: 'niko',     name: 'Cielo y Tierra (Def.)' },
    { id: 'aryu_aiku',       type: 'defensive_wall',     a: 'aryu',    b: 'aiku',     name: 'Cerrojo Ubers (Def.)' },
    { id: 'karasu_tokimitsu',type: 'defensive_wall',     a: 'karasu',  b: 'tokimitsu',name: 'Doble Pivote P.X.G (Def.)' },
    { id: 'raichi_kunigami', type: 'defensive_wall',     a: 'raichi',  b: 'kunigami', name: 'Muro de Bastard (Def.)' },
    { id: 'hugo_lorenzo',    type: 'defensive_wall',     a: 'hugo',    b: 'lorenzo',  name: 'Zaga New Gen (Def.)' },
    { id: 'aiku_nio',        type: 'defensive_wall',     a: 'aiku',    b: 'nio',      name: 'Muro de Hierro U-20 (Def.)' }
];

// Etiqueta limpia de una reacción química: "Nombre + Nombre · Pared / Asistidor / Defensa"
const SYN_TYPE_LABEL = { wall_pass: 'Pared', playmaker_finisher: 'Asistidor', defensive_wall: 'Defensa' };
function synergyLabel(syn) {
    const a = characterDB[syn.a], b = characterDB[syn.b];
    return `${a ? a.name : syn.a} + ${b ? b.name : syn.b} · ${SYN_TYPE_LABEL[syn.type] || ''}`.trim();
}

const SynergySystem = {
    activePairs: [],

    detectActivePairs(charIds) {
        const idSet = new Set(charIds);
        return synergyDB.filter(syn => idSet.has(syn.a) && idSet.has(syn.b));
    },

    getPairBetween(id1, id2) {
        return synergyDB.find(syn =>
            (syn.a === id1 && syn.b === id2) || (syn.a === id2 && syn.b === id1)
        ) || null;
    },

    getTeammateSynergies(player, allPlayers) {
        const myId = player.charData.id;
        const res = [];
        for (let mate of allPlayers) {
            if (mate === player || mate.team !== player.team || mate.isGK) continue;
            const syn = this.getPairBetween(myId, mate.charData.id);
            if (syn) res.push({ syn, mate });
        }
        return res;
    },

    onPass(passer, receiver) {
        if (!passer || !receiver || passer.team !== receiver.team) return;
        const syn = this.getPairBetween(passer.charData.id, receiver.charData.id);
        if (!syn) return;

        // Activar pulso visual de reacción química en ambos
        passer.synergyPulseTimer = 70;
        receiver.synergyPulseTimer = 70;

        if (syn.type === 'wall_pass') {
            // Si receiver devuelve la pared en < 160 frames (~2.6s), se activa la devolución potenciada
            if (passer.wallPassWindow > 0 && passer.wallPassPartner === receiver) {
                receiver.chemShotBoost = 150;
                receiver.chemConBoost = 150;
                passer.wallPassWindow = 0;
                passer.wallPassPartner = null;
            } else {
                // A pasa a B -> A hace desmarque explosivo al espacio
                receiver.wallPassWindow = 160;
                receiver.wallPassPartner = passer;
                passer.wallPassRunTimer = 110;
            }
        } else if (syn.type === 'playmaker_finisher') {
            // Si el asistidor (a) le pasa al finalizador (b)
            if (syn.a === passer.charData.id && syn.b === receiver.charData.id) {
                receiver.chemShotBoost = 180;
                receiver.chemPotBoost = 180;
            }
        }
    }
};
