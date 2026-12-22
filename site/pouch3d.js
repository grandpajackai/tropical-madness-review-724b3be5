/* Tropical Madness — Live Interactive 3D Foil Pouch & Web Audio Engine (100% Open-Source Three.js) */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* --------------------------------------------------------------------------
   1. Web Audio API Synthesizer (Zero audio files — foil crinkle + chip crunch)
   -------------------------------------------------------------------------- */
class CrunchAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  playCrackOpen() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Layer A: Foil tear / crinkle (bandpass noise burst)
    const foilLen = Math.floor(ctx.sampleRate * 0.22);
    const foilBuf = ctx.createBuffer(1, foilLen, ctx.sampleRate);
    const foilData = foilBuf.getChannelData(0);
    for (let i = 0; i < foilLen; i++) {
      const env = Math.sin((i / foilLen) * Math.PI) * Math.pow(1 - i / foilLen, 0.7);
      foilData[i] = (Math.random() * 2 - 1) * env;
    }
    const foilSrc = ctx.createBufferSource();
    foilSrc.buffer = foilBuf;
    const foilFilter = ctx.createBiquadFilter();
    foilFilter.type = "bandpass";
    foilFilter.frequency.setValueAtTime(2200, now);
    foilFilter.frequency.exponentialRampToValueAtTime(5400, now + 0.18);
    foilFilter.Q.value = 2.2;
    const foilGain = ctx.createGain();
    foilGain.gain.setValueAtTime(0.24, now);
    foilGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    foilSrc.connect(foilFilter).connect(foilGain).connect(ctx.destination);
    foilSrc.start(now);

    // Layer B: Crisp kettle-chip crunch (staggered high-frequency snap transients)
    [0.14, 0.19, 0.25].forEach((offset, idx) => {
      const cLen = Math.floor(ctx.sampleRate * 0.065);
      const cBuf = ctx.createBuffer(1, cLen, ctx.sampleRate);
      const cData = cBuf.getChannelData(0);
      for (let i = 0; i < cLen; i++) {
        const decay = Math.exp(-i / (cLen * 0.22));
        cData[i] = (Math.random() * 2 - 1) * decay;
      }
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = cBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1400 + idx * 550;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 - idx * 0.03, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
      cSrc.connect(hp).connect(g).connect(ctx.destination);
      cSrc.start(now + offset);
    });
  }
  playSealBack() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = "bandpass";
    lp.frequency.setValueAtTime(3400, now);
    lp.frequency.exponentialRampToValueAtTime(1100, now + 0.15);
    lp.Q.value = 2.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(lp).connect(gain).connect(ctx.destination);
    src.start(now);
  }
}

const crunchAudio = new CrunchAudio();

/* --------------------------------------------------------------------------
   2. Logo Loader & Procedural Canvas Textures (Label, Foil Crimp, Plantain Chip)
   -------------------------------------------------------------------------- */
let cachedLogoPromise = null;
function loadBrandLogo() {
  if (cachedLogoPromise) return cachedLogoPromise;
  cachedLogoPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "assets/tm-logo-transparent.png";
  });
  return cachedLogoPromise;
}

function createCrimpTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  for (let x = 0; x < c.width; x++) {
    const v = Math.floor(128 + Math.sin((x / 8) * Math.PI * 2) * 95);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function createChipTexture(baseHex, edgeHex, spiceHex) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const cx = 128, cy = 128;

  const grad = ctx.createRadialGradient(cx, cy, 14, cx, cy, 122);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.72, baseHex);
  grad.addColorStop(0.92, edgeHex);
  grad.addColorStop(1, "#6E3E0B");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic plantain radial ridges
  ctx.strokeStyle = "rgba(110, 62, 11, 0.22)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
    ctx.stroke();
  }

  // Characteristic plantain center seed star
  ctx.fillStyle = "rgba(92, 48, 12, 0.45)";
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 14, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Seasoning & flaky salt flecks
  ctx.fillStyle = spiceHex;
  for (let i = 0; i < 42; i++) {
    const rx = 28 + ((i * 73) % 200);
    const ry = 28 + ((i * 137) % 200);
    ctx.globalAlpha = 0.45 + (i % 4) * 0.12;
    ctx.fillRect(rx, ry, 3 + (i % 3), 2 + (i % 3));
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPouchLabelTexture(theme, logoImg) {
  const W = 1024, H = 1536;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  // Base vertical gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bodyTop);
  bg.addColorStop(1, theme.bodyBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle heritage botanical palm leaf watermark arcs
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(W * 0.92, H * 0.28, 160 + i * 74, Math.PI * 0.6, Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.restore();

  // Top origin bar
  ctx.fillStyle = theme.accentBand;
  ctx.fillRect(0, 0, W, 118);
  ctx.fillStyle = theme.bandText;
  ctx.font = "700 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.letterSpacing = "6px";
  ctx.fillText("ECUADORIAN KETTLE CRAFT  ·  SMALL BATCH", W / 2, 72);

  // Subtle hairline frame
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 148, W - 96, H - 196);

  // Real Tropical Madness Logo
  if (logoImg) {
    const maxW = 790;
    const ratio = logoImg.height / logoImg.width;
    const drawW = maxW;
    const drawH = drawW * ratio;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(logoImg, (W - drawW) / 2, 195, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = theme.textColor;
    ctx.font = "800 96px Georgia, serif";
    ctx.fillText("Tropical Madness", W / 2, 390);
  }

  // Stylized clear-window band showing golden kettle chips inside
  const winY = 640, winH = 390;
  ctx.save();
  ctx.fillStyle = "#2A1B0C";
  ctx.fillRect(68, winY, W - 136, winH);

  // Clip to window and draw layered golden chips
  ctx.beginPath();
  ctx.rect(68, winY, W - 136, winH);
  ctx.clip();

  const chipGradBg = ctx.createLinearGradient(0, winY, 0, winY + winH);
  chipGradBg.addColorStop(0, "#3A220B");
  chipGradBg.addColorStop(1, "#1C1005");
  ctx.fillStyle = chipGradBg;
  ctx.fillRect(68, winY, W - 136, winH);

  for (let i = 0; i < 36; i++) {
    const x = 90 + ((i * 119) % (W - 180));
    const y = winY + 42 + ((i * 79) % (winH - 76));
    const rx = 62 + (i % 4) * 12;
    const ry = 44 + (i % 3) * 9;
    const rot = ((i * 37) % 180) * (Math.PI / 180);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const cg = ctx.createRadialGradient(0, 0, 8, 0, 0, rx);
    cg.addColorStop(0, theme.chipBase);
    cg.addColorStop(0.8, theme.chipBase);
    cg.addColorStop(1, theme.chipEdge);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(85,44,8,0.4)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Glossy window reflection sweep
  const sheen = ctx.createLinearGradient(68, winY, W - 68, winY + winH);
  sheen.addColorStop(0, "rgba(255,255,255,0.22)");
  sheen.addColorStop(0.32, "rgba(255,255,255,0.04)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.16)");
  sheen.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(68, winY, W - 136, winH);
  ctx.restore();

  // Window hairline border
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(68, winY, W - 136, winH);

  // Lower flavor band
  ctx.fillStyle = theme.accentBand;
  ctx.fillRect(68, 1068, W - 136, 224);

  ctx.fillStyle = theme.bandText;
  ctx.textAlign = "center";
  ctx.font = "800 84px 'Fraunces', Georgia, serif";
  ctx.fillText(theme.flavorTitle, W / 2, 1172);

  ctx.font = "600 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.globalAlpha = 0.9;
  ctx.fillText(theme.flavorSub, W / 2, 1236);
  ctx.globalAlpha = 1;

  // Bottom clean-label footer strip
  ctx.fillStyle = theme.textColor;
  ctx.font = "700 24px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText("GLUTEN FREE · NON-GMO · VEGAN", 76, 1396);
  ctx.textAlign = "right";
  ctx.fillText(theme.netWt, W - 76, 1396);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------------------------------------------------
   3. PMREM Studio Lighting Generator
   -------------------------------------------------------------------------- */
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x16120e);

  // Overhead off-axis key softbox
  const keyBox = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5),
    new THREE.MeshBasicMaterial({ color: 0xfff5e4, side: THREE.DoubleSide })
  );
  keyBox.position.set(2.5, 4.5, 3.5);
  keyBox.lookAt(0, 0, 0);
  studio.add(keyBox);

  // Left warm vertical strip rim light
  const leftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 9),
    new THREE.MeshBasicMaterial({ color: 0xffe0a3, side: THREE.DoubleSide })
  );
  leftStrip.position.set(-5.2, 0.5, 1.2);
  leftStrip.lookAt(0, 0, 0);
  studio.add(leftStrip);

  // Right cool-neutral vertical strip rim light
  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 8.5),
    new THREE.MeshBasicMaterial({ color: 0xdceeff, side: THREE.DoubleSide })
  );
  rightStrip.position.set(5.2, 0.5, 1.5);
  rightStrip.lookAt(0, 0, 0);
  studio.add(rightStrip);

  // Warm floor bounce
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0x2c2217, side: THREE.DoubleSide })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.2;
  studio.add(floor);

  const envTex = pmrem.fromScene(studio, 0.035).texture;
  pmrem.dispose();
  return envTex;
}

