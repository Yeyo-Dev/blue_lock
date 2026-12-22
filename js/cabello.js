// cabello.js — Construcción de cabello 3D

// ==========================================
// 7. CONSTRUCCIÓN DE CABELLO 3D (SÓLIDO, POR CAPAS Y DEGRADADO)
// ==========================================
function createGradientHairTexture(topColor, bottomColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 18, 0, 118);
    grad.addColorStop(0.0, topColor);
    grad.addColorStop(0.55, topColor);
    grad.addColorStop(1.0, bottomColor);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
}

// ============================================================
// Peinados por forma (se suman a los estilos de color solid / layered / gradient)
// El asignamiento está en HAIR_SHAPE_BY_ID para no tocar jugadores-datos.js.
// También se puede poner `hairShape: '...'` directo en el personaje.
// Formas: swept, medium, fluffy, bun, mohawk_mullet
// ============================================================
const HAIR_SHAPE_BY_ID = {
    // ---- Lote 1: Maestros ----
    lavinho:  'mohawk_mullet',  // wiki: mullet con cortes laterales a cuadros, cresta decolorada
    gaga_fw:  'bun',            // wiki: pelo largo negro en chongo, teñido plata
    gaga_gk:  'bun',
    cavasoz:  'fluffy',         // wiki: corto, esponjoso y despeinado, degradado pastel
    luna:     'slick',          // referencia: rubio, copete hacia atrás y un mechón largo al costado
    sae:      'spiky_book_side', // libro con raya al lado + picos hacia atrás + mechones laterales
    ness:     'messy_bob',      // referencia: flequillo ladeado, puntas hacia afuera, mechón arriba
    teddy:    'messy'           // referencia: despeinado, puntas verde-agua y blancas
};
// ---- Lote 2 ----
Object.assign(HAIR_SHAPE_BY_ID, {
    kaiser: 'book', nanase: 'book', snuffy: 'book',     // raya al centro, cortinas a los lados ("libro abierto")
    prince: 'book_wavy',                                // igual, ondulado
    barou: 'spiky_red',                                 // picos altos hacia arriba/atrás con franjas rojas
    reo: 'book', hugo: 'book_side',
    yukimiya: 'book_side', kira: 'book_side', blake: 'book_side', sendo: 'slick_long', lorenzo: 'book_side_long', aiku: 'messy_nape', nio: 'long_nape', lockhart: 'spiky_crown', kurona: 'braid', imamura: 'book_side_slim', kitsunezato: 'strip_top', neru: 'spiky_crown', raichi: 'short_messy', wakatsuki: 'wavy_ahoge', hayate: 'spiky_wild', onazi: 'twin_buns',           // libro con la raya cargada a un lado
    karasu: 'spiky_top', zantetsu: 'spiky_top', otoya: 'side_bang', shidou: 'spiky_swept', bachira: 'bachira_nape',
    kunigami: 'spiky_all',                              // todo picos
    chigiri: 'long_loose', aryu: 'long_loose'           // largo y suelto por detrás
});
Object.assign(HAIR_SHAPE_BY_ID, { renoir: 'braid', hermes: 'book_side_long', gabin: 'slick', delon: 'long_loose', bats: 'bun', camus: 'spiky_crown', leyden: 'long_loose', chapa: 'fluffy' });
HAIR_SHAPE_BY_ID.gaga_fw = 'topknot';
HAIR_SHAPE_BY_ID.gaga_gk = 'topknot';

// Colores de cabello corregidos según las imágenes de referencia (solo visual, no toca jugadores-datos.js)
const HAIR_COLOR_BY_ID = {
    // La capa de color secundario solo va en el mechón, no en toda la cúpula:
    barou:   { hairStyle: 'solid' },
    otoya:   { hairStyle: 'solid' },
    shidou:  { hairStyle: 'solid' },
    bachira: { hairStyle: 'solid' },
    kurona:  { hair: '#ee7f96', hairStyle: 'solid' },
    imamura: { hair: '#8a5a3c', hairStyle: 'solid' },
    kitsunezato: { hair: '#d9824a', hairStyle: 'solid' },
    neru:    { hair: '#b8c3d6', hairStyle: 'solid' },
    raichi:  { hair: '#dcc77a', hairStyle: 'solid' },
    aiku:    { hair: '#2a2a6a', hairSecondary: '#7ed321', hairStyle: 'solid' },
    lavinho: { hair: '#1c1917', hairSecondary: '#eddcaa' },
    karasu:  { hair: '#2b1646', hairSecondary: '#5b2f8a', hairStyle: 'solid' },
    sae:   { hair: '#b9617f', hairSecondary: '#6e2f48', hairStyle: 'solid' },
    teddy: { hair: '#2fc4be', hairSecondary: '#f1fffe', hairStyle: 'gradient' },
    ness:  { hair: '#c8bbb3', hairSecondary: '#b3187f', hairStyle: 'gradient' },
    luna:  { hair: '#e8d79c', hairSecondary: '#cdb56c', hairStyle: 'solid' },
    wakatsuki: { hair: '#3f4a3a', hairSecondary: '#2f3a2e', hairStyle: 'solid' },
    hayate: { hair: '#efe6a4', hairSecondary: '#d9cd7e', hairStyle: 'solid' }
};

