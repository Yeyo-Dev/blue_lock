// plantillas-clubes.js — Jugadores de los clubes (Neo Egoist League) y equipos que NO tenían ficha.
// Fuente de nombres/dorsales/posiciones: bluelockarchive.com + documento "Equipos y plantillas de Blue Lock".
// Los STATS son propuestos (plantilla por posición + nivel del club); edita SQUAD_DEFS para afinarlos.
// Se carga justo después de jugadores-datos.js (antes de piernas y armas).
const SQUAD_ARCHETYPE = {   // vel ace fon pot con pas dis ent
    GK:  [68, 66, 72, 84, 60, 62, 40, 60],
    CB:  [74, 72, 80, 82, 66, 66, 48, 82],
    LB:  [82, 80, 84, 72, 70, 70, 52, 74],
    RB:  [82, 80, 84, 72, 70, 70, 52, 74],
    CDM: [76, 74, 84, 76, 72, 74, 56, 82],
    CM:  [78, 76, 82, 74, 76, 78, 64, 72],
    CAM: [80, 80, 76, 68, 82, 82, 74, 54],
    LW:  [86, 86, 78, 66, 80, 72, 72, 52],
    RW:  [86, 86, 78, 66, 80, 72, 72, 52],
    ST:  [80, 80, 76, 76, 74, 64, 82, 46]
};
const SQUAD_CLUB_LEVEL = { GER: 4, FRA: 3, ITA: 2, ESP: 2, ENG: 1, JPN: 1 };
const SQUAD_SKINS = ['light', 'tan', 'dark'];
const SQUAD_HAIRS = ['#111827', '#3b2a1a', '#7c5a2b', '#d4b36a', '#6b7280', '#8b3a2a'];

// [id, nombre, short, dorsal, posición, nación, skin|null, notas]
const SQUAD_DEFS = [
    // Bastard München
    ['ndiaye',   'Ndiaye',    'NDI',  4, 'CB',  'GER', 'dark', 'Bastard München (posición no confirmada)'],
    ['ali',      'Ali',       'ALI',  7, 'CM',  'GER', 'tan',  'Bastard München (posición no confirmada)'],
    ['gesner',   'Erik Gesner', 'GES', 13, 'CAM', 'GER', null, 'Bastard München; armas: regate, pase, control, recepción'],
    ['schneider','Igor Schneider', 'SCH', 20, 'CM', 'GER', null, 'Bastard München (posición no confirmada)'],
    ['sachs',    'Theo Sachs', 'SAC', 14, 'CB',  'GER', null, 'Bastard München (sin dorsal confirmado)'],
    ['kiyora',   'Jin Kiyora', 'KIY', 69, 'LW', 'GER', null, 'Blue Lock en Bastard; armas: físico, regate, flow state'],
    // Paris X Gen
    ['michelin', 'Michelin',  'MIC',  4, 'CB',  'FRA', null, 'PXG, defensa central'],
    ['debussy',  'Debussy',   'DEB',  17, 'RW',  'FRA', null, 'PXG, extremo derecho'],
    ['poussin',  'Poussin',   'POU',  18, 'CM',  'FRA', null, 'PXG, mediocentro'],
    ['ohana',    'Ohana',     'OHA',  12, 'CDM', 'FRA', null, 'PXG, mediocentro defensivo'],
    ['domenech', 'Domenech',  'DOM',  19, 'LW',  'FRA', null, 'PXG, extremo izquierdo'],
    ['kuzan',    'Kuzan',     'KUZ',  15, 'CDM', 'FRA', null, 'PXG, mediocentro defensivo'],
    ['cucuron',  'Cucuron',   'CUC',  16, 'CDM', 'FRA', null, 'PXG, mediocentro defensivo'],
    ['cousin',   'Cousin',    'COU',  21, 'CM',  'FRA', null, 'PXG, reserva'],
    // Ubers
    ['canali',   'Canali',    'CAN',  1, 'GK',  'ITA', null, 'Ubers, portero titular'],
    ['abdi',     'Abdi',      'ABD',  4, 'RB',  'ITA', 'tan', 'Ubers, carrilero'],
    ['drago',    'Drago',     'DRA',  5, 'CM',  'ITA', null, 'Ubers, mediocentro'],
    ['rico',     'Rico',      'RIC',  6, 'LB',  'ITA', null, 'Ubers, carrilero; arma: aceleración'],
    ['peron',    'Peron',     'PER',  8, 'CM',  'ITA', null, 'Ubers, mediocentro'],
    // FC Barcha
    ['moro',     'Moro',      'MOR',  1, 'GK',  'ESP', null, 'Barcha, portero'],
    ['ruiz',     'Ruiz',      'RUI',  2, 'RB',  'ESP', null, 'Barcha (banda no confirmada)'],
    ['urzaiz',   'Urzaiz',    'URZ',  3, 'LB',  'ESP', null, 'Barcha (banda no confirmada)'],
    ['so',       'So',        'SO',   5, 'CB',  'ESP', null, 'Barcha, defensa'],
    ['espesso',  'Espesso',   'ESP',  6, 'CDM', 'ESP', null, 'Barcha, mediocentro'],
    ['bos',      'Bos',       'BOS',  7, 'CM',  'ESP', null, 'Barcha, mediocentro'],
    ['lara',     'Ignacio Lara', 'LAR', 9, 'ST', 'ESP', null, 'Barcha, delantero centro'],
    ['picasso',  'Picasso',   'PIC', 10, 'CAM', 'ESP', null, 'Barcha, mediapunta'],
    ['iglesias', 'Bunny Iglesias', 'IGL', 19, 'ST', 'ESP', null, 'Barcha; armas: salto y volea aérea'],
    // Manshine City
    ['mgk',      'Portero Manshine', 'MGK', 1, 'GK', 'ENG', null, 'Manshine (portero titular no confirmado: genérico)'],
    ['damon',    'Damon',     'DAM',  2, 'RB',  'ENG', null, 'Manshine, lateral derecho'],
    ['busby',    'Busby',     'BUS',  3, 'CB',  'ENG', null, 'Manshine, central'],
    ['young',    'Young',     'YOU',  4, 'CB',  'ENG', null, 'Manshine, central'],
    ['driver',   'Driver',    'DRI',  5, 'CM',  'ENG', null, 'Manshine, mediocentro'],
    ['swift',    'Swift',     'SWI',  6, 'CDM', 'ENG', null, 'Manshine, mediocentro derecho/defensivo'],
    ['arthur',   'Arthur',    'ART',  8, 'CM',  'ENG', null, 'Manshine, mediocentro izquierdo'],
    ['agi',      'Agi',       'AGI',  9, 'ST',  'ENG', 'dark', 'Manshine, delantero/extremo; armas: físico, gran alcance, salto'],
    // Inglaterra U-20 (extra: bono a todos los stats, grl fijo, rasgos)
    ['rooke',    'Rooke',     'ROO',  1, 'GK',  'ENG', null,   'Inglaterra U-20, portero titular (reacciones)', { b: 12, grl: 84 }],
    ['goodman',  'Goodman',   'GOO',  3, 'CB',  'ENG', null,   'Inglaterra U-20, central; arma: bloqueo', { b: 8, grl: 82, traits: ['anchor'] }],
    ['niang',    'Niang',     'NIA',  4, 'LB',  'ENG', 'dark', 'Inglaterra U-20, titular; arma: velocidad', { b: 8, grl: 81 }],
    ['childs',   'Childs',    'CHI',  7, 'RB',  'ENG', 'tan',  'Inglaterra U-20, titular; arma: salto vertical', { b: 8, grl: 81 }],
    ['skelton',  'Skelton',   'SKE',  8, 'CM',  'ENG', null,   'Inglaterra U-20, titular; arma: pase', { b: 9, grl: 82 }],
    ['acheampong','Acheampong','ACH', 10, 'CAM', 'ENG', 'dark', 'Inglaterra U-20, capitán; arma: pase', { b: 10, grl: 85, traits: ['maestro'] }],
    ['exum',     'Exum',      'EXU', 13, 'CDM', 'ENG', null,   'Inglaterra U-20, suplente de marca individual', { b: 9, grl: 83, traits: ['man_marker'] }],
    // Equipo Z
    ['kuon',     'Wataru Kuon', 'KUO', 2, 'CB', 'JPN', null, 'Equipo Z; armas: cabezazos, salto vertical']
];