/* --------------------------------------------------------------------------
   4. Procedural 3D Foil Pouch + Ridged Chips Geometry Builder
   -------------------------------------------------------------------------- */
function createPillowPouchGeometry(W, H, D) {
  const geo = new THREE.BoxGeometry(W, H, D, 28, 36, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / (W * 0.5); // -1 .. 1
    const ny = y / (H * 0.5); // -1 .. 1

    // Pinch smoothly toward top, bottom, and side seams
    const vertPinch = Math.cos(ny * Math.PI * 0.485);
    const horizPinch = Math.cos(nx * Math.PI * 0.46);
    const pillow = Math.max(0.08, Math.pow(vertPinch, 0.72) * Math.pow(horizPinch, 0.55));

    // Slight natural gusset fullness near lower third
    const lowerFullness = 1 + 0.14 * Math.exp(-Math.pow((ny + 0.25) / 0.55, 2));
    z = z * pillow * lowerFullness;

    // Very slight organic inward waist curve on sides
    x = x * (1 - 0.025 * Math.sin((ny + 1) * Math.PI * 0.5));

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createChipGeometry() {
  const geo = new THREE.CylinderGeometry(0.21, 0.20, 0.028, 24, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Oval slice + natural kettle curl
    x *= 1.18;
    z *= 0.88;
    y += Math.sin(x * 7.5) * 0.018 + Math.cos(z * 8.0) * 0.012;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPouchAssembly(theme, logoImg, crimpTex) {
  const group = new THREE.Group();
  const W = 1.56, H = 2.26, D = 0.56;

  const labelTex = createPouchLabelTexture(theme, logoImg);
  const sideMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.bodyBottom),
    roughness: 0.36,
    metalness: 0.16,
    clearcoat: 0.25,
    envMapIntensity: 1.2
  });
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.25
  });

  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
  const bodyGeo = createPillowPouchGeometry(W, H, D);
  const bodyMesh = new THREE.Mesh(bodyGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat]);
  group.add(bodyMesh);

  // Metallic crimped foil material
  const foilMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.sealColor),
    bumpMap: crimpTex,
    bumpScale: 0.018,
    roughness: 0.22,
    metalness: 0.84,
    clearcoat: 0.4,
    envMapIntensity: 1.5
  });

  // Bottom crimped seal
  const bottomSeal = new THREE.Mesh(new THREE.BoxGeometry(W * 1.005, 0.15, 0.045), foilMat);
  bottomSeal.position.set(0, -H / 2 - 0.06, 0);
  group.add(bottomSeal);

  // Articulated Top Seal (peels open on Crack Open!)
  const topSealPivot = new THREE.Group();
  topSealPivot.position.set(0, H / 2 + 0.02, -0.02);
  const topSeal = new THREE.Mesh(new THREE.BoxGeometry(W * 1.005, 0.18, 0.045), foilMat);
  topSeal.position.set(0, 0.07, 0.02);
  topSealPivot.add(topSeal);
  group.add(topSealPivot);

  function updateTheme(newTheme) {
    const newTex = createPouchLabelTexture(newTheme, logoImg);
    if (frontMat.map) frontMat.map.dispose();
    frontMat.map = newTex;
    frontMat.needsUpdate = true;
    sideMat.color.set(newTheme.bodyBottom);
    foilMat.color.set(newTheme.sealColor);
  }

  return { group, topSealPivot, updateTheme, bodyMesh };
}

