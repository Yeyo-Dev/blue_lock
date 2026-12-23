// animaciones-custom.js — Motor de animaciones por keyframes (lo usa el juego y el Editor de Animaciones)
// Una "pose" son ángulos en RADIANES con las mismas articulaciones del modelo del juego:
//   body:[y, rx, ry, rz]   (altura del cuerpo y giros; ry es relativo a hacia dónde mira)
//   armL/armR:[x,y,z]  elbowL/elbowR:[x]  legL/legR:[x,y,z]  kneeL/kneeR:[x]   (L = leftLeg/leftArm del modelo)
//   ball:[x,y,z]  (solo guía del editor, relativo al jugador)
// Un clip es { loop, ease:'smooth'|'linear', duration (s, solo vista previa/loops por tiempo), frames:[pose, ...] }.
// Si hay un clip registrado con el nombre del estado visual del jugador (kick, trap, bicycle, header, tackle, dive,
// jump, sprint, walk, dribble1..5, celebrate_run, idle) el juego lo usa en lugar de la animación por código.
const AnimClips = (() => {
    const clips = {};
    const KEYS = ['body', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ball'];
    const NEUTRAL = () => ({ body: [0, 0, 0, 0], armL: [0, 0, 0.1], elbowL: [-0.25], armR: [0, 0, -0.1], elbowR: [-0.25], legL: [0, 0, 0], kneeL: [0.1], legR: [0, 0, 0], kneeR: [0.1], ball: [0, 0.5, 1.8] });
    // frames por estado de acción (para convertir actionTimer en progreso 0..1)
    const ACTION_FRAMES = { kick: 16, trap: 18, bicycle: 26, header: 18, tackle: 22, jump: 20, dive: 30, dribble: 22 };
    const CYCLE_MULT = { walk: 1.2, sprint: 1.85, celebrate_run: 1.85 };

    const smooth = t => t * t * (3 - 2 * t);
    const lerpArr = (a, b, f) => a.map((v, i) => v + ((b[i] !== undefined ? b[i] : v) - v) * f);
    function mergeNeutral(p) { const n = NEUTRAL(); for (const k of KEYS) if (p && p[k]) n[k] = p[k].slice(); return n; }

    function sample(clip, t) {
        const fr = clip.frames; if (!fr || !fr.length) return NEUTRAL();
        if (fr.length === 1) return mergeNeutral(fr[0]);
        const loop = !!clip.loop;
        const segs = loop ? fr.length : fr.length - 1;
        t = loop ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
        const sc = t * segs, i = Math.min(segs - 1, Math.floor(sc));
        let u = sc - i; if (clip.ease !== 'linear') u = smooth(u);
        const A = mergeNeutral(fr[i]), B = mergeNeutral(fr[(i + 1) % fr.length]);
        const out = {}; for (const k of KEYS) out[k] = lerpArr(A[k], B[k], u);
        return out;
    }
    function applyPose(rig, pose) {
        const { bodyPivot, leftArm, rightArm, leftLeg, rightLeg, leftElbow, rightElbow, leftKnee, rightKnee } = rig;
        const P = mergeNeutral(pose), b = P.body;
        bodyPivot.position.y = b[0]; bodyPivot.rotation.x = b[1]; bodyPivot.rotation.y += b[2]; bodyPivot.rotation.z = b[3];
        leftArm.rotation.set(P.armL[0], P.armL[1], P.armL[2]); rightArm.rotation.set(P.armR[0], P.armR[1], P.armR[2]);
        leftLeg.rotation.set(P.legL[0], P.legL[1], P.legL[2]); rightLeg.rotation.set(P.legR[0], P.legR[1], P.legR[2]);
        if (leftElbow) { leftElbow.rotation.set(P.elbowL[0], 0, 0); rightElbow.rotation.set(P.elbowR[0], 0, 0); leftKnee.rotation.set(P.kneeL[0], 0, 0); rightKnee.rotation.set(P.kneeR[0], 0, 0); }
    }
    // Progreso del clip según el estado del jugador
    function progress(pl, name) {
        if (CYCLE_MULT[name]) return ((pl.animFrame * CYCLE_MULT[name]) / (Math.PI * 2)) % 1;
        if (ACTION_FRAMES[name] || ACTION_FRAMES[name.replace(/\d+$/, '')]) {
            const max = pl.animMax || ACTION_FRAMES[name] || ACTION_FRAMES[name.replace(/\d+$/, '')];
            return Math.max(0, Math.min(1, 1 - pl.actionTimer / max));
        }
        const c = clips[name]; const d = Math.max(0.2, (c && c.duration) || 1.2);
        return ((performance.now() / 1000) / d) % 1;
    }
    function applyState(pl) {
        let name = pl.visualState;
        if (name === 'dribble' && clips['dribble' + (pl.dribbleType || 1)]) name = 'dribble' + (pl.dribbleType || 1);
        if (!name || name === 'stand') name = 'idle';
        const c = clips[name];
        if (!c || c.enabled === false) return false;
        applyPose(pl.rig, sample(c, progress(pl, name)));
        return true;
    }
    function register(name, clip) { clips[name] = clip; }
    return { clips, KEYS, NEUTRAL, mergeNeutral, sample, applyPose, applyState, register, progress, ACTION_FRAMES, CYCLE_MULT };
})();
