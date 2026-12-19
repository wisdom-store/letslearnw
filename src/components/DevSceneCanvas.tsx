import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ThemeMode } from '../types';
import { buildDevSculpture, DevSculptureRig } from '../three/devSculpture';
import {
  createBrushedBumpTexture,
  createContactShadowTexture,
  createGroundGridTexture,
} from '../three/proceduralTextures';

export type CameraPreset = 'hero' | 'front' | 'top' | 'side';

interface DevSceneCanvasProps {
  theme: ThemeMode;
  interactive: boolean;
  explode: number;
  spinSpeed: number;
  cameraPreset: CameraPreset;
  presetVersion: number;
}

// Pre-allocated module-scope scratch math objects (zero GC in render loop)
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3(0, 2.05, 0);

const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  hero: [3.9, 3.1, 6.2],
  front: [0, 2.35, 6.6],
  top: [0.1, 7.6, 2.4],
  side: [6.8, 2.5, 0.2],
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function DevSceneCanvas({
  theme,
  interactive,
  explode,
  spinSpeed,
  cameraPreset,
  presetVersion,
}: DevSceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ theme, interactive, explode, spinSpeed, cameraPreset, presetVersion });
  const lastPresetVersionRef = useRef(presetVersion);

  propsRef.current = { theme, interactive, explode, spinSpeed, cameraPreset, presetVersion };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialDark = propsRef.current.theme === 'dark';
    const bgHex = initialDark ? 0x0b1117 : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.062);

    // Mandatory studio environment map via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
      0.1,
      80,
    );
    camera.position.set(...PRESET_POSITIONS.hero);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_targetLook);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 13;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.enabled = propsRef.current.interactive;
    controls.update();

    let transitioningCamera = false;
    controls.addEventListener('start', () => {
      transitioningCamera = false;
    });

    // Studio 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(
      initialDark ? 0x93c5fd : 0xe0f2fe,
      initialDark ? 0x0f172a : 0x94a3b8,
      initialDark ? 0.68 : 0.85,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, initialDark ? 1.9 : 1.75);
    keyLight.position.set(5.5, 8.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22c55e, initialDark ? 0.85 : 0.45);
    rimLight.position.set(-5.2, 4.2, -5.0);
    scene.add(rimLight);

    // Procedural CanvasTextures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const brushedBump = createBrushedBumpTexture();
    const contactShadowTex = createContactShadowTexture();
    let gridTex = createGroundGridTexture(initialDark);
    gridTex.anisotropy = maxAniso;

    const rig: DevSculptureRig = buildDevSculpture(
      brushedBump,
      contactShadowTex,
      gridTex,
      initialDark,
      !isSoftwareGl,
    );
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(container.clientHeight || window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    window.addEventListener('resize', resize);

    let appliedDark = initialDark;
    let currentExplode = propsRef.current.explode;
    let elapsed = 0;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;

    const applyTheme = (dark: boolean) => {
      appliedDark = dark;
      const nextBg = dark ? 0x0b1117 : 0xf1f5f9;
      (scene.background as THREE.Color).setHex(nextBg);
      (scene.fog as THREE.FogExp2).color.setHex(nextBg);
      hemi.color.setHex(dark ? 0x93c5fd : 0xe0f2fe);
      hemi.groundColor.setHex(dark ? 0x0f172a : 0x94a3b8);
      hemi.intensity = dark ? 0.68 : 0.85;
      keyLight.intensity = dark ? 1.9 : 1.75;
      rimLight.intensity = dark ? 0.85 : 0.45;

      rig.darkMetalMat.color.setHex(dark ? 0xe2e8f0 : 0x1e293b);
      rig.emeraldMetalMat.color.setHex(dark ? 0x22c55e : 0x16a34a);
      rig.emeraldMetalMat.emissive.setHex(dark ? 0x064e26 : 0x052e16);
      rig.emeraldMetalMat.emissiveIntensity = dark ? 0.35 : 0.15;
      rig.slateMatteMat.color.setHex(dark ? 0x1b2633 : 0xdbe4ee);
      rig.ringMat.color.setHex(dark ? 0x334155 : 0x94a3b8);
      rig.accentMat.color.setHex(dark ? 0x4ade80 : 0x15803d);
      rig.accentMat.emissiveIntensity = dark ? 0.4 : 0.12;
      (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = dark ? 0.65 : 0.35;

      const oldGrid = gridTex;
      gridTex = createGroundGridTexture(dark);
      gridTex.anisotropy = maxAniso;
      const groundMat = rig.groundPlane.material as THREE.MeshStandardMaterial;
      groundMat.map = gridTex;
      groundMat.opacity = dark ? 0.7 : 0.8;
      groundMat.needsUpdate = true;
      oldGrid.dispose();
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        theme: nextTheme,
        interactive: nextInteractive,
        explode: targetExplode,
        spinSpeed: speedMul,
        cameraPreset: preset,
        presetVersion: pVer,
      } = propsRef.current;

      if ((nextTheme === 'dark') !== appliedDark) {
        applyTheme(nextTheme === 'dark');
      }

      controls.enabled = nextInteractive;

      if (pVer !== lastPresetVersionRef.current) {
        lastPresetVersionRef.current = pVer;
        transitioningCamera = true;
      }

      const motionFactor = reducedMotion ? 0.15 : speedMul;
      elapsed += dt * motionFactor;

      // Exponential damping for exploded-view separation
      currentExplode = THREE.MathUtils.damp(currentExplode, nextInteractive ? targetExplode : 0, 5.5, dt);

      rig.leftBracket.position.x = -1.12 - currentExplode * 0.95;
      rig.rightBracket.position.x = 1.12 + currentExplode * 0.95;
      rig.slashBar.position.y = currentExplode * 0.65;
      rig.slashBar.position.z = currentExplode * 0.45;
      rig.dotNode.position.y = -0.52 - currentExplode * 0.55;
      rig.dotNode.position.z = currentExplode * 0.4;
      rig.outerRing.scale.setScalar(1 + currentExplode * 0.35);
      rig.innerRing.scale.setScalar(1 + currentExplode * 0.25);
      rig.haloRing.scale.setScalar(1 + currentExplode * 0.42 + Math.sin(elapsed * 1.1) * 0.03);

      // Lively emerald emissive breathing pulse
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.85);
      rig.emeraldMetalMat.emissiveIntensity = (appliedDark ? 0.32 : 0.12) + pulse * (appliedDark ? 0.35 : 0.18);
      rig.accentMat.emissiveIntensity = (appliedDark ? 0.38 : 0.12) + pulse * (appliedDark ? 0.45 : 0.22);

      // Figure-8 gentle float & responsive gimbal rotations
      rig.coreGroup.position.y = 2.25 + Math.sin(elapsed * 1.25) * 0.18;
      rig.coreGroup.position.x = Math.sin(elapsed * 0.62) * 0.12;
      rig.coreGroup.rotation.y =
        Math.sin(elapsed * 0.48) * 0.38 + (nextInteractive ? 0 : pointerX * 0.3);
      rig.coreGroup.rotation.x = Math.cos(elapsed * 0.55) * 0.05 + (nextInteractive ? 0 : pointerY * 0.11);

      rig.outerRing.rotation.z = elapsed * 0.34;
      rig.outerRing.rotation.y = elapsed * 0.24;
      rig.innerRing.rotation.z = -elapsed * 0.48;
      rig.innerRing.rotation.x = -0.72 + Math.sin(elapsed * 0.65) * 0.24;
      rig.haloRing.rotation.y = -elapsed * 0.22;
      rig.haloRing.rotation.x = 1.18 + Math.cos(elapsed * 0.45) * 0.22;

      // Orbiting track satellites with counter-rotating halos
      for (const sat of rig.satellites) {
        const a = elapsed * (sat.speed * 1.35) + sat.phase;
        const r = sat.radius + currentExplode * 0.65 + Math.sin(elapsed * 1.1 + sat.phase) * 0.08;
        sat.group.position.set(
          Math.cos(a) * r,
          Math.sin(a * 1.6) * (sat.yAmp * 1.35),
          Math.sin(a) * r * Math.cos(sat.tiltX),
        );
        sat.group.rotation.y = elapsed * 1.3 + sat.phase;
        sat.group.rotation.x = elapsed * 0.65;
      }

      // Instanced micro-nodes radial wave ripple (zero GC)
      for (let i = 0; i < rig.nodeData.length; i += 1) {
        const item = rig.nodeData[i];
        const radialDist = Math.hypot(item.basePos.x, item.basePos.z);
        const wave = Math.sin(elapsed * 1.8 - radialDist * 0.75 + item.phase * 0.25) * 0.34;
        _pos.set(
          item.basePos.x,
          item.basePos.y + Math.sin(elapsed * item.speed * 2.4 + item.phase) * 0.25 + wave,
          item.basePos.z,
        );
        _euler.set(
          elapsed * item.rotSpeed.x * 1.5 + item.phase,
          elapsed * item.rotSpeed.y * 1.5,
          elapsed * item.rotSpeed.z * 1.5,
        );
        _quat.setFromEuler(_euler);
        _scale.setScalar(item.scale * (0.9 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 2 + item.phase))));
        _mat4.compose(_pos, _quat, _scale);
        rig.instancedNodes.setMatrixAt(i, _mat4);
      }
      rig.instancedNodes.instanceMatrix.needsUpdate = true;

      // Smooth damped camera positioning
      if (nextInteractive) {
        if (transitioningCamera) {
          const dest = PRESET_POSITIONS[preset];
          _targetCam.set(dest[0], dest[1], dest[2]);
          const alpha = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(_targetCam, alpha);
          controls.target.lerp(_targetLook, alpha);
          if (camera.position.distanceTo(_targetCam) < 0.03) {
            transitioningCamera = false;
          }
        }
        controls.update();
      } else {
        // Subtle ambient parallax drift behind auth/study UI
        const dest = PRESET_POSITIONS.hero;
        _targetCam.set(
          dest[0] + pointerX * 0.55 + Math.sin(elapsed * 0.18) * 0.35,
          dest[1] - pointerY * 0.28,
          dest[2] + Math.cos(elapsed * 0.15) * 0.25,
        );
        const alpha = 1 - Math.exp(-2.8 * dt);
        camera.position.lerp(_targetCam, alpha);
        controls.target.lerp(_targetLook, alpha);
        camera.lookAt(controls.target);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      rig.dispose();
      brushedBump.dispose();
      contactShadowTex.dispose();
      gridTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden={!interactive}
      className={`fixed inset-0 z-0 transition-opacity duration-500 ${
        interactive ? 'opacity-100 pointer-events-auto' : 'opacity-70 dark:opacity-80 pointer-events-none'
      }`}
    />
  );
}