const HairGeo = {
    fringe: new THREE.BoxGeometry(0.6, 0.13, 0.24),
    bang: new THREE.BoxGeometry(0.2, 0.32, 0.1),
    curtain: new THREE.BoxGeometry(0.8, 0.5, 0.2),
    lock: new THREE.BoxGeometry(0.14, 0.4, 0.3),
    bun: new THREE.SphereGeometry(0.21, 10, 8),
    band: new THREE.TorusGeometry(0.17, 0.035, 6, 14),
    tuft: new THREE.SphereGeometry(0.17, 8, 6),
    crest: new THREE.BoxGeometry(0.15, 0.2, 0.17),
    mullet: new THREE.BoxGeometry(0.52, 0.5, 0.16),
    sidePlate: new THREE.PlaneGeometry(0.34, 0.26),
    longLock: new THREE.BoxGeometry(0.1, 0.62, 0.14),
    spike: (() => { const g = new THREE.ConeGeometry(0.11, 0.42, 6); g.translate(0, 0.21, 0); return g; })(),
    headband: new THREE.TorusGeometry(0.49, 0.03, 6, 26),
    knot: (() => { const g = new THREE.ConeGeometry(0.15, 0.62, 8); g.translate(0, 0.31, 0); return g; })()
};
const _AXIS_Y = new THREE.Vector3(0, 1, 0);
// Pieza que sale de la superficie de la cabeza en la dirección (dx,dy,dz)
function _radial(group, geo, mat, H, dx, dy, dz, scale = 1, push = 0.44) {
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(dir.x * push, H + 0.03 + dir.y * push, dir.z * push);
    m.quaternion.setFromUnitVectors(_AXIS_Y, dir);
    m.scale.setScalar(scale);
    group.add(m);
    return m;
}
const _hairTexCache = {};
function checkerHairMaterial(c1, c2) {
    const key = `chk_${c1}_${c2}`;
    if (_hairTexCache[key]) return _hairTexCache[key];
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const g = cv.getContext('2d');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? c1 : c2; g.fillRect(x * 16, y * 16, 16, 16); }
    const tex = new THREE.CanvasTexture(cv);
    return (_hairTexCache[key] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }));
}

function _hairMesh(group, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
}

const HAIR_SHAPES = {
    // Lados cortos, copete largo y flequillo caído hacia un costado
    swept(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, -0.06, H + 0.30, 0.31, 0.85, 0, 0.38);
        _hairMesh(group, HairGeo.bang, m2, -0.30, H + 0.10, 0.40, 0.15, 0, 0.18);
        _hairMesh(group, HairGeo.fringe, m1, 0.12, H + 0.38, 0.10, 0.25, 0, 0.3);   // volumen del copete
    },
    // Pelo medio: cortina trasera, mechones laterales y flequillo ladeado
    medium(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.12, -0.36);
        [-0.41, 0.41].forEach(sx => _hairMesh(group, HairGeo.lock, m2, sx, H - 0.1, -0.05));
        _hairMesh(group, HairGeo.fringe, m1, 0.05, H + 0.29, 0.32, 0.8, 0, -0.25);
    },
    // Corto, esponjoso y despeinado: mechones esféricos alrededor de la cabeza
    fluffy(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        const tufts = [
            [0, 0.50, 0.05, 1.0, m1], [-0.26, 0.44, 0.15, 0.85, m1], [0.27, 0.45, 0.12, 0.85, m1], [0, 0.42, -0.25, 0.9, m1],
            [-0.40, 0.22, 0.05, 0.8, m2], [0.40, 0.22, 0.0, 0.8, m2], [-0.30, 0.18, -0.32, 0.8, m2], [0.30, 0.2, -0.32, 0.8, m2],
            [0, 0.12, -0.44, 0.9, m2], [-0.20, 0.38, 0.38, 0.65, m1], [0.22, 0.36, 0.38, 0.6, m2]
        ];
        tufts.forEach(([x, y, z, sc, mat]) => {
            const t = _hairMesh(group, HairGeo.tuft, mat, x, H + y, z);
            t.scale.setScalar(sc);
        });
    },
    // Pelo largo recogido en chongo con liga
    bun(group, H, c1, c2) {
        const m2 = getSharedHairMaterial(c2);
        const ivy = getSharedHairMaterial('#4d7c0f');
        _hairMesh(group, HairGeo.bun, m2, 0, H + 0.56, -0.16);
        _hairMesh(group, HairGeo.band, ivy, 0, H + 0.42, -0.14, Math.PI / 2 - 0.35, 0, 0);
        _hairMesh(group, HairGeo.curtain, getSharedHairMaterial(c1), 0, H - 0.05, -0.38).scale.set(0.7, 0.5, 0.6);   // nuca
    }
};