(function buildSquads() {
    const hash = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    SQUAD_DEFS.forEach(([id, name, short, num, pos, nat, skin, note, ex]) => {
        if (characterDB[id]) return;
        ex = ex || {};
        const a = SQUAD_ARCHETYPE[pos], lv = SQUAD_CLUB_LEVEL[nat] || 0, h = hash(id);
        const [vel, ace, fon, pot, con, pas, dis, ent] = a.map(v => Math.min(95, v + lv + (ex.b || 0)));
        characterDB[id] = {
            // ${note}
            id, name, short, num, isGK: pos === 'GK', nat, pos,
            skin: skin || SQUAD_SKINS[h % 2],            // piel: clara/morena salvo que se indique
            hair: SQUAD_HAIRS[h % SQUAD_HAIRS.length], hairSecondary: null, hairStyle: 'solid',
            traits: ex.traits || [],
            vel, ace, fon, pot, con, pas, dis, ent, grl: ex.grl || (74 + lv * 2 + (pos === 'GK' ? 4 : 0))
        };
    });
})();

// Inglaterra U-20: los que ya existían como jugadores de Manshine suben al nivel de la selección (casi a la par de Francia U-20).
const ENG_U20_BOOST = { damon: { b: 5, grl: 81, pos: 'CB' }, arthur: { b: 5, grl: 81 }, swift: { b: 5, grl: 81 }, agi: { b: 6, grl: 83, traits: ['header_specialist'] } };
Object.entries(ENG_U20_BOOST).forEach(([id, o]) => {
    const c = characterDB[id]; if (!c) return;
    ['vel', 'ace', 'fon', 'pot', 'con', 'pas', 'dis', 'ent'].forEach(k => { c[k] = Math.min(95, c[k] + o.b); });
    c.grl = o.grl; if (o.pos) c.pos = o.pos;
    (o.traits || []).forEach(t => { if (!c.traits.includes(t)) c.traits.push(t); });
});
