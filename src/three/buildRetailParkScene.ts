import * as THREE from 'three';
import type { RetailParkContent, StoreProjectNode, ZoneId } from '../types/retailPark';
import { getStoreWorldOrigin } from '../utils/mallLogic';
import {
  createAtriumScreenTexture,
  createContactShadowTexture,
  createDirectoryTotemTexture,
  createExhibitBoardTexture,
  createMallFacadeSignTexture,
  createStoneCladdingTexture,
  createStoreFasciaTexture,
  createTerrazzoTextures,
} from './retailParkTextures';

export interface SpatialAnchor {
  id: string;
  label: string;
  sublabel: string;
  kind: 'store' | 'experience' | 'academy' | 'community' | 'kiosk' | 'directory' | 'xray-trade';
  zoneId?: ZoneId;
  storeId?: string;
  worldPos: THREE.Vector3;
  accentHex?: string;
  xrayOnly?: boolean;
}

export interface RetailParkSceneController {
  scene: THREE.Scene;
  interactables: THREE.Object3D[];
  anchors: SpatialAnchor[];
  setXrayMode: (enabled: boolean) => void;
  setKfcSlabExplode: (amount: number, activeLayerIdx: number) => void;
  updateMallSignage: (mallName: string, tagline: string) => void;
  dispose: () => void;
}

interface ShellMaterialEntry {
  mesh: THREE.Mesh;
  normalMat: THREE.Material | THREE.Material[];
}