Object.assign(HAIR_SHAPES, {
    // Corto, puntas hacia atrás y mechones laterales (Sae)
    spiky_back(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [[0, 1, -0.45, 1.15, m1], [-0.5, 0.9, -0.4, 1.0, m1], [0.5, 0.9, -0.4, 1.0, m1], [0, 0.95, 0.15, 0.85, m1],
         [-0.85, 0.5, -0.45, 0.95, m1], [0.85, 0.5, -0.45, 0.95, m1], [0, 0.45, -1, 1.0, m2], [-0.55, 0.4, -0.9, 0.9, m2],
         [0.55, 0.4, -0.9, 0.9, m2], [-0.3, 0.7, -0.75, 1.0, m1], [0.3, 0.7, -0.75, 1.0, m1]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc));
        [-0.44, 0.44].forEach(sx => _hairMesh(group, HairGeo.longLock, m2, sx, H - 0.14, 0.14, 0, 0, sx * -0.12));
    },
    // Despeinado en todas direcciones con mechones al frente (Teddy)
    messy(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        const dirs = [[0, 1, 0.1], [-0.6, 0.85, 0.2], [0.6, 0.85, 0.2], [-0.35, 0.95, -0.35], [0.4, 0.95, -0.3], [-0.9, 0.5, 0], [0.9, 0.5, 0.05],
            [-0.8, 0.45, -0.5], [0.8, 0.45, -0.5], [0, 0.6, -1], [-0.45, 0.5, -0.85], [0.45, 0.5, -0.85], [-0.2, 0.9, 0.55], [0.25, 0.9, 0.5]];
        dirs.forEach(([x, y, z], i) => _radial(group, HairGeo.spike, i % 2 ? m1 : m2, H, x + (y > 0.8 ? 0.45 : 0.15), y, z, 0.95 + (i % 3) * 0.12));   // despeinado hacia un lado
        [[0, 0.42, 1, 0.8], [-0.42, 0.4, 0.9, 0.75], [0.42, 0.4, 0.9, 0.75]].forEach(([x, y, z, sc]) => _radial(group, HairGeo.spike, m2, H, x, y, z, sc, 0.46));
    },
    // Chongo alto con puntas sueltas y mechones largos al frente (Gagamaru)
    topknot(group, H, c1, c2) {
        const m2 = getSharedHairMaterial(c2), dark = getSharedHairMaterial('#3f1d1d');
        _radial(group, HairGeo.knot, m2, H, 0, 1, -0.3, 1.0, 0.42);
        _radial(group, HairGeo.spike, m2, H, -0.55, 1, -0.45, 0.9, 0.7);
        _radial(group, HairGeo.spike, m2, H, 0.55, 1, -0.45, 0.9, 0.7);
        _hairMesh(group, HairGeo.band, dark, 0, H + 0.45, -0.15, Math.PI / 2 - 0.3, 0, 0);
        [-0.43, 0.43].forEach(sx => _hairMesh(group, HairGeo.longLock, m2, sx, H - 0.2, 0.17));
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.2, -0.38).scale.set(0.7, 0.55, 0.6);
    },
    // Melena corta ladeada: flequillo sobre un ojo, puntas hacia afuera y un mechón arriba (Ness)
    messy_bob(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.12, -0.36);
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m2, sx * 0.42, H - 0.12, -0.02, 0, 0, sx * -0.3));
        _hairMesh(group, HairGeo.fringe, m1, 0.1, H + 0.27, 0.33, 0.9, 0, -0.35).scale.set(1.15, 1, 1);
        _hairMesh(group, HairGeo.bang, m2, 0.2, H + 0.04, 0.43, 0.1, 0, -0.1).scale.set(1.3, 1, 1);
        _radial(group, HairGeo.spike, m1, H, 0.05, 1, 0.25, 0.6, 0.5);
    },
    // Copete peinado hacia atrás con un mechón largo al costado (Luna)
    slick(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.36, 0.14, -0.55, 0, 0).scale.set(0.9, 1.15, 1.0);
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.47, -0.08, -0.25, 0, 0).scale.set(0.85, 1.2, 1.0);
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.1, -0.38).scale.set(0.75, 0.6, 0.6);
        _hairMesh(group, HairGeo.longLock, m1, 0.3, H + 0.02, 0.45, 0.05, 0, 0.1);
        _hairMesh(group, HairGeo.longLock, m2, 0.42, H - 0.12, 0.28);
    }
});

