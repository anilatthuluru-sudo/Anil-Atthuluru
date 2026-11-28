import * as THREE from 'three';
import type { FacadeStyle, RenderMode, StoreProject } from '../types/portfolio';
import { getBayLayout } from '../utils/portfolioMetrics';
import {
  createContactShadowTexture,
  createMallArchTexture,
  createStoneVeiningTexture,
  createStoreFasciaTexture,
  createTerrazzoFloorTextures,
} from './proceduralTextures';

export interface InteractiveHitTarget {
  type: 'store' | 'avatar';
  id: string;
  hitMesh: THREE.Mesh;
  anchorWorld: THREE.Vector3;
}

export interface GalleriaSceneHandles {
  root: THREE.Group;
  interactables: THREE.Mesh[];
  targetsByMesh: Map<THREE.Mesh, InteractiveHitTarget>;
  storeAnchors: Map<string, THREE.Vector3>;
  avatarGroup: THREE.Group;
  avatarRingMesh: THREE.Mesh;
  avatarAnchor: THREE.Vector3;
  mallArchSignMaterial: THREE.MeshStandardMaterial;
  mepOverlayGroup: THREE.Group;
  blueprintLinesGroup: THREE.Group;
  architecturalMeshes: Array<{
    mesh: THREE.Mesh;
    originalMaterial: THREE.Material | THREE.Material[];
  }>;
  applyRenderMode: (mode: RenderMode, scene: THREE.Scene, lights: GalleriaLights) => void;
  updateMallSignage: (mallName: string, subtitle: string) => void;
  rebuildStores: (projects: StoreProject[]) => void;
  dispose: () => void;
}

export interface GalleriaLights {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  storeLights: THREE.PointLight[];
}

interface StoreMaterialPalette {
  facade: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  interiorFloor: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
}

