// equipos-rivales.js — Equipos rivales predefinidos (edítalos aquí)

// ---------------------------------------------------------------
// EQUIPOS RIVALES PREDEFINIDOS (edita/añade libremente aquí)
// Si un jugador ya está en tu equipo (o en tu banca), se reemplaza
// automáticamente por el disponible con la media (GRL) más cercana.
// ---------------------------------------------------------------
const RIVAL_TEAMS = {
    // m: [personaje, posición]. Se permiten varios en la misma posición (ej. 3 CB en Ubers).
    // 'npc' = comodín para huecos de personajes que aún no están en el juego.
    '3': [
        { id: 'francia',   name: 'Trío de Francia',   short: 'FRANCIA',  m: [['hugo','CB'], ['charles','CM'], ['loki','ST']] },
        { id: 'japonu20',  name: 'Japón U-20',        short: 'JPN U-20', m: [['aiku','CB'], ['sae','CM'], ['shidou','ST']] },
        { id: 'muroU20',   name: 'Muro de Hierro U-20', short: 'JPN U-20', m: [['aiku','CB'], ['nio','CB'], ['sendo','ST']] },
        { id: 'bastard3',  name: 'Bastard München',   short: 'BASTARD',  m: [['ness','CM'], ['kaiser','ST'], ['isagi','ST']] },
        { id: 'pxg3',      name: 'Paris X Gen',       short: 'P.X.G',    m: [['charles','CM'], ['rin','ST'], ['shidou','ST']] },
        { id: 'ubers3',    name: 'Ubers',             short: 'UBERS',    m: [['aiku','CB'], ['snuffy','CM'], ['barou','ST']] },
        { id: 'manshine3', name: 'Manshine City',     short: 'MANSHINE', m: [['reo','CM'], ['prince','ST'], ['nagi','ST']] },
        { id: 'barcha3',   name: 'FC Barcha',         short: 'BARCHA',   m: [['bachira','CM'], ['lavinho','ST'], ['otoya','ST']] }
        ,{ id: 'nigeria3', name: 'Nigeria U-20', short: 'NIGERIA', m: [['oboabona','CB'], ['sadiq','CDM'], ['onazi','ST']] }
        ,{ id: 'francia3b', name: 'Francia U-20', short: 'FRANCIA', m: [['hermes','CB'], ['hugo','CM'], ['loki','ST']] }
        ,{ id: 'inglaterra', name: 'Inglaterra U-20', short: 'INGLATERRA', m: [['goodman','CB'], ['acheampong','CAM'], ['teddy','ST']] }
    ],
    '5': [
        { id: 'maestros',  name: 'Los Maestros',      short: 'MAESTROS', m: [['snuffy','CB'], ['lavinho','CM'], ['loki','RW'], ['noa','ST'], ['prince','ST']] },
        { id: 'world5',    name: 'Top 5 Mundial (World Five)', short: 'WORLD 5', m: [['cavasoz','CM'], ['luna','LW'], ['loki','RW'], ['blake','ST'], ['silva','ST']] },
        { id: 'newgen5',   name: 'New Gen XI',        short: 'NEW GEN',  m: [['lorenzo','CB'], ['hugo','CM'], ['sae','CM'], ['teddy','RW'], ['kaiser','ST']] },
        { id: 'inglaterra5', name: 'Inglaterra U-20', short: 'INGLATERRA', m: [['damon','CB'], ['goodman','CB'], ['acheampong','CAM'], ['teddy','LW'], ['agi','ST']] },
        { id: 'bastard5',  name: 'Bastard München',   short: 'BASTARD',  m: [['raichi','CB'], ['ness','CM'], ['yukimiya','RW'], ['isagi','ST'], ['kaiser','ST']] },
        { id: 'pxg5',      name: 'Paris X Gen',       short: 'P.X.G',    m: [['tokimitsu','CB'], ['charles','CM'], ['loki','RW'], ['rin','ST'], ['shidou','ST']] },
        { id: 'ubers5',    name: 'Ubers',             short: 'UBERS',    m: [['niko','CB'], ['aiku','CB'], ['lorenzo','CB'], ['snuffy','CM'], ['barou','ST']] },
        { id: 'manshine5', name: 'Manshine City',     short: 'MANSHINE', m: [['nio','CB'], ['reo','CM'], ['chigiri','RW'], ['nagi','ST'], ['prince','ST']] },
        { id: 'barcha5',   name: 'FC Barcha',         short: 'BARCHA',   m: [['so','CB'], ['lavinho','CM'], ['bachira','LW'], ['otoya','RW'], ['lara','ST']] },
        { id: 'nigeria5', name: 'Nigeria U-20', short: 'NIGERIA', m: [['oboabona','CB'], ['ekpo','CB'], ['sadiq','CDM'], ['umaru','LW'], ['onazi','ST']] },
        { id: 'francia5', name: 'Francia U-20', short: 'FRANCIA', m: [['hermes','CB'], ['gabin','CB'], ['charles','CAM'], ['camus','LW'], ['loki','ST']] },
        { id: 'japonu20_5',name: 'Japón U-20',        short: 'JPN U-20', m: [['aiku','CB'], ['nio','CB'], ['sae','CM'], ['shidou','ST'], ['sendo','ST']] }
    ],
    '7': [
        { id: 'bastard',   name: 'Bastard München',   short: 'BASTARD',  m: [['kunigami','CDM'], ['raichi','CDM'], ['isagi','CAM'], ['ness','CAM'], ['noa','ST'], ['kaiser','ST'], ['yukimiya','ST']] },
        { id: 'pxg',       name: 'Paris X Gen',       short: 'P.X.G',    m: [['karasu','CDM'], ['tokimitsu','CDM'], ['charles','CAM'], ['zantetsu','LW'], ['loki','RW'], ['rin','ST'], ['shidou','ST']] },
        { id: 'ubers',     name: 'Ubers',             short: 'UBERS',    m: [['niko','CB'], ['aiku','CB'], ['lorenzo','CB'], ['aryu','CB'], ['snuffy','CM'], ['sendo','CAM'], ['barou','ST']] },
        { id: 'manshine',  name: 'Manshine City',     short: 'MANSHINE', m: [['nio','CB'], ['swift','CDM'], ['reo','CM'], ['arthur','LW'], ['chigiri','RW'], ['nagi','ST'], ['prince','ST']] },
        { id: 'barcha',    name: 'FC Barcha',         short: 'BARCHA',   m: [['so','CB'], ['espesso','CDM'], ['lavinho','CAM'], ['bachira','LW'], ['otoya','RW'], ['lara','ST'], ['bos','CM']] },
        { id: 'newgen',    name: 'New Gen XI',        short: 'NEW GEN',  m: [['lorenzo','CB'], ['hugo','CDM'], ['sae','CAM'], ['teddy','LW'], ['loki','RW'], ['kaiser','ST'], ['npc','ST']] },
        { id: 'inglaterra7', name: 'Inglaterra U-20', short: 'INGLATERRA', m: [['damon','CB'], ['goodman','CB'], ['swift','CDM'], ['skelton','CM'], ['acheampong','CAM'], ['teddy','LW'], ['agi','ST']] },
        { id: 'nigeria7', name: 'Nigeria U-20', short: 'NIGERIA', m: [['oboabona','CB'], ['ekpo','CB'], ['sadiq','CDM'], ['kuso','CAM'], ['umaru','LW'], ['bello','RW'], ['onazi','ST']] },
        { id: 'francia7', name: 'Francia U-20', short: 'FRANCIA', m: [['hermes','CB'], ['gabin','CB'], ['hugo','CM'], ['charles','CAM'], ['camus','LW'], ['leyden','RW'], ['loki','ST']] },
        { id: 'japonu20_7',name: 'Japón U-20',        short: 'JPN U-20', m: [['aiku','CB'], ['nio','CB'], ['neru','CB'], ['sae','CAM'], ['sendo','CM'], ['shidou','ST'], ['kitsunezato','RW']] },
        { id: 'maestros7', name: 'Maestros + World Five', short: 'LEYENDAS', m: [['snuffy','CDM'], ['cavasoz','CM'], ['lavinho','CAM'], ['luna','LW'], ['loki','RW'], ['noa','ST'], ['prince','ST']] }
    ]
};