Object.assign(HAIR_SHAPES, {
    // "Libro abierto": raya al centro y dos cortinas que caen a los lados de la frente
    book(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.fringe, m1, sx * 0.19, H + 0.26, 0.33, 0.9, 0, sx * -0.5).scale.set(0.62, 1.1, 1);
            _hairMesh(group, HairGeo.bang, m1, sx * 0.30, H + 0.03, 0.40, 0.12, 0, sx * -0.12).scale.set(0.9, 1.05, 1);
            _hairMesh(group, HairGeo.lock, m2, sx * 0.43, H - 0.1, -0.02);
        });
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.1, -0.37).scale.set(0.85, 0.6, 0.6);
    },
    // Variante ondulada: mismo corte con ondas en las puntas
    book_wavy(group, H, c1, c2) {
        HAIR_SHAPES.book(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [-1, 1].forEach(sx => {
            [[0.30, 0.12, 0.43, 0.7], [0.38, -0.06, 0.34, 0.75], [0.46, -0.16, 0.14, 0.8], [0.46, -0.2, -0.12, 0.8]].forEach(([x, y, z, sc], i) => {
                const t = _hairMesh(group, HairGeo.tuft, i % 2 ? m2 : m1, sx * x, H + y, z); t.scale.setScalar(sc);
            });
        });
        [[-0.3, -0.28, -0.42], [0, -0.34, -0.46], [0.3, -0.28, -0.42], [-0.15, 0.2, -0.46], [0.15, 0.2, -0.46]].forEach(([x, y, z]) => {
            const t = _hairMesh(group, HairGeo.tuft, m2, x, H + y, z); t.scale.set(0.9, 0.9, 0.8);
        });
        [-0.14, 0.14].forEach(x => { const t = _hairMesh(group, HairGeo.tuft, m1, x, H + 0.5, 0.1); t.scale.set(1, 0.7, 1.1); });
    },
    // Peinado de atrás hacia delante; al frente mechones pegados que apuntan arriba, uno rojo (Barou)
    forward_spike(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), red = getSharedHairMaterial(c2);
        [[-0.32, 0.5, -0.30], [0, 0.55, -0.28], [0.32, 0.5, -0.30], [-0.18, 0.55, -0.05], [0.18, 0.55, -0.05]].forEach(([x, y, z]) => {
            const sp = _hairMesh(group, HairGeo.spike, m1, x, H + y, z, 1.15, 0, 0); sp.scale.set(1.2, 1.3, 1.2);
        });
        [[-0.12, 0.9, 1.2], [0, 1.05, 1.3], [0.12, 0.9, 1.2]].forEach(([x, hh, sc], i) => {
            const sp = _radial(group, HairGeo.spike, i === 1 ? red : m1, H, x * 1.5, 1, 0.55, sc, 0.43);
            sp.scale.set(0.8, hh * 1.2, 0.8);
        });
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.05, -0.38).scale.set(0.8, 0.45, 0.6);
    },
    // Todo picos (Kunigami)
    spiky_all(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        const dirs = [[0, 1, 0], [-0.5, 0.9, 0.1], [0.5, 0.9, 0.1], [-0.3, 0.9, -0.4], [0.3, 0.9, -0.4], [0, 0.8, 0.5], [-0.35, 0.8, 0.5], [0.35, 0.8, 0.5],
            [-0.9, 0.55, 0], [0.9, 0.55, 0], [-0.85, 0.5, -0.45], [0.85, 0.5, -0.45], [-0.6, 0.45, -0.8], [0.6, 0.45, -0.8], [0, 0.5, -1],
            [-0.85, 0.25, 0.25], [0.85, 0.25, 0.25], [-0.4, 0.25, -0.95], [0.4, 0.25, -0.95], [-0.2, 0.6, 0.75], [0.2, 0.6, 0.75]];
        dirs.forEach(([x, y, z], i) => _radial(group, HairGeo.spike, m1, H, x, y, z, 1.05 + (i % 3) * 0.12));
    },
    // Largo y suelto por detrás de la cabeza (Chigiri, Aryu)
    long_loose(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.55, -0.40).scale.set(1.0, 2.1, 0.9);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.30, -0.33).scale.set(0.95, 1.3, 0.7);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.lock, m1, sx * 0.45, H - 0.3, -0.12).scale.set(0.9, 1.6, 1);
            _hairMesh(group, HairGeo.bang, m1, sx * 0.28, H + 0.02, 0.41, 0.12, 0, sx * -0.12);
        });
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.28, 0.32, 0.85, 0, 0.2);
    },
    // Libro con raya al lado, más largo y despeinado, con mechones sueltos sobre las orejas y la nuca (Don Lorenzo)
    book_side_long(group, H, c1, c2) {
        HAIR_SHAPES.book_side(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.4, -0.38).scale.set(0.95, 1.4, 0.7);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.lock, m2, sx * 0.45, H - 0.3, 0.0, 0, 0, sx * -0.1).scale.set(0.9, 1.5, 1);
            _hairMesh(group, HairGeo.longLock, m1, sx * 0.3, H - 0.1, 0.45, 0.05, 0, sx * -0.08);
        });
    },
    // Melena suelta que llega hasta la nuca (Nio)
    long_nape(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.32, -0.40).scale.set(1.0, 1.1, 0.9);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.15, -0.33).scale.set(0.95, 0.9, 0.7);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.lock, m1, sx * 0.45, H - 0.2, -0.12).scale.set(0.9, 1.1, 1);
            _hairMesh(group, HairGeo.bang, m1, sx * 0.28, H + 0.02, 0.41, 0.12, 0, sx * -0.12);
        });
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.28, 0.32, 0.85, 0, 0.2);
    },
    // Picos altos en abanico hacia arriba con mechones al frente (Lockhart)
    spiky_crown(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        [[0, 1, 0.1, 1.7], [-0.35, 1, 0.1, 1.5], [0.35, 1, 0.1, 1.5], [-0.7, 0.9, 0.0, 1.3], [0.7, 0.9, 0.0, 1.3], [0, 1, 0.5, 1.4],
         [-0.4, 1, 0.5, 1.3], [0.4, 1, 0.5, 1.3], [-0.3, 1, -0.4, 1.5], [0.3, 1, -0.4, 1.5], [0, 0.9, -0.7, 1.3], [-0.9, 0.5, -0.1, 1.0], [0.9, 0.5, -0.1, 1.0]
        ].forEach(([x, y, z, sc]) => _radial(group, HairGeo.spike, m1, H, x, y, z, sc, 0.42));
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.05, 0.1));
        _hairMesh(group, HairGeo.bang, m1, 0, H + 0.1, 0.43, 0.1, 0, 0).scale.set(1.4, 0.6, 1);
    },
    // Flequillo corto sobre la frente y una trenza larga al hombro (Kurona)
    braid(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.27, 0.33, 0.9, 0, 0.1).scale.set(1.1, 1.3, 1);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.bang, m1, sx * 0.3, H + 0.04, 0.41, 0.1, 0, sx * -0.15).scale.set(1.0, 1.1, 1);
            _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.12, 0.0).scale.set(1, 1.2, 1);
        });
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.1, -0.37).scale.set(0.9, 0.6, 0.6);
        for (let i = 0; i < 6; i++) {   // trenza colgando por el lado derecho
            const t = _hairMesh(group, HairGeo.tuft, m1, 0.5 - i * 0.0, H - 0.3 - i * 0.2, -0.12 - i * 0.02);
            t.scale.set(0.7 - i * 0.04, 0.9, 0.7 - i * 0.04);
        }
    },
    // Libro con raya al lado, menos volumen y un ahoge pequeño (Imamura)
    book_side_slim(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.fringe, m1, -0.1, H + 0.22, 0.33, 0.9, 0, 0.4).scale.set(0.85, 0.8, 1);
        _hairMesh(group, HairGeo.fringe, m1, 0.26, H + 0.21, 0.32, 0.9, 0, -0.35).scale.set(0.38, 0.8, 1);
        _hairMesh(group, HairGeo.bang, m1, -0.26, H + 0.05, 0.4, 0.12, 0, 0.1).scale.set(1.0, 0.8, 1);
        _hairMesh(group, HairGeo.bang, m1, 0.32, H + 0.06, 0.38, 0.1, 0, -0.1).scale.set(0.7, 0.7, 1);
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.43, H - 0.12, -0.02).scale.set(0.9, 0.8, 1));
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.1, -0.37).scale.set(0.8, 0.5, 0.6);
        _radial(group, HairGeo.spike, m1, H, 0.1, 1, 0.3, 0.45, 0.46).scale.set(0.5, 0.8, 0.5);   // ahoge
    },
    // Laterales cortos y tira de cabello peinada hacia atrás por el centro (Kitsunezato)
    strip_top(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        [0.36, 0.2, 0.04, -0.12, -0.28].forEach((z, i) => _hairMesh(group, HairGeo.crest, m1, 0, H + 0.34 + (i === 0 ? 0 : i === 1 ? 0.06 : 0.03), z, -0.15 * i * 0.3, 0, 0).scale.set(1.5, 1.2, 1.1));
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.05, -0.38).scale.set(0.6, 0.45, 0.6);
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H + 0.05, -0.05).scale.set(0.6, 0.6, 0.9));
    },
    // Corto despeinado, flequillo hacia un lado (Raichi)
    short_messy(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.fringe, m1, 0.05, H + 0.26, 0.33, 0.9, 0, -0.3).scale.set(1.15, 1.2, 1);
        _hairMesh(group, HairGeo.bang, m1, 0.25, H + 0.04, 0.42, 0.1, 0, -0.2);
        _hairMesh(group, HairGeo.bang, m1, -0.2, H + 0.05, 0.42, 0.1, 0, 0.2).scale.set(1, 0.8, 1);
        [[-0.4, 0.9, 0.1], [0.1, 1, -0.1], [0.5, 0.8, -0.2], [-0.2, 0.9, -0.5], [0.3, 0.7, -0.6]].forEach(([x, y, z]) => _radial(group, HairGeo.spike, m1, H, x, y, z, 0.55, 0.46));
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.08, 0.0).scale.set(0.9, 0.8, 1));
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.1, -0.37).scale.set(0.85, 0.5, 0.6);
    },
    // Cabello corto con dos chongos arriba a los lados y banda blanca en la frente (Onazi)
    twin_buns(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), white = getSharedHairMaterial('#f5f5f5');
        _hairMesh(group, SharedGeo.hairSolid, m1, 0, H + 0.04, -0.03).scale.set(1.0, 0.8, 1.0);
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.bun, m1, sx * 0.22, H + 0.5, -0.05).scale.setScalar(1.05));
        _hairMesh(group, HairGeo.headband, white, 0, H + 0.14, 0, Math.PI / 2 - 0.1, 0, 0);
    },
    // Ondulado medio con un ahoge arriba (Wakatsuki)
    wavy_ahoge(group, H, c1, c2) {
        HAIR_SHAPES.book_wavy(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1);
        _radial(group, HairGeo.spike, m1, H, 0.05, 1, 0.1, 0.55, 0.46).scale.set(0.6, 0.9, 0.6);
    },
    // Puntas disparadas en todas direcciones con mechones sueltos sobre la cara (Hayate)
    spiky_wild(group, H, c1, c2) {
        HAIR_SHAPES.spiky_all(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [-0.3, 0, 0.3].forEach((x, i) => _hairMesh(group, HairGeo.bang, i === 1 ? m2 : m1, x, H + 0.03, 0.43, 0.1, 0, x * -0.6));
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.15, 0.08, 0, 0, sx * 0.15));
    },
    // Luna + Chigiri: copete hacia atrás, mechón largo al costado y melena suelta por detrás (Sendou)
    slick_long(group, H, c1, c2) {
        HAIR_SHAPES.slick(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1);
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.32, -0.40).scale.set(1.0, 1.1, 0.9);   // hasta la nuca
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.15, -0.33).scale.set(0.95, 0.9, 0.7);
        _hairMesh(group, HairGeo.lock, m1, -0.45, H - 0.2, -0.12).scale.set(0.9, 1.0, 1);
        _hairMesh(group, HairGeo.lock, m1, 0.45, H - 0.2, -0.12).scale.set(0.9, 1.0, 1);
    }
});

