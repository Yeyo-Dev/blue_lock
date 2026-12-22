// estadio.js — Cancha, porterías y estadio 3D

// ==========================================
// 3. CONSTRUCCIÓN DE CANCHA, PORTERÍAS Y ESTADIO 3D
// ==========================================
function createPitchTexture() {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 1600;
    pCanvas.height = 900;
    const pCtx = pCanvas.getContext('2d');

    const stripeW = 100;
    for (let i = 0; i < pCanvas.width; i += stripeW) {
        pCtx.fillStyle = (i / stripeW) % 2 === 0 ? '#2f855a' : '#276749';
        pCtx.fillRect(i, 0, stripeW, pCanvas.height);
    }

    pCtx.fillStyle = 'rgba(255,255,255,0.02)';
    for (let i = 0; i < 6000; i++) {
        pCtx.fillRect(Math.random() * 1600, Math.random() * 900, 3, 3);
    }

    pCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(4, 4, pCanvas.width - 8, pCanvas.height - 8);

    pCtx.beginPath();
    pCtx.moveTo(pCanvas.width / 2, 0);
    pCtx.lineTo(pCanvas.width / 2, pCanvas.height);
    pCtx.stroke();

    pCtx.beginPath();
    pCtx.arc(pCanvas.width / 2, pCanvas.height / 2, 100, 0, Math.PI * 2);
    pCtx.stroke();

    pCtx.fillStyle = 'white';
    pCtx.beginPath();
    pCtx.arc(pCanvas.width / 2, pCanvas.height / 2, 8, 0, Math.PI * 2);
    pCtx.fill();

    const _fh = pCanvas.height / FIELD_HEIGHT;
    const gStart = GOAL_Y_START * _fh;
    const gWidth = GOAL_WIDTH * _fh;
    pCtx.strokeRect(4, gStart - 100, 200, gWidth + 200);
    pCtx.strokeRect(pCanvas.width - 204, gStart - 100, 200, gWidth + 200);

    pCtx.strokeRect(4, gStart - 20, 70, gWidth + 40);
    pCtx.strokeRect(pCanvas.width - 74, gStart - 20, 70, gWidth + 40);

    const tex = new THREE.CanvasTexture(pCanvas);
    tex.anisotropy = 4;
    return tex;
}

let stadiumGroup = null;   // todo lo que depende del tamaño de la cancha cuelga de aquí (se reconstruye por modo)

function buildDugoutBench(xCenter, zPos, accentColorHex, labelTitle) {
    const benchGroup = new THREE.Group();
    benchGroup.position.set(xCenter, 0, zPos);

    const benchWidth = 11.5;
    const benchDepth = 2.6;
    const benchHeight = 3.6;

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(benchWidth + 0.8, 0.14, benchDepth + 0.8), baseMat);
    baseMesh.position.set(0, 0.07, 0.2);
    baseMesh.receiveShadow = true;
    benchGroup.add(baseMesh);

    const trimMat = new THREE.MeshStandardMaterial({ color: accentColorHex, roughness: 0.4 });
    const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(benchWidth + 0.8, 0.16, 0.18), trimMat);
    trimMesh.position.set(0, 0.08, (benchDepth + 0.8) / 2 + 0.2);
    benchGroup.add(trimMesh);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.25 });
    const postGeo = new THREE.CylinderGeometry(0.11, 0.11, benchHeight, 10);
    [-benchWidth / 2, 0, benchWidth / 2].forEach(px => {
        const backPost = new THREE.Mesh(postGeo, frameMat);
        backPost.position.set(px, benchHeight / 2, -benchDepth / 2);
        benchGroup.add(backPost);

        const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, benchHeight * 0.92, 10), frameMat);
        frontPost.position.set(px, (benchHeight * 0.92) / 2, benchDepth * 0.35);
        benchGroup.add(frontPost);
    });

    const glassMat = new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.22,
        roughness: 0.15,
        metalness: 0.1,
        side: THREE.DoubleSide
    });
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(benchWidth, benchHeight - 0.3), glassMat);
    backGlass.position.set(0, benchHeight / 2, -benchDepth / 2 + 0.04);
    benchGroup.add(backGlass);

    [-benchWidth / 2, benchWidth / 2].forEach(sx => {
        const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(benchDepth * 0.85, benchHeight - 0.3), glassMat);
        sideGlass.rotation.y = Math.PI / 2;
        sideGlass.position.set(sx, benchHeight / 2, -0.1);
        benchGroup.add(sideGlass);
    });

    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(benchWidth + 0.5, 0.16, benchDepth + 0.6), glassMat);
    roofMesh.position.set(0, benchHeight, -0.05);
    roofMesh.rotation.x = 0.08;
    benchGroup.add(roofMesh);

    const headerCanvas = document.createElement('canvas');
    headerCanvas.width = 512;
    headerCanvas.height = 64;
    const hCtx = headerCanvas.getContext('2d');
    hCtx.fillStyle = '#0f172a';
    hCtx.fillRect(0, 0, 512, 64);
    hCtx.fillStyle = '#' + accentColorHex.toString(16).padStart(6, '0');
    hCtx.fillRect(0, 54, 512, 10);
    hCtx.fillStyle = '#ffffff';
    hCtx.font = 'bold 28px Inter, sans-serif';
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.fillText(labelTitle, 256, 30);

    const headerTex = new THREE.CanvasTexture(headerCanvas);
    const visorMesh = new THREE.Mesh(
        new THREE.BoxGeometry(benchWidth + 0.5, 0.48, 0.16),
        new THREE.MeshStandardMaterial({ map: headerTex, roughness: 0.35 })
    );
    visorMesh.position.set(0, benchHeight - 0.18, benchDepth * 0.35 + 0.1);
    benchGroup.add(visorMesh);

    const seatBar = new THREE.Mesh(new THREE.BoxGeometry(benchWidth - 0.4, 0.18, 0.25), frameMat);
    seatBar.position.set(0, 0.72, -0.35);
    benchGroup.add(seatBar);

    const seatMat = new THREE.MeshStandardMaterial({ color: accentColorHex, roughness: 0.45 });
    const seatTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    [-3.4, 0, 3.4].forEach(seatX => {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.35), seatMat);
        cushion.position.set(seatX, 0.92, -0.25);
        cushion.receiveShadow = true;
        benchGroup.add(cushion);

        const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 0.24), seatMat);
        backrest.position.set(seatX, 1.85, -0.88);
        backrest.rotation.x = -0.08;
        benchGroup.add(backrest);

        const headrest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.28), seatTrimMat);
        headrest.position.set(seatX, 2.75, -0.94);
        benchGroup.add(headrest);
    });

    stadiumGroup.add(benchGroup);
    return benchGroup;
}

