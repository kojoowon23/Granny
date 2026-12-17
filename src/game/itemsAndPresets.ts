import * as THREE from 'three';
import {
  ItemDefinition,
  ItemId,
  WorldItem,
} from './types';
import { BuiltWorld } from './mapBuilder';

export const ITEM_DEFS: Record<ItemId, ItemDefinition> = {
  master_key: { id: 'master_key', name: 'Master Key', noiseLevel: 'medium', noiseRadius: 16, color: 0xd9a83b, shape: 'key', canDisarmBearTrap: true },
  padlock_key: { id: 'padlock_key', name: 'Padlock Key', noiseLevel: 'medium', noiseRadius: 16, color: 0xb9933c, shape: 'key', canDisarmBearTrap: true },
  padlock_code: { id: 'padlock_code', name: 'Padlock Code', noiseLevel: 'low', noiseRadius: 8, color: 0xe6dec8, shape: 'paper', canDisarmBearTrap: true },
  battery: { id: 'battery', name: 'Battery', noiseLevel: 'medium', noiseRadius: 15, color: 0x2d7a47, accentColor: 0xc29b45, shape: 'box', canDisarmBearTrap: true },
  hammer: { id: 'hammer', name: 'Hammer', noiseLevel: 'high', noiseRadius: 28, color: 0x6b472b, accentColor: 0x8b959e, shape: 'tool', canDisarmBearTrap: true },
  cutting_pliers: { id: 'cutting_pliers', name: 'Cutting Pliers', noiseLevel: 'medium', noiseRadius: 16, color: 0xa83232, accentColor: 0x99a0a8, shape: 'tool', canDisarmBearTrap: true },
  screwdriver: { id: 'screwdriver', name: 'Screwdriver', noiseLevel: 'medium', noiseRadius: 15, color: 0xcc7b29, accentColor: 0xaab4be, shape: 'tool', canDisarmBearTrap: true },
  safe_key: { id: 'safe_key', name: 'Safe Key', noiseLevel: 'medium', noiseRadius: 16, color: 0xa8a8b2, shape: 'key', canDisarmBearTrap: true },
  special_key: { id: 'special_key', name: 'Special Key', noiseLevel: 'medium', noiseRadius: 16, color: 0x7b5230, shape: 'key', canDisarmBearTrap: true },
  remote_control: { id: 'remote_control', name: 'Remote Control', noiseLevel: 'low', noiseRadius: 10, color: 0x25272b, accentColor: 0xbb2222, shape: 'box', canDisarmBearTrap: true },
  playhouse_key: { id: 'playhouse_key', name: 'Playhouse Key', noiseLevel: 'medium', noiseRadius: 16, color: 0x5288b5, shape: 'key', canDisarmBearTrap: true },
  orange_cogwheel: { id: 'orange_cogwheel', name: 'Orange Cogwheel', noiseLevel: 'medium', noiseRadius: 18, color: 0xd96b27, shape: 'round', canDisarmBearTrap: true },
  red_cogwheel: { id: 'red_cogwheel', name: 'Red Cogwheel', noiseLevel: 'medium', noiseRadius: 18, color: 0xb02828, shape: 'round', canDisarmBearTrap: true },
  winch_handle: { id: 'winch_handle', name: 'Winch Handle', noiseLevel: 'medium', noiseRadius: 16, color: 0x6f767d, shape: 'tool', canDisarmBearTrap: true },
  melon: { id: 'melon', name: 'Melon', noiseLevel: 'high', noiseRadius: 24, color: 0x2b6e31, accentColor: 0x16401b, shape: 'round', canDisarmBearTrap: true },
  car_key: { id: 'car_key', name: 'Car Key', noiseLevel: 'medium', noiseRadius: 16, color: 0x3a3f47, accentColor: 0xc8ccd4, shape: 'key', canDisarmBearTrap: true },
  car_battery: { id: 'car_battery', name: 'Car Battery', noiseLevel: 'high', noiseRadius: 26, color: 0x22252b, accentColor: 0xcc3333, shape: 'box', canDisarmBearTrap: true },
  engine_part: { id: 'engine_part', name: 'Engine Part', noiseLevel: 'high', noiseRadius: 26, color: 0x6d747c, accentColor: 0x33373c, shape: 'part', canDisarmBearTrap: true },
  spark_plug: { id: 'spark_plug', name: 'Spark Plug', noiseLevel: 'medium', noiseRadius: 14, color: 0xd8dce0, accentColor: 0x6e757d, shape: 'part', canDisarmBearTrap: true },
  wrench: { id: 'wrench', name: 'Wrench', noiseLevel: 'high', noiseRadius: 24, color: 0x9aa2ab, shape: 'tool', canDisarmBearTrap: true },
  gasoline_can: { id: 'gasoline_can', name: 'Gasoline Can', noiseLevel: 'high', noiseRadius: 26, color: 0xb82424, accentColor: 0xd4a638, shape: 'box', canDisarmBearTrap: true },
  spider_key: { id: 'spider_key', name: 'Spider Key', noiseLevel: 'medium', noiseRadius: 16, color: 0x5c2222, accentColor: 0x999ea6, shape: 'key', canDisarmBearTrap: true },
  wheel_crank: { id: 'wheel_crank', name: 'Wheel Crank', noiseLevel: 'medium', noiseRadius: 18, color: 0x803828, shape: 'round', canDisarmBearTrap: true },
  rusty_padlock_key: { id: 'rusty_padlock_key', name: 'Rusty Padlock Key', noiseLevel: 'medium', noiseRadius: 16, color: 0x7c4529, shape: 'key', canDisarmBearTrap: true },
  chain_cutter: { id: 'chain_cutter', name: 'Chain Cutter', noiseLevel: 'medium', noiseRadius: 18, color: 0x355c87, accentColor: 0x8f979e, shape: 'tool', canDisarmBearTrap: true },
  wooden_stick: { id: 'wooden_stick', name: 'Wooden Stick', noiseLevel: 'medium', noiseRadius: 14, color: 0x6b472a, shape: 'plank', canDisarmBearTrap: true },
  shotgun: { id: 'shotgun', name: 'Shotgun', noiseLevel: 'high', noiseRadius: 40, color: 0x4d311b, accentColor: 0x32363b, shape: 'gun', canDisarmBearTrap: false },
  shotgun_buttstock: { id: 'shotgun_buttstock', name: 'Shotgun Buttstock', noiseLevel: 'medium', noiseRadius: 16, color: 0x5c3a1e, shape: 'part', canDisarmBearTrap: true },
  shotgun_trigger: { id: 'shotgun_trigger', name: 'Shotgun Trigger', noiseLevel: 'medium', noiseRadius: 16, color: 0x42474d, shape: 'part', canDisarmBearTrap: true },
  shotgun_barrel: { id: 'shotgun_barrel', name: 'Shotgun Barrel', noiseLevel: 'medium', noiseRadius: 18, color: 0x363a40, shape: 'part', canDisarmBearTrap: true },
  shotgun_ammo: { id: 'shotgun_ammo', name: 'Shotgun Ammo', noiseLevel: 'low', noiseRadius: 10, color: 0xa62626, accentColor: 0xc29b45, shape: 'box', canDisarmBearTrap: true },
  crossbow: { id: 'crossbow', name: 'Crossbow', noiseLevel: 'low', noiseRadius: 12, color: 0x52341c, accentColor: 0x6e7680, shape: 'gun', canDisarmBearTrap: false },
  tranquilizer_dart: { id: 'tranquilizer_dart', name: 'Tranquilizer Dart', noiseLevel: 'low', noiseRadius: 6, color: 0x32a852, accentColor: 0xb0b8c0, shape: 'part', canDisarmBearTrap: true },
  freeze_trap: { id: 'freeze_trap', name: 'Freeze Trap', noiseLevel: 'medium', noiseRadius: 18, color: 0x4ba3c3, accentColor: 0x2f434a, shape: 'round', canDisarmBearTrap: false },
  pepper_spray: { id: 'pepper_spray', name: 'Pepper Spray', noiseLevel: 'low', noiseRadius: 10, color: 0xc43525, accentColor: 0x1e2024, shape: 'spray', canDisarmBearTrap: true },
  book: { id: 'book', name: 'Old Book', noiseLevel: 'medium', noiseRadius: 15, color: 0x4f2323, accentColor: 0xd4c8a9, shape: 'book', canDisarmBearTrap: true },
  birdseed: { id: 'birdseed', name: 'Birdseed', noiseLevel: 'medium', noiseRadius: 14, color: 0x8f7446, shape: 'box', canDisarmBearTrap: true },
  meat: { id: 'meat', name: 'Raw Meat', noiseLevel: 'medium', noiseRadius: 14, color: 0x8f2424, accentColor: 0xd9b8b8, shape: 'part', canDisarmBearTrap: true },
  teddy: { id: 'teddy', name: 'Teddy', noiseLevel: 'low', noiseRadius: 10, color: 0x704d2c, accentColor: 0x992222, shape: 'teddy', canDisarmBearTrap: false },
  painting_1: { id: 'painting_1', name: 'Piece of a Painting (1/4)', noiseLevel: 'low', noiseRadius: 10, color: 0x856644, shape: 'plank', canDisarmBearTrap: true },
  painting_2: { id: 'painting_2', name: 'Piece of a Painting (2/4)', noiseLevel: 'low', noiseRadius: 10, color: 0x7a5c3c, shape: 'plank', canDisarmBearTrap: true },
  painting_3: { id: 'painting_3', name: 'Piece of a Painting (3/4)', noiseLevel: 'low', noiseRadius: 10, color: 0x6e5134, shape: 'plank', canDisarmBearTrap: true },
  painting_4: { id: 'painting_4', name: 'Piece of a Painting (4/4)', noiseLevel: 'low', noiseRadius: 10, color: 0x63482d, shape: 'plank', canDisarmBearTrap: true },
  plank: { id: 'plank', name: 'Wooden Plank', noiseLevel: 'high', noiseRadius: 22, color: 0x6b4d31, shape: 'plank', canDisarmBearTrap: true },
  grey_vase: { id: 'grey_vase', name: 'Grey Vase', noiseLevel: 'high', noiseRadius: 34, color: 0x74797d, shape: 'round', isBreakableVase: true, canDisarmBearTrap: true },
  blue_vase: { id: 'blue_vase', name: 'Blue Vase', noiseLevel: 'high', noiseRadius: 34, color: 0x38587a, shape: 'round', isBreakableVase: true, canDisarmBearTrap: true },
  chest_code: { id: 'chest_code', name: 'Chest Code Note', noiseLevel: 'low', noiseRadius: 6, color: 0xe6dec8, shape: 'paper', canDisarmBearTrap: true },
};