export function buildGalleriaScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  initialMallName: string,
  initialSubtitle: string,
  initialProjects: StoreProject[],
): { handles: GalleriaSceneHandles; lights: GalleriaLights } {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  scene.add(root);

  // ---------------------------------------------------------------------------
  // 1. Lighting Rig (Warm Daylight Key + Cool Sky/Warm Ground Hemi + Rim Fill)
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0xdce8f8, 0x9b8c78, 0.95);
  hemiLight.position.set(0, 24, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
  keyLight.position.set(14, 24, 18);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 68;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd7e4f2, 0.55);
  fillLight.position.set(-16, 12, -14);
  scene.add(fillLight);

  // Up to 4 warm boutique concourse point lights (staying within 4-6 light budget)
  const storeLights: THREE.PointLight[] = [
    new THREE.PointLight(0xffdfb8, 1.4, 22, 1.6),
    new THREE.PointLight(0xffdfb8, 1.4, 22, 1.6),
    new THREE.PointLight(0xffdfb8, 1.3, 22, 1.6),
    new THREE.PointLight(0xffe6c7, 1.5, 24, 1.6),
  ];
  storeLights[0].position.set(-7.5, 4.2, 10);
  storeLights[1].position.set(7.5, 4.2, 10);
  storeLights[2].position.set(-7.5, 4.2, -10);
  storeLights[3].position.set(7.5, 4.2, -10);
  storeLights.forEach((l) => scene.add(l));

  // ---------------------------------------------------------------------------
  // 2. Shared Architectural PBR Materials & Procedural Textures
  // ---------------------------------------------------------------------------
  const terrazzo = createTerrazzoFloorTextures(maxAnisotropy);
  track(terrazzo.map);
  track(terrazzo.bumpMap);

  const flutedTravertineTex = track(createStoneVeiningTexture('#dfd4c2', '#b9a88e', maxAnisotropy, true));
  const limestoneTex = track(createStoneVeiningTexture('#e7e0d2', '#c8bba8', maxAnisotropy, false));
  const walnutSlatTex = track(createStoneVeiningTexture('#5b412e', '#352216', maxAnisotropy, true));
  const basaltTex = track(createStoneVeiningTexture('#323438', '#4d5056', maxAnisotropy, false));
  const marbleTex = track(createStoneVeiningTexture('#ecebe6', '#b7b3aa', maxAnisotropy, false));
  const contactShadowTex = track(createContactShadowTexture());

  const concourseFloorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terrazzo.map,
      bumpMap: terrazzo.bumpMap,
      bumpScale: 0.015,
      roughness: 0.34,
      metalness: 0.04,
    }),
  );

  const travertineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: limestoneTex,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const plasterWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1ece3,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );

  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc9a568,
      roughness: 0.24,
      metalness: 0.9,
      clearcoat: 0.25,
    }),
  );

  const darkBronzeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c2722,
      roughness: 0.36,
      metalness: 0.82,
    }),
  );

  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x62676f,
      roughness: 0.32,
      metalness: 0.85,
    }),
  );

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcebf2,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.75,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 0.42,
      ior: 1.52,
      depthWrite: false,
    }),
  );

  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffe4be,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }),
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );

  // Special Render Mode Materials
  const blueprintSolidMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x163156,
      roughness: 0.75,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );

  const xrayGhostMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4dbe3,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );

  const blueprintLineMat = track(
    new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.82,
    }),
  );

  const architecturalMeshes: Array<{
    mesh: THREE.Mesh;
    originalMaterial: THREE.Material | THREE.Material[];
  }> = [];

  const blueprintLinesGroup = new THREE.Group();
  blueprintLinesGroup.visible = false;
  root.add(blueprintLinesGroup);

  const registerArchMesh = (
    mesh: THREE.Mesh,
    addEdges = false,
    allowXray = true,
  ) => {
    mesh.userData.allowXray = allowXray;
    architecturalMeshes.push({ mesh, originalMaterial: mesh.material });
    if (addEdges) {
      const edges = track(new THREE.EdgesGeometry(mesh.geometry, 28));
      const lines = new THREE.LineSegments(edges, blueprintLineMat);
      mesh.updateMatrixWorld(true);
      lines.position.copy(mesh.position);
      lines.rotation.copy(mesh.rotation);
      lines.scale.copy(mesh.scale);
      if (mesh.parent && mesh.parent !== root) {
        mesh.parent.updateMatrixWorld(true);
        lines.applyMatrix4(mesh.parent.matrixWorld);
      }
      blueprintLinesGroup.add(lines);
    }
  };

  // ---------------------------------------------------------------------------
  // 3. Concourse Floor, Brass Promenade Inlays & Central Compass Plaza
  // ---------------------------------------------------------------------------
  const floorGeo = track(new THREE.PlaneGeometry(44, 62));
  const floorMesh = new THREE.Mesh(floorGeo, concourseFloorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);
  registerArchMesh(floorMesh, false, false);

  // Brass inlay promenade runners (y = 0.022 to prevent Z-fighting)
  const runnerGeo = track(new THREE.BoxGeometry(0.18, 0.02, 48));
  for (const rx of [-6.8, 6.8]) {
    const runner = new THREE.Mesh(runnerGeo, brassMat);
    runner.position.set(rx, 0.022, -2);
    root.add(runner);
  }

  // Central Atrium Compass Medallion at (0, 0, 2.5)
  const compassOuter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.2, 3.25, 0.03, 48)),
    travertineMat,
  );
  compassOuter.position.set(0, 0.02, 2.5);
  compassOuter.receiveShadow = true;
  root.add(compassOuter);

  const compassBrassRing = new THREE.Mesh(
    track(new THREE.RingGeometry(2.85, 3.05, 48)),
    brassMat,
  );
  compassBrassRing.rotation.x = -Math.PI / 2;
  compassBrassRing.position.set(0, 0.042, 2.5);
  root.add(compassBrassRing);

  // ---------------------------------------------------------------------------
  // 4. Grand Vaulted Skylight Atrium Structure (Arches, Mezzanine, Balustrades)
  // ---------------------------------------------------------------------------
  const atriumGroup = new THREE.Group();
  root.add(atriumGroup);

  // Curved vaulted skylight ribs spanning West to East
  const ribZPositions = [-21, -14, -7, 0, 7, 14, 21];
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-17.5, 10.6, 0),
    new THREE.Vector3(-11.5, 13.6, 0),
    new THREE.Vector3(0, 15.1, 0),
    new THREE.Vector3(11.5, 13.6, 0),
    new THREE.Vector3(17.5, 10.6, 0),
  ]);
  const archTubeGeo = track(new THREE.TubeGeometry(archCurve, 28, 0.24, 10, false));
  const innerBrassRibGeo = track(new THREE.TubeGeometry(archCurve, 28, 0.1, 8, false));

  for (const rz of ribZPositions) {
    const rib = new THREE.Mesh(archTubeGeo, darkBronzeMat);
    rib.position.z = rz;
    atriumGroup.add(rib);
    registerArchMesh(rib, true, false);

    const brassTrim = new THREE.Mesh(innerBrassRibGeo, brassMat);
    brassTrim.position.set(0, -0.26, rz);
    atriumGroup.add(brassTrim);
  }

  // Longitudinal skylight purlins
  const purlinGeo = track(new THREE.BoxGeometry(0.18, 0.2, 44));
  for (const px of [-11.5, -5.8, 0, 5.8, 11.5]) {
    const py = 15.0 - Math.pow(px / 11.5, 2) * 1.45;
    const purlin = new THREE.Mesh(purlinGeo, steelMat);
    purlin.position.set(px, py, 0);
    atriumGroup.add(purlin);
  }

  // Mezzanine Level Balconies (Left & Right upper walkways, y = 6.1)
  const mezzSlabGeo = track(new THREE.BoxGeometry(10.5, 0.45, 44));
  const mezzSoffitLightGeo = track(new THREE.BoxGeometry(0.16, 0.08, 42));
  const mezzBalustradeGeo = track(new THREE.BoxGeometry(0.08, 1.15, 42));
  const mezzHandrailGeo = track(new THREE.BoxGeometry(0.14, 0.08, 42));
  const upperWallGeo = track(new THREE.BoxGeometry(0.6, 5.0, 44));

  for (const side of [-1, 1]) {
    const mezzSlab = new THREE.Mesh(mezzSlabGeo, travertineMat);
    mezzSlab.position.set(side * 12.8, 6.05, -2);
    mezzSlab.receiveShadow = true;
    atriumGroup.add(mezzSlab);
    registerArchMesh(mezzSlab, true, true);

    const brassFascia = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.12, 0.34, 44)),
      brassMat,
    );
    brassFascia.position.set(side * 7.55, 6.05, -2);
    atriumGroup.add(brassFascia);

    const soffitLight = new THREE.Mesh(mezzSoffitLightGeo, coveGlowMat);
    soffitLight.position.set(side * 7.85, 5.8, -2);
    atriumGroup.add(soffitLight);

    const glassRail = new THREE.Mesh(mezzBalustradeGeo, glassMat);
    glassRail.position.set(side * 7.65, 6.85, -2);
    glassRail.renderOrder = 3;
    atriumGroup.add(glassRail);

    const handrail = new THREE.Mesh(mezzHandrailGeo, brassMat);
    handrail.position.set(side * 7.65, 7.45, -2);
    atriumGroup.add(handrail);

    // Upper clerestory side enclosure wall
    const upperWall = new THREE.Mesh(upperWallGeo, plasterWallMat);
    upperWall.position.set(side * 17.6, 8.6, -2);
    atriumGroup.add(upperWall);
    registerArchMesh(upperWall, true, true);
  }

  // Structural Atrium Columns along Mezzanine Line (InstancedMesh for performance)
  const colGeo = track(new THREE.CylinderGeometry(0.32, 0.36, 10.6, 16));
  const colPositions: Array<[number, number]> = [];
  for (const side of [-1, 1]) {
    for (const cz of [15.5, 4, -8, -19.5]) {
      colPositions.push([side * 7.7, cz]);
    }
  }
  const colInstanced = new THREE.InstancedMesh(colGeo, travertineMat, colPositions.length);
  const dummy = new THREE.Object3D();
  colPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 5.3, cz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInstanced.setMatrixAt(i, dummy.matrix);
  });
  colInstanced.computeBoundingSphere();
  colInstanced.castShadow = !isSoftwareGl;
  colInstanced.receiveShadow = true;
  atriumGroup.add(colInstanced);
  architecturalMeshes.push({ mesh: colInstanced as unknown as THREE.Mesh, originalMaterial: travertineMat });

  // ---------------------------------------------------------------------------
  // 5. Grand Atrium Nameplate Archway (Mall Name = Resume Name — Hero Landmark!)
  // ---------------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -21.2);
  root.add(archGroup);

  // Back gallery feature wall framing the end of the concourse
  const endWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(36, 12.2, 0.8)),
    plasterWallMat,
  );
  endWall.position.set(0, 6.1, -1.6);
  archGroup.add(endWall);
  registerArchMesh(endWall, true, true);

  // Monumental sculptural archway piers (left & right)
  const pierGeo = track(new THREE.BoxGeometry(2.2, 9.6, 2.0));
  const pierTrimGeo = track(new THREE.BoxGeometry(2.35, 0.25, 2.15));
  for (const sx of [-6.4, 6.4]) {
    const pier = new THREE.Mesh(pierGeo, travertineMat);
    pier.position.set(sx, 4.8, 0);
    pier.castShadow = !isSoftwareGl;
    pier.receiveShadow = true;
    archGroup.add(pier);
    registerArchMesh(pier, true, false);

    const baseCap = new THREE.Mesh(pierTrimGeo, brassMat);
    baseCap.position.set(sx, 0.14, 0);
    archGroup.add(baseCap);

    const topCap = new THREE.Mesh(pierTrimGeo, brassMat);
    topCap.position.set(sx, 9.6, 0);
    archGroup.add(topCap);
  }

  // Grand Header Entablature Beam holding the dynamic Mall Name (= Resume Name)
  const entablature = new THREE.Mesh(
    track(new THREE.BoxGeometry(15.6, 3.0, 2.1)),
    darkBronzeMat,
  );
  entablature.position.set(0, 8.3, 0.05);
  archGroup.add(entablature);
  registerArchMesh(entablature, true, false);

  const initialMallTex = track(
    createMallArchTexture(initialMallName, initialSubtitle, maxAnisotropy),
  );
  const mallArchSignMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: initialMallTex,
      emissiveMap: initialMallTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.36,
      roughness: 0.35,
      metalness: 0.25,
    }),
  );

  const mallSignMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(13.8, 2.6)),
    mallArchSignMaterial,
  );
  mallSignMesh.position.set(0, 8.3, 1.14);
  archGroup.add(mallSignMesh);

  // Sculptural lighted glass gallery showcase arch underneath the Mall Name
  const backWindow = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.2, 6.4, 0.2)),
    coveGlowMat,
  );
  backWindow.position.set(0, 3.2, -1.1);
  archGroup.add(backWindow);

  // Vertical bronze architectural fins across back skylight window
  const finGeo = track(new THREE.BoxGeometry(0.14, 6.6, 0.45));
  for (let fx = -4.5; fx <= 4.5; fx += 1.5) {
    const fin = new THREE.Mesh(finGeo, darkBronzeMat);
    fin.position.set(fx, 3.3, -0.9);
    archGroup.add(fin);
  }

  // ---------------------------------------------------------------------------
  // 6. Composite Atrium Planter & Bench Islands (6-part grounded architectural props)
  // ---------------------------------------------------------------------------
  const planterSoilMat = track(new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.95 }));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4938, roughness: 0.88 }));
  const foliageMatA = track(new THREE.MeshStandardMaterial({ color: 0x5b6e52, roughness: 0.78 }));
  const foliageMatB = track(new THREE.MeshStandardMaterial({ color: 0x6e8061, roughness: 0.74 }));
  const benchWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.55 }));

  const createPlanterIsland = (x: number, z: number) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // 1. Contact shadow
    const shadow = new THREE.Mesh(track(new THREE.CircleGeometry(1.55, 24)), contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.016;
    group.add(shadow);

    // 2. Travertine planter plinth
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 0.95, 0.72, 16)), travertineMat);
    plinth.position.y = 0.36;
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = true;
    group.add(plinth);
    registerArchMesh(plinth, false, false);

    // 3. Champagne brass rim collar
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.86, 0.045, 8, 24)), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.72;
    group.add(rim);

    // 4. Soil bed
    const soil = new THREE.Mesh(track(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 16)), planterSoilMat);
    soil.position.y = 0.7;
    group.add(soil);

    // 5. Sculptural multi-stem olive tree trunk + 3 foliage crowns
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.13, 1.85, 8)), trunkMat);
    trunk.position.y = 1.62;
    trunk.rotation.z = 0.08;
    group.add(trunk);
    registerArchMesh(trunk, false, false);

    const crown1 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.72, 1)), foliageMatA);
    crown1.position.set(0.12, 2.7, 0.05);
    crown1.scale.set(1.15, 0.82, 1.05);
    group.add(crown1);
    registerArchMesh(crown1, false, false);

    const crown2 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.55, 1)), foliageMatB);
    crown2.position.set(-0.36, 2.45, -0.2);
    crown2.scale.set(1.0, 0.78, 1.0);
    group.add(crown2);
    registerArchMesh(crown2, false, false);

    const crown3 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.48, 1)), foliageMatA);
    crown3.position.set(0.32, 2.38, -0.28);
    group.add(crown3);
    registerArchMesh(crown3, false, false);

    // 6. Attached architectural walnut bench
    const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.1, 0.56)), benchWoodMat);
    bench.position.set(0, 0.48, 1.25);
    group.add(bench);

    const legGeo = track(new THREE.BoxGeometry(0.14, 0.46, 0.48));
    for (const lx of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(legGeo, darkBronzeMat);
      leg.position.set(lx, 0.23, 1.25);
      group.add(leg);
    }

    root.add(group);
  };

  createPlanterIsland(-4.4, 12.2);
  createPlanterIsland(4.4, 12.2);
  createPlanterIsland(-4.4, -7.8);
  createPlanterIsland(4.4, -7.8);

  // ---------------------------------------------------------------------------
  // 7. Composite 3D Project Manager Avatar at Central Plaza (0, 0, 2.5)
  // ---------------------------------------------------------------------------
  const avatarGroup = new THREE.Group();
  avatarGroup.position.set(0, 0, 2.5);
  root.add(avatarGroup);

  const avatarContactShadow = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.95, 24)),
    contactShadowMat,
  );
  avatarContactShadow.rotation.x = -Math.PI / 2;
  avatarContactShadow.position.y = 0.048;
  avatarGroup.add(avatarContactShadow);

  // Low circular podium base
  const avatarPodium = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.85, 0.96, 0.14, 32)),
    darkBronzeMat,
  );
  avatarPodium.position.y = 0.09;
  avatarGroup.add(avatarPodium);

  const avatarRingMesh = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.95, 0.035, 10, 40)),
    brassMat,
  );
  avatarRingMesh.rotation.x = Math.PI / 2;
  avatarRingMesh.position.y = 0.16;
  avatarGroup.add(avatarRingMesh);

  // Stylized architectural human figure (10 distinct composite parts)
  const figureGroup = new THREE.Group();
  figureGroup.position.y = 0.16;
  avatarGroup.add(figureGroup);

  const blazerMat = track(new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.76, metalness: 0.06 }));
  const trouserMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.82 }));
  const shirtMat = track(new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.72 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xc28e67, roughness: 0.62 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.85 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.28, metalness: 0.2 }));
  const blueprintTubeMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.55 }));

  // Shoes & Trousers
  for (const sx of [-0.14, 0.14]) {
    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.08, 0.26)), shoeMat);
    shoe.position.set(sx, 0.04, 0.04);
    figureGroup.add(shoe);

    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.072, 0.82, 12)), trouserMat);
    leg.position.set(sx, 0.48, 0);
    leg.castShadow = !isSoftwareGl;
    figureGroup.add(leg);
  }

  // Tailored Blazer Torso + Crisp Shirt Front
  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.21, 0.64, 16)), blazerMat);
  torso.scale.set(1.12, 1, 0.72);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = !isSoftwareGl;
  figureGroup.add(torso);

  const shirtFront = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.42, 0.12)), shirtMat);
  shirtFront.position.set(0, 1.24, 0.14);
  figureGroup.add(shirtFront);

  // Arms
  const leftArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.06, 0.56, 10)), blazerMat);
  leftArm.position.set(-0.31, 1.15, 0.06);
  leftArm.rotation.z = 0.14;
  leftArm.rotation.x = -0.35;
  figureGroup.add(leftArm);

  const rightArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.06, 0.54, 10)), blazerMat);
  rightArm.position.set(0.31, 1.16, 0.12);
  rightArm.rotation.z = -0.18;
  rightArm.rotation.x = -0.6;
  figureGroup.add(rightArm);

  // Rolled Architectural Blueprint tucked under left arm
  const blueprintRoll = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.048, 0.58, 14)),
    blueprintTubeMat,
  );
  blueprintRoll.position.set(-0.26, 1.05, 0.2);
  blueprintRoll.rotation.x = Math.PI / 2 - 0.15;
  blueprintRoll.rotation.z = 0.28;
  figureGroup.add(blueprintRoll);

  const blueprintBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 14)),
    brassMat,
  );
  blueprintBand.position.copy(blueprintRoll.position);
  blueprintBand.rotation.copy(blueprintRoll.rotation);
  figureGroup.add(blueprintBand);

  // Architectural Site Tablet in right hand
  const tablet = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.02, 0.32)), darkBronzeMat);
  tablet.position.set(0.26, 1.06, 0.34);
  tablet.rotation.x = 0.45;
  tablet.rotation.y = -0.25;
  figureGroup.add(tablet);

  // Neck, Sculpted Head, Hair
  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12)), skinMat);
  neck.position.set(0, 1.54, 0);
  figureGroup.add(neck);

  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.155, 18, 16)), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.set(0, 1.71, 0);
  head.castShadow = !isSoftwareGl;
  figureGroup.add(head);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hairMat,
  );
  hair.scale.set(0.95, 1.06, 1.0);
  hair.position.set(0, 1.73, -0.015);
  figureGroup.add(hair);

  // Invisible hit collider for reliable avatar raycasting
  const avatarHitMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 12)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  avatarHitMesh.position.set(0, 1.1, 0);
  avatarGroup.add(avatarHitMesh);

  const avatarAnchor = new THREE.Vector3(0, 2.48, 2.5);

  // ---------------------------------------------------------------------------
  // 8. MEP & Structural X-Ray Overlay Group (Revealed in MEP X-Ray Render Mode)
  // ---------------------------------------------------------------------------
  const mepOverlayGroup = new THREE.Group();
  mepOverlayGroup.visible = false;
  root.add(mepOverlayGroup);

  const hvacSupplyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.6 }),
  );
  const hvacReturnMat = track(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.75 }),
  );
  const sprinklerMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.65 }),
  );
  const elecTrayMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.7 }),
  );

  // Main concourse spine MEP headers running under West & East mezzanine soffits
  for (const side of [-1, 1]) {
    const mainDuct = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.55, 40)), hvacSupplyMat);
    mainDuct.position.set(side * 9.5, 5.45, -2);
    mepOverlayGroup.add(mainDuct);

    const returnDuct = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.45, 40)), hvacReturnMat);
    returnDuct.position.set(side * 11.2, 5.45, -2);
    mepOverlayGroup.add(returnDuct);

    const fireMain = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 40, 10)),
      sprinklerMat,
    );
    fireMain.rotation.x = Math.PI / 2;
    fireMain.position.set(side * 8.4, 5.3, -2);
    mepOverlayGroup.add(fireMain);

    const cableTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.12, 40)), elecTrayMat);
    cableTray.position.set(side * 12.8, 5.5, -2);
    mepOverlayGroup.add(cableTray);

    // Branch runs into each store bay ceiling plenum
    for (const bz of [10, -2, -14]) {
      const branchDuct = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.36, 0.48)), hvacSupplyMat);
      branchDuct.position.set(side * 12.5, 5.25, bz - 1.5);
      mepOverlayGroup.add(branchDuct);

      const branchFire = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 8)),
        sprinklerMat,
      );
      branchFire.rotation.z = Math.PI / 2;
      branchFire.position.set(side * 12.5, 5.15, bz + 1.4);
      mepOverlayGroup.add(branchFire);

      const branchTray = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.08, 0.32)), elecTrayMat);
      branchTray.position.set(side * 12.5, 5.38, bz + 0.2);
      mepOverlayGroup.add(branchTray);
    }
  }

  // ---------------------------------------------------------------------------
  // 9. Dynamic Store Project Nodes (6 Composite Walkable Retail Fit-Outs)
  // ---------------------------------------------------------------------------
  const storesContainer = new THREE.Group();
  root.add(storesContainer);

  const interactables: THREE.Mesh[] = [avatarHitMesh];
  const targetsByMesh = new Map<THREE.Mesh, InteractiveHitTarget>();
  targetsByMesh.set(avatarHitMesh, {
    type: 'avatar',
    id: 'manager-avatar',
    hitMesh: avatarHitMesh,
    anchorWorld: avatarAnchor,
  });
  const storeAnchors = new Map<string, THREE.Vector3>();
  let storeDynamicDisposables: Array<{ dispose: () => void }> = [];

  const getStorePalette = (style: FacadeStyle, accentHex: string): StoreMaterialPalette => {
    const accent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.28,
      metalness: 0.78,
    });
    storeDynamicDisposables.push(accent);

    switch (style) {
      case 'travertine-fluted': {
        const facade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: flutedTravertineTex, roughness: 0.65 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.32 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0xefe9de, roughness: 0.78 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
      case 'limestone-arch': {
        const facade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: limestoneTex, roughness: 0.78 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0xe0d6c6, roughness: 0.42 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.84 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
      case 'basalt-oak': {
        const facade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: basaltTex, roughness: 0.58, metalness: 0.12 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0xd8d1c4, roughness: 0.38 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0xe5dfd6, roughness: 0.76 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
      case 'steel-onyx': {
        const facade = new THREE.MeshStandardMaterial({ color: 0xcbd0d6, roughness: 0.32, metalness: 0.65 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0xd0ccc5, roughness: 0.36 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0xe8e4dd, roughness: 0.72 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
      case 'walnut-acoustic': {
        const facade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: walnutSlatTex, roughness: 0.64 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.42 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0x6e4f38, roughness: 0.7 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
      case 'marble-bronze':
      default: {
        const facade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: marbleTex, roughness: 0.38, metalness: 0.05 });
        const interiorFloor = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.3 });
        const interiorWall = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.78 });
        storeDynamicDisposables.push(facade, interiorFloor, interiorWall);
        return { facade, accent, interiorFloor, interiorWall };
      }
    }
  };

  let currentRenderMode: RenderMode = 'photoreal';

  const rebuildStores = (projects: StoreProject[]) => {
    while (storesContainer.children.length > 0) {
      storesContainer.remove(storesContainer.children[0]);
    }
    storeDynamicDisposables.forEach((d) => d.dispose());
    storeDynamicDisposables = [];

    interactables.length = 0;
    interactables.push(avatarHitMesh);
    for (const [mesh, target] of Array.from(targetsByMesh.entries())) {
      if (target.type === 'store') {
        targetsByMesh.delete(mesh);
      }
    }
    storeAnchors.clear();

    for (let i = architecturalMeshes.length - 1; i >= 0; i--) {
      if (architecturalMeshes[i].mesh.userData.isDynamicStore) {
        architecturalMeshes.splice(i, 1);
      }
    }

    const trackStore = <T extends { dispose: () => void }>(item: T): T => {
      storeDynamicDisposables.push(item);
      return item;
    };

    for (const project of projects) {
      const layout = getBayLayout(project.baySlot);
      const s = layout.facingSign;
      const palette = getStorePalette(project.facadeStyle, project.accentHex);

      const bayGroup = new THREE.Group();
      bayGroup.position.set(layout.centerX, 0, layout.centerZ);
      storesContainer.add(bayGroup);

      const W = layout.width;
      const D = layout.depth;
      const H = layout.height;

      const registerStoreMesh = (mesh: THREE.Mesh, allowXray = true) => {
        mesh.userData.isDynamicStore = true;
        mesh.userData.allowXray = allowXray;
        architecturalMeshes.push({ mesh, originalMaterial: mesh.material });
        if (currentRenderMode === 'blueprint') {
          mesh.material = blueprintSolidMat;
        } else if (currentRenderMode === 'mep-xray' && allowXray) {
          mesh.material = xrayGhostMat;
        }
      };

      // 1. Interior bespoke floor slab (offset +0.025m above concourse)
      const intFloor = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(D - 0.2, 0.04, W - 0.2)),
        palette.interiorFloor,
      );
      intFloor.position.set(0, 0.025, 0);
      intFloor.receiveShadow = true;
      bayGroup.add(intFloor);
      registerStoreMesh(intFloor, false);

      // 2. Interior back wall & side demising walls
      const backWall = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(0.35, H, W)),
        palette.interiorWall,
      );
      backWall.position.set(-s * (D / 2 - 0.175), H / 2, 0);
      backWall.receiveShadow = true;
      bayGroup.add(backWall);
      registerStoreMesh(backWall, true);

      const sideWallGeo = trackStore(new THREE.BoxGeometry(D, H, 0.35));
      for (const sz of [-W / 2 + 0.175, W / 2 - 0.175]) {
        const sw = new THREE.Mesh(sideWallGeo, palette.interiorWall);
        sw.position.set(0, H / 2, sz);
        bayGroup.add(sw);
        registerStoreMesh(sw, true);
      }

      // 3. Recessed Coffered Ceiling + Warm Cove Lighting Strips
      const ceiling = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(D - 0.3, 0.22, W - 0.3)),
        plasterWallMat,
      );
      ceiling.position.set(0, H - 0.2, 0);
      bayGroup.add(ceiling);
      registerStoreMesh(ceiling, true);

      const coveGeo = trackStore(new THREE.BoxGeometry(D - 2.4, 0.08, 0.22));
      for (const cz of [-2.2, 2.2]) {
        const cove = new THREE.Mesh(coveGeo, coveGlowMat);
        cove.position.set(0, H - 0.36, cz);
        bayGroup.add(cove);
      }

      // 4. Composite Double-Height Architectural Storefront Facade
      const frontX = s * (D / 2 - 0.2);

      const pierGeo = trackStore(new THREE.BoxGeometry(0.55, 4.3, 2.5));
      for (const pz of [-W / 2 + 1.25, W / 2 - 1.25]) {
        const pier = new THREE.Mesh(pierGeo, palette.facade);
        pier.position.set(frontX, 2.15, pz);
        pier.castShadow = !isSoftwareGl;
        pier.receiveShadow = true;
        bayGroup.add(pier);
        registerStoreMesh(pier, true);

        const windowFrame = new THREE.Mesh(
          trackStore(new THREE.BoxGeometry(0.62, 2.75, 1.85)),
          darkBronzeMat,
        );
        windowFrame.position.set(frontX, 2.05, pz);
        bayGroup.add(windowFrame);

        // Warm backlit window display alcove + sculptural bronze mullion bar
        const vitrineBackGlow = new THREE.Mesh(
          trackStore(new THREE.BoxGeometry(0.1, 2.35, 1.45)),
          coveGlowMat,
        );
        vitrineBackGlow.position.set(frontX - s * 0.16, 2.05, pz);
        bayGroup.add(vitrineBackGlow);

        const mullionCross = new THREE.Mesh(
          trackStore(new THREE.BoxGeometry(0.66, 0.08, 1.72)),
          palette.accent,
        );
        mullionCross.position.set(frontX + s * 0.05, 1.35, pz);
        bayGroup.add(mullionCross);

        const glassPane = new THREE.Mesh(
          trackStore(new THREE.BoxGeometry(0.08, 2.55, 1.65)),
          glassMat,
        );
        glassPane.position.set(frontX + s * 0.28, 2.05, pz);
        glassPane.renderOrder = 2;
        bayGroup.add(glassPane);
      }

      // Storefront Portal Accent Frame Jambs & Lintel
      const jambGeo = trackStore(new THREE.BoxGeometry(0.62, 4.1, 0.18));
      for (const jz of [-2.12, 2.12]) {
        const jamb = new THREE.Mesh(jambGeo, palette.accent);
        jamb.position.set(frontX + s * 0.04, 2.05, jz);
        bayGroup.add(jamb);
      }

      const portalLintel = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(0.64, 0.22, 4.44)),
        palette.accent,
      );
      portalLintel.position.set(frontX + s * 0.04, 4.15, 0);
      bayGroup.add(portalLintel);

      // Upper Fascia Header Box + Dynamic Brand Signboard
      const fasciaBox = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(0.75, 1.55, W)),
        darkBronzeMat,
      );
      fasciaBox.position.set(frontX + s * 0.06, 5.02, 0);
      bayGroup.add(fasciaBox);
      registerStoreMesh(fasciaBox, false);

      const bayCode = project.baySlot.replace('bay-', 'UNIT 0');
      const fasciaTex = trackStore(
        createStoreFasciaTexture(
          project.storeName,
          project.brandCategory,
          project.accentHex,
          bayCode,
          maxAnisotropy,
        ),
      );
      const fasciaSignMat = trackStore(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: fasciaTex,
          emissiveMap: fasciaTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.42,
          roughness: 0.32,
          metalness: 0.2,
        }),
      );
      const fasciaSign = new THREE.Mesh(
        trackStore(new THREE.PlaneGeometry(W - 0.4, 1.32)),
        fasciaSignMat,
      );
      fasciaSign.position.set(frontX + s * 0.45, 5.02, 0);
      fasciaSign.rotation.y = s === 1 ? Math.PI / 2 : -Math.PI / 2;
      bayGroup.add(fasciaSign);

      // 5. Walkable Interior Commercial Fit-Out Furniture & Millwork
      const counterBase = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(1.15, 1.05, 3.6)),
        palette.facade,
      );
      counterBase.position.set(-s * 2.1, 0.55, 0);
      counterBase.castShadow = !isSoftwareGl;
      bayGroup.add(counterBase);

      const counterTop = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(1.24, 0.08, 3.7)),
        palette.accent,
      );
      counterTop.position.set(-s * 2.1, 1.1, 0);
      bayGroup.add(counterTop);

      const backGlowPanel = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(0.12, 3.2, 4.4)),
        coveGlowMat,
      );
      backGlowPanel.position.set(-s * (D / 2 - 0.44), 2.4, 0);
      bayGroup.add(backGlowPanel);

      const plinthGeo = trackStore(new THREE.BoxGeometry(0.95, 1.0, 0.95));
      const vitrineGlassGeo = trackStore(new THREE.BoxGeometry(0.88, 0.65, 0.88));
      const artifactGeo = trackStore(new THREE.OctahedronGeometry(0.18, 0));

      for (const [px, pz] of [
        [s * 0.8, -2.0],
        [s * 0.8, 2.0],
        [-s * 0.4, -2.8],
        [-s * 0.4, 2.8],
      ]) {
        const plinth = new THREE.Mesh(plinthGeo, travertineMat);
        plinth.position.set(px, 0.52, pz);
        bayGroup.add(plinth);

        const vitrine = new THREE.Mesh(vitrineGlassGeo, glassMat);
        vitrine.position.set(px, 1.35, pz);
        vitrine.renderOrder = 2;
        bayGroup.add(vitrine);

        const artifact = new THREE.Mesh(artifactGeo, palette.accent);
        artifact.position.set(px, 1.24, pz);
        bayGroup.add(artifact);
      }

      const shelfGeo = trackStore(new THREE.BoxGeometry(4.2, 0.08, 0.42));
      for (const sideZ of [-W / 2 + 0.58, W / 2 - 0.58]) {
        for (const sy of [1.1, 1.9, 2.7]) {
          const shelf = new THREE.Mesh(shelfGeo, darkBronzeMat);
          shelf.position.set(-s * 0.4, sy, sideZ);
          bayGroup.add(shelf);
        }
      }

      const thresholdStrip = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(0.28, 0.025, 4.2)),
        palette.accent,
      );
      thresholdStrip.position.set(frontX + s * 0.55, 0.028, 0);
      bayGroup.add(thresholdStrip);

      const hitMesh = new THREE.Mesh(
        trackStore(new THREE.BoxGeometry(1.4, H, W)),
        trackStore(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hitMesh.position.set(frontX + s * 0.1, H / 2, 0);
      bayGroup.add(hitMesh);

      // Anchor spatial metric callout cleanly at the open portal threshold (below fascia signage so brand names remain 100% legible)
      const anchorWorld = new THREE.Vector3(
        layout.centerX + s * (D / 2 + 0.6),
        3.55,
        layout.centerZ,
      );
      interactables.push(hitMesh);
      targetsByMesh.set(hitMesh, {
        type: 'store',
        id: project.id,
        hitMesh,
        anchorWorld,
      });
      storeAnchors.set(project.id, anchorWorld);
    }
  };

  rebuildStores(initialProjects);

  // ---------------------------------------------------------------------------
  // 10. Dynamic Update & Custom 3D Render Overlay Controller
  // ---------------------------------------------------------------------------
  const updateMallSignage = (mallName: string, subtitle: string) => {
    const oldMap = mallArchSignMaterial.map;
    const nextTex = track(createMallArchTexture(mallName, subtitle, maxAnisotropy));
    mallArchSignMaterial.map = nextTex;
    mallArchSignMaterial.emissiveMap = nextTex;
    mallArchSignMaterial.needsUpdate = true;
    if (oldMap) oldMap.dispose();
  };

  const applyRenderMode = (mode: RenderMode, targetScene: THREE.Scene, lights: GalleriaLights) => {
    currentRenderMode = mode;

    // Reset defaults first
    mepOverlayGroup.visible = mode === 'mep-xray';
    blueprintLinesGroup.visible = mode === 'blueprint';

    for (const entry of architecturalMeshes) {
      if (mode === 'blueprint') {
        entry.mesh.material = blueprintSolidMat;
      } else if (mode === 'mep-xray' && entry.mesh.userData.allowXray) {
        entry.mesh.material = xrayGhostMat;
      } else {
        entry.mesh.material = entry.originalMaterial;
      }
    }

    if (mode === 'blueprint') {
      const bg = new THREE.Color(0x0d213d);
      targetScene.background = bg;
      targetScene.fog = new THREE.FogExp2(0x0d213d, 0.011);
      lights.keyLight.intensity = 1.25;
      lights.keyLight.color.setHex(0xdbeafe);
      lights.hemiLight.intensity = 0.85;
      lights.storeLights.forEach((l) => (l.intensity = 0.6));
      coveGlowMat.emissive.setHex(0x60a5fa);
      coveGlowMat.emissiveIntensity = 1.2;
    } else if (mode === 'mep-xray') {
      const bg = new THREE.Color(0x161b22);
      targetScene.background = bg;
      targetScene.fog = new THREE.FogExp2(0x161b22, 0.01);
      lights.keyLight.intensity = 1.5;
      lights.keyLight.color.setHex(0xf1f5f9);
      lights.hemiLight.intensity = 0.9;
      lights.storeLights.forEach((l) => (l.intensity = 0.8));
      coveGlowMat.emissive.setHex(0x94a3b8);
      coveGlowMat.emissiveIntensity = 0.6;
    } else if (mode === 'evening') {
      const bg = new THREE.Color(0x1a1816);
      targetScene.background = bg;
      targetScene.fog = new THREE.FogExp2(0x1a1816, 0.014);
      lights.keyLight.intensity = 0.55;
      lights.keyLight.color.setHex(0xffd2a1);
      lights.hemiLight.intensity = 0.38;
      lights.storeLights.forEach((l) => (l.intensity = 3.2));
      coveGlowMat.emissive.setHex(0xffcf8b);
      coveGlowMat.emissiveIntensity = 2.0;
    } else {
      // Photoreal Daylight Galleria
      const bg = new THREE.Color(0xeae5dc);
      targetScene.background = bg;
      targetScene.fog = new THREE.FogExp2(0xeae5dc, 0.0085);
      lights.keyLight.intensity = 1.85;
      lights.keyLight.color.setHex(0xfff1dc);
      lights.hemiLight.intensity = 0.95;
      lights.storeLights.forEach((l) => (l.intensity = 1.4));
      coveGlowMat.emissive.setHex(0xffe4be);
      coveGlowMat.emissiveIntensity = 1.1;
    }
  };

  const lights: GalleriaLights = { keyLight, hemiLight, fillLight, storeLights };
  applyRenderMode('photoreal', scene, lights);

  const dispose = () => {
    storeDynamicDisposables.forEach((d) => d.dispose());
    disposables.forEach((d) => d.dispose());
  };

  return {
    handles: {
      root,
      interactables,
      targetsByMesh,
      storeAnchors,
      avatarGroup,
      avatarRingMesh,
      avatarAnchor,
      mallArchSignMaterial,
      mepOverlayGroup,
      blueprintLinesGroup,
      architecturalMeshes,
      applyRenderMode,
      updateMallSignage,
      rebuildStores,
      dispose,
    },
    lights,
  };
}