Object.assign(HAIR_SHAPES, {
    // Libro con la raya cargada a un lado (Yukimiya, Kira)
    book_side(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, -0.12, H + 0.27, 0.33, 0.9, 0, 0.45).scale.set(0.95, 1.1, 1);      // panel grande
        _hairMesh(group, HairGeo.fringe, m1, 0.28, H + 0.25, 0.32, 0.9, 0, -0.4).scale.set(0.4, 1.0, 1);        // panel chico
        _hairMesh(group, HairGeo.bang, m1, -0.28, H + 0.04, 0.41, 0.12, 0, 0.12).scale.set(1.2, 1.0, 1);
        _hairMesh(group, HairGeo.bang, m1, 0.34, H + 0.06, 0.38, 0.1, 0, -0.1).scale.set(0.8, 0.8, 1);
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m2, sx * 0.43, H - 0.1, -0.02));
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.1, -0.37).scale.set(0.85, 0.6, 0.6);
    },
    // Karasu: pocos picos hacia atrás y flequillo en bloques (frente cuadrada)
    spiky_top(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        // Bloque cuadrado sobre la frente y mechones laterales rectos
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.27, 0.34, 0.8, 0, 0).scale.set(1.15, 1.25, 1);
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.bang, m1, sx * 0.33, H + 0.1, 0.38, 0.1, 0, 0).scale.set(1.0, 0.95, 1);
            _hairMesh(group, HairGeo.lock, m2, sx * 0.43, H - 0.04, -0.02);
        });
        // Picos de la coronilla, echados hacia atrás
        [[0, 0.55, -1, 1.25, m2], [-0.4, 0.55, -1, 1.15, m1], [0.4, 0.55, -1, 1.15, m1], [-0.75, 0.5, -0.8, 1.0, m1], [0.75, 0.5, -0.8, 1.0, m1],
         [-0.2, 0.75, -0.85, 1.15, m2], [0.2, 0.75, -0.85, 1.15, m2]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc, 0.43));
    },
    // Peinado hacia atrás con un mechón largo sobre un ojo y franja de color (Otoya)
    side_bang(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, 0.05, H + 0.34, 0.2, 0.6, 0, -0.2).scale.set(1.0, 1.1, 1);
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.44, -0.1, -0.2, 0, 0).scale.set(0.9, 1.1, 1);
        _hairMesh(group, HairGeo.longLock, m1, 0.2, H - 0.05, 0.44, 0.05, 0, -0.05).scale.set(1.5, 1.0, 1);   // mechón sobre un ojo
        _hairMesh(group, HairGeo.longLock, m2, 0.31, H - 0.1, 0.40, 0.05, 0, -0.05).scale.set(0.8, 0.95, 1);  // franja de color
        [-1, 1].forEach(sx => _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.08, -0.04));
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.1, -0.37).scale.set(0.8, 0.5, 0.6);
    },
    // Picos altos hacia arriba y atrás, puntas de otro color (Shidou)
    spiky_tall(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [[0, 1, -0.2, 1.7, m2], [-0.35, 1, -0.1, 1.5, m1], [0.35, 1, -0.1, 1.5, m1], [-0.2, 1, -0.5, 1.6, m2], [0.2, 1, -0.5, 1.6, m2], [0, 0.9, 0.35, 1.2, m2],
         [-0.65, 0.8, -0.3, 1.2, m1], [0.65, 0.8, -0.3, 1.2, m1], [0, 0.7, -0.9, 1.3, m2], [-0.45, 0.6, -0.8, 1.2, m1], [0.45, 0.6, -0.8, 1.2, m1]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc, 0.42));
    },
    // Shidou: melena de picos largos barridos hacia atrás con puntas rosas y un mechón largo al frente
    spiky_swept(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [[0, 0.7, -1, 1.9, m2], [-0.35, 0.75, -1, 1.7, m1], [0.35, 0.75, -1, 1.7, m1], [-0.7, 0.55, -0.85, 1.5, m2], [0.7, 0.55, -0.85, 1.5, m2],
         [0, 1, -0.55, 1.6, m1], [-0.35, 1, -0.4, 1.4, m2], [0.35, 1, -0.4, 1.4, m2], [0, 1, 0.1, 1.2, m1], [-0.5, 0.35, -1, 1.3, m1], [0.5, 0.35, -1, 1.3, m1]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc, 0.42));
        _hairMesh(group, HairGeo.longLock, m2, -0.30, H - 0.08, 0.40, 0.05, 0, 0.1).scale.set(1.0, 1.15, 1);   // mechón rosa al frente
        _hairMesh(group, HairGeo.fringe, m1, 0.05, H + 0.30, 0.30, 0.9, 0, -0.2).scale.set(0.9, 1, 1);
    },
    // Sae: libro con raya al lado + picos hacia atrás + mechones laterales largos
    spiky_book_side(group, H, c1, c2) {
        HAIR_SHAPES.book_side(group, H, c1, c2);
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        [[0, 0.8, -1, 1.1, m1], [-0.5, 0.75, -0.9, 1.0, m1], [0.5, 0.75, -0.9, 1.0, m1], [-0.85, 0.5, -0.5, 0.95, m1], [0.85, 0.5, -0.5, 0.95, m1],
         [0, 1, -0.5, 1.1, m1], [0, 0.45, -1, 1.0, m2], [-0.55, 0.4, -0.9, 0.9, m2], [0.55, 0.4, -0.9, 0.9, m2]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc));
        [-0.46, 0.46].forEach(sx => _hairMesh(group, HairGeo.longLock, m2, sx, H - 0.16, 0.12, 0, 0, sx * -0.12));
    },
    // Bachira: media melena negra con flequillo recto, puntas hacia afuera y capa inferior amarilla a los lados y la nuca
    bachira_nape(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, 0, H + 0.24, 0.35, 0.95, 0, 0).scale.set(1.25, 1.5, 1);          // flequillo recto
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.bang, m1, sx * 0.34, H + 0.05, 0.38, 0.08, 0, 0).scale.set(1.1, 1.0, 1);
            _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.06, 0.0).scale.set(1.0, 1.0, 1);              // lateral negro hasta la oreja
            const flick = _hairMesh(group, HairGeo.lock, m2, sx * 0.47, H - 0.34, 0.0, 0, 0, sx * -0.28);     // capa amarilla inferior, puntas hacia afuera
            flick.scale.set(1.0, 0.55, 1.1);
        });
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.04, -0.37).scale.set(0.9, 0.45, 0.6);
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.3, -0.40).scale.set(0.8, 0.28, 0.6);                    // nuca amarilla
    },
    // Aiku: pelo azul marino despeinado con flequillo ladeado sobre un ojo; el verde solo en patillas y nuca
    messy_nape(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), m2 = getSharedHairMaterial(c2);
        _hairMesh(group, HairGeo.fringe, m1, -0.1, H + 0.26, 0.34, 0.9, 0, 0.35).scale.set(1.1, 1.35, 1);
        _hairMesh(group, HairGeo.bang, m1, 0.12, H + 0.02, 0.42, 0.1, 0, -0.2).scale.set(1.1, 1.15, 1);   // mechón sobre el ojo
        _hairMesh(group, HairGeo.bang, m1, -0.3, H + 0.04, 0.4, 0.1, 0, 0.1).scale.set(0.9, 0.9, 1);
        [[-0.3, 0.95, 0.1], [0.1, 1, -0.1], [0.4, 0.9, -0.15], [-0.1, 0.95, -0.4], [0.3, 0.85, -0.5]].forEach(([x, y, z]) => _radial(group, HairGeo.spike, m1, H, x, y, z, 0.6, 0.46));
        [-1, 1].forEach(sx => {
            _hairMesh(group, HairGeo.lock, m1, sx * 0.44, H - 0.02, 0.0);
            const g = _hairMesh(group, HairGeo.lock, m2, sx * 0.46, H - 0.3, 0.05, 0, 0, sx * -0.2);       // patilla verde
            g.scale.set(0.9, 0.6, 1.0);
        });
        _hairMesh(group, HairGeo.curtain, m1, 0, H - 0.04, -0.37).scale.set(0.9, 0.45, 0.6);
        _hairMesh(group, HairGeo.curtain, m2, 0, H - 0.3, -0.40).scale.set(0.8, 0.25, 0.6);               // nuca verde
    },
    // Picos altos con franjas rojas (Barou)
    spiky_red(group, H, c1, c2) {
        const m1 = getSharedHairMaterial(c1), red = getSharedHairMaterial(c2);
        [[-0.3, 1, 0.55, 1.3, red], [0, 1, 0.5, 1.5, red], [0.3, 1, 0.55, 1.3, red], [-0.5, 1, 0.1, 1.2, m1], [0.5, 1, 0.1, 1.2, m1], [-0.2, 1, 0.0, 1.45, m1],
         [0.2, 1, 0.0, 1.45, m1], [0, 1, -0.4, 1.35, m1], [-0.45, 0.85, -0.5, 1.15, m1], [0.45, 0.85, -0.5, 1.15, m1], [0, 0.7, -0.95, 1.15, m1],
         [-0.8, 0.5, 0.0, 0.9, m1], [0.8, 0.5, 0.0, 0.9, m1]
        ].forEach(([x, y, z, sc, mat]) => _radial(group, HairGeo.spike, mat, H, x, y, z, sc, 0.42));
    }
});

