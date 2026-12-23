// materiales-uniformes.js — Geometrías, materiales compartidos y KitSystem (uniformes)

// ==========================================
// 6. GEOMETRÍAS Y MATERIALES COMPARTIDOS + KitSystem
// ==========================================
const SharedGeo = {
    torso: new THREE.BoxGeometry(1.15, 1.35, 0.65),
    pelvis: new THREE.BoxGeometry(1.1, 0.45, 0.62),
    benchPelvis: new THREE.BoxGeometry(1.1, 0.42, 0.65),
    benchTorso: new THREE.BoxGeometry(1.15, 1.32, 0.65),
    head: new THREE.SphereGeometry(0.48, 16, 16),
    benchHead: new THREE.SphereGeometry(0.47, 16, 16),
    hairSolid: new THREE.SphereGeometry(0.505, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairUnder: new THREE.SphereGeometry(0.515, 18, 14, 0, Math.PI * 2, 0.18, Math.PI * 0.52),
    hairTop: new THREE.SphereGeometry(0.525, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairGrad: new THREE.SphereGeometry(0.515, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    sideLock: new THREE.BoxGeometry(0.18, 0.28, 0.34),
    napeTips: new THREE.BoxGeometry(0.68, 0.22, 0.24),
    thigh: new THREE.BoxGeometry(0.42, 0.45, 0.45),
    calf: new THREE.BoxGeometry(0.36, 0.45, 0.38),
    boot: new THREE.BoxGeometry(0.38, 0.22, 0.58),
    // Extremidades redondeadas en dos tramos (muslo/pantorrilla, brazo/antebrazo) con articulación
    thighR: new THREE.BoxGeometry(0.42, 0.45, 0.45),
    calfR: new THREE.BoxGeometry(0.36, 0.45, 0.38),
    kneeBall: new THREE.BoxGeometry(0.37, 0.2, 0.42),     // cubo de articulación (estilo futbolito)
    bootR: new THREE.BoxGeometry(0.38, 0.22, 0.58),
    sleeveR: new THREE.BoxGeometry(0.34, 0.4, 0.36),
    forearmR: new THREE.BoxGeometry(0.28, 0.55, 0.3),
    elbowBall: new THREE.BoxGeometry(0.3, 0.2, 0.32),
    seatedThigh: new THREE.BoxGeometry(0.42, 0.38, 0.72),
    seatedCalf: new THREE.BoxGeometry(0.35, 0.78, 0.36),
    seatedBoot: new THREE.BoxGeometry(0.38, 0.22, 0.56),
    sleeve: new THREE.BoxGeometry(0.34, 0.4, 0.36),
    forearm: new THREE.BoxGeometry(0.28, 0.55, 0.3),
    seatedForearm: new THREE.BoxGeometry(0.28, 0.56, 0.3),
    activeRing: new THREE.RingGeometry(1.35, 1.65, 28),
    dribbleRing: new THREE.RingGeometry(1.75, 2.25, 28),
    aimArrow: new THREE.ConeGeometry(0.35, 0.9, 8)
};

const SharedMat = {
    boot: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
    gkGloves: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.4 }),
    activeRing: new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }),
    activeRingRed: new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
    dribbleRing: new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
    aimArrow: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    skins: {
        light: new THREE.MeshStandardMaterial({ color: 0xffdcc4, roughness: 0.6 }),
        tan: new THREE.MeshStandardMaterial({ color: 0xd49a6a, roughness: 0.6 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.6 })
    },
    hairCache: {}
};

function getSharedHairMaterial(colorHex) {
    if (!SharedMat.hairCache[colorHex]) {
        SharedMat.hairCache[colorHex] = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.73 });
    }
    return SharedMat.hairCache[colorHex];
}

