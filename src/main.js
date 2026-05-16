import "./styles.css";
import { createIcons, Badge, Cpu, Moon, Orbit, Rocket, X } from "lucide";
import * as THREE from "three";

createIcons({ icons: { Badge, Cpu, Moon, Orbit, Rocket, X } });

const canvas = document.querySelector("#space-scene");
const fxCanvas = document.querySelector("#fx-layer");
const sparkLayer = document.querySelector("#spark-layer");
const secretMessage = document.querySelector("#secretMessage");
const introGate = document.querySelector("#introGate");
const holdLaunch = document.querySelector("#holdLaunch");
const holdProgress = document.querySelector("#holdProgress");
const waveCanvas = document.querySelector("#waveCanvas");
const heroName = document.querySelector("#heroName");
const nameInput = document.querySelector("#nameInput");
const yearInput = document.querySelector("#yearInput");
const launchButton = document.querySelector("#launchButton");
const lunarButton = document.querySelector("#lunarButton");
const chipButton = document.querySelector("#chipButton");
const orbitButton = document.querySelector("#orbitButton");
const patchButton = document.querySelector("#patchButton");
const closePatch = document.querySelector("#closePatch");
const patchModal = document.querySelector("#patchModal");
const patchCanvas = document.querySelector("#patchCanvas");
const altitude = document.querySelector("#altitude");
const heartRate = document.querySelector("#heartRate");
const wishVector = document.querySelector("#wishVector");
const phaseLabel = document.querySelector("#phaseLabel");
const missionCopy = document.querySelector("#missionCopy");
const biasStatus = document.querySelector("#biasStatus");
const gainStatus = document.querySelector("#gainStatus");
const noiseFloor = document.querySelector("#noiseFloor");
const signalLock = document.querySelector("#signalLock");

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07111f, 0.016);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(0, 2.4, 16);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.45));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const fxCtx = fxCanvas.getContext("2d");
const waveCtx = waveCanvas.getContext("2d");
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clickableObjects = [];
const fxParticles = [];
const shockwaves = [];
const meteors = [];
const clock = new THREE.Clock();
let boost = 0;
let lunarBoost = 0;
let chipPulse = 0;
let orbitMode = 0;
let activePhase = "ready";
let lastFrameTime = 0;
let secretTimer = 0;
let nameTapCount = 0;
let easterHeartActive = 0;
let introHold = 0;
let introHolding = false;
let introComplete = false;

const palette = {
  ink: 0xf7fbff,
  cyan: 0x55d9ff,
  gold: 0xffd36a,
  coral: 0xff7d73,
  green: 0x67f2b5,
  violet: 0xb99cff,
  black: 0x07111f,
};

function resizeFxLayer() {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
  fxCanvas.width = Math.floor(window.innerWidth * ratio);
  fxCanvas.height = Math.floor(window.innerHeight * ratio);
  fxCanvas.style.width = `${window.innerWidth}px`;
  fxCanvas.style.height = `${window.innerHeight}px`;
  fxCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function registerHotspot(root, type) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.userData.hotspot = type;
      clickableObjects.push(child);
    }
  });
}

function projectToScreen(vector) {
  const projected = vector.clone().project(camera);
  return {
    x: (projected.x * 0.5 + 0.5) * window.innerWidth,
    y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
  };
}

function heartPoint(theta, scale = 1) {
  const x = 16 * Math.sin(theta) ** 3;
  const y = -(13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta));
  return { x: x * scale, y: y * scale };
}

function drawMiniHeart(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0.32);
  ctx.bezierCurveTo(-1.1, -0.52, -0.74, -1.44, 0, -0.86);
  ctx.bezierCurveTo(0.74, -1.44, 1.1, -0.52, 0, 0.32);
  ctx.fill();
  ctx.restore();
}

function emitNode(className, x, y, color, size, dx, dy, duration) {
  const node = document.createElement("span");
  node.className = className;
  node.style.setProperty("--x", `${x}px`);
  node.style.setProperty("--y", `${y}px`);
  node.style.setProperty("--c", color);
  node.style.setProperty("--s", `${size}px`);
  node.style.setProperty("--dx", `${dx}px`);
  node.style.setProperty("--dy", `${dy}px`);
  node.style.setProperty("--d", `${duration}s`);
  sparkLayer.appendChild(node);
  window.setTimeout(() => node.remove(), duration * 1000 + 120);
}

function emitShockwave(x, y, color) {
  const node = document.createElement("span");
  node.className = "shockwave";
  node.style.setProperty("--x", `${x}px`);
  node.style.setProperty("--y", `${y}px`);
  node.style.setProperty("--c", color);
  sparkLayer.appendChild(node);
  window.setTimeout(() => node.remove(), 1050);
}

function spawnSparkle(x, y, color = "#55d9ff", amount = 42, power = 1) {
  amount = Math.min(amount, 58);
  for (let i = 0; i < amount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = (38 + Math.random() * 170) * power;
    const size = 3 + Math.random() * 7;
    const kind = Math.random() > 0.76 ? "heart-spark" : "spark";
    emitNode(kind, x, y, color, size, Math.cos(angle) * distance, Math.sin(angle) * distance, 0.8 + Math.random() * 0.7);
  }
  emitShockwave(x, y, color);
  return;
  for (let i = 0; i < amount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.7 + Math.random() * 5.4) * power;
    fxParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.72 + Math.random() * 0.75,
      maxLife: 1.3,
      size: 1.2 + Math.random() * 3.6,
      color,
      kind: Math.random() > 0.72 ? "heart" : "dot",
    });
  }
  shockwaves.push({ x, y, radius: 4, life: 0.8, color });
}

