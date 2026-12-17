import * as THREE from 'three';
import { MaterialBank } from './textures';
import {
  AABB,
  CreakZone,
  DifficultySpec,
  DoorObject,
  HidingSpot,
  InteractableTarget,
  StairZone,
} from './types';

export interface NavNode {
  id: string;
  pos: THREE.Vector3;
  neighbors: string[];
  canGrannyPass: boolean;
  doorId?: string;
}

export interface LockVisual {
  id: string;
  group: THREE.Group;
  unlocked: boolean;
}

export interface BuiltWorld {
  colliders: AABB[];
  stairs: StairZone[];
  creakZones: CreakZone[];
  hidingSpots: HidingSpot[];
  doors: Map<string, DoorObject>;
  interactables: InteractableTarget[];
  raycastMeshes: THREE.Object3D[];
  navGraph: Map<string, NavNode>;
  grannySpawnNodes: string[];
  spawnPoints: Record<string, THREE.Vector3>;
  flickerLights: THREE.PointLight[];
  carGroup: THREE.Group;
  carHood: THREE.Group;
  carTrunk: THREE.Group;
  carWheels: THREE.Mesh[];
  garageWallMesh: THREE.Mesh;
  garageWallCollider: AABB;
  saunaLockMesh: THREE.Mesh;
  saunaSteamMesh: THREE.Mesh;
  bookshelfGroup: THREE.Group;
  bookshelfCollider: AABB;
  securityCamGroup: THREE.Group;
  securityCamCone: THREE.Mesh;
  atticSpiderGroup: THREE.Group;
  crowGroup: THREE.Group;
  slendrinaMomGroup: THREE.Group;
  paintingSlots: THREE.Mesh[];
  plankBridgeMesh: THREE.Mesh;
  plankBridgeGapCollider: AABB;
  guillotineBlade: THREE.Mesh;
  wellBucket: THREE.Group;
  carBolts: THREE.Mesh[];
  mainDoorLocks: Map<string, LockVisual>;
  unstableFloorZone: AABB;
  spiderCellarZone: AABB;
  sewerWaterZone: AABB;
  saunaInteriorZone: AABB;
}

