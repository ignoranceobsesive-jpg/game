// ============================================
// BATTLE ROYALE - GAME STORE (ZUSTAND) - EXPANDED
// ============================================

import { create } from 'zustand';
import {
  type GameState,
  type PlayerState,
  type BotState,
  type Bullet,
  type Grenade,
  type LootItem,
  type Building,
  type TreeObj,
  type BushObj,
  type CoverObj,
  type VehicleState,
  type SupplyDrop,
  type ZoneState,
  type KillFeedEntry,
  type DamageIndicator,
  type HitMarker,
  type Vector3,
  type WeaponSlot,
} from './types';
import {
  MAP_SIZE, HALF_MAP, PLAYER_START_HEALTH, PLAYER_START_SHIELD,
  ZONE_INITIAL_RADIUS, BOT_COUNT, BOT_NAMES, WEAPONS,
  BUILDING_COUNT, BUILDING_MIN_SIZE, BUILDING_MAX_SIZE,
  BUILDING_MIN_HEIGHT, BUILDING_MAX_HEIGHT, TREE_COUNT, BUSH_COUNT,
  COVER_COUNT, LOOT_COUNT, SHOTGUN_PELLETS, VEHICLE_COUNT,
  GRENADE_FUSE_TIME, GRENADE_DAMAGE, GRENADE_RADIUS, GRENADE_THROW_FORCE,
  MAX_GRENADES, SUPPLY_DROP_INTERVAL, SUPPLY_DROP_HEIGHT, SUPPLY_DROP_SPEED,
} from './constants';
import { getTerrainHeight, terrainNoise } from './terrain';