function spawnHeartBurst(x, y, size = 9, color = "#ff7d73") {
  for (let i = 0; i < 72; i += 1) {
    const theta = (i / 72) * Math.PI * 2;
    const p = heartPoint(theta, size * 7.6);
    emitNode("heart-spark", x, y, color, 5 + Math.random() * 5, p.x, p.y, 1.2 + Math.random() * 0.9);
  }
  emitShockwave(x, y, color);
  return;
  for (let i = 0; i < 72; i += 1) {
    const theta = (i / 72) * Math.PI * 2;
    const p = heartPoint(theta, size * (0.82 + Math.random() * 0.24));
    fxParticles.push({
      x,
      y,
      vx: p.x * 0.055 + (Math.random() - 0.5) * 1.2,
      vy: p.y * 0.055 + (Math.random() - 0.5) * 1.2,
      tx: x + p.x,
      ty: y + p.y,
      life: 1.4 + Math.random() * 0.7,
      maxLife: 2.1,
      size: 1.7 + Math.random() * 3.2,
      color,
      kind: "heart",
    });
  }
  shockwaves.push({ x, y, radius: 8, life: 1.1, color });
}

function spawnMeteorShower(amount = 7) {
  amount = Math.min(amount, 7);
  for (let i = 0; i < amount; i += 1) {
    const node = document.createElement("span");
    const color = Math.random() > 0.5 ? "#ffd36a" : "#55d9ff";
    node.className = "meteor";
    node.style.setProperty("--x", `${window.innerWidth * (0.25 + Math.random() * 0.85)}px`);
    node.style.setProperty("--y", `${-120 - Math.random() * 240}px`);
    node.style.setProperty("--c", color);
    node.style.setProperty("--len", `${100 + Math.random() * 140}px`);
    node.style.setProperty("--d", `${1.3 + Math.random() * 0.9}s`);
    sparkLayer.appendChild(node);
    window.setTimeout(() => node.remove(), 2600);
  }
  return;
  for (let i = 0; i < amount; i += 1) {
    meteors.push({
      x: window.innerWidth * (0.3 + Math.random() * 0.8),
      y: -80 - Math.random() * 220,
      vx: -8 - Math.random() * 8,
      vy: 7 + Math.random() * 8,
      life: 1.6 + Math.random() * 0.9,
      color: Math.random() > 0.5 ? "#ffd36a" : "#55d9ff",
      length: 90 + Math.random() * 130,
    });
  }
}

function revealSecret(text) {
  secretMessage.textContent = text;
  secretMessage.classList.add("show");
  window.clearTimeout(secretTimer);
  secretTimer = window.setTimeout(() => {
    secretMessage.classList.remove("show");
  }, 3600);
}

function completeIntro() {
  if (introComplete) return;
  introComplete = true;
  introHolding = false;
  introHold = 1;
  holdProgress.style.setProperty("--hold", "100%");
  introGate.classList.add("hidden");
  document.body.classList.remove("intro-open");
  setPhase("launch");
  boost = 2.2;
  chipPulse = 1.5;
  lunarBoost = 1.2;
  spawnMeteorShower(7);
  spawnHeartBurst(window.innerWidth * 0.5, window.innerHeight * 0.48, 11, "#ff7d73");
  spawnSparkle(window.innerWidth * 0.5, window.innerHeight * 0.48, "#ffd36a", 58, 1.5);
  easterHeartActive = 3;
  heartConstellation.visible = true;
  heartConstellation.position.set(-0.4, 1.1, -1.3);
  revealSecret("任务启动：今晚所有星光都偏向他。");
  window.setTimeout(() => {
    introGate.hidden = true;
  }, 950);
}

const ambient = new THREE.AmbientLight(0x9fdcff, 1.15);
scene.add(ambient);

const sun = new THREE.PointLight(0xffd36a, 48, 140);
sun.position.set(-13, 12, 16);
scene.add(sun);

const fill = new THREE.PointLight(0x55d9ff, 22, 100);
fill.position.set(12, -4, 9);
scene.add(fill);

const chipLight = new THREE.PointLight(0x67f2b5, 18, 60);
chipLight.position.set(3.6, 3.2, 2);
scene.add(chipLight);

function createStarfield(count, radius, size, color) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const baseColor = new THREE.Color(color);

  for (let i = 0; i < count; i += 1) {
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const distance = radius * (0.58 + Math.random() * 0.42);
    const i3 = i * 3;
    positions[i3] = distance * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = distance * Math.sin(phi) * Math.sin(theta);
    positions[i3 + 2] = distance * Math.cos(phi);

    const tint = baseColor.clone().lerp(new THREE.Color(0xffffff), Math.random() * 0.5);
    colors[i3] = tint.r;
    colors[i3 + 1] = tint.g;
    colors[i3 + 2] = tint.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
}

const starsA = createStarfield(4200, 180, 0.075, 0xc9f2ff);
const starsB = createStarfield(980, 100, 0.15, 0xffd36a);
const starsC = createStarfield(460, 78, 0.18, 0xb99cff);
scene.add(starsA, starsB, starsC);

function makePlanet() {
  const group = new THREE.Group();
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 72, 72),
    new THREE.MeshStandardMaterial({
      color: 0x2e8be6,
      roughness: 0.78,
      metalness: 0.05,
      emissive: 0x061326,
      emissiveIntensity: 0.34,
    }),
  );
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(3.27, 72, 72),
    new THREE.MeshStandardMaterial({ color: 0xf7fbff, transparent: true, opacity: 0.2, roughness: 1 }),
  );
  const land = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.22, 3),
    new THREE.MeshStandardMaterial({
      color: 0x3fc589,
      transparent: true,
      opacity: 0.42,
      roughness: 0.92,
      flatShading: true,
    }),
  );
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(3.58, 64, 64),
    new THREE.MeshBasicMaterial({ color: palette.cyan, transparent: true, opacity: 0.12, side: THREE.BackSide }),
  );

  land.scale.set(1, 0.98, 1.02);
  group.add(glow, planet, land, clouds);
  group.position.set(5.9, -1.55, -4.4);
  group.rotation.z = -0.26;
  return { group, planet, land, clouds };
}

const earth = makePlanet();
scene.add(earth.group);

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(1.28, 54, 54),
  new THREE.MeshStandardMaterial({ color: 0xd6d2c8, roughness: 0.9, metalness: 0.02 }),
);
moon.position.set(-5.9, 3.2, -1.8);
scene.add(moon);

