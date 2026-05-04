// ============================================
// BATTLE ROYALE - GAME CONSTANTS (EXPANDED)
// ============================================

export const MAP_SIZE = 1000;
export const HALF_MAP = MAP_SIZE / 2;

// Player
export const PLAYER_SPEED = 12;
export const SPRINT_SPEED = 20;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_RADIUS = 0.4;
export const JUMP_FORCE = 8;
export const GRAVITY = 20;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_SHIELD = 100;
export const PLAYER_START_HEALTH = 100;
export const PLAYER_START_SHIELD = 0;

// Camera
export const CAMERA_DISTANCE = 6;
export const CAMERA_HEIGHT = 3;
export const CAMERA_SENSITIVITY = 0.002;
export const CAMERA_MIN_ANGLE = -0.5;
export const CAMERA_MAX_ANGLE = 1.2;

// Zone
export const ZONE_INITIAL_RADIUS = 480;
export const ZONE_SHRINK_INTERVAL = 30000; // 30 seconds
export const ZONE_SHRINK_SPEED = 0.5;
export const ZONE_DAMAGE = 2; // damage per second outside zone
export const ZONE_MIN_RADIUS = 20;

// Weapons
export interface WeaponDef {
  name: string;
  damage: number;
  fireRate: number; // shots per second
  bulletSpeed: number;
  spread: number; // accuracy spread
  range: number;
  magSize: number;
  reloadTime: number; // seconds
  automatic: boolean;
  color: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const WEAPONS: Record<string, WeaponDef> = {
  pistol: {
    name: 'P92',
    damage: 18,
    fireRate: 4,
    bulletSpeed: 80,
    spread: 0.03,
    range: 50,
    magSize: 15,
    reloadTime: 1.5,
    automatic: false,
    color: '#888888',
    rarity: 'common',
  },
  smg: {
    name: 'UMP45',
    damage: 14,
    fireRate: 12,
    bulletSpeed: 70,
    spread: 0.06,
    range: 35,
    magSize: 30,
    reloadTime: 2.0,
    automatic: true,
    color: '#ffaa00',
    rarity: 'rare',
  },
  ar: {
    name: 'M416',
    damage: 22,
    fireRate: 8,
    bulletSpeed: 90,
    spread: 0.04,
    range: 70,
    magSize: 30,
    reloadTime: 2.2,
    automatic: true,
    color: '#00cc44',
    rarity: 'rare',
  },
  shotgun: {
    name: 'S1897',
    damage: 8, // per pellet, 8 pellets
    fireRate: 1.2,
    bulletSpeed: 60,
    spread: 0.12,
    range: 20,
    magSize: 6,
    reloadTime: 3.0,
    automatic: false,
    color: '#ff4444',
    rarity: 'epic',
  },
  sniper: {
    name: 'AWM',
    damage: 85,
    fireRate: 0.8,
    bulletSpeed: 150,
    spread: 0.005,
    range: 150,
    magSize: 5,
    reloadTime: 3.5,
    automatic: false,
    color: '#aa00ff',
    rarity: 'legendary',
  },
  dmr: {
    name: 'SKS',
    damage: 45,
    fireRate: 3,
    bulletSpeed: 120,
    spread: 0.02,
    range: 100,
    magSize: 10,
    reloadTime: 2.5,
    automatic: false,
    color: '#cc8800',
    rarity: 'epic',
  },
  lmg: {
    name: 'M249',
    damage: 18,
    fireRate: 10,
    bulletSpeed: 85,
    spread: 0.07,
    range: 60,
    magSize: 100,
    reloadTime: 4.0,
    automatic: true,
    color: '#44aa44',
    rarity: 'legendary',
  },
};

export const SHOTGUN_PELLETS = 8;

// Grenades
export const GRENADE_FUSE_TIME = 3.0; // seconds
export const GRENADE_DAMAGE = 80;
export const GRENADE_RADIUS = 12;
export const GRENADE_THROW_FORCE = 25;
export const MAX_GRENADES = 5;

// Bots
export const BOT_COUNT = 49;
export const BOT_SPEED = 7;
export const BOT_SHOOT_RANGE = 40;
export const BOT_ACCURACY = 0.15;
export const BOT_REACTION_TIME = 500; // ms

// Loot
export const LOOT_COUNT = 200;
export const LOOT_RESPAWN_TIME = 60000;

// Buildings
export const BUILDING_COUNT = 55;
export const BUILDING_MIN_SIZE = 5;
export const BUILDING_MAX_SIZE = 20;
export const BUILDING_MIN_HEIGHT = 3;
export const BUILDING_MAX_HEIGHT = 15;

// Trees
export const TREE_COUNT = 250;

// Bush count
export const BUSH_COUNT = 120;

// Cover objects (crates, fences, sandbags)
export const COVER_COUNT = 60;

// Vehicle
export const VEHICLE_SPEED = 30;
export const VEHICLE_ACCELERATION = 15;
export const VEHICLE_HEALTH = 200;
export const VEHICLE_COUNT = 8;

// Parachute
export const PARACHUTE_HEIGHT = 200;
export const PARACHUTE_SPEED = 15;
export const PARACHUTE_FREEFALL_SPEED = 40;

// Supply drop
export const SUPPLY_DROP_INTERVAL = 45000; // ms
export const SUPPLY_DROP_HEIGHT = 200;
export const SUPPLY_DROP_SPEED = 15;

// Kill Feed
export const KILL_FEED_DURATION = 4000;

// Bot names
export const BOT_NAMES = [
  'ShadowBlade', 'NightHawk', 'StormRider', 'ThunderBolt',
  'FrostBite', 'VenomStrike', 'IronClaw', 'DarkViper',
  'BlazeFury', 'GhostRecon', 'SteelWolf', 'PhantomAce',
  'RapidFire', 'ColdSteel', 'WarMachine', 'DeathWish',
  'KillSwitch', 'PredatorX', 'ArcticFox', 'ViperKing',
  'BloodFang', 'ToxicRain', 'SilentKill', 'RazorEdge',
  'OmegaDoom', 'ChaosRider', 'NinjaStar', 'CobraStrike',
  'HellFire', 'DeathSniper', 'WarlordX', 'GhostBlade',
  'DragonHeart', 'IronFist', 'StormBreaker', 'NightStalker',
  'FlameWarden', 'SteelNerve', 'DarkMatter', 'PhoenixRise',
  'WolfPack', 'ThunderClap', 'ShadowFox', 'BladeRunner',
  'CrimsonTide', 'SilverBullet', 'GoldEagle', 'BlackOps',
  'ReconUnit',
];

// Rarity colors
export const RARITY_COLORS: Record<string, string> = {
  common: '#9ca3af',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f59e0b',
};
