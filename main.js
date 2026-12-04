import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db7c8);
scene.fog = new THREE.Fog(0x9db7c8, 65, 260);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 5, 10);

let renderer = null;
const graphicsError = document.getElementById('error');
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  document.body.appendChild(renderer.domElement);
} catch (error) {
  console.error('WebGL renderer could not start:', error);
  graphicsError.hidden = false;
  graphicsError.textContent = '3D grafika ishga tushmadi. Brauzer WebGL ni qo‘llashi kerak.';
}

scene.add(new THREE.HemisphereLight(0xddeeff, 0x56616a, 2.0));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
sun.position.set(-35, 70, 25);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({ color: 0x65745d, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
scene.add(ground);

// A lightweight starter district: broad asphalt roads, markings and simple buildings.
const asphalt = new THREE.MeshStandardMaterial({ color: 0x292e33, roughness: 0.96 });
const road = new THREE.Mesh(new THREE.PlaneGeometry(22, 420), asphalt);
road.rotation.x = -Math.PI / 2;
road.position.y = 0;
scene.add(road);
const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(420, 18), asphalt);
crossRoad.rotation.x = -Math.PI / 2;
crossRoad.position.y = 0.005;
scene.add(crossRoad);

const lineMat = new THREE.MeshBasicMaterial({ color: 0xe7e2c9 });
for (let z = -190; z <= 190; z += 12) {
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 5), lineMat);
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(0, 0.025, z);
  scene.add(mark);
}
for (let x = -190; x <= 190; x += 12) {
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.22), lineMat);
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(x, 0.026, 0);
  scene.add(mark);
}

const buildingMats = [0x8c969b, 0xb5a38b, 0x687982, 0xc0b9a7].map(
  c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
);
for (let i = 0; i < 46; i++) {
  const side = i % 2 ? 1 : -1;
  const z = -175 + i * 7.7;
  const w = 7 + (i % 3) * 2;
  const h = 5 + (i * 7 % 18);
  const d = 6 + (i % 4) * 2;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMats[i % buildingMats.length]);
  b.position.set(side * (18 + w / 2), h / 2, z);
  scene.add(b);
}

const carRoot = new THREE.Group();
scene.add(carRoot);
let carLoaded = false;
const loader = new GLTFLoader();
loader.load('/chevrolet_onix.glb', (gltf) => {
  const car = gltf.scene;
  car.traverse(o => {
    if (o.isMesh) {
      o.frustumCulled = true;
      if (o.material) {
        o.material.roughness = Math.max(o.material.roughness ?? 0.55, 0.35);
      }
    }
  });
  car.scale.setScalar(1);
  const bounds = new THREE.Box3().setFromObject(car);
  car.position.y = 0.04 - bounds.min.y;
  carRoot.add(car);
  carLoaded = true;
  document.getElementById('loading').style.display = 'none';
}, (event) => {
  const loading = document.getElementById('loading');
  if (event.total > 0) {
    loading.textContent = `ONIX YUKLANMOQDA... ${Math.round((event.loaded / event.total) * 100)}%`;
  }
}, (err) => {
  console.error('Onix GLB could not load:', err);
  const e = document.getElementById('error');
  e.hidden = false;
  e.textContent = `Onix yuklanmadi: ${err.message || 'GLB faylini o‘qib bo‘lmadi.'}`;
  document.getElementById('loading').style.display = 'none';
});

// Arcade driving state. The model faces along local +Z.
const state = { speed: 0, heading: 0, steer: 0, gas: false, brake: false, handbrake: false };
const bindHold = (id, key, value = true) => {
  const el = document.getElementById(id);
  const on = e => {
    e.preventDefault();
    state[key] = value;
    if (key === 'gas') state.speed = Math.min(state.speed + 2.5, 58);
    el.classList.add('active');
  };
  const off = e => { e.preventDefault(); state[key] = !value; el.classList.remove('active'); };
  el.addEventListener('pointerdown', on);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, off));
};
bindHold('gas', 'gas');
bindHold('brake', 'brake');
bindHold('handbrake', 'handbrake');
const left = document.getElementById('left');
const right = document.getElementById('right');
const bindSteer = (el, direction) => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); state.steer = direction; el.classList.add('active'); });
  const release = () => { if (state.steer === direction) state.steer = 0; el.classList.remove('active'); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, release));
};
bindSteer(left, 1);
bindSteer(right, -1);

const clock = new THREE.Clock();
const desiredCam = new THREE.Vector3();
const lookAt = new THREE.Vector3();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);

  if (state.gas) state.speed += 20 * dt;
  else if (!state.brake) state.speed -= Math.sign(state.speed) * 4.5 * dt;
  if (state.brake) {
    const brakeStep = 30 * dt;
    state.speed = Math.abs(state.speed) <= brakeStep
      ? 0
      : state.speed - Math.sign(state.speed) * brakeStep;
  }
  state.speed = THREE.MathUtils.clamp(state.speed, -8, 58);
  if (Math.abs(state.speed) < 0.08) state.speed = 0;

  const speedFactor = Math.min(Math.abs(state.speed) / 18, 1);
  const drift = state.handbrake ? 1.9 : 1;
  state.heading += state.steer * speedFactor * drift * dt * (state.speed >= 0 ? 1 : -1) * 1.45;

  const forward = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  carRoot.position.addScaledVector(forward, state.speed * dt * 0.28);
  carRoot.rotation.y = state.heading;

  desiredCam.set(
    carRoot.position.x - forward.x * 8,
    carRoot.position.y + 4.5,
    carRoot.position.z - forward.z * 8
  );
  camera.position.lerp(desiredCam, 1 - Math.pow(0.001, dt));
  lookAt.set(carRoot.position.x, 1.1, carRoot.position.z);
  camera.lookAt(lookAt);

  document.getElementById('speed').textContent = Math.round(Math.abs(state.speed) * 3.6);
  renderer?.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
  }
});