function makeLunarSurface() {
  const group = new THREE.Group();
  const surface = new THREE.Mesh(
    new THREE.CylinderGeometry(6.7, 6.7, 0.42, 96),
    new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.94, metalness: 0.02 }),
  );
  surface.position.y = -0.2;
  group.add(surface);

  for (let i = 0; i < 18; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 0.8 + Math.random() * 5.2;
    const crater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 + Math.random() * 0.5, 0.22 + Math.random() * 0.56, 0.035, 28),
      new THREE.MeshStandardMaterial({ color: 0x8f897f, roughness: 1 }),
    );
    crater.position.set(Math.cos(angle) * distance, 0.035, Math.sin(angle) * distance);
    crater.scale.y = 0.28;
    group.add(crater);
  }

  group.position.set(-4.4, -4.55, -4.6);
  group.rotation.x = 0.12;
  group.rotation.z = -0.08;
  return group;
}

const lunarSurface = makeLunarSurface();
scene.add(lunarSurface);

function makeCylinderBetween(start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 12), material);
  cylinder.position.copy(midpoint);
  cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return cylinder;
}

function makeLander() {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: palette.gold, roughness: 0.45, metalness: 0.25 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.45, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a2330, roughness: 0.5, metalness: 0.2 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 0.56, 6), goldMat);
  const cabin = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.62, 6), whiteMat);
  const window = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 24),
    new THREE.MeshBasicMaterial({ color: palette.cyan, transparent: true, opacity: 0.95 }),
  );
  cabin.position.y = 0.58;
  window.position.set(0, 0.72, 0.49);
  group.add(body, cabin, window);

  const legMat = new THREE.MeshStandardMaterial({ color: 0xcfd6da, roughness: 0.34, metalness: 0.7 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0xf4d081, roughness: 0.55, metalness: 0.3 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const hip = new THREE.Vector3(Math.cos(a) * 0.38, -0.22, Math.sin(a) * 0.38);
    const foot = new THREE.Vector3(Math.cos(a) * 0.9, -0.95, Math.sin(a) * 0.9);
    group.add(makeCylinderBetween(hip, foot, 0.025, legMat));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.035, 18), footMat);
    pad.position.copy(foot);
    group.add(pad);
  }

  const antenna = makeCylinderBetween(new THREE.Vector3(0.18, 0.85, 0), new THREE.Vector3(0.58, 1.38, 0.18), 0.016, darkMat);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 24, 1, true), darkMat);
  dish.position.set(0.68, 1.44, 0.22);
  dish.rotation.x = Math.PI / 2;
  group.add(antenna, dish);
  group.position.set(-4.2, -3.45, -2.5);
  group.rotation.y = -0.35;
  return group;
}

const lander = makeLander();
scene.add(lander);

function ring(radius, color, opacity, tilt) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius * 0.38, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(224).map((p) => new THREE.Vector3(p.x, 0, p.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.x = tilt;
  return line;
}

const orbitRings = new THREE.Group();
orbitRings.add(ring(6.2, palette.cyan, 0.36, 1.04));
orbitRings.add(ring(8.2, palette.gold, 0.24, 0.92));
orbitRings.add(ring(10.4, palette.coral, 0.18, 0.84));
scene.add(orbitRings);

function makeTrajectory() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.0, -1.4, -4.0),
    new THREE.Vector3(1.8, 2.1, -2.7),
    new THREE.Vector3(-2.2, 3.6, -2.4),
    new THREE.Vector3(-5.8, 3.15, -1.8),
  ]);
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(140));
  const material = new THREE.LineBasicMaterial({ color: palette.gold, transparent: true, opacity: 0.44 });
  return new THREE.Line(geometry, material);
}

const lunarTrajectory = makeTrajectory();
scene.add(lunarTrajectory);

function makeAuroraRibbons() {
  const group = new THREE.Group();
  const colors = [palette.cyan, palette.green, palette.violet, palette.gold];
  for (let r = 0; r < 5; r += 1) {
    const points = [];
    for (let i = 0; i < 96; i += 1) {
      const x = -9.5 + i * 0.23;
      const y = 1.3 + Math.sin(i * 0.16 + r) * 0.45 + r * 0.22;
      const z = -7.4 + Math.cos(i * 0.11 + r) * 0.8;
      points.push(new THREE.Vector3(x, y, z));
    }
    const material = new THREE.LineBasicMaterial({
      color: colors[r % colors.length],
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
  }
  return group;
}

const auroraRibbons = makeAuroraRibbons();
scene.add(auroraRibbons);

function makeHeartConstellation() {
  const group = new THREE.Group();
  const points = [];
  for (let i = 0; i <= 140; i += 1) {
    const p = heartPoint((i / 140) * Math.PI * 2, 0.055);
    points.push(new THREE.Vector3(p.x, p.y, 0));
  }
  const lineMaterial = new THREE.LineBasicMaterial({
    color: palette.coral,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const heartLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial);
  group.add(heartLine);

  const starGeometry = new THREE.BufferGeometry().setFromPoints(points.filter((_, index) => index % 5 === 0));
  const starMaterial = new THREE.PointsMaterial({
    color: palette.gold,
    size: 0.08,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  group.add(stars);
  group.visible = false;
  group.userData.line = heartLine;
  group.userData.stars = stars;
  group.position.set(-1.4, 1.2, -2.2);
  group.scale.setScalar(1.2);
  return group;
}

const heartConstellation = makeHeartConstellation();
scene.add(heartConstellation);

function makeLoveOrbit() {
  const group = new THREE.Group();
  const specs = [
    [palette.coral, 0.34, 0],
    [palette.cyan, 0.24, 0.18],
    [palette.gold, 0.18, -0.16],
  ];
  for (const [color, opacity, offset] of specs) {
    const points = [];
    for (let i = 0; i <= 220; i += 1) {
      const p = heartPoint((i / 220) * Math.PI * 2, 0.18 + offset * 0.03);
      points.push(new THREE.Vector3(p.x, p.y + offset, Math.sin(i * 0.08) * 0.12));
    }
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
  }
  group.position.set(1.1, 0.58, -4.6);
  group.rotation.set(0.28, -0.18, 0.07);
  group.scale.set(1.18, 1.05, 1);
  return group;
}

const loveOrbit = makeLoveOrbit();
scene.add(loveOrbit);

function makeLaunchVehicle() {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.35, metalness: 0.18 });
  const black = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.45, metalness: 0.18 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xd66f2d, roughness: 0.54, metalness: 0.08 });
  const red = new THREE.MeshStandardMaterial({ color: palette.coral, roughness: 0.42, metalness: 0.12 });

  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.05, 42), white);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.1, 42), orange);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.72, 42), red);
  main.position.y = 0;
  upper.position.y = 2.08;
  capsule.position.y = 3.0;
  group.add(main, upper, capsule);

  for (const y of [-0.88, 0.62]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.351, 0.431, 0.16, 42), black);
    band.position.y = y;
    group.add(band);
  }

  for (let i = 0; i < 2; i += 1) {
    const x = i === 0 ? -0.64 : 0.64;
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 28), white);
    const boosterNose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 28), red);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.64, 28),
      new THREE.MeshBasicMaterial({ color: 0xffbe5d, transparent: true, opacity: 0.8 }),
    );
    booster.position.set(x, -0.5, 0);
    boosterNose.position.set(x, 0.78, 0);
    flame.position.set(x, -1.92, 0);
    flame.rotation.x = Math.PI;
    group.add(booster, boosterNose, flame);
    group.userData[`flame${i}`] = flame;
  }

  const coreFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 1.12, 36),
    new THREE.MeshBasicMaterial({ color: 0xffbe5d, transparent: true, opacity: 0.78 }),
  );
  coreFlame.position.y = -2.1;
  coreFlame.rotation.x = Math.PI;
  group.add(coreFlame);
  group.userData.coreFlame = coreFlame;
  group.scale.setScalar(0.72);
  return group;
}