export function buildHouseWorld(
  scene: THREE.Scene,
  mats: MaterialBank,
  spec: DifficultySpec,
  extraLocks: boolean,
  day: number,
  onRegisterInteractable: (target: InteractableTarget) => void
): BuiltWorld {
  const colliders: AABB[] = [];
  const stairs: StairZone[] = [];
  const creakZones: CreakZone[] = [];
  const hidingSpots: HidingSpot[] = [];
  const doors = new Map<string, DoorObject>();
  const interactables: InteractableTarget[] = [];
  const raycastMeshes: THREE.Object3D[] = [];
  const navGraph = new Map<string, NavNode>();
  const flickerLights: THREE.PointLight[] = [];
  const mainDoorLocks = new Map<string, LockVisual>();

  const registerInteract = (t: InteractableTarget) => {
    interactables.push(t);
    raycastMeshes.push(t.mesh);
    t.mesh.traverse((c) => {
      c.userData.interactId = t.id;
    });
    onRegisterInteractable(t);
  };

  const addBox = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    solid = true,
    tag?: string
  ): THREE.Mesh => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = w < 6 && h < 5;
    scene.add(mesh);
    if (solid) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        tag,
      });
    }
    return mesh;
  };

  const addNav = (id: string, x: number, y: number, z: number, canGrannyPass = true, doorId?: string) => {
    navGraph.set(id, { id, pos: new THREE.Vector3(x, y, z), neighbors: [], canGrannyPass, doorId });
  };
  const linkNav = (a: string, b: string) => {
    const na = navGraph.get(a);
    const nb = navGraph.get(b);
    if (na && nb) {
      if (!na.neighbors.includes(b)) na.neighbors.push(b);
      if (!nb.neighbors.includes(a)) nb.neighbors.push(a);
    }
  };

  // Helper to build hinged doors (composite frame + panel + handle)
  const addDoor = (
    id: string,
    label: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    width = 1.35,
    height = 2.35,
    lockedBy?: string,
    isGrannyPassableWhenLocked = false,
    mat: THREE.Material = mats.woodDark
  ): DoorObject => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.y = rotY;
    scene.add(pivot);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.1), mat);
    panel.position.set(width / 2, height / 2, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.brass);
    handle.position.set(width - 0.18, 1.05, 0.08);
    pivot.add(handle);

    const handleBack = handle.clone();
    handleBack.position.z = -0.08;
    pivot.add(handleBack);

    const cx = x + Math.cos(rotY) * (width / 2);
    const cz = z - Math.sin(rotY) * (width / 2);
    const halfX = Math.abs(Math.cos(rotY)) * (width / 2) + 0.12;
    const halfZ = Math.abs(Math.sin(rotY)) * (width / 2) + 0.12;
    const colliderBox: AABB = {
      minX: cx - halfX,
      maxX: cx + halfX,
      minY: y,
      maxY: y + height,
      minZ: cz - halfZ,
      maxZ: cz + halfZ,
      tag: `door_${id}`,
    };
    colliders.push(colliderBox);

    const doorObj: DoorObject = {
      id,
      label,
      pivot,
      mesh: panel,
      closedAngle: rotY,
      openAngle: rotY + Math.PI * 0.48,
      currentAngle: rotY,
      isOpen: false,
      lockedBy,
      isGrannyPassableWhenLocked,
      colliderBox,
      axis: 'y',
    };
    doors.set(id, doorObj);
    return doorObj;
  };

  // ============================================================================
  // 1. OUTDOOR GROUND, PERIMETER FENCE & TREES (NO FLOATING RECTANGULAR VOID)
  // ============================================================================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mats.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // Driveway dirt path in front of main door
  const driveway = new THREE.Mesh(new THREE.PlaneGeometry(8, 28), mats.dirt);
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(0, -0.03, -24);
  driveway.receiveShadow = true;
  scene.add(driveway);

  // Perimeter wooden fence around Backyard & Exterior
  addBox(-13, 1.3, 17, 0.35, 2.6, 16, mats.woodPlank, true, 'fence');
  addBox(13, 1.3, 17, 0.35, 2.6, 16, mats.woodPlank, true, 'fence');
  addBox(0, 1.3, 25, 26.4, 2.6, 0.35, mats.woodPlank, true, 'fence');
  // Front yard invisible barrier beyond driveway
  colliders.push({ minX: -16, maxX: 16, minY: -1, maxY: 6, minZ: -20, maxZ: -18, tag: 'front_bound' });
  colliders.push({ minX: -16, maxX: -12.5, minY: -1, maxY: 6, minZ: -18, maxZ: 10, tag: 'side_bound_l' });
  colliders.push({ minX: 12.5, maxX: 16, minY: -1, maxY: 6, minZ: -18, maxZ: 10, tag: 'side_bound_r' });

  // Procedural dead pine trees ring using InstancedMesh (>20 trees)
  const treeCount = 34;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 6.5, 7);
  const crownGeo = new THREE.ConeGeometry(1.9, 5.5, 7);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.woodDark, treeCount);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.grass, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const ang = (i / treeCount) * Math.PI * 2;
    const rad = 22 + (i % 4) * 4.5;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad + 4;
    const s = 0.85 + (i % 5) * 0.1;
    dummy.position.set(tx, 3.2 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 6.5 * s, tz);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst);
  scene.add(crownInst);

  // ============================================================================
  // 2. GROUND FLOOR (1F, Y = 0.0, Ceiling = 3.3)
  // ============================================================================
  // Main 1F floor slabs (leaving trapdoor opening in Living Room at X=-7,Z=-5.5 and Basement stair opening X=3.2..4.8,Z=2..8)
  addBox(-1, -0.1, 0, 22, 0.2, 20, mats.woodFloor, true, '1f_floor');
  // Exterior porch
  addBox(0, -0.06, -11.5, 7, 0.12, 3.2, mats.woodPlank, true, 'porch');

  // Outer Perimeter Walls 1F (Height 3.3, center Y=1.65)
  // Front wall Z=-10 with Main Door opening (X: -0.9..+0.9) and Garage Door opening (X: -8.5..-5.5)
  addBox(-3.2, 1.65, -10, 4.6, 3.3, 0.3, mats.wallpaper);
  addBox(5.45, 1.65, -10, 9.1, 3.3, 0.3, mats.wallpaper);
  addBox(0, 2.85, -10, 1.8, 0.9, 0.3, mats.wallpaper); // above main door
  addBox(-7.75, 1.65, -10, 4.5, 3.3, 0.3, mats.wallpaper); // left front wall

  // Side walls 1F
  addBox(-10, 1.65, 0, 0.3, 3.3, 20, mats.wallpaper);
  addBox(10, 1.65, 0, 0.3, 3.3, 20, mats.wallpaper);

  // Back wall Z=+10 with Backdoor to Backyard at X: 5.7..7.3
  addBox(-2.15, 1.65, 10, 15.7, 3.3, 0.3, mats.wallpaper);
  addBox(8.65, 1.65, 10, 2.7, 3.3, 0.3, mats.wallpaper);
  addBox(6.5, 2.85, 10, 1.6, 0.9, 0.3, mats.wallpaper);

  // Interior walls 1F
  // Foyer <-> Living Room / Dining (X = -3) with doorway at Z = -5..-3.4 & Z = +2..+3.6
  addBox(-3, 1.65, -7.5, 0.25, 3.3, 5.0, mats.wallpaper);
  addBox(-3, 1.65, -0.7, 0.25, 3.3, 5.4, mats.wallpaper);
  addBox(-3, 1.65, 6.8, 0.25, 3.3, 6.4, mats.wallpaper);
  addBox(-3, 2.85, -4.2, 0.25, 0.9, 1.6, mats.wallpaper);
  addBox(-3, 2.85, 2.8, 0.25, 0.9, 1.6, mats.wallpaper);

  // Foyer <-> Study / Kitchen (X = +3) with doorway to Study (Z=-6..-4.4) and Kitchen (Z=-0.8..+0.8)
  addBox(3, 1.65, -8, 0.25, 3.3, 4.0, mats.wallpaper);
  addBox(3, 1.65, -2.6, 0.25, 3.3, 3.6, mats.wallpaper);
  addBox(3, 1.65, 5.4, 0.25, 3.3, 9.2, mats.wallpaper);
  addBox(3, 2.85, -5.2, 0.25, 0.9, 1.6, mats.wallpaper);
  addBox(3, 2.85, 0, 0.25, 0.9, 1.6, mats.wallpaper);

  // Living Room <-> Dining Room divider (Z = -1) with open archway
  addBox(-8.2, 1.65, -1, 3.6, 3.3, 0.25, mats.wallpaper);
  addBox(-4.2, 1.65, -1, 2.4, 3.3, 0.25, mats.wallpaper);

  // Study <-> Kitchen divider (Z = -2) with doorway X = 5.2..6.8
  addBox(4.1, 1.65, -2, 2.2, 3.3, 0.25, mats.wallpaper);
  addBox(8.4, 1.65, -2, 3.2, 3.3, 0.25, mats.wallpaper);

  // Stair Closet under stairs (X: 1.4..3.0, Z: -3.8..-1.8)
  addBox(1.4, 1.65, -2.8, 0.2, 3.3, 2.0, mats.woodDark);
  addBox(2.2, 1.65, -1.8, 1.6, 3.3, 0.2, mats.woodDark);
  addDoor('stair_closet', 'Stair Closet', 1.5, 0, -3.8, 0, 1.3, 2.2, 'remote_lock', false, mats.woodDark);

  // 1F Doors
  addDoor('living_door', 'Living Room Door', -3, 0, -3.5, Math.PI / 2, 1.4, 2.35);
  addDoor('study_door', 'Study Door', 3, 0, -4.5, Math.PI / 2, 1.4, 2.35);
  addDoor('kitchen_door', 'Kitchen Door', 3, 0, 0.7, Math.PI / 2, 1.4, 2.35);
  addDoor('backyard_door', 'Back Door', 5.8, 0, 10, 0, 1.4, 2.35);

  // MAIN EXIT DOOR (X: -0.7..+0.7, Z: -10) + ALL 7 LOCKS VISUALS
  const mainDoor = addDoor('main_door', 'Main Exit Door', -0.7, 0, -10, 0, 1.4, 2.4, 'main_door_locked', false, mats.woodDark);
  // Bell Alarm above Main Door
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, 2.55, -9.8);
  const bellDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.brass);
  bellGroup.add(bellDome);
  scene.add(bellGroup);

  const addMainLockVisual = (id: string, yOff: number, xOff: number, color: number, w = 1.4, h = 0.14) => {
    const g = new THREE.Group();
    g.position.set(xOff, yOff, -9.85);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.08),
      new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5 })
    );
    m.userData.doorId = 'main_door';
    g.add(m);
    scene.add(g);
    mainDoorLocks.set(id, { id, group: g, unlocked: false });
  };
  addMainLockVisual('plank_1', 1.75, 0, 0x6b4d31, 1.5, 0.16);
  addMainLockVisual('plank_2', 0.65, 0, 0x6b4d31, 1.5, 0.16);
  addMainLockVisual('padlock', 1.15, 0.48, 0xc29b45, 0.22, 0.28);
  addMainLockVisual('wire', 2.05, 0, 0x992222, 1.35, 0.06);
  addMainLockVisual('master', 1.05, 0.52, 0xd4af37, 0.18, 0.18);

  const activeExtras = new Set(spec.defaultExtraLocks);
  if (extraLocks) {
    activeExtras.add('numeric');
    activeExtras.add('battery');
    activeExtras.add('switch');
  }
  if (activeExtras.has('numeric')) addMainLockVisual('numeric', 1.4, -0.5, 0x2d3748, 0.24, 0.34);
  if (activeExtras.has('battery')) addMainLockVisual('battery', 0.9, -0.5, 0x225533, 0.24, 0.26);
  if (activeExtras.has('switch')) addMainLockVisual('switch', 1.85, -0.5, 0x884422, 0.2, 0.24);

  // Main Stairs 1F -> 2F (X: 0.4..2.0, Z: -1.5..+4.5, Y: 0 -> 3.5)
  const buildStaircase = (x: number, yBase: number, zStart: number, zEnd: number, width: number, yTop: number, id: string) => {
    const steps = 12;
    const dz = (zEnd - zStart) / steps;
    const dy = (yTop - yBase) / steps;
    for (let i = 0; i < steps; i++) {
      addBox(x, yBase + (i + 0.5) * dy - 0.05, zStart + (i + 0.5) * dz, width, Math.abs(dy) + 0.1, Math.abs(dz) + 0.05, mats.woodDark, false);
    }
    stairs.push({
      id,
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: Math.min(zStart, zEnd),
      maxZ: Math.max(zStart, zEnd),
      yStart: yBase,
      yEnd: yTop,
      axis: 'z',
      dir: zEnd > zStart ? 1 : -1,
    });
  };
  buildStaircase(0.8, 0, -1.0, 5.0, 1.8, 3.5, 'stairs_1f_2f');

  // Basement Stairs (X: 3.8..5.4, Z: 2.0..8.0, Y: 0 -> -3.5)
  buildStaircase(4.6, 0, 2.0, 8.0, 1.5, -3.5, 'stairs_1f_basement');

  // 1F Furniture & Interactive Props
  // Living Room Sofa + Piano + Trapdoor
  addBox(-8.6, 0.45, -7.5, 1.2, 0.9, 3.0, mats.fabricBed);
  const pianoMesh = addBox(-4.3, 0.65, -8.8, 1.8, 1.3, 0.8, mats.woodDark);
  // Spider Cellar Trapdoor in Living Room (-7, 0.04, -5.2)
  const trapdoorPivot = new THREE.Group();
  trapdoorPivot.position.set(-7.8, 0.04, -5.2);
  scene.add(trapdoorPivot);
  const trapdoorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.6), mats.woodPlank);
  trapdoorMesh.position.set(0.8, 0, 0);
  trapdoorPivot.add(trapdoorMesh);
  const trapDoorObj: DoorObject = {
    id: 'spider_trapdoor',
    label: 'Spider Cellar Trapdoor',
    pivot: trapdoorPivot,
    mesh: trapdoorMesh,
    closedAngle: 0,
    openAngle: -Math.PI * 0.46,
    currentAngle: 0,
    isOpen: false,
    lockedBy: 'spider_key',
    axis: 'x',
  };
  doors.set('spider_trapdoor', trapDoorObj);

  // Living room ramp/ladder down to Spider Cellar (-7, Y=0 -> -6.8)
  buildStaircase(-7.0, 0, -4.4, -8.8, 1.3, -6.8, 'ladder_spider_cellar');

  // Dining Room Table & Showcase
  addBox(-6.5, 0.45, 2.5, 2.2, 0.9, 1.3, mats.woodDark);
  addBox(-9.2, 1.0, 2.5, 0.9, 2.0, 1.8, mats.woodDark);

  // Study Desk + Grandfather Clock
  addBox(6.8, 0.45, -7.8, 2.2, 0.9, 1.1, mats.woodDark);
  addBox(9.3, 1.3, -8.8, 0.7, 2.6, 0.7, mats.woodDark);

  // Kitchen Counters, Cupboards & High Shelf (for shoot-down Screwdriver)
  addBox(8.9, 0.5, 2.0, 1.1, 1.0, 6.0, mats.woodPlank);
  addBox(4.8, 2.35, -1.75, 1.2, 0.14, 0.7, mats.woodDark); // High Shelf

  // ============================================================================
  // 3. UPPER FLOOR (2F, Y = 3.5, Ceiling = 6.7)
  // ============================================================================
  // 2F Floor (with opening for main stair at X: -0.2..1.8, Z: -1..5.2)
  addBox(-6.5, 3.4, 0, 7.0, 0.2, 20, mats.woodFloor); // West rooms (Start, Bath, Bed1)
  addBox(6.5, 3.4, 0, 7.0, 0.2, 20, mats.woodFloor); // East rooms (Bed2, Secret)
  addBox(0, 3.4, -5.5, 6.0, 0.2, 9.0, mats.woodFloor); // North Hallway
  addBox(0, 3.4, 7.6, 6.0, 0.2, 4.8, mats.woodFloor); // South Hallway
  addBox(-1.6, 3.4, 2.1, 2.8, 0.2, 6.2, mats.woodFloor); // West edge of Hallway

  // 2F Outer Walls (Y = 3.5..6.8, center 5.15)
  addBox(0, 5.15, -10, 20, 3.3, 0.3, mats.wallpaper);
  addBox(0, 5.15, 10, 20, 3.3, 0.3, mats.wallpaper);
  addBox(-10, 5.15, 0, 0.3, 3.3, 20, mats.wallpaper);
  addBox(10, 5.15, 0, 0.3, 3.3, 20, mats.wallpaper);

  // 2F Interior Walls
  // West hallway wall X = -3 (doors at Z=-6, Z=+1, Z=+6.5)
  addBox(-3, 5.15, -8.4, 0.25, 3.3, 3.2, mats.wallpaper);
  addBox(-3, 5.15, -2.5, 0.25, 3.3, 5.4, mats.wallpaper);
  addBox(-3, 5.15, 3.8, 0.25, 3.3, 4.0, mats.wallpaper);
  addBox(-3, 5.15, 8.6, 0.25, 3.3, 2.8, mats.wallpaper);

  // East hallway wall X = +3 (door to Bed2 at Z=-5)
  addBox(3, 5.15, -7.8, 0.25, 3.3, 4.4, mats.wallpaper);
  addBox(3, 5.15, 3.0, 0.25, 3.3, 14.0, mats.wallpaper);

  // Starting Bedroom <-> Bathroom (Z = -2) & Bathroom <-> Bed1 (Z = +4)
  addBox(-6.5, 5.15, -2, 7.0, 3.3, 0.25, mats.wallpaper);
  addBox(-6.5, 5.15, 4, 7.0, 3.3, 0.25, mats.wallpaper);

  // Bedroom 2 <-> Bookshelf Secret Room (Z = +2) with sliding bookshelf gap X=5.5..7.5
  addBox(4.25, 5.15, 2, 2.5, 3.3, 0.25, mats.wallpaper);
  addBox(8.75, 5.15, 2, 2.5, 3.3, 0.25, mats.wallpaper);

  // Sliding Bookshelf + Collider
  const bookshelfGroup = new THREE.Group();
  bookshelfGroup.position.set(6.5, 3.5, 2);
  scene.add(bookshelfGroup);
  const shelfMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.8, 0.45), mats.woodDark);
  shelfMesh.position.y = 1.4;
  bookshelfGroup.add(shelfMesh);
  const bookshelfCollider: AABB = { minX: 5.5, maxX: 7.5, minY: 3.5, maxY: 6.7, minZ: 1.75, maxZ: 2.25, tag: 'bookshelf' };
  colliders.push(bookshelfCollider);

  // Bookshelf Lever in Bed2
  const leverMesh = addBox(4.0, 4.8, 1.85, 0.2, 0.45, 0.15, mats.brass);
  // Lectern in Secret Bookshelf Room + Slendrina's Mom silhouette
  const lecternMesh = addBox(6.5, 4.1, 6.0, 0.8, 1.2, 0.6, mats.woodDark);
  const slendrinaMomGroup = new THREE.Group();
  slendrinaMomGroup.position.set(6.5, 3.5, 8.2);
  const smBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 1.6, 8), mats.grannyDress);
  smBody.position.y = 0.8;
  const smHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mats.grannySkin);
  smHead.position.y = 1.75;
  slendrinaMomGroup.add(smBody, smHead);
  scene.add(slendrinaMomGroup);

  // 2F Doors
  addDoor('start_door', 'Bedroom Door', -3, 3.5, -5.2, Math.PI / 2, 1.4, 2.35);
  addDoor('bath_door', 'Bathroom Door', -3, 3.5, 1.7, Math.PI / 2, 1.4, 2.35);
  addDoor('bed1_door', 'Bedroom 1 Door', -3, 3.5, 7.2, Math.PI / 2, 1.4, 2.35);
  addDoor('bed2_door', 'Bedroom 2 Door', 3, 3.5, -5.5, Math.PI / 2, 1.4, 2.35);

  // 2F Starting Bedroom Bed (under-bed hiding spot!) + blood sheet on Day 4+
  const startBedFrame = addBox(-7.8, 3.9, -7.2, 2.4, 0.3, 1.6, mats.woodDark, true, 'start_bed');
  const startBedMattress = addBox(-7.8, 4.15, -7.2, 2.3, 0.22, 1.5, mats.fabricBed, false);
  if (day >= 4) {
    const blood = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), mats.bloodSpot);
    blood.rotation.x = -Math.PI / 2;
    blood.position.set(-7.8, 4.28, -7.2);
    scene.add(blood);
  }
  hidingSpots.push({
    id: 'hide_start_bed',
    label: 'Hide under Bed',
    type: 'bed',
    hidePos: new THREE.Vector3(-7.8, 3.65, -7.2),
    hideYaw: Math.PI / 2,
    exitPos: new THREE.Vector3(-5.8, 3.5, -7.2),
    mesh: startBedMattress,
  });

  // Bedroom 1 Bed + Wardrobe (2 hiding spots)
  const bed1Mattress = addBox(-7.5, 4.15, 7.5, 2.3, 0.22, 1.5, mats.fabricBed, false);
  addBox(-7.5, 3.9, 7.5, 2.4, 0.3, 1.6, mats.woodDark);
  hidingSpots.push({
    id: 'hide_bed1',
    label: 'Hide under Bed',
    type: 'bed',
    hidePos: new THREE.Vector3(-7.5, 3.65, 7.5),
    hideYaw: 0,
    exitPos: new THREE.Vector3(-5.5, 3.5, 7.5),
    mesh: bed1Mattress,
  });
  const ward1Mesh = addBox(-9.0, 4.6, 5.2, 1.1, 2.2, 1.3, mats.woodDark);
  hidingSpots.push({
    id: 'hide_wardrobe1',
    label: 'Hide in Wardrobe',
    type: 'wardrobe',
    hidePos: new THREE.Vector3(-8.8, 3.5, 5.2),
    hideYaw: -Math.PI / 2,
    exitPos: new THREE.Vector3(-7.5, 3.5, 5.2),
    mesh: ward1Mesh,
  });

  // Attic Stairs (2F -> Attic: X: 1.4..2.8, Z: -8.5..-2.5, Y: 3.5 -> 7.0)
  buildStaircase(2.1, 3.5, -2.5, -8.5, 1.4, 7.0, 'stairs_2f_attic');

  // ============================================================================
  // 4. ATTIC (Y = 7.0, Ceiling = 9.8)
  // ============================================================================
  addBox(-6, 6.9, 0, 8, 0.2, 18, mats.woodPlank);
  addBox(6, 6.9, 0, 8, 0.2, 18, mats.woodPlank);
  addBox(0, 6.9, -6.5, 4, 0.2, 5, mats.woodPlank);
  addBox(0, 6.9, 3.5, 4, 0.2, 11, mats.woodPlank);

  // Attic walls & roof
  addBox(0, 8.4, -9, 20, 3.0, 0.3, mats.woodPlank);
  addBox(0, 8.4, 9, 20, 3.0, 0.3, mats.woodPlank);
  addBox(-10, 8.4, 0, 0.3, 3.0, 18, mats.woodPlank);
  addBox(10, 8.4, 0, 0.3, 3.0, 18, mats.woodPlank);
  addBox(0, 9.9, 0, 20, 0.2, 18, mats.woodDark);

  // Attic Room Dividers
  addBox(-3, 8.4, -4, 0.25, 3.0, 10, mats.woodPlank); // Nursery west wall (door gap Z: 1..2.5)
  addBox(-3, 8.4, 6.2, 0.25, 3.0, 5.5, mats.woodPlank); // Special Room wall (door gap Z: 2.5..4)
  addBox(3, 8.4, -5.5, 0.25, 3.0, 7, mats.woodPlank); // Jail north
  addBox(3, 8.4, 4.5, 0.25, 3.0, 9, mats.woodPlank); // Jail south

  // Nursery Door + 3 Removable Planks
  addDoor('nursery_door', 'Nursery Door', -3, 7.0, 1.1, Math.PI / 2, 1.4, 2.3, 'nursery_planks', true);
  // Nursery Crib (for Teddy Secret Ending!)
  const cribMesh = addBox(-7.8, 7.5, -5.5, 1.8, 1.0, 1.1, mats.woodPlank);

  // Special Room Door (Special Key) + Pet Spider guarding item!
  addDoor('special_door', 'Special Room Door', -3, 7.0, 2.5, Math.PI / 2, 1.4, 2.3, 'special_key');
  const atticSpiderGroup = new THREE.Group();
  atticSpiderGroup.position.set(-7.5, 7.0, 6.2);
  const spBody = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), mats.spiderChitin);
  spBody.position.y = 0.4;
  atticSpiderGroup.add(spBody);
  for (let i = 0; i < 8; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.9, 6), mats.spiderChitin);
    const side = i < 4 ? 1 : -1;
    leg.position.set(side * 0.45, 0.35, ((i % 4) - 1.5) * 0.25);
    leg.rotation.z = side * 0.9;
    atticSpiderGroup.add(leg);
  }
  scene.add(atticSpiderGroup);

  // Jail Door + Security Camera + Ventilator
  addDoor('jail_door', 'Jail Cell Door', 3, 7.0, -1.8, Math.PI / 2, 1.4, 2.3, undefined, true, mats.rustMetal);
  const securityCamGroup = new THREE.Group();
  securityCamGroup.position.set(8.5, 9.2, 1.5);
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.5), mats.cleanMetal);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 8), mats.spiderEye);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = -0.3;
  securityCamGroup.add(camBody, camLens);
  const securityCamCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 3.8, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xaa2222, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
  );
  securityCamCone.rotation.x = Math.PI / 2;
  securityCamCone.position.set(0, -0.5, -2.0);
  securityCamGroup.add(securityCamCone);
  scene.add(securityCamGroup);

  const jailVentMesh = addBox(8.8, 7.6, 5.5, 0.5, 0.7, 0.7, mats.rustMetal);

  // ============================================================================
  // 5. BACKYARD (Y = 0.0, Z = +10 to +24)
  // ============================================================================
  // Well (Composite 5-part model)
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-6, 0, 16);
  const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 1.0, 12), mats.brick);
  wellRing.position.y = 0.5;
  const wellPostL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), mats.woodDark);
  wellPostL.position.set(-0.95, 1.1, 0);
  const wellPostR = wellPostL.clone();
  wellPostR.position.x = 0.95;
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.9, 4), mats.woodPlank);
  wellRoof.position.y = 2.6;
  wellRoof.rotation.y = Math.PI / 4;
  wellGroup.add(wellRing, wellPostL, wellPostR, wellRoof);
  scene.add(wellGroup);
  colliders.push({ minX: -7.1, maxX: -4.9, minY: 0, maxY: 2.5, minZ: 14.9, maxZ: 17.1, tag: 'well' });

  const wellBucket = new THREE.Group();
  wellBucket.position.set(-6, 0.3, 16);
  const bucketCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.35, 10), mats.woodDark);
  wellBucket.add(bucketCyl);
  scene.add(wellBucket);

  // Playhouse
  addBox(6.5, 1.3, 15.0, 4.0, 2.6, 0.2, mats.woodPlank); // back/front
  addBox(4.5, 1.3, 17.0, 0.2, 2.6, 4.0, mats.woodPlank);
  addBox(8.5, 1.3, 17.0, 0.2, 2.6, 4.0, mats.woodPlank);
  addBox(6.5, 2.7, 17.0, 4.4, 0.25, 4.4, mats.woodDark);
  addDoor('playhouse_door', 'Playhouse Door', 5.8, 0, 19.0, 0, 1.3, 2.1, 'playhouse_key');
  const cogwheelSafeMesh = addBox(7.7, 0.7, 16.5, 0.75, 1.4, 0.75, mats.rustMetal);

  // Shed + Guillotine
  addBox(-1, 1.3, 22.5, 4.4, 2.6, 0.2, mats.woodDark);
  addBox(-3.2, 1.3, 20.5, 0.2, 2.6, 4.0, mats.woodDark);
  addBox(1.2, 1.3, 20.5, 0.2, 2.6, 4.0, mats.woodDark);
  addBox(-1, 2.7, 20.5, 4.6, 0.2, 4.2, mats.woodPlank);
  // Guillotine composite
  const guilFrameL = addBox(-2.2, 1.0, 21.3, 0.14, 2.0, 0.14, mats.woodDark);
  addBox(-1.4, 1.0, 21.3, 0.14, 2.0, 0.14, mats.woodDark);
  addBox(-1.8, 0.4, 21.3, 0.9, 0.8, 0.6, mats.woodPlank);
  const guillotineBlade = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.06), mats.cleanMetal);
  guillotineBlade.position.set(-1.8, 1.65, 21.3);
  scene.add(guillotineBlade);

  // Backyard Switch Panel
  const backyardSwitchMesh = addBox(10.2, 1.3, 12.2, 0.2, 0.7, 0.6, mats.rustMetal);

  // ============================================================================
  // 6. BASEMENT & GARAGE (Y = -3.5, Ceiling = -0.3)
  // ============================================================================
  addBox(0, -3.6, 0, 22, 0.2, 20, mats.concrete);
  addBox(0, -1.9, 10, 22, 3.4, 0.3, mats.basementWall);
  addBox(-11, -1.9, 0, 0.3, 3.4, 20, mats.basementWall);
  addBox(10, -1.9, 0, 0.3, 3.4, 20, mats.basementWall);

  // Garage Exit Wall (-10 Z) with Brick Breakable Wall + Garage Door
  addBox(-2, -1.9, -10, 7.6, 3.4, 0.3, mats.basementWall);
  addBox(6, -1.9, -10, 8.0, 3.4, 0.3, mats.basementWall);
  addBox(-10, -1.9, -10, 2.0, 3.4, 0.3, mats.basementWall);
  const garageWallMesh = addBox(-7, -1.9, -10.2, 3.0, 3.4, 0.35, mats.brick, false);
  const garageWallCollider: AABB = { minX: -8.6, maxX: -5.4, minY: -3.5, maxY: -0.1, minZ: -10.5, maxZ: -9.8, tag: 'garage_wall' };
  colliders.push(garageWallCollider);

  // Garage Door (Padlock Key)
  addDoor('garage_door', 'Garage Door', -8.4, -3.5, -9.8, 0, 2.8, 2.6, 'garage_padlock', false, mats.rustMetal);

  // Basement Divider Walls
  addBox(-3, -1.9, 2.5, 0.25, 3.4, 15, mats.basementWall); // Garage <-> Basement (gap Z: -8..-5)
  addBox(5, -1.9, -2.5, 0.25, 3.4, 10, mats.basementWall); // Dirt room & Sauna divider
  addBox(7.5, -1.9, 3.5, 5.0, 3.4, 0.25, mats.basementWall); // Dirt room <-> Sauna

  // Sauna Door + External Lock Bar + Steam Effect
  addDoor('sauna_door', 'Sauna Door', 5, -3.5, 6.2, Math.PI / 2, 1.4, 2.3);
  const saunaLockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.5), mats.woodPlank);
  saunaLockMesh.position.set(4.85, -2.3, 6.9);
  saunaLockMesh.visible = false;
  scene.add(saunaLockMesh);
  const saunaSteamMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.8, 5.5),
    new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.0, depthWrite: false })
  );
  saunaSteamMesh.position.set(7.5, -2.1, 6.5);
  scene.add(saunaSteamMesh);

  // Dirt Room Safe + Circuit Breaker + Painting Frame
  const basementSafeMesh = addBox(8.8, -2.75, -6.5, 0.85, 1.5, 0.85, mats.rustMetal);
  const circuitBreakerMesh = addBox(-2.7, -2.1, 5.5, 0.2, 0.8, 0.6, mats.rustMetal);
  // Painting Frame (4 puzzle slots)
  addBox(2.0, -2.0, 9.8, 1.4, 1.4, 0.1, mats.woodDark);
  const paintingSlots: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const px = 2.0 + (i % 2 === 0 ? -0.3 : 0.3);
    const py = -2.0 + (i < 2 ? 0.3 : -0.3);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x8a5a3a, visible: false })
    );
    slot.position.set(px, py, 9.73);
    scene.add(slot);
    paintingSlots.push(slot);
  }

  // ============================================================================
  // 7. COMPOSITE 8-PART CAR + SHOTGUN WORKBENCH IN GARAGE
  // ============================================================================
  const carGroup = new THREE.Group();
  carGroup.position.set(-7.0, -3.5, -2.5);
  scene.add(carGroup);
  const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 4.4), mats.carPaint);
  carBody.position.y = 0.65;
  const carCabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 2.1), mats.carPaint);
  carCabin.position.set(0, 1.38, 0.2);
  const carGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 2.14), mats.glass);
  carGlass.position.set(0, 1.38, 0.2);
  carGroup.add(carBody, carCabin, carGlass);

  const carWheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 });
  [
    [-1.08, 0.38, -1.35],
    [1.08, 0.38, -1.35],
    [-1.08, 0.38, 1.35],
    [1.08, 0.38, 1.35],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    carGroup.add(w);
    carWheels.push(w);
  });

  const carHood = new THREE.Group();
  carHood.position.set(0, 1.05, -0.9);
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.3), mats.carPaint);
  hoodMesh.position.z = -0.65;
  carHood.add(hoodMesh);
  carGroup.add(carHood);

  const carTrunk = new THREE.Group();
  carTrunk.position.set(0, 1.05, 1.3);
  const trunkMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.95), mats.carPaint);
  trunkMesh.position.z = 0.45;
  carTrunk.add(trunkMesh);
  carGroup.add(carTrunk);

  // 6 Engine Bolts for Wrench
  const carBolts: THREE.Mesh[] = [];
  for (let b = 0; b < 6; b++) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 6), mats.cleanMetal);
    bolt.position.set((b % 2 === 0 ? -0.35 : 0.35), 0.95, -1.25 - Math.floor(b / 2) * 0.28);
    carGroup.add(bolt);
    carBolts.push(bolt);
  }

  // Shotgun Workbench
  const workbenchMesh = addBox(-9.8, -3.0, 4.5, 1.1, 1.0, 2.2, mats.woodPlank);

  // ============================================================================
  // 8. SECRET AREA (Y = +1.75) + UNSTABLE FLOORING + ABANDONED HOUSE & SEWER (Y = -4.5)
  // ============================================================================
  // Secret Area Top Floor (reachable from Bed1 ramp)
  addBox(-14.5, 1.65, 2, 7.0, 0.2, 12.0, mats.woodPlank);
  addBox(-18, 3.2, 2, 0.3, 3.2, 12.0, mats.woodDark);
  // Gap in floor (-14.5, 1.65, -2.5) -> Unstable Flooring
  const unstableFloorZone: AABB = { minX: -16.5, maxX: -12.5, minY: 1.5, maxY: 2.3, minZ: -3.2, maxZ: -1.4 };
  const plankBridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 2.4), mats.woodPlank);
  plankBridgeMesh.position.set(-14.5, 1.76, -2.3);
  plankBridgeMesh.visible = false;
  scene.add(plankBridgeMesh);
  const plankBridgeGapCollider: AABB = { minX: -16.5, maxX: -12.5, minY: 1.4, maxY: 1.7, minZ: -3.2, maxZ: -1.4 };

  // Ramp from Bed1 (Y=3.5) to Secret Area (Y=1.75)
  buildStaircase(-11.5, 3.5, 6.5, 3.5, 1.4, 1.75, 'stairs_bed1_secret');
  // Ramp from Secret Area (Y=1.75) down to Abandoned House & Sewer (Y=-4.5)
  buildStaircase(-16.0, 1.75, -4.0, -11.0, 1.4, -4.5, 'stairs_secret_sewer');
  // Tunnel Basement <-> Secret Area (blocked on Extreme!)
  if (!spec.extremeBlockedTunnel) {
    buildStaircase(-11.5, -3.5, 6.5, 3.5, 1.4, 1.75, 'tunnel_basement_secret');
  } else {
    addBox(-10.5, -2.4, 6.5, 0.3, 2.2, 1.6, mats.woodPlank, true, 'extreme_block');
  }

  // Abandoned House & Sewer Floor (Y = -4.5)
  addBox(-15.5, -4.6, -12, 8.0, 0.2, 14.0, mats.concrete);
  addBox(-19.5, -3.0, -12, 0.3, 3.2, 14.0, mats.basementWall);
  addBox(-11.5, -3.0, -12, 0.3, 3.2, 14.0, mats.basementWall);
  // Water puddle in Sewer
  const sewerWater = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 8.0), mats.water);
  sewerWater.rotation.x = -Math.PI / 2;
  sewerWater.position.set(-15.5, -4.46, -14.5);
  scene.add(sewerWater);
  const sewerWaterZone: AABB = { minX: -19.2, maxX: -11.8, minY: -4.6, maxY: -3.5, minZ: -18.5, maxZ: -10.5 };

  // Crow Cage in Abandoned House
  const crowCageGroup = new THREE.Group();
  crowCageGroup.position.set(-13.2, -3.5, -8.5);
  const cageBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), mats.rustMetal);
  cageBox.material = new THREE.MeshStandardMaterial({ color: 0x3a322a, wireframe: true });
  crowCageGroup.add(cageBox);
  scene.add(crowCageGroup);
  const crowGroup = new THREE.Group();
  crowGroup.position.set(-13.2, -3.7, -8.5);
  const crowBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.spiderChitin);
  const crowBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), mats.brass);
  crowBeak.rotation.x = Math.PI / 2;
  crowBeak.position.z = 0.2;
  crowGroup.add(crowBody, crowBeak);
  scene.add(crowGroup);

  // ============================================================================
  // 9. SPIDER CELLAR (Y = -6.8, v1.8)
  // ============================================================================
  addBox(-7.0, -6.9, -4.0, 14.0, 0.2, 16.0, mats.dirt);
  addBox(-14.0, -5.3, -4.0, 0.3, 3.2, 16.0, mats.basementWall);
  addBox(0.0, -5.3, -4.0, 0.3, 3.2, 16.0, mats.basementWall);
  addBox(-7.0, -5.3, -12.0, 14.0, 3.2, 0.3, mats.basementWall);
  addBox(-7.0, -5.3, 4.0, 14.0, 3.2, 0.3, mats.basementWall);
  // Central maze pillar in Spider Cellar
  addBox(-7.0, -5.3, -3.5, 4.5, 3.2, 4.5, mats.basementWall);

  const spiderCellarZone: AABB = { minX: -14.2, maxX: 0.2, minY: -7.2, maxY: -3.7, minZ: -12.2, maxZ: 4.2 };

  // 4 Spider Cellar Cupboards (Hiding spots + Wheel Crank locked #3/#4)
  for (let c = 0; c < 4; c++) {
    const cx = -13.1;
    const cz = -9.0 + c * 3.2;
    addBox(cx, -5.7, cz, 0.9, 2.2, 1.3, mats.woodDark);
    const d = addDoor(`cellar_cb_${c + 1}`, `Cellar Cupboard #${c + 1}`, cx + 0.5, -6.8, cz - 0.6, Math.PI / 2, 1.2, 2.1, c >= 2 ? 'wheel_crank' : undefined);
    hidingSpots.push({
      id: `hide_cellar_cb_${c + 1}`,
      label: `Hide in Cupboard #${c + 1}`,
      type: 'cupboard',
      hidePos: new THREE.Vector3(cx + 0.1, -6.8, cz),
      hideYaw: Math.PI / 2,
      exitPos: new THREE.Vector3(cx + 1.4, -6.8, cz),
      requiresClosedDoor: true,
      doorRefId: d.id,
      mesh: d.mesh,
      isSpiderCellar: true,
    });
  }

  // Wheel Crank Stub
  const wheelCrankStub = addBox(-10.5, -5.6, 3.6, 0.3, 0.3, 0.3, mats.rustMetal);

  // Pipe Room Escape Pipe (at X = -1.2, Z = -10.5)
  const escapePipeGroup = new THREE.Group();
  escapePipeGroup.position.set(-1.3, -5.7, -10.8);
  const pipeCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.4, 14), mats.rustMetal);
  pipeCyl.rotation.x = Math.PI / 2;
  escapePipeGroup.add(pipeCyl);
  scene.add(escapePipeGroup);

  // Numbered Chest #1 & #2 in Spider Cellar
  const chest1 = addBox(-2.2, -6.4, 2.5, 0.9, 0.8, 0.7, mats.woodDark);
  const chest2 = addBox(-4.2, -6.4, 2.5, 0.9, 0.8, 0.7, mats.woodDark);

  // Screwdriver Safe in Pipe Room
  const pipeSafe = addBox(-1.2, -6.1, -6.0, 0.8, 1.4, 0.8, mats.rustMetal);

  // ============================================================================
  // 10. CREAKING FLOORS & LIGHTING
  // ============================================================================
  if (spec.creakingFloors) {
    creakZones.push(
      { id: 'creak_foyer', minX: -1.8, maxX: 1.8, minZ: -7.5, maxZ: -5.5, y: 0 },
      { id: 'creak_bed1', minX: -6.0, maxX: -3.5, minZ: 4.5, maxZ: 7.0, y: 3.5 },
      { id: 'creak_basement', minX: -1.0, maxX: 2.5, minZ: -1.5, maxZ: 1.5, y: -3.5 }
    );
  }

  // Interior dim flickering bulbs (kept light count modest for mobile 60FPS!)
  const bulbPositions: [number, number, number][] = [
    [0, 3.0, -5],
    [-6.5, 6.4, -6],
    [6.5, 6.4, -5],
    [-6.5, -0.6, -3],
    [2.0, -0.6, 2],
    [-7.0, -4.1, -4],
    [0, 9.5, -3],
    [-1.0, 2.5, 16],
  ];
  bulbPositions.forEach(([lx, ly, lz]) => {
    const p = new THREE.PointLight(0xffdca8, 1.35, 12.5, 1.8);
    p.position.set(lx, ly, lz);
    scene.add(p);
    flickerLights.push(p);
  });

  // ============================================================================
  // 11. AI WAYPOINT NAVIGATION GRAPH (Connected across all floors!)
  // ============================================================================
  addNav('foyer_center', 0, 0, -5);
  addNav('foyer_door', 0, 0, -8.5);
  addNav('living_entry', -3, 0, -4.2, true, 'living_door');
  addNav('living_center', -6.5, 0, -5.5);
  addNav('dining_center', -6.5, 0, 2.5);
  addNav('study_entry', 3, 0, -5.2, true, 'study_door');
  addNav('study_center', 6.5, 0, -6);
  addNav('kitchen_entry', 3, 0, 0, true, 'kitchen_door');
  addNav('kitchen_center', 6.5, 0, 4);
  addNav('backyard_door_node', 6.5, 0, 10, true, 'backyard_door');
  addNav('backyard_center', 0, 0, 16);
  addNav('stairs_1f_bot', 0.8, 0, -1.2);
  addNav('stairs_1f_top', 0.8, 3.5, 5.2);
  addNav('hall_2f_center', -0.5, 3.5, -3.5);
  addNav('start_bed_door', -3, 3.5, -5.2, true, 'start_door');
  addNav('start_bed_center', -6, 3.5, -6);
  addNav('bath_door_node', -3, 3.5, 1.7, true, 'bath_door');
  addNav('bed1_door_node', -3, 3.5, 7.2, true, 'bed1_door');
  addNav('bed1_center', -6, 3.5, 6);
  addNav('bed2_door_node', 3, 3.5, -5.5, true, 'bed2_door');
  addNav('bed2_center', 6, 3.5, -4);
  addNav('stairs_2f_bot', 2.1, 3.5, -2.5);
  addNav('attic_top', 2.1, 7.0, -8.2);
  addNav('attic_center', 0, 7.0, -2);
  addNav('nursery_door_node', -3, 7.0, 1.1, true, 'nursery_door');
  addNav('nursery_center', -6, 7.0, -3);
  addNav('jail_door_node', 3, 7.0, -1.8, true, 'jail_door');
  addNav('jail_center', 6, 7.0, 1);
  addNav('stairs_base_top', 4.6, 0, 1.8);
  addNav('stairs_base_bot', 4.6, -3.5, 8.2);
  addNav('basement_center', 1.5, -3.5, 2.0);
  addNav('sauna_door_node', 5, -3.5, 6.2, true, 'sauna_door');
  addNav('sauna_inside', 7.5, -3.5, 6.5);
  addNav('garage_entry', -3, -3.5, -6.5);
  addNav('garage_center', -7, -3.5, 2.0);
  addNav('secret_mid', -11.5, 1.75, 3.5, true);

  // Links
  const edges: [string, string][] = [
    ['foyer_center', 'foyer_door'],
    ['foyer_center', 'living_entry'],
    ['living_entry', 'living_center'],
    ['living_center', 'dining_center'],
    ['foyer_center', 'study_entry'],
    ['study_entry', 'study_center'],
    ['foyer_center', 'kitchen_entry'],
    ['kitchen_entry', 'kitchen_center'],
    ['kitchen_center', 'backyard_door_node'],
    ['backyard_door_node', 'backyard_center'],
    ['foyer_center', 'stairs_1f_bot'],
    ['stairs_1f_bot', 'stairs_1f_top'],
    ['stairs_1f_top', 'hall_2f_center'],
    ['hall_2f_center', 'start_bed_door'],
    ['start_bed_door', 'start_bed_center'],
    ['hall_2f_center', 'bath_door_node'],
    ['hall_2f_center', 'bed1_door_node'],
    ['bed1_door_node', 'bed1_center'],
    ['hall_2f_center', 'bed2_door_node'],
    ['bed2_door_node', 'bed2_center'],
    ['hall_2f_center', 'stairs_2f_bot'],
    ['stairs_2f_bot', 'attic_top'],
    ['attic_top', 'attic_center'],
    ['attic_center', 'nursery_door_node'],
    ['nursery_door_node', 'nursery_center'],
    ['attic_center', 'jail_door_node'],
    ['jail_door_node', 'jail_center'],
    ['kitchen_center', 'stairs_base_top'],
    ['stairs_base_top', 'stairs_base_bot'],
    ['stairs_base_bot', 'basement_center'],
    ['basement_center', 'sauna_door_node'],
    ['sauna_door_node', 'sauna_inside'],
    ['basement_center', 'garage_entry'],
    ['garage_entry', 'garage_center'],
    ['bed1_center', 'secret_mid'],
  ];
  edges.forEach(([a, b]) => linkNav(a, b));
  if (!spec.extremeBlockedTunnel) {
    linkNav('garage_center', 'secret_mid');
  }

  // Register static structural interactables
  const registerMesh = (id: string, mesh: THREE.Object3D, promptFn: () => string | null, onClick: () => void, range = 2.7) => {
    registerInteract({ id, mesh, getPrompt: promptFn, onInteract: onClick, range });
  };
  // Store references on userData so itemSystem can bind full logic cleanly
  pianoMesh.userData.specialTag = 'piano';
  leverMesh.userData.specialTag = 'bookshelf_lever';
  lecternMesh.userData.specialTag = 'lectern';
  cribMesh.userData.specialTag = 'crib';
  jailVentMesh.userData.specialTag = 'jail_vent';
  wellRing.userData.specialTag = 'well';
  cogwheelSafeMesh.userData.specialTag = 'cogwheel_safe';
  guilFrameL.userData.specialTag = 'guillotine';
  backyardSwitchMesh.userData.specialTag = 'backyard_switch';
  basementSafeMesh.userData.specialTag = 'basement_safe';
  circuitBreakerMesh.userData.specialTag = 'circuit_breaker';
  workbenchMesh.userData.specialTag = 'shotgun_workbench';
  carBody.userData.specialTag = 'car_body';
  carHood.userData.specialTag = 'car_hood';
  carTrunk.userData.specialTag = 'car_trunk';
  escapePipeGroup.userData.specialTag = 'escape_pipe';
  wheelCrankStub.userData.specialTag = 'wheel_crank_stub';
  chest1.userData.specialTag = 'chest_1';
  chest2.userData.specialTag = 'chest_2';
  pipeSafe.userData.specialTag = 'pipe_safe';
  crowCageGroup.userData.specialTag = 'crow_cage';
  atticSpiderGroup.userData.specialTag = 'attic_spider';
  securityCamGroup.userData.specialTag = 'security_cam';
  plankBridgeMesh.userData.specialTag = 'plank_bridge_zone';

  // Suppress unused variable warnings cleanly
  void startBedFrame;
  void registerMesh;

  return {
    colliders,
    stairs,
    creakZones,
    hidingSpots,
    doors,
    interactables,
    raycastMeshes,
    navGraph,
    grannySpawnNodes: ['basement_center', 'bed2_center', 'living_center', 'secret_mid'],
    spawnPoints: {
      Backyard_Well: new THREE.Vector3(-6, 0.9, 16),
      Bedroom2_LeftDrawer: new THREE.Vector3(7.5, 4.2, -7.5),
      PipeRoom_ScrewdriverSafe: new THREE.Vector3(-1.2, -6.1, -6.0),
      Car_Trunk: new THREE.Vector3(-7.0, -2.55, -0.6),
      Basement_Safe: new THREE.Vector3(8.8, -2.75, -6.5),
      Jail_Ventilator: new THREE.Vector3(8.6, 7.6, 5.5),
      SpecialRoom_Cabinet: new THREE.Vector3(-7.5, 7.7, 6.2),
      Bedroom1_Wardrobe: new THREE.Vector3(-8.4, 4.2, 5.2),
      Kitchen_Cupboard2: new THREE.Vector3(8.2, 0.7, 2.0),
      SpiderCellar_DrainBars: new THREE.Vector3(-5.0, -6.5, -9.5),
      Nursery_RightDrawer: new THREE.Vector3(-8.0, 7.6, -2.5),
      SpiderCellar_Cupboard4: new THREE.Vector3(-12.5, -6.3, 0.6),
      NumberedChests_Correct: new THREE.Vector3(-2.2, -5.8, 2.5),
      AbandonedKitchen_CrowCage: new THREE.Vector3(-13.2, -3.7, -8.5),
      Kitchen_Cabinet_Shelf2: new THREE.Vector3(8.2, 0.7, 4.2),
      HiddenCloset_TeddyShelf: new THREE.Vector3(-14.5, 2.3, 6.5),
      StairCloset_Floor: new THREE.Vector3(2.2, 0.25, -2.8),
      StairCloset_Shelf: new THREE.Vector3(2.2, 1.15, -2.4),
      CogwheelSafe: new THREE.Vector3(7.7, 0.7, 16.5),
      Playhouse_RoofOrShed: new THREE.Vector3(-0.4, 0.9, 20.5),
      DiningRoom_Showcase: new THREE.Vector3(-8.8, 0.9, 2.5),
      Garage_Shelf: new THREE.Vector3(-9.8, -2.4, 4.5),
      Garage_Barrel: new THREE.Vector3(-9.5, -2.8, -2.0),
      Shed_Table: new THREE.Vector3(-0.2, 0.9, 21.3),
      Study_Desk: new THREE.Vector3(6.8, 1.0, -7.8),
      Bathroom_Sink: new THREE.Vector3(-8.8, 4.3, 1.0),
      Shelf_Above_Kitchen_ShootToDrop: new THREE.Vector3(4.8, 2.55, -1.75),
      Guillotine_Melon: new THREE.Vector3(-1.8, 0.85, 21.3),
      SecretArea_Top_TeddyCloset: new THREE.Vector3(-14.5, 2.45, 7.2),
      LivingRoom_Table: new THREE.Vector3(-6.0, 0.7, -7.5),
      Foyer_Table: new THREE.Vector3(-1.5, 0.7, -3.0),
      Sewer_Cell: new THREE.Vector3(-15.5, -4.1, -16.5),
      Attic_Mannequin: new THREE.Vector3(6.5, 7.7, -5.0),
      Bookshelf_Secret: new THREE.Vector3(6.5, 4.8, 6.0),
      Starting_Bedroom_Drawer: new THREE.Vector3(-8.5, 4.1, -4.5),
    },
    flickerLights,
    carGroup,
    carHood,
    carTrunk,
    carWheels,
    garageWallMesh,
    garageWallCollider,
    saunaLockMesh,
    saunaSteamMesh,
    bookshelfGroup,
    bookshelfCollider,
    securityCamGroup,
    securityCamCone,
    atticSpiderGroup,
    crowGroup,
    slendrinaMomGroup,
    paintingSlots,
    plankBridgeMesh,
    plankBridgeGapCollider,
    guillotineBlade,
    wellBucket,
    carBolts,
    mainDoorLocks,
    unstableFloorZone,
    spiderCellarZone,
    sewerWaterZone,
    saunaInteriorZone: { minX: 5.0, maxX: 10.0, minY: -3.5, maxY: -0.2, minZ: 3.6, maxZ: 9.8 },
  };
}