function buildExplodedContents(theme) {
  const container = new THREE.Group();
  const chipGeo = createChipGeometry();
  const chipTex = createChipTexture(theme.chipBase, theme.chipEdge, theme.spiceColor);
  const chipMat = new THREE.MeshStandardMaterial({
    map: chipTex,
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.85
  });

  const saltGeo = new THREE.OctahedronGeometry(0.032, 0);
  const saltMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.35,
    clearcoat: 0.8,
    envMapIntensity: 1.6
  });

  const spiceMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.spiceColor),
    roughness: 0.5
  });

  const chips = [];
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(chipGeo, chipMat);
    const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.35;
    const radius = 0.62 + (i % 4) * 0.34;
    const height = 0.85 + (i % 5) * 0.32;
    mesh.userData = {
      delay: (i % 6) * 0.055,
      startPos: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.72, (Math.random() - 0.5) * 0.14),
      endPos: new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * 0.65 + 0.18),
      rotSpeed: new THREE.Vector3(0.4 + (i % 3) * 0.25, 0.55 + (i % 4) * 0.2, 0.3),
      baseRot: new THREE.Euler(i * 0.7, i * 1.1, i * 0.4),
      scale: 0.85 + (i % 4) * 0.14
    };
    mesh.scale.setScalar(0.001);
    mesh.visible = false;
    container.add(mesh);
    chips.push(mesh);
  }

  const crystals = [];
  for (let i = 0; i < 28; i++) {
    const isSalt = i % 3 !== 0;
    const mesh = new THREE.Mesh(saltGeo, isSalt ? saltMat : spiceMat);
    const angle = (i / 28) * Math.PI * 2;
    const radius = 0.5 + (i % 5) * 0.38;
    const height = 0.65 + (i % 6) * 0.34;
    mesh.userData = {
      delay: (i % 8) * 0.04,
      startPos: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.8, 0),
      endPos: new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * 0.75 + 0.25),
      phase: i * 0.6
    };
    mesh.scale.setScalar(0.001);
    mesh.visible = false;
    container.add(mesh);
    crystals.push(mesh);
  }

  function updateTheme(newTheme) {
    const nextTex = createChipTexture(newTheme.chipBase, newTheme.chipEdge, newTheme.spiceColor);
    if (chipMat.map) chipMat.map.dispose();
    chipMat.map = nextTex;
    chipMat.needsUpdate = true;
    spiceMat.color.set(newTheme.spiceColor);
  }

  function setProgress(p, t) {
    chips.forEach((m) => {
      const d = m.userData;
      const local = Math.max(0, Math.min(1, (p - d.delay) / (1 - d.delay)));
      const eased = 1 - Math.pow(1 - local, 3);
      m.visible = local > 0.01;
      if (!m.visible) return;
      m.position.lerpVectors(d.startPos, d.endPos, eased);
      m.position.y += Math.sin(t * 1.4 + d.delay * 18) * 0.055 * eased;
      m.rotation.set(
        d.baseRot.x + t * d.rotSpeed.x * 0.45 * eased,
        d.baseRot.y + t * d.rotSpeed.y * 0.45 * eased,
        d.baseRot.z + t * d.rotSpeed.z * 0.45 * eased
      );
      m.scale.setScalar(Math.max(0.001, d.scale * eased));
    });

    crystals.forEach((m) => {
      const d = m.userData;
      const local = Math.max(0, Math.min(1, (p - d.delay) / (1 - d.delay)));
      const eased = 1 - Math.pow(1 - local, 2.5);
      m.visible = local > 0.01;
      if (!m.visible) return;
      m.position.lerpVectors(d.startPos, d.endPos, eased);
      m.position.y += Math.cos(t * 1.8 + d.phase) * 0.045 * eased;
      m.rotation.set(t + d.phase, t * 1.3, d.phase);
      m.scale.setScalar(Math.max(0.001, eased));
    });
  }

  return { container, updateTheme, setProgress };
}

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

