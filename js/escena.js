// escena.js — Escena Three.js, cámara, renderer y rendimiento móvil

// ==========================================
// 2. CONFIGURACIÓN DE ESCENA THREE.JS Y RENDIMIENTO MÓVIL
// ==========================================
const container = document.getElementById('gameContainer');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070d1f);
scene.fog = new THREE.FogExp2(0x070d1f, 0.0045);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
let cameraMode = 0; // 0: Broadcast TV, 1: Seguimiento Dinámico, 2: Aérea Táctica
const camNames = ["TV", "Dinámica", "Aérea"];
camera.position.set(0, 42, 48);
camera.lookAt(0, 0, 2);

const isLowEndDevice = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                       (navigator.deviceMemory && navigator.deviceMemory <= 4);

const renderer = new THREE.WebGLRenderer({
    antialias: !isLowEndDevice,
    powerPreference: "high-performance"
});
let currentPixelRatio = Math.min(window.devicePixelRatio || 1, isLowEndDevice ? 1.15 : 1.5);
function syncRendererSize() {
    const w = Math.max(1, container.clientWidth || window.innerWidth || document.documentElement.clientWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight || document.documentElement.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
}
renderer.setPixelRatio(currentPixelRatio);
syncRendererSize();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
container.appendChild(renderer.domElement);

// Recuperación ante pérdida de contexto WebGL en móviles
renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    isPaused = true;
    document.getElementById('webglLostOverlay').classList.remove('hidden');
    document.getElementById('webglLostOverlay').classList.add('flex');
}, false);

renderer.domElement.addEventListener('webglcontextrestored', () => {
    document.getElementById('webglLostOverlay').classList.add('hidden');
    document.getElementById('webglLostOverlay').classList.remove('flex');
    if (!isMatchEnded && preMatchMenu.classList.contains('hidden')) {
        isPaused = false;
        pauseBtn.innerText = "Pausar";
        pauseOverlay.classList.add('hidden');
    }
}, false);

window.addEventListener('resize', () => {
    syncRendererSize();
});
window.addEventListener('orientationchange', () => {
    setTimeout(syncRendererSize, 120);
});

document.getElementById('camBtn').addEventListener('click', () => {
    cameraMode = (cameraMode + 1) % 3;
    // El botón siempre dice "CAM"; el modo actual aparece al pasar el mouse
    document.getElementById('camBtn').title = `Cámara: ${camNames[cameraMode]}`;
});

// Pantalla completa y aviso de rotación móvil
document.getElementById('fullscreenBtn').addEventListener('click', () => {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
    } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
});

document.getElementById('dismissRotateBtn').addEventListener('click', () => {
    document.getElementById('rotatePrompt').style.setProperty('display', 'none', 'important');
});

// Pausa automática al salir de la aplicación o cambiar de pestaña
document.addEventListener('visibilitychange', () => {
    if (document.hidden && !isMatchEnded && preMatchMenu.classList.contains('hidden')) {
        isPaused = true;
        pauseBtn.innerText = "Reanudar";
        pauseText.innerHTML = "PAUSA";
        pauseOverlay.classList.remove('hidden');
    }
});

const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.68);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 0.95);
mainLight.position.set(25, 55, 30);
mainLight.castShadow = true;
mainLight.shadow.mapSize.width = 1024;
mainLight.shadow.mapSize.height = 1024;
mainLight.shadow.camera.near = 10;
mainLight.shadow.camera.far = 140;
const dShadow = 50;
mainLight.shadow.camera.left = -dShadow;
mainLight.shadow.camera.right = dShadow;
mainLight.shadow.camera.top = dShadow;
mainLight.shadow.camera.bottom = -dShadow;
mainLight.shadow.bias = -0.0005;
scene.add(mainLight);

const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.38);
rimLight.position.set(-30, 35, -35);
scene.add(rimLight);
