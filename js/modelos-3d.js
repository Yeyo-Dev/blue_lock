// modelos-3d.js — Modelos 3D de balón, jugadores y banquillo

// ==========================================
// 8. MODELOS 3D DE BALÓN, JUGADORES Y BANQUILLO
// ==========================================
function createSoccerBallTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#111827';
    const spots = [[40,30],[128,25],[216,35],[85,64],[170,64],[40,98],[128,102],[216,95]];
    spots.forEach(([sx, sy]) => {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const ang = (i * 2 * Math.PI) / 5 - Math.PI / 2;
            const px = sx + Math.cos(ang) * 16;
            const py = sy + Math.sin(ang) * 16;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    });
    return new THREE.CanvasTexture(c);
}

function createPlayerLabelSprite(shortName, num) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 124;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(4.5, 2.2, 1);

    const displayText = num > 0 ? `#${num} ${shortName}` : shortName;
    sprite.userData.lastStateKey = '';
    sprite.userData.updateLabel = (stamina, isActive, copyBadge = '', synergyActive = false) => {
        const stamBucket = Math.round(stamina);
        const stateKey = `${stamBucket}_${isActive ? 1 : 0}_${copyBadge}_${synergyActive ? 1 : 0}`;
        if (sprite.userData.lastStateKey === stateKey) return;
        sprite.userData.lastStateKey = stateKey;

        ctx.clearRect(0, 0, 256, 124);

        // Etiqueta superior dinámica para Reo Mikage (ej. DIS_RIN, ENT_AIK)
        if (copyBadge) {
            ctx.fillStyle = 'rgba(88, 28, 135, 0.94)';
            ctx.beginPath();
            ctx.roundRect(54, 4, 148, 28, 10);
            ctx.fill();
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.fillStyle = '#f5d0fe';
            ctx.font = '900 18px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(copyBadge, 128, 24);
        } else if (synergyActive) {
            ctx.fillStyle = 'rgba(8, 145, 178, 0.92)';
            ctx.beginPath();
            ctx.roundRect(64, 6, 128, 24, 9);
            ctx.fill();
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#ecfeff';
            ctx.font = 'bold 14px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡ QUÍMICA', 128, 23);
        }

        ctx.fillStyle = isActive ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.68)';
        ctx.beginPath();
        ctx.roundRect(38, 36, 180, 56, 14);
        ctx.fill();
        if (isActive || copyBadge || synergyActive) {
            ctx.strokeStyle = copyBadge ? '#d946ef' : (synergyActive ? '#22d3ee' : '#38bdf8');
            ctx.lineWidth = 4;
            ctx.stroke();
        }

        ctx.fillStyle = isActive ? '#38bdf8' : '#FFFFFF';
        ctx.font = 'bold 24px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(displayText, 128, 64);

        ctx.fillStyle = '#374151';
        ctx.fillRect(68, 74, 120, 8);
        if (stamina > 70) ctx.fillStyle = '#4ADE80';
        else if (stamina > 40) ctx.fillStyle = '#FACC15';
        else if (stamina > 15) ctx.fillStyle = '#F97316';
        else ctx.fillStyle = '#EF4444';
        ctx.fillRect(68, 74, 120 * Math.max(0, stamina / 100), 8);

        tex.needsUpdate = true;
    };
    sprite.userData.updateLabel(100, false, '', false);
    return sprite;
}

