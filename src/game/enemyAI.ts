import * as THREE from 'three';
import { MaterialBank } from './textures';
import { BuiltWorld, NavNode } from './mapBuilder';
import { DifficultySpec, NoiseEvent } from './types';
import { SpatialAudioEngine } from './audio';

export type GrannyState =
  | 'PATROL'
  | 'INVESTIGATE_SOUND'
  | 'SEARCH_FAIL'
  | 'CHASE'
  | 'BLINDED'
  | 'KNOCKED_OUT'
  | 'SAUNA_TRAPPED';

export interface BearTrapEntity {
  id: string;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  armed: boolean;
}

export interface SpectralRat {
  mesh: THREE.Group;
  basePos: THREE.Vector3;
  phase: number;
  cooldown: number;
}

const _tmpVec = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

export function createGrannyModel(mats: MaterialBank): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArm: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  head: THREE.Group;
} {
  const group = new THREE.Group();

  // Skirt / Lower Dress
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.95, 10), mats.grannyDress);
  skirt.position.y = 0.55;
  skirt.castShadow = true;
  group.add(skirt);

  // Hunched Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 10), mats.grannyDress);
  torso.position.set(0, 1.25, 0.05);
  torso.rotation.x = 0.22;
  torso.castShadow = true;
  group.add(torso);

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.5, 8);
  const leftLeg = new THREE.Mesh(legGeo, mats.grannySkin);
  leftLeg.position.set(-0.12, 0.25, 0);
  const rightLeg = new THREE.Mesh(legGeo, mats.grannySkin);
  rightLeg.position.set(0.12, 0.25, 0);
  group.add(leftLeg, rightLeg);

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0.16);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), mats.grannySkin);
  skull.scale.set(0.92, 1.08, 0.96);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.grannyHair);
  bun.position.set(0, 0.12, -0.18);
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.grannyHair);
  hairTop.position.y = 0.03;

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbbbbbb, emissiveIntensity: 0.7 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeL.position.set(-0.075, 0.02, 0.18);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat.clone());
  eyeR.position.set(0.075, 0.02, 0.18);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x160808 })
  );
  mouth.position.set(0, -0.09, 0.18);
  head.add(skull, bun, hairTop, eyeL, eyeR, mouth);
  group.add(head);

  // Left Arm
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.58, 8), mats.grannyDress);
  leftArm.position.set(-0.3, 1.24, 0.12);
  leftArm.rotation.x = -0.35;
  group.add(leftArm);

  // Right Arm + Baseball Bat
  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.38, 0.1);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.58, 8), mats.grannyDress);
  armMesh.position.set(0, -0.24, 0.12);
  armMesh.rotation.x = -0.45;
  const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.022, 0.85, 8), mats.woodPlank);
  bat.position.set(0, -0.32, 0.42);
  bat.rotation.x = Math.PI * 0.35;
  const batBlood = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.25, 8), mats.bloodSpot);
  batBlood.position.set(0, -0.18, 0.65);
  batBlood.rotation.x = Math.PI * 0.35;
  rightArm.add(armMesh, bat, batBlood);
  group.add(rightArm);

  return { group, leftLeg, rightLeg, rightArm, eyeL, eyeR, head };
}

export function createSpiderMomModel(mats: MaterialBank): {
  group: THREE.Group;
  legs: THREE.Group[];
} {
  const group = new THREE.Group();

  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), mats.spiderChitin);
  abdomen.scale.set(0.95, 0.8, 1.25);
  abdomen.position.set(0, 0.85, -0.75);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mats.spiderChitin);
  head.position.set(0, 0.72, 0.35);

  // Pale human-like horror face mask on Spider Mom
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mats.grannySkin);
  face.position.set(0, 0.76, 0.58);
  group.add(abdomen, head, face);

  for (let e = 0; e < 6; e++) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), mats.spiderEye);
    eye.position.set((e % 3 - 1) * 0.12, 0.82 + Math.floor(e / 3) * 0.09, 0.84);
    group.add(eye);
  }

  const legs: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const idx = i % 4;
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.42, 0.72, 0.15 - idx * 0.35);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.9, 6), mats.spiderChitin);
    upper.rotation.z = side * -1.0;
    upper.position.set(side * 0.38, 0.25, 0);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, 1.05, 6), mats.spiderChitin);
    lower.rotation.z = side * 0.28;
    lower.position.set(side * 0.82, -0.24, 0);

    legPivot.add(upper, lower);
    group.add(legPivot);
    legs.push(legPivot);
  }

  return { group, legs };
}

