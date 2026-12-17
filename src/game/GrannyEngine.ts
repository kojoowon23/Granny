import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SpatialAudioEngine } from './audio';
import { createMaterialBank, MaterialBank } from './textures';
import { buildHouseWorld, BuiltWorld } from './mapBuilder';
import {
  createItemMesh,
  ITEM_DEFS,
  spawnPresetWorldItems,
} from './itemsAndPresets';
import { EnemyAIManager } from './enemyAI';
import {
  DIFFICULTY_SPECS,
  EndingType,
  GameOptions,
  GamePhase,
  HUDState,
  HidingSpot,
  InteractableTarget,
  NoiseEvent,
  PLAYER_CROUCH_SPEED,
  PLAYER_WALK_SPEED,
  WorldItem,
} from './types';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class GrannyEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private mats!: MaterialBank;
  private world!: BuiltWorld;
  private ai!: EnemyAIManager;
  private audio = new SpatialAudioEngine();

  private items: WorldItem[] = [];
  private heldItem: WorldItem | null = null;
  private viewModelGroup = new THREE.Group();
  private flashlight: THREE.SpotLight;

  private raycaster = new THREE.Raycaster();
  private centerNDC = new THREE.Vector2(0, 0);
  private currentTarget: { type: 'item' | 'door' | 'hide' | 'special' | 'trap'; obj: unknown; prompt: string } | null = null;

  // Player state
  private playerPos = new THREE.Vector3(-5.8, 3.5, -7.2);
  private yaw = 0;
  private pitch = 0;
  private eyeHeight = 1.65;
  private isCrouching = false;
  private isHiding = false;
  private currentHideSpot: HidingSpot | null = null;
  private trappedInBearTrapId: string | null = null;
  private trapEscapeProgress = 0;
  private holdingTrapRelease = false;

  // Input state
  public joyMove = { x: 0, y: 0 }; // x: strafe, y: forward (-1..1)
  private keys: Record<string, boolean> = {};
  private headBobPhase = 0;
  private footstepTimer = 0;
  private creakCooldown = 0;

  // Game progression
  private phase: GamePhase = 'menu';
  private day = 1;
  private maxDays = 5;
  private bonusDayUnlocked = false;
  private presetId = 1;
  private safeChestNumber: 1 | 2 = 1;
  private endingType: EndingType | null = null;
  private caughtReason: string | null = null;
  private subtitleText: string | null = null;
  private subtitleTimer = 0;

  // Puzzle state flags
  private circuitBreakerCut = false;
  private backyardSwitchFlipped = false;
  private backyardSwitchUnscrewed = false;
  private nurseryPlanksLeft = 3;
  private bookshelfMoved = false;
  private slendrinaFreed = false;
  private teddyInCrib = false;
  private securityCamAlive = true;
  private atticSpiderAlive = true;
  private atticSpiderFed = false;
  private crowAlive = true;
  private crowFed = false;
  private wellRaised = false;
  private wellHasHandle = false;
  private cogOrange = false;
  private cogRed = false;
  private guillotineHasMelon = false;
  private plankPlaced = false;
  private wheelCrankPlaced = false;
  private paintingsPlaced = 0;
  private shotgunParts = { buttstock: false, trigger: false, barrel: false };
  private pipeLocks = { rusty: false, chain: false, stick: false };

  // Car state
  private carHoodOpen = false;
  private carTrunkOpen = false;
  private carBatteryInstalled = false;
  private carEngineInstalled = false;
  private carSparkInstalled = false;
  private carBoltsLeft = 6;
  private carFueled = false;
  private inCar = false;
  private carStarted = false;
  private carWallHits = 0;
  private carVel = 0;

  // Active freeze trap on floor
  private activeFreezeTrapPos: THREE.Vector3 | null = null;

  // Loop
  private frameId = 0;
  private lastTime = performance.now();
  private hudSyncTimer = 0;
  private disposed = false;

  constructor(
    private container: HTMLElement,
    private options: GameOptions,
    private onHudUpdate: (state: HUDState) => void
  ) {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const maxDpr = options.quality === 'low' ? 1 : options.quality === 'medium' ? 1.35 : 1.75;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && options.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040406);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      70,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      65
    );
    this.scene.add(this.camera);

    // Player flashlight & subtle hemisphere fill
    const hemi = new THREE.HemisphereLight(0x4b5568, 0x1a1512, 0.42);
    this.scene.add(hemi);

    this.flashlight = new THREE.SpotLight(0xfff1d6, 2.8, 17, Math.PI / 4.8, 0.55, 1.5);
    this.flashlight.position.set(0, 0, 0);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);
    this.flashlight.target.position.set(0, -0.08, -4);

    this.viewModelGroup.position.set(0.28, -0.24, -0.42);
    this.camera.add(this.viewModelGroup);

    this.bindEvents();
    this.startLoop();
  }

  public startNewGame(opts: GameOptions) {
    this.options = opts;
    this.audio.unlock();
    this.audio.setConfig(opts.musicVolume, opts.nightmare);

    this.day = 1;
    this.maxDays = 5;
    this.bonusDayUnlocked = false;
    this.presetId = Math.floor(Math.random() * 5) + 1;
    this.safeChestNumber = Math.random() < 0.5 ? 1 : 2;
    this.endingType = null;
    this.caughtReason = null;

    this.resetPuzzleState();
    this.rebuildWorld();
    this.beginDay();
  }

  private resetPuzzleState() {
    this.heldItem = null;
    this.clearViewModel();
    this.circuitBreakerCut = false;
    this.backyardSwitchFlipped = false;
    this.backyardSwitchUnscrewed = false;
    this.nurseryPlanksLeft = 3;
    this.bookshelfMoved = false;
    this.slendrinaFreed = false;
    this.teddyInCrib = false;
    this.securityCamAlive = true;
    this.atticSpiderAlive = true;
    this.atticSpiderFed = false;
    this.crowAlive = true;
    this.crowFed = false;
    this.wellRaised = false;
    this.wellHasHandle = false;
    this.cogOrange = false;
    this.cogRed = false;
    this.guillotineHasMelon = false;
    this.plankPlaced = false;
    this.wheelCrankPlaced = false;
    this.paintingsPlaced = 0;
    this.shotgunParts = { buttstock: false, trigger: false, barrel: false };
    this.pipeLocks = { rusty: false, chain: false, stick: false };
    this.carHoodOpen = false;
    this.carTrunkOpen = false;
    this.carBatteryInstalled = false;
    this.carEngineInstalled = false;
    this.carSparkInstalled = false;
    this.carBoltsLeft = 6;
    this.carFueled = false;
    this.inCar = false;
    this.carStarted = false;
    this.carWallHits = 0;
    this.carVel = 0;
    this.activeFreezeTrapPos = null;
  }

  private rebuildWorld() {
    // Clear old scene objects except camera & lights directly owned by engine
    const toRemove: THREE.Object3D[] = [];
    this.scene.children.forEach((c) => {
      if (c !== this.camera && !(c instanceof THREE.HemisphereLight)) toRemove.push(c);
    });
    toRemove.forEach((c) => this.scene.remove(c));
    if (this.mats) {
      this.mats.disposables.forEach((d) => d.dispose());
    }

    const spec = DIFFICULTY_SPECS[this.options.difficulty];
    const isDarker = this.options.darker || this.options.difficulty === 'extreme';
    this.scene.fog = new THREE.FogExp2(0x040406, isDarker ? 0.165 : 0.058);

    this.mats = createMaterialBank(this.renderer, this.options.nightmare, this.isSoftwareGl);
    this.world = buildHouseWorld(
      this.scene,
      this.mats,
      spec,
      this.options.extraLocks,
      this.day,
      () => {}
    );
    this.items = spawnPresetWorldItems(this.scene, this.world, this.presetId, this.safeChestNumber);
    this.ai = new EnemyAIManager(this.scene, this.mats, this.world, spec, this.audio, this.options.nightmare);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private beginDay() {
    this.phase = 'day_intro';
    this.audio.playDayIntro();
    this.playerPos.set(-5.8, 3.5, -7.2);
    this.yaw = Math.PI * 0.5;
    this.pitch = 0;
    this.isCrouching = false;
    this.isHiding = false;
    this.currentHideSpot = null;
    this.trappedInBearTrapId = null;
    this.trapEscapeProgress = 0;
    this.inCar = false;
    this.ai.respawnGranny();

    this.emitHud();
    window.setTimeout(() => {
      if (!this.disposed && this.phase === 'day_intro') {
        this.phase = 'playing';
        this.showSubtitle(
          this.day === this.maxDays ? 'Last Day... I have to get out of here.' : `Day ${this.day}`
        );
        this.emitHud();
      }
    }, 2200);
  }

  public resumeGame() {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.emitHud();
    }
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    }
  }

  public returnToMenu() {
    this.phase = 'menu';
    this.emitHud();
  }

  public updateOptions(opts: GameOptions) {
    this.options = opts;
    this.audio.setConfig(opts.musicVolume, opts.nightmare);
  }

  public addLookDelta(dx: number, dy: number) {
    if (this.phase !== 'playing') return;
    const sens = 0.0032 * this.options.sensitivity;
    this.yaw -= dx * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.35, 1.35);
  }

  public toggleCrouch() {
    if (this.phase !== 'playing' || this.isHiding || this.inCar) return;
    this.isCrouching = !this.isCrouching;
    this.emitHud();
  }

  public setTrapHold(holding: boolean) {
    this.holdingTrapRelease = holding;
  }

  public exitHideOrCar() {
    if (this.phase !== 'playing') return;
    if (this.isHiding && this.currentHideSpot) {
      this.playerPos.copy(this.currentHideSpot.exitPos);
      this.isHiding = false;
      this.currentHideSpot = null;
      this.ai.clearWitnessedHide();
      this.emitHud();
    } else if (this.inCar) {
      this.inCar = false;
      this.carVel = 0;
      this.playerPos.set(this.world.carGroup.position.x + 1.8, -3.5, this.world.carGroup.position.z);
      this.emitHud();
    }
  }

  public dropHeldItem() {
    if (this.phase !== 'playing' || !this.heldItem || this.isHiding || this.inCar) return;
    const item = this.heldItem;
    this.heldItem = null;
    this.clearViewModel();

    if (item.id === 'teddy') {
      this.ai.setRageMode(false);
    }

    _fwd.set(0, 0, -1).applyEuler(new THREE.Euler(0, this.yaw, 0));
    const dropPos = this.playerPos.clone().addScaledVector(_fwd, 0.75);
    dropPos.y += 0.9;

    // Check if dropped onto an armed Bear Trap to disarm it!
    const def = ITEM_DEFS[item.id];
    if (def.canDisarmBearTrap) {
      for (const trap of this.ai.bearTraps) {
        if (trap.pos.distanceTo(dropPos) < 1.35) {
          this.ai.disarmTrap(trap.id);
          this.audio.playBearTrapSnap(trap.pos);
          this.emitNoise(trap.pos, 2, 'Bear trap disarmed');
          this.showSubtitle('Bear trap disarmed!');
          break;
        }
      }
    }

    // Freeze trap placement
    if (item.id === 'freeze_trap') {
      this.activeFreezeTrapPos = new THREE.Vector3(dropPos.x, this.playerPos.y + 0.04, dropPos.z);
      this.showSubtitle('Freeze trap placed!');
    }

    item.pickedUp = false;
    item.falling = true;
    item.velocityY = 0;
    item.position.copy(dropPos);
    item.mesh.position.copy(dropPos);
    item.mesh.visible = true;
    this.emitHud();
  }

  public triggerInteract() {
    if (this.phase !== 'playing') return;

    // If holding a ranged/spray weapon and no interact target overrides it, fire/spray!
    if (this.heldItem && !this.currentTarget) {
      if (this.heldItem.id === 'shotgun' || this.heldItem.id === 'crossbow' || this.heldItem.id === 'pepper_spray') {
        this.fireHeldWeapon();
        return;
      }
    }

    if (!this.currentTarget) {
      if (this.heldItem && (this.heldItem.id === 'shotgun' || this.heldItem.id === 'crossbow' || this.heldItem.id === 'pepper_spray')) {
        this.fireHeldWeapon();
      }
      return;
    }

    const t = this.currentTarget;
    if (t.type === 'item') {
      this.pickupItem(t.obj as WorldItem);
    } else if (t.type === 'door') {
      this.interactDoor(t.obj as string);
    } else if (t.type === 'hide') {
      this.enterHideSpot(t.obj as HidingSpot);
    } else if (t.type === 'special') {
      this.interactSpecial(t.obj as string);
    }
  }

  public fireHeldWeapon() {
    if (!this.heldItem || this.phase !== 'playing') return;
    const id = this.heldItem.id;

    if (id === 'pepper_spray') {
      const dist = this.ai.grannyPos.distanceTo(this.playerPos);
      if (dist < 4.2 && Math.abs(this.ai.grannyPos.y - this.playerPos.y) < 1.8) {
        this.ai.blindGranny(12);
        this.showSubtitle('Granny is blinded!');
      } else {
        this.showSubtitle('Sprayed Pepper Spray!');
      }
      this.heldItem.consumed = true;
      this.heldItem = null;
      this.clearViewModel();
      this.emitHud();
      return;
    }

    if (id === 'shotgun') {
      if ((this.heldItem.ammo ?? 0) <= 0) {
        this.showSubtitle('Out of Shotgun ammo.');
        return;
      }
      this.heldItem.ammo = (this.heldItem.ammo ?? 1) - 1;
      this.audio.playShotgun();
      this.emitNoise(this.playerPos, 3, 'Shotgun blast');
      this.handleWeaponHit(true);
      this.emitHud();
      return;
    }

    if (id === 'crossbow') {
      if ((this.heldItem.ammo ?? 0) <= 0) {
        this.showSubtitle('Need Tranquilizer Dart.');
        return;
      }
      this.heldItem.ammo = 0;
      this.audio.playCrossbow();
      this.handleWeaponHit(false);
      this.emitHud();
    }
  }

  private handleWeaponHit(isShotgun: boolean) {
    this.raycaster.setFromCamera(this.centerNDC, this.camera);

    // 1. Granny hit check
    if (this.ai.grannyState !== 'KNOCKED_OUT' && this.ai.grannyGroup.visible) {
      const hits = this.raycaster.intersectObject(this.ai.grannyGroup, true);
      if (hits.length > 0 && hits[0].distance < 22) {
        this.ai.stunGranny(isShotgun);
        const stunSec = isShotgun
          ? DIFFICULTY_SPECS[this.options.difficulty].extendedStunSec
          : DIFFICULTY_SPECS[this.options.difficulty].basicStunSec;
        this.showSubtitle(`Granny is gone for ${stunSec >= 60 ? `${stunSec / 60} min` : `${stunSec} sec`}!`);

        // Recover dart if crossbow
        if (!isShotgun) {
          this.spawnRecoverableDart(this.ai.grannyPos.clone().add(new THREE.Vector3(0, 0.35, 0)));
        }
        return;
      }
    }

    // 2. Spider Mom hit check (Shotgun stuns briefly; Crossbow misses/ineffective)
    if (isShotgun && this.ai.spiderMomGroup.visible) {
      const hits = this.raycaster.intersectObject(this.ai.spiderMomGroup, true);
      if (hits.length > 0 && hits[0].distance < 18) {
        this.ai.spiderMomStun = 12;
        this.showSubtitle('Spider Mom is stunned temporarily!');
        return;
      }
    }

    // 3. Shootable objects (High Shelf Screwdriver, Security Camera, Attic Spider, Crow, Gasoline Can)
    const allHits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const h of allHits) {
      if (h.distance > 18) break;
      let curr: THREE.Object3D | null = h.object;
      while (curr) {
        const tag = curr.userData?.specialTag;
        if (tag === 'security_cam' && this.securityCamAlive) {
          this.securityCamAlive = false;
          this.world.securityCamGroup.visible = false;
          this.showSubtitle('Security camera destroyed!');
          return;
        }
        if (tag === 'attic_spider' && isShotgun && this.atticSpiderAlive) {
          this.atticSpiderAlive = false;
          this.world.atticSpiderGroup.visible = false;
          this.unlockItemsAt('SpecialRoom_Cabinet');
          this.showSubtitle('Spider killed!');
          return;
        }
        if (tag === 'crow_cage' && isShotgun && this.crowAlive) {
          this.crowAlive = false;
          this.world.crowGroup.visible = false;
          this.unlockItemsAt('AbandonedKitchen_CrowCage');
          this.showSubtitle('Crow killed!');
          return;
        }
        if (curr.userData?.worldItemUid) {
          const item = this.items.find((i) => i.uid === curr!.userData.worldItemUid);
          if (item && item.lockedInside === 'Shelf_Above_Kitchen_ShootToDrop') {
            item.lockedInside = undefined;
            item.falling = true;
            this.showSubtitle('Shot down the Screwdriver!');
            return;
          }
          if (item && item.id === 'gasoline_can' && isShotgun) {
            item.consumed = true;
            item.mesh.visible = false;
            this.emitNoise(item.position, 3, 'Gasoline Explosion');
            if (this.ai.grannyPos.distanceTo(item.position) < 6) {
              this.ai.stunGranny(true);
              this.showSubtitle('Gasoline explosion stunned Granny!');
            }
            return;
          }
        }
        curr = curr.parent;
      }
    }
  }

  private spawnRecoverableDart(pos: THREE.Vector3) {
    const existing = this.items.find((i) => i.id === 'tranquilizer_dart');
    if (existing) {
      existing.consumed = false;
      existing.pickedUp = false;
      existing.position.copy(pos);
      existing.mesh.position.copy(pos);
      existing.mesh.visible = true;
    }
  }

  private pickupItem(item: WorldItem) {
    if (item.lockedInside) {
      if (item.lockedInside === 'Shelf_Above_Kitchen_ShootToDrop') {
        this.showSubtitle("Too high! I need to shoot it down.");
      } else {
        this.showSubtitle('I need to unlock/open this first.');
      }
      return;
    }

    // Reload Shotgun / Crossbow directly if holding the weapon and picking up ammo!
    if (this.heldItem?.id === 'shotgun' && item.id === 'shotgun_ammo') {
      this.heldItem.ammo = 2;
      item.consumed = true;
      item.mesh.visible = false;
      this.audio.playLockUnlock(this.playerPos);
      this.showSubtitle('Reloaded Shotgun (2 shells)');
      this.emitHud();
      return;
    }
    if (this.heldItem?.id === 'crossbow' && item.id === 'tranquilizer_dart') {
      this.heldItem.ammo = 1;
      item.consumed = true;
      item.mesh.visible = false;
      this.audio.playLockUnlock(this.playerPos);
      this.showSubtitle('Loaded Tranquilizer Dart');
      this.emitHud();
      return;
    }

    if (item.id === 'chest_code') {
      this.showSubtitle(`Note reads: "Safe Chest is #${this.safeChestNumber}"`);
    }

    // 1-slot inventory rule: drop current item on floor with noise!
    if (this.heldItem) {
      this.dropHeldItem();
    }

    item.pickedUp = true;
    item.falling = false;
    item.mesh.visible = false;
    this.heldItem = item;
    this.setViewModel(item.id);

    if (item.id === 'teddy') {
      this.ai.setRageMode(true);
      this.showSubtitle('Granny senses Teddy...');
    } else {
      this.showSubtitle(ITEM_DEFS[item.id].name);
    }
    this.emitHud();
  }

  private setViewModel(id: WorldItem['id']) {
    this.clearViewModel();
    const vm = createItemMesh(id);
    vm.scale.setScalar(0.85);
    this.viewModelGroup.add(vm);
  }

  private clearViewModel() {
    while (this.viewModelGroup.children.length > 0) {
      this.viewModelGroup.remove(this.viewModelGroup.children[0]);
    }
  }

  private enterHideSpot(spot: HidingSpot) {
    this.ai.notifyPlayerEnteredHide(spot.id, this.playerPos);
    this.isHiding = true;
    this.isCrouching = spot.type === 'bed';
    this.currentHideSpot = spot;
    this.playerPos.copy(spot.hidePos);
    this.yaw = spot.hideYaw;
    this.pitch = 0;

    if (spot.doorRefId) {
      const d = this.world.doors.get(spot.doorRefId);
      if (d) d.isOpen = false;
    }
    this.emitHud();
  }

  private interactDoor(doorId: string) {
    const door = this.world.doors.get(doorId);
    if (!door) return;

    // Main Exit Door multi-lock progression
    if (doorId === 'main_door') {
      const locks = this.world.mainDoorLocks;
      const held = this.heldItem?.id;

      if (locks.get('plank_1') && !locks.get('plank_1')!.unlocked) {
        if (held === 'hammer') {
          this.unlockMainLock('plank_1');
          this.emitNoise(door.pivot.position, 2, 'Hammering plank');
          return;
        }
        this.showSubtitle('Need Hammer to remove planks.');
        return;
      }
      if (locks.get('plank_2') && !locks.get('plank_2')!.unlocked) {
        if (held === 'hammer') {
          this.unlockMainLock('plank_2');
          this.emitNoise(door.pivot.position, 2, 'Hammering plank');
          return;
        }
        this.showSubtitle('Need Hammer to remove second plank.');
        return;
      }
      if (locks.get('padlock') && !locks.get('padlock')!.unlocked) {
        if (held === 'padlock_key') {
          this.unlockMainLock('padlock');
          return;
        }
        this.showSubtitle('Need Padlock Key.');
        return;
      }
      if (locks.get('wire') && !locks.get('wire')!.unlocked) {
        if (!this.circuitBreakerCut) {
          this.showSubtitle('Wire is powered! Cut the Basement Circuit Breaker first.');
          return;
        }
        if (held === 'cutting_pliers' || held === 'chain_cutter') {
          this.unlockMainLock('wire');
          return;
        }
        this.showSubtitle('Need Cutting Pliers.');
        return;
      }
      if (locks.get('numeric') && !locks.get('numeric')!.unlocked) {
        if (held === 'padlock_code') {
          this.unlockMainLock('numeric');
          return;
        }
        this.showSubtitle('Need Padlock Code.');
        return;
      }
      if (locks.get('battery') && !locks.get('battery')!.unlocked) {
        if (held === 'battery') {
          this.unlockMainLock('battery');
          return;
        }
        this.showSubtitle('Need Battery.');
        return;
      }
      if (locks.get('switch') && !locks.get('switch')!.unlocked) {
        this.showSubtitle('Flip the Backyard Switch Panel first.');
        return;
      }
      if (locks.get('master') && !locks.get('master')!.unlocked) {
        if (held === 'master_key') {
          this.unlockMainLock('master');
          door.lockedBy = undefined;
          return;
        }
        this.showSubtitle('Need the Master Key!');
        return;
      }

      // All locks cleared -> Open Main Door & Trigger Ending!
      door.isOpen = true;
      this.audio.playBellAlarm(door.pivot.position);
      this.emitNoise(door.pivot.position, 3, 'Main Door Bell');
      this.triggerEnding(this.teddyInCrib ? 'secret_teddy' : this.options.difficulty === 'practice' ? 'practice' : 'main_door');
      return;
    }

    // Sauna door locking bar
    if (doorId === 'sauna_door' && !door.isOpen && !this.world.saunaLockMesh.visible) {
      // Allow toggle open or locking if Granny inside
      const sZone = this.world.saunaInteriorZone;
      const grannyInSauna =
        this.ai.grannyPos.x >= sZone.minX &&
        this.ai.grannyPos.x <= sZone.maxX &&
        this.ai.grannyPos.z >= sZone.minZ &&
        this.ai.grannyPos.z <= sZone.maxZ;
      if (grannyInSauna) {
        this.world.saunaLockMesh.visible = true;
        this.audio.playLockUnlock(door.pivot.position);
        this.showSubtitle('Sauna locked! Heating up...');
        return;
      }
    }

    // Other locked doors
    if (door.lockedBy) {
      const held = this.heldItem?.id;
      if (door.lockedBy === 'remote_lock') {
        if (held === 'remote_control') {
          door.lockedBy = undefined;
          this.audio.playLockUnlock(door.pivot.position);
          this.showSubtitle('Unlocked Stair Closet!');
        } else {
          this.showSubtitle('Locked electronically. Need Remote Control.');
          return;
        }
      } else if (door.lockedBy === 'nursery_planks') {
        if (held === 'hammer') {
          this.nurseryPlanksLeft--;
          this.emitNoise(door.pivot.position, 2, 'Hammering nursery');
          if (this.nurseryPlanksLeft <= 0) {
            door.lockedBy = undefined;
            this.showSubtitle('Nursery planks cleared!');
          } else {
            this.showSubtitle(`Removed plank (${3 - this.nurseryPlanksLeft}/3)`);
          }
          return;
        }
        this.showSubtitle('Boarded up! Need Hammer.');
        return;
      } else if (door.lockedBy === 'special_key') {
        if (held === 'special_key') {
          door.lockedBy = undefined;
          this.audio.playLockUnlock(door.pivot.position);
        } else {
          this.showSubtitle('Need Special Key.');
          return;
        }
      } else if (door.lockedBy === 'playhouse_key') {
        if (held === 'playhouse_key') {
          door.lockedBy = undefined;
          this.audio.playLockUnlock(door.pivot.position);
        } else {
          this.showSubtitle('Need Playhouse Key.');
          return;
        }
      } else if (door.lockedBy === 'garage_padlock') {
        if (held === 'padlock_key') {
          door.lockedBy = undefined;
          this.audio.playLockUnlock(door.pivot.position);
          this.showSubtitle('Garage door unlocked!');
        } else {
          this.showSubtitle('Locked with Padlock.');
          return;
        }
      } else if (door.lockedBy === 'spider_key') {
        if (held === 'spider_key') {
          door.lockedBy = undefined;
          this.audio.playLockUnlock(door.pivot.position);
          this.showSubtitle('Trapdoor unlocked!');
        } else {
          this.showSubtitle('Need Spider Key.');
          return;
        }
      } else if (door.lockedBy === 'wheel_crank') {
        if (this.wheelCrankPlaced) {
          door.lockedBy = undefined;
        } else {
          this.showSubtitle('Need Wheel Crank on stub to open.');
          return;
        }
      }
    }

    door.isOpen = !door.isOpen;
    this.audio.playDoor(door.isOpen, door.pivot.position);
  }

  private unlockMainLock(key: string) {
    const lv = this.world.mainDoorLocks.get(key);
    if (lv) {
      lv.unlocked = true;
      lv.group.visible = false;
      this.audio.playLockUnlock(lv.group.position);
      this.showSubtitle(`Unlocked ${key.replace('_', ' ')}!`);
      this.emitHud();
    }
  }

  private interactSpecial(tag: string) {
    const held = this.heldItem?.id;

    if (tag === 'piano') {
      this.emitNoise(this.playerPos, 2, 'Piano keys');
      this.audio.playBellAlarm(this.playerPos);
      this.showSubtitle('Oops! Made noise on the piano!');
      return;
    }

    if (tag === 'bookshelf_lever') {
      if (!this.bookshelfMoved) {
        this.bookshelfMoved = true;
        this.world.bookshelfGroup.position.x += 2.1;
        this.world.bookshelfCollider.minX += 2.1;
        this.world.bookshelfCollider.maxX += 2.1;
        this.audio.playDoor(true, this.world.bookshelfGroup.position);
        this.showSubtitle('A secret room opened!');
      }
      return;
    }

    if (tag === 'lectern') {
      if (!this.slendrinaFreed && held === 'book') {
        this.slendrinaFreed = true;
        this.consumeHeldItem();
        this.world.slendrinaMomGroup.visible = false;
        this.unlockItemsAt('Bookshelf_Secret');
        this.showSubtitle("Slendrina's Mother vanished...");
      } else if (!this.slendrinaFreed) {
        this.showSubtitle('An old lectern... It needs a Book.');
      }
      return;
    }

    if (tag === 'crib') {
      if (held === 'teddy' && !this.teddyInCrib) {
        this.teddyInCrib = true;
        this.consumeHeldItem();
        this.ai.setRageMode(true);
        this.showSubtitle('Teddy placed in Crib! Secret Ending ready.');
      } else {
        this.showSubtitle('An old crib...');
      }
      return;
    }

    if (tag === 'jail_vent') {
      if (held === 'cutting_pliers' || held === 'chain_cutter') {
        this.unlockItemsAt('Jail_Ventilator');
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Cut ventilator wires!');
      } else {
        this.showSubtitle('Need Cutting Pliers.');
      }
      return;
    }

    if (tag === 'well') {
      if (!this.wellHasHandle) {
        if (held === 'winch_handle') {
          this.wellHasHandle = true;
          this.consumeHeldItem();
          this.audio.playLockUnlock(this.playerPos);
          this.showSubtitle('Attached Winch Handle! Interact again to crank.');
        } else {
          this.showSubtitle('Needs a Winch Handle.');
        }
      } else if (!this.wellRaised) {
        this.wellRaised = true;
        this.world.wellBucket.position.y = 1.05;
        this.unlockItemsAt('Backyard_Well');
        this.showSubtitle('Raised the well bucket!');
      }
      return;
    }

    if (tag === 'cogwheel_safe') {
      if (held === 'orange_cogwheel' && !this.cogOrange) {
        this.cogOrange = true;
        this.consumeHeldItem();
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Installed Orange Cogwheel.');
      } else if (held === 'red_cogwheel' && !this.cogRed) {
        this.cogRed = true;
        this.consumeHeldItem();
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Installed Red Cogwheel.');
      }
      if (this.cogOrange && this.cogRed) {
        this.unlockItemsAt('CogwheelSafe');
        this.showSubtitle('Cogwheel Safe opened!');
      } else if (!this.cogOrange || !this.cogRed) {
        this.showSubtitle('Needs Orange & Red Cogwheels.');
      }
      return;
    }

    if (tag === 'guillotine') {
      if (!this.guillotineHasMelon) {
        if (held === 'melon') {
          this.guillotineHasMelon = true;
          this.consumeHeldItem();
          this.showSubtitle('Placed Melon! Pull Guillotine again to slice.');
        } else {
          this.showSubtitle('Place a Melon here.');
        }
      } else {
        this.world.guillotineBlade.position.y = 0.9;
        this.unlockItemsAt('Guillotine_Melon');
        this.emitNoise(this.playerPos, 2, 'Guillotine');
        this.showSubtitle('Sliced Melon open!');
      }
      return;
    }

    if (tag === 'backyard_switch') {
      if (!this.backyardSwitchUnscrewed) {
        if (held === 'screwdriver') {
          this.backyardSwitchUnscrewed = true;
          this.audio.playLockUnlock(this.playerPos);
          this.showSubtitle('Panel unscrewed! Interact to flip switch.');
        } else {
          this.showSubtitle('Screwed shut. Need Screwdriver.');
        }
      } else if (!this.backyardSwitchFlipped) {
        this.backyardSwitchFlipped = true;
        this.unlockMainLock('switch');
      }
      return;
    }

    if (tag === 'basement_safe') {
      if (held === 'safe_key') {
        this.unlockItemsAt('Basement_Safe');
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Opened Basement Safe!');
      } else {
        this.showSubtitle('Need Safe Key.');
      }
      return;
    }

    if (tag === 'pipe_safe') {
      if (held === 'screwdriver') {
        this.unlockItemsAt('PipeRoom_ScrewdriverSafe');
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Opened Pipe Room Safe!');
      } else {
        this.showSubtitle('Need Screwdriver.');
      }
      return;
    }

    if (tag === 'circuit_breaker') {
      if (!this.circuitBreakerCut) {
        if (held === 'cutting_pliers' || held === 'chain_cutter') {
          this.circuitBreakerCut = true;
          this.audio.playLockUnlock(this.playerPos);
          this.showSubtitle('Main Door wire power cut!');
        } else {
          this.showSubtitle('Need Cutting Pliers.');
        }
      }
      return;
    }

    if (tag === 'plank_bridge_zone') {
      if (!this.plankPlaced && held === 'plank') {
        this.plankPlaced = true;
        this.consumeHeldItem();
        this.world.plankBridgeMesh.visible = true;
        this.showSubtitle('Placed wooden plank bridge!');
      }
      return;
    }

    if (tag === 'shotgun_workbench') {
      if (held === 'shotgun_buttstock' && !this.shotgunParts.buttstock) {
        this.shotgunParts.buttstock = true;
        this.consumeHeldItem();
      } else if (held === 'shotgun_trigger' && !this.shotgunParts.trigger) {
        this.shotgunParts.trigger = true;
        this.consumeHeldItem();
      } else if (held === 'shotgun_barrel' && !this.shotgunParts.barrel) {
        this.shotgunParts.barrel = true;
        this.consumeHeldItem();
      } else {
        this.showSubtitle(
          `Shotgun parts: ${Number(this.shotgunParts.buttstock) + Number(this.shotgunParts.trigger) + Number(this.shotgunParts.barrel)}/3`
        );
        return;
      }

      if (this.shotgunParts.buttstock && this.shotgunParts.trigger && this.shotgunParts.barrel) {
        const sgPos = new THREE.Vector3(-9.8, -2.4, 4.5);
        const mesh = createItemMesh('shotgun');
        mesh.position.copy(sgPos);
        this.scene.add(mesh);
        const sg: WorldItem = {
          uid: 'assembled_shotgun',
          id: 'shotgun',
          mesh,
          position: sgPos,
          pickedUp: false,
          consumed: false,
          velocityY: 0,
          falling: false,
          ammo: 2,
        };
        mesh.traverse((c) => {
          c.userData.worldItemUid = sg.uid;
        });
        this.world.raycastMeshes.push(mesh);
        this.items.push(sg);
        this.showSubtitle('Shotgun assembled!');
      }
      return;
    }

    if (tag === 'crow_cage') {
      if (this.crowAlive && !this.crowFed && held === 'birdseed') {
        this.crowFed = true;
        this.consumeHeldItem();
        this.unlockItemsAt('AbandonedKitchen_CrowCage');
        this.showSubtitle('Crow is eating! Take the item.');
      } else if (this.crowAlive && !this.crowFed) {
        this.showSubtitle('Crow guards this cage. Need Birdseed or Shotgun.');
      }
      return;
    }

    if (tag === 'attic_spider') {
      if (this.atticSpiderAlive && !this.atticSpiderFed && held === 'meat') {
        this.atticSpiderFed = true;
        this.consumeHeldItem();
        this.unlockItemsAt('SpecialRoom_Cabinet');
        this.showSubtitle('Spider distracted by Meat!');
      } else if (this.atticSpiderAlive && !this.atticSpiderFed) {
        this.showSubtitle('Giant spider! Need Raw Meat or Shotgun.');
      }
      return;
    }

    if (tag === 'wheel_crank_stub') {
      if (!this.wheelCrankPlaced && held === 'wheel_crank') {
        this.wheelCrankPlaced = true;
        this.consumeHeldItem();
        this.world.doors.forEach((d) => {
          if (d.lockedBy === 'wheel_crank') d.lockedBy = undefined;
        });
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle('Opened Cellar Cupboards #3 & #4!');
      } else if (!this.wheelCrankPlaced) {
        this.showSubtitle('Needs Wheel Crank.');
      }
      return;
    }

    if (tag === 'chest_1' || tag === 'chest_2') {
      const num = tag === 'chest_1' ? 1 : 2;
      if (num === this.safeChestNumber) {
        this.unlockItemsAt('NumberedChests_Correct');
        this.audio.playLockUnlock(this.playerPos);
        this.showSubtitle(`Chest #${num} opened safely!`);
      } else {
        this.audio.playBearTrapSnap(this.playerPos);
        this.handlePlayerCaught('Chest Trap');
      }
      return;
    }

    if (tag === 'escape_pipe') {
      if (!this.pipeLocks.rusty) {
        if (held === 'rusty_padlock_key') {
          this.pipeLocks.rusty = true;
          this.audio.playLockUnlock(this.playerPos);
          this.showSubtitle('Removed Rusty Padlock!');
          this.emitHud();
          return;
        }
        this.showSubtitle('Need Rusty Padlock Key.');
        return;
      }
      if (!this.pipeLocks.chain) {
        if (held === 'chain_cutter') {
          this.pipeLocks.chain = true;
          this.audio.playLockUnlock(this.playerPos);
          this.showSubtitle('Cut Pipe Chains!');
          this.emitHud();
          return;
        }
        this.showSubtitle('Need Chain Cutter.');
        return;
      }
      if (!this.pipeLocks.stick) {
        if (held === 'wooden_stick') {
          this.pipeLocks.stick = true;
          this.consumeHeldItem();
          this.audio.playLockUnlock(this.playerPos);
          this.triggerEnding('escape_pipe');
          return;
        }
        this.showSubtitle('Need Wooden Stick for the lever.');
        return;
      }
    }

    // CAR INTERACTIONS
    if (tag === 'car_trunk') {
      if (!this.carTrunkOpen) {
        if (held === 'car_key') {
          this.carTrunkOpen = true;
          this.world.carTrunk.rotation.x = -Math.PI * 0.42;
          this.unlockItemsAt('Car_Trunk');
          this.audio.playDoor(true, this.world.carGroup.position);
          this.showSubtitle('Opened Car Trunk!');
        } else {
          this.showSubtitle('Trunk locked. Need Car Key.');
        }
      }
      return;
    }

    if (tag === 'car_hood') {
      if (!this.carHoodOpen) {
        this.carHoodOpen = true;
        this.world.carHood.rotation.x = Math.PI * 0.42;
        this.audio.playDoor(true, this.world.carGroup.position);
        this.showSubtitle('Opened Car Hood.');
        return;
      }
      if (held === 'car_battery' && !this.carBatteryInstalled) {
        this.carBatteryInstalled = true;
        this.consumeHeldItem();
        this.showSubtitle('Installed Car Battery!');
      } else if (held === 'engine_part' && !this.carEngineInstalled) {
        this.carEngineInstalled = true;
        this.consumeHeldItem();
        this.showSubtitle('Installed Engine Part!');
      } else if (held === 'spark_plug' && !this.carSparkInstalled) {
        this.carSparkInstalled = true;
        this.consumeHeldItem();
        this.showSubtitle('Installed Spark Plug!');
      } else if (held === 'wrench' && this.carBoltsLeft > 0) {
        this.carBoltsLeft--;
        this.world.carBolts[this.carBoltsLeft].position.y -= 0.04;
        this.emitNoise(this.world.carGroup.position, 2, 'Wrench bolt');
        this.showSubtitle(`Tightened bolt (${6 - this.carBoltsLeft}/6)`);
      } else {
        this.showSubtitle(
          `Engine: Batt(${this.carBatteryInstalled ? 'OK' : 'No'}) Eng(${this.carEngineInstalled ? 'OK' : 'No'}) Spark(${this.carSparkInstalled ? 'OK' : 'No'}) Bolts(${6 - this.carBoltsLeft}/6)`
        );
      }
      this.emitHud();
      return;
    }

    if (tag === 'car_body') {
      if (held === 'gasoline_can' && !this.carFueled) {
        this.carFueled = true;
        this.consumeHeldItem();
        this.showSubtitle('Car fueled with Gasoline!');
        this.emitHud();
        return;
      }
      if (held === 'car_key') {
        const ready =
          this.carBatteryInstalled &&
          this.carEngineInstalled &&
          this.carSparkInstalled &&
          this.carBoltsLeft === 0 &&
          this.carFueled;
        if (!ready) {
          this.showSubtitle('Car is not fully repaired yet!');
          return;
        }
        this.inCar = true;
        this.carStarted = true;
        this.audio.playCarEngine(true);
        this.emitNoise(this.world.carGroup.position, 3, 'Car Engine Started');
        this.showSubtitle('Drive forward/back to smash the wall 3 times!');
        this.emitHud();
      } else {
        this.showSubtitle('Need Car Key to start the Car.');
      }
    }
  }

  private consumeHeldItem() {
    if (!this.heldItem) return;
    if (this.heldItem.id === 'teddy') this.ai.setRageMode(false);
    this.heldItem.consumed = true;
    this.heldItem.mesh.visible = false;
    this.heldItem = null;
    this.clearViewModel();
    this.emitHud();
  }

  private unlockItemsAt(locKey: string) {
    this.items.forEach((it) => {
      if (it.lockedInside === locKey) {
        it.lockedInside = undefined;
      }
    });
  }

  private emitNoise(pos: THREE.Vector3, priority: number, label: string) {
    const ev: NoiseEvent = { position: pos.clone(), priority, label, timestamp: performance.now() };
    this.ai.notifySound(ev);
  }

  private showSubtitle(text: string) {
    this.subtitleText = text;
    this.subtitleTimer = 2.6;
    this.emitHud();
  }

  private handlePlayerCaught = (reason: string) => {
    if (this.phase !== 'playing') return;
    this.phase = 'caught_cutscene';
    this.caughtReason = reason;
    this.isHiding = false;
    this.inCar = false;
    this.emitHud();

    window.setTimeout(() => {
      if (this.disposed) return;
      if (this.day < this.maxDays) {
        this.day++;
        this.rebuildWorld();
        this.beginDay();
      } else {
        this.phase = 'gameover';
        this.emitHud();
      }
    }, 2200);
  };

  private triggerEnding(type: EndingType) {
    this.phase = 'ending_cutscene';
    this.endingType = type;
    this.inCar = false;
    this.emitHud();
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    // Flickering interior lights
    const t = performance.now() * 0.004;
    this.world?.flickerLights.forEach((l, i) => {
      l.intensity = 1.25 + Math.sin(t * 2.7 + i * 3.1) * 0.16;
    });

    if (this.phase !== 'playing' || !this.world) return;

    // Subtitle decay
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.subtitleText = null;
        this.emitHud();
      }
    }

    // Update doors animation smoothly
    this.world.doors.forEach((d) => {
      const target = d.isOpen ? d.openAngle : d.closedAngle;
      d.currentAngle = THREE.MathUtils.damp(d.currentAngle, target, 8, dt);
      if (d.axis === 'y') d.pivot.rotation.y = d.currentAngle;
      else d.pivot.rotation.x = d.currentAngle;
    });

    // Update falling items physics
    this.items.forEach((it) => {
      if (!it.falling || it.pickedUp || it.consumed) return;
      it.velocityY -= 9.8 * dt;
      it.position.y += it.velocityY * dt;
      const floorY = this.getFloorHeightAt(it.position.x, it.position.z, it.position.y);
      if (it.position.y <= floorY + 0.14) {
        it.position.y = floorY + 0.14;
        it.falling = false;
        const def = ITEM_DEFS[it.id];
        this.audio.playDrop(def.noiseLevel, it.position, def.isBreakableVase);
        this.emitNoise(it.position, def.noiseLevel === 'high' ? 2 : 1, def.name);
        if (def.isBreakableVase) {
          it.consumed = true;
          it.mesh.visible = false;
        }
      }
      it.mesh.position.copy(it.position);
    });

    // Check Freeze Trap on Granny
    if (this.activeFreezeTrapPos && this.ai.grannyState !== 'KNOCKED_OUT') {
      if (this.ai.grannyPos.distanceTo(this.activeFreezeTrapPos) < 1.2) {
        this.activeFreezeTrapPos = null;
        this.ai.stunGranny(false);
        this.showSubtitle('Granny stepped in the Freeze Trap!');
      }
    }

    // Check Bear Trap escape or trigger
    if (this.trappedInBearTrapId) {
      if (this.holdingTrapRelease) {
        this.trapEscapeProgress += dt / 2.5;
        if (this.trapEscapeProgress >= 1) {
          this.ai.disarmTrap(this.trappedInBearTrapId);
          this.trappedInBearTrapId = null;
          this.trapEscapeProgress = 0;
          this.holdingTrapRelease = false;
          this.showSubtitle('Escaped the bear trap!');
        }
      } else {
        this.trapEscapeProgress = Math.max(0, this.trapEscapeProgress - dt * 0.4);
      }
    } else if (!this.isHiding && !this.inCar) {
      for (const trap of this.ai.bearTraps) {
        if (
          Math.abs(this.playerPos.y - trap.pos.y) < 0.8 &&
          Math.hypot(this.playerPos.x - trap.pos.x, this.playerPos.z - trap.pos.z) < 0.65
        ) {
          this.trappedInBearTrapId = trap.id;
          this.trapEscapeProgress = 0;
          this.audio.playBearTrapSnap(trap.pos);
          this.emitNoise(trap.pos, 3, 'Bear Trap Snap');
          this.showSubtitle('Trapped! Hold button to release!');
          break;
        }
      }
    }

    // Movement (Car vs On Foot)
    if (this.inCar) {
      this.updateCarDriving(dt);
    } else if (!this.isHiding && !this.trappedInBearTrapId) {
      this.updatePlayerMovement(dt);
    }

    // Painting Bonus Day check
    if (this.paintingsPlaced < 4 && this.heldItem?.id.startsWith('painting_')) {
      // Handled by wall frame proximity/interact? Let's auto-place when near Painting Frame
      const framePos = new THREE.Vector3(2.0, -2.5, 9.2);
      if (this.playerPos.distanceTo(framePos) < 2.2) {
        this.world.paintingSlots[this.paintingsPlaced].material = this.mats.woodPlank;
        this.paintingsPlaced++;
        this.consumeHeldItem();
        if (this.paintingsPlaced >= 4 && DIFFICULTY_SPECS[this.options.difficulty].bonusDayAllowed && !this.bonusDayUnlocked) {
          this.bonusDayUnlocked = true;
          this.maxDays = 6;
          this.showSubtitle('You got an extra day! (Day 6 unlocked)');
        } else {
          this.showSubtitle(`Painting piece placed (${this.paintingsPlaced}/4)`);
        }
      }
    }

    // Update Camera Transform (Eye Height + Head Bob + Limp on Day 2-5)
    const targetEye = this.trappedInBearTrapId
      ? 0.45
      : this.inCar
      ? 1.15
      : this.isCrouching
      ? 0.85
      : 1.65;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 10, dt);

    const limpFactor = this.day >= 2 ? (this.day - 1) * 0.025 : 0;
    const bobY = Math.sin(this.headBobPhase) * (0.045 + limpFactor);
    const limpRoll = Math.sin(this.headBobPhase * 0.5) * limpFactor * 1.4;

    this.camera.position.set(this.playerPos.x, this.playerPos.y + this.eyeHeight + bobY, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, limpRoll, 'YXZ');

    // Viewmodel sway
    this.viewModelGroup.position.y = -0.24 + Math.sin(this.headBobPhase) * 0.015;

    // Update Spatial Audio Listener & Chase Heartbeat
    this.camera.getWorldDirection(_fwd);
    this.audio.updateListener(this.camera.position, _fwd, _up);
    const grannyDist = this.ai.grannyPos.distanceTo(this.playerPos);
    this.audio.updateChaseHeartbeat(dt, this.ai.grannyState === 'CHASE', grannyDist);

    // Update AI
    this.ai.update(
      dt,
      this.playerPos,
      this.isHiding,
      this.currentHideSpot?.id ?? null,
      this.handlePlayerCaught,
      () => this.showSubtitle('Granny is awake!'),
      (ratPos) => {
        this.audio.playGrannyVoice('attack', ratPos);
        this.emitNoise(ratPos, 3, 'Spectral Rat');
        this.showSubtitle('A Spectral Rat spotted you!');
      }
    );

    // Raycast Interaction Prompt
    this.updateRaycastPrompt();

    // Periodic HUD sync (10Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateCarDriving(dt: number) {
    let throttle = this.joyMove.y;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) throttle += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) throttle -= 1;
    throttle = THREE.MathUtils.clamp(throttle, -1, 1);

    this.carVel = THREE.MathUtils.damp(this.carVel, throttle * 8.5, 4, dt);
    const nextZ = this.world.carGroup.position.z - this.carVel * dt;

    // Check hitting breakable brick wall at Z = -8.0 (Car front is -2.2)
    if (nextZ <= -7.9) {
      if (this.carVel > 3.2) {
        this.carWallHits++;
        this.carVel = -2.2;
        this.audio.playDrop('high', this.world.carGroup.position);
        this.emitNoise(this.world.carGroup.position, 3, 'Car Wall Smash');
        if (this.carWallHits >= 3) {
          this.world.garageWallMesh.visible = false;
          this.triggerEnding('car');
          return;
        } else {
          this.showSubtitle(`Wall cracked! (${this.carWallHits}/3) Back up and ram again!`);
        }
      } else {
        this.carVel = 0;
      }
    } else if (nextZ > 3.5) {
      this.carVel = 0;
    } else {
      this.world.carGroup.position.z = nextZ;
    }

    this.world.carWheels.forEach((w) => {
      w.rotation.x -= this.carVel * dt * 2;
    });
    this.playerPos.set(this.world.carGroup.position.x - 0.4, -3.5, this.world.carGroup.position.z + 0.2);

    // Check running over Granny in Garage!
    if (Math.abs(this.carVel) > 2.5 && this.ai.grannyPos.distanceTo(this.world.carGroup.position) < 2.5) {
      this.ai.stunGranny(false);
      this.showSubtitle('Hit Granny with the car!');
    }
  }

  private updatePlayerMovement(dt: number) {
    let moveFwd = this.joyMove.y;
    let moveRight = this.joyMove.x;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveFwd += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveFwd -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveRight += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveRight -= 1;

    const len = Math.hypot(moveFwd, moveRight);
    if (len > 1) {
      moveFwd /= len;
      moveRight /= len;
    }

    if (len > 0.05) {
      const dayLimpScale = this.day >= 2 ? 1 - (this.day - 1) * 0.04 : 1;
      const baseSpeed = this.isCrouching ? PLAYER_CROUCH_SPEED : PLAYER_WALK_SPEED;
      const speed = baseSpeed * dayLimpScale;

      _fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _vecA.set(0, 0, 0).addScaledVector(_fwd, moveFwd * speed * dt).addScaledVector(_right, moveRight * speed * dt);

      const radius = 0.36;
      // Slide X then Z
      const tryX = this.playerPos.x + _vecA.x;
      if (!this.collidesAt(tryX, this.playerPos.y, this.playerPos.z, radius)) {
        this.playerPos.x = tryX;
      }
      const tryZ = this.playerPos.z + _vecA.z;
      if (!this.collidesAt(this.playerPos.x, this.playerPos.y, tryZ, radius)) {
        this.playerPos.z = tryZ;
      }

      // Smooth stair/floor Y interpolation
      const targetY = this.getFloorHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetY, 16, dt);

      // Head bob & footsteps
      this.headBobPhase += dt * speed * 2.1;
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0 && !this.isCrouching) {
        this.footstepTimer = 0.44;
        const inWater = this.inZone(this.playerPos, this.world.sewerWaterZone);
        this.audio.playFootstep(undefined, false, inWater);
        if (inWater) this.emitNoise(this.playerPos, 1, 'Water splash');
      }

      // Creaking floors check
      if (this.creakCooldown > 0) this.creakCooldown -= dt;
      if (this.creakCooldown <= 0 && !this.isCrouching) {
        for (const cz of this.world.creakZones) {
          if (
            Math.abs(this.playerPos.y - cz.y) < 0.6 &&
            this.playerPos.x >= cz.minX &&
            this.playerPos.x <= cz.maxX &&
            this.playerPos.z >= cz.minZ &&
            this.playerPos.z <= cz.maxZ
          ) {
            this.creakCooldown = 2.4;
            this.audio.playCreak(this.playerPos);
            this.emitNoise(this.playerPos, 2, 'Creaking floor');
            break;
          }
        }
      }

      // Unstable flooring check (Secret Area)
      const uf = this.world.unstableFloorZone;
      if (
        !this.plankPlaced &&
        Math.abs(this.playerPos.y - 1.75) < 0.6 &&
        this.playerPos.x >= uf.minX &&
        this.playerPos.x <= uf.maxX &&
        this.playerPos.z >= uf.minZ &&
        this.playerPos.z <= uf.maxZ
      ) {
        this.showSubtitle('Floor collapsed!');
        this.handlePlayerCaught('Unstable Floor Fall');
      }
    }
  }

  private getFloorHeightAt(x: number, z: number, currY: number): number {
    for (const s of this.world.stairs) {
      const yMin = Math.min(s.yStart, s.yEnd) - 0.8;
      const yMax = Math.max(s.yStart, s.yEnd) + 0.8;
      if (currY >= yMin && currY <= yMax && x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        // Spider trapdoor must be unlocked & open to descend
        if (s.id === 'ladder_spider_cellar') {
          const td = this.world.doors.get('spider_trapdoor');
          if (!td?.isOpen && currY > -1.0) return 0;
        }
        const t = THREE.MathUtils.clamp((z - s.minZ) / (s.maxZ - s.minZ), 0, 1);
        return s.dir === 1 ? THREE.MathUtils.lerp(s.yStart, s.yEnd, t) : THREE.MathUtils.lerp(s.yEnd, s.yStart, t);
      }
    }

    // Snap to closest valid floor tier
    if (currY > 5.2) return 7.0;
    if (currY > 2.5) return 3.5;
    if (currY > 0.8 && x < -10.5) return 1.75;
    if (currY > -1.8) return 0.0;
    if (currY > -4.0 && x > -11.5) return -3.5;
    if (currY > -5.5 && x <= -11.5) return -4.5;
    return -6.8;
  }

  private collidesAt(x: number, y: number, z: number, r: number): boolean {
    const pMinY = y + 0.25;
    const pMaxY = y + (this.isCrouching ? 0.8 : 1.6);

    for (const c of this.world.colliders) {
      if (c.tag?.startsWith('door_')) {
        const d = this.world.doors.get(c.tag.slice(5));
        if (d?.isOpen) continue;
      }
      if (pMaxY > c.minY && pMinY < c.maxY) {
        if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
          return true;
        }
      }
    }
    return false;
  }

  private inZone(p: THREE.Vector3, z: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }) {
    return p.x >= z.minX && p.x <= z.maxX && p.y >= z.minY && p.y <= z.maxY && p.z >= z.minZ && p.z <= z.maxZ;
  }

  private updateRaycastPrompt() {
    this.currentTarget = null;
    if (this.isHiding || this.inCar) return;

    this.raycaster.setFromCamera(this.centerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);

    for (const h of hits) {
      if (h.distance > 2.8) break;
      let curr: THREE.Object3D | null = h.object;
      while (curr) {
        if (curr.userData?.worldItemUid) {
          const item = this.items.find((i) => i.uid === curr!.userData.worldItemUid);
          if (item && !item.pickedUp && !item.consumed) {
            this.currentTarget = {
              type: 'item',
              obj: item,
              prompt: `Pick up ${ITEM_DEFS[item.id].name}`,
            };
            return;
          }
        }
        if (curr.userData?.specialTag) {
          this.currentTarget = {
            type: 'special',
            obj: curr.userData.specialTag,
            prompt: this.getSpecialPrompt(curr.userData.specialTag),
          };
          return;
        }
        curr = curr.parent;
      }

      // Check doors (including lock visuals tagged with doorId)
      const directDoorId = h.object.userData?.doorId as string | undefined;
      if (directDoorId && this.world.doors.has(directDoorId)) {
        const d = this.world.doors.get(directDoorId)!;
        this.currentTarget = {
          type: 'door',
          obj: directDoorId,
          prompt: d.lockedBy ? `${d.label} (Locked)` : d.isOpen ? `Close ${d.label}` : `Open ${d.label}`,
        };
        return;
      }
      for (const [id, d] of this.world.doors.entries()) {
        if (h.object === d.mesh || d.pivot.children.includes(h.object)) {
          this.currentTarget = {
            type: 'door',
            obj: id,
            prompt: d.lockedBy ? `${d.label} (Locked)` : d.isOpen ? `Close ${d.label}` : `Open ${d.label}`,
          };
          return;
        }
      }

      // Check hiding spots
      for (const hs of this.world.hidingSpots) {
        if (h.object === hs.mesh) {
          this.currentTarget = { type: 'hide', obj: hs, prompt: hs.label };
          return;
        }
      }
    }
  }

  private getSpecialPrompt(tag: string): string {
    switch (tag) {
      case 'piano': return 'Play Piano (Noise!)';
      case 'bookshelf_lever': return 'Pull Bookshelf Lever';
      case 'lectern': return 'Place Old Book on Lectern';
      case 'crib': return 'Place Teddy in Crib';
      case 'jail_vent': return 'Cut Ventilator Wires';
      case 'well': return this.wellHasHandle ? 'Crank Well Bucket' : 'Attach Winch Handle';
      case 'cogwheel_safe': return 'Cogwheel Safe';
      case 'guillotine': return this.guillotineHasMelon ? 'Pull Guillotine Lever' : 'Place Melon';
      case 'backyard_switch': return 'Backyard Switch Panel';
      case 'basement_safe': return 'Basement Safe';
      case 'pipe_safe': return 'Pipe Room Safe';
      case 'circuit_breaker': return 'Circuit Breaker';
      case 'shotgun_workbench': return 'Shotgun Workbench';
      case 'car_trunk': return 'Car Trunk';
      case 'car_hood': return 'Car Engine Hood';
      case 'car_body': return 'Car Driver Seat / Fuel';
      case 'escape_pipe': return 'Escape Pipe';
      case 'wheel_crank_stub': return 'Wheel Crank Stub';
      case 'chest_1': return 'Numbered Chest #1';
      case 'chest_2': return 'Numbered Chest #2';
      case 'crow_cage': return 'Crow Cage';
      case 'attic_spider': return 'Giant Spider';
      case 'plank_bridge_zone': return 'Place Plank Bridge';
      default: return 'Interact';
    }
  }

  private emitHud() {
    let mainLeft = 0;
    this.world?.mainDoorLocks.forEach((v) => {
      if (!v.unlocked) mainLeft++;
    });
    const carPartsInstalled =
      Number(this.carBatteryInstalled) +
      Number(this.carEngineInstalled) +
      Number(this.carSparkInstalled) +
      Number(this.carBoltsLeft === 0) +
      Number(this.carFueled);
    const pipeLocksLeft = Number(!this.pipeLocks.rusty) + Number(!this.pipeLocks.chain) + Number(!this.pipeLocks.stick);

    const portraitWarning = window.innerHeight > window.innerWidth && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    this.onHudUpdate({
      phase: this.phase,
      day: this.day,
      maxDays: this.maxDays,
      bonusDayUnlocked: this.bonusDayUnlocked,
      heldItem: this.heldItem
        ? { id: this.heldItem.id, name: ITEM_DEFS[this.heldItem.id].name, ammo: this.heldItem.ammo }
        : null,
      promptText: this.currentTarget?.prompt ?? null,
      subtitleText: this.subtitleText,
      isCrouching: this.isCrouching,
      isHiding: this.isHiding,
      trappedInBearTrap: Boolean(this.trappedInBearTrapId),
      trapEscapeProgress: this.trapEscapeProgress,
      inCar: this.inCar,
      carStarted: this.carStarted,
      carWallHits: this.carWallHits,
      grannyStunRemaining: this.ai?.grannyState === 'KNOCKED_OUT' ? Math.ceil(this.ai.stunRemaining) : 0,
      grannyRage: this.ai?.rageMode ?? false,
      isChased: this.ai?.grannyState === 'CHASE',
      endingType: this.endingType,
      caughtReason: this.caughtReason,
      canFireHeldWeapon: Boolean(
        this.heldItem && ['shotgun', 'crossbow', 'pepper_spray'].includes(this.heldItem.id)
      ),
      needsLandscapeWarning: portraitWarning,
      presetId: this.presetId,
      safeChestNumber: this.safeChestNumber,
      escapeProgress: {
        mainDoorLocksLeft: mainLeft,
        carPartsInstalled,
        pipeLocksLeft,
      },
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyG' || e.code === 'KeyQ') this.dropHeldItem();
    if (e.code === 'KeyC' || e.code === 'ControlLeft') this.toggleCrouch();
    if (e.code === 'Escape') {
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
    }
    if (e.code === 'KeyR' && (this.isHiding || this.inCar)) this.exitHideOrCar();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.emitHud();
  };

  private onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.renderer.domElement && this.phase === 'playing') {
      this.addLookDelta(e.movementX, e.movementY);
    }
  };

  private onCanvasClick = () => {
    this.audio.unlock();
    if (this.phase === 'playing' && !('ontouchstart' in window)) {
      this.renderer.domElement.requestPointerLock?.();
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('click', this.onCanvasClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.mats?.disposables.forEach((d) => d.dispose());
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