// Kitsunezato: laterales rapados con rayas negras/blancas, tira naranja al centro y chongo pequeño atrás
function _buildStripTop(group, H, c1) {
    const orange = getSharedHairMaterial(c1);
    const dark = getSharedHairMaterial('#1f1f26'), white = getSharedHairMaterial('#f4f4f4');
    // Copete naranja alto y angosto: deja libres las sienes (rapadas) a los lados
    _hairMesh(group, SharedGeo.hairSolid, orange, 0, H + 0.12, -0.05).scale.set(0.84, 0.8, 1.0);
    [[0.2, 0.46], [0.05, 0.52], [-0.1, 0.52], [-0.25, 0.46]].forEach(([z, y], i) => {
        const m = _hairMesh(group, HairGeo.crest, orange, 0, H + y, z, 0.3 - i * 0.2, 0, 0);
        m.scale.set(1.3, 0.8, 1.3);
    });
    // Sienes rapadas con rayas negro / blanco
    [-1, 1].forEach(sx => [0.2, 0.1, 0.0, -0.1].forEach((z, i) => {
        const st = _hairMesh(group, HairGeo.crest, i % 2 ? white : dark, sx * 0.455, H + 0.03, z);
        st.scale.set(0.2, 0.55, 0.45);
    }));
    // Chongo pequeño atrás
    _hairMesh(group, HairGeo.bun, orange, 0, H + 0.05, -0.5).scale.setScalar(0.8);
    _hairMesh(group, HairGeo.curtain, orange, 0, H - 0.12, -0.4).scale.set(0.5, 0.4, 0.5);
}