export class EnemyAIManager {
  public grannyState: GrannyState = 'PATROL';
  public grannyPos = new THREE.Vector3(1.5, -3.5, 2.0);
  public grannyYaw = 0;
  public stunRemaining = 0;
  public blindRemaining = 0;
  public rageMode = false;
  public searchTimer = 0;
  public patrolCooldown = 0;
  public saunaHeatTimer = 0;

  public spiderMomPos = new THREE.Vector3(-7.0, -6.8, -6.0);
  public spiderMomStun = 0;
  private spiderTargetNode = 0;

  public grannyGroup: THREE.Group;
  private grannyParts: ReturnType<typeof createGrannyModel>;
  public spiderMomGroup: THREE.Group;
  private spiderLegs: THREE.Group[];

  public bearTraps: BearTrapEntity[] = [];
  public spectralRats: SpectralRat[] = [];
  private trapCounter = 0;

  private path: THREE.Vector3[] = [];
  private pathIdx = 0;
  private currentPriority = 0;
  private footstepTimer = 0;
  private voiceCooldown = 0;
  private lastSpawnIndex = -1;
  private walkAnimPhase = 0;
  private witnessedHidingSpotId: string | null = null;
  private spiderMomWaypoints = [
    new THREE.Vector3(-10.5, -6.8, -9.5),
    new THREE.Vector3(-3.0, -6.8, -9.5),
    new THREE.Vector3(-3.0, -6.8, 1.0),
    new THREE.Vector3(-10.5, -6.8, 1.0),
  ];