const KitSystem = {
    currentKitId: 'bl_training_blue',
    rivalKitSelection: 'auto',
    rivalKitId: 'bl_training_red',
    sharedBaseLimbMat: null,
    materialCache: {},
    blManMaterialCache: {},

    // -----------------------------------------------------------------
    // CATÁLOGO DE UNIFORMES (edita/añade aquí)
    //  type: 'training' -> usa el patrón del traje de entrenamiento con base/seam
    //  type: 'club'     -> se dibuja en drawClubTorsoKit() según su id
    //  group: familia de color; "Automático" evita que el rival use la misma
    //  primary: color principal (marcador post-partido, formación, etc.)
    // -----------------------------------------------------------------
    catalog: {
        bl_training_blue:  { id: 'bl_training_blue',  name: 'Entrenamiento BL · Azul',  type: 'training', base: '#1d4ed8', seam: '#60a5fa', group: 'blue',  primary: '#2563eb' },
        bl_training_red:   { id: 'bl_training_red',   name: 'Entrenamiento BL · Rojo',  type: 'training', base: '#dc2626', seam: '#fca5a5', group: 'red',   primary: '#dc2626' },
        bl_training_white: { id: 'bl_training_white', name: 'Entrenamiento BL · Blanco', type: 'training', base: '#e5e7eb', seam: '#94a3b8', group: 'white', primary: '#f1f5f9', darkNumber: true },
        bl_training_black: { id: 'bl_training_black', name: 'Entrenamiento BL · Negro', type: 'training', base: '#111318', seam: '#475569', group: 'black', primary: '#111827' },
        bl_training_green: { id: 'bl_training_green', name: 'Entrenamiento BL · Verde', type: 'training', base: '#15803d', seam: '#86efac', group: 'green', primary: '#16a34a' },
        bl_eleven:  { id: 'bl_eleven',  name: 'Blue Lock Eleven', type: 'club', group: 'blue', primary: '#4f6fd8', numColor: '#1c2a6b', numStroke: 'rgba(170,190,255,0.6)',
                      limbs: { sleeve: '#4766d1', sleeveLine: '#2a3d93', leg: '#1c2a6b', legLine: '#4766d1' } },
        japan_u20:  { id: 'japan_u20',  name: 'Japón U-20',       type: 'club', group: 'white',     primary: '#f8fafc', numColor: '#111827', numStroke: 'rgba(255,255,255,0.9)' },
        bastard:    { id: 'bastard',    name: 'Bastard München',  type: 'club', group: 'red',       primary: '#991b1b' },
        pxg:        { id: 'pxg',        name: 'P.X.G',            type: 'club', group: 'black',     primary: '#0f172a' },
        barcha:     { id: 'barcha',     name: 'FC Barcha',        type: 'club', group: 'blue',      primary: '#0b1f5c' },
        ubers:      { id: 'ubers',      name: 'Ubers',            type: 'club', group: 'white',     primary: '#f8fafc', numColor: '#111827', numStroke: 'rgba(255,255,255,0.85)' },
        nigeria_u20: { id: 'nigeria_u20', name: 'Nigeria U-20',   type: 'club', group: 'green',     primary: '#16a34a', numColor: '#14532d', numStroke: 'rgba(255,255,255,0.9)',
                      limbs: { sleeve: '#16a34a', sleeveLine: '#f8fafc', leg: '#f8fafc', legLine: '#16a34a' } },
        francia_u20: { id: 'francia_u20', name: 'Francia U-20',   type: 'club', group: 'blue',      primary: '#1e2a6b', numColor: '#ffffff', numStroke: 'rgba(17,24,80,0.9)',
                      limbs: { sleeve: '#1e2a6b', sleeveLine: '#dc2626', leg: '#1e2a6b', legLine: '#dc2626' } },
        inglaterra_u20: { id: 'inglaterra_u20', name: 'Inglaterra U-20', type: 'club', group: 'white', primary: '#f8fafc', numColor: '#1e2a6b', numStroke: 'rgba(255,255,255,0.9)',
                      limbs: { sleeve: '#f8fafc', sleeveLine: '#1e2a6b', leg: '#f8fafc', legLine: '#1e2a6b' } },
        manshine:   { id: 'manshine',   name: 'Manshine City',    type: 'club', group: 'lightblue', primary: '#38bdf8', numColor: '#111827', numStroke: 'rgba(255,255,255,0.85)' }
    },

    // Rival "automático" para cada traje de entrenamiento (color que contrasta)
    trainingOpponents: {
        bl_training_blue: 'bl_training_red',
        bl_training_red: 'bl_training_blue',
        bl_training_white: 'bl_training_black',
        bl_training_black: 'bl_training_white',
        bl_training_green: 'bl_training_red'
    },

    // Compatibilidad con preferencias guardadas en versiones anteriores
    normalizeKitId(id, teamSide = 'blue') {
        if (id === 'bl_training') return teamSide === 'blue' ? 'bl_training_blue' : 'bl_training_red';
        return id;
    },

    isTrainingKit(kitId) {
        const k = this.catalog[kitId];
        return Boolean(k && k.type === 'training');
    },

    getActiveKitId(teamSide) {
        return teamSide === 'blue' ? this.currentKitId : this.rivalKitId;
    },

    getPrimaryColor(kitId, teamSide) {
        const k = this.catalog[kitId];
        if (k) return k.primary;
        return teamSide === 'blue' ? '#2563eb' : '#dc2626';
    },

    rerollRival: true,

    // Llamado al iniciar un partido nuevo
    newMatch() {
        this.rerollRival = true;
    },

    assignRivalKit() {
        const sel = this.rivalKitSelection;
        if (sel && sel !== 'auto' && this.catalog[sel] && sel !== this.currentKitId) {
            this.rivalKitId = sel;
            return;
        }
        // Automático: si juegas con traje de entrenamiento, el rival usa el de color contrario
        if (this.trainingOpponents[this.currentKitId]) {
            this.rivalKitId = this.trainingOpponents[this.currentKitId];
            return;
        }
        // Si no, un club al azar que no choque de color con el tuyo.
        // Se conserva durante todo el partido (no cambia después de cada gol).
        const myGroup = (this.catalog[this.currentKitId] || {}).group;
        const keep = this.catalog[this.rivalKitId];
        if (!this.rerollRival && keep && keep.type === 'club' && keep.id !== this.currentKitId && keep.group !== myGroup) return;
        this.rerollRival = false;
        const clubKits = Object.values(this.catalog)
            .filter(k => k.type === 'club' && k.id !== this.currentKitId && k.group !== myGroup)
            .map(k => k.id);
        this.rivalKitId = clubKits[Math.floor(Math.random() * clubKits.length)] || 'bastard';
    },

    // Colores de portero que no se confunden con ninguno de los dos uniformes
    getGoalkeeperColors(teamSide) {
        const options = teamSide === 'blue'
            ? [{ base: '#059669', seam: '#6ee7b7', group: 'green' }, { base: '#7c3aed', seam: '#c4b5fd', group: 'purple' }]
            : [{ base: '#d97706', seam: '#fde68a', group: 'yellow' }, { base: '#db2777', seam: '#f9a8d4', group: 'pink' }];
        const used = [
            (this.catalog[this.currentKitId] || {}).group,
            (this.catalog[this.rivalKitId] || {}).group
        ];
        return options.find(o => !used.includes(o.group)) || options[0];
    },

    getSharedBaseLimbMaterial() {
        if (!this.sharedBaseLimbMat) {
            const c = document.createElement('canvas');
            c.width = 128;
            c.height = 128;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#14161f';
            ctx.fillRect(0, 0, 128, 128);
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, 22);
            ctx.lineTo(128, 22);
            ctx.moveTo(18, 0);
            ctx.lineTo(110, 128);
            ctx.moveTo(110, 0);
            ctx.lineTo(18, 128);
            ctx.stroke();

            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 4;
            this.sharedBaseLimbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
        }
        return this.sharedBaseLimbMat;
    },
    // Material de brazos/piernas con color propio (mismo patrón de líneas que el traje base)
    limbMatCache: {},
    getLimbMaterial(base, line) {
        const key = base + line;
        if (!this.limbMatCache[key]) {
            const c = document.createElement('canvas');
            c.width = 128;
            c.height = 128;
            const ctx = c.getContext('2d');
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, 128, 128);
            ctx.strokeStyle = line;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, 22);
            ctx.lineTo(128, 22);
            ctx.stroke();
            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 4;
            this.limbMatCache[key] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
        }
        return this.limbMatCache[key];
    },

    // Dibuja el patrón geométrico del traje de entrenamiento de Blue Lock
    drawBlueLockTrainingPattern(ctx, w, h, baseColor, lineColor, isBack = false) {
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Costuras poligonales características del traje Blue Lock
        ctx.beginPath();
        ctx.moveTo(w * 0.28, 0);
        ctx.lineTo(w * 0.5, h * 0.16);
        ctx.lineTo(w * 0.72, 0);

        ctx.moveTo(w * 0.5, h * 0.16);
        ctx.lineTo(w * 0.5, h * 0.94);

        ctx.moveTo(0, h * 0.22);
        ctx.lineTo(w * 0.5, h * 0.38);
        ctx.lineTo(w, h * 0.22);

        ctx.moveTo(w * 0.14, h * 0.06);
        ctx.lineTo(w * 0.14, h * 0.94);
        ctx.moveTo(w * 0.86, h * 0.06);
        ctx.lineTo(w * 0.86, h * 0.94);

        ctx.moveTo(0, h * 0.88);
        ctx.lineTo(w * 0.5, h * 0.55);
        ctx.lineTo(w, h * 0.88);

        ctx.moveTo(0, h * 0.95);
        ctx.lineTo(w, h * 0.95);
        ctx.stroke();

        // Pequeño escudo pentagonal de Blue Lock en el pecho izquierdo
        if (!isBack) {
            const bx = w * 0.74;
            const by = h * 0.24;
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                const px = bx + Math.cos(a) * 14;
                const py = by + Math.sin(a) * 14;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    },

    // Diseño de torsos de clubes y selecciones sobre el traje base
    drawClubTorsoKit(ctx, w, h, kitId, isBack = false) {
        if (kitId === 'bl_eleven') {
            // Basado en la imagen oficial: azul medio, hombros/cuello azul marino,
            // panel central más claro con silueta de estrella y escudo amarillo
            const navy = '#1c2a6b', body = '#4f6fd8', light = '#6a86e6', star = '#3a57c4';
            ctx.fillStyle = body;
            ctx.fillRect(0, 0, w, h);
            // Panel central claro (forma de escudo que baja desde el cuello)
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.moveTo(w * 0.24, h * 0.1);
            ctx.lineTo(w * 0.76, h * 0.1);
            ctx.lineTo(w * 0.7, h * 0.92);
            ctx.lineTo(w * 0.3, h * 0.92);
            ctx.closePath();
            ctx.fill();
            // Hombros azul marino que bajan en diagonal hacia los costados
            ctx.fillStyle = navy;
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.12, h * 0.2); ctx.lineTo(0, h * 0.42);
            ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(w, 0); ctx.lineTo(w * 0.64, 0); ctx.lineTo(w * 0.88, h * 0.2); ctx.lineTo(w, h * 0.42);
            ctx.closePath(); ctx.fill();
            // Cuello alto azul marino
            ctx.fillRect(w * 0.3, 0, w * 0.4, h * 0.06);
            ctx.beginPath();
            ctx.moveTo(w * 0.38, h * 0.06); ctx.lineTo(w * 0.5, h * 0.13); ctx.lineTo(w * 0.62, h * 0.06);
            ctx.closePath(); ctx.fill();
            // Silueta de estrella/pentágono sutil al centro
            ctx.strokeStyle = star;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.13);
            ctx.lineTo(w * 0.5, h * 0.3);
            ctx.moveTo(w * 0.3, h * 0.38); ctx.lineTo(w * 0.5, h * 0.3); ctx.lineTo(w * 0.7, h * 0.38);
            ctx.moveTo(w * 0.36, h * 0.85); ctx.lineTo(w * 0.5, h * 0.66); ctx.lineTo(w * 0.64, h * 0.85);
            ctx.stroke();
            // Ribete inferior azul marino
            ctx.fillStyle = navy;
            ctx.fillRect(0, h * 0.95, w, h * 0.05);
            // Escudo amarillo/verde en el pecho izquierdo del jugador (solo al frente)
            if (isBack) return;
            const cx = w * 0.76, cy = h * 0.28;
            ctx.fillStyle = '#eab308';
            ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = navy; ctx.lineWidth = 3; ctx.stroke();
            ctx.fillStyle = '#4d7c0f';
            ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
        } else if (kitId === 'japan_u20') {
            // Blanco con franjas rojas gruesas y líneas negras finas; cuello y hombros negros
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, w, h * 0.08);
            ctx.beginPath();
            ctx.moveTo(w * 0.36, 0);
            ctx.lineTo(w * 0.5, h * 0.15);
            ctx.lineTo(w * 0.64, 0);
            ctx.closePath();
            ctx.fill();
            [0.16, 0.84].forEach(fx => {
                const x = w * fx;
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(x - 13, 0, 26, h);           // franja roja
                ctx.fillStyle = '#111827';
                ctx.fillRect(x - 21, 0, 4, h);            // línea negra a cada lado
                ctx.fillRect(x + 17, 0, 4, h);
            });
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, h * 0.93, w, h * 0.07);       // ribete inferior negro
            // Bandera de Japón en el pecho izquierdo (solo al frente)
            if (isBack) return;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.fillRect(w * 0.66, h * 0.2, 30, 20);
            ctx.strokeRect(w * 0.66, h * 0.2, 30, 20);
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(w * 0.66 + 15, h * 0.2 + 10, 6, 0, Math.PI * 2);
            ctx.fill();
        } else if (kitId === 'bastard') {
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, 56, h);
            ctx.fillRect(w - 56, 0, 56, h);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(56, 0, 10, h);
            ctx.fillRect(w - 66, 0, 10, h);
        } else if (kitId === 'pxg') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(w * 0.38, 0, w * 0.24, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(w * 0.43, 0, w * 0.14, h);
        } else if (kitId === 'barcha') {
            // Franjas HORIZONTALES azul oscuro y grana
            ctx.fillStyle = '#0b1f5c';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#a50044';
            const band = h / 7;
            for (let i = 1; i < 7; i += 2) ctx.fillRect(0, i * band, w, band);
        } else if (kitId === 'ubers') {
            // Franjas verticales anchas blanco/negro: lados negros, banda central negra, blancas entre medio
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, w * 0.2, h);
            ctx.fillRect(w * 0.4, 0, w * 0.2, h);
            ctx.fillRect(w * 0.8, 0, w * 0.2, h);
            ctx.fillRect(0, h * 0.44, w, h * 0.12);   // franja horizontal central (frente y espalda)
        } else if (kitId === 'inglaterra_u20') {
            // Blanco, cuello y costuras raglan azul marino, cruz roja (doble línea) y escudo; la espalda solo lleva las costuras
            const navy = '#1e2a6b', red = '#dc2626';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            if (!isBack) {
                ctx.fillStyle = red;
                ctx.fillRect(0, h * 0.17, w, 6); ctx.fillRect(0, h * 0.17 + 11, w, 6);          // barra horizontal
                const cx = w * 0.62 + 8.5, cy = h * 0.17 + 8.5;                                  // punto donde se cruzan las barras
                ctx.fillRect(w * 0.62, 0, 6, h); ctx.fillRect(w * 0.62 + 11, 0, 6, h);          // barra vertical
                // escudo centrado EXACTAMENTE en el cruce (las barras pasan por detrás)
                const sx = cx, sy = cy - 4;
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = red; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(sx - 15, sy - 17); ctx.lineTo(sx + 15, sy - 17); ctx.lineTo(sx + 15, sy + 8); ctx.quadraticCurveTo(sx, sy + 28, sx - 15, sy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = navy; ctx.fillRect(sx - 8, sy - 9, 16, 10);
            }
            // costuras raglan azul marino (curvas desde el cuello hacia los costados)
            ctx.strokeStyle = navy; ctx.lineWidth = 9; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(w * 0.04, 0); ctx.quadraticCurveTo(w * 0.02, h * 0.55, w * 0.10, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(w * 0.96, 0); ctx.quadraticCurveTo(w * 0.98, h * 0.55, w * 0.90, h); ctx.stroke();
            ctx.fillStyle = navy; ctx.fillRect(0, 0, w, h * 0.06);                                // cuello
        } else if (kitId === 'francia_u20') {
            // Azul marino, cuello rojo, costuras rojas de hombro con 3 rayas y gallo blanco
            ctx.fillStyle = '#1e2a6b';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(0, 0, w, h * 0.07);
            ctx.fillRect(0, 0, 14, h * 0.45);
            ctx.fillRect(w - 14, 0, 14, h * 0.45);
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(14, h * 0.10 + i * 16, 26, 7);
                ctx.fillRect(w - 40, h * 0.10 + i * 16, 26, 7);
            }
            if (!isBack) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.ellipse(w * 0.70, h * 0.22, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(w * 0.70 + 4, h * 0.22 - 14, 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#facc15';
                ctx.fillRect(w * 0.26, h * 0.16, 18, 24);
            }
        } else if (kitId === 'nigeria_u20') {
            // Franjas diagonales anchas verde / blanco
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.rotate(-Math.PI / 4.2);
            ctx.fillStyle = '#16a34a';
            const sw = 40;
            for (let i = -8; i <= 8; i += 2) ctx.fillRect(i * sw - sw / 2, -w, sw, w * 2);
            ctx.restore();
        } else if (kitId === 'manshine') {
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 16, w, 16);
        }
    },

    createTorsoTexture(kitId, isGK, teamSide, numberText, isBack) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');

        const kit = this.catalog[kitId] || this.catalog.bl_training_blue;
        let numColor = '#ffffff';
        let numStroke = 'rgba(0, 0, 0, 0.8)';

        if (isGK) {
            const gk = this.getGoalkeeperColors(teamSide);
            this.drawBlueLockTrainingPattern(ctx, 256, 256, gk.base, gk.seam, isBack);
        } else if (kit.type === 'training') {
            this.drawBlueLockTrainingPattern(ctx, 256, 256, kit.base, kit.seam, isBack);
            if (kit.darkNumber) {
                numColor = '#111827';
                numStroke = 'rgba(255,255,255,0.85)';
            }
        } else {
            this.drawClubTorsoKit(ctx, 256, 256, kit.id, isBack);
            if (kit.numColor) numColor = kit.numColor;
            if (kit.numStroke) numStroke = kit.numStroke;
        }

        // Dorsal en pecho y espalda
        if (numberText !== null && numberText !== undefined) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (isBack) {
                ctx.font = '900 128px Inter, Arial, sans-serif';
                ctx.lineWidth = 10;
                ctx.strokeStyle = numStroke;
                ctx.strokeText(String(numberText), 128, 134);
                ctx.fillStyle = numColor;
                ctx.fillText(String(numberText), 128, 134);
            } else {
                ctx.font = '900 66px Inter, Arial, sans-serif';
                ctx.lineWidth = 6;
                ctx.strokeStyle = numStroke;
                ctx.strokeText(String(numberText), 128, 122);
                ctx.fillStyle = numColor;
                ctx.fillText(String(numberText), 128, 122);
            }
            ctx.restore();
        }

        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        return tex;
    },

    buildPlayerMaterials(charData, isGK, teamSide) {
        const activeKitId = this.getActiveKitId(teamSide);
        // El color del portero depende de ambos uniformes, por eso va en la llave
        const gkKey = isGK ? 'gk_' + this.getGoalkeeperColors(teamSide).base : 'fld';
        const cacheKey = `${activeKitId}_${teamSide}_${gkKey}_${charData.num}`;
        if (this.materialCache[cacheKey]) {
            return this.materialCache[cacheKey];
        }

        const plainTex = this.createTorsoTexture(activeKitId, isGK, teamSide, null, false);
        const frontTex = this.createTorsoTexture(activeKitId, isGK, teamSide, charData.num, false);
        const backTex = this.createTorsoTexture(activeKitId, isGK, teamSide, charData.num, true);

        const sideMat = new THREE.MeshStandardMaterial({ map: plainTex, roughness: 0.48 });
        const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.48 });
        const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.48 });
        const baseLimbMat = this.getSharedBaseLimbMaterial();
        // Algunos uniformes (p. ej. Blue Lock Eleven) tienen mangas/piernas de color propio
        const kitDef = this.catalog[activeKitId];
        const limbs = (!isGK && kitDef && kitDef.limbs) ? kitDef.limbs : null;

        const bundle = {
            torsoMaterials: [sideMat, sideMat, sideMat, sideMat, frontMat, backMat],
            sleeveMat: limbs ? this.getLimbMaterial(limbs.sleeve, limbs.sleeveLine) : baseLimbMat,
            legMat: limbs ? this.getLimbMaterial(limbs.leg, limbs.legLine) : baseLimbMat,
            isFullBodysuit: true
        };
        this.materialCache[cacheKey] = bundle;
        return bundle;
    },

    // Colores del traje del Blue Lock Man: si su equipo usa traje de entrenamiento, el mismo; si no, azul/rojo
    getBlueLockManColors(teamSide) {
        const kit = this.catalog[this.getActiveKitId(teamSide)];
        if (kit && kit.type === 'training') return { base: kit.base, seam: kit.seam };
        return teamSide === 'blue'
            ? { base: '#1d4ed8', seam: '#60a5fa' }
            : { base: '#dc2626', seam: '#fca5a5' };
    },

    // Textura facial del Blue Lock Man: patrón del traje de entrenamiento + pentágono con pentágono invertido hueco
    createBlueLockManFaceTexture(teamSide) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');

        const suit = this.getBlueLockManColors(teamSide);
        const baseSuitColor = suit.base;
        const seamColor = suit.seam;
        // Emblema rojo, salvo que el traje sea rojo (entonces celeste)
        const symbolColor = (this.catalog[this.getActiveKitId(teamSide)] || {}).group === 'red' || baseSuitColor === '#dc2626' ? '#38bdf8' : '#ef4444';

        // Patrón geométrico del traje de entrenamiento en toda la cabeza
        this.drawBlueLockTrainingPattern(ctx, 256, 256, baseSuitColor, seamColor, true, false);

        // Emblema facial orientado hacia +Z (u = 0.25 -> x = 64 en SphereGeometry estándar)
        const cx = 64;
        const cy = 128;
        ctx.save();
        // Pentágono exterior grande apuntando hacia arriba
        const outerR = 34;
        ctx.fillStyle = symbolColor;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const px = cx + Math.cos(ang) * outerR;
            const py = cy + Math.sin(ang) * outerR;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Pentágono interior pequeño invertido (upside down) del mismo color del traje para efecto hueco
        const innerR = 14;
        ctx.fillStyle = baseSuitColor;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const ang = Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const px = cx + Math.cos(ang) * innerR;
            const py = cy + Math.sin(ang) * innerR;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        return tex;
    },

    // Materiales del Blue Lock Man cubriendo todo el cuerpo con el mismo patrón de entrenamiento
    buildBlueLockManMaterials(teamSide) {
        const cacheKey = teamSide + '_' + this.getActiveKitId(teamSide);
        if (this.blManMaterialCache[cacheKey]) {
            return this.blManMaterialCache[cacheKey];
        }

        const suit = this.getBlueLockManColors(teamSide);
        const baseSuitColor = suit.base;
        const seamColor = suit.seam;

        const bodyCanvas = document.createElement('canvas');
        bodyCanvas.width = 256;
        bodyCanvas.height = 256;
        const bCtx = bodyCanvas.getContext('2d');
        this.drawBlueLockTrainingPattern(bCtx, 256, 256, baseSuitColor, seamColor, true, false);
        const bodyTex = new THREE.CanvasTexture(bodyCanvas);
        bodyTex.anisotropy = 4;

        const faceTex = this.createBlueLockManFaceTexture(teamSide);

        const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.42, metalness: 0.1 });
        const headMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.1 });

        const bundle = { bodyMat, headMat };
        this.blManMaterialCache[cacheKey] = bundle;
        return bundle;
    }
};