// Lavinho: laterales rapados a cuadros, copete largo peinado hacia atrás (abanico) y cabello atrás
function _buildMulletMohawk(group, H, c1, c2) {
    const topMat = getSharedHairMaterial(c2);             // copete decolorado
    const darkMat = getSharedHairMaterial(c1);
    // Casquete oscuro corto (laterales y nuca rapados)
    _hairMesh(group, SharedGeo.hairSolid, darkMat, 0, H + 0.03, -0.04).scale.set(1.0, 0.82, 1.0);
    // Abanico: mechones largos inclinados hacia atrás, de la frente a la coronilla
    for (let i = 0; i < 6; i++) {
        const z = 0.30 - i * 0.14;
        const m = _hairMesh(group, HairGeo.crest, topMat, 0, H + 0.43 + (i < 3 ? i * 0.04 : (5 - i) * 0.05), z, -0.55 - i * 0.12, 0, 0);
        m.scale.set(2.1, 2.1 + (i < 3 ? 0.4 : 0), 1.5);
    }
    [-1, 1].forEach(sx => {
        _hairMesh(group, HairGeo.crest, topMat, sx * 0.2, H + 0.42, 0.0, -0.8, 0, sx * -0.35).scale.set(1.3, 1.9, 1.4);
        _hairMesh(group, HairGeo.crest, topMat, sx * 0.2, H + 0.38, -0.25, -1.0, 0, sx * -0.3).scale.set(1.3, 1.8, 1.4);
    });
    // Cabello largo por atrás
    _hairMesh(group, HairGeo.mullet, topMat, 0, H - 0.05, -0.42, 0.15, 0, 0).scale.set(0.95, 1.0, 1);
    _hairMesh(group, HairGeo.curtain, topMat, 0, H - 0.34, -0.44).scale.set(0.5, 0.5, 0.8);
    // Cuadros en los laterales
    const chk = checkerHairMaterial(c1, c2);
    [-1, 1].forEach(sx => _hairMesh(group, HairGeo.sidePlate, chk, sx * 0.49, H + 0.04, 0.0, 0, sx * Math.PI / 2, 0).scale.set(1.2, 1.15, 1));
}

