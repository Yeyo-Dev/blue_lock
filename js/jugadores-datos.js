// jugadores-datos.js — Utilidades y base de datos de jugadores Blue Lock

// ==========================================
// 5. UTILIDADES Y BASE DE DATOS BLUE LOCK
// ==========================================
function distance(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
function calcStat(stat, minVal, maxVal, exponent = 2.6) {
    const norm = Math.max(0, Math.min(1, (stat - 45) / 54));
    return minVal + (maxVal - minVal) * Math.pow(norm, exponent);
}

// Clasifica un ángulo de gesto respecto a hacia dónde mira/apunta el jugador
function classifyRelativeAngle(inputAngle, refAngle) {
    let angleDiff = inputAngle - refAngle;
    while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
    while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
    if (Math.abs(angleDiff) < Math.PI / 4) return 'forward';
    if (Math.abs(angleDiff) > 3 * Math.PI / 4) return 'backward';
    if (angleDiff > 0) return 'right';
    return 'left';
}

function getAdvancedInput(facingAngle) {
    let inputX = 0, inputY = 0;
    if (keys.ArrowUp) inputY -= 1;
    if (keys.ArrowDown) inputY += 1;
    if (keys.ArrowLeft) inputX -= 1;
    if (keys.ArrowRight) inputX += 1;
    if (inputX === 0 && inputY === 0) return 'none';
    let inputAngle = Math.atan2(inputY, inputX);
    let angleDiff = inputAngle - facingAngle;
    while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
    while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
    if (Math.abs(angleDiff) < Math.PI / 4) return 'forward';
    if (Math.abs(angleDiff) > 3 * Math.PI / 4) return 'backward';
    if (angleDiff > 0) return 'right';
    return 'left';
}

// Base de datos completa de Blue Lock con:
// num (dorsal representativo, permite repetidos), skin ('light' | 'tan' | 'dark'),
// hair (color principal), hairSecondary (color secundario o null), hairStyle ('solid' | 'layered' | 'gradient'),
// traits (rasgos individuales de comportamiento en cancha)
// Nacionalidades (código -> nombre y bandera)
const NATIONS = {
    JPN: { name: 'Japón',     flag: '🇯🇵' },
    GER: { name: 'Alemania',  flag: '🇩🇪' },
    ENG: { name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
    FRA: { name: 'Francia',   flag: '🇫🇷' },
    ESP: { name: 'España',    flag: '🇪🇸' },
    ITA: { name: 'Italia',    flag: '🇮🇹' },
    BRA: { name: 'Brasil',    flag: '🇧🇷' },
    ARG: { name: 'Argentina', flag: '🇦🇷' },
    NGA: { name: 'Nigeria',   flag: '🇳🇬' }
};
// Posición principal (pos) -> grupo de juego. LB/RB (laterales) se alinean como CB en cancha.
const POS_META = {
    GK:  { label: 'Portero',            group: 'GK'  },
    CB:  { label: 'Defensa central',    group: 'DEF' },
    LB:  { label: 'Lateral izquierdo',  group: 'DEF' },
    RB:  { label: 'Lateral derecho',    group: 'DEF' },
    CDM: { label: 'Mediocentro def.',   group: 'MID' },
    CM:  { label: 'Mediocampista',      group: 'MID' },
    CAM: { label: 'Mediapunta',         group: 'MID' },
    LW:  { label: 'Extremo izquierdo',  group: 'FWD' },
    RW:  { label: 'Extremo derecho',    group: 'FWD' },
    ST:  { label: 'Delantero',          group: 'FWD' }
};
function posGroup(char) { return (POS_META[char.pos] || POS_META.CM).group; }

// Base de datos (cada jugador: nat = nacionalidad, pos = posición principal)
const characterDB = {
    noa: {
        id: 'noa', name: 'Noel Noa', short: 'NOA', num: 9, isGK: false,
        nat: 'GER', pos: 'ST',
        skin: 'light', hair: '#fbfba0', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher', 'sniper'],
        vel: 94, ace: 99, fon: 92, pot: 94, con: 96, pas: 94, dis: 99, ent: 90, grl: 98
    },
    prince: {
        id: 'prince', name: 'Chris Prince', short: 'PRI', num: 9, isGK: false,
        nat: 'ENG', pos: 'ST',
        skin: 'light', hair: '#facc15', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher'],
        vel: 97, ace: 95, fon: 99, pot: 99, con: 90, pas: 88, dis: 96, ent: 88, grl: 98
    },
    snuffy: {
        id: 'snuffy', name: 'Marc Snuffy', short: 'SNU', num: 10, isGK: false,
        nat: 'ITA', pos: 'CAM',
        skin: 'tan', hair: '#57534e', hairSecondary: '#eeefce', hairStyle: 'gradient',
        traits: ['genius', 'anchor'],
        vel: 88, ace: 88, fon: 94, pot: 94, con: 97, pas: 99, dis: 96, ent: 98, grl: 98
    },
    lavinho: {
        id: 'lavinho', name: 'Lavinho', short: 'LAV', num: 11, isGK: false,
        nat: 'BRA', pos: 'LW',
        skin: 'tan', hair: '#1e293b', hairSecondary: '#facc15', hairStyle: 'gradient',
        traits: ['trickster', 'maestro'],
        vel: 92, ace: 94, fon: 92, pot: 88, con: 99, pas: 95, dis: 95, ent: 70, grl: 97
    },
    loki: {
        id: 'loki', name: 'Julian Loki', short: 'LOK', num: 10, isGK: false,
        nat: 'FRA', pos: 'RW',
        skin: 'dark', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['winger', 'anti_dribble'],
        vel: 99, ace: 99, fon: 94, pot: 92, con: 95, pas: 88, dis: 94, ent: 68, grl: 96
    },
    sae: {
        id: 'sae', name: 'Sae Itoshi', short: 'SAE', num: 10, isGK: false,
        nat: 'JPN', pos: 'CAM',
        skin: 'light', hair: '#b60b69', hairSecondary: '#e11d48', hairStyle: 'gradient',
        traits: ['genius', 'maestro'],
        vel: 88, ace: 88, fon: 90, pot: 88, con: 95, pas: 99, dis: 94, ent: 70, grl: 95
    },
    hugo: {
        id: 'hugo', name: 'Vivian Hugo', short: 'HUG', num: 9, isGK: false,
        nat: 'FRA', pos: 'CM',
        skin: 'light', hair: '#59071e', hairSecondary: '#9f1239', hairStyle: 'gradient',
        traits: ['genius', 'anchor', 'anti_dribble'],
        vel: 84, ace: 84, fon: 94, pot: 88, con: 92, pas: 98, dis: 82, ent: 96, grl: 95
    },
    lorenzo: {
        id: 'lorenzo', name: 'Don Lorenzo', short: 'LOR', num: 2, isGK: false,
        nat: 'ITA', pos: 'CB',
        skin: 'light', hair: '#111827', hairSecondary: '#e2e8f0', hairStyle: 'gradient',
        traits: ['anchor', 'anti_dribble'],
        vel: 88, ace: 90, fon: 92, pot: 86, con: 97, pas: 82, dis: 62, ent: 99, grl: 95
    },
    luna: {
        id: 'luna', name: 'Leonardo Luna', short: 'LUN', num: 7, isGK: false,
        nat: 'ESP', pos: 'LW',
        skin: 'light', hair: '#f8fafc', hairSecondary: '#bae6fd', hairStyle: 'gradient',
        traits: ['maestro'],
        vel: 94, ace: 95, fon: 90, pot: 88, con: 98, pas: 90, dis: 92, ent: 70, grl: 95
    },
    cavasoz: {
        id: 'cavasoz', name: 'Pablo Cavasoz', short: 'CAV', num: 10, isGK: false,
        nat: 'ARG', pos: 'CAM',
        skin: 'light', hair: '#fef08a', hairSecondary: '#f472b6', hairStyle: 'gradient',
        traits: ['maestro'],
        vel: 84, ace: 86, fon: 88, pot: 80, con: 94, pas: 98, dis: 96, ent: 76, grl: 95
    },
    blake: {
        id: 'blake', name: 'Adam Blake', short: 'BLA', num: 9, isGK: false,
        nat: 'ENG', pos: 'ST',
        skin: 'light', hair: '#d97706', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher', 'header_specialist'],
        vel: 88, ace: 86, fon: 94, pot: 98, con: 82, pas: 80, dis: 92, ent: 80, grl: 95
    },
    silva: {
        id: 'silva', name: 'Dada Silva', short: 'SIL', num: 9, isGK: false,
        nat: 'BRA', pos: 'ST',
        skin: 'dark', hair: '#10171e', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher'],
        vel: 84, ace: 86, fon: 92, pot: 99, con: 78, pas: 70, dis: 92, ent: 80, grl: 94
    },
    aiku: {
        id: 'aiku', name: 'Oliver Aiku', short: 'AIK', num: 2, isGK: false,
        nat: 'JPN', pos: 'CB',
        skin: 'tan', hair: '#111827', hairSecondary: '#16a34a', hairStyle: 'gradient',
        traits: ['genius', 'anchor', 'man_marker'],
        vel: 80, ace: 80, fon: 90, pot: 94, con: 76, pas: 84, dis: 58, ent: 97, grl: 90
    },
    rin: {
        id: 'rin', name: 'Rin Itoshi', short: 'RIN', num: 10, isGK: false,
        nat: 'JPN', pos: 'CAM',
        skin: 'light', hair: '#0c3638', hairSecondary: '#115e59', hairStyle: 'gradient',
        traits: ['genius', 'sniper', 'trivela'],
        vel: 88, ace: 88, fon: 85, pot: 84, con: 90, pas: 92, dis: 95, ent: 55, grl: 88
    },
    kaiser: {
        id: 'kaiser', name: 'Michael Kaiser', short: 'KAI', num: 10, isGK: false,
        nat: 'GER', pos: 'ST',
        skin: 'light', hair: '#fde047', hairSecondary: '#2563eb', hairStyle: 'gradient',
        traits: ['genius', 'sniper', 'acrobatic'],
        vel: 84, ace: 86, fon: 82, pot: 86, con: 88, pas: 80, dis: 95, ent: 45, grl: 88
    },
    shidou: {
        id: 'shidou', name: 'Ryusei Shidou', short: 'SHI', num: 13, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'tan', hair: '#ebf3b2', hairSecondary: '#ec4899', hairStyle: 'gradient',
        traits: ['trickster', 'poacher', 'acrobatic'],
        vel: 86, ace: 90, fon: 86, pot: 92, con: 90, pas: 62, dis: 93, ent: 62, grl: 87
    },
    barou: {
        id: 'barou', name: 'Shoei Barou', short: 'BAR', num: 13, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'tan', hair: '#111827', hairSecondary: '#dc090d', hairStyle: 'layered',
        traits: ['trickster', 'poacher', 'sniper'],
        vel: 85, ace: 83, fon: 86, pot: 94, con: 76, pas: 40, dis: 94, ent: 50, grl: 85
    },
    charles: {
        id: 'charles', name: 'Charles Chevalier', short: 'CHA', num: 6, isGK: false,
        nat: 'FRA', pos: 'CM',
        skin: 'light', hair: '#fde047', hairSecondary: null, hairStyle: 'solid',
        traits: ['genius', 'trickster'],
        vel: 80, ace: 82, fon: 82, pot: 62, con: 84, pas: 92, dis: 74, ent: 52, grl: 85
    },
    ness: {
        id: 'ness', name: 'Alexis Ness', short: 'NES', num: 8, isGK: false,
        nat: 'GER', pos: 'CAM',
        skin: 'light', hair: '#330361', hairSecondary: '#a855f7', hairStyle: 'gradient',
        traits: ['maestro'],
        vel: 78, ace: 82, fon: 86, pot: 68, con: 88, pas: 90, dis: 66, ent: 62, grl: 85
    },
    nagi: {
        id: 'nagi', name: 'Seishiro Nagi', short: 'NAG', num: 7, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#f8fafc', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher', 'acrobatic', 'fintero'],
        vel: 78, ace: 80, fon: 66, pot: 74, con: 92, pas: 80, dis: 86, ent: 30, grl: 84
    },
    bachira: {
        id: 'bachira', name: 'Meguru Bachira', short: 'BAC', num: 8, isGK: false,
        nat: 'JPN', pos: 'LW',
        skin: 'light', hair: '#111827', hairSecondary: '#facc15', hairStyle: 'layered',
        traits: ['trickster'],
        dribbleCdMult: 0.7,   // recarga de regate 30% menor
        vel: 83, ace: 93, fon: 80, pot: 60, con: 94, pas: 90, dis: 90, ent: 35, grl: 84
    },
    isagi: {
        id: 'isagi', name: 'Yoichi Isagi', short: 'ISA', num: 11, isGK: false,
        nat: 'JPN', pos: 'CAM',
        skin: 'light', hair: '#07225d', hairSecondary: '#1e3a8a', hairStyle: 'gradient',
        traits: ['genius', 'ghost'],
        vel: 76, ace: 78, fon: 82, pot: 68, con: 70, pas: 80, dis: 84, ent: 55, grl: 83
    },
    kunigami: {
        id: 'kunigami', name: 'Rensuke Kunigami', short: 'KUN', num: 50, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'tan', hair: '#ea580c', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher', 'header_specialist', 'sniper'],
        vel: 76, ace: 79, fon: 88, pot: 96, con: 70, pas: 80, dis: 92, ent: 70, grl: 85
    },
    chigiri: {
        id: 'chigiri', name: 'Hyoma Chigiri', short: 'CHI', num: 4, isGK: false,
        nat: 'JPN', pos: 'RW',
        skin: 'light', hair: '#e11d5b', hairSecondary: null, hairStyle: 'solid',
        traits: ['winger'],
        vel: 95, ace: 90, fon: 72, pot: 62, con: 80, pas: 72, dis: 76, ent: 40, grl: 79
    },
    raichi: {
        id: 'raichi', name: 'Jingo Raichi', short: 'RAI', num: 22, isGK: false,
        nat: 'JPN', pos: 'CDM',
        skin: 'light', hair: '#facc15', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'man_marker'],
        vel: 78, ace: 76, fon: 95, pot: 92, con: 70, pas: 60, dis: 80, ent: 75, grl: 79
    },
    karasu: {
        id: 'karasu', name: 'Tabito Karasu', short: 'KAR', num: 6, isGK: false,
        nat: 'JPN', pos: 'CM',
        skin: 'light', hair: '#111827', hairSecondary: '#552e81', hairStyle: 'gradient',
        traits: ['genius', 'fintero'],
        vel: 70, ace: 70, fon: 80, pot: 78, con: 80, pas: 86, dis: 68, ent: 76, grl: 78
    },
    tokimitsu: {
        id: 'tokimitsu', name: 'Aoshi Tokimitsu', short: 'TOK', num: 20, isGK: false,
        nat: 'JPN', pos: 'CDM',
        skin: 'light', hair: '#57534e', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'insecure'],
        vel: 70, ace: 73, fon: 96, pot: 94, con: 62, pas: 67, dis: 70, ent: 70, grl: 78
    },
    yukimiya: {
        id: 'yukimiya', name: 'Kenyu Yukimiya', short: 'YUK', num: 15, isGK: false,
        nat: 'JPN', pos: 'LW',
        skin: 'light', hair: '#451a03', hairSecondary: null, hairStyle: 'solid',
        traits: ['winger'],
        vel: 90, ace: 90, fon: 82, pot: 70, con: 90, pas: 80, dis: 88, ent: 48, grl: 84
    },
    otoya: {
        id: 'otoya', name: 'Eita Otoya', short: 'OTO', num: 9, isGK: false,
        nat: 'JPN', pos: 'RW',
        skin: 'light', hair: '#f8fafc', hairSecondary: '#16a34a', hairStyle: 'layered',
        traits: ['winger', 'ghost'],
        vel: 84, ace: 87, fon: 88, pot: 66, con: 74, pas: 72, dis: 72, ent: 50, grl: 76
    },
    zantetsu: {
        id: 'zantetsu', name: 'Zantetsu Tsurugi', short: 'ZAN', num: 19, isGK: false,
        nat: 'JPN', pos: 'RW',
        skin: 'light', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['winger'],
        vel: 88, ace: 98, fon: 80, pot: 82, con: 70, pas: 58, dis: 74, ent: 55, grl: 76
    },
    reo: {
        id: 'reo', name: 'Reo Mikage', short: 'REO', num: 14, isGK: false,
        nat: 'JPN', pos: 'CM',
        skin: 'light', hair: '#7e22ce', hairSecondary: null, hairStyle: 'solid',
        traits: ['copycat'],
        vel: 72, ace: 72, fon: 80, pot: 68, con: 78, pas: 84, dis: 70, ent: 62, grl: 75
    },
    aryu: {
        id: 'aryu', name: 'Jyubei Aryu', short: 'ARY', num: 3, isGK: false,
        nat: 'JPN', pos: 'CB',
        skin: 'light', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'header_specialist'],
        vel: 82, ace: 80, fon: 76, pot: 78, con: 66, pas: 60, dis: 80, ent: 58, grl: 74
    },
    gaga_fw: {
        id: 'gaga_fw', name: 'Gin Gagamaru (DC)', short: 'GAG', num: 12, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'tan', hair: '#111827', hairSecondary: '#f1f5f9', hairStyle: 'gradient',
        traits: ['maestro', 'poacher'],
        vel: 78, ace: 72, fon: 84, pot: 88, con: 62, pas: 55, dis: 78, ent: 55, grl: 74
    },
    hiori: {
        id: 'hiori', name: 'Yo Hiori', short: 'HIO', num: 16, isGK: false,
        nat: 'JPN', pos: 'CAM',
        skin: 'light', hair: '#38bdf8', hairSecondary: '#bae6fd', hairStyle: 'gradient',
        traits: ['genius'],
        vel: 76, ace: 76, fon: 76, pot: 64, con: 74, pas: 89, dis: 89, ent: 50, grl: 72
    },
    nanase: {
        id: 'nanase', name: 'Nijiro Nanase', short: 'NAN', num: 17, isGK: false,
        nat: 'JPN', pos: 'CM',
        skin: 'light', hair: '#1e293b', hairSecondary: null, hairStyle: 'solid',
        traits: ['maestro', 'ghost'],
        vel: 78, ace: 76, fon: 88, pot: 74, con: 75, pas: 80, dis: 72, ent: 52, grl: 71
    },
    niko: {
        id: 'niko', name: 'Ikki Niko', short: 'NIK', num: 25, isGK: false,
        nat: 'JPN', pos: 'CB',
        skin: 'light', hair: '#1e293b', hairSecondary: '#032c6e', hairStyle: 'gradient',
        traits: ['anchor', 'genius', 'man_marker'],
        vel: 64, ace: 62, fon: 78, pot: 84, con: 58, pas: 69, dis: 62, ent: 74, grl: 71
    },
    teddy: {
        // Inglaterra / New Gen XI. Súper regateador: aceleración, control y disparo a tope;
        // sacrifica potencia y entrada (velocidad y pase se mantienen altos).
        id: 'teddy', name: 'Teddy Knight', short: 'TED', num: 11, isGK: false,
        nat: 'ENG', pos: 'LW',
        skin: 'light', hair: '#baeae3', hairSecondary: '#5eead4', hairStyle: 'gradient',
        traits: ['trickster', 'maestro'],
        vel: 92, ace: 99, fon: 88, pot: 72, con: 99, pas: 89, dis: 98, ent: 56, grl: 95
    },
    lockhart: {
        // Inglaterra. Un punto debajo de los New Gen; potencia, disparo y pase.
        id: 'lockhart', name: 'Lockhart', short: 'LOC', num: 9, isGK: false,
        nat: 'ENG', pos: 'ST',
        skin: 'light', hair: '#a16207', hairSecondary: null, hairStyle: 'solid',
        traits: ['poacher'],
        vel: 84, ace: 84, fon: 90, pot: 99, con: 86, pas: 94, dis: 97, ent: 76, grl: 94
    },
    nio: {
        // "Doberman" de Japón U-20 (#3), stopper de Manshine City. Más potencia que Aiku, menos entrada.
        id: 'nio', name: 'Kazuma Nio', short: 'NIO', num: 3, isGK: false,
        nat: 'JPN', pos: 'CB',
        skin: 'light', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'man_marker'],
        vel: 78, ace: 76, fon: 86, pot: 96, con: 64, pas: 66, dis: 52, ent: 91, grl: 85
    },
    sendo: {
        // Japón U-20 (#11) / Ubers. Segundo delantero de mucho trabajo: pareja, buena resistencia, ayuda atrás.
        id: 'sendo', name: 'Shuto Sendo', short: 'SEN', num: 11, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#fda4af', hairSecondary: null, hairStyle: 'layered',
        traits: [],
        vel: 82, ace: 82, fon: 90, pot: 78, con: 84, pas: 80, dis: 84, ent: 76, grl: 83
    },
    onazi: {
        // Delantero centro de Nigeria U-20 (rival del Mundial Sub-20). Dorsal 9 confirmado por bluelock.guide; los stats son PROPUESTA.
        // Habilidades según la wiki: agilidad (controles y tiros en el aire), remate en el aire, movilidad ilimitada, Predator Eye. Media ≈ un punto bajo Shidou/Rin; muy buen físico y disparo.
        id: 'onazi', name: 'Innocent Onazi', short: 'ONA', num: 9, isGK: false,
        nat: 'NGA', pos: 'ST',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['acrobatic'],
        vel: 86, ace: 89, fon: 88, pot: 91, con: 85, pas: 66, dis: 90, ent: 58, grl: 87
    },
    // ===================== NIGERIA U-20 (plantel real; stats propuestos: muy físicos, poco técnicos) =====================
    agbim: {
        // Portero #1. Reflejos y salto, poca distribución.
        id: 'agbim', name: 'Agbim', short: 'AGB', num: 1, isGK: true,
        nat: 'NGA', pos: 'GK',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 66, ace: 64, fon: 72, pot: 90, con: 56, pas: 52, dis: 40, ent: 60, grl: 78
    },
    ezekiel: {
        // Mediocentro defensivo #4. Recuperador de mucho pulmón.
        id: 'ezekiel', name: 'Ezekiel', short: 'EZE', num: 4, isGK: false,
        nat: 'NGA', pos: 'CDM',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['man_marker', 'insecure'],
        vel: 82, ace: 80, fon: 94, pot: 90, con: 56, pas: 58, dis: 50, ent: 90, grl: 80
    },
    kaita: {
        // Lateral izquierdo #5. Velocidad y resistencia.
        id: 'kaita', name: 'Kaita', short: 'KAI', num: 5, isGK: false,
        nat: 'NGA', pos: 'LB',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 90, ace: 86, fon: 92, pot: 88, con: 54, pas: 56, dis: 46, ent: 82, grl: 78
    },
    ekpo: {
        // Central #6. Fuerza y salto, poca técnica.
        id: 'ekpo', name: 'Ekpo', short: 'EKP', num: 6, isGK: false,
        nat: 'NGA', pos: 'CB',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 80, ace: 76, fon: 90, pot: 95, con: 50, pas: 48, dis: 46, ent: 88, grl: 80
    },
    sadiq: {
        // Mediocentro defensivo #7. Llega de área a área, pase simple.
        id: 'sadiq', name: 'Sadiq', short: 'SAD', num: 7, isGK: false,
        nat: 'NGA', pos: 'CDM',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 84, ace: 82, fon: 96, pot: 86, con: 60, pas: 62, dis: 58, ent: 78, grl: 78
    },
    oboabona: {
        // Central #8, hermano de crianza de Onazi. Fuerte presencia defensiva, bloqueo de centros y despejes bajo presión.
        id: 'oboabona', name: 'Oboabona', short: 'OBO', num: 8, isGK: false,
        nat: 'NGA', pos: 'CB',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'insecure'],
        vel: 82, ace: 78, fon: 92, pot: 94, con: 52, pas: 50, dis: 44, ent: 90, grl: 80
    },
    kuso: {
        // Capitán (19 años), mediapunta ZURDO #10: creación de juego, pases calculados, centros y regate corto. Trenzas pálidas, lentes y guantes negros. grl 80.
        id: 'kuso', name: 'Godwin Kuso', short: 'KUS', num: 10, isGK: false,
        nat: 'NGA', pos: 'CAM',
        skin: 'dark', hair: '#e8dcc0', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 84, ace: 86, fon: 88, pot: 86, con: 66, pas: 64, dis: 70, ent: 60, grl: 85
    },
    bello: {
        // Mediocampista derecho #11. Velocidad por banda, mal último pase.
        id: 'bello', name: 'Bello', short: 'BEL', num: 11, isGK: false,
        nat: 'NGA', pos: 'RW',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 90, ace: 88, fon: 90, pot: 84, con: 60, pas: 54, dis: 64, ent: 52, grl: 78
    },
    momodu: {
        // Lateral derecho #14. Velocidad y resistencia.
        id: 'momodu', name: 'Momodu', short: 'MOM', num: 14, isGK: false,
        nat: 'NGA', pos: 'RB',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 90, ace: 85, fon: 93, pot: 87, con: 54, pas: 56, dis: 46, ent: 82, grl: 78
    },
    umaru: {
        // Mediocampista izquierdo #16. Velocidad por banda, mal último pase.
        id: 'umaru', name: 'Umaru', short: 'UMA', num: 16, isGK: false,
        nat: 'NGA', pos: 'LW',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['insecure'],
        vel: 92, ace: 90, fon: 88, pot: 84, con: 62, pas: 54, dis: 66, ent: 50, grl: 78
    },
    // ===================== FRANCIA U-20 (plantel del manga; stats propuestos) =====================
    renoir: {
        // Portero #1, trenzas pegadas al cuero cabelludo.
        id: 'renoir', name: 'Renoir', short: 'REN', num: 1, isGK: true,
        nat: 'FRA', pos: 'GK',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 70, ace: 78, fon: 80, pot: 88, con: 70, pas: 70, dis: 45, ent: 65, grl: 88
    },
    hermes: {
        // Central #2, pelo claro y ondulado.
        id: 'hermes', name: 'Hermés', short: 'HER', num: 2, isGK: false,
        nat: 'FRA', pos: 'CB',
        skin: 'light', hair: '#f3eedd', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor'],
        vel: 84, ace: 82, fon: 86, pot: 80, con: 82, pas: 80, dis: 55, ent: 90, grl: 86
    },
    gabin: {
        // Central #3 (Gabon/Gabin), cinta blanca.
        id: 'gabin', name: 'Gabin', short: 'GAB', num: 3, isGK: false,
        nat: 'FRA', pos: 'CB',
        skin: 'tan', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor'],
        vel: 82, ace: 82, fon: 88, pot: 84, con: 76, pas: 74, dis: 55, ent: 88, grl: 84
    },
    delon: {
        // Lateral izquierdo #4 (cabeza cubierta).
        id: 'delon', name: 'Delon', short: 'DEL', num: 4, isGK: false,
        nat: 'FRA', pos: 'LB',
        skin: 'light', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 88, ace: 86, fon: 90, pot: 72, con: 76, pas: 74, dis: 58, ent: 84, grl: 80
    },
    bats: {
        // Mediocampista #5, chongo arriba.
        id: 'bats', name: 'Bats', short: 'BAT', num: 5, isGK: false,
        nat: 'FRA', pos: 'CM',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 84, ace: 84, fon: 90, pot: 74, con: 82, pas: 84, dis: 70, ent: 80, grl: 82
    },
    camus: {
        // Neutralizó a Bachira: marcaje y antirregate; cada vez que lo regateaban aceleraba y volvía a ponerse enfrente.
        id: 'camus', name: 'Camus', short: 'CAM', num: 7, isGK: false,
        nat: 'FRA', pos: 'LW',
        skin: 'light', hair: '#f1f5f9', hairSecondary: null, hairStyle: 'solid',
        traits: ['man_marker', 'anti_dribble'],
        vel: 90, ace: 92, fon: 90, pot: 70, con: 82, pas: 72, dis: 62, ent: 90, grl: 87
    },
    leyden: {
        // Detuvo a Chigiri con pura fuerza sin dejarlo correr; algo veloz y con mucha stamina. Trenzas largas.
        id: 'leyden', name: 'Leyden', short: 'LEY', num: 8, isGK: false,
        nat: 'FRA', pos: 'RW',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor'],
        vel: 92, ace: 88, fon: 98, pot: 90, con: 72, pas: 68, dis: 74, ent: 92, grl: 88
    },
    chapa: {
        // Lateral derecho #15, melena blanca esponjosa.
        id: 'chapa', name: 'Chapa', short: 'CHP', num: 15, isGK: false,
        nat: 'FRA', pos: 'RB',
        skin: 'tan', hair: '#f1f5f9', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 86, ace: 84, fon: 88, pot: 74, con: 74, pas: 72, dis: 56, ent: 84, grl: 80
    },
    npc: {
        // Comodín balanceado (media cercana a la mediana del plantel). Pensado como MC,
        // pero rinde parejo en cualquier puesto; sirve para cubrir huecos de equipos incompletos.
        id: 'npc', name: 'NPC', short: 'NPC', num: 0, isGK: false, isNpc: true,
        nat: 'JPN', pos: 'CM',
        skin: 'light', hair: '#6b7280', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 80, ace: 80, fon: 82, pot: 80, con: 82, pas: 84, dis: 78, ent: 80, grl: 82
    },
    gaga_gk: {
        id: 'gaga_gk', name: 'Gin Gagamaru', short: 'GAG', num: 1, isGK: true,
        nat: 'JPN', pos: 'GK',
        skin: 'tan', hair: '#111827', hairSecondary: '#f1f5f9', hairStyle: 'layered',
        traits: [],
        vel: 60, ace: 60, fon: 60, pot: 80, con: 62, pas: 62, dis: 50, ent: 55, grl: 76
    },
    bl_man: {
        id: 'bl_man', name: 'Blue Lock Man', short: 'BLM', num: 0, isGK: true, isBlueLockMan: true,
        nat: 'JPN', pos: 'GK',
        skin: 'light', hair: '#1d4ed8', hairSecondary: null, hairStyle: 'solid',
        traits: [],
        vel: 62, ace: 62, fon: 75, pot: 82, con: 60, pas: 60, dis: 50, ent: 60, grl: 78
    },
        // ===================== JAPÓN U-20 =====================
    neru: {
        // Lateral derecho (#4). Defensor puro: velocidad y reacción para cerrar al extremo; casi no sube.
        // Sufre contra 2 atacantes a la vez. Ideal para marcar a Chigiri o Zantetsu.
        id: 'neru', name: 'Teppei Neru', short: 'NER', num: 4, isGK: false,
        nat: 'JPN', pos: 'RB',
        skin: 'light', hair: '#d1d5db', hairSecondary: null, hairStyle: 'layered',   // gris claro (anime)
        traits: ['anchor', 'anti_dribble'],
        vel: 92, ace: 94, fon: 84, pot: 70, con: 70, pas: 66, dis: 55, ent: 86, grl: 82
    },
    darai: {
        // Lateral izquierdo (#5 U-20, #16 FC Barcha). Anticipa la carrera del rival y llega primero.
        // Parte del "Cuarteto Muralla de Hierro". Contuvo a Otoya y a Barou.
        id: 'darai', name: 'Miroku Darai', short: 'DAR', num: 5, isGK: false,
        nat: 'JPN', pos: 'LB',
        skin: 'dark', hair: '#111827', hairSecondary: null, hairStyle: 'solid',
        traits: ['anchor', 'genius', 'man_marker'],
        vel: 82, ace: 82, fon: 86, pot: 76, con: 72, pas: 74, dis: 56, ent: 89, grl: 83
    },
    kitsunezato: {
        // Delantero del U-20, cara de zorro. Hace dupla con Kento Cho.
        id: 'kitsunezato', name: 'Teru Kitsunezato', short: 'KIT', num: 9, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#fcd34d', hairSecondary: null, hairStyle: 'layered',          // pelo aprox.
        traits: ['poacher'],
        vel: 84, ace: 85, fon: 80, pot: 80, con: 82, pas: 74, dis: 84, ent: 50, grl: 80
    },
    cho: {
        // Delantero del U-20. Dupla con Kitsunezato.
        id: 'cho', name: 'Kento Cho', short: 'CHO', num: 18, isGK: false,                  // dorsal sin confirmar
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#1f2937', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: ['poacher'],
        vel: 80, ace: 80, fon: 82, pot: 86, con: 78, pas: 72, dis: 83, ent: 55, grl: 79
    },
    wakatsuki: {
        // Mediocentro defensivo del U-20, de cara adormilada. Equilibra y distribuye.
        id: 'wakatsuki', name: 'Itsuki Wakatsuki', short: 'WAK', num: 6, isGK: false,
        nat: 'JPN', pos: 'CDM',
        skin: 'light', hair: '#78716c', hairSecondary: null, hairStyle: 'layered',         // pelo aprox.
        traits: ['maestro'],
        vel: 74, ace: 74, fon: 88, pot: 78, con: 82, pas: 84, dis: 66, ent: 80, grl: 80
    },
    hayate: {
        // Mediocentro defensivo del U-20. Recuperador.
        id: 'hayate', name: 'Haru Hayate', short: 'HAY', num: 7, isGK: false,
        nat: 'JPN', pos: 'CDM',
        skin: 'light', hair: '#0f172a', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: ['anchor'],
        vel: 78, ace: 76, fon: 90, pot: 80, con: 76, pas: 78, dis: 60, ent: 84, grl: 80
    },
    fukaku: {
        // Portero titular del U-20.
        id: 'fukaku', name: 'Gen Fukaku', short: 'FUK', num: 1, isGK: true,
        nat: 'JPN', pos: 'GK',
        skin: 'light', hair: '#27272a', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: [],
        vel: 62, ace: 64, fon: 62, pot: 82, con: 66, pas: 64, dis: 50, ent: 56, grl: 79
    },

    // ===================== BASTARD MÜNCHEN =====================
    grim: {
        // Atacante / extremo izquierdo (#5). Físico, centros y regate "tanque" (protege el balón con el cuerpo).
        id: 'grim', name: 'Benedict Grim', short: 'GRI', num: 5, isGK: false,
        nat: 'GER', pos: 'LW',
        skin: 'light', hair: '#e5e7eb', hairSecondary: '#111827', hairStyle: 'gradient',  // claro, oscuro hacia la coronilla
        traits: ['winger'],
        vel: 80, ace: 78, fon: 86, pot: 92, con: 80, pas: 82, dis: 78, ent: 70, grl: 84
    },
    kurona: {
        // Blue Lock / Bastard München. Socio de Isagi en paredes y apoyos rápidos.
        id: 'kurona', name: 'Ranze Kurona', short: 'KRN', num: 96, isGK: false,
        nat: 'JPN', pos: 'CM',
        skin: 'light', hair: '#9f1239', hairSecondary: null, hairStyle: 'layered',         // pelo aprox.
        traits: ['genius'],
        vel: 86, ace: 92, fon: 62, pot: 72, con: 84, pas: 86, dis: 74, ent: 72, grl: 82
    },
    mensah: {
        // Regular de Bastard München. Posición y dorsal sin confirmar: central de liga europea (propuesta).
        id: 'mensah', name: 'Mensah', short: 'MEN', num: 4, isGK: false,
        nat: 'GER', pos: 'CB',
        skin: 'dark', hair: '#0a0a0a', hairSecondary: null, hairStyle: 'solid',            // pelo aprox.
        traits: ['anchor'],
        vel: 82, ace: 78, fon: 86, pot: 90, con: 66, pas: 68, dis: 54, ent: 86, grl: 82
    },
    birkenstock: {
        // Regular de Bastard München. Posición y dorsal sin confirmar: central (propuesta).
        id: 'birkenstock', name: 'Birkenstock', short: 'BIR', num: 3, isGK: false,
        nat: 'GER', pos: 'CB',
        skin: 'light', hair: '#a16207', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: ['anchor'],
        vel: 74, ace: 72, fon: 86, pot: 90, con: 66, pas: 70, dis: 52, ent: 87, grl: 82
    },
    bachman: {
        // Portero de Bastard München.
        id: 'bachman', name: 'Bachman', short: 'BCM', num: 1, isGK: true,
        nat: 'GER', pos: 'GK',
        skin: 'light', hair: '#d4a373', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: [],
        vel: 62, ace: 62, fon: 64, pot: 84, con: 66, pas: 66, dis: 50, ent: 56, grl: 81
    },

    // ===================== BLUE LOCK (ELIMINADOS) =====================
    igarashi: {
        // Reserva; destaca por su perseverancia (y sus faltas). Eliminado por no entrar al top 23.
        id: 'igarashi', name: 'Gurimu Igarashi', short: 'IGA', num: 21, isGK: false,
        nat: 'JPN', pos: 'CDM',
        skin: 'light', hair: '#3f3f46', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: ['trickster', 'insecure'],
        vel: 70, ace: 70, fon: 92, pot: 66, con: 62, pas: 60, dis: 64, ent: 74, grl: 68
    },
    imamura: {
        // Velocidad y técnica. Eliminado en la segunda selección.
        id: 'imamura', name: 'Yudai Imamura', short: 'IMA', num: 7, isGK: false,
        nat: 'JPN', pos: 'RW',
        skin: 'light', hair: '#ea580c', hairSecondary: null, hairStyle: 'layered',         // pelo aprox.
        traits: ['winger'],
        vel: 86, ace: 84, fon: 74, pot: 62, con: 76, pas: 68, dis: 70, ent: 58, grl: 74
    },
    naruhaya: {
        // Pies rápidos en el área. Eliminado en la segunda selección.
        id: 'naruhaya', name: 'Asahi Naruhaya', short: 'NAR', num: 13, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#292524', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: ['poacher'],
        vel: 80, ace: 86, fon: 72, pot: 60, con: 78, pas: 64, dis: 76, ent: 52, grl: 74
    },
    kira: {
        // El mejor de Team Z al inicio. Eliminado muy pronto.
        id: 'kira', name: 'Ryosuke Kira', short: 'KIR', num: 10, isGK: false,
        nat: 'JPN', pos: 'ST',
        skin: 'light', hair: '#d6b67a', hairSecondary: null, hairStyle: 'layered',         // pelo aprox.
        traits: ['poacher'],
        vel: 78, ace: 76, fon: 74, pot: 72, con: 76, pas: 72, dis: 90, ent: 56, grl: 72
    },
    iemon: {
        // Portero de Team Z. Eliminado en la segunda selección.
        id: 'iemon', name: 'Okuhito Iemon', short: 'IEM', num: 1, isGK: true,
        nat: 'JPN', pos: 'GK',
        skin: 'light', hair: '#1c1917', hairSecondary: null, hairStyle: 'solid',           // pelo aprox.
        traits: [],
        vel: 58, ace: 58, fon: 58, pot: 74, con: 58, pas: 56, dis: 48, ent: 52, grl: 66
    },
};