// 5 Cyclical-Dependency-Free Presets matching GDD
export const PRESET_TABLES: Record<number, Partial<Record<ItemId, string>>> = {
  1: {
    hammer: 'Backyard_Well',
    cutting_pliers: 'Bedroom2_LeftDrawer',
    padlock_key: 'PipeRoom_ScrewdriverSafe',
    master_key: 'Car_Trunk',
    car_key: 'Basement_Safe',
    safe_key: 'Jail_Ventilator',
    padlock_code: 'SpecialRoom_Cabinet',
    battery: 'Bedroom1_Wardrobe',
    playhouse_key: 'Kitchen_Cupboard2',
    orange_cogwheel: 'SpiderCellar_DrainBars',
    red_cogwheel: 'Nursery_RightDrawer',
    melon: 'SpiderCellar_Cupboard4',
    winch_handle: 'NumberedChests_Correct',
    remote_control: 'AbandonedKitchen_CrowCage',
    special_key: 'Kitchen_Cabinet_Shelf2',
    wheel_crank: 'HiddenCloset_TeddyShelf',
    chain_cutter: 'StairCloset_Floor',
    rusty_padlock_key: 'CogwheelSafe',
    wooden_stick: 'Playhouse_RoofOrShed',
    spider_key: 'DiningRoom_Showcase',
    shotgun_buttstock: 'Garage_Shelf',
    shotgun_trigger: 'Garage_Barrel',
    shotgun_barrel: 'Shed_Table',
    crossbow: 'Bookshelf_Secret',
    freeze_trap: 'Study_Desk',
    car_battery: 'Bathroom_Sink',
    engine_part: 'LivingRoom_Table',
    spark_plug: 'Attic_Mannequin',
    wrench: 'Guillotine_Melon',
    gasoline_can: 'Sewer_Cell',
    book: 'Starting_Bedroom_Drawer',
    birdseed: 'Foyer_Table',
    meat: 'Kitchen_Cupboard2',
    shotgun_ammo: 'Garage_Barrel',
    tranquilizer_dart: 'Bookshelf_Secret',
    painting_1: 'LivingRoom_Table',
    painting_2: 'Bedroom2_LeftDrawer',
    painting_3: 'Attic_Mannequin',
    painting_4: 'Shed_Table',
    plank: 'Starting_Bedroom_Drawer',
  },
  2: {
    hammer: 'Kitchen_Cupboard2',
    cutting_pliers: 'Study_Desk',
    padlock_key: 'Basement_Safe',
    master_key: 'Guillotine_Melon',
    car_key: 'DiningRoom_Showcase',
    safe_key: 'Backyard_Well',
    padlock_code: 'AbandonedKitchen_CrowCage',
    battery: 'PipeRoom_ScrewdriverSafe',
    playhouse_key: 'Bedroom2_LeftDrawer',
    orange_cogwheel: 'Jail_Ventilator',
    red_cogwheel: 'Garage_Shelf',
    melon: 'SpecialRoom_Cabinet',
    winch_handle: 'Bedroom1_Wardrobe',
    remote_control: 'NumberedChests_Correct',
    special_key: 'Shed_Table',
    wheel_crank: 'SpiderCellar_DrainBars',
    chain_cutter: 'Car_Trunk',
    rusty_padlock_key: 'Nursery_RightDrawer',
    wooden_stick: 'CogwheelSafe',
    spider_key: 'HiddenCloset_TeddyShelf',
    shotgun_buttstock: 'Shed_Table',
    shotgun_trigger: 'Garage_Shelf',
    shotgun_barrel: 'Garage_Barrel',
    crossbow: 'SpecialRoom_Cabinet',
    freeze_trap: 'Foyer_Table',
    car_battery: 'Attic_Mannequin',
    engine_part: 'Bathroom_Sink',
    spark_plug: 'LivingRoom_Table',
    wrench: 'Kitchen_Cabinet_Shelf2',
    gasoline_can: 'Playhouse_RoofOrShed',
    book: 'Study_Desk',
    birdseed: 'Starting_Bedroom_Drawer',
    meat: 'Sewer_Cell',
    shotgun_ammo: 'Garage_Shelf',
    tranquilizer_dart: 'SpecialRoom_Cabinet',
    painting_1: 'Bathroom_Sink',
    painting_2: 'Foyer_Table',
    painting_3: 'Kitchen_Cabinet_Shelf2',
    painting_4: 'Bedroom1_Wardrobe',
    plank: 'Attic_Mannequin',
  },
  3: {
    hammer: 'Bedroom1_Wardrobe',
    cutting_pliers: 'Foyer_Table',
    padlock_key: 'CogwheelSafe',
    master_key: 'Sewer_Cell',
    car_key: 'Jail_Ventilator',
    safe_key: 'DiningRoom_Showcase',
    padlock_code: 'Car_Trunk',
    battery: 'AbandonedKitchen_CrowCage',
    playhouse_key: 'Study_Desk',
    orange_cogwheel: 'Bathroom_Sink',
    red_cogwheel: 'PipeRoom_ScrewdriverSafe',
    melon: 'Backyard_Well',
    winch_handle: 'LivingRoom_Table',
    remote_control: 'Nursery_RightDrawer',
    special_key: 'Basement_Safe',
    wheel_crank: 'Playhouse_RoofOrShed',
    chain_cutter: 'SpecialRoom_Cabinet',
    rusty_padlock_key: 'NumberedChests_Correct',
    wooden_stick: 'SpiderCellar_Cupboard4',
    spider_key: 'Bedroom2_LeftDrawer',
    shotgun_buttstock: 'Garage_Barrel',
    shotgun_trigger: 'Shed_Table',
    shotgun_barrel: 'Garage_Shelf',
    crossbow: 'HiddenCloset_TeddyShelf',
    freeze_trap: 'Kitchen_Cupboard2',
    car_battery: 'Guillotine_Melon',
    engine_part: 'SpiderCellar_DrainBars',
    spark_plug: 'Starting_Bedroom_Drawer',
    wrench: 'Attic_Mannequin',
    gasoline_can: 'Bookshelf_Secret',
    book: 'Kitchen_Cabinet_Shelf2',
    birdseed: 'Bathroom_Sink',
    meat: 'DiningRoom_Showcase',
    shotgun_ammo: 'Shed_Table',
    tranquilizer_dart: 'HiddenCloset_TeddyShelf',
    painting_1: 'Study_Desk',
    painting_2: 'Garage_Barrel',
    painting_3: 'LivingRoom_Table',
    painting_4: 'Foyer_Table',
    plank: 'Bedroom2_LeftDrawer',
  },
  4: {
    hammer: 'Shed_Table',
    cutting_pliers: 'Bathroom_Sink',
    padlock_key: 'AbandonedKitchen_CrowCage',
    master_key: 'NumberedChests_Correct',
    car_key: 'SpecialRoom_Cabinet',
    safe_key: 'Kitchen_Cupboard2',
    padlock_code: 'Basement_Safe',
    battery: 'Guillotine_Melon',
    playhouse_key: 'Foyer_Table',
    orange_cogwheel: 'Car_Trunk',
    red_cogwheel: 'Backyard_Well',
    melon: 'Bedroom2_LeftDrawer',
    winch_handle: 'Study_Desk',
    remote_control: 'PipeRoom_ScrewdriverSafe',
    special_key: 'DiningRoom_Showcase',
    wheel_crank: 'Nursery_RightDrawer',
    chain_cutter: 'CogwheelSafe',
    rusty_padlock_key: 'SpiderCellar_DrainBars',
    wooden_stick: 'Jail_Ventilator',
    spider_key: 'Bedroom1_Wardrobe',
    shotgun_buttstock: 'Garage_Shelf',
    shotgun_trigger: 'Garage_Barrel',
    shotgun_barrel: 'Playhouse_RoofOrShed',
    crossbow: 'Bookshelf_Secret',
    freeze_trap: 'Attic_Mannequin',
    car_battery: 'SpiderCellar_Cupboard4',
    engine_part: 'HiddenCloset_TeddyShelf',
    spark_plug: 'Kitchen_Cabinet_Shelf2',
    wrench: 'LivingRoom_Table',
    gasoline_can: 'Starting_Bedroom_Drawer',
    book: 'Bedroom1_Wardrobe',
    birdseed: 'Bedroom2_LeftDrawer',
    meat: 'Study_Desk',
    shotgun_ammo: 'Garage_Shelf',
    tranquilizer_dart: 'Bookshelf_Secret',
    painting_1: 'Foyer_Table',
    painting_2: 'Kitchen_Cupboard2',
    painting_3: 'Garage_Barrel',
    painting_4: 'Starting_Bedroom_Drawer',
    plank: 'LivingRoom_Table',
  },
  5: {
    hammer: 'DiningRoom_Showcase',
    cutting_pliers: 'Playhouse_RoofOrShed',
    padlock_key: 'NumberedChests_Correct',
    master_key: 'PipeRoom_ScrewdriverSafe',
    car_key: 'Backyard_Well',
    safe_key: 'Bedroom2_LeftDrawer',
    padlock_code: 'Jail_Ventilator',
    battery: 'Car_Trunk',
    playhouse_key: 'LivingRoom_Table',
    orange_cogwheel: 'Guillotine_Melon',
    red_cogwheel: 'AbandonedKitchen_CrowCage',
    melon: 'Basement_Safe',
    winch_handle: 'SpecialRoom_Cabinet',
    remote_control: 'CogwheelSafe',
    special_key: 'Bedroom1_Wardrobe',
    wheel_crank: 'Kitchen_Cupboard2',
    chain_cutter: 'SpiderCellar_DrainBars',
    rusty_padlock_key: 'HiddenCloset_TeddyShelf',
    wooden_stick: 'Sewer_Cell',
    spider_key: 'Study_Desk',
    shotgun_buttstock: 'Shed_Table',
    shotgun_trigger: 'Garage_Shelf',
    shotgun_barrel: 'Garage_Barrel',
    crossbow: 'Nursery_RightDrawer',
    freeze_trap: 'Bathroom_Sink',
    car_battery: 'Bookshelf_Secret',
    engine_part: 'Attic_Mannequin',
    spark_plug: 'Foyer_Table',
    wrench: 'SpiderCellar_Cupboard4',
    gasoline_can: 'Kitchen_Cabinet_Shelf2',
    book: 'LivingRoom_Table',
    birdseed: 'Attic_Mannequin',
    meat: 'Bathroom_Sink',
    shotgun_ammo: 'Garage_Barrel',
    tranquilizer_dart: 'Nursery_RightDrawer',
    painting_1: 'Kitchen_Cabinet_Shelf2',
    painting_2: 'Study_Desk',
    painting_3: 'Bedroom2_LeftDrawer',
    painting_4: 'Foyer_Table',
    plank: 'Garage_Shelf',
  },
};

