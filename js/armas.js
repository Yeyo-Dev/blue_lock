// armas.js — "Armas" de bluelockarchive.com/es/weapons adaptadas a lo que tiene el juego.
// Cada arma puede: sumar +N a un stat (cap 99), dar un rasgo existente, o ser solo informativa (sin efecto).
// Las armas sin equivalente en el juego quedan como etiqueta (fx: null) para no inventar mecánicas.
// Ajusta WEAPON_DEFS (efectos) y WEAPON_HOLDERS (quién la tiene) aquí.
const WEAPON_DEFS = {
    flow:        { label: 'Flow State',        icon: '🌊', fx: null },
    metavision:  { label: 'Metavision',        icon: '👁️', trait: 'genius' },
    predator:    { label: 'Predator Eye',      icon: '🦅', trait: 'poacher' },
    physique:    { label: 'Físico',            icon: '💪', stat: 'pot', n: 2 },
    xphysique:   { label: 'Físico extremo',    icon: '🏋️', stat: 'pot', n: 3 },
    pphysique:   { label: 'Físico perfecto',   icon: '🏋️', stat: 'pot', n: 2 },
    dribbling:   { label: 'Regate',            icon: '🌀', stat: 'con', n: 2 },
    machine:     { label: 'Regate mecánico',   icon: '⚙️', stat: 'con', n: 2 },
    perfdrib:    { label: 'Regate perfecto',   icon: '🌀', stat: 'con', n: 2 },
    ballctl:     { label: 'Control del balón', icon: '🎯', stat: 'con', n: 2 },
    trapping:    { label: 'Recepción',         icon: '🧲', stat: 'con', n: 1 },
    puppet:      { label: 'Control de marioneta', icon: '🎎', stat: 'con', n: 1 },
    passing:     { label: 'Pase',              icon: '📨', stat: 'pas', n: 2 },
    crossing:    { label: 'Centros',           icon: '↗️', stat: 'pas', n: 1 },
    speed:       { label: 'Velocidad',         icon: '💨', stat: 'vel', n: 2 },
    godspeed:    { label: 'Velocidad divina',  icon: '⚡', stat: 'vel', n: 3 },
    accel:       { label: 'Aceleración',       icon: '🚀', stat: 'ace', n: 2 },
    agility:     { label: 'Agilidad',          icon: '🐆', stat: 'ace', n: 2 },
    stamina:     { label: 'Resistencia',       icon: '🔋', stat: 'fon', n: 2 },
    mobility:    { label: 'Movilidad',         icon: '🏃', stat: 'fon', n: 2 },
    pressing:    { label: 'Presión',           icon: '🔥', stat: 'ent', n: 2 },
    stealing:    { label: 'Robo de balón',     icon: '🤏', stat: 'ent', n: 2 },
    manmark:     { label: 'Marcaje al hombre', icon: '⛓️', trait: 'man_marker' },
    headers:     { label: 'Cabezazos',         icon: '🦅', trait: 'header_specialist' },
    copycat:     { label: 'Imitación',         icon: '🦎', trait: 'copycat' },
    ambi:        { label: 'Ambidestreza',      icon: '🦶', legs: [5, 5] },
    kickacc:     { label: 'Precisión de tiro', icon: '🎯', stat: 'dis', n: 2 },
    perfacc:     { label: 'Precisión perfecta', icon: '🎯', stat: 'dis', n: 2 },
    perftech:    { label: 'Técnica de tiro perfecta', icon: '✨', stat: 'dis', n: 2, stat2: 'pas', n2: 2 },
    powershot:   { label: 'Disparo potente',   icon: '💥', stat: 'dis', n: 2 },
    midshot:     { label: 'Disparo de media distancia', icon: '🎯', stat: 'dis', n: 1 },
    directshot:  { label: 'Disparo directo',   icon: '🎯', stat: 'dis', n: 1 },
    ctrlshot:    { label: 'Disparo controlado', icon: '🎯', stat: 'dis', n: 1 },
    // Solo informativas (sin equivalente en el juego)
    offball:     { label: 'Desmarques',        icon: '🧭', fx: null },
    jump:        { label: 'Potencia de salto', icon: '⬆️', fx: null },
    vjump:       { label: 'Salto vertical',    icon: '⬆️', fx: null },
    spatial:     { label: 'Visión espacial',   icon: '🗺️', fx: null },
    reflex:      { label: 'Reflejos',          icon: '⚡', fx: null },
    reactions:   { label: 'Reacciones',        icon: '⚡', fx: null },
    adapt:       { label: 'Adaptabilidad',     icon: '🔁', fx: null },
    dexterity:   { label: 'Destreza',          icon: '🖐️', fx: null },
    feints:      { label: 'Fintas',            icon: '🎭', fx: null },
    reach:       { label: 'Gran alcance',      icon: '📏', fx: null },
    anticip:     { label: 'Anticipación',      icon: '🔮', fx: null },
    charging:    { label: 'Carga',             icon: '🐗', fx: null },
    gremlin:     { label: 'Gremlin Shot',      icon: '👾', fx: null },
    gyro:        { label: 'Gyro Shot',         icon: '🌪️', fx: null },
    sword:       { label: 'Sword Screw',       icon: '🗡️', fx: null },
    driveshot:   { label: 'Disparo con rosca', icon: '🌀', fx: null },
    kaiserimp:   { label: 'Kaiser Impact',     icon: '👑', fx: null },
    knuckle:     { label: 'Knuckleball',       icon: '⚽', fx: null },
    twogun:      { label: 'Two Gun Volley',    icon: '🔫', fx: null },
    fakevolley:  { label: 'Voleas engañosas',  icon: '🎭', fx: null },
    spacing:     { label: 'Espaciado',         icon: '↔️', fx: null },
    height:      { label: 'Altura',            icon: '📐', fx: null },
    diving:      { label: 'Estiradas',         icon: '🧤', fx: null }
};

