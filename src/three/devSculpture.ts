import * as THREE from 'three';

export interface DevSculptureRig {
  root: THREE.Group;
  coreGroup: THREE.Group;
  leftBracket: THREE.Mesh;
  rightBracket: THREE.Mesh;
  slashBar: THREE.Mesh;
  dotNode: THREE.Mesh;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  haloRing: THREE.Mesh;
  pedestalGroup: THREE.Group;
  satellitesGroup: THREE.Group;
  satellites: {
    group: THREE.Group;
    radius: number;
    speed: number;
    phase: number;
    tiltX: number;
    yAmp: number;
  }[];
  instancedNodes: THREE.InstancedMesh;
  nodeData: {
    basePos: THREE.Vector3;
    speed: number;
    phase: number;
    scale: number;
    rotSpeed: THREE.Vector3;
  }[];
  groundPlane: THREE.Mesh;
  contactShadow: THREE.Mesh;
  darkMetalMat: THREE.MeshStandardMaterial;
  emeraldMetalMat: THREE.MeshStandardMaterial;
  slateMatteMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createChevronGeometry(dir: 1 | -1): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = dir;
  // Crisp beveled angle bracket shape (< or >)
  shape.moveTo(s * -0.58, 0.76);
  shape.lineTo(s * -0.22, 0.76);
  shape.lineTo(s * 0.42, 0.0);
  shape.lineTo(s * -0.22, -0.76);
  shape.lineTo(s * -0.58, -0.76);
  shape.lineTo(s * 0.06, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function createSlashGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, -0.92);
  shape.lineTo(-0.08, -0.92);
  shape.lineTo(0.36, 0.92);
  shape.lineTo(0.1, 0.92);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createPedestalLathe(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.48, 0.0),
    new THREE.Vector2(1.48, 0.08),
    new THREE.Vector2(1.36, 0.16),
    new THREE.Vector2(1.18, 0.18),
    new THREE.Vector2(1.06, 0.28),
    new THREE.Vector2(0.55, 0.3),
    new THREE.Vector2(0.45, 0.36),
    new THREE.Vector2(0.0, 0.36),
  ];
  return new THREE.LatheGeometry(points, 48);
}