/* --------------------------------------------------------------------------
   5. Hero 3D Stage (Home Page: Flavor Switch + Crack Open + 3-Beat Scroll Story)
   -------------------------------------------------------------------------- */
export async function mountHero3D(opts) {
  const canvasWrap = document.getElementById(opts.canvasWrapId);
  const fallbackEl = document.getElementById(opts.fallbackId);
  const scrollTrack = document.getElementById(opts.scrollTrackId);
  if (!canvasWrap) return null;

  const catalog = (window.TM_CATALOG || []).filter((p) => p.category === "plantain" || p.category === "root").slice(0, 6);
  let activeProduct = catalog[0];

  if (!canUseWebGL() || !activeProduct) {
    if (fallbackEl) fallbackEl.hidden = false;
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    if (fallbackEl) fallbackEl.hidden = false;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasWrap.innerHTML = "";
  canvasWrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0.18, 5.4);

  scene.environment = buildStudioEnvironment(renderer);

  // Subtle physical studio lights
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
  keyLight.position.set(3.2, 4.4, 4.2);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(new THREE.Color(activeProduct.pouchTheme.lightTint), 2.2, 12);
  rimLight.position.set(-3.0, 1.4, -1.5);
  scene.add(rimLight);

  const fillLight = new THREE.AmbientLight(0xfff8ef, 0.32);
  scene.add(fillLight);

  const [logoImg] = await Promise.all([loadBrandLogo()]);
  const crimpTex = createCrimpTexture();

  // Main hero rig
  const rig = new THREE.Group();
  scene.add(rig);

  const heroPouch = buildPouchAssembly(activeProduct.pouchTheme, logoImg, crimpTex);
  rig.add(heroPouch.group);

  const exploded = buildExplodedContents(activeProduct.pouchTheme);
  rig.add(exploded.container);

  // Companion flanking pouches for Scroll Beat 3 (Variety Fan)
  const leftPouch = buildPouchAssembly(catalog[1].pouchTheme, logoImg, crimpTex);
  const rightPouch = buildPouchAssembly(catalog[3].pouchTheme, logoImg, crimpTex);
  leftPouch.group.position.set(-1.3, -0.08, -0.9);
  leftPouch.group.scale.setScalar(0.001);
  leftPouch.group.visible = false;
  rightPouch.group.position.set(1.3, -0.08, -0.9);
  rightPouch.group.scale.setScalar(0.001);
  rightPouch.group.visible = false;
  rig.add(leftPouch.group);
  rig.add(rightPouch.group);

  // Soft contact shadow disc below pouch
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext("2d");
  const sg = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sg.addColorStop(0, "rgba(0,0,0,0.48)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.45;
  scene.add(shadowPlane);

  // State
  let isOpen = false;
  let targetOpen = 0;
  let currentOpen = 0;
  let scrollProg = 0;
  let pointerX = 0, pointerY = 0;
  let smoothPX = 0, smoothPY = 0;
  let activeBeat = 0;

  // Callout anchors in 3D space (visible when pouch is cracked open)
  const calloutAnchors = [
    new THREE.Vector3(-1.25, 1.28, 0.25),
    new THREE.Vector3(1.28, 1.05, 0.2),
    new THREE.Vector3(0.0, 1.72, 0.15)
  ];
  const calloutEls = [
    document.getElementById("tm-callout-0"),
    document.getElementById("tm-callout-1"),
    document.getElementById("tm-callout-2")
  ];

  function updateCalloutCopy(product) {
    const list = product.pouchTheme.callouts || [];
    calloutEls.forEach((el, i) => {
      if (!el || !list[i]) return;
      el.querySelector(".tm-co-title").textContent = list[i].label;
      el.querySelector(".tm-co-sub").textContent = list[i].detail;
    });
  }
  updateCalloutCopy(activeProduct);

  function setFlavor(slug) {
    const prod = catalog.find((p) => p.slug === slug) || catalog[0];
    activeProduct = prod;
    heroPouch.updateTheme(prod.pouchTheme);
    exploded.updateTheme(prod.pouchTheme);
    rimLight.color.set(prod.pouchTheme.lightTint);
    updateCalloutCopy(prod);

    // Update companion pouches to two different flavors
    const others = catalog.filter((p) => p.slug !== prod.slug);
    if (others[0]) leftPouch.updateTheme(others[0].pouchTheme);
    if (others[2] || others[1]) rightPouch.updateTheme((others[2] || others[1]).pouchTheme);

    if (typeof opts.onFlavorChange === "function") {
      opts.onFlavorChange(prod);
    }
  }

  function setOpenState(nextOpen, playSound = true) {
    isOpen = Boolean(nextOpen);
    targetOpen = isOpen ? 1 : 0;
    if (playSound) {
      if (isOpen) crunchAudio.playCrackOpen();
      else crunchAudio.playSealBack();
    }
    if (typeof opts.onOpenChange === "function") {
      opts.onOpenChange(isOpen, activeProduct);
    }
  }

  function toggleSound() {
    crunchAudio.enabled = !crunchAudio.enabled;
    return crunchAudio.enabled;
  }

  // Resize handler
  function resize() {
    const rect = canvasWrap.getBoundingClientRect();
    const w = Math.max(280, rect.width);
    const h = Math.max(320, rect.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  // Pointer tracking for subtle live studio reflection shift
  window.addEventListener("pointermove", (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // Scroll tracking across the 3-beat sticky hero story
  function onScroll() {
    if (!scrollTrack) return;
    const rect = scrollTrack.getBoundingClientRect();
    const total = Math.max(1, rect.height - window.innerHeight);
    scrollProg = Math.max(0, Math.min(1, -rect.top / total));

    const beat = scrollProg < 0.36 ? 0 : (scrollProg < 0.72 ? 1 : 2);
    if (beat !== activeBeat) {
      activeBeat = beat;
      if (typeof opts.onBeatChange === "function") {
        opts.onBeatChange(beat);
      }
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Animation loop
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    smoothPX += (pointerX - smoothPX) * 0.06;
    smoothPY += (pointerY - smoothPY) * 0.06;
    currentOpen += (targetOpen - currentOpen) * Math.min(1, dt * 5.2);

    // Scroll-directed camera & rig framing
    // Beat 1 (0..0.36): 3/4 Hero | Beat 2 (0.36..0.72): Macro Close-Up | Beat 3 (0.72..1.0): 3-Bag Fan
    const b2 = Math.max(0, Math.min(1, (scrollProg - 0.28) / 0.25)) * (1 - Math.max(0, Math.min(1, (scrollProg - 0.65) / 0.2)));
    const b3 = Math.max(0, Math.min(1, (scrollProg - 0.66) / 0.24));

    const isMobile = window.innerWidth < 860;
    const baseZ = isMobile ? 6.2 : 5.35;
    const camZ = baseZ - b2 * 1.05 + b3 * 0.95 + currentOpen * 0.45;
    const camY = 0.16 + currentOpen * 0.34 - b2 * 0.12;
    camera.position.z += (camZ - camera.position.z) * 0.08;
    camera.position.y += (camY - camera.position.y) * 0.08;
    camera.lookAt(0, currentOpen * 0.24, 0);

    // Live studio key light subtle shift with cursor / idle drift
    const driftX = REDUCED_MOTION ? 0 : Math.sin(t * 0.55) * 0.45;
    keyLight.position.x = 3.0 + smoothPX * 2.1 + driftX;
    keyLight.position.y = 4.2 - smoothPY * 1.1;

    // Hero pouch gentle float + interactive tilt + scroll rotation
    const idleFloat = REDUCED_MOTION ? 0 : Math.sin(t * 1.45) * 0.055;
    rig.position.y = idleFloat - currentOpen * 0.16;
    heroPouch.group.rotation.y = smoothPX * 0.28 + b2 * 0.48 + (REDUCED_MOTION ? 0 : Math.sin(t * 0.7) * 0.08);
    heroPouch.group.rotation.x = smoothPY * 0.12 - b2 * 0.16 - currentOpen * 0.08;

    // Top foil seal peels back smoothly
    heroPouch.topSealPivot.rotation.x = -currentOpen * 1.38;
    heroPouch.topSealPivot.position.y = 1.15 + currentOpen * 0.08;

    // Exploded chips & salt crystals
    exploded.setProgress(currentOpen, t);

    // Flanking pouches fan out cleanly in Beat 3
    const fan = b3 * (1 - currentOpen * 0.85);
    leftPouch.group.visible = fan > 0.02;
    rightPouch.group.visible = fan > 0.02;
    if (fan > 0.02) {
      const s = 0.86 * fan;
      leftPouch.group.scale.setScalar(s);
      rightPouch.group.scale.setScalar(s);
      leftPouch.group.position.set(-1.55 * fan, -0.1, -0.75);
      leftPouch.group.rotation.set(0, 0.28 * fan, 0.12 * fan);
      rightPouch.group.position.set(1.55 * fan, -0.1, -0.75);
      rightPouch.group.rotation.set(0, -0.28 * fan, -0.12 * fan);
    }

    // Project 2D ingredient callouts when cracked open
    const rect = canvasWrap.getBoundingClientRect();
    calloutEls.forEach((el, i) => {
      if (!el) return;
      const show = currentOpen > 0.55;
      el.classList.toggle("visible", show);
      if (!show) return;
      projVec.copy(calloutAnchors[i]).applyMatrix4(rig.matrixWorld).project(camera);
      const x = (projVec.x * 0.5 + 0.5) * rect.width;
      const y = (-projVec.y * 0.5 + 0.5) * rect.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    });

    renderer.render(scene, camera);
  }
  animate();

  return {
    setFlavor,
    setOpenState,
    toggleOpen: () => setOpenState(!isOpen, true),
    toggleSound,
    getActiveProduct: () => activeProduct,
    isOpen: () => isOpen
  };
}

/* --------------------------------------------------------------------------
   6. Product Detail Page 3D Viewer (Drag-to-Rotate + Crack Open)
   -------------------------------------------------------------------------- */
export async function mountProductPouch3D(containerEl, initialProduct) {
  if (!containerEl || !initialProduct || !canUseWebGL()) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  containerEl.innerHTML = "";
  containerEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.12, 5.2);
  scene.environment = buildStudioEnvironment(renderer);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
  keyLight.position.set(3, 4, 4);
  scene.add(keyLight);
  scene.add(new THREE.AmbientLight(0xfff8ef, 0.35));

  const [logoImg] = await Promise.all([loadBrandLogo()]);
  const crimpTex = createCrimpTexture();

  const rig = new THREE.Group();
  scene.add(rig);

  const pouch = buildPouchAssembly(initialProduct.pouchTheme, logoImg, crimpTex);
  rig.add(pouch.group);
  const exploded = buildExplodedContents(initialProduct.pouchTheme);
  rig.add(exploded.container);

  let isOpen = false;
  let targetOpen = 0;
  let currentOpen = 0;
  let dragging = false;
  let lastX = 0, lastY = 0;
  let rotY = 0.2, rotX = 0;

  renderer.domElement.style.cursor = "grab";
  renderer.domElement.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.style.cursor = "grabbing";
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
    renderer.domElement.style.cursor = "grab";
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotY += (e.clientX - lastX) * 0.01;
    rotX = Math.max(-0.5, Math.min(0.5, rotX + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  function resize() {
    const r = containerEl.getBoundingClientRect();
    const w = Math.max(240, r.width);
    const h = Math.max(280, r.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (!dragging && !REDUCED_MOTION) {
      rotY += dt * 0.28;
    }
    currentOpen += (targetOpen - currentOpen) * Math.min(1, dt * 5.2);
    pouch.group.rotation.y = rotY;
    pouch.group.rotation.x = rotX;
    pouch.topSealPivot.rotation.x = -currentOpen * 1.35;
    exploded.setProgress(currentOpen, t);
    camera.position.z = 5.2 + currentOpen * 0.55;
    camera.position.y = 0.12 + currentOpen * 0.3;
    camera.lookAt(0, currentOpen * 0.2, 0);
    renderer.render(scene, camera);
  }
  animate();

  return {
    resize,
    setProduct: (prod) => {
      pouch.updateTheme(prod.pouchTheme);
      exploded.updateTheme(prod.pouchTheme);
    },
    toggleOpen: () => {
      isOpen = !isOpen;
      targetOpen = isOpen ? 1 : 0;
      if (isOpen) crunchAudio.playCrackOpen();
      else crunchAudio.playSealBack();
      return isOpen;
    }
  };
}
