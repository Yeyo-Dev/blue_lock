// minimapa.js — Minimapa de la cancha (abajo al centro) con todos los jugadores
// Los puntos usan el color principal del uniforme de cada equipo; si ambos son parecidos, el rival toma un color contrastante.
// Tecla M o clic sobre el minimapa: mostrar / ocultar.
const Minimap = {
    canvas: null, ctx: null, visible: true, tick: 0, W: 190,
    palette: ['#ef4444', '#f59e0b', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#f8fafc', '#111827', '#eab308'],

    init() {
        const c = document.createElement('canvas');
        c.id = 'minimapCanvas';
        c.style.cssText = 'width:auto !important;height:auto !important;max-width:none;position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:35;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(6,20,14,.72);cursor:pointer;touch-action:manipulation;display:none';
        document.body.appendChild(c);
        c.addEventListener('click', () => { this.visible = !this.visible; });
        window.addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') this.visible = !this.visible; });
        this.canvas = c; this.ctx = c.getContext('2d');
    },

    hex(h) {
        h = (h || '#888888').replace('#', '');
        if (h.length === 3) h = h.split('').map(x => x + x).join('');
        const n = parseInt(h, 16) || 0;
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    dist(a, b) { const A = this.hex(a), B = this.hex(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); },

    // Devuelve {blue, red}: colores de uniforme, garantizando que sean distintos entre sí y del césped
    colors() {
        let b = KitSystem.getPrimaryColor(KitSystem.getActiveKitId('blue'), 'blue');
        let r = KitSystem.getPrimaryColor(KitSystem.getActiveKitId('red'), 'red');
        if (this.dist(b, r) < 110) {
            r = this.palette.filter(c => this.dist(c, b) > 150 && this.dist(c, '#15803d') > 90)
                .sort((x, y) => this.dist(y, b) - this.dist(x, b))[0] || '#f59e0b';
        }
        return { blue: b, red: r };
    },

    draw() {
        const c = this.canvas; if (!c) return;
        const inGame = !preMatchMenu.classList.contains('hidden') ? false : true;
        const show = this.visible && inGame && typeof players !== 'undefined' && players.length > 0 && !(typeof Replay !== 'undefined' && Replay.active);
        c.style.display = show ? 'block' : 'none';
        if (!show) return;
        if ((this.tick++ & 1) === 1) return;           // 30 fps bastan
        const W = this.W, H = Math.round(W * FIELD_HEIGHT / FIELD_WIDTH), pad = 6;
        if (c.width !== W + pad * 2 || c.height !== H + pad * 2) { c.width = W + pad * 2; c.height = H + pad * 2; c.style.setProperty('width', c.width + 'px', 'important'); c.style.setProperty('height', c.height + 'px', 'important'); }
        const ctx = this.ctx, sx = W / FIELD_WIDTH, sy = H / FIELD_HEIGHT;
        const X = x => pad + x * sx, Y = y => pad + y * sy;
        ctx.clearRect(0, 0, c.width, c.height);
        // cancha
        ctx.fillStyle = 'rgba(21,128,61,.35)'; ctx.fillRect(pad, pad, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
        ctx.strokeRect(pad, pad, W, H);
        ctx.beginPath(); ctx.moveTo(X(FIELD_WIDTH / 2), pad); ctx.lineTo(X(FIELD_WIDTH / 2), pad + H); ctx.stroke();
        ctx.beginPath(); ctx.arc(X(FIELD_WIDTH / 2), Y(FIELD_HEIGHT / 2), 18 * sx * 2, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(pad - 2, Y(GOAL_Y_START), 3, Y(GOAL_Y_END) - Y(GOAL_Y_START));
        ctx.fillRect(pad + W - 1, Y(GOAL_Y_START), 3, Y(GOAL_Y_END) - Y(GOAL_Y_START));
        // zonas de tiro (amarilla y verde) frente a cada portería
        [0, 1].forEach(side => {
            const yw = SHOT_ZONES.yellow * FIELD_WIDTH, gw = SHOT_ZONES.green * FIELD_WIDTH, gh = GOAL_WIDTH * 0.95;
            const x0 = side ? FIELD_WIDTH - yw : 0, x1 = side ? FIELD_WIDTH - gw : 0;
            ctx.fillStyle = 'rgba(250,204,21,.12)'; ctx.fillRect(X(x0), pad, yw * sx, H);
            ctx.fillStyle = 'rgba(74,222,128,.22)'; ctx.fillRect(X(x1), Y(FIELD_HEIGHT / 2 - gh), gw * sx, 2 * gh * sy);
        });
        // jugadores
        const col = this.colors();
        const dot = (p, color) => {
            const x = X(p.x), y = Y(p.y), r = p.isGK ? 3.4 : 4.3;
            ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
            ctx.fillStyle = color; ctx.fill();
            ctx.lineWidth = 1.2; ctx.strokeStyle = (this.hex(color).reduce((a, v) => a + v, 0) > 600) ? '#111827' : '#ffffff'; ctx.stroke();
            if (p.isGK) { ctx.beginPath(); ctx.arc(x, y, 1.3, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); }
        };
        players.forEach(p => { if (p.team === 'red') dot(p, col.red); });
        players.forEach(p => { if (p.team === 'blue') dot(p, col.blue); });
        // controlado: aro amarillo; quien tiene el balón: aro blanco más fino
        players.forEach(p => {
            if (p.isActive && !p.isGK) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 7, 0, 7); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke(); }
        });
        // balón
        if (typeof ball !== 'undefined' && ball) {
            ctx.beginPath(); ctx.arc(X(ball.x), Y(ball.y), 2.6, 0, 7);
            ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
        }
    }
};
Minimap.init();