export function createItemMesh(id: ItemId): THREE.Group {
  const def = ITEM_DEFS[id];
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: def.color,
    roughness: def.shape === 'key' || def.shape === 'tool' ? 0.35 : 0.75,
    metalness: def.shape === 'key' ? 0.85 : def.shape === 'tool' ? 0.65 : 0.1,
  });
  const accMat = new THREE.MeshStandardMaterial({
    color: def.accentColor ?? 0x222222,
    roughness: 0.4,
    metalness: 0.6,
  });

  if (def.shape === 'key') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12), mainMat);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), mainMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = 0.11;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.015), mainMat);
    tooth.position.set(0.16, -0.02, 0);
    g.add(ring, shaft, tooth);
  } else if (def.shape === 'gun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.32), mainMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.56, 8), accMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.34);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), mainMat);
    grip.position.set(0, -0.08, 0.05);
    g.add(stock, barrel, grip);
  } else if (def.shape === 'tool') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 8), mainMat);
    handle.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), accMat);
    head.position.z = -0.15;
    g.add(handle, head);
  } else if (def.shape === 'round') {
    const r = id === 'melon' ? 0.18 : 0.13;
    const body = new THREE.Mesh(
      id === 'melon' || id.includes('vase') ? new THREE.SphereGeometry(r, 12, 10) : new THREE.CylinderGeometry(r, r, 0.06, 12),
      mainMat
    );
    if (id.includes('vase')) body.scale.set(0.85, 1.4, 0.85);
    g.add(body);
  } else if (def.shape === 'teddy') {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), mainMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), mainMat);
    head.position.y = 0.18;
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), mainMat);
    earL.position.set(-0.08, 0.26, 0);
    const earR = earL.clone();
    earR.position.x = 0.08;
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.04), accMat);
    bow.position.set(0, 0.09, 0.11);
    g.add(torso, head, earL, earR, bow);
  } else if (def.shape === 'plank') {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.72), mainMat);
    g.add(board);
  } else if (def.shape === 'paper') {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.28), mainMat);
    g.add(sheet);
  } else if (def.shape === 'spray') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), mainMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 8), accMat);
    cap.position.y = 0.12;
    g.add(can, cap);
  } else if (def.shape === 'book') {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.32), mainMat);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.3), accMat);
    pages.position.x = 0.01;
    g.add(cover, pages);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), mainMat);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), accMat);
    accent.position.y = 0.11;
    g.add(box, accent);
  }

  return g;
}