// ---------------------------------------------------------------
// 11 vs 11 (10 de campo + portero `gk`). Alineaciones: Blue Lock Eleven y Japón U-20 según el manga/anime;
// los demás clubes se arman con sus integrantes conocidos y 'npc' en los huecos (ver LEEME: lista de faltantes).
// ---------------------------------------------------------------
RIVAL_TEAMS['11'] = [
    { id: 'bl11',      name: 'Blue Lock Eleven',   short: 'BLUE LOCK', gk: 'gaga_gk', m: [['bachira','LB'], ['aryu','CB'], ['niko','CB'], ['chigiri','RB'], ['karasu','CDM'], ['yukimiya','LW'], ['otoya','RW'], ['nagi','CAM'], ['isagi','CAM'], ['rin','ST']] },
    { id: 'jpn11',     name: 'Japón U-20',         short: 'JPN U-20',  gk: 'fukaku',  m: [['darai','LB'], ['nio','CB'], ['aiku','CB'], ['neru','RB'], ['hayate','CDM'], ['wakatsuki','CDM'], ['sae','CAM'], ['cho','LW'], ['kitsunezato','RW'], ['sendo','ST']],
      bench: ['shidou'],
      // Medio tiempo (manga): entra Shidou por Kitsunezato como delantero principal; Sendou pasa a la banda
      second: { out: ['kitsunezato'], in: ['shidou'], roles: { shidou: 'ST', sendo: 'RW' } } },
    { id: 'inglaterra11', name: 'Inglaterra U-20', short: 'INGLATERRA', gk: 'rooke',
      // Inicio (4-2-3-1) según el manga; en el medio tiempo entran Lockhart (por Agi) y Exum (por Arthur) y cambia a otro 4-1-2-2-1
      m: [['swift','LB'], ['damon','CB'], ['goodman','CB'], ['arthur','RB'], ['skelton','CDM'], ['niang','CDM'], ['childs','LW'], ['acheampong','CAM'], ['teddy','RW'], ['agi','ST']],
      bench: ['lockhart', 'exum'],
      second: { out: ['agi', 'arthur'], in: ['lockhart', 'exum'],
                roles: { niang: 'LB', swift: 'RB', damon: 'CB', goodman: 'CB', skelton: 'CDM', exum: 'CM', acheampong: 'CAM', teddy: 'LW', childs: 'RW', lockhart: 'ST' } } },
    { id: 'nigeria11', name: 'Nigeria U-20', short: 'NIGERIA', gk: 'agbim', m: [['kaita','LB'], ['oboabona','CB'], ['ekpo','CB'], ['momodu','RB'], ['ezekiel','CDM'], ['sadiq','CDM'], ['kuso','CAM'], ['umaru','LW'], ['bello','RW'], ['onazi','ST']] },
    { id: 'francia11', name: 'Francia U-20', short: 'FRANCIA', gk: 'renoir', m: [['delon','LB'], ['hermes','CB'], ['gabin','CB'], ['chapa','RB'], ['hugo','CM'], ['bats','CM'], ['camus','LW'], ['charles','CAM'], ['leyden','RW'], ['loki','ST']] },
    { id: 'equipoZ11', name: 'Equipo Z', short: 'EQ. Z', gk: 'iemon', m: [['kuon','CB'], ['igarashi','CB'], ['raichi','CDM'], ['imamura','CM'], ['naruhaya','CM'], ['bachira','CAM'], ['chigiri','LW'], ['isagi','RW'], ['kunigami','ST'], ['gaga_fw','ST']] },
    { id: 'bastard11', name: 'Bastard München',    short: 'BASTARD',   gk: 'gaga_gk', m: [['yukimiya','LB'], ['birkenstock','CB'], ['mensah','CB'], ['kurona','RB'], ['raichi','CDM'], ['hiori','CM'], ['ness','CAM'], ['grim','LM'], ['kaiser','ST'], ['isagi','ST']] },
    { id: 'pxg11', name: 'Paris X Gen',        short: 'P.X.G',     gk: 'renoir', m: [['gabin','CB'], ['michelin','CB'], ['tokimitsu','CB'], ['karasu','CDM'], ['chapa','CM'], ['zantetsu','RM'], ['nanase','LM'], ['charles','CAM'], ['rin','ST'], ['shidou','ST']] },
    { id: 'ubers11', name: 'Ubers',              short: 'UBERS',     gk: 'canali', m: [['aiku','CB'], ['lorenzo','CB'], ['aryu','CB'], ['rico','LB'], ['abdi','RB'], ['niko','CDM'], ['drago','CM'], ['peron','CM'], ['sendo','CAM'], ['barou','ST']] },
    { id: 'manshine11', name: 'Manshine City',      short: 'MANSHINE',  gk: 'mgk', m: [['reo','LB'], ['busby','CB'], ['nio','CB'], ['damon','RB'], ['swift','CDM'], ['driver','CM'], ['arthur','CM'], ['chigiri','LW'], ['nagi','ST'], ['agi','RW']] },
    { id: 'barcha11', name: 'FC Barcha',          short: 'BARCHA',    gk: 'moro', m: [['urzaiz','LB'], ['so','CB'], ['darai','CB'], ['ruiz','RB'], ['espesso','CDM'], ['bos','CM'], ['picasso','CAM'], ['bachira','LW'], ['otoya','RW'], ['lara','ST']] },
    { id: 'world11',   name: 'Leyendas + World Five', short: 'LEYENDAS', m: [['npc','LB'], ['npc','CB'], ['npc','CB'], ['npc','RB'], ['snuffy','CDM'], ['cavasoz','CM'], ['luna','LW'], ['loki','RW'], ['blake','ST'], ['silva','ST']] },
    { id: 'newgen11',  name: 'New Gen XI',         short: 'NEW GEN',   m: [['npc','LB'], ['lorenzo','CB'], ['npc','CB'], ['npc','RB'], ['hugo','CDM'], ['sae','CAM'], ['teddy','LW'], ['loki','RW'], ['kaiser','ST'], ['npc','ST']] }
];

