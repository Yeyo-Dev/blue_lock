// eliminatorias.js — Modo "Eliminatorias" (estilo anime)
//
// Reglas:
//  - Eliges 3 egoístas. Juegas un partido del mismo tamaño que tu plantel (3v3, 4v4, 5v5...).
//  - Si GANAS: fichas a uno de los jugadores del equipo que derrotaste (plantel +1).
//  - Si PIERDES: pierdes un jugador (el de mayor media, cuidando que el equipo quede equilibrado).
//  - Con 5 jugadores juegas la FINAL contra el Top 5 Mundial (World Five).
//  - Si pierdes con 2 jugadores, es Game Over. Con 3 pierdes uno y sigues en 2v2.
//  - Si hay empate, el partido se repite (sin penalización).
//
// Para ajustar las reglas, cambia las constantes de aquí abajo.

const ELIM_START_SIZE = 3;     // jugadores con los que empiezas
const ELIM_MIN_SIZE = 2;       // por debajo de esto es Game Over (se juega 2v2 como último recurso)
const ELIM_FINAL_SIZE = 5;     // al llegar a este tamaño toca la final
// Equipo de la final (id del personaje, posición). Ninguno puede estar en tu equipo ni en rivales al azar.
const ELIM_FINAL_TEAM = {
    name: 'Top 5 Mundial (World Five)',
    short: 'WORLD 5',
    m: [['cavasoz', 'CM'], ['luna', 'LW'], ['loki', 'RW'], ['blake', 'ST'], ['silva', 'ST']]
};
const ELIM_FINAL_IDS = ELIM_FINAL_TEAM.m.map(x => x[0]);
const ELIM_GROUP_LABEL = { DEF: 'defensas', MID: 'mediocampistas', FWD: 'delanteros' };