const WEAPON_HOLDERS = {
    flow: ['ness','charles','prince','gaga_fw','chigiri','onazi','loki','yukimiya','lavinho','bachira','kaiser','aiku','kunigami','reo','rin','shidou','sae','nagi','barou','karasu','teddy','hiori','isagi','zantetsu','noa'],
    metavision: ['charles','niko','snuffy','kaiser','aiku','cavasoz','reo','sae','karasu','hugo','hiori','isagi'],
    predator: ['onazi','loki','yukimiya','kaiser','rin','barou','teddy'],
    physique: ['tokimitsu','bats','grim','lorenzo','fukaku','niko','raichi','snuffy','noa','aiku','kunigami','nio','lockhart','shidou','barou'],
    xphysique: ['blake','silva'], pphysique: ['prince'],
    dribbling: ['ness','bello','grim','lorenzo','kuso','yukimiya','luna','bachira','rin','sae','teddy'],
    machine: ['noa'], perfdrib: ['lavinho'],
    ballctl: ['chigiri','snuffy','nagi','karasu','hiori'], trapping: ['nagi'], puppet: ['rin'],
    passing: ['ness','charles','kuso','bachira','kurona','hugo','hiori'], crossing: ['grim','chigiri'],
    speed: ['camus','otoya','chigiri','yukimiya','leyden','teddy','kurona','imamura'], godspeed: ['loki'],
    accel: ['noa','shidou','neru','zantetsu'], agility: ['tokimitsu','loki','teddy'],
    stamina: ['tokimitsu','raichi','sendo'], mobility: ['onazi'],
    pressing: ['nio'], stealing: ['niko'],
    manmark: ['lorenzo','raichi','kurona','kunigami'],
    headers: ['silva','aryu','lockhart','oboabona'],
    copycat: ['reo'], ambi: ['nanase','noa','kunigami'],
    kickacc: ['rin'], perfacc: ['cavasoz'], perftech: ['sae'], powershot: ['kunigami'],
    midshot: ['barou'], directshot: ['isagi'], ctrlshot: ['chigiri'],
    offball: ['naruhaya','charles','otoya','snuffy','kaiser','darai','nanase','noa','kurona','rin','shidou','barou','isagi'],
    jump: ['silva','aryu','lockhart','onazi','snuffy'], vjump: ['oboabona'],
    spatial: ['niko','kaiser','aiku','rin','shidou','isagi'],
    reflex: ['aiku','shidou','sae','hiori','isagi'], reactions: ['fukaku','renoir'],
    adapt: ['luna','isagi'], dexterity: ['luna','reo'], feints: ['karasu'], reach: ['aryu'], anticip: ['darai'],
    charging: ['barou'], gremlin: ['charles'], gyro: ['yukimiya'], sword: ['yukimiya'], driveshot: ['shidou'],
    kaiserimp: ['kaiser'], knuckle: ['prince'], twogun: ['isagi'], fakevolley: ['nagi'],
    spacing: ['aryu'], height: ['cho'], diving: ['igarashi']
};

// Jugadores de js/plantillas-clubes.js
[['flow','kiyora'],['physique','kiyora'],['dribbling','kiyora'],['dribbling','gesner'],['passing','gesner'],['ballctl','gesner'],['trapping','gesner'],
 ['physique','agi'],['reach','agi'],['jump','agi'],['vjump','agi'],['accel','rico'],['jump','iglesias'],['headers','kuon'],['vjump','kuon'],['speed','niang'],['vjump','childs'],['passing','skelton'],['passing','acheampong'],['reactions','rooke'],['manmark','exum'],['spatial','exum'],['agility','exum']]
    .forEach(([w, id]) => WEAPON_HOLDERS[w].push(id));
(function applyWeapons() {
    Object.keys(WEAPON_HOLDERS).forEach(wid => {
        const d = WEAPON_DEFS[wid];
        WEAPON_HOLDERS[wid].forEach(cid => {
            const c = characterDB[cid];
            if (!c || !d) return;
            (c.weapons = c.weapons || []).push(wid);
            if (d.stat) c[d.stat] = Math.min(99, c[d.stat] + d.n);
            if (d.stat2) c[d.stat2] = Math.min(99, c[d.stat2] + d.n2);
            if (d.trait) { c.traits = c.traits || []; if (!c.traits.includes(d.trait)) c.traits.push(d.trait); }
            if (d.legs) { c.L_leg = Math.max(c.L_leg, d.legs[0]); c.R_leg = Math.max(c.R_leg, d.legs[1]); c.foot = 'ambidiestro'; }
        });
    });
})();

function weaponChipsHTML(c) {
    return (c.weapons || []).map(w => { const d = WEAPON_DEFS[w]; return `<span class="rounded px-1 text-[8px] font-bold border border-white/10 bg-black/30 text-gray-200" title="${d.fx === null ? 'Solo informativa' : 'Con efecto en stats/rasgos'}">${d.icon} ${d.label}</span>`; }).join('');
}
