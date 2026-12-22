import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AvatarId,
  BilingualPhrase,
  evaluateSignPoseAtTime,
} from '../data/signLibrary';
import {
  applyAvatarPose,
  ArticulatedAvatar,
  buildStylizedAvatar,
} from './AvatarBuilder';

export type CameraFraming = 'sign' | 'full';

interface SignCanvasProps {
  avatarId: AvatarId;
  phrase: BilingualPhrase;
  isPlaying: boolean;
  speed: number;
  replayNonce: number;
  cameraFraming: CameraFraming;
  onGlossChange?: (gloss: string, progress: number) => void;
  onContextLostChange?: (lost: boolean) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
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

export const SignCanvas: React.FC<SignCanvasProps> = ({
  avatarId,
  phrase,
  isPlaying,
  speed,
  replayNonce,
  cameraFraming,
  onGlossChange,
  onContextLostChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store mutable props in refs so WebGLRenderer and scene mount once and never tear down on UI state changes
  const stateRef = useRef({
    avatarId,
    phrase,
    isPlaying,
    speed,
    replayNonce,
    cameraFraming,
    onGlossChange,
    onContextLostChange,
  });

  stateRef.current = {
    avatarId,
    phrase,
    isPlaying,
    speed,
    replayNonce,
    cameraFraming,
    onGlossChange,
    onContextLostChange,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111926);
    scene.fog = new THREE.Fog(0x111926, 4.5, 11);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      35,
      (container.clientWidth || 800) / (container.clientHeight || 600),
      0.1,
      25
    );
    camera.position.set(0, 1.24, 2.28);
    camera.lookAt(0, 1.12, 0);

    // Three-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xcbe0ff, 0x1a2232, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1de, 1.65);
    keyLight.position.set(1.8, 2.8, 2.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 8;
      keyLight.shadow.camera.left = -1.2;
      keyLight.shadow.camera.right = 1.2;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -0.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ec3ff, 0.9);
    rimLight.position.set(-1.9, 2.1, -2.0);
    scene.add(rimLight);

    // Subtle studio floor disc
    const floorGeo = new THREE.CircleGeometry(3.2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x162030,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    let currentAvatarId: AvatarId = stateRef.current.avatarId;
    let currentAvatar: ArticulatedAvatar = buildStylizedAvatar(currentAvatarId);
    scene.add(currentAvatar.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag-to-inspect orbit angles (smoothly damped)
    let dragActive = false;
    let prevPointerX = 0;
    let targetYaw = 0;
    let currentYaw = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragActive = true;
      prevPointerX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragActive) return;
      const dx = e.clientX - prevPointerX;
      prevPointerX = e.clientX;
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.006, -0.6, 0.6);
    };
    const onPointerUp = () => {
      dragActive = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stateRef.current.onContextLostChange?.(true);
    };
    const onContextRestored = () => {
      stateRef.current.onContextLostChange?.(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    // Pre-allocated camera target scratch
    const _lookTarget = new THREE.Vector3(0, 1.06, 0);
    let animElapsed = 0;
    let lastFrameAt = performance.now();
    let lastPhraseId = stateRef.current.phrase.id;
    let lastReplayNonce = stateRef.current.replayNonce;
    let lastGlossReport = '';
    let lastReportAt = 0;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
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
    }

    function tick() {
      if (disposed) return;

      const s = stateRef.current;
      const nowMs = performance.now();
      const dt = Math.min((nowMs - lastFrameAt) * 0.001, 0.1);
      lastFrameAt = nowMs;

      // Swap avatar cleanly if selection changed
      if (s.avatarId !== currentAvatarId) {
        scene.remove(currentAvatar.root);
        currentAvatar.dispose();
        currentAvatarId = s.avatarId;
        currentAvatar = buildStylizedAvatar(currentAvatarId);
        scene.add(currentAvatar.root);
      }

      // Reset timeline on phrase switch or explicit replay
      if (s.phrase.id !== lastPhraseId || s.replayNonce !== lastReplayNonce) {
        animElapsed = 0;
        lastPhraseId = s.phrase.id;
        lastReplayNonce = s.replayNonce;
      }

      if (s.isPlaying) {
        animElapsed += dt * s.speed;
      }

      // Evaluate sign pose + subtle natural blink every ~4.5s
      const evaluated = evaluateSignPoseAtTime(s.phrase, animElapsed);
      const blinkCycle = (nowMs * 0.001) % 4.6;
      const naturalBlink =
        blinkCycle > 4.45 ? Math.sin(((blinkCycle - 4.45) / 0.15) * Math.PI) : 0;

      applyAvatarPose(currentAvatar, {
        ...evaluated.pose,
        blink: Math.max(evaluated.pose.blink, naturalBlink),
      });

      // Smooth orbit & framing interpolation
      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6, dt);
      currentAvatar.root.rotation.y = currentYaw;

      const narrowPullback = camera.aspect < 1.1 ? (1.1 - camera.aspect) * 0.95 : 0;
      const targetCamY = s.cameraFraming === 'full' ? 1.02 : 1.32;
      const targetCamZ = (s.cameraFraming === 'full' ? 2.85 : 2.52) + narrowPullback;
      const targetLookY = s.cameraFraming === 'full' ? 0.88 : 1.18;

      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 6, dt);
      _lookTarget.y = THREE.MathUtils.damp(_lookTarget.y, targetLookY, 6, dt);
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);

      const now = performance.now();
      if (
        s.onGlossChange &&
        (evaluated.glossLabel !== lastGlossReport || now - lastReportAt > 120)
      ) {
        lastGlossReport = evaluated.glossLabel;
        lastReportAt = now;
        s.onGlossChange(evaluated.glossLabel, evaluated.normalizedProgress);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      currentAvatar.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="avatar-canvas-container"
      data-avatar={avatarId}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
      aria-label={`Interactive 3D ${avatarId} sign language avatar performing ${phrase.english}`}
    />
  );
};