const Elim = {
    setupOn: false,     // el menú está en modo Eliminatorias (eligiendo los 3 iniciales)
    running: false,     // hay una partida de Eliminatorias en curso
    roster: [],         // ids de tu plantel actual
    round: 0,
    wins: 0,
    rival: null,        // { name, short, final, setup:[{char, role}] }
    result: null,       // 'win' | 'loss' | 'draw' del último partido
    pendingLoss: null,  // personaje que se va tras una derrota
    freeMode: '3',
    freeRivalTeamId: 'custom',
    btnLabels: {},

    chars() { return this.roster.map(id => characterDB[id]).filter(Boolean); },
    isFinalRound() { return this.roster.length >= ELIM_FINAL_SIZE; },

    // ------------------------------------------------------------------
    // MENÚ PRINCIPAL: alternar entre Libre y Eliminatorias
    // ------------------------------------------------------------------
    setUI(on) {
        if (on === this.setupOn) return;
        const modeSel = document.getElementById('modeSelect');
        const nextBtn = document.getElementById('nextBtn');
        if (on) {
            this.freeMode = currentMode;
            this.freeRivalTeamId = rivalTeamId;
            this.setupOn = true;
            currentMode = String(ELIM_START_SIZE);
            modeSel.value = currentMode;
            modeSel.disabled = true;
            if (!nextBtn.dataset.label) nextBtn.dataset.label = nextBtn.innerHTML;
            nextBtn.innerHTML = '🏆 Comenzar Eliminatorias →';
        } else {
            this.setupOn = false;
            currentMode = this.freeMode;
            rivalTeamId = this.freeRivalTeamId;
            rivalTeamSetup = [];
            modeSel.value = currentMode;
            modeSel.disabled = false;
            if (nextBtn.dataset.label) nextBtn.innerHTML = nextBtn.dataset.label;
        }
        document.getElementById('elimHint').classList.toggle('hidden', !on);
        this.paintTabs();
        generateSlots();
    },

    paintTabs() {
        const act = 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-cyan-300/60';
        const off = 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700';
        const set = (id, isOn) => {
            const el = document.getElementById(id);
            el.className = 'flex-1 max-w-[14rem] text-xs sm:text-sm font-extrabold py-2 px-3 rounded-xl border transition active:scale-95 ' + (isOn ? act : off);
        };
        set('gmFree', !this.setupOn);
        set('gmElim', this.setupOn);
    },

    // ------------------------------------------------------------------
    // INICIO DE LA PARTIDA
    // ------------------------------------------------------------------
    begin(ids) {
        this.running = true;
        this.setupOn = false;
        this.roster = [...ids];
        this.round = 1;
        this.wins = 0;
        this.result = null;
        this.pendingLoss = null;
        document.body.classList.add('elim-run');
        this.prepareRound();
    },

    // Deja listo el siguiente partido (modo, rival y alineación)
    prepareRound() {
        const n = this.roster.length;
        currentMode = String(n);
        document.getElementById('modeSelect').value = currentMode;
        rivalTeamId = 'custom';
        this.rival = this.generateRival(n);
        rivalTeamSetup = this.rival.setup.map(r => ({ char: r.char, role: r.role }));
    },

    avgGrl(chars) {
        return chars.reduce((s, c) => s + c.grl, 0) / Math.max(1, chars.length);
    },

    generateRival(n) {
        if (n >= ELIM_FINAL_SIZE) {
            const setup = ELIM_FINAL_TEAM.m.map(([id, role]) => ({ char: characterDB[id], role }));
            return { name: ELIM_FINAL_TEAM.name, short: ELIM_FINAL_TEAM.short, final: true, setup, avg: this.avgGrl(setup.map(x => x.char)) };
        }
        const mine = new Set(this.roster);
        const pool = getFieldRoster().filter(c => !c.isNpc && !mine.has(c.id) && !ELIM_FINAL_IDS.includes(c.id));
        const myAvg = this.avgGrl(this.chars());
        // Dificultad: el rival ronda tu media y sube un poco con las rondas ganadas
        const target = myAvg + Math.min(this.wins, 4);
        let pick = null;
        for (let t = 0; t < 300 && !pick; t++) {
            const sample = [...pool].sort(() => Math.random() - 0.5).slice(0, n);
            if (Math.abs(this.avgGrl(sample) - target) <= 6) pick = sample;
        }
        if (!pick) pick = [...pool].sort(() => Math.random() - 0.5).slice(0, n);
        const setup = assignRoles(pick, String(n));
        const captain = [...pick].sort((a, b) => b.grl - a.grl)[0];
        return { name: `Equipo de ${captain.name}`, short: `EQ. ${captain.short}`, final: false, setup, avg: this.avgGrl(pick) };
    },

    // Usado por buildDefaultRivalSetup() mientras corre el modo
    applyRival() {
        rivalTeamSetup = this.rival.setup.map(r => ({ char: r.char, role: r.role }));
    },

    // ------------------------------------------------------------------
    // PANTALLA PREVIA AL PARTIDO (pizarra táctica con banner de ronda)
    // ------------------------------------------------------------------
    renderBanner() {
        const el = document.getElementById('elimBanner');
        if (!this.running) { el.classList.add('hidden'); return; }
        const chips = this.chars().map(c => {
            const nat = NATIONS[c.nat] ? NATIONS[c.nat].flag : '';
            return `<span class="inline-flex items-center gap-1 bg-gray-800 border border-cyan-700/50 rounded-full px-2 py-0.5 text-[10px] font-bold text-cyan-100">${nat} ${c.pos || ''} ${c.name} <b class="text-amber-300">${c.grl}</b></span>`;
        }).join(' ');
        const n = this.roster.length;
        const stage = this.rival.final
            ? '<span class="text-amber-300">🏆 FINAL</span>'
            : `Ronda ${this.round}`;
        const next = n >= ELIM_FINAL_SIZE ? '' : `<div class="text-[10px] text-gray-400 mt-1">Ganas: fichas a un rival (${n + 1}). Pierdes: ${n <= ELIM_MIN_SIZE ? '<b class="text-rose-300">Game Over</b>' : 'pierdes un jugador (' + (n - 1) + ')'}. ${n + 1 >= ELIM_FINAL_SIZE ? 'Con ' + ELIM_FINAL_SIZE + ' juegas la final.' : ''}</div>`;
        el.innerHTML = `
            <div class="flex items-center justify-center gap-2 text-sm font-black uppercase tracking-wider text-cyan-300">
                🏆 Eliminatorias · ${stage} · ${n}v${n}
            </div>
            <div class="flex flex-wrap justify-center gap-1 mt-1.5">${chips}</div>
            <div class="text-[11px] text-rose-300 font-bold mt-1.5">Rival: ${this.rival.name} · media ${this.rival.avg.toFixed(0)} (tu media ${this.avgGrl(this.chars()).toFixed(0)})</div>
            ${next}`;
        el.classList.remove('hidden');
    },

    // Vuelve a la pizarra para el siguiente partido
    showRoundMenu() {
        this.closeModal();
        document.getElementById('postMatchModal').classList.add('hidden');
        blueBench = []; rivalBench = [];
        blueTeamSetup = assignRoles(this.chars(), currentMode);
        buildDefaultRivalSetup(false);
        preMatchMenu.classList.remove('hidden');
        goStep(3);
        this.renderBanner();
        isPaused = true;
        pauseBtn.classList.add('hidden');
    },

    // ------------------------------------------------------------------
    // FIN DE PARTIDO
    // ------------------------------------------------------------------
    onMatchEnd() {
        this.result = score.blue > score.red ? 'win' : (score.red > score.blue ? 'loss' : 'draw');
        ['pmRematchBtn', 'pmRematchBtn2'].forEach(id => {
            const b = document.getElementById(id);
            if (!(id in this.btnLabels)) this.btnLabels[id] = b.innerHTML;
            b.innerHTML = 'Continuar →';
        });
        ['pmMenuBtn', 'pmMenuBtn2'].forEach(id => document.getElementById(id).classList.add('hidden'));
    },

    restorePostMatchButtons() {
        for (const id in this.btnLabels) document.getElementById(id).innerHTML = this.btnLabels[id];
        this.btnLabels = {};
        ['pmMenuBtn', 'pmMenuBtn2'].forEach(id => document.getElementById(id).classList.remove('hidden'));
    },

    // Botón "Continuar" del informe del partido
    afterMatch() {
        document.getElementById('postMatchModal').classList.add('hidden');
        if (this.result === 'draw') return this.showPanel(this.panelDraw());
        if (this.result === 'win') {
            if (this.rival.final) return this.showPanel(this.panelChampion());
            return this.showPanel(this.panelRecruit());
        }
        // Derrota
        if (this.roster.length <= ELIM_MIN_SIZE) return this.showPanel(this.panelGameOver());
        this.pendingLoss = this.pickPlayerToLose();
        this.roster = this.roster.filter(id => id !== this.pendingLoss.char.id);
        this.showPanel(this.panelLoss());
    },

    // El que se va: prioriza la mayor media, pero cuida que no quede un puesto sin cubrir
    // y descuenta puestos con demasiados jugadores.
    pickPlayerToLose() {
        const chars = this.chars();
        const count = { DEF: 0, MID: 0, FWD: 0 };
        chars.forEach(c => { count[posGroup(c)]++; });
        let best = null;
        chars.forEach(c => {
            const g = posGroup(c);
            const score = c.grl + 5 * (count[g] - 1) - (count[g] === 1 ? 12 : 0);
            if (!best || score > best.score) best = { char: c, score, group: g };
        });
        const topGrl = Math.max(...chars.map(c => c.grl));
        best.reason = best.char.grl === topGrl
            ? 'Era el jugador con mayor media de tu equipo.'
            : `Tenías muchos ${ELIM_GROUP_LABEL[best.group]}, así que se va uno para equilibrar el equipo.`;
        return best;
    },

    // Grupo de posición que más le falta al plantel actual
    neededGroup() {
        const count = { DEF: 0, MID: 0, FWD: 0 };
        this.chars().forEach(c => { count[posGroup(c)]++; });
        const min = Math.min(count.DEF, count.MID, count.FWD);
        const lacking = Object.keys(count).filter(g => count[g] === min);
        return lacking.length === 3 ? null : lacking;   // equipo ya equilibrado: sin recomendación
    },

    // ------------------------------------------------------------------
    // PANELES
    // ------------------------------------------------------------------
    showPanel(html) {
        const m = document.getElementById('elimModal');
        document.getElementById('elimPanel').innerHTML = html;
        m.classList.remove('hidden');
        m.classList.add('flex');
    },
    closeModal() {
        const m = document.getElementById('elimModal');
        m.classList.add('hidden');
        m.classList.remove('flex');
    },

    header(icon, title, subtitle, color) {
        return `<div class="text-center border-b border-gray-800 pb-3 mb-3">
            <div class="text-4xl">${icon}</div>
            <h2 class="text-2xl sm:text-3xl font-black italic ${color} mt-1">${title}</h2>
            <p class="text-xs text-gray-400 mt-1">${subtitle}</p>
        </div>`;
    },

    miniCard(c, extra = '') {
        const nat = NATIONS[c.nat] ? `${NATIONS[c.nat].flag} ${c.nat}` : '';
        const pos = POS_META[c.pos] ? POS_META[c.pos].label : '';
        return `<div class="text-left">
            <div class="font-black text-sm text-white leading-tight">${c.name}</div>
            <div class="text-[10px] text-gray-400 font-bold">${nat} · ${pos}</div>
            <div class="text-[10px] text-gray-300 mt-0.5">VEL ${c.vel} · ACE ${c.ace} · FON ${c.fon} · POT ${c.pot}<br>CON ${c.con} · PAS ${c.pas} · DIS ${c.dis} · ENT ${c.ent}</div>
            ${extra}
        </div>`;
    },

    panelDraw() {
        return this.header('🤝', 'EMPATE', 'En Eliminatorias alguien tiene que ganar: el partido se repite sin penalización.', 'text-amber-300') +
            `<div class="flex justify-center"><button id="elimRepeatBtn" class="bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-extrabold py-2.5 px-8 rounded-full active:scale-95">⚽ Repetir partido</button></div>`;
    },

    panelRecruit() {
        const need = this.neededGroup();
        const mine = new Set(this.roster);
        const cands = this.rival.setup.map(r => r.char).filter(c => !c.isNpc && !mine.has(c.id)).sort((a, b) => b.grl - a.grl);
        const newSize = this.roster.length + 1;
        const cards = cands.map(c => {
            const rec = need && need.includes(posGroup(c));
            const badge = rec ? `<div class="mt-1 inline-block text-[9px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/50 rounded-full px-1.5">⭐ Te falta: ${ELIM_GROUP_LABEL[posGroup(c)]}</div>` : '';
            return `<button type="button" data-recruit="${c.id}" class="elim-card flex items-center justify-between gap-2 bg-gray-800/90 hover:bg-gray-700 border border-gray-600 rounded-xl px-3 py-2 w-full transition">
                ${this.miniCard(c, badge)}
                <div class="shrink-0 text-center rounded-md px-2 py-1 border border-amber-400/60 bg-amber-400/10"><div class="text-[8px] font-bold text-gray-300 leading-none">GRL</div><div class="text-lg font-black text-amber-300 leading-none">${c.grl}</div></div>
            </button>`;
        }).join('');
        const nextInfo = newSize >= ELIM_FINAL_SIZE ? '🏆 Con este fichaje juegas la <b class="text-amber-300">FINAL</b> contra el Top 5 Mundial.' : `Tu plantel pasará a ${newSize} jugadores.`;
        return this.header('✅', '¡VICTORIA!', `Elige a un jugador del equipo que derrotaste. ${nextInfo}`, 'text-emerald-300') +
            `<div class="flex flex-col gap-2 max-h-[50vh] overflow-y-auto mb-3">${cards}</div>
             <div class="flex justify-center"><button id="elimRecruitBtn" disabled class="bg-gradient-to-r from-emerald-600 to-cyan-500 disabled:opacity-40 text-white font-extrabold py-2.5 px-8 rounded-full active:scale-95">Fichar y continuar →</button></div>`;
    },

    panelLoss() {
        const p = this.pendingLoss;
        const n = this.roster.length;
        return this.header('💔', 'DERROTA', `Pierdes a un jugador. Ahora juegas ${n}v${n}${n <= ELIM_MIN_SIZE ? ' (¡el siguiente que pierdas es Game Over!)' : ''}.`, 'text-rose-300') +
            `<div class="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3 mb-3 flex items-center justify-between gap-2">
                ${this.miniCard(p.char)}
                <div class="text-[11px] text-rose-200 max-w-[45%] text-right">${p.reason}</div>
            </div>
            <div class="flex justify-center"><button id="elimNextBtn" class="bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-extrabold py-2.5 px-8 rounded-full active:scale-95">Siguiente partido →</button></div>`;
    },

    panelGameOver() {
        return this.header('☠️', 'ELIMINADO', `Perdiste con ${this.roster.length} jugadores. Victorias en esta partida: ${this.wins}.`, 'text-rose-400') +
            `<div class="flex flex-wrap justify-center gap-3">
                <button id="elimRetryBtn" class="bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-extrabold py-2.5 px-6 rounded-full active:scale-95">Empezar de nuevo</button>
                <button id="elimExitBtn" class="bg-gray-800 border border-gray-600 text-white font-bold py-2.5 px-6 rounded-full active:scale-95">Menú</button>
            </div>`;
    },

    panelChampion() {
        const chips = this.chars().map(c => `<span class="inline-block bg-gray-800 border border-amber-400/50 rounded-full px-2 py-0.5 text-[11px] font-bold text-amber-200 m-0.5">${c.name}</span>`).join('');
        return this.header('🏆', '¡CAMPEÓN DEL MUNDO!', 'Derrotaste al Top 5 Mundial. El mejor delantero es el que devora a todos.', 'text-amber-300') +
            `<div class="text-center mb-3">${chips}</div>
             <div class="flex flex-wrap justify-center gap-3">
                <button id="elimRetryBtn" class="bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-extrabold py-2.5 px-6 rounded-full active:scale-95">Jugar de nuevo</button>
                <button id="elimExitBtn" class="bg-gray-800 border border-gray-600 text-white font-bold py-2.5 px-6 rounded-full active:scale-95">Menú</button>
            </div>`;
    },

    // ------------------------------------------------------------------
    // SALIR / REINICIAR
    // ------------------------------------------------------------------
    end() {
        this.running = false;
        this.setupOn = false;
        this.rival = null;
        document.body.classList.remove('elim-run');
        this.restorePostMatchButtons();
        document.getElementById('elimBanner').classList.add('hidden');
        document.getElementById('elimHint').classList.add('hidden');
        document.getElementById('nextBtn').innerHTML = document.getElementById('nextBtn').dataset.label || document.getElementById('nextBtn').innerHTML;
        const modeSel = document.getElementById('modeSelect');
        currentMode = this.freeMode;
        rivalTeamId = this.freeRivalTeamId;
        rivalTeamSetup = [];
        blueBench = []; rivalBench = [];
        modeSel.value = currentMode;
        modeSel.disabled = false;
        this.paintTabs();
        this.closeModal();
        document.getElementById('postMatchModal').classList.add('hidden');
        goStep(0);
        preMatchMenu.classList.remove('hidden');
        isPaused = true;
        pauseBtn.classList.add('hidden');
        generateSlots();
    }
};