function _buildBaseHair(hairGroup, charData, headCenterY, shapeHint) {
    const style = charData.hairStyle || 'solid';
    const primaryColor = charData.hair || '#111827';
    const secondaryColor = charData.hairSecondary || primaryColor;
    if (style === 'layered' && charData.hairSecondary) {
        const topMat = getSharedHairMaterial(primaryColor);
        const underMat = getSharedHairMaterial(secondaryColor);

        const underLayer = new THREE.Mesh(SharedGeo.hairUnder, underMat);
        underLayer.position.set(0, headCenterY + 0.01, -0.05);
        hairGroup.add(underLayer);

        [-0.36, 0.36].forEach(sx => {
            const sideLock = new THREE.Mesh(SharedGeo.sideLock, underMat);
            sideLock.position.set(sx, headCenterY - 0.08, -0.06);
            hairGroup.add(sideLock);
        });

        const topLayer = new THREE.Mesh(SharedGeo.hairTop, topMat);
        topLayer.position.set(0, headCenterY + 0.05, -0.03);
        hairGroup.add(topLayer);
    } else if (style === 'gradient' && charData.hairSecondary) {
        const gradKey = `grad_${primaryColor}_${secondaryColor}`;
        if (!SharedMat.hairCache[gradKey]) {
            const gradTex = createGradientHairTexture(primaryColor, secondaryColor);
            SharedMat.hairCache[gradKey] = new THREE.MeshStandardMaterial({ map: gradTex, roughness: 0.7 });
        }
        const gradMat = SharedMat.hairCache[gradKey];

        const hairDome = new THREE.Mesh(SharedGeo.hairGrad, gradMat);
        hairDome.position.set(0, headCenterY + 0.04, -0.04);
        hairGroup.add(hairDome);

        // La nuca con puntas solo en el estilo clásico (las formas propias ponen su propio cabello)
        if (!shapeHint) {
            const tipsMat = getSharedHairMaterial(secondaryColor);
            const napeTips = new THREE.Mesh(SharedGeo.napeTips, tipsMat);
            napeTips.position.set(0, headCenterY - 0.12, -0.36);
            hairGroup.add(napeTips);
        }
    } else {
        const hairMat = getSharedHairMaterial(primaryColor);
        const hairDome = new THREE.Mesh(SharedGeo.hairSolid, hairMat);
        hairDome.position.set(0, headCenterY + 0.05, -0.04);
        hairGroup.add(hairDome);
    }
}

function buildPlayerHair3D(charData, headCenterY = 2.95) {
    const hairGroup = new THREE.Group();
    if (HAIR_COLOR_BY_ID[charData.id]) charData = Object.assign({}, charData, HAIR_COLOR_BY_ID[charData.id]);
    const primaryColor = charData.hair || '#111827';
    const secondaryColor = charData.hairSecondary || primaryColor;
    const shape = charData.hairShape || HAIR_SHAPE_BY_ID[charData.id] || null;

    if (shape === 'strip_top') {
        _buildStripTop(hairGroup, headCenterY, primaryColor);
        return hairGroup;
    }
    if (shape === 'mohawk_mullet') {
        _buildMulletMohawk(hairGroup, headCenterY, primaryColor, secondaryColor);
        return hairGroup;
    }
    _buildBaseHair(hairGroup, charData, headCenterY, shape);
    if (shape && HAIR_SHAPES[shape]) HAIR_SHAPES[shape](hairGroup, headCenterY, primaryColor, secondaryColor);
    return hairGroup;
}

function resolveSkinMaterial(skinKey) {
    return SharedMat.skins[skinKey] || SharedMat.skins.light;
}
