import * as THREE from 'three';

export type Difficulty = 'practice' | 'easy' | 'normal' | 'hard' | 'extreme';
export type QualityLevel = 'low' | 'medium' | 'high';
export type GamePhase =
  | 'menu'
  | 'day_intro'
  | 'playing'
  | 'paused'
  | 'caught_cutscene'
  | 'ending_cutscene'
  | 'gameover';

export type EndingType =
  | 'main_door'
  | 'secret_teddy'
  | 'car'
  | 'escape_pipe'
  | 'practice';

export interface GameOptions {
  difficulty: Difficulty;
  darker: boolean;
  extraLocks: boolean;
  nightmare: boolean;
  quality: QualityLevel;
  musicVolume: number; // 0..1
  sensitivity: number; // 0.3..2.5
}

export interface DifficultySpec {
  id: Difficulty;
  label: string;
  desc: string;
  grannySpeed: number; // units/s (player walk = 6.0)
  spiderMomSpeed: number;
  basicStunSec: number;
  extendedStunSec: number;
  creakingFloors: boolean;
  extremeBlockedTunnel: boolean;
  bonusDayAllowed: boolean;
  defaultExtraLocks: ('numeric' | 'battery' | 'switch')[];
}

export const PLAYER_WALK_SPEED = 6.0;
export const PLAYER_CROUCH_SPEED = 3.3;

export const DIFFICULTY_SPECS: Record<Difficulty, DifficultySpec> = {
  practice: {
    id: 'practice',
    label: 'Practice',
    desc: 'Granny is not home. Explore and learn the escape routes.',
    grannySpeed: 0,
    spiderMomSpeed: 0,
    basicStunSec: 120,
    extendedStunSec: 150,
    creakingFloors: true,
    extremeBlockedTunnel: false,
    bonusDayAllowed: true,
    defaultExtraLocks: ['numeric'],
  },
  easy: {
    id: 'easy',
    label: 'Easy',
    desc: 'Granny moves slower. No creaking floors. 2 min stun.',
    grannySpeed: 3.0,
    spiderMomSpeed: 3.2,
    basicStunSec: 120,
    extendedStunSec: 150,
    creakingFloors: false,
    extremeBlockedTunnel: false,
    bonusDayAllowed: true,
    defaultExtraLocks: [],
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    desc: 'Standard Granny experience. Creaking floors enabled.',
    grannySpeed: 4.3,
    spiderMomSpeed: 4.4,
    basicStunSec: 60,
    extendedStunSec: 90,
    creakingFloors: true,
    extremeBlockedTunnel: false,
    bonusDayAllowed: true,
    defaultExtraLocks: ['numeric'],
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    desc: 'Granny is fast. Extra door locks. No bonus day.',
    grannySpeed: 5.0,
    spiderMomSpeed: 5.1,
    basicStunSec: 30,
    extendedStunSec: 60,
    creakingFloors: true,
    extremeBlockedTunnel: false,
    bonusDayAllowed: false,
    defaultExtraLocks: ['numeric', 'battery'],
  },
  extreme: {
    id: 'extreme',
    label: 'Extreme',
    desc: 'Granny is faster than you. Darker fog forced. All locks.',
    grannySpeed: 7.0,
    spiderMomSpeed: 6.4,
    basicStunSec: 15,
    extendedStunSec: 30,
    creakingFloors: true,
    extremeBlockedTunnel: true,
    bonusDayAllowed: false,
    defaultExtraLocks: ['numeric', 'battery', 'switch'],
  },
};