  constructor(
    private scene: THREE.Scene,
    private mats: MaterialBank,
    private world: BuiltWorld,
    private spec: DifficultySpec,
    private audio: SpatialAudioEngine,
    nightmare: boolean
  ) {
    this.grannyParts = createGrannyModel(mats);
    this.grannyGroup = this.grannyParts.group;
    this.scene.add(this.grannyGroup);

    const sm = createSpiderMomModel(mats);
    this.spiderMomGroup = sm.group;
    this.spiderLegs = sm.legs;
    this.scene.add(this.spiderMomGroup);

    if (spec.id === 'practice') {
      this.grannyGroup.visible = false;
      this.spiderMomGroup.visible = false;
    } else {
      this.respawnGranny();
    }

    if (nightmare) {
      const ratSpots = [
        new THREE.Vector3(0, 0, -4),
        new THREE.Vector3(-6, 3.5, 5),
        new THREE.Vector3(6, 0, 3),
        new THREE.Vector3(1, -3.5, 2),
      ];
      ratSpots.forEach((p, idx) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.spiderChitin);
        body.scale.set(0.8, 0.7, 1.5);
        body.position.y = 0.1;
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), mats.spiderEye);
        eyeL.position.set(-0.04, 0.14, 0.18);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.04;
        g.add(body, eyeL, eyeR);
        g.position.copy(p);
        scene.add(g);
        this.spectralRats.push({ mesh: g, basePos: p.clone(), phase: idx * 1.4, cooldown: 0 });
      });
    }
  }

  public respawnGranny() {
    if (this.spec.id === 'practice') return;
    const spawns = this.world.grannySpawnNodes;
    let idx = Math.floor(Math.random() * spawns.length);
    if (idx === this.lastSpawnIndex) idx = (idx + 1) % spawns.length;
    this.lastSpawnIndex = idx;
    const node = this.world.navGraph.get(spawns[idx]);
    if (node) {
      this.grannyPos.copy(node.pos);
    }
    this.grannyState = 'PATROL';
    this.grannyGroup.visible = true;
    this.grannyGroup.rotation.set(0, 0, 0);
    this.path = [];
    this.currentPriority = 0;
    this.witnessedHidingSpotId = null;
  }

  public setRageMode(enabled: boolean) {
    this.rageMode = enabled;
    const matL = this.grannyParts.eyeL.material as THREE.MeshStandardMaterial;
    const matR = this.grannyParts.eyeR.material as THREE.MeshStandardMaterial;
    if (enabled) {
      matL.color.setHex(0xff2222);
      matL.emissive.setHex(0xff0000);
      matL.emissiveIntensity = 2.2;
      matR.color.setHex(0xff2222);
      matR.emissive.setHex(0xff0000);
      matR.emissiveIntensity = 2.2;
    } else {
      matL.color.setHex(0xffffff);
      matL.emissive.setHex(0xbbbbbb);
      matL.emissiveIntensity = 0.7;
      matR.color.setHex(0xffffff);
      matR.emissive.setHex(0xbbbbbb);
      matR.emissiveIntensity = 0.7;
    }
  }

  public notifySound(ev: NoiseEvent) {
    if (this.spec.id === 'practice') return;
    if (this.grannyState === 'KNOCKED_OUT' || this.grannyState === 'BLINDED' || this.grannyState === 'SAUNA_TRAPPED') return;
    if (this.grannyState === 'CHASE' && ev.priority < 3) return;
    if (ev.priority >= this.currentPriority || this.grannyState === 'PATROL' || this.grannyState === 'SEARCH_FAIL') {
      this.currentPriority = ev.priority;
      this.grannyState = 'INVESTIGATE_SOUND';
      this.setDestination(ev.position);
    }
  }

  public stunGranny(extended: boolean) {
    if (this.spec.id === 'practice') return;
    this.stunRemaining = extended ? this.spec.extendedStunSec : this.spec.basicStunSec;
    this.grannyState = 'KNOCKED_OUT';
    this.path = [];
    this.grannyGroup.rotation.x = -Math.PI / 2;
    this.grannyGroup.position.y = this.grannyPos.y + 0.28;
  }

  public blindGranny(sec = 12) {
    if (this.spec.id === 'practice') return;
    if (this.grannyState === 'KNOCKED_OUT') return;
    this.blindRemaining = sec;
    this.grannyState = 'BLINDED';
    this.path = [];
  }

  public notifyPlayerEnteredHide(spotId: string, playerPos: THREE.Vector3) {
    if (this.spec.id === 'practice' || this.grannyState === 'KNOCKED_OUT' || this.grannyState === 'BLINDED') return;
    if (this.hasLineOfSight(this.grannyPos, playerPos, 13)) {
      this.witnessedHidingSpotId = spotId;
      this.grannyState = 'CHASE';
      this.setDestination(playerPos);
    }
  }

  public clearWitnessedHide() {
    this.witnessedHidingSpotId = null;
  }

  public placeBearTrap(pos: THREE.Vector3) {
    if (this.bearTraps.length >= 5) {
      const old = this.bearTraps.shift();
      if (old) this.scene.remove(old.mesh);
    }
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 0.03, pos.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), this.mats.rustMetal);
    ring.rotation.x = Math.PI / 2;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 8), this.mats.cleanMetal);
    g.add(ring, plate);
    this.scene.add(g);
    this.bearTraps.push({ id: `trap_${this.trapCounter++}`, pos: pos.clone(), mesh: g, armed: true });
  }

  public disarmTrap(trapId: string) {
    const idx = this.bearTraps.findIndex((t) => t.id === trapId);
    if (idx !== -1) {
      this.scene.remove(this.bearTraps[idx].mesh);
      this.bearTraps.splice(idx, 1);
    }
  }

  private findClosestNode(pos: THREE.Vector3): NavNode | null {
    let best: NavNode | null = null;
    let bestDist = Infinity;
    this.world.navGraph.forEach((n) => {
      if (!n.canGrannyPass) return;
      const d = n.pos.distanceToSquared(pos) + Math.abs(n.pos.y - pos.y) * 6;
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    });
    return best;
  }

  private setDestination(target: THREE.Vector3) {
    const start = this.findClosestNode(this.grannyPos);
    const goal = this.findClosestNode(target);
    if (!start || !goal) return;

    // A* search
    const open: string[] = [start.id];
    const cameFrom = new Map<string, string>();
    const gScore = new Map<string, number>([[start.id, 0]]);
    const fScore = new Map<string, number>([[start.id, start.pos.distanceTo(goal.pos)]]);
    const closed = new Set<string>();

    while (open.length > 0) {
      open.sort((a, b) => (fScore.get(a) ?? Infinity) - (fScore.get(b) ?? Infinity));
      const currId = open.shift()!;
      if (currId === goal.id) {
        const pts: THREE.Vector3[] = [];
        let c: string | undefined = currId;
        while (c) {
          const n = this.world.navGraph.get(c);
          if (n) pts.unshift(n.pos.clone());
          c = cameFrom.get(c);
        }
        pts.push(target.clone());
        this.path = pts;
        this.pathIdx = 0;
        return;
      }
      closed.add(currId);
      const currNode = this.world.navGraph.get(currId)!;
      for (const nbId of currNode.neighbors) {
        if (closed.has(nbId)) continue;
        const nbNode = this.world.navGraph.get(nbId);
        if (!nbNode || !nbNode.canGrannyPass) continue;
        const tentative = (gScore.get(currId) ?? Infinity) + currNode.pos.distanceTo(nbNode.pos);
        if (tentative < (gScore.get(nbId) ?? Infinity)) {
          cameFrom.set(nbId, currId);
          gScore.set(nbId, tentative);
          fScore.set(nbId, tentative + nbNode.pos.distanceTo(goal.pos));
          if (!open.includes(nbId)) open.push(nbId);
        }
      }
    }
  }

  private hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3, maxDist: number): boolean {
    if (Math.abs(from.y - to.y) > 2.2) return false;
    const dist = from.distanceTo(to);
    if (dist > maxDist) return false;
    // Simple wall AABB check via stepped sampling (ultra-fast mobile friendly)
    const steps = Math.ceil(dist / 0.45);
    _rayDir.subVectors(to, from);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = from.x + _rayDir.x * t;
      const sy = from.y + 1.2 + _rayDir.y * t;
      const sz = from.z + _rayDir.z * t;
      for (const c of this.world.colliders) {
        if (c.tag?.startsWith('door_')) {
          const d = this.world.doors.get(c.tag.slice(5));
          if (d?.isOpen) continue;
        }
        if (sx >= c.minX && sx <= c.maxX && sy >= c.minY && sy <= c.maxY && sz >= c.minZ && sz <= c.maxZ) {
          return false;
        }
      }
    }
    return true;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    isHiding: boolean,
    currentHideSpotId: string | null,
    onPlayerCaught: (reason: string) => void,
    onGrannyWake: () => void,
    onRatScreech: (pos: THREE.Vector3) => void
  ) {
    // Update Spectral Rats (Nightmare Mode)
    for (const rat of this.spectralRats) {
      rat.phase += dt * 3.5;
      rat.mesh.position.x = rat.basePos.x + Math.sin(rat.phase) * 1.4;
      rat.mesh.position.z = rat.basePos.z + Math.cos(rat.phase * 0.8) * 1.1;
      rat.mesh.rotation.y = Math.atan2(Math.cos(rat.phase), -Math.sin(rat.phase * 0.8));
      if (rat.cooldown > 0) rat.cooldown -= dt;
      if (rat.cooldown <= 0 && !isHiding && rat.mesh.position.distanceTo(playerPos) < 1.15) {
        rat.cooldown = 6;
        onRatScreech(rat.mesh.position.clone());
      }
    }

    if (this.spec.id === 'practice') return;

    // 1. Check Spider Mom inside Spider Cellar
    this.updateSpiderMom(dt, playerPos, isHiding, onPlayerCaught);

    // 2. Check Sauna Trap condition
    const sZone = this.world.saunaInteriorZone;
    const saunaDoor = this.world.doors.get('sauna_door');
    const inSauna =
      this.grannyPos.x >= sZone.minX &&
      this.grannyPos.x <= sZone.maxX &&
      this.grannyPos.y >= sZone.minY - 0.5 &&
      this.grannyPos.y <= sZone.maxY &&
      this.grannyPos.z >= sZone.minZ &&
      this.grannyPos.z <= sZone.maxZ;

    if (
      this.grannyState !== 'KNOCKED_OUT' &&
      inSauna &&
      saunaDoor &&
      !saunaDoor.isOpen &&
      this.world.saunaLockMesh.visible
    ) {
      this.grannyState = 'SAUNA_TRAPPED';
      this.saunaHeatTimer += dt;
      (this.world.saunaSteamMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.45, this.saunaHeatTimer * 0.15);
      if (this.saunaHeatTimer >= 3.5) {
        this.saunaHeatTimer = 0;
        this.stunGranny(false);
        this.world.saunaLockMesh.visible = false;
        (this.world.saunaSteamMesh.material as THREE.MeshBasicMaterial).opacity = 0;
      }
      return;
    }

    // 3. Knocked out timer
    if (this.grannyState === 'KNOCKED_OUT') {
      this.stunRemaining -= dt;
      if (this.stunRemaining <= 0) {
        this.respawnGranny();
        onGrannyWake();
      }
      return;
    }

    // 4. Blinded timer (Pepper Spray)
    if (this.grannyState === 'BLINDED') {
      this.blindRemaining -= dt;
      this.grannyParts.head.rotation.y = Math.sin(performance.now() * 0.01) * 0.5;
      if (this.blindRemaining <= 0) {
        this.grannyState = 'PATROL';
        this.grannyParts.head.rotation.y = 0;
      }
      return;
    }

    if (this.voiceCooldown > 0) this.voiceCooldown -= dt;

    // 5. Vision detection
    const playerInSpiderCellar =
      playerPos.y < -5.2 && playerPos.x >= this.world.spiderCellarZone.minX;
    const canSee =
      !playerInSpiderCellar &&
      (!isHiding || this.witnessedHidingSpotId === currentHideSpotId) &&
      this.hasLineOfSight(this.grannyPos, playerPos, 11.5);

    if (canSee) {
      if (this.grannyState !== 'CHASE') {
        this.grannyState = 'CHASE';
        this.audio.playChaseStinger();
        if (this.voiceCooldown <= 0) {
          this.audio.playGrannyVoice('see_you', this.grannyPos);
          this.voiceCooldown = 5.5;
        }
      }
      this.setDestination(playerPos);
    } else if (this.grannyState === 'CHASE' && this.pathIdx >= this.path.length) {
      this.grannyState = 'SEARCH_FAIL';
      this.searchTimer = 3.0;
    }

    // 6. State behavior
    if (this.grannyState === 'SEARCH_FAIL') {
      this.searchTimer -= dt;
      this.grannyParts.head.rotation.y = Math.sin(this.searchTimer * 3) * 0.6;
      if (this.searchTimer <= 0) {
        this.grannyParts.head.rotation.y = 0;
        if (this.voiceCooldown <= 0) {
          this.audio.playGrannyVoice('where', this.grannyPos);
          this.voiceCooldown = 7;
        }
        this.placeBearTrap(this.grannyPos);
        this.grannyState = 'PATROL';
        this.currentPriority = 0;
      }
      return;
    }

    if (this.grannyState === 'PATROL') {
      this.patrolCooldown -= dt;
      if (this.path.length === 0 || this.pathIdx >= this.path.length || this.patrolCooldown <= 0) {
        this.patrolCooldown = 8;
        if (this.rageMode) {
          // Rage Mode homes in on player's floor/zone!
          this.setDestination(playerPos);
        } else {
          const keys = Array.from(this.world.navGraph.keys());
          const randId = keys[Math.floor(Math.random() * keys.length)];
          const node = this.world.navGraph.get(randId);
          if (node && node.canGrannyPass) this.setDestination(node.pos);
        }
      }
    }

    // 7. Follow A* path
    if (this.path.length > 0 && this.pathIdx < this.path.length) {
      const target = this.path[this.pathIdx];
      _tmpVec.subVectors(target, this.grannyPos);
      const dist = _tmpVec.length();
      if (dist < 0.35) {
        this.pathIdx++;
        if (this.pathIdx >= this.path.length && this.grannyState === 'INVESTIGATE_SOUND') {
          this.grannyState = 'SEARCH_FAIL';
          this.searchTimer = 2.8;
        }
      } else {
        const speedMult = this.rageMode ? 1.12 : 1.0;
        const speed = this.spec.grannySpeed * speedMult;
        _tmpVec.normalize();
        this.grannyPos.addScaledVector(_tmpVec, Math.min(dist, speed * dt));
        this.grannyYaw = Math.atan2(_tmpVec.x, _tmpVec.z);

        // Auto-open doors near Granny (even Nursery locked door!)
        this.world.doors.forEach((d) => {
          if (d.id === 'main_door' || d.id === 'garage_door' || d.id === 'spider_trapdoor') return;
          if (d.id === 'sauna_door' && this.world.saunaLockMesh.visible) return;
          if (!d.isOpen && d.pivot.position.distanceTo(this.grannyPos) < 1.9) {
            if (!d.lockedBy || d.isGrannyPassableWhenLocked) {
              d.isOpen = true;
              this.audio.playDoor(true, d.pivot.position);
            }
          }
        });

        // Animate walking & footsteps
        this.walkAnimPhase += dt * speed * 2.4;
        this.grannyParts.leftLeg.rotation.x = Math.sin(this.walkAnimPhase) * 0.55;
        this.grannyParts.rightLeg.rotation.x = -Math.sin(this.walkAnimPhase) * 0.55;
        this.grannyParts.rightArm.rotation.x = Math.sin(this.walkAnimPhase) * 0.25;

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = Math.max(0.28, 1.8 / speed);
          this.audio.playFootstep(this.grannyPos, true, false);
        }
      }
    }

    // Apply transform
    this.grannyGroup.position.copy(this.grannyPos);
    this.grannyGroup.rotation.set(0, this.grannyYaw, 0);

    // 8. Attack check
    const distToPlayer = this.grannyPos.distanceTo(playerPos);
    if (
      distToPlayer < 1.45 &&
      Math.abs(this.grannyPos.y - playerPos.y) < 1.5 &&
      (!isHiding || this.witnessedHidingSpotId === currentHideSpotId)
    ) {
      this.grannyParts.rightArm.rotation.x = -1.4;
      this.audio.playGrannyVoice('attack', this.grannyPos);
      onPlayerCaught('Granny');
    }
  }

  private updateSpiderMom(
    dt: number,
    playerPos: THREE.Vector3,
    isHiding: boolean,
    onPlayerCaught: (reason: string) => void
  ) {
    if (this.spiderMomStun > 0) {
      this.spiderMomStun -= dt;
      return;
    }

    const pInCellar =
      playerPos.y < -5.0 &&
      playerPos.x >= this.world.spiderCellarZone.minX &&
      playerPos.x <= this.world.spiderCellarZone.maxX;

    let target = this.spiderMomWaypoints[this.spiderTargetNode];
    let speed = this.spec.spiderMomSpeed * 0.72;

    if (pInCellar && !isHiding) {
      if (this.spiderMomPos.distanceTo(playerPos) < 11.0) {
        target = playerPos;
        speed = this.spec.spiderMomSpeed;
      }
    }

    _tmpVec.subVectors(target, this.spiderMomPos);
    _tmpVec.y = 0;
    const dist = _tmpVec.length();
    if (dist < 0.6 && target !== playerPos) {
      this.spiderTargetNode = (this.spiderTargetNode + 1) % this.spiderMomWaypoints.length;
    } else if (dist > 0.1) {
      _tmpVec.normalize();
      this.spiderMomPos.addScaledVector(_tmpVec, Math.min(dist, speed * dt));
      this.spiderMomGroup.rotation.y = Math.atan2(_tmpVec.x, _tmpVec.z);
    }

    this.spiderMomGroup.position.copy(this.spiderMomPos);
    const t = performance.now() * 0.012;
    this.spiderLegs.forEach((leg, i) => {
      leg.rotation.y = Math.sin(t + i * 0.9) * 0.35;
    });

    if (pInCellar && !isHiding && this.spiderMomPos.distanceTo(playerPos) < 1.5) {
      this.audio.playGrannyVoice('attack', this.spiderMomPos);
      onPlayerCaught('Spider Mom');
    }
  }
}