const rocket = makeLaunchVehicle();
scene.add(rocket);

function makeSatellite() {
  const satellite = new THREE.Group();
  const satBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.36, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xc9d6df, roughness: 0.35, metalness: 0.6 }),
  );
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x214e7c,
    emissive: 0x0a4b72,
    emissiveIntensity: 0.45,
    roughness: 0.28,
  });
  const panelA = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.52), panelMat);
  const panelB = panelA.clone();
  panelA.position.x = -0.88;
  panelB.position.x = 0.88;
  satellite.add(satBody, panelA, panelB);
  return satellite;
}

const satellite = makeSatellite();
scene.add(satellite);

function makeChip() {
  const group = new THREE.Group();
  const packageMat = new THREE.MeshStandardMaterial({
    color: 0x101820,
    roughness: 0.42,
    metalness: 0.4,
    emissive: 0x02060a,
    emissiveIntensity: 0.35,
  });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd5e2e8, roughness: 0.26, metalness: 0.78 });
  const traceMat = new THREE.LineBasicMaterial({ color: palette.green, transparent: true, opacity: 0.74 });
  const hotTraceMat = new THREE.LineBasicMaterial({ color: palette.cyan, transparent: true, opacity: 0.86 });
  const dieMat = new THREE.MeshStandardMaterial({
    color: 0x132e3a,
    emissive: palette.cyan,
    emissiveIntensity: 0.68,
    roughness: 0.32,
    metalness: 0.35,
  });

  const chipBody = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 2.4), packageMat);
  const die = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.95), dieMat);
  die.position.y = 0.18;
  group.add(chipBody, die);
  group.userData.die = die;

  for (let i = 0; i < 14; i += 1) {
    const z = -1.12 + i * (2.24 / 13);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.055), pinMat);
    const right = left.clone();
    left.position.set(-2.08, -0.02, z);
    right.position.set(2.08, -0.02, z);
    group.add(left, right);
  }
  for (let i = 0; i < 10; i += 1) {
    const x = -1.45 + i * (2.9 / 9);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.38), pinMat);
    const bottom = top.clone();
    top.position.set(x, -0.02, -1.42);
    bottom.position.set(x, -0.02, 1.42);
    group.add(top, bottom);
  }

  const tracePoints = [];
  const nodePositions = [];
  for (let i = 0; i < 16; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const startZ = -1.02 + (i % 8) * 0.29;
    const midX = side * (0.62 + (i % 3) * 0.24);
    const endX = side * 1.52;
    tracePoints.push(
      new THREE.Vector3(side * 0.42, 0.235, startZ),
      new THREE.Vector3(midX, 0.235, startZ),
      new THREE.Vector3(midX, 0.235, startZ * 0.45),
      new THREE.Vector3(endX, 0.235, startZ * 0.45),
    );
    nodePositions.push(new THREE.Vector3(midX, 0.24, startZ * 0.45));
  }
  const traceGeo = new THREE.BufferGeometry().setFromPoints(tracePoints);
  group.add(new THREE.LineSegments(traceGeo, traceMat));

  const ampShape = [
    new THREE.Vector3(-0.22, 0.245, -0.3),
    new THREE.Vector3(0.28, 0.245, 0),
    new THREE.Vector3(-0.22, 0.245, 0.3),
    new THREE.Vector3(-0.22, 0.245, -0.3),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ampShape), hotTraceMat));

  const nodeMat = new THREE.MeshBasicMaterial({ color: palette.green });
  for (const pos of nodePositions) {
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), nodeMat);
    node.position.copy(pos);
    group.add(node);
  }

  group.position.set(2.6, 2.8, 0.4);
  group.rotation.set(-0.55, -0.22, 0.18);
  group.scale.setScalar(1.0);
  return group;
}

const chip = makeChip();
scene.add(chip);