export type ItemId =
  | 'master_key'
  | 'padlock_key'
  | 'padlock_code'
  | 'battery'
  | 'hammer'
  | 'cutting_pliers'
  | 'screwdriver'
  | 'safe_key'
  | 'special_key'
  | 'remote_control'
  | 'playhouse_key'
  | 'orange_cogwheel'
  | 'red_cogwheel'
  | 'winch_handle'
  | 'melon'
  | 'car_key'
  | 'car_battery'
  | 'engine_part'
  | 'spark_plug'
  | 'wrench'
  | 'gasoline_can'
  | 'spider_key'
  | 'wheel_crank'
  | 'rusty_padlock_key'
  | 'chain_cutter'
  | 'wooden_stick'
  | 'shotgun'
  | 'shotgun_buttstock'
  | 'shotgun_trigger'
  | 'shotgun_barrel'
  | 'shotgun_ammo'
  | 'crossbow'
  | 'tranquilizer_dart'
  | 'freeze_trap'
  | 'pepper_spray'
  | 'book'
  | 'birdseed'
  | 'meat'
  | 'teddy'
  | 'painting_1'
  | 'painting_2'
  | 'painting_3'
  | 'painting_4'
  | 'plank'
  | 'grey_vase'
  | 'blue_vase'
  | 'chest_code';

export interface ItemDefinition {
  id: ItemId;
  name: string;
  noiseLevel: 'low' | 'medium' | 'high';
  noiseRadius: number;
  color: number;
  accentColor?: number;
  shape: 'key' | 'tool' | 'gun' | 'box' | 'round' | 'book' | 'plank' | 'paper' | 'teddy' | 'spray' | 'part';
  isBreakableVase?: boolean;
  canDisarmBearTrap?: boolean;
}

export interface WorldItem {
  uid: string;
  id: ItemId;
  mesh: THREE.Group;
  position: THREE.Vector3;
  pickedUp: boolean;
  consumed: boolean;
  lockedInside?: string; // container/lock id if protected (e.g. high_shelf, crow_cage, melon)
  velocityY: number;
  falling: boolean;
  ammo?: number; // for shotgun (0..2) or crossbow (0..1)
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface StairZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z';
  dir: 1 | -1; // +1 means y increases along +axis
}

export interface CreakZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  extremeOnly?: boolean;
}

export interface HidingSpot {
  id: string;
  label: string;
  type: 'bed' | 'wardrobe' | 'cupboard' | 'car';
  hidePos: THREE.Vector3;
  hideYaw: number;
  exitPos: THREE.Vector3;
  requiresClosedDoor?: boolean;
  doorRefId?: string;
  mesh?: THREE.Object3D;
  isSpiderCellar?: boolean;
}

export interface DoorObject {
  id: string;
  label: string;
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  closedAngle: number;
  openAngle: number;
  currentAngle: number;
  isOpen: boolean;
  lockedBy?: string;
  isGrannyPassableWhenLocked?: boolean;
  colliderBox?: AABB;
  axis: 'y' | 'x';
  isSliding?: boolean;
  closedPos?: THREE.Vector3;
  openOffset?: THREE.Vector3;
}

export interface InteractableTarget {
  id: string;
  mesh: THREE.Object3D;
  getPrompt: () => string | null;
  onInteract: () => void;
  range?: number;
}

export interface NoiseEvent {
  position: THREE.Vector3;
  priority: number; // 1 = low, 2 = medium, 3 = high (gunshot/alarm/bell)
  label: string;
  timestamp: number;
}

export interface HUDState {
  phase: GamePhase;
  day: number;
  maxDays: number;
  bonusDayUnlocked: boolean;
  heldItem: { id: ItemId; name: string; ammo?: number } | null;
  promptText: string | null;
  subtitleText: string | null;
  isCrouching: boolean;
  isHiding: boolean;
  trappedInBearTrap: boolean;
  trapEscapeProgress: number; // 0..1
  inCar: boolean;
  carStarted: boolean;
  carWallHits: number;
  grannyStunRemaining: number;
  grannyRage: boolean;
  isChased: boolean;
  endingType: EndingType | null;
  caughtReason: string | null;
  canFireHeldWeapon: boolean;
  needsLandscapeWarning: boolean;
  presetId: number;
  safeChestNumber: 1 | 2;
  escapeProgress: {
    mainDoorLocksLeft: number;
    carPartsInstalled: number;
    pipeLocksLeft: number;
  };
}