export function spawnPresetWorldItems(
  scene: THREE.Scene,
  world: BuiltWorld,
  presetId: number,
  safeChestNumber: 1 | 2
): WorldItem[] {
  const table = PRESET_TABLES[presetId] ?? PRESET_TABLES[1];
  const items: WorldItem[] = [];
  let uidCounter = 0;

  const lockedLocs = new Set([
    'Backyard_Well',
    'PipeRoom_ScrewdriverSafe',
    'Car_Trunk',
    'Basement_Safe',
    'Jail_Ventilator',
    'AbandonedKitchen_CrowCage',
    'CogwheelSafe',
    'Guillotine_Melon',
    'NumberedChests_Correct',
    'Shelf_Above_Kitchen_ShootToDrop',
    'Sewer_Cell',
  ]);

  const spawn = (id: ItemId, locKey: string, overridePos?: THREE.Vector3) => {
    const basePos = overridePos ?? world.spawnPoints[locKey] ?? new THREE.Vector3(0, 0.5, -5);
    const pos = basePos.clone();
    // Slight jitter so items in the same room/table don't overlap identically
    if (!overridePos && locKey !== 'Shelf_Above_Kitchen_ShootToDrop') {
      pos.x += ((uidCounter % 3) - 1) * 0.22;
      pos.z += ((Math.floor(uidCounter / 3) % 3) - 1) * 0.18;
    }
    const mesh = createItemMesh(id);
    mesh.position.copy(pos);
    scene.add(mesh);

    const wItem: WorldItem = {
      uid: `item_${uidCounter++}_${id}`,
      id,
      mesh,
      position: pos,
      pickedUp: false,
      consumed: false,
      lockedInside: lockedLocs.has(locKey) ? locKey : undefined,
      velocityY: 0,
      falling: false,
      ammo: id === 'shotgun' ? 2 : id === 'crossbow' ? 1 : undefined,
    };
    if (locKey === 'NumberedChests_Correct') {
      wItem.position.x = safeChestNumber === 1 ? -2.2 : -4.2;
      wItem.mesh.position.copy(wItem.position);
    }
    mesh.traverse((c) => {
      c.userData.worldItemUid = wItem.uid;
    });
    world.raycastMeshes.push(mesh);
    items.push(wItem);
  };

  // Preset items
  (Object.entries(table) as [ItemId, string][]).forEach(([itemId, locKey]) => {
    spawn(itemId, locKey);
  });

  // Fixed spawns from GDD
  spawn('pepper_spray', 'StairCloset_Shelf');
  spawn('teddy', 'SecretArea_Top_TeddyCloset');
  spawn('screwdriver', 'Shelf_Above_Kitchen_ShootToDrop');
  spawn('chest_code', 'Foyer_Table', new THREE.Vector3(-1.8, 0.65, -4.5));
  spawn('grey_vase', 'Starting_Bedroom_Drawer', new THREE.Vector3(-4.2, 4.35, -7.2));
  spawn('blue_vase', 'DiningRoom_Showcase', new THREE.Vector3(-6.5, 0.95, 2.5));

  return items;
}