function makeCircuitHalo() {
  const group = new THREE.Group();
  const cyan = new THREE.LineBasicMaterial({ color: palette.cyan, transparent: true, opacity: 0.3 });
  const gold = new THREE.LineBasicMaterial({ color: palette.gold, transparent: true, opacity: 0.28 });
  const green = new THREE.LineBasicMaterial({ color: palette.green, transparent: true, opacity: 0.35 });

  for (let i = 0; i < 12; i += 1) {
    const y = -1.3 + i * 0.24;
    const x0 = -2.6 + Math.random() * 1.1;
    const x1 = 2.4 - Math.random() * 0.8;
    const jog = -0.35 + Math.random() * 0.7;
    const points = [
      new THREE.Vector3(x0, y, 0),
      new THREE.Vector3(jog, y, 0),
      new THREE.Vector3(jog, y + (Math.random() > 0.5 ? 0.18 : -0.18), 0),
      new THREE.Vector3(x1, y + (Math.random() > 0.5 ? 0.18 : -0.18), 0),
    ];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), [cyan, gold, green][i % 3]);
    group.add(line);
  }
  group.position.set(2.65, 2.75, 0.32);
  group.rotation.copy(chip.rotation);
  group.scale.set(1.65, 1.28, 1);
  return group;
}

const circuitHalo = makeCircuitHalo();
scene.add(circuitHalo);

registerHotspot(rocket, "rocket");
registerHotspot(moon, "moon");
registerHotspot(lunarSurface, "moon");
registerHotspot(lander, "moon");
registerHotspot(chip, "chip");
registerHotspot(earth.group, "earth");

function updateName() {
  const value = nameInput.value.trim() || "樊梓宸";
  heroName.textContent = value;
  drawPatch();
}

function setPhase(phase) {
  activePhase = phase;
  const copy = {
    ready: "6.12 专属任务：发射登月火箭，点亮芯片核心，把偏爱、心动和好运调成最稳定的下一岁偏置点。",
    launch: "主发动机点火，推力上升。所有祝福沿着转移轨道注入，目标：樊梓宸的下一岁高可靠运行。",
    lunar: "登月程序接管。着陆器展开，月面信标亮起，把 6.12 的浪漫坐标钉在他的专属宁静海。",
    chip: "模拟 IC 核心上线。偏置稳定、噪声压低、增益拉满，樊梓宸的心动信号进入闭环锁定。",
  };
  const labels = {
    ready: "APOLLO IC MISSION READY",
    launch: "MAIN ENGINE IGNITION",
    lunar: "LUNAR LANDING SEQUENCE",
    chip: "ANALOG CORE LOCKED",
  };
  phaseLabel.textContent = labels[phase];
  missionCopy.textContent = copy[phase];
}

function launch() {
  boost = 1.4;
  setPhase("launch");
  wishVector.textContent = "IGNITED";
  spawnMeteorShower(10);
  const p = projectToScreen(rocket.position);
  spawnSparkle(p.x, p.y, "#ffd36a", 84, 1.35);
  document.body.classList.add("launching");
  window.setTimeout(() => {
    document.body.classList.remove("launching");
    if (activePhase === "launch") {
      wishVector.textContent = "TLI READY";
    }
  }, 1500);
}

function lunarSequence() {
  lunarBoost = 1;
  setPhase("lunar");
  wishVector.textContent = "LANDING";
  easterHeartActive = 1.8;
  heartConstellation.visible = true;
  heartConstellation.position.copy(moon.position).add(new THREE.Vector3(1.9, -0.1, 0.4));
  const p = projectToScreen(moon.position);
  spawnHeartBurst(p.x, p.y, 8.2, "#ff7d73");
  revealSecret("LUNAR EASTER EGG: 6.12 的月面坐标，只为樊梓宸点亮。");
  document.body.classList.add("lunar-mode");
  window.setTimeout(() => {
    if (activePhase === "lunar") {
      wishVector.textContent = "TOUCHDOWN";
    }
  }, 1200);
}

function chipSequence() {
  chipPulse = 1.35;
  setPhase("chip");
  wishVector.textContent = "BIASED";
  signalLock.textContent = "LOCKED";
  const p = projectToScreen(chip.position);
  spawnHeartBurst(p.x, p.y, 6.4, "#55d9ff");
  revealSecret("ANALOG EASTER EGG: 樊梓宸，low noise, high love, loop locked.");
  document.body.classList.add("chip-mode");
  window.setTimeout(() => {
    document.body.classList.remove("chip-mode");
  }, 2600);
}

function switchOrbit() {
  orbitMode = (orbitMode + 1) % 3;
  const labels = ["LOW ORBIT", "LUNAR ARC", "DEEP SPACE"];
  wishVector.textContent = labels[orbitMode];
}