function buildStadium() {
    stadiumGroup = new THREE.Group();
    scene.add(stadiumGroup);
    const kx = FIELD_WIDTH / 800, kz = FIELD_HEIGHT / 450;
    const pitchW = FIELD_WIDTH * SCALE;  // 80
    const pitchD = FIELD_HEIGHT * SCALE; // 45

    const pitchGeo = new THREE.PlaneGeometry(pitchW, pitchD);
    const pitchMat = new THREE.MeshStandardMaterial({
        map: createPitchTexture(),
        roughness: 0.85,
        metalness: 0.05
    });
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    stadiumGroup.add(pitchMesh);

    const surroundGeo = new THREE.PlaneGeometry(140 * kx, 100 * kz);
    const surroundMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 });
    const surroundMesh = new THREE.Mesh(surroundGeo, surroundMat);
    surroundMesh.rotation.x = -Math.PI / 2;
    surroundMesh.position.y = -0.05;
    surroundMesh.receiveShadow = true;
    stadiumGroup.add(surroundMesh);

    const boardMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 });
    const boardMatAccent = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35 });
    
    const northBoardLeft = new THREE.Mesh(new THREE.BoxGeometry(19 * kx, 1.15, 0.5), boardMatAccent);
    northBoardLeft.position.set(-33.5 * kx, 0.58, -pitchD / 2 - 1.3);
    stadiumGroup.add(northBoardLeft);

    const northBoardCenter = new THREE.Mesh(new THREE.BoxGeometry(17 * kx, 1.15, 0.5), boardMatAccent);
    northBoardCenter.position.set(0, 0.58, -pitchD / 2 - 1.3);
    stadiumGroup.add(northBoardCenter);

    const northBoardRight = new THREE.Mesh(new THREE.BoxGeometry(19 * kx, 1.15, 0.5), boardMatAccent);
    northBoardRight.position.set(33.5 * kx, 0.58, -pitchD / 2 - 1.3);
    stadiumGroup.add(northBoardRight);

    // La valla y la grada más cercanas a la cámara son casi transparentes para no tapar jugadas y festejos
    const southBoardMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, transparent: true, opacity: 0.1, depthWrite: false });
    const southBoard = new THREE.Mesh(new THREE.BoxGeometry(86 * kx, 1.4, 0.6), southBoardMat);
    southBoard.position.set(0, 0.7, pitchD / 2 + 2.5);
    stadiumGroup.add(southBoard);

    buildDugoutBench(-16 * kx, -(pitchD / 2 + 2.7), 0x2563eb, 'BANCA BLUE LOCK');
    buildDugoutBench(16 * kx, -(pitchD / 2 + 2.7), 0xdc2626, 'BANCA RIVAL');

    const goalHeight = GOAL_Z_MAX / 10;
    const goalSpan = GOAL_WIDTH * SCALE;
    const goalDepth = 3.2 + (GOAL_WIDTH - 120) * 0.012;
    const postRadius = 0.22;
    const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.2 });
    const netMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.3
    });

    [-1, 1].forEach(side => {
        const goalGroup = new THREE.Group();
        const xPos = side * (pitchW / 2);
        goalGroup.position.set(xPos, 0, 0);

        const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalHeight, 12);
        const leftPost = new THREE.Mesh(postGeo, postMat);
        leftPost.position.set(0, goalHeight / 2, -goalSpan / 2);
        goalGroup.add(leftPost);

        const rightPost = new THREE.Mesh(postGeo, postMat);
        rightPost.position.set(0, goalHeight / 2, goalSpan / 2);
        goalGroup.add(rightPost);

        const crossbarGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalSpan + postRadius * 2, 12);
        const crossbar = new THREE.Mesh(crossbarGeo, postMat);
        crossbar.rotation.x = Math.PI / 2;
        crossbar.position.set(0, goalHeight, 0);
        goalGroup.add(crossbar);

        const netBox = new THREE.Mesh(new THREE.BoxGeometry(goalDepth, goalHeight, goalSpan), netMat);
        netBox.position.set(side * (goalDepth / 2), goalHeight / 2, 0);
        goalGroup.add(netBox);

        stadiumGroup.add(goalGroup);
    });

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    [[-46 * kx, -28 * kz], [46 * kx, -28 * kz], [-46 * kx, 28 * kz], [46 * kx, 28 * kz]].forEach(([tx, tz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 24, 8), towerMat);
        pole.position.set(tx, 12, tz);
        stadiumGroup.add(pole);

        const panel = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 1), bulbMat);
        panel.position.set(tx, 24, tz);
        panel.lookAt(0, 0, 0);
        stadiumGroup.add(panel);
    });

    const standMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const tierAccentMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 });
    [
        { w: 94 * kx, h: 6, d: 8, x: 0, y: 3, z: -32.5 * kz },
        { w: 94 * kx, h: 6, d: 8, x: 0, y: 3, z: 31 * kz },
        { w: 8, h: 6, d: 62 * kz, x: -50 * kx, y: 3, z: 0 },
        { w: 8, h: 6, d: 62 * kz, x: 50 * kx, y: 3, z: 0 }
    ].forEach((s, idx) => {
        const nearMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, transparent: true, opacity: 0.1, depthWrite: false });
        const stand = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), idx === 1 ? nearMat : (idx % 2 === 0 ? standMat : tierAccentMat));
        stand.position.set(s.x, s.y, s.z);
        stadiumGroup.add(stand);
    });
}
// Cambia las dimensiones de la cancha según el modo y reconstruye el estadio (solo si cambió el preset)
let _fieldKey = 'small';
function applyFieldForMode(mode) {
    const key = fieldPresetKey(mode);
    if (key === _fieldKey && stadiumGroup) return false;
    const pr = FIELD_PRESETS[key];
    FIELD_WIDTH = pr.w; FIELD_HEIGHT = pr.h; GOAL_WIDTH = pr.g;
    GOAL_Y_START = (FIELD_HEIGHT - GOAL_WIDTH) / 2;
    GOAL_Y_END = GOAL_Y_START + GOAL_WIDTH;
    GOAL_Z_MAX = Math.round(35 + (GOAL_WIDTH - 120) * 0.24);
    _fieldKey = key;
    if (stadiumGroup) {
        scene.remove(stadiumGroup);
        stadiumGroup.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        });
    }
    buildStadium();
    const _kk = Math.max(1, FIELD_HEIGHT / 450);
    if (scene.fog) scene.fog.density = 0.0045 / _kk;
    // Las sombras deben cubrir la cancha más grande
    if (typeof mainLight !== 'undefined') {
        const d = 50 * Math.max(FIELD_WIDTH / 800, FIELD_HEIGHT / 450);
        mainLight.shadow.camera.left = -d; mainLight.shadow.camera.right = d;
        mainLight.shadow.camera.top = d; mainLight.shadow.camera.bottom = -d;
        mainLight.shadow.camera.far = 140 * Math.max(1, FIELD_HEIGHT / 450);
        if (mainLight.shadow.camera.updateProjectionMatrix) mainLight.shadow.camera.updateProjectionMatrix();
    }
    return true;
}
buildStadium();