export function buildDevSculpture(
  brushedBump: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture,
  gridTex: THREE.CanvasTexture,
  isDark: boolean,
  castShadow: boolean,
): DevSculptureRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const root = new THREE.Group();

  // Varied PBR materials (distinct roughness & metalness between adjacent parts)
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xe2e8f0 : 0x1e293b,
    metalness: 0.88,
    roughness: 0.22,
    bumpMap: brushedBump,
    bumpScale: 0.015,
  });

  const emeraldMetalMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x22c55e : 0x16a34a,
    metalness: 0.72,
    roughness: 0.26,
    emissive: isDark ? 0x064e26 : 0x052e16,
    emissiveIntensity: isDark ? 0.35 : 0.15,
    bumpMap: brushedBump,
    bumpScale: 0.01,
  });

  const slateMatteMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1b2633 : 0xdbe4ee,
    metalness: 0.12,
    roughness: 0.78,
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x334155 : 0x94a3b8,
    metalness: 0.82,
    roughness: 0.28,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x4ade80 : 0x15803d,
    metalness: 0.25,
    roughness: 0.42,
    emissive: isDark ? 0x16a34a : 0x14532d,
    emissiveIntensity: isDark ? 0.4 : 0.12,
  });

  materials.push(darkMetalMat, emeraldMetalMat, slateMatteMat, ringMat, accentMat);

  // ---- Pedestal (grounded at y = 0) ----
  const pedestalGroup = new THREE.Group();
  const baseGeo = createPedestalLathe();
  geometries.push(baseGeo);
  const baseMesh = new THREE.Mesh(baseGeo, slateMatteMat);
  baseMesh.castShadow = castShadow;
  baseMesh.receiveShadow = true;
  pedestalGroup.add(baseMesh);

  const collarGeo = new THREE.TorusGeometry(1.16, 0.032, 16, 64);
  geometries.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, emeraldMetalMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.22;
  pedestalGroup.add(collarMesh);

  root.add(pedestalGroup);

  // ---- Hero Core: <.dev/> Sculpture (elevated above pedestal) ----
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 2.25, 0);

  const leftGeo = createChevronGeometry(-1);
  const rightGeo = createChevronGeometry(1);
  const slashGeo = createSlashGeometry();
  const dotGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.28, 24);
  const dotCapGeo = new THREE.TorusGeometry(0.165, 0.025, 12, 24);
  geometries.push(leftGeo, rightGeo, slashGeo, dotGeo, dotCapGeo);

  const leftBracket = new THREE.Mesh(leftGeo, darkMetalMat);
  leftBracket.position.set(-1.12, 0, 0);
  leftBracket.castShadow = castShadow;
  coreGroup.add(leftBracket);

  const rightBracket = new THREE.Mesh(rightGeo, darkMetalMat);
  rightBracket.position.set(1.12, 0, 0);
  rightBracket.castShadow = castShadow;
  coreGroup.add(rightBracket);

  const slashBar = new THREE.Mesh(slashGeo, emeraldMetalMat);
  slashBar.position.set(0.24, 0, 0);
  slashBar.castShadow = castShadow;
  coreGroup.add(slashBar);

  const dotNode = new THREE.Mesh(dotGeo, accentMat);
  dotNode.rotation.x = Math.PI / 2;
  dotNode.position.set(-0.36, -0.52, 0);
  dotNode.castShadow = castShadow;
  const dotRing = new THREE.Mesh(dotCapGeo, darkMetalMat);
  dotRing.rotation.x = Math.PI / 2;
  dotNode.add(dotRing);
  coreGroup.add(dotNode);

  // Outer, inner & halo gimbal rings
  const outerRingGeo = new THREE.TorusGeometry(2.15, 0.042, 18, 96);
  const innerRingGeo = new THREE.TorusGeometry(1.72, 0.026, 16, 80);
  const haloRingGeo = new THREE.TorusGeometry(2.68, 0.018, 14, 96);
  geometries.push(outerRingGeo, innerRingGeo, haloRingGeo);

  const outerRing = new THREE.Mesh(outerRingGeo, ringMat);
  outerRing.rotation.set(0.45, 0.2, 0.18);
  coreGroup.add(outerRing);

  const innerRing = new THREE.Mesh(innerRingGeo, emeraldMetalMat);
  innerRing.rotation.set(-0.72, 0.35, -0.2);
  coreGroup.add(innerRing);

  const haloRing = new THREE.Mesh(haloRingGeo, accentMat);
  haloRing.rotation.set(1.18, -0.4, 0.25);
  coreGroup.add(haloRing);

  root.add(coreGroup);

  // ---- 6 Orbiting Curriculum Track Nodes ----
  const satellitesGroup = new THREE.Group();
  satellitesGroup.position.set(0, 2.25, 0);
  const satCoreGeo = new THREE.OctahedronGeometry(0.145, 0);
  const satHaloGeo = new THREE.TorusGeometry(0.22, 0.018, 10, 28);
  geometries.push(satCoreGeo, satHaloGeo);

  const satellites = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(satCoreGeo, i % 2 === 0 ? emeraldMetalMat : darkMetalMat);
    const halo = new THREE.Mesh(satHaloGeo, i % 2 === 0 ? darkMetalMat : emeraldMetalMat);
    halo.rotation.x = Math.PI / 2.2;
    g.add(core, halo);
    satellitesGroup.add(g);
    return {
      group: g,
      radius: 2.38 + (i % 3) * 0.42,
      speed: 0.28 + (i % 3) * 0.09,
      phase: (i / 6) * Math.PI * 2,
      tiltX: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12),
      yAmp: 0.22 + (i % 2) * 0.14,
    };
  });
  root.add(satellitesGroup);

  // ---- Instanced Floating Code Nodes (84 repeated items via InstancedMesh) ----
  const count = 84;
  const instGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  geometries.push(instGeo);
  const instMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.45,
    roughness: 0.35,
  });
  materials.push(instMat);

  const instancedNodes = new THREE.InstancedMesh(instGeo, instMat, count);
  instancedNodes.frustumCulled = false;

  const nodeData: DevSculptureRig['nodeData'] = [];
  const dummyColor = new THREE.Color();
  const dummyMatrix = new THREE.Matrix4();
  const paletteDark = [0x22c55e, 0x16a34a, 0x64748b, 0x94a3b8];
  const paletteLight = [0x16a34a, 0x0f766e, 0x94a3b8, 0x475569];
  const palette = isDark ? paletteDark : paletteLight;

  for (let i = 0; i < count; i += 1) {
    // Deterministic seeded distribution around sculpture perimeter
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 3.2 + ((i * 37) % 100) / 14;
    const height = 0.6 + ((i * 53) % 100) / 20;
    const scale = 0.85 + ((i * 19) % 31) / 100; // ±15%
    const basePos = new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    nodeData.push({
      basePos,
      speed: 0.25 + ((i * 17) % 100) / 180,
      phase: i * 0.71,
      scale,
      rotSpeed: new THREE.Vector3(
        0.2 + ((i * 7) % 10) * 0.04,
        0.25 + ((i * 11) % 10) * 0.05,
        0.15 + ((i * 13) % 10) * 0.03,
      ),
    });

    dummyMatrix.makeTranslation(basePos.x, basePos.y, basePos.z);
    instancedNodes.setMatrixAt(i, dummyMatrix);
    dummyColor.setHex(palette[i % palette.length]);
    instancedNodes.setColorAt(i, dummyColor);
  }
  instancedNodes.instanceMatrix.needsUpdate = true;
  if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;
  root.add(instancedNodes);

  // ---- Ground Grid Plane & Radial Contact Shadow ----
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  geometries.push(groundGeo);
  const groundMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    transparent: true,
    opacity: isDark ? 0.7 : 0.8,
    roughness: 0.92,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(groundMat);

  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.02;
  groundPlane.receiveShadow = true;
  root.add(groundPlane);

  const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
  geometries.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: isDark ? 0.65 : 0.35,
  });
  materials.push(shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.005;
  root.add(contactShadow);

  return {
    root,
    coreGroup,
    leftBracket,
    rightBracket,
    slashBar,
    dotNode,
    outerRing,
    innerRing,
    haloRing,
    pedestalGroup,
    satellitesGroup,
    satellites,
    instancedNodes,
    nodeData,
    groundPlane,
    contactShadow,
    darkMetalMat,
    emeraldMetalMat,
    slateMatteMat,
    ringMat,
    accentMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