function drawPatch() {
  const ctx = patchCanvas.getContext("2d");
  const name = nameInput.value.trim() || "樊梓宸";
  const birthday = String(yearInput.value || "6.12").trim();
  const size = patchCanvas.width;
  ctx.clearRect(0, 0, size, size);

  const gradient = ctx.createRadialGradient(450, 390, 80, 450, 450, 450);
  gradient.addColorStop(0, "#14395f");
  gradient.addColorStop(0.56, "#07111f");
  gradient.addColorStop(1, "#020712");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(450, 450);
  ctx.beginPath();
  ctx.arc(0, 0, 350, 0, Math.PI * 2);
  ctx.fillStyle = "#07111f";
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = "#ffd36a";
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#55d9ff";
  ctx.stroke();

  for (let i = 0; i < 84; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 70 + Math.random() * 245;
    ctx.fillStyle = Math.random() > 0.72 ? "#ffd36a" : "#f7fbff";
    ctx.globalAlpha = 0.45 + Math.random() * 0.52;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, Math.random() * 2.4 + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "rgba(85, 217, 255, 0.86)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 24, 248, 84, -0.28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#2e8be6";
  ctx.beginPath();
  ctx.arc(-54, 40, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3fc589";
  ctx.beginPath();
  ctx.ellipse(-72, 20, 28, 13, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-30, 58, 32, 15, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d6d2c8";
  ctx.beginPath();
  ctx.arc(106, -84, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(20, 24, 30, 0.22)";
  for (const crater of [
    [92, -90, 8],
    [118, -70, 6],
    [122, -104, 5],
  ]) {
    ctx.beginPath();
    ctx.arc(crater[0], crater[1], crater[2], 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(100, -6);
  ctx.rotate(0.58);
  ctx.fillStyle = "#f7fbff";
  roundedRect(ctx, -30, -126, 60, 206, 24);
  ctx.fill();
  ctx.fillStyle = "#ff7d73";
  ctx.beginPath();
  ctx.moveTo(-30, -126);
  ctx.lineTo(0, -182);
  ctx.lineTo(30, -126);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#101820";
  ctx.fillRect(-31, -56, 62, 16);
  ctx.fillRect(-31, 32, 62, 16);
  ctx.fillStyle = "#ffd36a";
  ctx.beginPath();
  ctx.moveTo(-19, 80);
  ctx.lineTo(0, 148);
  ctx.lineTo(19, 80);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(-120, -126);
  ctx.rotate(-0.12);
  ctx.fillStyle = "#101820";
  roundedRect(ctx, -82, -50, 164, 100, 14);
  ctx.fill();
  ctx.strokeStyle = "#67f2b5";
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i += 1) {
    const y = -34 + i * 12;
    ctx.beginPath();
    ctx.moveTo(-64, y);
    ctx.lineTo(-10, y);
    ctx.lineTo(10, y + (i % 2 ? -8 : 8));
    ctx.lineTo(62, y + (i % 2 ? -8 : 8));
    ctx.stroke();
  }
  ctx.fillStyle = "#55d9ff";
  roundedRect(ctx, -34, -24, 68, 48, 8);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  ctx.fillStyle = "#f7fbff";
  ctx.textAlign = "center";
  fitText(ctx, name, 450, 650, 600, 56);
  ctx.font = "900 33px Inter, sans-serif";
  ctx.fillStyle = "#ffd36a";
  ctx.fillText(`LUNAR-IC  ${birthday}  LAUNCH CREW`, 450, 702);
  ctx.font = "700 22px Inter, sans-serif";
  ctx.fillStyle = "#9fb6c9";
  ctx.fillText("LOW NOISE. HIGH LOVE. STABLE ORBIT.", 450, 748);
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
}

function fitText(ctx, text, x, y, maxWidth, baseSize) {
  let size = baseSize;
  do {
    ctx.font = `800 ${size}px Microsoft YaHei, sans-serif`;
    size -= 2;
  } while (ctx.measureText(text).width > maxWidth && size > 28);
  ctx.fillText(text, x, y);
}

function drawWaveform(t) {
  const width = waveCanvas.width;
  const height = waveCanvas.height;
  const gain = 1 + chipPulse * 0.42;
  waveCtx.clearRect(0, 0, width, height);
  waveCtx.fillStyle = "#06101e";
  waveCtx.fillRect(0, 0, width, height);

  waveCtx.strokeStyle = "rgba(180, 225, 255, 0.11)";
  waveCtx.lineWidth = 1;
  for (let x = 0; x <= width; x += 40) {
    waveCtx.beginPath();
    waveCtx.moveTo(x, 0);
    waveCtx.lineTo(x, height);
    waveCtx.stroke();
  }
  for (let y = 18; y <= height; y += 24) {
    waveCtx.beginPath();
    waveCtx.moveTo(0, y);
    waveCtx.lineTo(width, y);
    waveCtx.stroke();
  }

  const waves = [
    ["#55d9ff", 0, 18, 1.1],
    ["#67f2b5", 1.8, 12, 1.7],
    ["#ffd36a", 3.2, 8, 2.8],
  ];
  for (const [color, phase, amp, freq] of waves) {
    waveCtx.strokeStyle = color;
    waveCtx.lineWidth = color === "#55d9ff" ? 3 : 2;
    waveCtx.shadowColor = color;
    waveCtx.shadowBlur = 12;
    waveCtx.beginPath();
    for (let x = 0; x < width; x += 1) {
      const n = x / width;
      const y =
        height * 0.5 +
        Math.sin(n * Math.PI * 2 * freq + t * 2.3 + phase) * amp * gain +
        Math.sin(n * Math.PI * 10 + t * 1.4 + phase) * 3;
      if (x === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    }
    waveCtx.stroke();
  }
  waveCtx.shadowBlur = 0;

  waveCtx.fillStyle = "rgba(247, 251, 255, 0.68)";
  waveCtx.font = "700 18px Inter, sans-serif";
  waveCtx.fillText("VIN", 18, 28);
  waveCtx.fillText("VOUT", width - 72, height - 18);

  if (chipPulse > 0.18) {
    waveCtx.save();
    waveCtx.translate(width * 0.5, height * 0.5 + 2);
    waveCtx.strokeStyle = "#ff7d73";
    waveCtx.lineWidth = 3;
    waveCtx.shadowColor = "#ff7d73";
    waveCtx.shadowBlur = 18;
    waveCtx.globalAlpha = Math.min(0.95, chipPulse);
    waveCtx.beginPath();
    for (let i = 0; i <= 110; i += 1) {
      const p = heartPoint((i / 110) * Math.PI * 2, 1.55 + chipPulse * 0.32);
      if (i === 0) waveCtx.moveTo(p.x, p.y);
      else waveCtx.lineTo(p.x, p.y);
    }
    waveCtx.stroke();
    waveCtx.restore();
  }
}

function drawFx(t, delta) {
  if (fxParticles.length > 360) {
    fxParticles.splice(0, fxParticles.length - 360);
  }
  if (meteors.length > 14) {
    meteors.splice(0, meteors.length - 14);
  }
  fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  fxCtx.globalCompositeOperation = "lighter";

  if (Math.random() < 0.006) {
    spawnMeteorShower(1);
  }

  for (let i = meteors.length - 1; i >= 0; i -= 1) {
    const meteor = meteors[i];
    meteor.life -= delta;
    meteor.x += meteor.vx;
    meteor.y += meteor.vy;
    const alpha = Math.max(0, Math.min(1, meteor.life));
    const gradient = fxCtx.createLinearGradient(meteor.x, meteor.y, meteor.x - meteor.vx * meteor.length * 0.08, meteor.y - meteor.vy * meteor.length * 0.08);
    gradient.addColorStop(0, meteor.color);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    fxCtx.strokeStyle = gradient;
    fxCtx.globalAlpha = alpha;
    fxCtx.lineWidth = 2.4;
    fxCtx.beginPath();
    fxCtx.moveTo(meteor.x, meteor.y);
    fxCtx.lineTo(meteor.x - meteor.vx * meteor.length * 0.08, meteor.y - meteor.vy * meteor.length * 0.08);
    fxCtx.stroke();
    if (meteor.life <= 0 || meteor.y > window.innerHeight + 120) {
      meteors.splice(i, 1);
    }
  }

  for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
    const wave = shockwaves[i];
    wave.life -= delta;
    wave.radius += 220 * delta;
    fxCtx.globalAlpha = Math.max(0, wave.life);
    fxCtx.strokeStyle = wave.color;
    fxCtx.lineWidth = 2;
    fxCtx.beginPath();
    fxCtx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    fxCtx.stroke();
    if (wave.life <= 0) {
      shockwaves.splice(i, 1);
    }
  }

  for (let i = fxParticles.length - 1; i >= 0; i -= 1) {
    const p = fxParticles[i];
    p.life -= delta;
    if (p.tx !== undefined) {
      p.x += (p.tx - p.x) * 0.035 + p.vx;
      p.y += (p.ty - p.y) * 0.035 + p.vy;
    } else {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.018;
    }
    p.vx *= 0.985;
    p.vy *= 0.985;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    fxCtx.globalAlpha = alpha;
    fxCtx.shadowColor = p.color;
    fxCtx.shadowBlur = p.kind === "heart" ? 10 : 8;
    if (p.kind === "heart") {
      drawMiniHeart(fxCtx, p.x, p.y, p.size * 0.42, p.color, alpha);
    } else {
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
    }
    if (p.life <= 0) {
      fxParticles.splice(i, 1);
    }
  }
  fxCtx.shadowBlur = 0;
  fxCtx.globalAlpha = 1;
  fxCtx.globalCompositeOperation = "source-over";
}

function handleSceneClick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  pointer.x = (x / rect.width) * 2 - 1;
  pointer.y = -(y / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableObjects, false);

  if (!hits.length) {
    spawnSparkle(event.clientX, event.clientY, Math.random() > 0.5 ? "#55d9ff" : "#ffd36a", 28, 0.85);
    return;
  }

  const type = hits[0].object.userData.hotspot;
  const screen = projectToScreen(hits[0].point);
  if (type === "rocket") {
    launch();
    revealSecret("火箭彩蛋解锁：这一束推力，专门送他去更亮的下一岁。");
  } else if (type === "moon") {
    lunarSequence();
  } else if (type === "chip") {
    chipSequence();
  } else {
    spawnHeartBurst(screen.x, screen.y, 7, "#ffd36a");
    revealSecret("地球彩蛋解锁：无论轨道多远，偏爱都会准时回传。");
  }
}

nameInput.addEventListener("input", updateName);
yearInput.addEventListener("input", drawPatch);
launchButton.addEventListener("click", launch);
lunarButton.addEventListener("click", lunarSequence);
chipButton.addEventListener("click", chipSequence);
orbitButton.addEventListener("click", switchOrbit);
patchButton.addEventListener("click", () => {
  drawPatch();
  patchModal.hidden = false;
});
closePatch.addEventListener("click", () => {
  patchModal.hidden = true;
});
canvas.addEventListener("click", handleSceneClick);

function beginIntroHold() {
  if (introComplete) return;
  introHolding = true;
  holdLaunch.classList.add("charging");
}

function endIntroHold() {
  introHolding = false;
  holdLaunch.classList.remove("charging");
}

holdLaunch.addEventListener("pointerdown", (event) => {
  holdLaunch.setPointerCapture(event.pointerId);
  beginIntroHold();
});
holdLaunch.addEventListener("pointerup", endIntroHold);
holdLaunch.addEventListener("pointercancel", endIntroHold);
holdLaunch.addEventListener("pointerleave", endIntroHold);
holdLaunch.addEventListener("click", () => {
  if (!introComplete && introHold < 0.2) {
    introHold = 0.35;
  }
});
heroName.addEventListener("click", () => {
  nameTapCount += 1;
  const rect = heroName.getBoundingClientRect();
  spawnHeartBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 6.8, "#ff7d73");
  if (nameTapCount >= 3) {
    nameTapCount = 0;
    easterHeartActive = 2.4;
    heartConstellation.visible = true;
    heartConstellation.position.set(-0.6, 1.35, -1.4);
    revealSecret(`${nameInput.value.trim() || "樊梓宸"} 的隐藏心动星座已点亮。`);
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeFxLayer();
});

function animate() {
  const t = clock.getElapsedTime();
  const delta = Math.min(0.05, t - lastFrameTime || clock.getDelta());
  lastFrameTime = t;
  boost = Math.max(0, boost - delta * 0.36);
  lunarBoost = Math.max(0, lunarBoost - delta * 0.22);
  chipPulse = Math.max(0, chipPulse - delta * 0.42);
  if (!introComplete) {
    introHold = Math.max(0, Math.min(1, introHold + (introHolding ? delta * 0.95 : -delta * 0.55)));
    holdProgress.style.setProperty("--hold", `${Math.round(introHold * 100)}%`);
    if (introHold >= 1) {
      completeIntro();
    }
  }

  const orbitRadius = [5.4, 7.0, 9.0][orbitMode] + boost * 2.3;
  const angle = t * (0.34 + boost * 1.15) + lunarBoost * 0.65;
  rocket.position.set(
    Math.cos(angle) * orbitRadius - 1.1,
    Math.sin(angle * 0.72) * 2.1 + boost * 1.4,
    Math.sin(angle) * 2.8,
  );
  rocket.rotation.set(0.22 + Math.sin(angle) * 0.25, angle + Math.PI * 0.62, Math.cos(angle) * 0.22);
  rocket.userData.coreFlame.scale.setScalar(1 + Math.sin(t * 24) * 0.18 + boost * 1.2);
  rocket.userData.coreFlame.material.opacity = 0.48 + Math.sin(t * 18) * 0.16 + boost * 0.34;
  for (const key of ["flame0", "flame1"]) {
    rocket.userData[key].scale.setScalar(1 + Math.sin(t * 20) * 0.12 + boost * 0.8);
    rocket.userData[key].material.opacity = 0.42 + boost * 0.36;
  }

  lander.position.y = -3.45 + Math.sin(t * 1.6) * 0.035 + lunarBoost * 0.45;
  lander.rotation.y = -0.35 + Math.sin(t * 0.8) * 0.08;
  lunarSurface.rotation.y = Math.sin(t * 0.14) * 0.04;
  lunarTrajectory.material.opacity = 0.28 + boost * 0.34 + lunarBoost * 0.26;

  satellite.position.set(Math.cos(t * 0.62 + 2.3) * 8.6, Math.sin(t * 0.7) * 1.7 + 2.6, Math.sin(t * 0.62 + 2.3) * 3.1 - 3);
  satellite.rotation.set(t * 0.4, t * 1.2, 0.2);

  const chipScale = 1 + chipPulse * 0.08 + Math.sin(t * 2.6) * 0.01;
  chip.scale.setScalar(chipScale);
  chip.rotation.y = -0.22 + Math.sin(t * 0.38) * 0.28 + chipPulse * 0.5;
  chip.rotation.x = -0.55 + Math.sin(t * 0.26) * 0.08;
  chip.userData.die.material.emissiveIntensity = 0.68 + Math.sin(t * 5.8) * 0.2 + chipPulse * 0.95;
  circuitHalo.rotation.copy(chip.rotation);
  circuitHalo.position.copy(chip.position);
  circuitHalo.scale.set(1.65 + chipPulse * 0.18, 1.28 + chipPulse * 0.12, 1);
  circuitHalo.children.forEach((line, index) => {
    line.material.opacity = 0.18 + ((Math.sin(t * 3 + index) + 1) / 2) * 0.34 + chipPulse * 0.22;
  });
  auroraRibbons.children.forEach((line, index) => {
    line.position.y = Math.sin(t * 0.7 + index) * 0.08;
    line.material.opacity = 0.12 + Math.sin(t * 0.9 + index) * 0.04 + chipPulse * 0.06;
  });
  easterHeartActive = Math.max(0, easterHeartActive - delta * 0.28);
  if (heartConstellation.visible) {
    const opacity = Math.min(1, easterHeartActive) * (0.76 + Math.sin(t * 5) * 0.18);
    heartConstellation.userData.line.material.opacity = Math.max(0, opacity);
    heartConstellation.userData.stars.material.opacity = Math.max(0, opacity);
    heartConstellation.rotation.z = Math.sin(t * 0.8) * 0.09;
    heartConstellation.scale.setScalar(1.15 + Math.sin(t * 2.1) * 0.05 + easterHeartActive * 0.05);
    if (easterHeartActive <= 0.02) {
      heartConstellation.visible = false;
    }
  }
  loveOrbit.rotation.z = 0.05 + Math.sin(t * 0.22) * 0.08;
  loveOrbit.rotation.y = -0.18 + Math.sin(t * 0.16) * 0.12;
  loveOrbit.children.forEach((line, index) => {
    line.material.opacity = 0.13 + Math.sin(t * 0.8 + index) * 0.04 + (index === 0 ? 0.16 : 0.08) + chipPulse * 0.04;
  });

  starsA.rotation.y += delta * 0.015;
  starsB.rotation.y -= delta * 0.026;
  starsC.rotation.x += delta * 0.014;
  orbitRings.rotation.y = Math.sin(t * 0.16) * 0.18;
  orbitRings.rotation.z = t * 0.035;
  earth.group.rotation.y += delta * 0.09;
  earth.land.rotation.y -= delta * 0.018;
  earth.clouds.rotation.y += delta * 0.12;
  moon.position.x = Math.cos(t * 0.18 + 1.3) * 5.8 - 1;
  moon.position.z = Math.sin(t * 0.18 + 1.3) * 2.3 - 1.6;
  moon.rotation.y += delta * 0.08;

  const altitudeValue = Math.round(384400 + Math.sin(t * 1.1) * 860 + boost * 14800 + lunarBoost * 5200).toLocaleString("en-US");
  altitude.textContent = `${altitudeValue} km`;
  heartRate.textContent = `${Math.round(121 + Math.sin(t * 3.3) * 7 + boost * 26 + chipPulse * 9)} bpm`;
  biasStatus.textContent = `${(1.21 + Math.sin(t * 1.7) * 0.018 + chipPulse * 0.05).toFixed(2)} V`;
  gainStatus.textContent = `${(42 + Math.sin(t * 1.2) * 1.6 + chipPulse * 4.8).toFixed(1)} dB`;
  noiseFloor.textContent = `${Math.max(7, Math.round(18 + Math.sin(t * 2.2) * 3 - chipPulse * 7))} nV/√Hz`;
  if (activePhase !== "chip") {
    signalLock.textContent = Math.sin(t * 1.4) > -0.6 ? "PHASED" : "TRACK";
  }

  chipLight.intensity = 16 + chipPulse * 28 + Math.sin(t * 4.4) * 4;
  drawWaveform(t);

  camera.position.x = Math.sin(t * 0.12) * 0.65 + (activePhase === "chip" ? 0.5 : 0);
  camera.position.y = 2.35 + Math.sin(t * 0.09) * 0.22 + (activePhase === "lunar" ? 0.18 : 0);
  camera.lookAt(1.0, 0.05, -1.2);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

updateName();
setPhase("ready");
drawPatch();
resizeFxLayer();
animate();
