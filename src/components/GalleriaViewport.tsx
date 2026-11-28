import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraPose,
  RenderMode,
  StoreProject,
  TourWaypointId,
} from '../types/portfolio';
import {
  buildGalleriaScene,
  type GalleriaLights,
  type GalleriaSceneHandles,
} from '../three/buildGalleriaScene';
import {
  getAvatarFocusPose,
  getOverviewCameraPose,
  getStoreTourWaypoints,
} from '../utils/portfolioMetrics';

interface GalleriaViewportProps {
  mallName: string;
  managerName: string;
  managerTitle: string;
  projects: StoreProject[];
  selectedStoreId: string | null;
  activeWaypoint: TourWaypointId;
  renderMode: RenderMode;
  cameraCommand: { pose: CameraPose; seq: number } | null;
  showSpatialPins: boolean;
  onSelectStore: (storeId: string) => void;
  onSelectAvatar: () => void;
}

const _projVec = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

export function GalleriaViewport({
  mallName,
  managerName,
  managerTitle,
  projects,
  selectedStoreId,
  activeWaypoint,
  renderMode,
  cameraCommand,
  showSpatialPins,
  onSelectStore,
  onSelectAvatar,
}: GalleriaViewportProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const pinElementsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const avatarPinRef = useRef<HTMLButtonElement | null>(null);

  const [webglLost, setWebglLost] = useState(false);

  // Refs to keep WebGL lifecycle stable without tearing down on React state updates
  const callbacksRef = useRef({ onSelectStore, onSelectAvatar });
  callbacksRef.current = { onSelectStore, onSelectAvatar };

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    handles: GalleriaSceneHandles;
    lights: GalleriaLights;
    requestRender: () => void;
    glideToPose: (pose: CameraPose) => void;
  } | null>(null);

  const showPinsRef = useRef(showSpatialPins);
  showPinsRef.current = showSpatialPins;

  // Mount Three.js WebGLRenderer once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural Studio Environment Map for metallic brass, bronze & optical glazing
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.15, 160);
    const initialPose = getOverviewCameraPose();
    camera.position.set(...initialPose.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPose.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.12;
    controls.minDistance = 1.6;
    controls.maxDistance = 38;
    controls.panSpeed = 0.75;
    controls.rotateSpeed = 0.65;
    controls.update();

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const { handles, lights } = buildGalleriaScene(
      scene,
      maxAnisotropy,
      isSoftwareGl,
      mallName,
      `${managerName} · ${managerTitle}`,
      projects,
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Camera transition state
    let transitionActive = false;
    const desiredCamPos = new THREE.Vector3(...initialPose.position);
    const desiredTarget = new THREE.Vector3(...initialPose.target);

    // Keyboard walkthrough state
    const pressedKeys = new Set<string>();

    // Coalesced on-demand renderer + fenceSync software-WebGL pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickMs = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const updateProjectedPins = () => {
      const rectW = renderer.domElement.clientWidth || mountEl.clientWidth || width;
      const rectH = renderer.domElement.clientHeight || mountEl.clientHeight || height;

      interface PlacedPin {
        el: HTMLButtonElement;
        x: number;
        y: number;
        w: number;
        h: number;
        depth: number;
      }

      const placed: PlacedPin[] = [];

      // Collect visible store pins
      for (const [storeId, el] of pinElementsRef.current.entries()) {
        const anchor = handles.storeAnchors.get(storeId);
        if (!anchor || !showPinsRef.current) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _projVec.copy(anchor).project(camera);
        const inFront = _projVec.z >= -1 && _projVec.z <= 1;
        const sx = ((_projVec.x + 1) / 2) * rectW;
        const sy = ((-_projVec.y + 1) / 2) * rectH;
        const inBounds = sx > 44 && sx < rectW - 44 && sy > 54 && sy < rectH - 115;
        if (inFront && inBounds) {
          const pinW = el.offsetWidth || 168;
          const pinH = el.offsetHeight || 28;
          placed.push({ el, x: sx, y: sy, w: pinW, h: pinH, depth: _projVec.z });
        } else {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      }

      // Sort nearest-first so closer storefronts stay anchored and deeper ones nudge cleanly upward
      placed.sort((a, b) => a.depth - b.depth);

      for (let i = 0; i < placed.length; i++) {
        const cur = placed[i];
        for (let pass = 0; pass < 4; pass++) {
          for (let j = 0; j < i; j++) {
            const other = placed[j];
            const dx = Math.abs(cur.x - other.x);
            const minX = (cur.w + other.w) * 0.5 + 8;
            const dy = Math.abs(cur.y - other.y);
            const minY = (cur.h + other.h) * 0.5 + 8;
            if (dx < minX && dy < minY) {
              // Nudge deeper pin cleanly upward so it never collides
              cur.y = Math.max(48, other.y - minY);
            }
          }
        }
        cur.el.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        cur.el.style.opacity = '1';
        cur.el.style.pointerEvents = 'auto';
      }

      // Update Avatar spatial pin
      const avatarBtn = avatarPinRef.current;
      if (avatarBtn) {
        if (!showPinsRef.current) {
          avatarBtn.style.opacity = '0';
          avatarBtn.style.pointerEvents = 'none';
        } else {
          _projVec.copy(handles.avatarAnchor).project(camera);
          const inFront = _projVec.z >= -1 && _projVec.z <= 1;
          const sx = ((_projVec.x + 1) / 2) * rectW;
          const sy = ((-_projVec.y + 1) / 2) * rectH;
          const inBounds = sx > 60 && sx < rectW - 60 && sy > 70 && sy < rectH - 115;
          if (inFront && inBounds) {
            avatarBtn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            avatarBtn.style.opacity = '1';
            avatarBtn.style.pointerEvents = 'auto';
          } else {
            avatarBtn.style.opacity = '0';
            avatarBtn.style.pointerEvents = 'none';
          }
        }
      }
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
        const dt = Math.min((now - lastTickMs) / 1000, 0.1);
        lastTickMs = now;

        let needsMoreFrames = false;

        // 1. Handle WASD / Arrow walkthrough navigation
        if (pressedKeys.size > 0) {
          transitionActive = false;
          camera.getWorldDirection(_forwardVec);
          _forwardVec.y = 0;
          if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
          _rightVec.crossVectors(_forwardVec, _upAxis).normalize();

          _moveVec.set(0, 0, 0);
          const speed = 7.5 * dt;
          if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) _moveVec.addScaledVector(_forwardVec, speed);
          if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) _moveVec.addScaledVector(_forwardVec, -speed);
          if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) _moveVec.addScaledVector(_rightVec, speed);
          if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) _moveVec.addScaledVector(_rightVec, -speed);

          if (_moveVec.lengthSq() > 0) {
            camera.position.add(_moveVec);
            controls.target.add(_moveVec);
            camera.position.x = THREE.MathUtils.clamp(camera.position.x, -16.2, 16.2);
            camera.position.z = THREE.MathUtils.clamp(camera.position.z, -19.5, 27.5);
            camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.35, 11.5);
            needsMoreFrames = true;
          }
        }

        // 2. Smooth exponential damping for camera transitions
        if (transitionActive) {
          const lambda = isSoftwareGl ? 14 : 6.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, lambda, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, lambda, dt);

          if (
            camera.position.distanceToSquared(desiredCamPos) < 0.008 &&
            controls.target.distanceToSquared(desiredTarget) < 0.008
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.update();
        camera.updateMatrixWorld();
        renderer.render(scene, camera);
        updateProjectedPins();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const glideToPose = (pose: CameraPose) => {
      desiredCamPos.set(...pose.position);
      desiredTarget.set(...pose.target);
      transitionActive = true;
      lastTickMs = performance.now();
      requestRender();
    };

    const onControlStart = () => {
      transitionActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycasting for 3D Store Nodes & 3D Manager Avatar
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverMs = 0;

    const hitTest = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(handles.interactables, false);
      if (hits.length === 0) return null;
      return handles.targetsByMesh.get(hits[0].object as THREE.Mesh) || null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverMs < 60) return;
      lastHoverMs = now;
      const target = hitTest(e.clientX, e.clientY);
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return;
      const target = hitTest(e.clientX, e.clientY);
      if (!target) return;
      if (target.type === 'avatar') {
        callbacksRef.current.onSelectAvatar();
      } else if (target.type === 'store') {
        callbacksRef.current.onSelectStore(target.id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        pressedKeys.add(e.code);
        lastTickMs = performance.now();
        requestRender();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!mountEl || disposed) return;
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
      updateProjectedPins();
      requestRender();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(mountEl);

    sceneRefs.current = {
      scene,
      camera,
      controls,
      handles,
      lights,
      requestRender,
      glideToPose,
    };

    // Re-draw signage textures once Google Fonts finish loading so Cormorant Garamond is crisp
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        handles.updateMallSignage(mallName, `${managerName} · ${managerTitle}`);
        requestRender();
      });
    }

    // Immediate first paint + queued RAF paint
    renderer.render(scene, camera);
    updateProjectedPins();
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      handles.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
    // Intentionally mounted once for stable WebGL lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Mall Name / Resume Title live onto the 3D Atrium Archway
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.handles.updateMallSignage(mallName, `${managerName} · ${managerTitle}`);
    refs.requestRender();
  }, [mallName, managerName, managerTitle]);

  // Sync Store Project Nodes live into 3D storefronts
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.handles.rebuildStores(projects);
    refs.requestRender();
  }, [projects]);

  // Sync Custom 3D Rendering Overlay Mode
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.handles.applyRenderMode(renderMode, refs.scene, refs.lights);
    refs.requestRender();
  }, [renderMode]);

  // Sync spatial pins visibility
  useEffect(() => {
    sceneRefs.current?.requestRender();
  }, [showSpatialPins]);

  // Sync Camera Glide when selectedStoreId or activeWaypoint changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !selectedStoreId) return;
    const store = projects.find((p) => p.id === selectedStoreId);
    if (!store) return;
    const waypoints = getStoreTourWaypoints(store.baySlot);
    const chosen = waypoints.find((w) => w.id === activeWaypoint) || waypoints[0];
    refs.glideToPose(chosen.pose);
  }, [selectedStoreId, activeWaypoint, projects]);

  // Sync explicit camera commands (Overview / Avatar focus)
  useEffect(() => {
    if (!cameraCommand || !sceneRefs.current) return;
    sceneRefs.current.glideToPose(cameraCommand.pose);
  }, [cameraCommand]);

  const isDarkScene = renderMode !== 'photoreal';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      data-testid="galleria-viewport"
      data-render-mode={renderMode}
      data-active-store={selectedStoreId ?? 'overview'}
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Projected 3D Spatial Architectural Metric Pins */}
      {!webglLost && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {projects.map((store) => {
            const isSelected = store.id === selectedStoreId;
            return (
              <button
                key={store.id}
                ref={(el) => {
                  if (el) pinElementsRef.current.set(store.id, el);
                  else pinElementsRef.current.delete(store.id);
                }}
                type="button"
                onClick={() => onSelectStore(store.id)}
                aria-label={`Inspect ${store.storeName} fit-out project (${store.areaSqm} square meters)`}
                style={{ opacity: 0, willChange: 'transform, opacity' }}
                className={`absolute left-0 top-0 pointer-events-auto text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9c7840] ${
                  isSelected
                    ? 'bg-[#181715] text-[#f7f4ee] border border-[#c9a568]'
                    : isDarkScene
                      ? 'bg-[#11151d]/92 text-[#f1f5f9] border border-white/20 hover:border-[#c9a568]'
                      : 'bg-[#f8f5ef]/94 text-[#181715] border border-[#181715]/20 hover:border-[#9c7840]'
                } px-3 py-1.5 shadow-sm`}
              >
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className="text-[11px] font-semibold tracking-tight">{store.storeName}</span>
                  <span className="opacity-40" aria-hidden="true">·</span>
                  <span className="font-mono-tech text-[11px] opacity-80">
                    {store.areaSqm} m²
                  </span>
                  <span className="opacity-40" aria-hidden="true">/</span>
                  <span className="font-mono-tech text-[11px] opacity-80">
                    {store.durationWeeks}w
                  </span>
                </div>
              </button>
            );
          })}

          {/* 3D Project Manager Avatar Spatial Marker */}
          <button
            ref={avatarPinRef}
            type="button"
            onClick={() => {
              sceneRefs.current?.glideToPose(getAvatarFocusPose());
              onSelectAvatar();
            }}
            aria-label={`Open ${managerName} personal profile, skills, and contact details`}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="absolute left-0 top-0 pointer-events-auto bg-[#181715] text-[#f8f5ef] border border-[#c9a568] px-3.5 py-1.5 shadow-md hover:bg-[#292520] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a568]"
          >
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-xs font-semibold tracking-tight">{managerName}</span>
              <span className="text-[#c9a568]" aria-hidden="true">·</span>
              <span className="text-[11px] text-[#e5d5b7]">Avatar &amp; Resume</span>
            </div>
          </button>
        </div>
      )}

      {/* Graceful WebGL fallback */}
      {webglLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#eae5dc] p-8 text-center">
          <p className="font-display text-3xl font-semibold text-[#181715]">{mallName}</p>
          <p className="mt-2 max-w-md text-sm text-[#4a4640]">
            The 3D architectural viewport is currently unavailable on this display context. You can
            still inspect all store specifications, virtual renders, certifications, and resume
            metrics from the navigation dock below.
          </p>
        </div>
      )}
    </div>
  );
}