function getRivalTeamList() {
    return RIVAL_TEAMS[currentMode] || [];
}
function getRivalTeamById(id) {
    return getRivalTeamList().find(t => t.id === id) || null;
}

// Ids que el rival no puede usar: tu equipo titular + tu banca
function getBlueReservedIds() {
    if (allowDupes) return new Set();
    const ids = new Set(blueTeamSetup.map(b => b.char.id));
    blueBench.forEach(c => ids.add(c.id));
    if (currentMode === '11' && blueGkId) ids.add(blueGkId);
    return ids;
}

// Copia de un NPC con id único (puede haber varios NPC en un mismo equipo)
let npcCloneCounter = 0;
function makeNpcClone() {
    npcCloneCounter++;
    return { ...characterDB['npc'], id: 'npc_r' + npcCloneCounter, traits: [] };
}

// Arma el plantel de un equipo predefinido CON su formación.
// Si un jugador ya está en tu equipo/banca, entra el disponible con el GRL más cercano en su posición.
function buildPresetRivalSetup(team, reservedOverride, record = true) {
    const reserved = reservedOverride || getBlueReservedIds();
    if (record) rivalGkId = team.gk || null;
    const teamIds = new Set(team.m.map(x => x[0]));
    const taken = new Set();
    const result = [];
    if (record) rivalTeamReplacements = [];
    const roster = getFieldRoster().filter(c => !c.isNpc);
    team.m.forEach(([id, role]) => {
        if (id === 'npc') {
            result.push({ char: makeNpcClone(), role });
            return;
        }
        const orig = characterDB[id];
        if (orig && !orig.isGK && !reserved.has(id) && !taken.has(id)) {
            result.push({ char: orig, role });
            taken.add(id);
            return;
        }
        const targetGrl = orig ? orig.grl : 82;
        let pool = roster.filter(c => !reserved.has(c.id) && !taken.has(c.id) && !teamIds.has(c.id));
        if (pool.length === 0) pool = roster.filter(c => !reserved.has(c.id) && !taken.has(c.id));
        // Más cercano en GRL; entre los que están a ±4 de esa media, el que mejor encaja en la posición
        const minDiff = pool.reduce((mn, c) => Math.min(mn, Math.abs(c.grl - targetGrl)), Infinity);
        const near = pool.filter(c => Math.abs(c.grl - targetGrl) <= minDiff + 4);
        near.sort((x, y) => roleFitness(y, role) - roleFitness(x, role));
        const sub = near[0];
        if (sub) {
            result.push({ char: sub, role });
            taken.add(sub.id);
            if (orig && record) rivalTeamReplacements.push(`${orig.name} → ${sub.name}`);
        } else {
            result.push({ char: makeNpcClone(), role });
        }
    });
    return result;
}