export function buildRetailParkScene(
  content: RetailParkContent,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): RetailParkSceneController {
  const scene = new THREE.Scene();
  const daylightBg = new THREE.Color('#dfe6ee');
  const xrayBg = new THREE.Color('#0c121c');
  scene.background = daylightBg.clone();
  scene.fog = new THREE.Fog('#dfe6ee', 42, 118);

  const interactables: THREE.Object3D[] = [];
  const anchors: SpatialAnchor[] = [];
  const shellEntries: ShellMaterialEntry[] = [];
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Shared Textures & Materials ---
  const terrazzo = createTerrazzoTextures(maxAnisotropy);
  track(terrazzo.map);
  track(terrazzo.bumpMap);

  const stoneTex = createStoneCladdingTexture(maxAnisotropy, '#e8e2d7');
  track(stoneTex);

  const warmPlasterTex = createStoneCladdingTexture(maxAnisotropy, '#f2ede4');
  track(warmPlasterTex);

  const shadowDiscTex = track(createContactShadowTexture());

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terrazzo.map,
      bumpMap: terrazzo.bumpMap,
      bumpScale: 0.015,
      roughness: 0.34,
      metalness: 0.06,
    }),
  );

  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const warmWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: warmPlasterTex,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const graphiteSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: '#232830',
      roughness: 0.38,
      metalness: 0.72,
    }),
  );

  const brassTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#c49b56',
      roughness: 0.28,
      metalness: 0.82,
    }),
  );

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#cfe3f0',
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.42,
      depthWrite: false,
    }),
  );

  const oakMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9c754d',
      roughness: 0.62,
      metalness: 0.05,
    }),
  );

  const xrayShellMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1f334d',
      roughness: 0.6,
      metalness: 0.2,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );

  const registerShell = (mesh: THREE.Mesh) => {
    shellEntries.push({ mesh, normalMat: mesh.material });
    return mesh;
  };

  // --- Balanced 3-Point Architectural Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#f0f6ff', '#c9bca8', 1.15);
  scene.add(hemiLight);

  const sunKeyLight = new THREE.DirectionalLight('#fff5e4', 1.45);
  sunKeyLight.position.set(22, 34, 28);
  if (!isSoftwareGl) {
    sunKeyLight.castShadow = true;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -28;
    sunKeyLight.shadow.camera.right = 28;
    sunKeyLight.shadow.camera.top = 42;
    sunKeyLight.shadow.camera.bottom = -42;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
  }
  scene.add(sunKeyLight);

  const rimFillLight = new THREE.DirectionalLight('#d8e8fa', 0.55);
  rimFillLight.position.set(-18, 16, -24);
  scene.add(rimFillLight);

  // --- Outdoor Ground Plane & Horizon Approach (No Floating Box Void) ---
  const outdoorGroundMat = track(
    new THREE.MeshStandardMaterial({
      color: '#d4cfc5',
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const outdoorGround = new THREE.Mesh(track(new THREE.PlaneGeometry(240, 240)), outdoorGroundMat);
  outdoorGround.rotation.x = -Math.PI / 2;
  outdoorGround.position.y = -0.06;
  outdoorGround.receiveShadow = !isSoftwareGl;
  scene.add(outdoorGround);

  // Sunlit forecourt approach plaza + main interior floor (offset +0.06 above outdoor plane)
  const plazaFloor = new THREE.Mesh(track(new THREE.BoxGeometry(28, 0.12, 82)), floorMat);
  plazaFloor.position.set(0, -0.04, -2);
  plazaFloor.receiveShadow = !isSoftwareGl;
  scene.add(plazaFloor);

  // Decorative recessed brass concourse centreline strips
  const stripGeo = track(new THREE.BoxGeometry(0.14, 0.02, 54));
  const leftStrip = new THREE.Mesh(stripGeo, brassTrimMat);
  leftStrip.position.set(-2.6, 0.03, -8);
  const rightStrip = new THREE.Mesh(stripGeo, brassTrimMat);
  rightStrip.position.set(2.6, 0.03, -8);
  scene.add(leftStrip, rightStrip);

  // =========================================================================
  // 1. EXTERIOR FACADE & GRAND ENTRANCE (z = +20)
  // =========================================================================
  const facadeGroup = new THREE.Group();
  scene.add(facadeGroup);

  // Twin monumental stone pylons flanking wide glass entrance
  const pylonGeo = track(new THREE.BoxGeometry(5.8, 9.6, 2.2));
  const leftPylon = registerShell(new THREE.Mesh(pylonGeo, stoneMat));
  leftPylon.position.set(-9.6, 4.8, 20.0);
  const rightPylon = registerShell(new THREE.Mesh(pylonGeo, stoneMat));
  rightPylon.position.set(9.6, 4.8, 20.0);
  facadeGroup.add(leftPylon, rightPylon);

  // Upper facade parapet beam spanning full width
  const parapetBeam = registerShell(
    new THREE.Mesh(track(new THREE.BoxGeometry(25.0, 3.0, 2.4)), stoneMat),
  );
  parapetBeam.position.set(0, 8.2, 20.0);
  facadeGroup.add(parapetBeam);

  // Architectural glass-and-steel entrance canopy projecting toward plaza
  const canopyFrame = new THREE.Mesh(track(new THREE.BoxGeometry(14.0, 0.28, 4.2)), graphiteSteelMat);
  canopyFrame.position.set(0, 4.6, 22.0);
  const canopyGlass = new THREE.Mesh(track(new THREE.BoxGeometry(13.2, 0.08, 3.8)), glassMat);
  canopyGlass.position.set(0, 4.68, 22.0);
  const canopyBrass = new THREE.Mesh(track(new THREE.BoxGeometry(14.1, 0.09, 0.14)), brassTrimMat);
  canopyBrass.position.set(0, 4.6, 24.12);
  facadeGroup.add(canopyFrame, canopyGlass, canopyBrass);

  // Twin open portal jamb mullions framing wide 8.4m walkable entryway
  const jambGeo = track(new THREE.BoxGeometry(0.32, 4.6, 0.5));
  [-4.4, 4.4].forEach((x) => {
    const jamb = new THREE.Mesh(jambGeo, graphiteSteelMat);
    jamb.position.set(x, 2.3, 20.0);
    facadeGroup.add(jamb);
  });

  // Grand Mall Facade Signboard ("ANIL ATTHULURU RETAIL PARK")
  let facadeSignTex = track(
    createMallFacadeSignTexture(content.mall.name, content.mall.tagline, maxAnisotropy),
  );
  const facadeSignMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeSignTex,
      roughness: 0.35,
      metalness: 0.15,
    }),
  );
  const facadeSignMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(15.6, 2.55)), facadeSignMat);
  facadeSignMesh.position.set(0, 8.15, 21.24);
  facadeGroup.add(facadeSignMesh);

  // Interior reverse mall sign visible from inside atrium
  const atriumHeaderMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(11.4, 1.9)), facadeSignMat);
  atriumHeaderMesh.position.set(0, 8.6, -40.2);
  scene.add(atriumHeaderMesh);

  // Exterior plaza planters & architectural bollards (composite 3-part groups + instanced foliage)
  const buildPlanterTree = (x: number, z: number, scale = 1) => {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 0.72, 0.65, 16)), stoneMat);
    pot.position.y = 0.325;
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.84, 0.04, 8, 20)), brassTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.65;
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.16, 1.9, 10)), oakMat);
    trunk.position.y = 1.5;
    const crownMat = track(
      new THREE.MeshStandardMaterial({ color: '#5f7d5b', roughness: 0.82, metalness: 0.02 }),
    );
    const crown1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.95 * scale, 1)), crownMat);
    crown1.position.set(0, 2.75, 0);
    const crown2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.68 * scale, 1)), crownMat);
    crown2.position.set(0.45 * scale, 2.45, 0.25);
    grp.add(pot, rim, trunk, crown1, crown2);
    return grp;
  };

  [
    [-8.5, 25.5, 1.05],
    [8.5, 25.5, 1.0],
    [-11.8, 29.5, 1.15],
    [11.8, 29.5, 1.1],
    [-5.8, 17.5, 0.82],
    [5.8, 17.5, 0.82],
    [-4.8, -31.0, 0.8],
    [4.8, -31.0, 0.8],
  ].forEach(([x, z, s]) => scene.add(buildPlanterTree(x, z, s)));

  // Instanced exterior steel bollards lining the forecourt promenade
  const bollardGeo = track(new THREE.CylinderGeometry(0.09, 0.11, 0.88, 10));
  const bollardPositions: [number, number][] = [
    [-5.5, 24.5],
    [-5.5, 27.5],
    [-5.5, 30.5],
    [5.5, 24.5],
    [5.5, 27.5],
    [5.5, 30.5],
  ];
  const bollardInst = new THREE.InstancedMesh(bollardGeo, graphiteSteelMat, bollardPositions.length);
  const dummy = new THREE.Object3D();
  bollardPositions.forEach(([x, z], idx) => {
    dummy.position.set(x, 0.44, z);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(idx, dummy.matrix);
  });
  bollardInst.computeBoundingSphere();
  scene.add(bollardInst);

  // =========================================================================
  // 2. VAULTED SKYLIGHT ATRIUM, COLUMNS & FIRST-FLOOR MEZZANINE (y = 4.6)
  // =========================================================================
  // Perimeter outer walls enclosing mall body (z = +20 to -41)
  const sideWallGeo = track(new THREE.BoxGeometry(0.45, 9.6, 61.5));
  const westOuterWall = registerShell(new THREE.Mesh(sideWallGeo, warmWallMat));
  westOuterWall.position.set(-13.2, 4.8, -10.6);
  const eastOuterWall = registerShell(new THREE.Mesh(sideWallGeo, warmWallMat));
  eastOuterWall.position.set(13.2, 4.8, -10.6);
  const northOuterWall = registerShell(
    new THREE.Mesh(track(new THREE.BoxGeometry(26.8, 9.8, 0.5)), stoneMat),
  );
  northOuterWall.position.set(0, 4.9, -41.2);
  scene.add(westOuterWall, eastOuterWall, northOuterWall);

  // Instanced structural concourse columns along West & East colonnades
  const colGeo = track(new THREE.CylinderGeometry(0.28, 0.32, 9.4, 14));
  const colZList = [16, 8, 2.6, -5.8, -14.2, -22.6, -31.2];
  const colInst = new THREE.InstancedMesh(colGeo, stoneMat, colZList.length * 2);
  let ci = 0;
  for (const z of colZList) {
    for (const x of [-5.8, 5.8]) {
      dummy.position.set(x, 4.7, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      colInst.setMatrixAt(ci++, dummy.matrix);
    }
  }
  colInst.computeBoundingSphere();
  registerShell(colInst as unknown as THREE.Mesh);
  scene.add(colInst);

  // Vaulted skylight steel arches spanning concourse ceiling
  const archCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-12.8, 9.4, 0),
    new THREE.Vector3(0, 12.6, 0),
    new THREE.Vector3(12.8, 9.4, 0),
  );
  const archGeo = track(new THREE.TubeGeometry(archCurve, 24, 0.16, 8, false));
  for (const z of [16, 9, 2, -5, -12, -19, -26, -33, -39]) {
    const rib = new THREE.Mesh(archGeo, graphiteSteelMat);
    rib.position.z = z;
    scene.add(rib);
  }
  // Translucent skylight ridge glass
  const skylightRoof = registerShell(
    new THREE.Mesh(track(new THREE.BoxGeometry(12.0, 0.12, 60.0)), glassMat),
  );
  skylightRoof.position.set(0, 11.1, -10.5);
  scene.add(skylightRoof);

  // First-Floor Mezzanine Decks (y = 4.6) overhanging West & East store bays + Skybridges
  const mezzDeckGeo = track(new THREE.BoxGeometry(7.2, 0.34, 42.0));
  const westMezzDeck = registerShell(new THREE.Mesh(mezzDeckGeo, floorMat));
  westMezzDeck.position.set(-9.4, 4.5, -10.0);
  const eastMezzDeck = registerShell(new THREE.Mesh(mezzDeckGeo, floorMat));
  eastMezzDeck.position.set(9.4, 4.5, -10.0);
  scene.add(westMezzDeck, eastMezzDeck);

  // Mezzanine Glass Balustrades + Brass Handrails
  const balGeo = track(new THREE.BoxGeometry(0.08, 1.05, 42.0));
  const railGeo = track(new THREE.BoxGeometry(0.12, 0.08, 42.0));
  [-5.85, 5.85].forEach((x) => {
    const bal = new THREE.Mesh(balGeo, glassMat);
    bal.position.set(x, 5.18, -10.0);
    const rail = new THREE.Mesh(railGeo, brassTrimMat);
    rail.position.set(x, 5.72, -10.0);
    scene.add(bal, rail);
  });

  // Two First-Floor Skybridges connecting West Academy & East Community Zone
  const buildSkybridge = (z: number) => {
    const grp = new THREE.Group();
    const deck = registerShell(new THREE.Mesh(track(new THREE.BoxGeometry(12.0, 0.34, 3.6)), floorMat));
    deck.position.set(0, 4.5, z);
    const side1 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 1.0, 0.08)), glassMat);
    side1.position.set(0, 5.15, z + 1.75);
    const side2 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 1.0, 0.08)), glassMat);
    side2.position.set(0, 5.15, z - 1.75);
    const rail1 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 0.08, 0.1)), brassTrimMat);
    rail1.position.set(0, 5.66, z + 1.75);
    const rail2 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 0.08, 0.1)), brassTrimMat);
    rail2.position.set(0, 5.66, z - 1.75);
    grp.add(deck, side1, side2, rail1, rail2);
    return grp;
  };
  scene.add(buildSkybridge(6.2));
  scene.add(buildSkybridge(-14.5));

  // Architectural Atrium Staircase (East side ascending Ground y=0 -> Mezzanine y=4.6)
  const stairGroup = new THREE.Group();
  const stepCount = 14;
  for (let i = 0; i < stepCount; i++) {
    const step = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.16, 0.44)), oakMat);
    step.position.set(8.6, 0.24 + i * 0.31, 13.8 - i * 0.42);
    stairGroup.add(step);
  }
  const stringer = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.28, 7.6)), graphiteSteelMat);
  stringer.position.set(7.45, 2.2, 11.1);
  stringer.rotation.x = 0.62;
  stairGroup.add(stringer);
  scene.add(stairGroup);

  // =========================================================================
  // 3. GRAND ATRIUM: 3 HEADLINE SCREENS, CONTACT KIOSK, DIRECTORY TOTEM
  // =========================================================================
  const metrics = content.profile.headlineMetrics;
  const screenConfigs = [
    {
      metric: metrics[0],
      pos: [-5.1, 2.85, 11.4] as [number, number, number],
      rotY: 0.34,
      w: 3.4,
      h: 1.55,
      accent: '#b85d2a',
    },
    {
      metric: metrics[1],
      pos: [0, 6.25, 8.05] as [number, number, number],
      rotY: 0,
      w: 5.4,
      h: 2.15,
      accent: '#1e3a5f',
    },
    {
      metric: metrics[2],
      pos: [5.1, 2.85, 11.4] as [number, number, number],
      rotY: -0.34,
      w: 3.4,
      h: 1.55,
      accent: '#2e7d6b',
    },
  ];

  for (const cfg of screenConfigs) {
    if (!cfg.metric) continue;
    const screenGrp = new THREE.Group();
    screenGrp.position.set(...cfg.pos);
    screenGrp.rotation.y = cfg.rotY;

    const casing = new THREE.Mesh(
      track(new THREE.BoxGeometry(cfg.w + 0.2, cfg.h + 0.2, 0.22)),
      graphiteSteelMat,
    );
    const tex = track(
      createAtriumScreenTexture(
        cfg.metric.value,
        cfg.metric.label,
        cfg.metric.sublabel,
        cfg.accent,
        maxAnisotropy,
      ),
    );
    const faceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: 0.28,
        roughness: 0.25,
      }),
    );
    const screenFace = new THREE.Mesh(track(new THREE.PlaneGeometry(cfg.w, cfg.h)), faceMat);
    screenFace.position.z = 0.12;
    screenGrp.add(casing, screenFace);

    // Add grounded steel support stanchions for the two floor screens
    if (cfg.pos[1] < 4) {
      const stand = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 2.0, 0.25)), graphiteSteelMat);
      stand.position.y = -1.45;
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.14, 0.7)), stoneMat);
      base.position.y = -2.38;
      screenGrp.add(stand, base);
    }
    scene.add(screenGrp);
  }

  // Contact & Resume Kiosk + Stylized Project Engineer Avatar (x=0, z=14.0)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(0, 0, 14.0);

  const kioskShadow = new THREE.Mesh(
    track(new THREE.CircleGeometry(2.2, 24)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowDiscTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    ),
  );
  kioskShadow.rotation.x = -Math.PI / 2;
  kioskShadow.position.y = 0.03;
  kioskGroup.add(kioskShadow);

  const kioskBase = new THREE.Mesh(track(new THREE.CylinderGeometry(1.65, 1.85, 0.18, 28)), stoneMat);
  kioskBase.position.y = 0.09;
  const kioskRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.75, 0.045, 8, 36)), brassTrimMat);
  kioskRing.rotation.x = Math.PI / 2;
  kioskRing.position.y = 0.18;

  // Curved reception desk
  const deskBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.02, 0.72)), stoneMat);
  deskBody.position.set(0, 0.68, 0.45);
  const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.24, 0.08, 0.84)), oakMat);
  deskTop.position.set(0, 1.22, 0.45);
  const deskScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.46, 0.06)), graphiteSteelMat);
  deskScreen.position.set(0, 1.52, 0.42);
  deskScreen.rotation.x = -0.25;

  // Stylized Composite Project Engineer Avatar (hard hat + architectural vest + tablet)
  const avatarGrp = new THREE.Group();
  avatarGrp.position.set(0, 0.18, -0.22);
  const legMat = track(new THREE.MeshStandardMaterial({ color: '#262b35', roughness: 0.7 }));
  const jacketMat = track(new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.62 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: '#c6936c', roughness: 0.65 }));
  const helmetMat = track(new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.25, metalness: 0.08 }));

  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.07, 0.8, 10)), legMat);
    leg.position.set(lx, 0.4, 0);
    avatarGrp.add(leg);
  });
  const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.62, 0.26)), jacketMat);
  torso.position.set(0, 1.1, 0);
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.17, 16, 14)), skinMat);
  head.position.set(0, 1.58, 0);
  const helmet = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    helmetMat,
  );
  helmet.position.set(0, 1.62, 0);
  const helmetBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.21, 0.22, 0.03, 16)), helmetMat);
  helmetBrim.position.set(0, 1.62, 0.03);
  const rollTube = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 10)), warmWallMat);
  rollTube.position.set(0.32, 1.05, 0.08);
  rollTube.rotation.z = 0.25;
  avatarGrp.add(torso, head, helmet, helmetBrim, rollTube);

  // Invisible click hitbox for Contact Kiosk
  const kioskHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 2.4, 2.2)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  kioskHitbox.position.set(0, 1.2, 0.1);
  kioskHitbox.userData = { interactType: 'kiosk' };
  interactables.push(kioskHitbox);

  kioskGroup.add(kioskBase, kioskRing, deskBody, deskTop, deskScreen, avatarGrp, kioskHitbox);
  scene.add(kioskGroup);

  anchors.push({
    id: 'anchor-kiosk',
    label: 'Contact Kiosk & 2D Resume',
    sublabel: 'Anil Atthuluru · Email & LinkedIn',
    kind: 'kiosk',
    zoneId: 'atrium',
    worldPos: new THREE.Vector3(0, 2.35, 14.0),
    accentHex: '#b85d2a',
  });

  // Illuminated Directory Board Totem (x = -4.3, z = 16.8, clean separation from left headline screen)
  const dirGrp = new THREE.Group();
  dirGrp.position.set(-4.3, 0, 16.8);
  dirGrp.rotation.y = 0.58;
  const dirBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 2.25, 0.2)), graphiteSteelMat);
  dirBody.position.y = 1.22;
  const dirTex = track(createDirectoryTotemTexture(maxAnisotropy));
  const dirFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.24, 2.08)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: dirTex,
        emissive: '#ffffff',
        emissiveMap: dirTex,
        emissiveIntensity: 0.25,
      }),
    ),
  );
  dirFace.position.set(0, 1.22, 0.11);
  const dirHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.6, 2.4, 0.6)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  dirHitbox.position.y = 1.2;
  dirHitbox.userData = { interactType: 'directory' };
  interactables.push(dirHitbox);
  dirGrp.add(dirBody, dirFace, dirHitbox);
  scene.add(dirGrp);

  anchors.push({
    id: 'anchor-directory',
    label: 'Mall Directory Board',
    sublabel: 'Tap to Teleport to Any Zone',
    kind: 'directory',
    zoneId: 'atrium',
    worldPos: new THREE.Vector3(-4.3, 2.6, 16.8),
    accentHex: '#1e3a5f',
  });

  // =========================================================================
  // 4. ALL 8 GROUND-FLOOR BRAND PROJECT STORES (Original Low-Poly Interiors)
  // =========================================================================
  const kfcLayerMeshes: THREE.Mesh[] = [];
  const kfcLayerBaseY: number[] = [];

  const buildStoreNode = (store: StoreProjectNode) => {
    const origin = getStoreWorldOrigin(store);
    const storeGrp = new THREE.Group();
    storeGrp.position.set(origin.centerX, 0, origin.centerZ);
    // Rotate East stores 180 deg around Y so local +X always faces into the concourse!
    if (origin.facingDir === -1) {
      storeGrp.rotation.y = Math.PI;
    }

    const bayW = 7.0; // depth in local X (-3.5 back wall -> +3.5 concourse frontage)
    const bayD = 7.6; // width along concourse Z
    const bayH = 4.35;

    const primaryMat = track(
      new THREE.MeshStandardMaterial({ color: store.theme.primary, roughness: 0.48, metalness: 0.12 }),
    );
    const surfaceMat = track(
      new THREE.MeshStandardMaterial({ color: store.theme.surface, roughness: 0.78, metalness: 0.04 }),
    );
    const accentMat = track(
      new THREE.MeshStandardMaterial({ color: store.theme.accent, roughness: 0.42, metalness: 0.35 }),
    );
    const storeFloorMat = track(
      new THREE.MeshStandardMaterial({ color: store.theme.floorHex, roughness: 0.42, metalness: 0.06 }),
    );

    // Store floor slab (slightly raised +0.03 to prevent Z-fighting)
    const sFloor = new THREE.Mesh(track(new THREE.BoxGeometry(bayW, 0.06, bayD)), storeFloorMat);
    sFloor.position.set(0, 0.03, 0);
    storeGrp.add(sFloor);

    // Back wall + twin side demising walls
    const backWall = registerShell(new THREE.Mesh(track(new THREE.BoxGeometry(0.24, bayH, bayD)), surfaceMat));
    backWall.position.set(-bayW / 2 + 0.12, bayH / 2, 0);
    const northSide = registerShell(new THREE.Mesh(track(new THREE.BoxGeometry(bayW, bayH, 0.22)), surfaceMat));
    northSide.position.set(0, bayH / 2, -bayD / 2 + 0.11);
    const southSide = registerShell(new THREE.Mesh(track(new THREE.BoxGeometry(bayW, bayH, 0.22)), surfaceMat));
    southSide.position.set(0, bayH / 2, bayD / 2 - 0.11);
    storeGrp.add(backWall, northSide, southSide);

    // Architectural storefront frame with wide open entry portal + flank glass vitrines
    const pierGeo = track(new THREE.BoxGeometry(0.32, 3.25, 1.85));
    const pierN = registerShell(new THREE.Mesh(pierGeo, surfaceMat));
    pierN.position.set(bayW / 2 - 0.16, 1.625, -bayD / 2 + 0.92);
    const pierS = registerShell(new THREE.Mesh(pierGeo, surfaceMat));
    pierS.position.set(bayW / 2 - 0.16, 1.625, bayD / 2 - 0.92);
    const transom = registerShell(new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 1.15, bayD)), primaryMat));
    transom.position.set(bayW / 2 - 0.16, 3.78, 0);

    // Accent trim strip around open portal jambs
    const portalTrimN = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 3.22, 0.14)), accentMat);
    portalTrimN.position.set(bayW / 2 - 0.14, 1.61, -1.88);
    const portalTrimS = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 3.22, 0.14)), accentMat);
    portalTrimS.position.set(bayW / 2 - 0.14, 1.61, 1.88);
    storeGrp.add(pierN, pierS, transom, portalTrimN, portalTrimS);

    // Original Typographic Storefront Fascia Signboard (with "Inspired by [Brand] store design")
    const fasciaTex = track(
      createStoreFasciaTexture(
        store.brandName,
        store.designCaption,
        store.theme.primary,
        store.theme.accent,
        store.isFlagship,
        maxAnisotropy,
      ),
    );
    const fasciaMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: fasciaTex,
        emissive: '#ffffff',
        emissiveMap: fasciaTex,
        emissiveIntensity: 0.22,
        roughness: 0.32,
      }),
    );
    const fasciaSign = new THREE.Mesh(track(new THREE.PlaneGeometry(bayD - 0.4, 1.05)), fasciaMat);
    fasciaSign.position.set(bayW / 2 + 0.05, 3.78, 0);
    fasciaSign.rotation.y = Math.PI / 2;
    storeGrp.add(fasciaSign);

    // Overhead linear architectural light bar inside bay
    const lightStripMat = track(
      new THREE.MeshStandardMaterial({
        color: '#fffbf0',
        emissive: '#fff5dd',
        emissiveIntensity: 0.7,
      }),
    );
    [-1.4, 1.4].forEach((lz) => {
      const batten = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.08, 0.14)), lightStripMat);
      batten.position.set(-0.2, 4.15, lz);
      storeGrp.add(batten);
    });

    // --- Brand-Inspired Original Stylised Low-Poly Interiors ---
    switch (store.theme.fixtureStyle) {
      case 'qsr-kfc': {
        // Warm timber slat feature wall + QSR service counter + digital menu panels
        for (let s = -2.8; s <= 2.8; s += 0.56) {
          const slat = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 3.6, 0.14)), oakMat);
          slat.position.set(-3.1, 1.8, s);
          storeGrp.add(slat);
        }
        const counter = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 1.05, 4.4)), accentMat);
        counter.position.set(-1.9, 0.55, 0);
        const counterTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.08, 4.5)), surfaceMat);
        counterTop.position.set(-1.9, 1.1, 0);
        const menuBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.95, 3.8)), primaryMat);
        menuBoard.position.set(-2.95, 2.65, 0);
        storeGrp.add(counter, counterTop, menuBoard);

        // Dining booths along South wall
        const boothTable = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.76, 0.9)), oakMat);
        boothTable.position.set(0.7, 0.42, 2.4);
        const boothSeat = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.45, 0.5)), primaryMat);
        boothSeat.position.set(0.7, 0.25, 3.1);
        storeGrp.add(boothTable, boothSeat);

        // FLAGSHIP INTERACTIVE 3D SLAB WATERPROOFING CROSS-SECTION EXHIBIT (center plinth)
        const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.52, 2.15)), graphiteSteelMat);
        plinth.position.set(0.45, 0.28, -0.6);
        const plinthRim = new THREE.Mesh(track(new THREE.BoxGeometry(2.22, 0.05, 2.22)), brassTrimMat);
        plinthRim.position.set(0.45, 0.55, -0.6);
        storeGrp.add(plinth, plinthRim);

        const layers = content.kfcFlagship.slabLayers;
        const layerHeights = [0.28, 0.08, 0.12, 0.09, 0.13];
        let stackY = 0.62;
        layers.forEach((layer, idx) => {
          const h = layerHeights[idx] ?? 0.1;
          const lMat = track(
            new THREE.MeshStandardMaterial({
              color: layer.colorHex,
              roughness: idx === 3 ? 0.22 : 0.68,
              metalness: idx === 2 ? 0.2 : 0.08,
            }),
          );
          const slabSlice = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, h, 1.75)), lMat);
          const yPos = stackY + h / 2;
          slabSlice.position.set(0.45, yPos, -0.6);
          slabSlice.userData = { interactType: 'store', storeId: store.id, openSlab: true };
          storeGrp.add(slabSlice);
          kfcLayerMeshes.push(slabSlice);
          kfcLayerBaseY.push(yPos);
          stackY += h + 0.015;
        });
        break;
      }

      case 'department-reliance': {
        // Crisp modular multi-department retail display islands + perimeter bay shelving
        for (const iz of [-1.8, 0, 1.8]) {
          const island = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 1.15, 0.72)), surfaceMat);
          island.position.set(-0.2, 0.6, iz);
          const header = new THREE.Mesh(track(new THREE.BoxGeometry(2.44, 0.16, 0.76)), primaryMat);
          header.position.set(-0.2, 1.24, iz);
          storeGrp.add(island, header);
        }
        const backPortal = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.6, 5.2)), primaryMat);
        backPortal.position.set(-3.15, 1.5, 0);
        storeGrp.add(backPortal);
        break;
      }

      case 'qsr-pizzahut': {
        // Warm dining booths + timber ceiling baffle slats + pendant lamps + QSR counter
        const counter = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.05, 4.6)), accentMat);
        counter.position.set(-2.1, 0.55, 0);
        const counterTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.08, 4.7)), oakMat);
        counterTop.position.set(-2.1, 1.1, 0);
        storeGrp.add(counter, counterTop);

        for (const bz of [-2.0, 2.0]) {
          const table = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.74, 0.9)), oakMat);
          table.position.set(0.6, 0.4, bz);
          const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 0.5, 0.55)), primaryMat);
          bench.position.set(0.6, 0.28, bz + (bz > 0 ? 0.78 : -0.78));
          const lamp = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 0.34, 12)), accentMat);
          lamp.position.set(0.6, 2.65, bz);
          storeGrp.add(table, bench, lamp);
        }
        break;
      }

      case 'value-mrdiy': {
        // High-density value retail parallel gondola aisles with bright top headers
        for (const gz of [-2.1, 0, 2.1]) {
          const gondola = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.75, 0.62)), surfaceMat);
          gondola.position.set(-0.35, 0.9, gz);
          const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.46, 0.22, 0.68)), primaryMat);
          topCap.position.set(-0.35, 1.88, gz);
          const shelfLine = new THREE.Mesh(track(new THREE.BoxGeometry(3.44, 0.06, 0.66)), accentMat);
          shelfLine.position.set(-0.35, 0.95, gz);
          storeGrp.add(gondola, topCap, shelfLine);
        }
        break;
      }

      case 'fashion-ownd': {
        // Contemporary youth fashion: matte black pipe hang-rails + central display tables
        for (const rz of [-2.3, 2.3]) {
          const frameTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.08, 0.08)), primaryMat);
          frameTop.position.set(-0.4, 2.1, rz);
          const base = new THREE.Mesh(track(new THREE.BoxGeometry(3.9, 0.14, 0.55)), oakMat);
          base.position.set(-0.4, 0.1, rz);
          storeGrp.add(frameTop, base);
        }
        const featureTable = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.85, 1.2)), oakMat);
        featureTable.position.set(0.2, 0.45, 0);
        const terracottaWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 2.9, 3.6)), accentMat);
        terracottaWall.position.set(-3.15, 1.6, 0);
        storeGrp.add(featureTable, terracottaWall);
        break;
      }

      case 'fashion-zudio': {
        // Crisp monochrome fast-fashion runway tables & twin dark steel perimeter bays
        for (const tx of [-1.2, 0.8]) {
          const table = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.82, 2.6)), primaryMat);
          table.position.set(tx, 0.44, 0);
          const top = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.06, 2.64)), surfaceMat);
          top.position.set(tx, 0.88, 0);
          storeGrp.add(table, top);
        }
        const checkout = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 1.02, 3.2)), primaryMat);
        checkout.position.set(-2.6, 0.54, 0);
        storeGrp.add(checkout);
        break;
      }

      case 'family-vmart': {
        // Family department multi-zone apparel racks + warm tiered display plinths
        for (const rz of [-1.9, 1.9]) {
          const rack = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.45, 0.85)), accentMat);
          rack.position.set(-0.4, 0.76, rz);
          const cap = new THREE.Mesh(track(new THREE.BoxGeometry(2.64, 0.16, 0.9)), primaryMat);
          cap.position.set(-0.4, 1.56, rz);
          storeGrp.add(rack, cap);
        }
        const centerPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.55, 1.8)), oakMat);
        centerPlinth.position.set(0.5, 0.3, 0);
        storeGrp.add(centerPlinth);
        break;
      }

      case 'athletic-fabletics': {
        // Athletic lifestyle studio: slate portals + sculptural activewear plinths + sage accent
        const archPortal = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 3.1, 4.4)), primaryMat);
        archPortal.position.set(-3.12, 1.65, 0);
        const accentStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.6, 0.32)), accentMat);
        accentStripe.position.set(-3.08, 1.6, 0);
        storeGrp.add(archPortal, accentStripe);

        for (const pz of [-1.6, 0, 1.6]) {
          const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.52, 0.62, 16)), surfaceMat);
          plinth.position.set(0.3, 0.34, pz);
          const torsoForm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.16, 0.72, 12)), primaryMat);
          torsoForm.position.set(0.3, 1.02, pz);
          storeGrp.add(plinth, torsoForm);
        }
        break;
      }
    }

    // Storefront clickable hitbox
    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(bayW, bayH, bayD)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitbox.position.set(0, bayH / 2, 0);
    hitbox.userData = { interactType: 'store', storeId: store.id };
    interactables.push(hitbox);
    storeGrp.add(hitbox);

    scene.add(storeGrp);

    // Spatial anchor positioned cleanly below the fascia sign so signage stays unobstructed
    anchors.push({
      id: `anchor-${store.id}`,
      label: store.isFlagship ? `${store.brandName} · Flagship` : store.brandName,
      sublabel: store.category,
      kind: 'store',
      zoneId: store.zoneId,
      storeId: store.id,
      worldPos: new THREE.Vector3(origin.frontX + origin.facingDir * 0.4, 2.75, origin.centerZ),
      accentHex: store.theme.primary,
    });
  };

  content.stores.forEach(buildStoreNode);

  // =========================================================================
  // 5. EXPERIENCE WING — TWO ANCHOR PAVILIONS (North Plaza, z = -37.5)
  // =========================================================================
  content.experienceAnchors.forEach((exp, idx) => {
    const xPos = idx === 0 ? -5.6 : 5.6;
    const pavGrp = new THREE.Group();
    pavGrp.position.set(xPos, 0, -37.8);

    const basePlinth = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 0.2, 4.6)), stoneMat);
    basePlinth.position.y = 0.1;
    const boardMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: track(
          createExhibitBoardTexture(
            `${exp.role} · ${exp.period}`,
            exp.company,
            [
              `Location: ${exp.location}`,
              `Key Brands: ${exp.keyBrands.slice(0, 5).join(', ')}`,
              ...exp.highlights.slice(0, 3).map((h) => h.slice(0, 58) + (h.length > 58 ? '…' : '')),
            ],
            exp.accentHex,
            maxAnisotropy,
          ),
        ),
        roughness: 0.4,
      }),
    );
    const displayWall = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 3.6, 0.32)), graphiteSteelMat);
    displayWall.position.set(0, 2.0, -1.6);
    const boardFace = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 3.3)), boardMat);
    boardFace.position.set(0, 2.0, -1.42);

    const hit = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.4, 3.8, 3.6)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hit.position.set(0, 1.9, -0.4);
    hit.userData = { interactType: 'experience', zoneId: exp.zoneId };
    interactables.push(hit);

    pavGrp.add(basePlinth, displayWall, boardFace, hit);
    scene.add(pavGrp);

    anchors.push({
      id: `anchor-${exp.id}`,
      label: exp.company,
      sublabel: exp.period,
      kind: 'experience',
      zoneId: exp.zoneId,
      worldPos: new THREE.Vector3(xPos, 4.1, -37.8),
      accentHex: exp.accentHex,
    });
  });

  // =========================================================================
  // 6. FIRST FLOOR MEZZANINE — ACADEMY (West) & COMMUNITY ZONE (East)
  // =========================================================================
  // Academy Wing Exhibition Panels (West Mezzanine x = -9.4, y = 4.6)
  const academyGroup = new THREE.Group();
  academyGroup.position.set(-9.4, 4.68, -6.5);

  const eduBoardTex = track(
    createExhibitBoardTexture(
      'First Floor · Academy',
      'Education & Software',
      [
        'B.Tech Civil · AITS Rajampet (2022–25) · CGPA 7.25',
        'Diploma Civil · MBTS Govt Polytechnic (2019–22) · 69.5%',
        'SSC · Srisudha High School · CGPA 9.5',
        'Software: MS Office/Excel · AutoCAD · STAAD.Pro · Revit',
      ],
      '#1e3a5f',
      maxAnisotropy,
    ),
  );
  const certBoardTex = track(
    createExhibitBoardTexture(
      'Verified Credentials',
      'Certifications & Structural Projects',
      [
        'B.Tech Project: Structural Analysis (Revit, Robot)',
        'Skill Dzire Intern: Structural Analysis (STAAD.Pro, Revit)',
        'edX: Sustainable Construction Mgmt & CM Pro Certificate',
        'edX: Field Operations & Admin Tools · NPTEL: Materials',
        'Membership: M.ASCE (American Society of Civil Engineers)',
      ],
      '#b85d2a',
      maxAnisotropy,
    ),
  );

  [
    { tex: eduBoardTex, z: -2.8 },
    { tex: certBoardTex, z: 2.8 },
  ].forEach(({ tex, z }) => {
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.8, 4.8)), graphiteSteelMat);
    wall.position.set(-2.6, 1.5, z);
    const face = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.5, 2.6)),
      track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.4 })),
    );
    face.position.set(-2.46, 1.5, z);
    face.rotation.y = Math.PI / 2;
    academyGroup.add(wall, face);
  });

  // Mini architectural structural frame model on Academy plinth (Revit/STAAD.Pro homage)
  const modelPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.85, 1.6)), stoneMat);
  modelPlinth.position.set(0.6, 0.425, 0);
  const frameMat = track(new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.35, metalness: 0.6 }));
  for (const fx of [-0.45, 0.45]) {
    for (const fz of [-0.45, 0.45]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.35, 0.08)), frameMat);
      col.position.set(0.6 + fx, 1.52, fz);
      academyGroup.add(col);
    }
  }
  for (const fy of [1.2, 1.65, 2.1]) {
    const slab = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.06, 1.05)), glassMat);
    slab.position.set(0.6, fy, 0);
    academyGroup.add(slab);
  }
  academyGroup.add(modelPlinth);

  const academyHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 3.2, 10.6)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  academyHit.position.set(-0.5, 1.6, 0);
  academyHit.userData = { interactType: 'academy' };
  interactables.push(academyHit);
  academyGroup.add(academyHit);
  scene.add(academyGroup);

  anchors.push({
    id: 'anchor-academy',
    label: 'First Floor · Academy',
    sublabel: 'Education, Certs & Structural Projects',
    kind: 'academy',
    zoneId: 'academy',
    worldPos: new THREE.Vector3(-8.2, 7.3, -6.5),
    accentHex: '#1e3a5f',
  });

  // Community Zone (East Mezzanine x = +9.4, y = 4.6)
  const communityGroup = new THREE.Group();
  communityGroup.position.set(9.4, 4.68, -6.5);

  const commBoardTex = track(
    createExhibitBoardTexture(
      'First Floor · Community Zone',
      'Leadership & Impact',
      [
        'E-Cell, IIT Bombay · Campus Executive (Jul 2023–Feb 2024)',
        'Coordinated campus entrepreneurship programmes & stakeholders',
        'Aabhaya Project Lead · We Are With You Trust (2023–2024)',
        'Led weekly programmes across old age homes & orphanages',
        'Video Editor · We Are With You Trust (Dec 2022–Dec 2023)',
      ],
      '#2e7d6b',
      maxAnisotropy,
    ),
  );
  const commWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.9, 6.2)), graphiteSteelMat);
  commWall.position.set(2.6, 1.55, 0);
  const commFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.8, 2.7)),
    track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: commBoardTex, roughness: 0.4 })),
  );
  commFace.position.set(2.46, 1.55, 0);
  commFace.rotation.y = -Math.PI / 2;

  const loungeBench = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.45, 3.0)), oakMat);
  loungeBench.position.set(-0.3, 0.225, 0);
  const commHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 3.2, 7.6)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  commHit.position.set(0.4, 1.6, 0);
  commHit.userData = { interactType: 'community' };
  interactables.push(commHit);

  communityGroup.add(commWall, commFace, loungeBench, commHit);
  scene.add(communityGroup);

  anchors.push({
    id: 'anchor-community',
    label: 'First Floor · Community Zone',
    sublabel: 'E-Cell IIT Bombay, Aabhaya & Video',
    kind: 'community',
    zoneId: 'community',
    worldPos: new THREE.Vector3(8.2, 7.3, -6.5),
    accentHex: '#2e7d6b',
  });

  // =========================================================================
  // 7. "BEHIND THE WALLS" X-RAY MEP, FIRE EXIT & TRADE OVERLAY GROUP
  // =========================================================================
  const xrayGroup = new THREE.Group();
  xrayGroup.visible = false;
  scene.add(xrayGroup);

  const makeXrayMat = (hex: string) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.72,
        roughness: 0.3,
        metalness: 0.2,
      }),
    );

  const hvacMat = makeXrayMat('#38bdf8'); // Blue: HVAC Ducts
  const elecMat = makeXrayMat('#f59e0b'); // Amber: Electrical & VM Lighting
  const plumbFireMat = makeXrayMat('#ef4444'); // Red: Plumbing & Fire Sprinklers
  const egressMat = makeXrayMat('#10b981'); // Emerald: Fire Exit Paths & Staircases
  const civilSlabMat = makeXrayMat('#818cf8'); // Indigo: Civil Slab & False Ceiling Grid

  // HVAC Ceiling Main Trunks + Branch Ducts into all 8 stores
  [-5.2, 5.2].forEach((x) => {
    const trunk = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.42, 46)), hvacMat);
    trunk.position.set(x, 4.12, -13.5);
    xrayGroup.add(trunk);
  });
  for (const z of [-1.5, -10.0, -18.5, -27.0]) {
    const westBranch = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 0.28, 0.36)), hvacMat);
    westBranch.position.set(-8.6, 4.12, z);
    const eastBranch = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 0.28, 0.36)), hvacMat);
    eastBranch.position.set(8.6, 4.12, z);
    xrayGroup.add(westBranch, eastBranch);
  }

  // Electrical & VM Signage Bus Trays (Amber)
  [-4.4, 4.4].forEach((x) => {
    const tray = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.12, 52)), elecMat);
    tray.position.set(x, 3.72, -11.0);
    xrayGroup.add(tray);
  });

  // Fire Sprinkler & QSR Plumbing Wet Lines (Red)
  const fireMainGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 52, 10));
  [-6.1, 6.1].forEach((x) => {
    const pipe = new THREE.Mesh(fireMainGeo, plumbFireMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, 3.88, -11.0);
    xrayGroup.add(pipe);
  });
  // QSR wet drainage riser into KFC & Pizza Hut
  [-1.5, -18.5].forEach((z) => {
    const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 4.1, 10)), plumbFireMat);
    riser.position.set(-12.2, 2.05, z);
    xrayGroup.add(riser);
  });

  // Fire Exit Egress Floor Path & Staircase Highlight (Emerald)
  const mainEgressStrip = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.05, 58)), egressMat);
  mainEgressStrip.position.set(0, 0.06, -9.0);
  const stairEgress = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.18, 7.6)), egressMat);
  stairEgress.position.set(8.6, 2.35, 11.1);
  stairEgress.rotation.x = 0.62;
  xrayGroup.add(mainEgressStrip, stairEgress);

  // Civil & Structural Slab Grid + KFC Waterproofing Zone (Indigo)
  const kfcWaterproofZone = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.14, 7.4)), civilSlabMat);
  kfcWaterproofZone.position.set(-9.5, 0.1, -1.5);
  xrayGroup.add(kfcWaterproofZone);

  // X-Ray Trade Spatial Labels (only shown when Behind the Walls is toggled ON)
  anchors.push(
    {
      id: 'xray-mep-hvac',
      label: 'MEP · HVAC & Ducting',
      sublabel: 'Ceiling plenum supply/return trunks',
      kind: 'xray-trade',
      worldPos: new THREE.Vector3(-5.2, 4.55, -5.5),
      accentHex: '#38bdf8',
      xrayOnly: true,
    },
    {
      id: 'xray-mep-elec',
      label: 'MEP · Electrical & VM Lighting',
      sublabel: 'Shopfitting & signage cable trays',
      kind: 'xray-trade',
      worldPos: new THREE.Vector3(4.4, 4.15, -5.5),
      accentHex: '#f59e0b',
      xrayOnly: true,
    },
    {
      id: 'xray-mep-fire',
      label: 'MEP · Fire Sprinklers & QSR Plumbing',
      sublabel: 'Wet-zone risers (KFC & Pizza Hut)',
      kind: 'xray-trade',
      worldPos: new THREE.Vector3(-6.2, 4.05, -14.2),
      accentHex: '#ef4444',
      xrayOnly: true,
    },
    {
      id: 'xray-egress',
      label: 'Fire Exit Paths & Staircases',
      sublabel: 'North/South egress + 1F mezzanine stair',
      kind: 'xray-trade',
      worldPos: new THREE.Vector3(7.6, 2.8, 10.5),
      accentHex: '#10b981',
      xrayOnly: true,
    },
    {
      id: 'xray-civil',
      label: 'Civil · Flooring, False Ceiling & KFC Slab',
      sublabel: 'Multi-layer bitumen waterproofing zone',
      kind: 'xray-trade',
      worldPos: new THREE.Vector3(-9.5, 0.85, -1.5),
      accentHex: '#818cf8',
      xrayOnly: true,
    },
  );

  // =========================================================================
  // CONTROLLERS
  // =========================================================================
  const setXrayMode = (enabled: boolean) => {
    xrayGroup.visible = enabled;
    if (enabled) {
      scene.background = xrayBg.clone();
      scene.fog = new THREE.Fog('#0c121c', 42, 118);
      hemiLight.intensity = 0.65;
      sunKeyLight.intensity = 0.7;
      for (const entry of shellEntries) {
        entry.mesh.material = xrayShellMat;
      }
    } else {
      scene.background = daylightBg.clone();
      scene.fog = new THREE.Fog('#dfe6ee', 42, 118);
      hemiLight.intensity = 1.15;
      sunKeyLight.intensity = 1.45;
      for (const entry of shellEntries) {
        entry.mesh.material = entry.normalMat;
      }
    }
  };

  const setKfcSlabExplode = (amount: number, activeLayerIdx: number) => {
    kfcLayerMeshes.forEach((mesh, idx) => {
      mesh.position.y = kfcLayerBaseY[idx] + idx * 0.24 * amount;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (activeLayerIdx === idx) {
        mat.emissive.set('#f59e0b');
        mat.emissiveIntensity = 0.35;
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
    });
  };

  const updateMallSignage = (mallName: string, tagline: string) => {
    const nextTex = createMallFacadeSignTexture(mallName, tagline, maxAnisotropy);
    facadeSignTex.dispose();
    facadeSignTex = nextTex;
    facadeSignMat.map = nextTex;
    facadeSignMat.needsUpdate = true;
  };

  const dispose = () => {
    facadeSignTex.dispose();
    for (const item of disposables) {
      try {
        item.dispose();
      } catch {
        // ignore already disposed resources
      }
    }
  };

  return {
    scene,
    interactables,
    anchors,
    setXrayMode,
    setKfcSlabExplode,
    updateMallSignage,
    dispose,
  };
}