function randomInRange(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function randomPosition(radius?: number): Vector3 {
  const r = radius || HALF_MAP - 30;
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * r;
  return {
    x: Math.cos(angle) * dist,
    y: 0,
    z: Math.sin(angle) * dist,
  };
}

function generateBuildings(): Building[] {
  const buildings: Building[] = [];
  const colors = ['#8B7355', '#A0522D', '#696969', '#808080', '#B8860B', '#CD853F', '#778899', '#8B8682', '#9E9E9E', '#7A6B5A'];
  const types: Building['type'][] = ['house', 'warehouse', 'tower', 'compound', 'shed', 'store'];

  // Create named locations / POIs (Points of Interest)
  const pois = [
    { name: 'Military Base', x: -200, z: -200, count: 8, type: 'compound' as const },
    { name: 'Ghost Town', x: 200, z: -150, count: 6, type: 'house' as const },
    { name: 'Port', x: -150, z: 200, count: 5, type: 'warehouse' as const },
    { name: 'Shopping District', x: 150, z: 180, count: 7, type: 'store' as const },
    { name: 'Radio Tower', x: 0, z: -300, count: 3, type: 'tower' as const },
    { name: 'Farm', x: -300, z: 0, count: 4, type: 'shed' as const },
    { name: 'City Center', x: 50, z: 50, count: 10, type: 'house' as const },
  ];

  // Generate POI buildings
  for (const poi of pois) {
    for (let i = 0; i < poi.count; i++) {
      const offsetX = randomInRange(-60, 60);
      const offsetZ = randomInRange(-60, 60);
      const pos = { x: poi.x + offsetX, y: 0, z: poi.z + offsetZ };

      let w: number, d: number, h: number;
      let bType: Building['type'] = poi.type;

      switch (bType) {
        case 'compound':
          w = randomInRange(12, 20); d = randomInRange(12, 20); h = randomInRange(6, 12);
          break;
        case 'warehouse':
          w = randomInRange(15, 22); d = randomInRange(10, 16); h = randomInRange(5, 8);
          break;
        case 'tower':
          w = randomInRange(6, 10); d = randomInRange(6, 10); h = randomInRange(12, 18);
          break;
        case 'store':
          w = randomInRange(8, 15); d = randomInRange(8, 12); h = randomInRange(4, 7);
          break;
        case 'shed':
          w = randomInRange(5, 8); d = randomInRange(5, 8); h = randomInRange(3, 5);
          break;
        case 'house':
        default:
          w = randomInRange(6, 12); d = randomInRange(6, 12); h = randomInRange(4, 9);
          break;
      }

      buildings.push({
        id: `building-${buildings.length}`,
        position: pos,
        width: w,
        depth: d,
        height: h,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: bType,
      });
    }
  }

  // Scatter remaining buildings
  const remaining = BUILDING_COUNT - buildings.length;
  for (let i = 0; i < remaining; i++) {
    const pos = randomPosition(HALF_MAP - 30);
    const bType = types[Math.floor(Math.random() * types.length)];
    let w: number, d: number, h: number;

    switch (bType) {
      case 'warehouse':
        w = randomInRange(14, 22); d = randomInRange(10, 16); h = randomInRange(5, 8);
        break;
      case 'tower':
        w = randomInRange(6, 10); d = randomInRange(6, 10); h = randomInRange(10, 16);
        break;
      case 'compound':
        w = randomInRange(12, 18); d = randomInRange(12, 18); h = randomInRange(6, 10);
        break;
      case 'store':
        w = randomInRange(8, 14); d = randomInRange(8, 12); h = randomInRange(4, 7);
        break;
      case 'shed':
        w = randomInRange(5, 8); d = randomInRange(5, 8); h = randomInRange(3, 5);
        break;
      default:
        w = randomInRange(6, 12); d = randomInRange(6, 12); h = randomInRange(4, 9);
        break;
    }

    buildings.push({
      id: `building-${buildings.length}`,
      position: pos,
      width: w,
      depth: d,
      height: h,
      color: colors[Math.floor(Math.random() * colors.length)],
      type: bType,
    });
  }
  return buildings;
}

function generateTrees(): TreeObj[] {
  const trees: TreeObj[] = [];
  for (let i = 0; i < TREE_COUNT; i++) {
    const pos = randomPosition(HALF_MAP - 10);
    const terrainY = getTerrainHeight(pos.x, pos.z);
    if (terrainY < 2) continue; // Skip underwater
    trees.push({
      id: `tree-${i}`,
      position: { x: pos.x, y: 0, z: pos.z },
      scale: randomInRange(0.7, 1.5),
    });
  }
  return trees;
}

function generateBushes(): BushObj[] {
  const bushes: BushObj[] = [];
  for (let i = 0; i < BUSH_COUNT; i++) {
    const pos = randomPosition(HALF_MAP - 10);
    const terrainY = getTerrainHeight(pos.x, pos.z);
    if (terrainY < 2) continue;
    bushes.push({
      id: `bush-${i}`,
      position: { x: pos.x, y: 0, z: pos.z },
      scale: randomInRange(0.5, 1.3),
    });
  }
  return bushes;
}

function generateCover(): CoverObj[] {
  const cover: CoverObj[] = [];
  const types: CoverObj['type'][] = ['crate', 'sandbag', 'barrel', 'wall'];

  for (let i = 0; i < COVER_COUNT; i++) {
    const pos = randomPosition(HALF_MAP - 20);
    const terrainY = getTerrainHeight(pos.x, pos.z);
    if (terrainY < 2) continue;

    // Sometimes cluster near buildings
    cover.push({
      id: `cover-${i}`,
      position: { x: pos.x, y: 0, z: pos.z },
      type: types[Math.floor(Math.random() * types.length)],
      rotation: Math.random() * Math.PI * 2,
      scale: randomInRange(0.6, 1.2),
    });
  }
  return cover;
}

function generateVehicles(): VehicleState[] {
  const vehicles: VehicleState[] = [];
  const types: VehicleState['type'][] = ['sedan', 'buggy', 'truck'];

  // Place vehicles near POIs and roads
  const vehicleSpots = [
    { x: -180, z: -180 }, { x: 180, z: -130 }, { x: -130, z: 180 },
    { x: 130, z: 160 }, { x: 0, z: -260 }, { x: -260, z: 0 },
    { x: 50, z: 50 }, { x: -50, z: -50 },
  ];

  for (let i = 0; i < VEHICLE_COUNT; i++) {
    const spot = vehicleSpots[i % vehicleSpots.length];
    const pos = {
      x: spot.x + randomInRange(-30, 30),
      y: 0,
      z: spot.z + randomInRange(-30, 30),
    };
    vehicles.push({
      id: `vehicle-${i}`,
      position: pos,
      rotation: Math.random() * Math.PI * 2,
      health: 200,
      isOccupied: false,
      driverId: null,
      speed: 0,
      type: types[i % types.length],
    });
  }
  return vehicles;
}

function generateLoot(buildings: Building[]): LootItem[] {
  const loot: LootItem[] = [];
  const weaponTypes = Object.keys(WEAPONS);

  for (let i = 0; i < LOOT_COUNT; i++) {
    const pos = randomPosition(HALF_MAP - 20);

    // Often spawn near buildings
    if (Math.random() < 0.5 && buildings.length > 0) {
      const b = buildings[Math.floor(Math.random() * buildings.length)];
      pos.x = b.position.x + randomInRange(-b.width, b.width);
      pos.z = b.position.z + randomInRange(-b.depth, b.depth);
    }

    const roll = Math.random();
    let type: LootItem['type'];
    let subType: string;
    let rarity: string;

    if (roll < 0.35) {
      type = 'weapon';
      const weaponRoll = Math.random();
      if (weaponRoll < 0.25) subType = 'pistol';
      else if (weaponRoll < 0.4) subType = 'smg';
      else if (weaponRoll < 0.6) subType = 'ar';
      else if (weaponRoll < 0.72) subType = 'shotgun';
      else if (weaponRoll < 0.82) subType = 'sniper';
      else if (weaponRoll < 0.92) subType = 'dmr';
      else subType = 'lmg';
      rarity = WEAPONS[subType]?.rarity || 'common';
    } else if (roll < 0.5) {
      type = 'health';
      subType = Math.random() < 0.5 ? 'medkit' : 'bandage';
      rarity = subType === 'medkit' ? 'rare' : 'common';
    } else if (roll < 0.65) {
      type = 'shield';
      subType = Math.random() < 0.5 ? 'shield50' : 'shield25';
      rarity = subType === 'shield50' ? 'rare' : 'common';
    } else if (roll < 0.85) {
      type = 'ammo';
      subType = 'ammo';
      rarity = 'common';
    } else {
      type = 'grenade';
      subType = 'frag';
      rarity = 'rare';
    }

    loot.push({
      id: `loot-${i}`,
      type,
      subType,
      position: { x: pos.x, y: 0.3, z: pos.z },
      isPicked: false,
      rarity,
    });
  }
  return loot;
}

function generateBots(): BotState[] {
  const bots: BotState[] = [];
  const weaponTypes = ['pistol', 'smg', 'ar', 'shotgun'];

  for (let i = 0; i < BOT_COUNT; i++) {
    const pos = randomPosition(HALF_MAP - 20);
    bots.push({
      id: `bot-${i}`,
      name: BOT_NAMES[i % BOT_NAMES.length],
      position: { x: pos.x, y: 0, z: pos.z },
      rotation: Math.random() * Math.PI * 2,
      health: 100,
      shield: Math.random() < 0.3 ? 50 : 0,
      isAlive: true,
      weapon: weaponTypes[Math.floor(Math.random() * weaponTypes.length)],
      targetId: null,
      lastShotTime: 0,
      state: 'roaming',
      roamTarget: randomPosition(HALF_MAP - 20),
      velocity: { x: 0, y: 0, z: 0 },
      detectionRange: randomInRange(25, 50),
      accuracy: randomInRange(0.08, 0.25),
    });
  }
  return bots;
}

export interface GameStore {
  // Game state
  gameState: GameState;
  setGameState: (state: GameState) => void;

  // Player
  player: PlayerState;
  updatePlayer: (updates: Partial<PlayerState>) => void;

  // Bots
  bots: BotState[];
  updateBot: (id: string, updates: Partial<BotState>) => void;
  damageBot: (id: string, damage: number, attackerId: string) => void;

  // Bullets
  bullets: Bullet[];
  addBullet: (bullet: Bullet) => void;
  removeBullet: (id: string) => void;
  updateBullets: (bullets: Bullet[]) => void;

  // Grenades
  grenades: Grenade[];
  addGrenade: (grenade: Grenade) => void;
  updateGrenade: (id: string, updates: Partial<Grenade>) => void;
  removeGrenade: (id: string) => void;
  explodeGrenade: (id: string) => void;

  // Loot
  loot: LootItem[];
  pickLoot: (id: string) => void;
  addLoot: (items: LootItem[]) => void;

  // Map
  buildings: Building[];
  trees: TreeObj[];
  bushes: BushObj[];
  cover: CoverObj[];

  // Vehicles
  vehicles: VehicleState[];
  updateVehicle: (id: string, updates: Partial<VehicleState>) => void;

  // Supply drops
  supplyDrops: SupplyDrop[];
  addSupplyDrop: (drop: SupplyDrop) => void;
  updateSupplyDrop: (id: string, updates: Partial<SupplyDrop>) => void;

  // Zone
  zone: ZoneState;
  updateZone: (updates: Partial<ZoneState>) => void;

  // Kill feed
  killFeed: KillFeedEntry[];
  addKillFeed: (entry: KillFeedEntry) => void;

  // Damage indicators
  damageIndicators: DamageIndicator[];
  addDamageIndicator: (indicator: DamageIndicator) => void;

  // Hit markers
  hitMarker: HitMarker | null;
  setHitMarker: (marker: HitMarker | null) => void;

  // Alive count
  aliveCount: number;

  // Placement
  placement: number;

  // Camera
  cameraYaw: number;
  cameraPitch: number;
  setCameraYaw: (yaw: number) => void;
  setCameraPitch: (pitch: number) => void;

  // Initialize game
  initGame: () => void;

  // Player shooting
  playerShoot: () => void;
  playerReload: () => void;
  playerSwitchWeapon: (index: number) => void;
  playerPickupLoot: () => void;
  playerThrowGrenade: () => void;
  damagePlayer: (damage: number, attackerId: string) => void;

  // Vehicle interaction
  playerEnterVehicle: (vehicleId: string) => void;
  playerExitVehicle: () => void;

  // Time
  gameStartTime: number;
  gameTime: number;
  setGameTime: (time: number) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  gameState: 'lobby',
  setGameState: (gameState) => set({ gameState }),

  player: {
    id: 'player-0',
    name: 'You',
    position: { x: 0, y: 0, z: 0 },
    rotation: 0,
    health: PLAYER_START_HEALTH,
    shield: PLAYER_START_SHIELD,
    isAlive: true,
    weapons: [null, null],
    activeWeaponIndex: 0,
    kills: 0,
    velocity: { x: 0, y: 0, z: 0 },
    isGrounded: true,
    isSprinting: false,
    isShooting: false,
    isReloading: false,
    reloadTimer: 0,
    lastShotTime: 0,
    currentAmmo: [0, 0],
    grenadeCount: 0,
    isInVehicle: false,
    vehicleId: null,
    isParachuting: false,
    parachuteDeployed: false,
    isAiming: false,
  },
  updatePlayer: (updates) =>
    set((state) => ({ player: { ...state.player, ...updates } })),

  bots: [],
  updateBot: (id, updates) =>
    set((state) => ({
      bots: state.bots.map((b) => (b.id === id ? { ...b, ...updates } : b)),
    })),
  damageBot: (id, damage, attackerId) => {
    const state = get();
    const bot = state.bots.find((b) => b.id === id);
    if (!bot || !bot.isAlive) return;

    let remainingDamage = damage;
    let newShield = bot.shield;
    let newHealth = bot.health;

    if (newShield > 0) {
      const shieldDamage = Math.min(newShield, remainingDamage);
      newShield -= shieldDamage;
      remainingDamage -= shieldDamage;
    }
    newHealth -= remainingDamage;

    if (newHealth <= 0) {
      newHealth = 0;
      const killerName = attackerId === 'player-0' ? 'You' : state.bots.find(b => b.id === attackerId)?.name || 'Unknown';
      const victimName = bot.name;
      const weaponName = attackerId === 'player-0'
        ? (state.player.weapons[state.player.activeWeaponIndex]?.type || 'pistol')
        : (state.bots.find(b => b.id === attackerId)?.weapon || 'pistol');

      state.addKillFeed({
        id: `kill-${Date.now()}-${Math.random()}`,
        killer: killerName,
        victim: victimName,
        weapon: WEAPONS[weaponName]?.name || weaponName,
        timestamp: Date.now(),
      });

      // Drop loot from dead bot
      const deadBotLoot: LootItem[] = [];
      if (bot.weapon) {
        deadBotLoot.push({
          id: `dropl-${Date.now()}-w`,
          type: 'weapon',
          subType: bot.weapon,
          position: { x: bot.position.x, y: 0.3, z: bot.position.z },
          isPicked: false,
          rarity: WEAPONS[bot.weapon]?.rarity || 'common',
        });
      }
      if (bot.shield > 0) {
        deadBotLoot.push({
          id: `dropl-${Date.now()}-s`,
          type: 'shield',
          subType: bot.shield >= 50 ? 'shield50' : 'shield25',
          position: { x: bot.position.x + 1, y: 0.3, z: bot.position.z },
          isPicked: false,
          rarity: bot.shield >= 50 ? 'rare' : 'common',
        });
      }
      if (deadBotLoot.length > 0) {
        state.addLoot(deadBotLoot);
      }

      if (attackerId === 'player-0') {
        set((s) => ({
          player: { ...s.player, kills: s.player.kills + 1 },
          hitMarker: { timestamp: Date.now(), isKill: true },
        }));
      } else {
        set({ hitMarker: { timestamp: Date.now(), isKill: false } });
      }

      const aliveBots = state.bots.filter(b => b.isAlive && b.id !== id).length;
      const aliveCount = aliveBots + (state.player.isAlive ? 1 : 0);

      if (aliveBots === 0 && state.player.isAlive) {
        set((s) => ({
          bots: s.bots.map((b) =>
            b.id === id ? { ...b, health: 0, isAlive: false, shield: 0 } : b
          ),
          aliveCount: 1,
          placement: 1,
          gameState: 'gameover',
        }));
      } else {
        set((s) => ({
          bots: s.bots.map((b) =>
            b.id === id ? { ...b, health: 0, isAlive: false, shield: 0 } : b
          ),
          aliveCount,
          placement: aliveCount + 1,
        }));
      }
    } else {
      set((s) => ({
        bots: s.bots.map((b) =>
          b.id === id ? { ...b, health: newHealth, shield: newShield } : b
        ),
        hitMarker: attackerId === 'player-0' ? { timestamp: Date.now(), isKill: false } : s.hitMarker,
      }));
    }
  },

  bullets: [],
  addBullet: (bullet) => set((s) => ({ bullets: [...s.bullets, bullet] })),
  removeBullet: (id) =>
    set((s) => ({ bullets: s.bullets.filter((b) => b.id !== id) })),
  updateBullets: (bullets) => set({ bullets }),

  grenades: [],
  addGrenade: (grenade) => set((s) => ({ grenades: [...s.grenades, grenade] })),
  updateGrenade: (id, updates) =>
    set((s) => ({
      grenades: s.grenades.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    })),
  removeGrenade: (id) =>
    set((s) => ({ grenades: s.grenades.filter((g) => g.id !== id) })),
  explodeGrenade: (id) => {
    const state = get();
    const grenade = state.grenades.find(g => g.id === id);
    if (!grenade || grenade.hasExploded) return;

    // Mark as exploded
    state.updateGrenade(id, { hasExploded: true });

    // Damage bots in radius
    for (const bot of state.bots) {
      if (!bot.isAlive) continue;
      const dx = bot.position.x - grenade.position.x;
      const dz = bot.position.z - grenade.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < GRENADE_RADIUS) {
        const damageFalloff = 1 - (dist / GRENADE_RADIUS);
        const damage = GRENADE_DAMAGE * damageFalloff;
        state.damageBot(bot.id, damage, grenade.ownerId);
      }
    }

    // Damage player in radius
    if (state.player.isAlive) {
      const dx = state.player.position.x - grenade.position.x;
      const dz = state.player.position.z - grenade.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < GRENADE_RADIUS) {
        const damageFalloff = 1 - (dist / GRENADE_RADIUS);
        const damage = GRENADE_DAMAGE * damageFalloff;
        state.damagePlayer(damage, grenade.ownerId);
      }
    }

    // Remove grenade after short delay
    setTimeout(() => {
      get().removeGrenade(id);
    }, 100);
  },

  loot: [],
  pickLoot: (id) =>
    set((s) => ({
      loot: s.loot.map((l) => (l.id === id ? { ...l, isPicked: true } : l)),
    })),
  addLoot: (items) =>
    set((s) => ({ loot: [...s.loot, ...items] })),

  buildings: [],
  trees: [],
  bushes: [],
  cover: [],

  vehicles: [],
  updateVehicle: (id, updates) =>
    set((s) => ({
      vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...updates } : v)),
    })),

  supplyDrops: [],
  addSupplyDrop: (drop) => set((s) => ({ supplyDrops: [...s.supplyDrops, drop] })),
  updateSupplyDrop: (id, updates) =>
    set((s) => ({
      supplyDrops: s.supplyDrops.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    })),

  zone: {
    center: { x: 0, y: 0, z: 0 },
    currentRadius: ZONE_INITIAL_RADIUS,
    targetRadius: ZONE_INITIAL_RADIUS,
    isShrinking: false,
    nextShrinkTime: 0,
    phase: 0,
  },
  updateZone: (updates) =>
    set((state) => ({ zone: { ...state.zone, ...updates } })),

  killFeed: [],
  addKillFeed: (entry) =>
    set((state) => ({
      killFeed: [entry, ...state.killFeed].slice(0, 6),
    })),

  damageIndicators: [],
  addDamageIndicator: (indicator) =>
    set((state) => ({
      damageIndicators: [...state.damageIndicators, indicator].slice(-8),
    })),

  hitMarker: null,
  setHitMarker: (hitMarker) => set({ hitMarker }),

  aliveCount: BOT_COUNT + 1,
  placement: BOT_COUNT + 1,

  cameraYaw: 0,
  cameraPitch: 0.3,
  setCameraYaw: (cameraYaw) => set({ cameraYaw }),
  setCameraPitch: (cameraPitch) => set({ cameraPitch }),

  gameStartTime: 0,
  gameTime: 0,
  setGameTime: (gameTime) => set({ gameTime }),

  initGame: () => {
    const buildings = generateBuildings();
    const trees = generateTrees();
    const bushes = generateBushes();
    const cover = generateCover();
    const loot = generateLoot(buildings);
    const bots = generateBots();
    const vehicles = generateVehicles();

    // Give player a pistol to start
    const pistolSlot: WeaponSlot = {
      type: 'pistol',
      ammo: WEAPONS.pistol.magSize,
      maxAmmo: WEAPONS.pistol.magSize,
    };

    set({
      gameState: 'dropping',
      player: {
        id: 'player-0',
        name: 'You',
        position: { x: 0, y: 200, z: 0 },
        rotation: 0,
        health: PLAYER_START_HEALTH,
        shield: PLAYER_START_SHIELD,
        isAlive: true,
        weapons: [pistolSlot, null],
        activeWeaponIndex: 0,
        kills: 0,
        velocity: { x: 0, y: 0, z: 0 },
        isGrounded: true,
        isSprinting: false,
        isShooting: false,
        isReloading: false,
        reloadTimer: 0,
        lastShotTime: 0,
        currentAmmo: [WEAPONS.pistol.magSize, 0],
        grenadeCount: 0,
        isInVehicle: false,
        vehicleId: null,
        isParachuting: true,
        parachuteDeployed: false,
        isAiming: false,
      },
      bots,
      bullets: [],
      grenades: [],
      loot,
      buildings,
      trees,
      bushes,
      cover,
      vehicles,
      supplyDrops: [],
      zone: {
        center: { x: 0, y: 0, z: 0 },
        currentRadius: ZONE_INITIAL_RADIUS,
        targetRadius: ZONE_INITIAL_RADIUS,
        isShrinking: false,
        nextShrinkTime: Date.now() + 60000,
        phase: 0,
      },
      killFeed: [],
      damageIndicators: [],
      hitMarker: null,
      aliveCount: BOT_COUNT + 1,
      placement: BOT_COUNT + 1,
      cameraYaw: 0,
      cameraPitch: 0.3,
      gameStartTime: Date.now(),
      gameTime: 0,
    });
  },

  playerShoot: () => {
    const state = get();
    const player = state.player;
    if (!player.isAlive || player.isReloading || player.isInVehicle) return;

    const weaponSlot = player.weapons[player.activeWeaponIndex];
    if (!weaponSlot) return;

    const weaponDef = WEAPONS[weaponSlot.type];
    if (!weaponDef) return;

    const now = Date.now();
    const timeBetweenShots = 1000 / weaponDef.fireRate;
    if (now - player.lastShotTime < timeBetweenShots) return;

    const ammo = player.currentAmmo[player.activeWeaponIndex];
    if (ammo <= 0) {
      get().playerReload();
      return;
    }

    const yaw = state.cameraYaw;
    const pitch = state.cameraPitch;

    const pellets = weaponSlot.type === 'shotgun' ? SHOTGUN_PELLETS : 1;

    for (let p = 0; p < pellets; p++) {
      const spreadX = (Math.random() - 0.5) * weaponDef.spread * 2;
      const spreadY = (Math.random() - 0.5) * weaponDef.spread * 2;

      const dirX = -Math.sin(yaw) * Math.cos(pitch) + spreadX;
      const dirY = Math.sin(pitch) + spreadY;
      const dirZ = -Math.cos(yaw) * Math.cos(pitch) + spreadX;

      const len = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);

      const bullet: Bullet = {
        id: `bullet-${now}-${p}`,
        position: {
          x: player.position.x,
          y: player.position.y + 1.5,
          z: player.position.z,
        },
        direction: { x: dirX / len, y: dirY / len, z: dirZ / len },
        speed: weaponDef.bulletSpeed,
        damage: weaponDef.damage,
        ownerId: 'player-0',
        weaponType: weaponSlot.type,
        lifetime: 0,
        maxLifetime: weaponDef.range / weaponDef.bulletSpeed,
      };

      state.addBullet(bullet);
    }

    const newAmmo = [...player.currentAmmo];
    newAmmo[player.activeWeaponIndex] = ammo - 1;

    set((s) => ({
      player: {
        ...s.player,
        lastShotTime: now,
        currentAmmo: newAmmo,
        isShooting: true,
      },
    }));

    setTimeout(() => {
      set((s) => ({ player: { ...s.player, isShooting: false } }));
    }, 100);
  },

  playerReload: () => {
    const state = get();
    const player = state.player;
    if (player.isReloading) return;

    const weaponSlot = player.weapons[player.activeWeaponIndex];
    if (!weaponSlot) return;

    const weaponDef = WEAPONS[weaponSlot.type];
    if (!weaponDef) return;

    const ammo = player.currentAmmo[player.activeWeaponIndex];
    if (ammo >= weaponDef.magSize) return;

    set((s) => ({
      player: { ...s.player, isReloading: true, reloadTimer: weaponDef.reloadTime },
    }));

    setTimeout(() => {
      const s = get();
      const newAmmo = [...s.player.currentAmmo];
      newAmmo[s.player.activeWeaponIndex] = weaponDef.magSize;
      set({
        player: { ...s.player, isReloading: false, reloadTimer: 0, currentAmmo: newAmmo },
      });
    }, weaponDef.reloadTime * 1000);
  },

  playerSwitchWeapon: (index) => {
    const state = get();
    if (index < 0 || index >= 2) return;
    if (!state.player.weapons[index]) return;
    if (state.player.isReloading) return;

    set((s) => ({
      player: { ...s.player, activeWeaponIndex: index, isReloading: false },
    }));
  },

  playerPickupLoot: () => {
    const state = get();
    const player = state.player;
    if (!player.isAlive) return;

    const pickupRange = 3;

    for (const item of state.loot) {
      if (item.isPicked) continue;

      const dx = player.position.x - item.position.x;
      const dz = player.position.z - item.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < pickupRange) {
        if (item.type === 'weapon') {
          const emptySlot = player.weapons.findIndex(w => w === null);
          if (emptySlot !== -1) {
            const newWeapons = [...player.weapons];
            newWeapons[emptySlot] = {
              type: item.subType,
              ammo: WEAPONS[item.subType].magSize,
              maxAmmo: WEAPONS[item.subType].magSize,
            };
            const newCurrentAmmo = [...player.currentAmmo];
            newCurrentAmmo[emptySlot] = WEAPONS[item.subType].magSize;
            set((s) => ({
              player: { ...s.player, weapons: newWeapons, currentAmmo: newCurrentAmmo },
              loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
            }));
          } else {
            const idx = player.activeWeaponIndex;
            const newWeapons = [...player.weapons];
            newWeapons[idx] = {
              type: item.subType,
              ammo: WEAPONS[item.subType].magSize,
              maxAmmo: WEAPONS[item.subType].magSize,
            };
            const newCurrentAmmo = [...player.currentAmmo];
            newCurrentAmmo[idx] = WEAPONS[item.subType].magSize;
            set((s) => ({
              player: { ...s.player, weapons: newWeapons, currentAmmo: newCurrentAmmo },
              loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
            }));
          }
        } else if (item.type === 'health') {
          const healAmount = item.subType === 'medkit' ? 50 : 25;
          const newHealth = Math.min(100, player.health + healAmount);
          set((s) => ({
            player: { ...s.player, health: newHealth },
            loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
          }));
        } else if (item.type === 'shield') {
          const shieldAmount = item.subType === 'shield50' ? 50 : 25;
          const newShield = Math.min(100, player.shield + shieldAmount);
          set((s) => ({
            player: { ...s.player, shield: newShield },
            loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
          }));
        } else if (item.type === 'ammo') {
          const idx = player.activeWeaponIndex;
          const weaponSlot = player.weapons[idx];
          if (weaponSlot) {
            const newCurrentAmmo = [...player.currentAmmo];
            newCurrentAmmo[idx] = Math.min(
              WEAPONS[weaponSlot.type].magSize,
              newCurrentAmmo[idx] + Math.floor(WEAPONS[weaponSlot.type].magSize * 0.5)
            );
            set((s) => ({
              player: { ...s.player, currentAmmo: newCurrentAmmo },
              loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
            }));
          }
        } else if (item.type === 'grenade') {
          if (player.grenadeCount < MAX_GRENADES) {
            set((s) => ({
              player: { ...s.player, grenadeCount: s.player.grenadeCount + 1 },
              loot: s.loot.map(l => l.id === item.id ? { ...l, isPicked: true } : l),
            }));
          }
        }
        break;
      }
    }
  },

  playerThrowGrenade: () => {
    const state = get();
    const player = state.player;
    if (!player.isAlive || player.grenadeCount <= 0) return;

    const yaw = state.cameraYaw;
    const pitch = Math.max(0.2, state.cameraPitch);

    const throwDir = {
      x: -Math.sin(yaw) * Math.cos(pitch),
      y: Math.sin(pitch) * 0.5 + 0.5,
      z: -Math.cos(yaw) * Math.cos(pitch),
    };

    const grenade: Grenade = {
      id: `grenade-${Date.now()}`,
      position: {
        x: player.position.x,
        y: player.position.y + 1.5,
        z: player.position.z,
      },
      velocity: {
        x: throwDir.x * GRENADE_THROW_FORCE,
        y: throwDir.y * GRENADE_THROW_FORCE,
        z: throwDir.z * GRENADE_THROW_FORCE,
      },
      ownerId: player.id,
      fuseTime: GRENADE_FUSE_TIME,
      hasExploded: false,
    };

    state.addGrenade(grenade);
    set((s) => ({
      player: { ...s.player, grenadeCount: s.player.grenadeCount - 1 },
    }));
  },

  damagePlayer: (damage, attackerId) => {
    const state = get();
    const player = state.player;
    if (!player.isAlive) return;

    let remainingDamage = damage;
    let newShield = player.shield;
    let newHealth = player.health;

    if (newShield > 0) {
      const shieldDamage = Math.min(newShield, remainingDamage);
      newShield -= shieldDamage;
      remainingDamage -= shieldDamage;
    }
    newHealth -= remainingDamage;

    const attacker = attackerId === 'player-0'
      ? player
      : state.bots.find(b => b.id === attackerId);
    
    if (attacker) {
      const dx = attacker.position.x - player.position.x;
      const dz = attacker.position.z - player.position.z;
      const angle = Math.atan2(dx, dz);
      state.addDamageIndicator({
        id: `dmg-${Date.now()}`,
        direction: angle,
        timestamp: Date.now(),
      });
    }

    if (newHealth <= 0) {
      newHealth = 0;
      const aliveBots = state.bots.filter(b => b.isAlive).length;
      set((s) => ({
        player: { ...s.player, health: 0, shield: 0, isAlive: false },
        gameState: 'gameover',
        placement: aliveBots + 1,
      }));

      const killerName = state.bots.find(b => b.id === attackerId)?.name || 'Zone';
      state.addKillFeed({
        id: `kill-${Date.now()}`,
        killer: killerName,
        victim: 'You',
        weapon: 'Assault Rifle',
        timestamp: Date.now(),
      });
    } else {
      set((s) => ({
        player: { ...s.player, health: newHealth, shield: newShield },
      }));
    }
  },

  playerEnterVehicle: (vehicleId) => {
    const state = get();
    const vehicle = state.vehicles.find(v => v.id === vehicleId);
    if (!vehicle || vehicle.isOccupied) return;

    state.updateVehicle(vehicleId, { isOccupied: true, driverId: 'player-0' });
    set((s) => ({
      player: { ...s.player, isInVehicle: true, vehicleId },
    }));
  },

  playerExitVehicle: () => {
    const state = get();
    if (!state.player.isInVehicle || !state.player.vehicleId) return;

    state.updateVehicle(state.player.vehicleId, { isOccupied: false, driverId: null, speed: 0 });
    set((s) => ({
      player: { ...s.player, isInVehicle: false, vehicleId: null },
    }));
  },
}));
