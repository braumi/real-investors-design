import './style.css';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Root element #app not found');
}

app.innerHTML = `
  <section class="scene-root">
    <canvas class="scene-canvas"></canvas>
  </section>
  <section class="scroll-space"></section>
`;

const canvas = app.querySelector<HTMLCanvasElement>('.scene-canvas');

if (!canvas) {
  throw new Error('Scene canvas not found');
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 5);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xf6f7ff, 0x040404, 0.55);
hemiLight.position.set(0, 2, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(6, 5.5, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0002;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.6);
rimLight.position.set(-5, -2, -5.5);
scene.add(rimLight);

const objectGroup = new THREE.Group();
scene.add(objectGroup);

const fillLight = new THREE.PointLight(0xcfd9ff, 1.25, 20);
fillLight.position.set(-1.4, 0.4, 2.4);
scene.add(fillLight);

const accentLight = new THREE.PointLight(0xffffff, 1.6, 9);
accentLight.position.set(0.25, 0.55, 1.2);
objectGroup.add(accentLight);

const bounceLight = new THREE.PointLight(0xfff0d5, 0.65, 20);
bounceLight.position.set(0, -1.6, 2);
scene.add(bounceLight);

const spotLight = new THREE.SpotLight(0xfefefe, 1.25, 30, Math.PI / 4.2, 0.35);
spotLight.position.set(0.2, 0.8, 2.1);
spotLight.target = objectGroup;
scene.add(spotLight);
scene.add(spotLight.target);

const backSpot = new THREE.SpotLight(0xb7c9ff, 0.7, 25, Math.PI / 3.2, 0.65);
backSpot.position.set(-3.8, 3.2, -5.5);
backSpot.target = objectGroup;
scene.add(backSpot);
scene.add(backSpot.target);

const loader = new OBJLoader();
loader.load(
  '/varketili.obj',
  (model) => {
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0x1c1c1c,
          metalness: 0.35,
          roughness: 0.45,
          envMapIntensity: 1.1
        });
      }
    });

    const boundingBox = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    boundingBox.getSize(size);
    const maxAxis = Math.max(size.x, size.y, size.z) || 1;
    const desiredSize = 2.8;
    const scale = desiredSize / maxAxis;
    model.scale.setScalar(scale);

    boundingBox.setFromObject(model);
    const center = new THREE.Vector3();
    boundingBox.getCenter(center);
    model.position.sub(center);

    objectGroup.add(model);
  },
  undefined,
  (error) => {
    console.error('Failed to load varketili.obj', error);
  }
);

let scrollProgress = 0;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(Math.max(value, min), max);

const updateScrollProgress = () => {
  const maxScroll =
    document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? clamp(window.scrollY / maxScroll) : 0;
  scrollProgress = progress;
  document.documentElement.style.setProperty(
    '--scroll-progress',
    progress.toString()
  );
};

window.addEventListener('scroll', updateScrollProgress, { passive: true });

const resize = () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
};

window.addEventListener('resize', resize);

const animate = () => {
  const easedProgress = THREE.MathUtils.smoothstep(scrollProgress, 0, 1);

  const startX = 2.3;
  const endX = -2.3;
  objectGroup.position.x = THREE.MathUtils.lerp(startX, endX, easedProgress);

  const startZ = 0.4;
  const endZ = -1.4;
  objectGroup.position.z = THREE.MathUtils.lerp(startZ, endZ, easedProgress);

  const targetRotation = THREE.MathUtils.degToRad(189);
  objectGroup.rotation.y = targetRotation * easedProgress;
  objectGroup.rotation.x = THREE.MathUtils.degToRad(-5 * easedProgress);

  fillLight.position.x = objectGroup.position.x - 0.8;
  fillLight.position.z = objectGroup.position.z + 1.2;
  spotLight.position.x = objectGroup.position.x * 0.3;
  spotLight.position.z = objectGroup.position.z + 0.9;
  spotLight.target.position.copy(objectGroup.position);
  backSpot.target.position.copy(objectGroup.position);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
};

resize();
updateScrollProgress();
animate();