// ----------------------------------------------------------------------
// EVENTOS
// ----------------------------------------------------------------------
document.getElementById('gmFree').addEventListener('click', () => Elim.setUI(false));
document.getElementById('gmElim').addEventListener('click', () => Elim.setUI(true));
Elim.paintTabs();

document.getElementById('elimModal').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.recruit) {
        document.querySelectorAll('.elim-card').forEach(b => b.classList.remove('ring-2', 'ring-emerald-400', 'bg-gray-700'));
        t.classList.add('ring-2', 'ring-emerald-400', 'bg-gray-700');
        Elim.chosenRecruit = t.dataset.recruit;
        document.getElementById('elimRecruitBtn').disabled = false;
    } else if (t.id === 'elimRecruitBtn' && Elim.chosenRecruit) {
        Elim.roster.push(Elim.chosenRecruit);
        Elim.chosenRecruit = null;
        Elim.wins++;
        Elim.round++;
        Elim.prepareRound();
        Elim.showRoundMenu();
    } else if (t.id === 'elimNextBtn') {
        Elim.round++;
        Elim.prepareRound();
        Elim.showRoundMenu();
    } else if (t.id === 'elimRepeatBtn') {
        Elim.closeModal();
        syncRendererSize();
        score = { blue: 0, red: 0 };
        document.getElementById('scoreBlue').innerText = 0;
        document.getElementById('scoreRed').innerText = 0;
        startGame();
    } else if (t.id === 'elimRetryBtn') {
        Elim.end();
        Elim.setUI(true);
    } else if (t.id === 'elimExitBtn') {
        Elim.end();
    }
});