function createBenchLabelSprite(shortName, num, teamSide) {
    const c = document.createElement('canvas');
    c.width = 216;
    c.height = 56;
    const ctx = c.getContext('2d');
    ctx.fillStyle = teamSide === 'blue' ? 'rgba(30, 58, 138, 0.88)' : 'rgba(127, 29, 29, 0.88)';
    ctx.beginPath();
    ctx.roundRect(18, 8, 180, 38, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${num} ${shortName}`, 108, 27);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(3.4, 0.95, 1);
    return sprite;
}

function buildBenchPlayer3DMesh(charData, teamSide, xPos, zPos) {
    const root = new THREE.Group();
    root.position.set(xPos, 0, zPos);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const skinMat = resolveSkinMaterial(charData.skin);
    const kitMats = KitSystem.buildPlayerMaterials(charData, false, teamSide);

    const pelvis = new THREE.Mesh(SharedGeo.benchPelvis, kitMats.legMat);
    pelvis.position.set(0, 1.18, -0.2);
    bodyPivot.add(pelvis);

    const torso = new THREE.Mesh(SharedGeo.benchTorso, kitMats.torsoMaterials);
    torso.position.set(0, 1.98, -0.26);
    bodyPivot.add(torso);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.75, -0.24);

    const head = new THREE.Mesh(SharedGeo.benchHead, skinMat);
    head.position.set(0, 0.32, 0.02);
    headGroup.add(head);

    const hair3D = buildPlayerHair3D(charData, 0.32);
    headGroup.add(hair3D);

    bodyPivot.add(headGroup);

    function makeSeatedLeg(xOffset) {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(xOffset, 1.16, 0.05);

        const thigh = new THREE.Mesh(SharedGeo.seatedThigh, kitMats.legMat);
        thigh.position.set(0, 0, 0.32);
        hipPivot.add(thigh);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.04, 0.64);

        const calfMat = kitMats.isFullBodysuit ? kitMats.legMat : skinMat;
        const calf = new THREE.Mesh(SharedGeo.seatedCalf, calfMat);
        calf.position.set(0, -0.38, 0);
        kneePivot.add(calf);

        const boot = new THREE.Mesh(SharedGeo.seatedBoot, SharedMat.boot);
        boot.position.set(0, -0.82, 0.1);
        kneePivot.add(boot);

        hipPivot.add(kneePivot);
        return hipPivot;
    }

    bodyPivot.add(makeSeatedLeg(-0.32));
    bodyPivot.add(makeSeatedLeg(0.32));

    function makeSeatedArm(xOffset) {
        const armPivot = new THREE.Group();
        armPivot.position.set(xOffset, 2.52, -0.22);

        const sleeve = new THREE.Mesh(SharedGeo.sleeve, kitMats.sleeveMat);
        sleeve.position.y = -0.18;
        armPivot.add(sleeve);

        const forearmMat = kitMats.isFullBodysuit ? kitMats.sleeveMat : skinMat;
        const forearm = new THREE.Mesh(SharedGeo.seatedForearm, forearmMat);
        forearm.position.y = -0.62;
        armPivot.add(forearm);
        return armPivot;
    }

    const leftArm = makeSeatedArm(-0.76);
    const rightArm = makeSeatedArm(0.76);
    leftArm.rotation.set(-0.42, 0, 0.12);
    rightArm.rotation.set(-0.42, 0, -0.12);
    bodyPivot.add(leftArm);
    bodyPivot.add(rightArm);

    const labelSprite = createBenchLabelSprite(charData.short, charData.num, teamSide);
    labelSprite.position.set(0, 4.15, -0.15);
    root.add(labelSprite);

    scene.add(root);

    return {
        root,
        bodyPivot,
        headGroup,
        leftArm,
        rightArm,
        labelSprite,
        team: teamSide,
        charData
    };
}

function buildPlayer3DMesh(player) {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const isBLMan = Boolean(player.charData.isBlueLockMan);

    if (isBLMan) {
        // Blue Lock Man: patrón del traje de entrenamiento en todo el cuerpo + rostro con pentágono hueco
        const blmMats = KitSystem.buildBlueLockManMaterials(player.team);

        const torso = new THREE.Mesh(SharedGeo.torso, blmMats.bodyMat);
        torso.position.y = 1.85;
        torso.castShadow = true;
        bodyPivot.add(torso);

        const pelvis = new THREE.Mesh(SharedGeo.pelvis, blmMats.bodyMat);
        pelvis.position.y = 1.05;
        pelvis.castShadow = true;
        bodyPivot.add(pelvis);

        const head = new THREE.Mesh(SharedGeo.head, blmMats.headMat);
        head.position.y = 2.95;
        head.castShadow = true;
        bodyPivot.add(head);

        function makeBLManLeg(xOffset) {
            const legPivot = new THREE.Group();
            legPivot.position.set(xOffset, 0.95, 0);
            const thigh = new THREE.Mesh(SharedGeo.thigh, blmMats.bodyMat);
            thigh.position.y = -0.2;
            thigh.castShadow = true;
            legPivot.add(thigh);

            const calf = new THREE.Mesh(SharedGeo.calf, blmMats.bodyMat);
            calf.position.y = -0.6;
            calf.castShadow = true;
            legPivot.add(calf);

            const boot = new THREE.Mesh(SharedGeo.boot, blmMats.bodyMat);
            boot.position.set(0, -0.85, 0.08);
            boot.castShadow = true;
            legPivot.add(boot);
            return legPivot;
        }
        const leftLeg = makeBLManLeg(-0.32);
        const rightLeg = makeBLManLeg(0.32);
        bodyPivot.add(leftLeg);
        bodyPivot.add(rightLeg);

        function makeBLManArm(xOffset) {
            const armPivot = new THREE.Group();
            armPivot.position.set(xOffset, 2.4, 0);
            const sleeve = new THREE.Mesh(SharedGeo.sleeve, blmMats.bodyMat);
            sleeve.position.y = -0.18;
            armPivot.add(sleeve);

            const forearm = new THREE.Mesh(SharedGeo.forearm, blmMats.bodyMat);
            forearm.position.y = -0.62;
            forearm.castShadow = true;
            armPivot.add(forearm);
            return armPivot;
        }
        const leftArm = makeBLManArm(-0.78);
        const rightArm = makeBLManArm(0.78);
        bodyPivot.add(leftArm);
        bodyPivot.add(rightArm);

        const activeRing = new THREE.Mesh(SharedGeo.activeRing, SharedMat.activeRing);
        activeRing.rotation.x = -Math.PI / 2;
        activeRing.position.y = 0.04;
        activeRing.visible = false;
        root.add(activeRing);

        const dribbleRing = new THREE.Mesh(SharedGeo.dribbleRing, SharedMat.dribbleRing);
        dribbleRing.rotation.x = -Math.PI / 2;
        dribbleRing.position.y = 0.06;
        dribbleRing.visible = false;
        root.add(dribbleRing);

        const aimArrow = new THREE.Mesh(SharedGeo.aimArrow, SharedMat.aimArrow);
        aimArrow.rotation.x = Math.PI / 2;
        aimArrow.position.set(0, 0.15, 2.5);
        aimArrow.visible = false;
        root.add(aimArrow);

        const labelSprite = createPlayerLabelSprite(player.charData.short, player.charData.num);
        labelSprite.position.set(0, 4.45, 0);
        root.add(labelSprite);

        scene.add(root);
        return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, activeRing, dribbleRing, aimArrow, labelSprite };
    }

    const skinMat = resolveSkinMaterial(player.charData.skin);
    const kitMats = KitSystem.buildPlayerMaterials(player.charData, player.isGK, player.team);

    const torso = new THREE.Mesh(SharedGeo.torso, kitMats.torsoMaterials);
    torso.position.y = 1.85;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const pelvis = new THREE.Mesh(SharedGeo.pelvis, kitMats.legMat);
    pelvis.position.y = 1.05;
    pelvis.castShadow = true;
    bodyPivot.add(pelvis);

    const head = new THREE.Mesh(SharedGeo.head, skinMat);
    head.position.y = 2.95;
    head.castShadow = true;
    bodyPivot.add(head);

    const hair3D = buildPlayerHair3D(player.charData, 2.95);
    bodyPivot.add(hair3D);

    function makeLeg(xOffset) {
        const legPivot = new THREE.Group();
        legPivot.position.set(xOffset, 0.95, 0);
        const thigh = new THREE.Mesh(SharedGeo.thigh, kitMats.legMat);
        thigh.position.y = -0.2;
        thigh.castShadow = true;
        legPivot.add(thigh);

        const calfMat = kitMats.isFullBodysuit ? kitMats.legMat : skinMat;
        const calf = new THREE.Mesh(SharedGeo.calf, calfMat);
        calf.position.y = -0.6;
        calf.castShadow = true;
        legPivot.add(calf);

        const boot = new THREE.Mesh(SharedGeo.boot, SharedMat.boot);
        boot.position.set(0, -0.85, 0.08);
        boot.castShadow = true;
        legPivot.add(boot);
        return legPivot;
    }
    const leftLeg = makeLeg(-0.32);
    const rightLeg = makeLeg(0.32);
    bodyPivot.add(leftLeg);
    bodyPivot.add(rightLeg);

    function makeArm(xOffset) {
        const armPivot = new THREE.Group();
        armPivot.position.set(xOffset, 2.4, 0);
        const sleeve = new THREE.Mesh(SharedGeo.sleeve, kitMats.sleeveMat);
        sleeve.position.y = -0.18;
        armPivot.add(sleeve);

        const forearmMat = player.isGK
            ? SharedMat.gkGloves
            : (kitMats.isFullBodysuit ? kitMats.sleeveMat : skinMat);
        const forearm = new THREE.Mesh(SharedGeo.forearm, forearmMat);
        forearm.position.y = -0.62;
        forearm.castShadow = true;
        armPivot.add(forearm);
        return armPivot;
    }
    const leftArm = makeArm(-0.78);
    const rightArm = makeArm(0.78);
    bodyPivot.add(leftArm);
    bodyPivot.add(rightArm);

    const activeRing = new THREE.Mesh(SharedGeo.activeRing, SharedMat.activeRing);
    activeRing.rotation.x = -Math.PI / 2;
    activeRing.position.y = 0.04;
    activeRing.visible = false;
    root.add(activeRing);

    const dribbleRing = new THREE.Mesh(SharedGeo.dribbleRing, SharedMat.dribbleRing);
    dribbleRing.rotation.x = -Math.PI / 2;
    dribbleRing.position.y = 0.06;
    dribbleRing.visible = false;
    root.add(dribbleRing);

    const aimArrow = new THREE.Mesh(SharedGeo.aimArrow, SharedMat.aimArrow);
    aimArrow.rotation.x = Math.PI / 2;
    aimArrow.position.set(0, 0.15, 2.5);
    aimArrow.visible = false;
    root.add(aimArrow);

    const labelSprite = createPlayerLabelSprite(player.charData.short, player.charData.num);
    labelSprite.position.set(0, 4.45, 0);
    root.add(labelSprite);

    scene.add(root);
    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, activeRing, dribbleRing, aimArrow, labelSprite };
}
