import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FloorLevel, RetailParkContent, ZoneId } from '../types/retailPark';
import { clampWalkPosition, getZoneTeleportPose } from '../utils/mallLogic';
import { buildRetailParkScene, type SpatialAnchor } from '../three/buildRetailParkScene';

interface ProjectedPin {
  anchor: SpatialAnchor;
  x: number;
  y: number;
  visible: boolean;
}

export interface RetailParkViewportProps {
  content: RetailParkContent;
  activeZone: ZoneId;
  activeFloor: FloorLevel;
  xrayEnabled: boolean;
  showLabels: boolean;
  kfcSlabExplode: number;
  kfcActiveLayerIdx: number;
  onSelectStore: (storeId: string, openSlab?: boolean) => void;
  onSelectExperience: (zoneId: ZoneId) => void;
  onSelectAcademy: () => void;
  onSelectCommunity: () => void;
  onSelectKiosk: () => void;
  onSelectDirectory: () => void;
  onWebGlFallback: () => void;
}

const _proj = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const RetailParkViewport: React.FC<RetailParkViewportProps> = ({
  content,
  activeZone,
  activeFloor,
  xrayEnabled,
  showLabels,
  kfcSlabExplode,
  kfcActiveLayerIdx,
  onSelectStore,
  onSelectExperience,
  onSelectAcademy,
  onSelectCommunity,
  onSelectKiosk,
  onSelectDirectory,
  onWebGlFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [contextLost, setContextLost] = useState(false);

  // Refs for React callbacks & mutable props so WebGL initializes once cleanly
  const callbacksRef = useRef({
    onSelectStore,
    onSelectExperience,
    onSelectAcademy,
    onSelectCommunity,
    onSelectKiosk,
    onSelectDirectory,
    onWebGlFallback,
  });
  callbacksRef.current = {
    onSelectStore,
    onSelectExperience,
    onSelectAcademy,
    onSelectCommunity,
    onSelectKiosk,
    onSelectDirectory,
    onWebGlFallback,
  };

  const stateRef = useRef({
    activeFloor,
    xrayEnabled,
    showLabels,
  });
  stateRef.current = { activeFloor, xrayEnabled, showLabels };

  const sceneApiRef = useRef<{
    teleportTo: (zoneId: ZoneId) => void;
    setXray: (enabled: boolean) => void;
    setKfcSlab: (explode: number, activeIdx: number) => void;
    updateSignage: (mallName: string, tagline: string) => void;
    setJoystick: (dx: number, dz: number) => void;
    requestRender: () => void;
  } | null>(null);

  // Virtual joystick UI state (touch / mobile)
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      callbacksRef.current.onWebGlFallback();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(50, width / Math.max(1, height), 0.15, 200);
    const initialPose = getZoneTeleportPose(activeZone);
    camera.position.set(...initialPose.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.minDistance = 1.2;
    controls.maxDistance = 38;
    controls.target.set(...initialPose.lookAt);
    controls.update();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const built = buildRetailParkScene(content, maxAnisotropy, isSoftwareGl);

    // Mandatory Studio Environment Reflection (RoomEnvironment) on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    built.scene.environment = envTex;
    pmrem.dispose();

    if (!isSoftwareGl) {
      renderer.compile(built.scene, camera);
    }

    // Camera transition + WASD / Joystick locomotion state
    let transitionActive = false;
    const goalPos = new THREE.Vector3(...initialPose.position);
    const goalTarget = new THREE.Vector3(...initialPose.lookAt);
    const pressedKeys = new Set<string>();
    const joyVec = { dx: 0, dz: 0 };
    let lastClock = performance.now();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastPinUpdate = 0;
    let disposed = false;

    const updateProjectedPins = (force = false) => {
      if (disposed) return;
      const now = performance.now();
      if (!force && now - lastPinUpdate < 110) return;
      lastPinUpdate = now;

      if (!stateRef.current.showLabels) {
        setPins((prev) => (prev.length === 0 ? prev : []));
        return;
      }

      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const isXray = stateRef.current.xrayEnabled;

      const candidates: {
        anchor: SpatialAnchor;
        x: number;
        y: number;
        distSq: number;
      }[] = [];

      for (const anchor of built.anchors) {
        if (anchor.xrayOnly && !isXray) continue;
        if (!anchor.xrayOnly && isXray && anchor.kind !== 'kiosk') continue;

        _proj.copy(anchor.worldPos).project(camera);
        if (_proj.z < -1 || _proj.z > 1) continue;

        const sx = ((_proj.x + 1) / 2) * cw;
        const sy = ((-_proj.y + 1) / 2) * ch;
        if (sx < 56 || sx > cw - 56 || sy < 68 || sy > ch - 110) continue;

        candidates.push({
          anchor,
          x: sx,
          y: sy,
          distSq: camera.position.distanceToSquared(anchor.worldPos),
        });
      }

      // Nearest-first 2D bounding-box anti-overlap nudging
      candidates.sort((a, b) => a.distSq - b.distSq);
      const placed: ProjectedPin[] = [];
      const boxW = 168;
      const boxH = 38;

      for (const c of candidates.slice(0, 8)) {
        let px = c.x;
        let py = c.y;
        for (let iter = 0; iter < 4; iter++) {
          let collided = false;
          for (const p of placed) {
            if (Math.abs(px - p.x) < boxW && Math.abs(py - p.y) < boxH) {
              py -= boxH + 4;
              collided = true;
            }
          }
          if (!collided) break;
        }
        if (py >= 66 && py <= ch - 108) {
          placed.push({ anchor: c.anchor, x: Math.round(px), y: Math.round(py), visible: true });
        }
      }

      setPins(placed);
    };

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const stepSimulation = (dt: number): boolean => {
      let keepAnimating = false;

      // 1. Keyboard WASD / Arrows or Mobile Virtual Joystick movement
      const moveFwd =
        (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
        (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0) -
        joyVec.dz;
      const moveStrafe =
        (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
        (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0) +
        joyVec.dx;

      if (Math.abs(moveFwd) > 0.04 || Math.abs(moveStrafe) > 0.04) {
        transitionActive = false;
        camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() < 0.0001) _forward.set(0, 0, -1);
        _forward.normalize();
        _right.crossVectors(_forward, _up).normalize();

        const speed = 7.5 * dt;
        _move
          .set(0, 0, 0)
          .addScaledVector(_forward, moveFwd * speed)
          .addScaledVector(_right, moveStrafe * speed);

        const nextClamped = clampWalkPosition(
          camera.position.x + _move.x,
          camera.position.z + _move.z,
          stateRef.current.activeFloor,
        );
        const appliedDx = nextClamped.x - camera.position.x;
        const appliedDz = nextClamped.z - camera.position.z;

        camera.position.set(nextClamped.x, nextClamped.y, nextClamped.z);
        controls.target.x += appliedDx;
        controls.target.z += appliedDz;
        keepAnimating = true;
      }

      // 2. Smooth exponential damping teleport transitions
      if (transitionActive) {
        const factor = isSoftwareGl ? 0.55 : 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(goalPos, factor);
        controls.target.lerp(goalTarget, factor);
        if (
          camera.position.distanceToSquared(goalPos) < 0.004 &&
          controls.target.distanceToSquared(goalTarget) < 0.004
        ) {
          camera.position.copy(goalPos);
          controls.target.copy(goalTarget);
          transitionActive = false;
        } else {
          keepAnimating = true;
        }
      }

      return keepAnimating;
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.008, (now - lastClock) / 1000));
        lastClock = now;

        const needsMore = stepSimulation(dt);
        controls.update();
        renderer.render(built.scene, camera);
        updateProjectedPins(!needsMore);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // Cancel scripted camera fly-to whenever the user manually orbits
    const onControlStart = () => {
      transitionActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycaster for clicking stores, kiosk, directory, or tap-to-move on floor
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // Ignore camera orbit drags

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(built.interactables, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData as {
          interactType?: string;
          storeId?: string;
          zoneId?: ZoneId;
          openSlab?: boolean;
        };
        if (data.interactType === 'store' && data.storeId) {
          callbacksRef.current.onSelectStore(data.storeId, Boolean(data.openSlab));
          return;
        }
        if (data.interactType === 'experience' && data.zoneId) {
          callbacksRef.current.onSelectExperience(data.zoneId);
          return;
        }
        if (data.interactType === 'academy') {
          callbacksRef.current.onSelectAcademy();
          return;
        }
        if (data.interactType === 'community') {
          callbacksRef.current.onSelectCommunity();
          return;
        }
        if (data.interactType === 'kiosk') {
          callbacksRef.current.onSelectKiosk();
          return;
        }
        if (data.interactType === 'directory') {
          callbacksRef.current.onSelectDirectory();
          return;
        }
      }

      // Tap-to-move along active floor plane
      const floorY = stateRef.current.activeFloor === 'first' ? 4.6 : 0;
      _groundPlane.constant = -floorY;
      if (raycaster.ray.intersectPlane(_groundPlane, _rayHit)) {
        const dist = Math.hypot(_rayHit.x - camera.position.x, _rayHit.z - camera.position.z);
        if (dist > 1.5 && dist < 34) {
          const clamped = clampWalkPosition(_rayHit.x, _rayHit.z, stateRef.current.activeFloor);
          const lookOffset = new THREE.Vector3().subVectors(controls.target, camera.position);
          goalPos.set(clamped.x, clamped.y, clamped.z);
          goalTarget.set(clamped.x + lookOffset.x, clamped.y - 0.12, clamped.z + lookOffset.z);
          transitionActive = true;
          requestRender();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Keyboard listeners on window (ignoring form inputs)
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        pressedKeys.add(e.code);
        requestRender();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Responsive ResizeObserver with immediate redraw so screenshots never see blank frames
    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / Math.max(1, nh);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(built.scene, camera);
      updateProjectedPins(true);
    });
    resizeObserver.observe(container);

    // Expose imperative scene API to React prop effects
    sceneApiRef.current = {
      teleportTo: (zoneId: ZoneId) => {
        const pose = getZoneTeleportPose(zoneId);
        goalPos.set(...pose.position);
        goalTarget.set(...pose.lookAt);
        transitionActive = true;
        lastClock = performance.now();
        requestRender();
      },
      setXray: (enabled: boolean) => {
        built.setXrayMode(enabled);
        renderer.render(built.scene, camera);
        updateProjectedPins(true);
        requestRender();
      },
      setKfcSlab: (explode: number, activeIdx: number) => {
        built.setKfcSlabExplode(explode, activeIdx);
        requestRender();
      },
      updateSignage: (mallName: string, tagline: string) => {
        built.updateMallSignage(mallName, tagline);
        requestRender();
      },
      setJoystick: (dx: number, dz: number) => {
        joyVec.dx = dx;
        joyVec.dz = dz;
        if (Math.abs(dx) > 0.04 || Math.abs(dz) > 0.04) {
          requestRender();
        }
      },
      requestRender,
    };

    // Immediate initial paint + post-webfonts crisp signage redraw
    renderer.render(built.scene, camera);
    updateProjectedPins(true);

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (!disposed) {
          built.updateMallSignage(content.mall.name, content.mall.tagline);
          renderer.render(built.scene, camera);
          updateProjectedPins(true);
        }
      });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      envTex.dispose();
      built.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
    // Mount WebGL scene strictly once; react to prop updates via imperative refs below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneApiRef.current?.teleportTo(activeZone);
  }, [activeZone]);

  useEffect(() => {
    sceneApiRef.current?.setXray(xrayEnabled);
  }, [xrayEnabled]);

  useEffect(() => {
    sceneApiRef.current?.setKfcSlab(kfcSlabExplode, kfcActiveLayerIdx);
  }, [kfcSlabExplode, kfcActiveLayerIdx]);

  useEffect(() => {
    sceneApiRef.current?.updateSignage(content.mall.name, content.mall.tagline);
  }, [content.mall.name, content.mall.tagline]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [showLabels]);

  // Mobile Virtual Joystick handlers
  const handleJoyPointer = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const mag = Math.hypot(dx, dy);
    if (mag > maxR) {
      dx = (dx / mag) * maxR;
      dy = (dy / mag) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    sceneApiRef.current?.setJoystick(dx / maxR, dy / maxR);
  };

  const resetJoy = () => {
    joyActiveRef.current = false;
    setJoyKnob({ x: 0, y: 0 });
    sceneApiRef.current?.setJoystick(0, 0);
  };

  const handlePinClick = (anchor: SpatialAnchor) => {
    if (anchor.kind === 'store' && anchor.storeId) {
      onSelectStore(anchor.storeId, anchor.storeId === 'kfc');
    } else if (anchor.kind === 'experience' && anchor.zoneId) {
      onSelectExperience(anchor.zoneId);
    } else if (anchor.kind === 'academy') {
      onSelectAcademy();
    } else if (anchor.kind === 'community') {
      onSelectCommunity();
    } else if (anchor.kind === 'kiosk') {
      onSelectKiosk();
    } else if (anchor.kind === 'directory') {
      onSelectDirectory();
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      data-testid="retail-park-3d-viewport"
      data-xray={xrayEnabled ? 'on' : 'off'}
      data-zone={activeZone}
    >
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Spatial 3D Anchor Labels (unboxed, anti-overlap, zero backdrop-blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {pins.map(({ anchor, x, y }) => {
          const isXrayLabel = anchor.kind === 'xray-trade';
          const isKfc = anchor.storeId === 'kfc';
          return (
            <button
              key={anchor.id}
              type="button"
              onClick={() => handlePinClick(anchor)}
              disabled={isXrayLabel}
              style={{
                transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`,
              }}
              aria-label={`Inspect ${anchor.label}`}
              className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 text-left transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b85d2a] ${
                isXrayLabel
                  ? 'bg-[#0e1522]/95 border border-white/20 text-[#f5f7fa] cursor-default'
                  : isKfc
                    ? 'bg-[#9e1b1b] text-white border border-[#f5d0a9]/50 hover:bg-[#821515]'
                    : anchor.kind === 'kiosk'
                      ? 'bg-[#181715] text-[#f8f5ef] border border-[#c8a464]/50 hover:bg-[#2a2825]'
                      : 'bg-[#f8f5ef]/96 text-[#181715] border border-[#181715]/20 hover:bg-white'
              }`}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {isXrayLabel && (
                  <span
                    className="inline-block w-2 h-2 shrink-0"
                    style={{ backgroundColor: anchor.accentHex || '#38bdf8' }}
                    aria-hidden="true"
                  />
                )}
                <span>{anchor.label}</span>
              </span>
              <span
                className={`block text-[10px] whitespace-nowrap ${
                  isXrayLabel || isKfc || anchor.kind === 'kiosk'
                    ? 'text-white/75'
                    : 'text-[#5b564e]'
                }`}
              >
                {anchor.sublabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile Touch Virtual Joystick (visible on narrow viewports only) */}
      <div className="md:hidden absolute left-4 bottom-24 z-20">
        <div
          ref={joyBaseRef}
          role="application"
          aria-label="Virtual walking joystick"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            joyActiveRef.current = true;
            handleJoyPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyActiveRef.current) handleJoyPointer(e.clientX, e.clientY);
          }}
          onPointerUp={resetJoy}
          onPointerCancel={resetJoy}
          className="w-20 h-20 rounded-full bg-[#181715]/80 border border-white/25 flex items-center justify-center touch-none"
        >
          <div
            style={{ transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)` }}
            className="w-8 h-8 rounded-full bg-[#f8f5ef] border border-[#181715]/30"
          />
        </div>
        <p className="mt-1 text-[10px] text-center font-mono-tech text-[#181715] bg-[#f8f5ef]/90 px-1.5 py-0.5">
          Walk
        </p>
      </div>

      {/* Graceful WebGL Context Loss Recovery */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#f6f4ef]/95 p-6">
          <div className="max-w-md border border-[#181715]/15 bg-white p-6 text-center">
            <h2 className="text-2xl font-display font-semibold text-[#181715]">
              3D Graphics Paused
            </h2>
            <p className="mt-2 text-sm text-[#4f4b44]">
              Your browser suspended the WebGL context. Switch to our lightweight interactive Lite
              Mode floorplan or open the printable 2D resume.
            </p>
            <button
              type="button"
              onClick={onWebGlFallback}
              className="mt-4 px-4 py-2 text-xs font-semibold bg-[#181715] text-white hover:bg-[#2d2b28]"
            >
              Switch to Lite Mode Floorplan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
