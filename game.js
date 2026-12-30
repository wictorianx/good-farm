'use strict';
/* =====================================================================
 * İyi Çiftlik (Best Farm) — HTML5 Canvas remake
 * Implements the mechanics described in GAMEPLAY.md
 *
 * Notes on adaptations (GAMEPLAY.md says values may be adjusted):
 *  - "Hand" system: inventory holds stacks (max 100 per type). The HUD
 *    shows the currently selected crop; Enter/$ sells the whole inventory.
 *  - Tools are one-time permanent upgrades with the documented rates
 *    (plow 0.5 tiles/s, irrigation every 1s, harvester auto-replants).
 *  - Factory product sell prices are not in the doc; they were balanced
 *    so processing beats selling raw (per the strategy tips).
 * ===================================================================== */

// ----------------------------- DATA -----------------------------------

const CROPS = [
  // id, name, icon, seed cost, sell price, grow secs, water lasts secs
  { id: 'wheat',      name: 'Wheat',      icon: '🌾', seed: 20,  sell: 40,  grow: 10, water: 12 },
  { id: 'carrot',     name: 'Carrot',     icon: '🥕', seed: 15,  sell: 30,  grow: 15, water: 18 },
  { id: 'potato',     name: 'Potato',     icon: '🥔', seed: 10,  sell: 20,  grow: 20, water: 25 },
  { id: 'corn',       name: 'Corn',       icon: '🌽', seed: 30,  sell: 60,  grow: 5,  water: 6  },
  // GAMEPLAY.md lists 🍇 for raspberry; changed to 🫐 so it is distinct from grape.
  { id: 'raspberry',  name: 'Raspberry',  icon: '🫐', seed: 100, sell: 200, grow: 4,  water: 5  },
  { id: 'lettuce',    name: 'Lettuce',    icon: '🥬', seed: 50,  sell: 100, grow: 3,  water: 5  },
  { id: 'grape',      name: 'Grape',      icon: '🍇', seed: 40,  sell: 80,  grow: 4,  water: 5  },
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', seed: 80,  sell: 160, grow: 2,  water: 5  },
  { id: 'tomato',     name: 'Tomato',     icon: '🍅', seed: 60,  sell: 120, grow: 5,  water: 6  },
  { id: 'cocoa',      name: 'Cocoa',      icon: '🍫', seed: 120, sell: 240, grow: 3,  water: 5  },
  { id: 'soybean',    name: 'Soybean',    icon: '🌱', seed: 150, sell: 300, grow: 3,  water: 5  },
];
const CROPS_BY_ID = Object.fromEntries(CROPS.map(c => [c.id, c]));

const PRODUCT_DEFS = {
  egg:        { name: 'Egg',        icon: '🥚', sell: 25   },
  milk:       { name: 'Milk',       icon: '🥛', sell: 40   },
  flour:      { name: 'Flour',      icon: '🍚', sell: 110  },
  bread:      { name: 'Bread',      icon: '🍞', sell: 250  },
  cheese:     { name: 'Cheese',     icon: '🧀', sell: 90   },
  butter:     { name: 'Butter',     icon: '🧈', sell: 100  },
  oil:        { name: 'Oil',        icon: '🛢️', sell: 600  },
  cereal:     { name: 'Cereal',     icon: '🥣', sell: 300  },
  sandwich:   { name: 'Sandwich',   icon: '🥪', sell: 550  },
  salad:      { name: 'Salad',      icon: '🥗', sell: 300  },
  chocolate:  { name: 'Chocolate',  icon: '🍫', sell: 130  },
  juice:      { name: 'Juice',      icon: '🧃', sell: 250  },
  cake:       { name: 'Cake',       icon: '🍰', sell: 800  },
  truffleOil: { name: 'Truffle Oil',icon: '🫒', sell: 1500 },
  wool:       { name: 'Wool',       icon: '🧶', sell: 60   },
  honey:      { name: 'Honey',      icon: '🍯', sell: 80   },
  truffle:    { name: 'Truffle',    icon: '🍄', sell: 350  },
  fabric:     { name: 'Fabric',     icon: '🧵', sell: 170  },
  mead:       { name: 'Mead',       icon: '🍺', sell: 320  },
};

function itemDef(id) {
  if (CROPS_BY_ID[id]) {
    const c = CROPS_BY_ID[id];
    return { name: c.name, icon: c.icon, sell: c.sell };
  }
  if (FISH_BY_ID[id]) {
    const f = FISH_BY_ID[id];
    return { name: f.name, icon: f.icon || '🐟', sell: f.sell };
  }
  return PRODUCT_DEFS[id];
}

const ANIMAL_DEFS = {
  chicken: { name: 'Chicken', plural: 'Chickens', icon: '🐔', cost: 500,  product: 'egg',     produceEvery: 10, feedTime: 10 },
  cow:     { name: 'Cow',     plural: 'Cows',     icon: '🐄', cost: 1000, product: 'milk',    produceEvery: 8,  feedTime: 1  },
  sheep:   { name: 'Sheep',   plural: 'Sheep',    icon: '🐑', cost: 750,  product: 'wool',    produceEvery: 12, feedTime: 8  },
  pig:     { name: 'Pig',     plural: 'Pigs',     icon: '🐖', cost: 1200, product: 'truffle', produceEvery: 16, feedTime: 12 },
  bee:     { name: 'Bee',     plural: 'Bees',     icon: '🐝', cost: 600,  product: 'honey',   produceEvery: 14, feedTime: 6  },
};
const PEN_CAP = 5;
const PEN_ORDER = ['chicken', 'cow', 'sheep', 'pig', 'bee'];

const TOOL_DEFS = {
  plow:       { name: 'Plow',       icon: '🚜', cost: 100, desc: 'Auto-plows empty plots (0.5 tiles/sec)' },
  harvester:  { name: 'Harvester',  icon: '🚜', cost: 200, desc: 'Auto-replants harvested plots (pays seed cost)' },
  irrigation: { name: 'Irrigation', icon: '💧', cost: 300, desc: 'Auto-waters drying crops every 1s' },
};

const FACTORY_DEFS = [
  // Each factory has: product-themed icon + colored awning + distinct color accent
  // OG-style: simple building with colored roof stripe, iconic product symbol
  { id: 'flour',     name: 'Flour Factory',     icon: '🌾', color: '#d4a24f', cost: 2000,  out: 'flour',
    inputs: [[{ item: 'wheat', n: 2 }], [{ item: 'corn', n: 2 }]] },
  { id: 'bread',     name: 'Bread Factory',     icon: '🍞', color: '#c48640', cost: 3000,  out: 'bread',
    inputs: [[{ item: 'flour', n: 1 }]] },
  { id: 'cheese',    name: 'Cheese Factory',    icon: '🧀', color: '#e2c24e', cost: 1000,  out: 'cheese',
    inputs: [[{ item: 'milk', n: 1 }]] },
  { id: 'butter',    name: 'Butter Factory',    icon: '🧈', color: '#f7e08b', cost: 3000,  out: 'butter',
    inputs: [[{ item: 'milk', n: 1 }]] },
  { id: 'oil',       name: 'Oil Factory',       icon: '🛢️', color: '#7a8a9a', cost: 2500,  out: 'oil',
    inputs: [[{ item: 'soybean', n: 1 }]] },
  { id: 'cereal',    name: 'Cereal Factory',    icon: '🥣', color: '#b88c5e', cost: 3000,  out: 'cereal',
    inputs: [[{ item: 'flour', n: 1 }]] },
  { id: 'sandwich',  name: 'Sandwich Factory',  icon: '🥪', color: '#d4a57a', cost: 70000, out: 'sandwich',
    inputs: [[{ item: 'bread', n: 1 }]] },
  { id: 'salad',     name: 'Salad Factory',     icon: '🥗', color: '#6a9a5a', cost: 15000, out: 'salad',
    inputs: [[{ item: 'lettuce', n: 1 }, { item: 'carrot', n: 1 }]] },
  { id: 'chocolate', name: 'Chocolate Factory', icon: '🍫', color: '#7a5234', cost: 40000, out: 'chocolate',
    inputs: [[{ item: 'milk', n: 1 }]] },
  { id: 'juice',     name: 'Juice Factory',     icon: '🧃', color: '#c74a5a', cost: 4000,  out: 'juice',
    inputs: [[{ item: 'raspberry', n: 1 }]] },
  { id: 'cake',      name: 'Cake Factory',      icon: '🍰', color: '#e287b4', cost: 8000,  out: 'cake',
    inputs: [[{ item: 'bread', n: 1 }, { item: 'chocolate', n: 1 }]] },
  { id: 'truffle',   name: 'Truffle Factory',   icon: '🍄', color: '#a06b38', cost: 70000, out: 'truffleOil',
    inputs: [[{ item: 'cocoa', n: 2 }, { item: 'raspberry', n: 2 }], [{ item: 'truffle', n: 2 }]] },
  { id: 'textile',   name: 'Textile Factory',   icon: '🧵', color: '#6a8abf', cost: 5000,  out: 'fabric',
    inputs: [[{ item: 'wool', n: 1 }]] },
  { id: 'mead',      name: 'Mead Factory',      icon: '🍯', color: '#d4a240', cost: 6000,  out: 'mead',
    inputs: [[{ item: 'honey', n: 1 }]] },
];
const FACTORY_BY_ID = Object.fromEntries(FACTORY_DEFS.map(f => [f.id, f]));
const FACTORY_TIME = 100; // seconds, per GAMEPLAY.md

// Decorations (v0.4): purely cosmetic, placed on empty (dirt) plots.
const DECOR_DEFS = [
  // Basic decorations
  { id: 'flowers',   name: 'Wildflowers',   icon: '🌼', cost: 25 },      
  { id: 'tulips',    name: 'Tulips',        icon: '🌷', cost: 30 },      
  { id: 'sunflower', name: 'Sunflowers',    icon: '🌻', cost: 30 },      
  { id: 'mushroom',  name: 'Mushrooms',     icon: '🍄', cost: 35 },      
  { id: 'rock',      name: 'Rock',          icon: '🪨', cost: 40 },      
  { id: 'log',       name: 'Log',           icon: '🪵', cost: 40 },      
  { id: 'tree',      name: 'Tree',          icon: '🌳', cost: 50 },      
  { id: 'cactus',    name: 'Cactus',        icon: '🌵', cost: 60 },      
  
  // Premium decorations
  { id: 'fountain',  name: 'Fountain',      icon: '⛲', cost: 500 },    
  { id: 'pumpkin',   name: 'Pumpkin',       icon: '🎃', cost: 150 },    
  { id: 'windmill',  name: 'Windmill',      icon: '🌀', cost: 400 },    
  { id: 'statue',    name: 'Garden Statue', icon: '🗿', cost: 350 },    
  { id: 'bench',     name: 'Bench',         icon: '🪑', cost: 200 },
  
  // Seasonal decorations (unlocked by season or special events)
  { id: 'cherryblossom', name: 'Cherry Blossoms', icon: '🌸', cost: 300, unlockedBy: null },  // Spring only
  { id: 'snowman',       name: 'Snowman',        icon: '☃️', cost: 350, unlockedBy: 'winter' }, // Winter only
  { id: 'pumpkinpatch',  name: 'Pumpkin Patch',  icon: '🎃', cost: 400, unlockedBy: 'autumn' }, // Autumn only
  { id: 'summersun',     name: 'Summer Sun',     icon: '☀️', cost: 250, unlockedBy: 'summer' }, // Summer only
  
  // Premium decorations
  { id: 'gazebo',        name: 'Gazebo',         icon: '🏛️', cost: 800 },
  { id: 'obelisk',       name: 'Obelisk',        icon: '🗿', cost: 1200 },
  { id: 'lantern',       name: 'Lantern',        icon: '🏮', cost: 300 },
  { id: 'waterfall',     name: 'Waterfall',      icon: '💧', cost: 600 },
  { id: 'rosebush',      name: 'Rose Bush',      icon: '🹁', cost: 200 },
  { id: 'herbgarden',    name: 'Herb Garden',    icon: '🌿', cost: 350 },
  
  // Premium decorations - unlock with prestige or specific levels
  { id: 'crystalgarden', name: 'Crystal Garden',  icon: '💎', cost: 2500, unlockPrestige: 10 },
  { id: 'zengarden',     name: 'Zen Garden',      icon: '🪷', cost: 1500, unlockPrestige: 5 },
  { id: 'firepit',       name: 'Fire Pit',        icon: '🔥', cost: 800 },
  { id: 'cornfield',     name: 'Corn Field',      icon: '🌽', cost: 600 },
  { id: 'orangetree',    name: 'Orange Tree',     icon: '🍊', cost: 700 },
  { id: 'vineyard',      name: 'Vineyard',        icon: '🍇', cost: 900, unlockLevel: 7 },
];
const DECOR_BY_ID = Object.fromEntries(DECOR_DEFS.map(d => [d.id, d]));
function decorDef(id) { return DECOR_BY_ID[id]; }

const MARKET_COST = 500;
const BARN_COST = 1000;
const BARN_UPGRADES = [2500, 5000];        // lvl2, lvl3 upgrade costs
const HOUSE = { cost: 10000, profit: 100, cycle: 100, max: 8, capCycles: 5 };
// --- v0.6: Water Bodies & Fishing/Diving ---
const WATER_BODY_DEFS = [
  { id: 'pond',    name: 'Pond',       icon: '🪹', cost: 0, unlockLvl: 1,  fishTime: 5,  catchChance: 0.3 },
  { id: 'pool',    name: 'Pool',       icon: '⛲', cost: 1500, unlockLvl: 1, fishTime: 3,  catchChance: 0.25 }, // Early game pool
  { id: 'river',   name: 'River',      icon: '🌊', cost: 5000, unlockLvl: 3, fishTime: 7,  catchChance: 0.4 },
  { id: 'lake',    name: 'Lake',       icon: '🌊', cost: 15000, unlockLvl: 5, fishTime: 10, catchChance: 0.5 },
  { id: 'ocean',   name: 'Ocean',      icon: '🌊', cost: 50000, unlockLvl: 8, fishTime: 15, catchChance: 0.6 },
  { id: 'hotspring', name: 'Hot Spring', icon: '♨️', cost: 25000, unlockLvl: 6, fishTime: 8, catchChance: 0.7, rareBonus: 2 }, // Rare fish bonus!
];

const FISH_TYPES = [
  { id: 'minnow',     name: 'Minnow',      icon: '🐟', sell: 10,   rarity: 0.4,  season: 'any' },
  { id: 'trout',      name: 'Trout',       icon: '🐟', sell: 50,   rarity: 0.3,  season: 'spring' },
  { id: 'bass',       name: 'Bass',        icon: '🐟', sell: 100,  rarity: 0.2,  season: 'summer' },
  { id: 'carp',       name: 'Carp',        icon: '🐟', sell: 200,  rarity: 0.1,  season: 'autumn' },
  { id: 'shark',      name: 'Shark',       icon: '🦈', sell: 500,  rarity: 0.05, season: 'winter' },
  { id: 'whale',      name: 'Whale',       icon: '🐋', sell: 2000, rarity: 0.01, season: 'any' },
  { id: 'pufferfish', name: 'Pufferfish',  icon: '🐡', sell: 75,   rarity: 0.15, season: 'summer' },
  { id: 'clownfish',  name: 'Clownfish',   icon: '🐠', sell: 40,   rarity: 0.25, season: 'spring' },
  { id: 'tuna',       name: 'Tuna',        icon: '🐟', sell: 300,  rarity: 0.08, season: 'any' },
  { id: 'octopus',    name: 'Octopus',     icon: '🐙', sell: 150,  rarity: 0.12, season: 'autumn' },
];
const FISH_BY_ID = Object.fromEntries(FISH_TYPES.map(f => [f.id, f]));

// Equipment for fishing/diving
const FISHING_EQUIP = {
  rod:        { name: 'Fishing Rod',  cost: 500,    catchMult: 1.5, rarityMult: 1.2 },
  net:        { name: 'Fishing Net',  cost: 2000,   catchMult: 2.0, rarityMult: 1.5 },
  divingSuit: { name: 'Diving Suit',  cost: 25000,  catchMult: 2.5, rarityMult: 2.0, unlockLvl: 5 },
  boat:       { name: 'Rowboat',      cost: 10000,  catchMult: 3.0, rarityMult: 2.0, unlockLvl: 6 },
  trawler:    { name: 'Trawler',      cost: 50000,  catchMult: 4.0, rarityMult: 2.5, unlockLvl: 8 },
  submarine:  { name: 'Submarine',    cost: 100000, catchMult: 5.0, rarityMult: 3.0, unlockLvl: 10, underwater: true },
};

const PLOT_SETS = [
  { plots: 10,  cols: 5,  rows: 2,  cost: 0,     level: 1 },
  { plots: 36,  cols: 6,  rows: 6,  cost: 2500,  level: 3 },
  { plots: 64,  cols: 8,  rows: 8,  cost: 10000, level: 5 },
  { plots: 100, cols: 10, rows: 10, cost: 20000, level: 8 },
];

const MAX_STACK = 100;      // base max inventory per type (barn raises it)
const DRY_TO_WITHER = 30;   // secs a crop survives without water before withering
const START_GOLD = 500;
const SAVE_KEY = 'iyi-ciftlik-save-v1';
const DAY_LEN = 240;        // seconds per in-game day (day/night cycle)

// --- v0.5: seasons (5 days each) ---
const SEASONS = [
  { name: 'Spring', icon: '🌸', mult: 1.10 },
  { name: 'Summer', icon: '☀️', mult: 1.15 },
  { name: 'Autumn', icon: '🍂', mult: 1.00 },
  { name: 'Winter', icon: '❄️', mult: 0.85 },
];
const SEASON_LEN = 5; // days per season

// --- v0.5: crop mastery (FarmVille-style), thresholds = harvests needed ---
const MASTERY_AT = [10, 30, 75];
function masteryLevel(n) {
  return n >= MASTERY_AT[2] ? 3 : n >= MASTERY_AT[1] ? 2 : n >= MASTERY_AT[0] ? 1 : 0;
}

// --- v0.5: weeds & pests (Happy Farm-style) ---
const WEED_CHANCE = 0.004;    // per crop-second
const WEED_TO_WITHER = 45;    // ignored secs before the crop is ruined
const BUSHCH_CHANCE = 0.05;   // bonus-item chance on harvest

// --- v0.5: fertilizer ---
const FERT_COST = 75;
const FERT_BOOST = 0.35;      // instant progress as fraction of total grow time
const FERT_MAX_USES = 2;      // per crop

// --- v0.5: original 2011 recipes (from the decompiled game / player reports) ---
// Toggleable via settings.classicRecipes. Factories not listed keep their
// default recipes (cake/textile/mead did not exist in the original).
const CLASSIC_RECIPES = {
  flour:     [[{ item: 'wheat', n: 1 }]],
  butter:    [[{ item: 'milk', n: 1 }]],
  cheese:    [[{ item: 'milk', n: 2 }]],
  cereal:    [[{ item: 'corn', n: 2 }, { item: 'wheat', n: 1 }]],
  juice:     [[{ item: 'grape', n: 2 }, { item: 'strawberry', n: 1 }]],
  salad:     [[{ item: 'lettuce', n: 2 }, { item: 'tomato', n: 2 }, { item: 'carrot', n: 2 }]],
  oil:       [[{ item: 'soybean', n: 2 }, { item: 'corn', n: 2 }]],
  chocolate: [[{ item: 'cocoa', n: 2 }, { item: 'milk', n: 2 }]],
  bread:     [[{ item: 'flour', n: 1 }, { item: 'butter', n: 1 }, { item: 'potato', n: 1 }]],
  sandwich:  [[{ item: 'bread', n: 2 }, { item: 'egg', n: 2 }, { item: 'cheese', n: 2 }]],
  truffle:   [[{ item: 'chocolate', n: 2 }, { item: 'raspberry', n: 2 }],
              [{ item: 'truffle', n: 2 }]],
};

// --- v0.5: factory upgrades (Hay Day-style mastery stars) ---
const FACTORY_LEVELS = [1, 0.8, 0.65];          // process-time multiplier per level
const FACTORY_UPGRADE_MULT = [0.75, 1.5];       // cost multipliers for lvl2, lvl3

// --- v0.5: order board (Hay Day truck/boat orders) ---
const ORDER_SLOTS = 3;
const ORDER_TIME = 600;      // seconds before an order expires
const ORDER_UNLOCK_LEVEL = 3;

// --- v0.5: neighbors (single-player "social" twist) ---
const NEIGHBOR_NAMES = ['Hasan', 'Fatma', 'Bayram', 'Zeynep'];
const NEIGHBOR_PLOTS = 12;
const HELP_REWARD_GOLD = 10;
const HELP_REWARD_XP = 2;
const HELPS_PER_DAY = 5;

// --- v0.5: helper (Hay Day-style hireling) ---
const HELPER_COST = 2000;

// --- v0.5: prestige ---
const PRESTIGE_MIN_LEVEL = 10;
const PRESTIGE_MIN_EARNED = 20000;
const PRESTIGE_BONUS = 0.10;  // +10% sell prices per prestige

// --- v0.5: classic global water (original shared water timer) ---
const GLOBAL_WATER_MAX = 60;

function freshStats() {
  return {
    planted: 0, harvests: 0, byCrop: {},
    products: 0, eggs: 0, milk: 0,
    goldEarned: 0, withered: 0, rains: 0,
    bushels: 0, orders: 0, stolen: 0, helped: 0,
    fishCaught: 0, timeSkips: 0, fishByType: {},
  };
}

// Sequential quest chain — rewards are granted automatically on completion.
const QUESTS = [
  { title: 'Green Thumb',       desc: 'Plant your first crop',               reward: 25,   cur: s => s.stats.planted,               need: 1 },
  { title: 'Wheat Early',       desc: 'Harvest 5 wheat',                     reward: 50,   cur: s => s.stats.byCrop.wheat || 0,     need: 5 },
  { title: 'Morning Collection',desc: 'Collect 3 eggs',                      reward: 75,   cur: s => s.stats.eggs,                  need: 3 },
  { title: 'Farm Hand',         desc: 'Harvest 15 crops',                    reward: 100,  cur: s => s.stats.harvests,              need: 15 },
  { title: 'Rancher',           desc: 'Buy a chicken',                       reward: 100,  cur: s => s.animals.chicken.length,      need: 1 },
  { title: 'First Product',     desc: 'Make something in a factory',         reward: 150,  cur: s => s.stats.products,              need: 1 },
  { title: 'Busy Farmer',       desc: 'Harvest 40 crops',                    reward: 200,  cur: s => s.stats.harvests,              need: 40 },
  { title: 'Egg Collection',    desc: 'Collect 10 eggs',                     reward: 200,  cur: s => s.stats.eggs,                  need: 10 },
  { title: 'Full Barnyard',     desc: 'Buy a cow',                           reward: 250,  cur: s => s.animals.cow.length,          need: 1 },
  { title: 'Industrialist',     desc: 'Make 5 factory products',             reward: 300,  cur: s => s.stats.products,              need: 5 },
  { title: 'Rising Star',       desc: 'Reach level 3',                       reward: 400,  cur: () => levelInfo().level,            need: 3 },
  { title: 'Land Grab',         desc: 'Expand your farm',                    reward: 500,  cur: s => s.plotLevel,                   need: 1 },
  { title: 'Harvest Festival',  desc: 'Harvest 100 crops',                   reward: 750,  cur: s => s.stats.harvests,              need: 100 },
  { title: 'Factory Town',      desc: 'Make 15 factory products',            reward: 800,  cur: s => s.stats.products,              need: 15 },
  { title: 'Renowned Farmer',   desc: 'Reach level 5',                       reward: 1000, cur: () => levelInfo().level,            need: 5 },
  { title: 'Master Chef',       desc: 'Own 3 factories',                     reward: 1500, cur: s => Object.keys(s.factories).length, need: 3 },
  { title: 'Big Ranch',         desc: 'Expand to 64 plots',                  reward: 2000, cur: s => s.plotLevel,                   need: 2 },
  { title: 'Legendary Farmer',  desc: 'Harvest 250 crops',                   reward: 2500, cur: s => s.stats.harvests,              need: 250 },
  { title: 'Fishing Legend',   desc: 'Catch 500 fish',                     reward: 3000, cur: s => s.stats.fishCaught,            need: 500 },
  { title: 'Decoration Master',desc: 'Buy 20 decorations',                 reward: 2000, cur: s => Object.keys(s.decorInv).length,   need: 20 },
  { title: 'Prestige Master',  desc: 'Prestige 10 times',                reward: 5000, cur: s => s.prestige,                    need: 10 },
  { title: 'All Seasons',      desc: 'Experience all 4 seasons',         reward: 1500, cur: s => s.seasonsSeen,                 need: 4 },
];

// Achievements (v0.4): permanent milestones, checked every tick.
const ACHIEVEMENTS = [
  { id: 'firstHarvest', name: 'First Harvest', icon: '🌾', check: s => s.stats.harvests >= 1 },
  { id: 'greenArmy',    name: 'Green Army',    icon: '🌿', check: s => s.stats.harvests >= 50 },
  { id: 'industrial',   name: 'Industrialist', icon: '⚙️', check: s => s.stats.products >= 10 },
  { id: 'fullRanch',    name: 'Full Ranch',    icon: '🐾', check: s => PEN_ORDER.every(k => s.animals[k].length >= PEN_CAP) },
  { id: 'factoryTown',  name: 'Factory Town',  icon: '🏭', check: s => Object.keys(s.factories).length >= FACTORY_DEFS.length },
  { id: 'tycoon',       name: 'Tycoon',        icon: '💰', check: s => s.stats.goldEarned >= 50000 },
  { id: 'rainDancer',   name: 'Rain Dancer',   icon: '🌧️', check: s => s.stats.rains >= 5 },
  { id: 'oldTimer',     name: 'Old Timer',     icon: '🌙', check: s => s.day >= 10 },
  { id: 'questMaster',  name: 'Quest Master',  icon: '📜', check: s => s.questIdx >= QUESTS.length },
  { id: 'landBaron',    name: 'Land Baron',    icon: '🚜', check: s => s.plotLevel >= PLOT_SETS.length - 1 },
  { id: 'angler',       name: 'Angler',        icon: '🎣', check: s => s.stats.fishCaught >= 50 },
  { id: 'oceanMaster',  name: 'Ocean Master',  icon: '🌊', check: s => s.stats.fishCaught >= 200 },
  { id: 'decorator',    name: 'Decorator',     icon: '🌸', check: s => Object.keys(s.decorInv).length >= 5 },
  { id: 'prestigeLord', name: 'Prestige Lord', icon: '⭐', check: s => s.prestige >= 5 },
  { id: 'timeTraveler', name: 'Time Traveler', icon: '⏳', check: s => (s.stats.timeSkips || 0) >= 10 },
];

// ----------------------------- STATE ----------------------------------

let S = null;          // game state (saved)
let guideOpen = false;
let selItem = null;    // highlighted inventory item (runtime only)
let visitOpen = false; // neighbor visit overlay (runtime only)
let visitIdx = 0;      // which neighbor is being visited
const msgs = [];       // toast/log messages (runtime only)

function newGame() {
  S = {
    gold: START_GOLD,
    xp: 0,
    plotLevel: 0,
    tiles: [],
    animals: Object.fromEntries(PEN_ORDER.map(k => [k, []])),
    tools: { plow: false, harvester: false, irrigation: false },
    market: false,
    barn: false,
    barnLvl: 0,            // 0 = none, 1 = built, 2-3 = upgraded
    houses: [],            // [{t: seconds accrued}]
    factories: {},         // id -> {st:'idle'|'run'|'done', t, lvl, loaded}
    equipment: { rod: false, net: false, boat: false, submarine: false },
    fishingLoc: null,
    inv: {},               // itemId -> count
    selCrop: 0,
    tab: 'crops',
    stats: freshStats(),
    questIdx: 0,
    weather: { kind: 'sunny', t: 90 },
    dayT: 30,              // time of day (0..DAY_LEN), starts mid-morning
    day: 1,
    merchant: { active: false, t: 0, item: null, next: 75 + Math.random() * 60 },
    decorInv: {},          // decoration id -> owned count
    decorSel: null,        // selected decoration type
    decorateMode: false,   // placing decorations instead of farming
    ach: {},               // achievement id -> true
    // --- v0.5 ---
    settings: { classicRecipes: false, classicLoading: false, classicWater: false },
    water: GLOBAL_WATER_MAX,   // classic global water timer (seconds)
    fert: 0,                   // fertilizer bags owned
    fertMode: false,           // armed: next crop click fertilizes
    orders: [],                // active order-board orders
    neighbors: [],             // NPC neighbor farms
    helper: 0,                 // hired helper seconds remaining
    helperT: 0,                // helper action accumulator
    prestige: 0,               // prestige count (+10% sell prices each)
    prestigeStorage: 0,        // currency from prestige saves (for time-skip, etc.)
    masterySeen: {},           // cropId -> highest mastery level announced
    seasonsSeen: 0,            // how many distinct seasons experienced (max 4)
    waterOwned: {},            // water body id -> true (one-time purchases)
    lastSeasonIdx: 0,          // for tracking season changes
    savedAt: Date.now(),
  };
  fillTiles();
  fillNeighbors();
  fillOrders();
  return S;
}

function fillTiles() {
  const p = PLOT_SETS[S.plotLevel];
  S.tiles = Array.from({ length: p.cols * p.rows },
    () => ({ st: 'dirt', crop: null, gt: 0, water: 0, dry: 0, decor: null,
             weed: null, weedT: 0, fertUsed: 0 }));
}

// --------------------------- HELPERS ----------------------------------

function toast(text) {
  msgs.push({ text, t: performance.now() });
  if (msgs.length > 30) msgs.shift();
}

// XP needed to advance FROM `level` to level+1: 10, 15, 25, 40, 60, ...
function needXp(level) { return 10 + 5 * (level - 1) * level / 2; }

function levelInfo() {
  let level = 1, total = 0;
  while (level < 99 && S.xp >= total + needXp(level)) {
    total += needXp(level);
    level++;
  }
  return { level, cur: S.xp - total, need: needXp(level) };
}

function addXp(n) {
  const before = levelInfo().level;
  S.xp += n;
  const after = levelInfo().level;
  if (after > before) {
    toast('⭐ Level up! You are now level ' + after + '.');
    sfx('levelup');
    for (let i = 1; i < PLOT_SETS.length; i++) {
      if (PLOT_SETS[i].level === after) {
        toast('🚜 Bigger farm unlocked! See the Farm shop tab.');
      }
    }
  }
}

// Active recipe sets for a factory (classic 2011 recipes when toggled on)
function recipeSets(def) {
  if (S.settings && S.settings.classicRecipes && CLASSIC_RECIPES[def.id]) {
    return CLASSIC_RECIPES[def.id];
  }
  return def.inputs;
}

function recipeText(def) {
  return recipeSets(def)
    .map(set => set.map(r => r.n + '× ' + itemDef(r.item).name).join(' + '))
    .join('  or  ') + '  →  ' + itemDef(def.out).name;
}

function canStart(def) {
  return recipeSets(def).some(set => set.every(r => (S.inv[r.item] || 0) >= r.n));
}

// Factory process time at its current upgrade level
function procTime(def, f) {
  const lvl = (f && f.lvl) || 1;
  return Math.round(FACTORY_TIME * FACTORY_LEVELS[lvl - 1]);
}

// Sell price with prestige bonus applied
function sellPrice(id) {
  const base = itemDef(id).sell;
  return Math.floor(base * (1 + PRESTIGE_BONUS * (S.prestige || 0)));
}

// Inventory cap per item type (barn upgrades raise it)
function storageCap() {
  const base = !S.barn ? MAX_STACK : 250 + 150 * (Math.max(1, S.barnLvl) - 1);
  const mult = (S.tempStorage && S.tempStorage.end > Date.now()) ? S.tempStorage.mult : 1;
  return Math.floor(base * mult);
}

// Active growth boost (Instant Grow prestige item)
function tempGrowMult() {
  return (S.tempGrow && S.tempGrow.end > Date.now()) ? S.tempGrow.mult : 1;
}

// --- seasons ---
function seasonIdx() {
  const totalDays = (S.day - 1) + S.dayT / DAY_LEN;
  return Math.floor(totalDays / SEASON_LEN) % SEASONS.length;
}
function seasonMult() { return SEASONS[seasonIdx()].mult; }

// --- order board ---
function makeOrder() {
  const lvl = levelInfo().level;
  // Pool: crops always; factory products only if that factory is built
  const pool = CROPS.map(c => c.id);
  for (const f of FACTORY_DEFS) {
    if (S.factories && S.factories[f.id]) pool.push(f.out);
  }
  const want = lvl >= 8 ? 3 : lvl >= 5 ? 2 : (Math.random() < 0.5 ? 2 : 1);
  const items = [];
  const used = new Set();
  let guard = 0;
  while (items.length < want && guard++ < 50) {
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (used.has(id)) continue;
    used.add(id);
    const isCrop = !!CROPS_BY_ID[id];
    const n = isCrop
      ? 3 + Math.floor(Math.random() * (3 + Math.min(8, Math.ceil(lvl / 2))))
      : 1 + Math.floor(Math.random() * 3);
    items.push({ item: id, n });
  }
  let base = 0;
  for (const it of items) base += itemDef(it.item).sell * it.n;
  return {
    items,
    gold: Math.floor(base * 1.6) + 25 + lvl * 5,
    xp: 3 + items.reduce((a, it) => a + it.n, 0),
    t: ORDER_TIME,
  };
}

function fillOrders() {
  S.orders = [];
  for (let i = 0; i < ORDER_SLOTS; i++) S.orders.push(makeOrder());
}

// --- neighbors ---
function newNeighborPlot() {
  const crop = CROPS[Math.floor(Math.random() * CROPS.length)];
  const r = Math.random();
  return {
    crop: crop.id,
    gt: 0,
    weed: r < 0.12 ? 'weed' : null,     // blocks growth until you help
    thirsty: r >= 0.12 && r < 0.35,     // paused until you water
    regrow: 0,                           // >0 => plot empty, counting down
  };
}

function makeNeighbor(i) {
  return {
    name: NEIGHBOR_NAMES[i % NEIGHBOR_NAMES.length],
    dog: Math.random() < 0.45,
    helps: HELPS_PER_DAY,
    helpDay: 0,
    plots: Array.from({ length: NEIGHBOR_PLOTS }, () => newNeighborPlot()),
  };
}

function fillNeighbors() {
  S.neighbors = NEIGHBOR_NAMES.map((_, i) => makeNeighbor(i));
}

function isReady(t) {
  return t.st === 'crop' && t.gt >= CROPS_BY_ID[t.crop].grow;
}

function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }

// ------------------------------ SOUND ---------------------------------
// All audio is synthesized with WebAudio — no asset files needed.
// The context is created lazily on the first user gesture (autoplay rules).

let AC = null;
let soundOn = true;
try { soundOn = localStorage.getItem('bfr-sound') !== '0'; } catch (e) { /* ignore */ }

function audio() {
  if (!soundOn) return null;
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { return null; }
  }
  if (AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}

function tone(freq, dur, type, vol, delay, slideTo) {
  const c = AC;
  if (!c || c.state !== 'running') return;
  const t0 = c.currentTime + (delay || 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

const SFX = {
  plant()   { tone(300, 0.09, 'triangle', 0.1); tone(450, 0.09, 'triangle', 0.08, 0.05); },
  water()   { tone(650, 0.16, 'sine', 0.09, 0, 320); tone(820, 0.2, 'sine', 0.05, 0.05, 420); },
  harvest() { tone(500, 0.07, 'square', 0.055); tone(760, 0.09, 'square', 0.055, 0.06); },
  collect() { tone(650, 0.08, 'triangle', 0.1); tone(920, 0.1, 'triangle', 0.08, 0.06); },
  coin()    { tone(880, 0.08, 'square', 0.06); tone(1175, 0.12, 'square', 0.06, 0.07); tone(1568, 0.16, 'square', 0.05, 0.14); },
  buy()     { tone(420, 0.08, 'triangle', 0.1); tone(630, 0.1, 'triangle', 0.09, 0.07); },
  build()   { tone(150, 0.16, 'sawtooth', 0.07); tone(210, 0.12, 'square', 0.05, 0.1); },
  start()   { tone(330, 0.1, 'triangle', 0.09); tone(495, 0.12, 'triangle', 0.08, 0.08); },
  ding()    { tone(1047, 0.12, 'sine', 0.1); tone(1319, 0.22, 'sine', 0.1, 0.1); },
  error()   { tone(170, 0.18, 'sawtooth', 0.07, 0, 110); },
  rain()    { tone(520, 0.3, 'sine', 0.05, 0, 260); tone(390, 0.35, 'sine', 0.04, 0.12, 220); },
  merchant() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.08, i * 0.08)); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, i * 0.09)); },
  quest()   { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, i * 0.1)); },
};

function sfx(name) {
  if (!soundOn) return;
  try {
    audio();
    if (SFX[name]) SFX[name]();
  } catch (e) { /* audio unavailable — ignore */ }
}

// Gentle generative background loop (quiet pentatonic pluck + bass)
let musicNext = 0, musicStep = 0;
const MEL = [0, 7, 12, 7, 4, 7, 16, 12, 0, 7, 12, 19, 16, 12, 7, 4,
             -5, 0, 7, 12, 9, 7, 4, 0, -3, 0, 4, 7, 12, 7, 4, 0];
const BASS = [0, 0, -8, -8, -5, -5, -3, -3];

function tickMusic() {
  const c = AC;
  if (!c || !soundOn || c.state !== 'running') return;
  const ct = c.currentTime;
  if (musicNext < ct) musicNext = ct + 0.1;
  while (musicNext < ct + 0.6) {
    const s = musicStep % 32;
    const delay = musicNext - ct;
    tone(220 * Math.pow(2, MEL[s] / 12), 0.24, 'sine', 0.03, delay);
    if (s % 4 === 0) {
      tone(110 * Math.pow(2, BASS[(s / 4) % 8] / 12), 0.5, 'triangle', 0.045, delay);
    }
    musicNext += 0.3;
    musicStep++;
  }
}

function toggleSound() {
  soundOn = !soundOn;
  try { localStorage.setItem('bfr-sound', soundOn ? '1' : '0'); } catch (e) { /* ignore */ }
  if (soundOn) { audio(); sfx('coin'); }
}

// ----------------------------- ACTIONS --------------------------------

function tileClick(t) {
  if (S.decorateMode) {
    decorClick(t);
    return;
  }
  // Weeds & pests always take priority — clear them first
  if (t.st === 'crop' && t.weed) {
    const wasPest = t.weed === 'pest';
    t.weed = null;
    t.weedT = 0;
    toast(wasPest ? 'Cleared the pests! 🐛' : 'Cleared the weeds! 🌿');
    sfx('harvest');
    return;
  }
  if (t.st === 'dirt') {
    if (t.decor) {
      toast('🎨 A ' + decorDef(t.decor).name + ' is here — toggle Decorate mode (Build tab) to move it.');
      return;
    }
    t.st = 'plow';
    return;
  }
  if (t.st === 'plow') {
    plantAt(t);
    return;
  }
  if (t.st === 'crop') {
    // Fertilizer mode: apply a bag instead of watering/harvesting
    if (S.fertMode && !isReady(t) && t.fertUsed < FERT_MAX_USES) {
      if (S.fert <= 0) {
        toast('No fertilizer left — buy more in the Tools tab.');
        S.fertMode = false;
        sfx('error');
        return;
      }
      const c = CROPS_BY_ID[t.crop];
      S.fert--;
      t.fertUsed++;
      t.gt = Math.min(c.grow, t.gt + c.grow * FERT_BOOST);
      S.fertMode = S.fert > 0;
      toast('🧪 Fertilized! Growth jumped ' + Math.round(FERT_BOOST * 100) + '%.');
      sfx('buy');
      return;
    }
    if (isReady(t)) harvestTile(t, false);
    else waterTile(t);
    return;
  }
  if (t.st === 'wither') {
    t.st = 'plow';
    t.dry = 0;
    t.weed = null;
    t.weedT = 0;
    toast('Cleared a withered crop.');
  }
}

function plantAt(t) {
  const c = CROPS[S.selCrop];
  if (S.gold < c.seed) {
    toast('Not enough gold — ' + c.name + ' seeds cost ' + c.seed + 'g.');
    sfx('error');
    return;
  }
  S.gold -= c.seed;
  t.st = 'crop';
  t.crop = c.id;
  t.gt = 0;
  t.water = c.water; // starts watered
  t.dry = 0;
  t.weed = null;
  t.weedT = 0;
  t.fertUsed = 0;
  // Classic global water: give a small grace so a freshly planted crop
  // isn't instantly parched when the shared meter is empty.
  if (S.settings.classicWater && S.water <= 0) S.water = 10;
  S.stats.planted++;
  sfx('plant');
}

function waterTile(t) {
  const c = CROPS_BY_ID[t.crop];
  if (S.settings.classicWater) {
    S.water = GLOBAL_WATER_MAX; // one shared meter refills for the whole farm
  } else {
    t.water = c.water;
  }
  t.dry = 0;
  sfx('water');
}

function harvestTile(t, sellDirect) {
  const cid = t.crop;
  const c = CROPS_BY_ID[cid];
  // Mastery level BEFORE this harvest counts (based on harvest history).
  // ★1+: +1 bonus XP · ★3: another +1 bonus XP
  const mLvl = masteryLevel(S.stats.byCrop[cid] || 0);
  const xpGain = 1 + (mLvl >= 1 ? 1 : 0) + (mLvl >= 3 ? 1 : 0);

  // Prestige "Free Harvest" boost: next N harvests pay double
  const freeBoost = (S.freeHarvests || 0) > 0;
  if (sellDirect) {
    S.gold += sellPrice(cid) * (freeBoost ? 2 : 1);
  } else {
    // Bonus yield: mastery (L2 15%, L3 30%) + random bushel (5%)
    let n = 1;
    if (mLvl >= 3 && Math.random() < 0.30) n++;
    else if (mLvl >= 2 && Math.random() < 0.15) n++;
    if (Math.random() < BUSHCH_CHANCE) {
      n++;
      S.stats.bushels++;
      toast('🧺 Bushel bonus! +' + n + ' ' + c.name + '.');
    }
    if (freeBoost) n *= 2;
    const cap = storageCap();
    const cur = S.inv[cid] || 0;
    if (cur >= cap) {
      toast('Storage full for ' + c.name + ' (' + cap + '). Sell some first.');
      return false;
    }
    S.inv[cid] = Math.min(cap, cur + n);
  }
  addXp(xpGain); // +1 XP per harvest (+2 when mastered)
  S.stats.harvests++;
  S.stats.byCrop[cid] = (S.stats.byCrop[cid] || 0) + 1;
  // Mastery level-up announcement
  const newLvl = masteryLevel(S.stats.byCrop[cid]);
  if (newLvl > (S.masterySeen[cid] || 0)) {
    S.masterySeen[cid] = newLvl;
    toast('⭐ ' + c.name + ' mastery ' + '★'.repeat(newLvl) +
          (newLvl === 3 ? ' — MASTERED!' : '!'));
    sfx('quest');
  }
  if (freeBoost) {
    S.freeHarvests--;
    if (S.freeHarvests === 0) toast('Free Harvest boost used up.');
  }
  sfx('harvest');
  t.st = 'plow';
  t.crop = null;
  t.gt = 0;
  t.water = 0;
  t.dry = 0;
  t.weed = null;
  t.weedT = 0;
  t.fertUsed = 0;
  // Harvester tool: auto-replant the same crop
  if (S.tools.harvester && S.gold >= c.seed) {
    S.gold -= c.seed;
    t.st = 'crop';
    t.crop = cid;
    t.gt = 0;
    t.water = c.water;
    t.dry = 0;
    t.weed = null;
    t.weedT = 0;
    t.fertUsed = 0;
  }
  return true;
}

function animalClick(kind, a) {
  const d = ANIMAL_DEFS[kind];
  if (a.st === 'ready') {
    const cur = S.inv[d.product] || 0;
    const cap = storageCap();
    if (cur >= cap) {
      toast('Storage full for ' + itemDef(d.product).name + ' (' + cap + ').');
      return;
    }
    S.inv[d.product] = cur + 1;
    if (d.product === 'egg') S.stats.eggs++;
    if (d.product === 'milk') S.stats.milk++;
    a.st = 'feed';
    a.t = 0;
    sfx('collect');
    return;
  }
  if (a.st === 'feed') {
    toast(d.name + ' is eating… ' + Math.ceil(d.feedTime - a.t) + 's left.');
  } else {
    toast(d.name + ' is producing… ' + Math.ceil(d.produceEvery - a.t) + 's left.');
  }
}

function buyAnimal(kind) {
  const d = ANIMAL_DEFS[kind];
  if (S.animals[kind].length >= PEN_CAP) {
    toast('The ' + d.plural.toLowerCase() + ' pen is full (' + PEN_CAP + ').');
    sfx('error');
    return;
  }
  if (S.gold < d.cost) {
    toast('Need ' + fmt(d.cost) + 'g for a ' + d.name.toLowerCase() + '.');
    sfx('error');
    return;
  }
  S.gold -= d.cost;
  S.animals[kind].push({ st: 'grow', t: 0, age: 0 });
  toast(d.icon + ' ' + d.name + ' bought!');
  sfx('buy');
}

function buyTool(id) {
  if (S.tools[id]) return;
  const d = TOOL_DEFS[id];
  if (S.gold < d.cost) {
    toast('Need ' + fmt(d.cost) + 'g for the ' + d.name + '.');
    sfx('error');
    return;
  }
  S.gold -= d.cost;
  S.tools[id] = true;
  toast(d.icon + ' ' + d.name + ' purchased — ' + d.desc + '.');
  sfx('build');
}

function buyMarket() {
  if (S.market) return;
  if (S.gold < MARKET_COST) { toast('Need ' + fmt(MARKET_COST) + 'g for the Market.'); sfx('error'); return; }
  S.gold -= MARKET_COST;
  S.market = true;
  toast('🏪 Market built! Use "Sell Ready" to harvest & sell everything at once.');
  sfx('build');
}

function buyBarn() {
  if (S.barn) { upgradeBarn(); return; }
  if (S.gold < BARN_COST) { toast('Need ' + fmt(BARN_COST) + 'g for the Barn.'); sfx('error'); return; }
  S.gold -= BARN_COST;
  S.barn = true;
  S.barnLvl = 1;
  toast('🏚️ Barn built! Storage raised to ' + storageCap() + ' per item type.');
  sfx('build');
}

function upgradeBarn() {
  if (!S.barn || S.barnLvl >= 3) return;
  const cost = BARN_UPGRADES[S.barnLvl - 1];
  if (S.gold < cost) { toast('Need ' + fmt(cost) + 'g for the Barn upgrade.'); sfx('error'); return; }
  S.gold -= cost;
  S.barnLvl++;
  toast('🏚️ Barn upgraded to Lv' + S.barnLvl + '! Storage: ' + storageCap() + ' per type.');
  sfx('build');
}

function buyHouse() {
  if (S.houses.length >= HOUSE.max) {
    toast('You can own at most ' + HOUSE.max + ' houses.');
    sfx('error');
    return;
  }
  if (S.gold < HOUSE.cost) { toast('Need ' + fmt(HOUSE.cost) + 'g for a House.'); sfx('error'); return; }
  S.gold -= HOUSE.cost;
  S.houses.push({ t: 0 });
  toast('🏠 House built! Earns ' + HOUSE.profit + 'g every ' + HOUSE.cycle + 's.');
  sfx('build');
}

function collectHouse(h) {
  const g = Math.floor(h.t / HOUSE.cycle) * HOUSE.profit;
  if (g <= 0) {
    toast('The house is still earning… ' + Math.ceil(HOUSE.cycle - (h.t % HOUSE.cycle)) + 's to next payout.');
    return;
  }
  S.gold += g;
  S.stats.goldEarned += g;
  h.t -= (g / HOUSE.profit) * HOUSE.cycle;
  toast('🏠 Collected ' + fmt(g) + 'g from your house.');
  sfx('coin');
}

function buyFactory(id) {
  const def = FACTORY_BY_ID[id];
  if (S.factories[id]) return;
  if (S.gold < def.cost) { toast('Need ' + fmt(def.cost) + 'g for the ' + def.name + '.'); sfx('error'); return; }
  S.gold -= def.cost;
  S.factories[id] = { st: 'idle', t: 0, lvl: 1, loaded: {} };
  toast(def.icon + ' ' + def.name + ' built. Click it to start production.');
  sfx('build');
}

function upgradeFactory(id) {
  const def = FACTORY_BY_ID[id];
  const f = S.factories[id];
  if (!f || f.lvl >= 3) return;
  const cost = Math.floor(def.cost * FACTORY_UPGRADE_MULT[f.lvl - 1]);
  if (S.gold < cost) { toast('Need ' + fmt(cost) + 'g to upgrade the ' + def.name + '.'); sfx('error'); return; }
  S.gold -= cost;
  f.lvl++;
  toast(def.icon + ' ' + def.name + ' upgraded to ★' + f.lvl + '! Process time: ' + procTime(def, f) + 's.');
  sfx('build');
}

// Classic mode: load ONE unit per click (like the 2011 original).
// Returns true if the factory is now running.
function classicLoadUnit(def, f) {
  if (!f.loaded) f.loaded = {};
  const loadedTotal = Object.values(f.loaded).reduce((a, b) => a + b, 0);
  const sets = recipeSets(def);
  // Continue the set that was started, else pick the first set we can contribute to
  let target = sets.find(s => s.some(r => (f.loaded[r.item] || 0) > 0));
  if (!target) {
    target = sets.find(s => s.some(r => (S.inv[r.item] || 0) > (f.loaded[r.item] || 0)));
  }
  const refundLoaded = () => {
    let refunded = 0;
    for (const k in f.loaded) {
      S.inv[k] = (S.inv[k] || 0) + f.loaded[k];
      refunded += f.loaded[k];
    }
    f.loaded = {};
    toast(def.name + ': out of inputs — ' + refunded + ' loaded item' + (refunded > 1 ? 's' : '') + ' returned.');
    sfx('error');
  };
  if (!target) {
    if (loadedTotal > 0) refundLoaded();
    else { toast(def.name + ' needs: ' + recipeText(def)); sfx('error'); }
    return false;
  }
  // Try to load one unit of the first ingredient still missing
  let loadedAny = false;
  for (const r of target) {
    const loaded = f.loaded[r.item] || 0;
    if (loaded < r.n && (S.inv[r.item] || 0) > loaded) {
      f.loaded[r.item] = loaded + 1;
      S.inv[r.item]--;
      loadedAny = true;
      break;
    }
  }
  if (!loadedAny) {
    // Partially loaded but nothing left to add — refund and stand down
    if (loadedTotal > 0) refundLoaded();
    return false;
  }
  // Fully loaded? Start processing.
  const done = target.every(r => (f.loaded[r.item] || 0) >= r.n);
  if (done) {
    f.loaded = {};
    f.st = 'run';
    f.t = 0;
    toast('🏭 ' + def.name + ' started (' + procTime(def, f) + 's).');
    sfx('start');
    return true;
  }
  const have = Object.values(f.loaded).reduce((a, b) => a + b, 0);
  const need = target.reduce((a, r) => a + r.n, 0);
  toast(def.name + ': loaded ' + have + '/' + need + ' — click again to add more.');
  sfx('buy');
  return false;
}

function factoryClick(id) {
  const def = FACTORY_BY_ID[id];
  let f = S.factories[id];
  if (!f) { buyFactory(id); return; }

  if (f.st === 'done') {
    const out = itemDef(def.out);
    const cap = storageCap();
    // Lv3 factories occasionally double their output
    let n = 1;
    if ((f.lvl || 1) >= 3 && Math.random() < 0.10) {
      n = 2;
      toast('★ Double output!');
    }
    const cur = S.inv[def.out] || 0;
    if (cur >= cap) {
      toast('Storage full for ' + out.name + ' (' + cap + ').');
      return;
    }
    S.inv[def.out] = Math.min(cap, cur + n);
    addXp(2); // +2 XP per product made
    S.stats.products++;
    f.st = 'idle';
    f.t = 0;
    toast(out.icon + ' +' + n + ' ' + out.name + ' (+' + sellPrice(def.out) + 'g value each)');
    sfx('ding');
    return;
  }
  if (f.st === 'run') {
    toast(def.name + ' is processing… ' + Math.ceil(procTime(def, f) - f.t) + 's left.');
    return;
  }
  // idle
  if (S.settings.classicLoading) {
    classicLoadUnit(def, f);
    return;
  }
  // Normal mode: start with the first affordable input set
  const set = recipeSets(def).find(s => s.every(r => (S.inv[r.item] || 0) >= r.n));
  if (!set) {
    toast(def.name + ' needs: ' + recipeText(def));
    sfx('error');
    return;
  }
  for (const r of set) S.inv[r.item] -= r.n;
  f.st = 'run';
  f.t = 0;
  toast('🏭 ' + def.name + ' started (' + procTime(def, f) + 's).');
  sfx('start');
}

function sellAllInv() {
  let g = 0, n = 0;
  for (const id in S.inv) {
    g += S.inv[id] * sellPrice(id);
    n += S.inv[id];
  }
  if (!n) { toast('Nothing to sell.'); sfx('error'); return; }
  S.gold += g;
  S.stats.goldEarned += g;
  S.inv = {};
  toast('💰 Sold ' + n + ' item' + (n > 1 ? 's' : '') + ' for ' + fmt(g) + 'g!');
  sfx('coin');
}

function sellAllReady() {
  if (!S.market) { toast('Build the Market first!'); return; }
  let n = 0, g = 0;
  for (const t of S.tiles) {
    if (t.st === 'crop' && isReady(t)) {
      const c = CROPS_BY_ID[t.crop];
      g += sellPrice(c.id);
      n++;
      harvestTile(t, true); // harvest + sell directly, XP still granted
    }
  }
  if (n) {
    S.stats.goldEarned += g;
    toast('🏪 Market sold ' + n + ' crop' + (n > 1 ? 's' : '') + ' for ' + fmt(g) + 'g!');
    sfx('coin');
  } else {
    toast('No ready crops to sell.');
  }
}

function expand() {
  const next = S.plotLevel + 1;
  if (next >= PLOT_SETS.length) { toast('Your farm is already fully expanded!'); return; }
  const p = PLOT_SETS[next];
  const lvl = levelInfo().level;
  if (lvl < p.level) { toast('Expansion requires level ' + p.level + ' (you are level ' + lvl + ').'); return; }
  if (S.gold < p.cost) { toast('Expansion costs ' + fmt(p.cost) + 'g.'); return; }
  S.gold -= p.cost;
  const old = S.tiles;
  const oldPs = PLOT_SETS[S.plotLevel];
  const tiles = Array.from({ length: p.cols * p.rows },
    () => ({ st: 'dirt', crop: null, gt: 0, water: 0, dry: 0, decor: null,
             weed: null, weedT: 0, fertUsed: 0 }));
  for (let r = 0; r < oldPs.rows; r++) {
    for (let c = 0; c < oldPs.cols; c++) {
      tiles[r * p.cols + c] = old[r * oldPs.cols + c];
    }
  }
  S.tiles = tiles;
  S.plotLevel = next;
  toast('🚜 Farm expanded to ' + p.plots + ' plots!');
  sfx('build');
}

function sellToMerchant() {
  const m = S.merchant;
  if (!m.active || !m.item) return;
  const n = S.inv[m.item] || 0;
  if (!n) {
    toast('You have no ' + itemDef(m.item).name + ' to sell right now.');
    sfx('error');
    return;
  }
  const d = itemDef(m.item);
  const g = Math.floor(n * sellPrice(m.item) * 1.5);
  S.gold += g;
  S.stats.goldEarned += g;
  S.inv[m.item] = 0;
  m.active = false;
  m.item = null;
  m.next = 120 + Math.random() * 120;
  toast('🛺 Sold ' + n + '× ' + d.name + ' for ' + fmt(g) + 'g (+50% bonus)!');
  sfx('coin');
}

function buyDecor(id) {
  const d = decorDef(id);
  if (S.gold < d.cost) {
    toast('Need ' + fmt(d.cost) + 'g for ' + d.name + '.');
    sfx('error');
    return;
  }
  S.gold -= d.cost;
  S.decorInv[id] = (S.decorInv[id] || 0) + 1;
  S.decorSel = id;
  sfx('buy');
}

function selectDecor(id) {
  if ((S.decorInv[id] || 0) <= 0) { buyDecor(id); return; }
  S.decorSel = id;
}

function toggleDecorate() {
  S.decorateMode = !S.decorateMode;
  toast(S.decorateMode
    ? '🎨 Decorate mode ON — click an empty plot to place, click a decoration to pick it up.'
    : 'Decorate mode off — back to farming.');
}

function decorClick(t) {
  if (t.st !== 'dirt') {
    toast('Decorations only sit on empty plots.');
    sfx('error');
    return;
  }
  if (t.decor) {
    S.decorInv[t.decor] = (S.decorInv[t.decor] || 0) + 1;
    toast('Picked up the ' + decorDef(t.decor).name + '.');
    t.decor = null;
    sfx('collect');
    return;
  }
  const sel = S.decorSel;
  if (!sel) {
    toast('Select a decoration first (Build tab).');
    sfx('error');
    return;
  }
  // Check seasonal availability
  const d = decorDef(sel);
  if (d.unlockedBy && d.unlockedBy !== seasonIdx()) {
    const season = SEASONS[d.unlockedBy].name.toLowerCase();
    toast(d.name + ' is only available in ' + season + '!');
    sfx('error');
    return;
  }
  if ((S.decorInv[sel] || 0) <= 0) {
    toast('You have no ' + d.name + ' left — buy more in the Build tab.');
    sfx('error');
    return;
  }
  S.decorInv[sel]--;
  t.decor = sel;
  sfx('plant');
}

// --- v0.5: fertilizer ---
function buyFert() {
  if (S.gold < FERT_COST) { toast('Need ' + FERT_COST + 'g for a fertilizer bag.'); sfx('error'); return; }
  S.gold -= FERT_COST;
  S.fert++;
  toast('🧪 Fertilizer bought (×' + S.fert + '). Toggle "Use" then click a growing crop.');
  sfx('buy');
}

function toggleFertMode() {
  if (S.fert <= 0) { toast('No fertilizer — buy one first.'); sfx('error'); return; }
  S.fertMode = !S.fertMode;
  toast(S.fertMode
    ? '🧪 Fertilizer armed — click a growing crop to apply (×' + S.fert + ' left).'
    : 'Fertilizer mode off.');
}

// --- v0.5: order board ---
function orderReady(o) {
  return o.items.every(r => (S.inv[r.item] || 0) >= r.n);
}

function deliverOrder(i) {
  const o = S.orders[i];
  if (!o) return;
  if (!orderReady(o)) {
    toast('Missing items for this order.');
    sfx('error');
    return;
  }
  for (const r of o.items) S.inv[r.item] -= r.n;
  S.gold += o.gold;
  S.stats.goldEarned += o.gold;
  addXp(o.xp);
  S.stats.orders++;
  toast('📦 Order delivered! +' + fmt(o.gold) + 'g, +' + o.xp + ' XP.');
  sfx('coin');
  S.orders[i] = makeOrder(); // a fresh order rolls in
}

function skipOrder(i) {
  if (!S.orders[i]) return;
  S.orders[i] = makeOrder();
  toast('📦 Order skipped — a new one arrived.');
}

// --- v0.5: neighbors ---
function neighborPlotClick(nbIdx, plotIdx) {
  const nb = S.neighbors[nbIdx];
  const p = nb && nb.plots[plotIdx];
  if (!p) return;
  const c = CROPS_BY_ID[p.crop];
  const grown = p.gt >= c.grow;

  if (p.regrow > 0) {
    toast(nb.name + "'s plot is resting — ready in " + Math.ceil(p.regrow) + 's.');
    return;
  }
  if (p.weed) {
    p.weed = null;
    grantHelp(nb);
    toast('You helped ' + nb.name + ' pull the weeds! 🌿');
    sfx('harvest');
    return;
  }
  if (p.thirsty && !grown) {
    p.thirsty = false;
    grantHelp(nb);
    toast('You helped ' + nb.name + ' water their crop! 💧');
    sfx('water');
    return;
  }
  if (grown) {
    // Steal it — risky if the neighbor owns a dog
    if (nb.dog && Math.random() < 0.5) {
      const fine = Math.min(S.gold, c.sell * 2);
      S.gold -= fine;
      toast('🐕 ' + nb.name + "'s dog caught you! Fine: " + fmt(fine) + 'g.');
      sfx('error');
      return;
    }
    const cap = storageCap();
    const cur = S.inv[p.crop] || 0;
    if (cur >= cap) {
      toast('Storage full for ' + c.name + ' (' + cap + ').');
      sfx('error');
      return;
    }
    S.inv[p.crop] = cur + 1;
    S.stats.stolen++;
    p.regrow = 60 + Math.random() * 60; // plot rests, then replants itself
    toast('🤫 You swiped a ripe ' + c.name + ' from ' + nb.name + '!');
    sfx('collect');
    return;
  }
  toast(nb.name + "'s " + c.name + ' is still growing…');
}

function grantHelp(nb) {
  if (nb.helpDay !== S.day) { nb.helpDay = S.day; nb.helps = HELPS_PER_DAY; }
  if (nb.helps > 0) {
    nb.helps--;
    S.gold += HELP_REWARD_GOLD;
    S.stats.goldEarned += HELP_REWARD_GOLD;
    addXp(HELP_REWARD_XP);
    S.stats.helped++;
    toast('+' + HELP_REWARD_GOLD + 'g, +' + HELP_REWARD_XP + ' XP for helping! (' + nb.helps + ' helps left today)');
  } else {
    toast('You already helped ' + nb.name + ' a lot today — no reward, but still nice of you!');
  }
}

// --- v0.5: helper ---
function hireHelper() {
  if (S.helper > 0) { toast('Your helper is already working (' + Math.ceil(S.helper) + 's left).'); return; }
  if (S.gold < HELPER_COST) { toast('Need ' + fmt(HELPER_COST) + 'g to hire a helper for a day.'); sfx('error'); return; }
  S.gold -= HELPER_COST;
  S.helper = DAY_LEN;
  S.helperT = 0;
  toast('🧑‍🌾 Helper hired for one day! They auto-harvest & collect every 15s.');
  sfx('buy');
}

function helperAct() {
  let crops = 0, goods = 0;
  // Harvest up to 3 ready crops
  let done = 0;
  for (const t of S.tiles) {
    if (done >= 3) break;
    if (t.st === 'crop' && isReady(t) && harvestTile(t, false)) { crops++; done++; }
  }
  // Collect ready animals
  for (const kind of PEN_ORDER) {
    for (const a of S.animals[kind]) {
      if (a.st === 'ready') {
        const before = S.inv[ANIMAL_DEFS[kind].product] || 0;
        animalClick(kind, a);
        if ((S.inv[ANIMAL_DEFS[kind].product] || 0) > before) goods++;
      }
    }
  }
  // Collect house income
  for (const h of S.houses) {
    const g = Math.floor(h.t / HOUSE.cycle) * HOUSE.profit;
    if (g > 0) {
      S.gold += g;
      S.stats.goldEarned += g;
      h.t -= (g / HOUSE.profit) * HOUSE.cycle;
      goods++;
    }
  }
  if (crops || goods) {
    toast('🧑‍🌾 Helper: +' + crops + ' crops, +' + goods + ' collections.');
  }
}

// --- v0.5: prestige ---
function canPrestige() {
  return levelInfo().level >= PRESTIGE_MIN_LEVEL && S.stats.goldEarned >= PRESTIGE_MIN_EARNED;
}

function doPrestige() {
  if (!canPrestige()) {
    toast('Prestige requires level ' + PRESTIGE_MIN_LEVEL + ' and ' +
          fmt(PRESTIGE_MIN_EARNED) + 'g lifetime earnings.');
    sfx('error');
    return;
  }
  try {
    if (!confirm('Prestige resets your farm (gold, land, buildings, animals, quests) ' +
        'but keeps achievements & lifetime stats. Gain: +' + Math.round(PRESTIGE_BONUS * 100) +
        '% sell prices forever. Continue?')) return;
  } catch (e) { return; }
  const keep = {
    ach: S.ach,
    stats: S.stats,
    prestige: S.prestige + 1,
    settings: S.settings,
    weather: S.weather,
    day: S.day,
    dayT: S.dayT,
    neighbors: S.neighbors,
    masterySeen: S.masterySeen,
  };
  newGame();
  S.ach = keep.ach;
  S.stats = keep.stats;
  S.prestige = keep.prestige;
  S.settings = keep.settings;
  S.weather = keep.weather;
  S.day = keep.day;
  S.dayT = keep.dayT;
  S.neighbors = keep.neighbors;
  S.masterySeen = keep.masterySeen;
  saveGame();
  toast('🌟 PRESTIGE ' + S.prestige + '! All sell prices +' +
        Math.round(S.prestige * PRESTIGE_BONUS * 100) + '%. A new farm begins!');
  sfx('levelup');
}

// --- Legacy Bonuses (Prestige 2+): These persist across resets ---
const PRESTIGE_LEGACY = [
  { name: 'Golden Seeds', desc: 'Harvests give +10% bonus XP', minPrestige: 1, effect: 'xpMult' },
  { name: 'Factory Mastery', desc: 'Factory products give +2 XP instead of +1', minPrestige: 2, effect: 'factoryXp' },
  { name: 'Water Efficiency', desc: 'Water lasts 20% longer', minPrestige: 3, effect: 'waterMult' },
  { name: 'Harvest Rush', desc: 'Helper now harvests 5 crops (was 3)', minPrestige: 4, effect: 'helperCrops' },
  { name: 'Season Mastery', desc: 'Seasons give +5% growth, max +25%', minPrestige: 5, effect: 'seasonMult' },
  { name: 'Double Harvest', desc: '20% chance for double crops (mastered)', minPrestige: 6, effect: 'doubleChance' },
  { name: 'Order Mastery', desc: 'Orders pay +15% gold per prestige', minPrestige: 7, effect: 'orderMult' },
  { name: 'Fishing Pro', desc: 'Fish sell for +25% gold', minPrestige: 8, effect: 'fishMult' },
];

function getLegacyBonus(type) {
  let bonus = 1;
  for (const leg of PRESTIGE_LEGACY) {
    if (leg.effect === type && S.prestige >= leg.minPrestige) {
      switch (type) {
        case 'xpMult': bonus *= 1.10; break;
        case 'factoryXp': bonus = bonus; // handled in factory click
        case 'waterMult': bonus *= 1.20; break;
        case 'helperCrops': bonus = 5 + Math.floor(S.prestige / 2); break;
        case 'seasonMult': bonus = 1 + 0.05 * Math.min(5, Math.floor(S.prestige / 5)); break;
        case 'doubleChance': bonus = 0.20 + (S.prestige - 6) * 0.05; break;
        case 'orderMult': bonus += 0.15 * S.prestige; break;
        case 'fishMult': bonus = 1 + 0.25 * S.prestige; break;
      }
    }
  }
  return bonus;
}

// --- Season Pass / Monthly Challenges ---
const SEASON_CHALLENGES = {
  spring: [
    { desc: 'Harvest 50 crops', reward: 100, icon: '🌱' },
    { desc: 'Make 20 factory products', reward: 200, icon: '🏭' },
    { desc: 'Complete 5 orders', reward: 150, icon: '📦' },
  ],
  summer: [
    { desc: 'Earn 5000g', reward: 200, icon: '☀️' },
    { desc: 'Help 10 neighbor plots', reward: 100, icon: '🤝' },
    { desc: 'Collect 20 eggs', reward: 150, icon: '🥚' },
  ],
  autumn: [
    { desc: 'Harvest 100 crops', reward: 300, icon: '🍂' },
    { desc: 'Steal 5 crops', reward: 250, icon: '🤫' },
    { desc: 'Catch 30 fish', reward: 200, icon: '🎣' },
  ],
  winter: [
    { desc: 'Don\'t let any crops wither', reward: 400, icon: '❄️' },
    { desc: 'Make 50 products', reward: 350, icon: '🍰' },
    { desc: 'Buy 10 decorations', reward: 300, icon: '🎨' },
  ],
};

// --- Prestige Storage (currency for time-skip purchases) ---
function canPrestigeSkip() {
  return S.prestige >= 2 && S.prestigeStorage < 100;
}

// --- Prestige Shop Items ---
const PRESTIGE_STORAGE_CAP = 500;
const PRESTIGE_SHOP = [
  { id: 'timeSkip', name: 'Time Skip', desc: 'Jump 10 minutes forward', cost: 15, effect: 'skip' },
  { id: 'doubleSpeed', name: 'Production Boost', desc: '2x factory speed for 5 min', cost: 8, effect: 'double' },
  { id: 'freeHarvest', name: 'Free Harvest', desc: 'Next 10 harvests are free', cost: 5, effect: 'harvest' },
  { id: 'instantGrow', name: 'Instant Grow', desc: 'All crops grow 50% faster for 30 min', cost: 20, effect: 'grow' },
  { id: 'storageBoost', name: 'Storage Boost', desc: 'Double storage cap for 1 hour', cost: 15, effect: 'storage' },
  { id: 'prestigeRefill', name: 'Prestige Refill', desc: 'Earn 50 storage units', cost: 30, effect: 'refill' },
  { id: 'megaSkip', name: 'Mega Skip', desc: 'Jump 1 hour forward', cost: 60, effect: 'megaskip' },
  { id: 'freeFishing', name: 'Free Fishing', desc: 'First 50 fish caught are free', cost: 20, effect: 'fishfree' },
  { id: 'timeWarp1', name: 'Time Warp', desc: 'Warp 1 hour - get gold & XP rewards', cost: 40, effect: 'timeWarp', hours: 1 },
  { id: 'timeWarp2', name: 'Time Warp 2h', desc: 'Warp 2 hours - bigger rewards', cost: 75, effect: 'timeWarp', hours: 2 },
  { id: 'timeWarp5', name: 'Time Warp 5h', desc: 'Warp 5 hours - massive rewards', cost: 150, effect: 'timeWarp', hours: 5 },
];

function buyPrestigeItem(id) {
  const item = PRESTIGE_SHOP.find(i => i.id === id);
  if (!item) return;
  if (S.prestigeStorage < item.cost) {
    toast('Need ' + item.cost + ' prestige storage');
    return;
  }
  S.prestigeStorage -= item.cost;
  switch (item.effect) {
    case 'skip':
      // Skip time - simulate 10 minutes of updates
      for (let i = 0; i < 600; i++) update(1);
      S.stats.timeSkips = (S.stats.timeSkips || 0) + 1;
      toast('⏩ Time skipped 10 minutes!');
      break;
    case 'double':
      // Set temporary boost
      S.tempBoost = { type: 'speed', mult: 2, end: Date.now() + 300000 }; // 5 min
      toast('Production boosted 2x for 5 minutes!');
      break;
    case 'harvest':
      S.freeHarvests = (S.freeHarvests || 0) + 10;
      toast('Next 10 harvests are free!');
      break;
    case 'grow': {
      // Temporarily increase growth rate (state-based so it stacks & survives reloads)
      const nowGrow = Date.now();
      const growBase = (S.tempGrow && S.tempGrow.end > nowGrow) ? S.tempGrow.mult : 1;
      S.tempGrow = { mult: Math.min(3, growBase * 1.5), end: nowGrow + 1800000 }; // 30 min, stacks up to 3x
      toast('🌱 All crops grow ×' + S.tempGrow.mult + ' for 30 minutes!');
      break;
    }
    case 'storage': {
      S.tempStorage = { mult: 2, end: Date.now() + 3600000 }; // 1 hour
      toast('Double storage cap for 1 hour!');
      break;
    }
    case 'refill':
      S.prestigeStorage = Math.min(PRESTIGE_STORAGE_CAP, (S.prestigeStorage || 0) + 50);
      toast('Earned 50 prestige storage!');
      break;
    case 'megaskip':
      // Skip 1 hour of updates (3600 seconds)
      for (let i = 0; i < 3600; i++) update(1);
      S.stats.timeSkips = (S.stats.timeSkips || 0) + 1;
      toast('⏩ Time skipped 1 hour!');
      break;
    case 'fishfree':
      S.freeFish = (S.freeFish || 0) + 50;
      toast('Next 50 fish caught are free!');
      break;
    case 'timeWarp': {
      // For longer time skips, give rewards based on current farm state
      const hours = item.hours || 1;
      // Estimate gold/XP production based on harvests and products
      const estGold = Math.max(100, Math.floor((S.stats.goldEarned / Math.max(1, S.day)) * hours * 0.5));
      const estXp = Math.max(10, Math.floor((S.stats.harvests / Math.max(1, S.day)) * hours * 0.3));
      S.gold = (S.gold || 0) + estGold;
      S.xp = (S.xp || 0) + estXp;
      S.prestigeStorage = Math.min(PRESTIGE_STORAGE_CAP, (S.prestigeStorage || 0) + hours);
      S.stats.timeSkips = (S.stats.timeSkips || 0) + 1;
      toast(`⏩ Warped through ${hours} hour(s)! Got ${fmt(estGold)}g, ${estXp}XP, +${hours} storage!`);
      break;
    }
  }
}

// --- v0.5: classic-mode settings toggles ---
function toggleSetting(key) {
  S.settings[key] = !S.settings[key];
  const on = S.settings[key];
  if (key === 'classicWater') {
    if (on) {
      S.water = GLOBAL_WATER_MAX;
      toast('💧 Classic water ON — one shared meter; clicking any crop refills the whole farm.');
    } else {
      for (const t of S.tiles) {
        if (t.st === 'crop') { t.water = CROPS_BY_ID[t.crop].water; t.dry = 0; }
      }
      toast('Classic water OFF — each crop has its own meter again.');
    }
  } else if (key === 'classicRecipes') {
    toast(on
      ? '📜 Classic 2011 recipes ON — deeper original production chains.'
      : '📜 Classic recipes OFF — using the balanced recipe set.');
  } else if (key === 'classicLoading') {
    toast(on
      ? '🏭 Classic loading ON — factories accept ONE unit per click.'
      : '🏭 Classic loading OFF — factories load all inputs at once.');
  }
  sfx('buy');
}

// ------------------------------ UPDATE --------------------------------

let plowT = 0, irrT = 0, saveT = 0;

function witherCrop(t) {
  t.st = 'wither';
  t.crop = null;
  t.gt = 0;
  t.water = 0;
  t.weed = null;
  t.weedT = 0;
  t.fertUsed = 0;
  S.stats.withered++;
}

function update(dt) {
  const classicWater = S.settings.classicWater;
  if (classicWater) S.water = Math.max(0, S.water - dt);
  const growMult = seasonMult() * tempGrowMult();

  // Crops: grow only while watered; wither after staying dry too long.
  // Weeds/pests pause growth and ruin the crop if ignored too long.
  for (const t of S.tiles) {
    if (t.st !== 'crop') continue;
    const c = CROPS_BY_ID[t.crop];
    const hasWater = classicWater ? S.water > 0 : t.water > 0;
    if (hasWater) {
      if (!classicWater) t.water = Math.max(0, t.water - dt);
      t.dry = 0;
      if (!t.weed && t.gt < c.grow) {
        t.gt = Math.min(c.grow, t.gt + dt * growMult);
      }
      // Random weeds & pests on growing (not yet ripe) crops
      if (!t.weed && t.gt < c.grow && Math.random() < WEED_CHANCE * dt) {
        t.weed = Math.random() < 0.5 ? 'weed' : 'pest';
        t.weedT = 0;
      }
    } else {
      t.dry += dt;
      if (t.dry >= DRY_TO_WITHER) { witherCrop(t); continue; }
    }
    if (t.weed) {
      t.weedT += dt;
      if (t.weedT >= WEED_TO_WITHER) {
        toast('🥀 ' + (t.weed === 'pest' ? 'Pests' : 'Weeds') + ' ruined a crop!');
        witherCrop(t);
      }
    }
  }

  // Animals
  for (const kind of PEN_ORDER) {
    const d = ANIMAL_DEFS[kind];
    for (const a of S.animals[kind]) {
      a.t += dt;
      a.age = (a.age || 0) + dt;
      if (a.st === 'grow' && a.t >= d.produceEvery) a.st = 'ready';
      else if (a.st === 'feed' && a.t >= d.feedTime) { a.st = 'grow'; a.t = 0; }
    }
  }

  // Houses (passive income, capped so returning players aren't overwhelmed)
  for (const h of S.houses) {
    h.t = Math.min(h.t + dt, HOUSE.cycle * HOUSE.capCycles);
  }

  // Factories (Production Boost prestige item speeds these up)
  const boostActive = S.tempBoost && S.tempBoost.end > Date.now();
  const speedMult = boostActive ? S.tempBoost.mult : 1;
  for (const id in S.factories) {
    const f = S.factories[id];
    if (f.st === 'run') {
      f.t += dt * speedMult;
      const pt = procTime(FACTORY_BY_ID[id], f);
      if (f.t >= pt) { f.st = 'done'; f.t = pt; }
    }
  }

  // Day/night cycle + seasons
  S.dayT += dt;
  if (S.dayT >= DAY_LEN) { S.dayT -= DAY_LEN; S.day++; }
  // Track distinct seasons experienced (for the All Seasons quest)
  const curSeason = seasonIdx();
  if (curSeason !== (S.lastSeasonIdx || 0)) {
    S.seasonsSeen = Math.min(4, (S.seasonsSeen || 0) + 1);
    S.lastSeasonIdx = curSeason;
  }

  // Weather: rain auto-waters every crop, washes away weeds, and
  // keeps the classic global meter full. Winters rain more often.
  S.weather.t -= dt;
  if (S.weather.t <= 0) {
    if (S.weather.kind === 'sunny') {
      S.weather = { kind: 'rain', t: 20 + Math.random() * 25 };
      toast("🌧️ It's raining! Your crops water themselves.");
      S.stats.rains++;
      sfx('rain');
    } else {
      const winter = seasonIdx() === 3;
      S.weather = { kind: 'sunny', t: (45 + Math.random() * 75) * (winter ? 0.55 : 1) };
      toast('☀️ The rain has passed.');
    }
  }
  if (S.weather.kind === 'rain') {
    if (classicWater) S.water = GLOBAL_WATER_MAX;
    for (const t of S.tiles) {
      if (t.st === 'crop') {
        if (!classicWater) t.water = CROPS_BY_ID[t.crop].water;
        t.dry = 0;
        t.weed = null;   // rain washes weeds & pests away
        t.weedT = 0;
      }
    }
  }

  // Order board: tick timers, replace expired orders
  for (let i = 0; i < S.orders.length; i++) {
    const o = S.orders[i];
    if (!o) { S.orders[i] = makeOrder(); continue; }
    o.t -= dt;
    if (o.t <= 0) S.orders[i] = makeOrder();
  }

  // Neighbor farms: crops grow, empty plots replant themselves
  for (const nb of S.neighbors) {
    for (const p of nb.plots) {
      if (p.regrow > 0) {
        p.regrow -= dt;
        if (p.regrow <= 0) Object.assign(p, newNeighborPlot());
        continue;
      }
      const c = CROPS_BY_ID[p.crop];
      if (!p.weed && !p.thirsty && p.gt < c.grow) {
        p.gt = Math.min(c.grow, p.gt + dt * growMult);
      }
    }
  }

  // Helper: works for one day, acts every 15s
  if (S.helper > 0) {
    S.helper = Math.max(0, S.helper - dt);
    S.helperT += dt;
    if (S.helperT >= 15) {
      S.helperT = 0;
      helperAct();
    }
    if (S.helper === 0) toast('🧑‍🌾 Your helper has gone home for the day.');
  }

  // Traveling merchant: visits sometimes, pays +50% for one item type
  if (S.merchant.active) {
    S.merchant.t -= dt;
    if (S.merchant.t <= 0) {
      S.merchant.active = false;
      S.merchant.item = null;
      S.merchant.next = 120 + Math.random() * 120;
      toast('🛺 The traveling merchant rides off.');
    }
  } else {
    S.merchant.next -= dt;
    if (S.merchant.next <= 0) {
      const items = Object.keys(S.inv).filter(k => S.inv[k] > 0);
      if (items.length) {
        S.merchant.item = items[Math.floor(Math.random() * items.length)];
        S.merchant.active = true;
        S.merchant.t = 60;
        toast('🛺 Traveling merchant! Pays +50% for ' + itemDef(S.merchant.item).name + ' (60s).');
        sfx('merchant');
      } else {
        S.merchant.next = 30; // nothing to buy yet — check back soon
      }
    }
  }

  // Quests: auto-claim any completed ones (chain is sequential)
  while (S.questIdx < QUESTS.length) {
    const q = QUESTS[S.questIdx];
    if (q.cur(S) >= q.need) {
      S.gold += q.reward;
      S.stats.goldEarned += q.reward;
      toast('📜 Quest complete: ' + q.title + '! +' + fmt(q.reward) + 'g');
      sfx('quest');
      S.questIdx++;
    } else {
      break;
    }
  }

  // Achievements
  for (const a of ACHIEVEMENTS) {
    if (!S.ach[a.id] && a.check(S)) {
      S.ach[a.id] = true;
      toast('🏆 Achievement unlocked: ' + a.name + '!');
      sfx('quest');
    }
  }

  // Plow tool: 0.5 tiles/sec => one plot every 2s
  if (S.tools.plow) {
    plowT += dt;
    if (plowT >= 2) {
      plowT = 0;
      const t = S.tiles.find(t => t.st === 'dirt');
      if (t) t.st = 'plow';
    }
  }

  // Irrigation tool: water every drying crop every second
  if (S.tools.irrigation) {
    irrT += dt;
    if (irrT >= 1) {
      irrT = 0;
      if (S.settings.classicWater) S.water = GLOBAL_WATER_MAX;
      for (const t of S.tiles) {
        if (t.st === 'crop') {
          if (!S.settings.classicWater) t.water = CROPS_BY_ID[t.crop].water;
          t.dry = 0;
        }
      }
    }
  }

  // Autosave every 10s
  saveT += dt;
  if (saveT >= 10) { saveT = 0; saveGame(); }
  
  // Fishing timer
  if (S.fishingLoc?.active) {
    S.fishingLoc.timer += dt;
    const { catchMult } = fishEquipMults();
    const catchInterval = 2 / catchMult;
    if (S.fishingLoc.timer >= catchInterval) {
      S.fishingLoc.timer = 0;
      tryCatchFish();
    }
  }
}

// Catch the farm up after being away (1s steps, capped at 1 hour)
function catchUp(sec) {
  let rem = Math.min(sec, 3600);
  while (rem > 0) {
    const step = Math.min(1, rem);
    update(step);
    rem -= step;
  }
}

// ---------------------------- SAVE / LOAD ------------------------------

function saveGame() {
  try {
    S.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
  } catch (e) { /* storage unavailable — ignore */ }
}

function loadGame() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  if (!raw) return false;
  try {
    S = JSON.parse(raw);
  } catch (e) { return false; }
  if (!S || !Array.isArray(S.tiles)) return false;
  migrate();
  const elapsed = (Date.now() - (S.savedAt || Date.now())) / 1000;
  if (elapsed > 2) {
    // Snapshot for the "while you were away" summary
    const before = {
      withered: S.stats.withered, rains: S.stats.rains,
      day: S.day, level: levelInfo().level, gold: S.gold,
    };
    catchUp(elapsed);
    if (elapsed >= 60) {
      offlineSummary = {
        elapsed: Math.min(elapsed, 3600),
        withered: S.stats.withered - before.withered,
        rains: S.stats.rains - before.rains,
        days: S.day - before.day,
        levels: levelInfo().level - before.level,
        gold: S.gold - before.gold,
      };
    }
  }
  toast('🌾 Welcome back! The farm ran for ' + Math.floor(Math.min(elapsed, 3600)) + 's while you were away.');
  return true;
}

// "While you were away" modal (runtime only, not saved)
let offlineSummary = null;

function fmtDuration(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h) return h + 'h ' + m + 'm';
  if (m) return m + 'm ' + s + 's';
  return s + 's';
}

// Fill in fields added after a save was created (old saves stay playable)
function migrate() {
  if (!S.animals) S.animals = { chicken: [], cow: [] };
  for (const k of Object.keys(ANIMAL_DEFS)) {
    if (!Array.isArray(S.animals[k])) S.animals[k] = [];
  }
  if (!S.tools) S.tools = { plow: false, harvester: false, irrigation: false };
  if (!S.stats || typeof S.stats !== 'object') S.stats = freshStats();
  const fs = freshStats();
  for (const k of Object.keys(fs)) if (S.stats[k] === undefined) S.stats[k] = fs[k];
  if (typeof S.questIdx !== 'number') S.questIdx = 0;
  if (!S.weather || typeof S.weather.t !== 'number') S.weather = { kind: 'sunny', t: 60 };
  if (typeof S.dayT !== 'number') S.dayT = 30;
  if (typeof S.day !== 'number') S.day = 1;
  if (!S.merchant || typeof S.merchant !== 'object') {
    S.merchant = { active: false, t: 0, item: null, next: 75 };
  }
  if (!S.decorInv || typeof S.decorInv !== 'object') S.decorInv = {};
  if (S.decorSel === undefined) S.decorSel = null;
  if (typeof S.decorateMode !== 'boolean') S.decorateMode = false;
  if (!S.ach || typeof S.ach !== 'object') S.ach = {};
  // --- v0.5 migrations ---
  const defSettings = { classicRecipes: false, classicLoading: false, classicWater: false };
  if (!S.settings || typeof S.settings !== 'object') S.settings = { ...defSettings };
  for (const k of Object.keys(defSettings)) {
    if (typeof S.settings[k] !== 'boolean') S.settings[k] = defSettings[k];
  }
  if (typeof S.water !== 'number') S.water = GLOBAL_WATER_MAX;
  if (typeof S.fert !== 'number') S.fert = 0;
  if (typeof S.fertMode !== 'boolean') S.fertMode = false;
  if (!Array.isArray(S.orders)) S.orders = [];
  while (S.orders.length < ORDER_SLOTS) S.orders.push(makeOrder());
  if (!Array.isArray(S.neighbors) || S.neighbors.length === 0) fillNeighbors();
  if (typeof S.helper !== 'number') S.helper = 0;
  if (typeof S.helperT !== 'number') S.helperT = 0;
  if (typeof S.prestige !== 'number') S.prestige = 0;
  if (typeof S.prestigeStorage !== 'number') S.prestigeStorage = 0;
  if (typeof S.seasonsSeen !== 'number') S.seasonsSeen = 0;
  if (typeof S.lastSeasonIdx !== 'number') S.lastSeasonIdx = 0;
  if (!S.waterOwned || typeof S.waterOwned !== 'object') S.waterOwned = {};
  if (!S.masterySeen || typeof S.masterySeen !== 'object') S.masterySeen = {};
  if (typeof S.barnLvl !== 'number') S.barnLvl = S.barn ? 1 : 0;
  // tiles gained weed/fert fields in v0.5
  for (const t of S.tiles) {
    if (t.weed === undefined) t.weed = null;
    if (typeof t.weedT !== 'number') t.weedT = 0;
    if (typeof t.fertUsed !== 'number') t.fertUsed = 0;
  }
  // factories gained lvl + loaded fields
  for (const id in S.factories) {
    const f = S.factories[id];
    if (typeof f.lvl !== 'number') f.lvl = 1;
    if (!f.loaded || typeof f.loaded !== 'object') f.loaded = {};
  }
}

function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  newGame();
  selItem = null;
  msgs.length = 0;
  toast('🌱 New farm started. Good luck!');
}

// Portable save codes (base64) so progress can be moved between browsers
function exportSave() {
  try {
    saveGame();
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    prompt('Copy your save code and keep it safe:', code);
  } catch (e) {
    toast('❌ Export failed in this browser.');
  }
}

function importSave() {
  let code = null;
  try { code = prompt('Paste your save code:'); } catch (e) { return; }
  if (!code) return;
  try {
    const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!obj || !Array.isArray(obj.tiles)) throw new Error('bad save');
    S = obj;
    migrate();
    saveGame();
    resetCam();
    toast('📥 Save imported — welcome back!');
    sfx('quest');
  } catch (e) {
    toast('❌ That save code is not valid.');
    sfx('error');
  }
}

// ---------------------------- CANVAS SETUP -----------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 800;

// Layout constants (world coordinates — the camera pans/zooms this space)
const HUD_H = 60;
const FARM_W = 880;                              // farm area width (x: 0..880)
const PEN_Y = 66, PEN_ROW_H = 68, PEN_Y2 = 138;  // two rows of animal pens
const PLOT_TOP = 212, PLOT_AVAIL_H = 336;        // plot grid area y: 212..548
const BUILD_Y1 = 562, BUILD_Y2 = 628, BUILD_H = 62;
const LOG_Y = 704;
const PANEL_X = 888, PANEL_W = 384; // right panel x: 888..1272
const TAB_Y = 66, TAB_H = 26;
const CONTENT_Y = 100, CONTENT_H = 456; // shop content 100..556
const INV_Y = 560;

// HiDPI-crisp rendering: the game draws in a fixed 1280x800 virtual space;
// the backing store is upscaled (max 2x) when the display needs it, and
// downscaled by CSS on small screens. All drawing stays in virtual coords.
let RES = 1;
function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const r = canvas.getBoundingClientRect();
  const need = r.width > 0 ? (r.width * dpr) / W : 1;
  const res = Math.max(1, Math.min(2, Math.ceil(need)));
  if (res !== RES || canvas.width !== W * RES) {
    RES = res;
    canvas.width = W * RES;
    canvas.height = H * RES;
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
  }
}
window.addEventListener('resize', fitCanvas);

// --------------------------- CAMERA (pan & zoom) -----------------------
// The farm area (pens + plots + buildings) is a "world" drawn through a
// camera: drag to pan, wheel/pinch to zoom (1x..3x). HUD, shop panel and
// overlays stay in fixed screen space.
const VIEW = { x: 0, y: 62, w: 880, h: 638 }; // farm viewport on screen
const cam = { x: 0, y: VIEW.y, z: 1 };

function clampCam() {
  const vw = VIEW.w / cam.z, vh = VIEW.h / cam.z;
  // Allow camera to pan within the farm area (FARM_W) but not beyond
  // At zoom=1, camera can move from x=0 to x=W-880=400
  cam.x = Math.max(0, Math.min(W - vw, cam.x));
  cam.y = Math.max(VIEW.y, Math.min(VIEW.y + VIEW.h - vh, cam.y));
}

function resetCam() {
  cam.x = 0;
  cam.y = VIEW.y;
  cam.z = 1;
}

// world -> screen mapping (matches the ctx transform used when drawing)
function w2s(wx, wy) {
  return { x: (wx - cam.x) * cam.z, y: (wy - cam.y) * cam.z + VIEW.y };
}

// hotspot registered in world coordinates
function wHS(wx, wy, ww, wh, cb, tip) {
  const p = w2s(wx, wy);
  hs(p.x, p.y, ww * cam.z, wh * cam.z, cb, tip);
}

function zoomAt(sx, sy, factor) {
  const z0 = cam.z;
  const z1 = Math.max(1, Math.min(3, z0 * factor));
  if (z1 === z0) return;
  const wx = cam.x + sx / z0;
  const wy = cam.y + (sy - VIEW.y) / z0;
  cam.x = wx - sx / z1;
  cam.y = wy - (sy - VIEW.y) / z1;
  cam.z = z1;
  clampCam();
}

// --------------------------- DRAW HELPERS ------------------------------

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function txt(s, x, y, size, color, align, baseline, weight) {
  ctx.font = (weight ? weight + ' ' : '') + size + 'px system-ui, "Segoe UI", sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = baseline || 'alphabetic';
  ctx.fillText(s, x, y);
}

function emoji(s, x, y, size, align, baseline) {
  ctx.font = size + 'px "Segoe UI Emoji", system-ui, sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = baseline || 'middle';
  ctx.fillText(s, x, y);
}

function bar(x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

const hotspots = [];
function hs(x, y, w, h, cb, title) {
  hotspots.push({ x, y, w, h, cb, title });
}

function button(x, y, w, h, label, opts) {
  opts = opts || {};
  const enabled = opts.enabled !== false;
  ctx.fillStyle = enabled ? (opts.accent || '#5a4a2e') : '#3a3428';
  rr(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = enabled ? '#7a6a4a' : '#4a4438';
  ctx.stroke();
  txt(label, x + w / 2, y + h / 2, opts.size || 13, enabled ? '#f0e6d2' : '#8a7f6a', 'center', 'middle');
  if (enabled && opts.cb) {
    if (opts.world) wHS(x, y, w, h, opts.cb, opts.tip);
    else hs(x, y, w, h, opts.cb, opts.tip);
  }
}

function shopRow(x, y, w, h, o) {
  const enabled = o.enabled !== false && !o.dim;
  ctx.fillStyle = o.selected ? '#4a5a2a' : (enabled ? '#3a3126' : '#332c22');
  rr(x, y, w, h, 6);
  ctx.fill();
  if (o.selected) { ctx.strokeStyle = '#c9d97a'; ctx.stroke(); }
  ctx.globalAlpha = o.dim ? 0.45 : 1;
  if (o.icon) emoji(o.icon, x + 20, y + h / 2, Math.min(22, h - 12));
  ctx.globalAlpha = 1;
  txt(o.title, x + 40, y + h / 2 - (o.sub ? 8 : 0), 13, enabled ? '#f0e6d2' : '#9a8f7a', 'left', 'middle');
  if (o.sub) txt(o.sub, x + 40, y + h / 2 + 9, 10.5, '#b8a888', 'left', 'middle');
  if (o.right) txt(o.right, x + w - 10, y + h / 2, 11.5, enabled ? '#ffd75e' : '#8a7a5e', 'right', 'middle');
  if (o.cb && enabled) hs(x, y, w, h, o.cb, o.tip || o.title);
}

// ---------------------------- TILE DRAWING -----------------------------

function drawSoil(x, y, s, tilled) {
  ctx.fillStyle = tilled ? '#6f4a2c' : '#8a5f3c';
  ctx.fillRect(x, y, s, s);
  if (tilled) {
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath();
    for (let i = 1; i <= 3; i++) {
      const ly = y + (s * i) / 4;
      ctx.moveTo(x + 3, ly);
      ctx.lineTo(x + s - 3, ly);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,.15)';
    ctx.fillRect(x + s * 0.25, y + s * 0.3, 3, 3);
    ctx.fillRect(x + s * 0.65, y + s * 0.6, 3, 3);
    ctx.fillRect(x + s * 0.45, y + s * 0.75, 2, 2);
  }
}

function drawTile(t, x, y, s) {
  if (t.st === 'crop' || t.st === 'wither') drawSoil(x, y, s, true);
  else drawSoil(x, y, s, t.st === 'plow');

  if (t.st === 'crop') {
    const c = CROPS_BY_ID[t.crop];
    const ready = isReady(t);
    const r = t.gt / c.grow;
    const stage = ready ? 3 : (r < 0.34 ? 0 : r < 0.67 ? 1 : 2);
    const cx = x + s / 2, cy = y + s / 2 - s * 0.06;
    if (stage === 0) {
      ctx.fillStyle = '#3f2d1a';
      ctx.beginPath();
      ctx.arc(cx, y + s * 0.62, Math.max(2, s * 0.07), 0, 7);
      ctx.fill();
    } else if (stage === 1) {
      emoji('🌱', cx, cy + s * 0.08, s * 0.42);
    } else if (stage === 2) {
      ctx.globalAlpha = 0.9;
      emoji(c.icon, cx, cy, s * 0.5);
      ctx.globalAlpha = 1;
    } else {
      emoji(c.icon, cx, cy, s * 0.64);
      emoji('✨', x + s * 0.82, y + s * 0.2, s * 0.26);
    }
    // water meter (hidden in classic mode — the farm-wide strip replaces it)
    if (!S.settings.classicWater) {
      const bw = s - 8, bh = 4, bx = x + 4, by = y + s - 7;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(bx, by, bw, bh);
      if (t.water > 0) {
        ctx.fillStyle = '#4aa3ff';
        ctx.fillRect(bx, by, bw * (t.water / c.water), bh);
      } else {
        ctx.fillStyle = t.dry > DRY_TO_WITHER * 0.5 ? '#ff5a4a' : '#ff9c4a';
        ctx.fillRect(bx, by, bw, bh);
        if (Math.floor(performance.now() / 400) % 2 === 0) {
          emoji('💧❗', x + s * 0.2, y + s * 0.18, s * 0.24);
        }
      }
    } else if (S.water <= 0) {
      ctx.fillStyle = t.dry > DRY_TO_WITHER * 0.5 ? '#ff5a4a' : '#ff9c4a';
      ctx.fillRect(x + 4, y + s - 7, s - 8, 4);
      if (Math.floor(performance.now() / 400) % 2 === 0) {
        emoji('💧❗', x + s * 0.2, y + s * 0.18, s * 0.24);
      }
    }
    // weeds & pests
    if (t.weed) {
      emoji(t.weed === 'pest' ? '🐛' : '🌿', x + s * 0.2, y + s * 0.22, s * 0.3);
      if (t.weedT > WEED_TO_WITHER * 0.6 && Math.floor(performance.now() / 300) % 2 === 0) {
        emoji('❗', x + s * 0.8, y + s * 0.2, s * 0.26);
      }
    }
    // fertilized soil marker
    if (t.fertUsed > 0) {
      emoji('✨', x + s * 0.82, y + s * 0.78, s * 0.22);
    }
    // mastery badge on ripe mastered crops
    if (ready && masteryLevel(S.stats.byCrop[t.crop] || 0) >= 3) {
      txt('★', x + s * 0.16, y + s * 0.8, s * 0.3, '#ffd75e', 'center', 'middle', 'bold');
    }
  } else if (t.st === 'wither') {
    emoji('🥀', x + s / 2, y + s / 2, s * 0.55);
  }

  if (t.st === 'dirt' && t.decor) {
    emoji(decorDef(t.decor).icon, x + s / 2, y + s / 2, s * 0.55);
  }
  if (S.decorateMode && t.st === 'dirt') {
    ctx.strokeStyle = t.decor ? 'rgba(255,215,94,.85)' : 'rgba(255,215,94,.35)';
    ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  }

  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
}

function tileTip(t) {
  if (S.decorateMode) {
    if (t.st === 'dirt' && t.decor) return 'Click to pick up the ' + decorDef(t.decor).name;
    if (t.st === 'dirt') {
      return S.decorSel
        ? 'Click to place ' + decorDef(S.decorSel).name
        : 'Select a decoration in the Build tab first';
    }
    return 'Decorate mode: only empty plots';
  }
  if (t.st === 'dirt') return 'Click to plow this plot';
  if (t.st === 'plow') {
    const c = CROPS[S.selCrop];
    return 'Click to plant ' + c.name + ' (' + c.seed + 'g seed)';
  }
  if (t.st === 'wither') return 'Click to clear the withered crop';
  const c = CROPS_BY_ID[t.crop];
  if (t.weed) {
    return (t.weed === 'pest' ? '🐛 Pests! ' : '🌿 Weeds! ') +
           'Click to clear (' + Math.ceil(WEED_TO_WITHER - t.weedT) + 's before it\'s ruined)';
  }
  if (S.fertMode && !isReady(t) && t.fertUsed < FERT_MAX_USES) {
    return 'Click to fertilize (' + S.fert + ' left, ' + t.fertUsed + '/' + FERT_MAX_USES + ' used)';
  }
  if (isReady(t)) {
    const mLvl = masteryLevel(S.stats.byCrop[t.crop] || 0);
    return 'Click to harvest ' + c.name + ' (+' + sellPrice(c.id) + 'g value)' +
           (mLvl ? ' · ★' + mLvl : '');
  }
  if (S.settings.classicWater) {
    return 'Click to water the whole farm (shared meter: ' + Math.ceil(S.water) + 's)';
  }
  return 'Click to water (' + Math.ceil(t.water) + 's of water left)';
}

function drawPlots() {
  const ps = PLOT_SETS[S.plotLevel];
  const tile = Math.min(52, Math.floor(860 / ps.cols), Math.floor(PLOT_AVAIL_H / ps.rows));
  const gw = ps.cols * tile, gh = ps.rows * tile;
  const ox = (880 - gw) / 2;
  const oy = PLOT_TOP + (PLOT_AVAIL_H - gh) / 2;
  ctx.fillStyle = '#79a24f';
  rr(ox - 8, oy - 8, gw + 16, gh + 16, 10);
  ctx.fill();
  ctx.strokeStyle = '#5d7f3c';
  ctx.stroke();
  for (let r = 0; r < ps.rows; r++) {
    for (let c = 0; c < ps.cols; c++) {
      const idx = r * ps.cols + c;
      const t = S.tiles[idx];
      const x = ox + c * tile, y = oy + r * tile;
      drawTile(t, x, y, tile);
      wHS(x, y, tile, tile, () => tileClick(t), tileTip(t));
    }
  }
}

function drawBuildings() {
  // Row 1: factories
  for (let i = 0; i < FACTORY_DEFS.length; i++) {
    drawFactSlot(FACTORY_DEFS[i], 10 + i * 62, BUILD_Y1, 60, BUILD_H);
  }
  // Row 2: market, barn, houses (up to 8, slimmer), info
  let bx = 10;
  drawSpecialSlot(bx, BUILD_Y2, 66, BUILD_H, S.market, '🏪', MARKET_COST, 'Sell Ready',
    () => { if (S.market) sellAllReady(); else buyMarket(); },
    S.market ? 'Sell all ready crops' : 'Market — ' + fmt(MARKET_COST) + 'g');
  bx += 70;
  drawSpecialSlot(bx, BUILD_Y2, 66, BUILD_H, S.barn, '🏚️', BARN_COST,
    S.barn ? 'Lv' + S.barnLvl : 'Storage',
    () => { buyBarn(); },
    !S.barn ? 'Barn — ' + fmt(BARN_COST) + 'g (raises storage)'
      : S.barnLvl < 3 ? 'Barn Lv' + S.barnLvl + ' — upgrade ' + fmt(BARN_UPGRADES[S.barnLvl - 1]) + 'g'
      : 'Barn Lv3 — storage ' + storageCap() + '/type');
  bx += 70;
  for (let i = 0; i < HOUSE.max; i++) {
    drawHouseSlot(i, bx, BUILD_Y2, 54, BUILD_H);
    bx += 58;
  }
  // Info / quick-expand box
  ctx.fillStyle = '#332c22';
  rr(bx, BUILD_Y2, 870 - bx, BUILD_H, 6);
  ctx.fill();
  const next = S.plotLevel + 1;
  if (next < PLOT_SETS.length) {
    const p = PLOT_SETS[next];
    txt('Next: ' + p.plots + ' plots — ' + fmt(p.cost) + 'g (Lv ' + p.level + ')',
        bx + 12, BUILD_Y2 + 20, 11.5, '#b8a888', 'left', 'middle');
    button(bx + 12, BUILD_Y2 + 30, 170, 26, '⬆ Expand Farm', {
      cb: expand,
      size: 11.5,
      world: true,
      tip: 'Buy the next farm expansion',
    });
  } else {
    txt('Farm fully expanded — ' + PLOT_SETS[S.plotLevel].plots + ' plots!', bx + 12, BUILD_Y2 + BUILD_H / 2, 12, '#c9d97a', 'left', 'middle');
  }
}

// 0 = full day, 0.35 = full night; smooth dawn/dusk transitions
function nightAlpha() {
  const f = S.dayT / DAY_LEN; // 0 = sunrise
  if (f < 0.05) return 0.3 * (1 - f / 0.05);
  if (f < 0.55) return 0;
  if (f < 0.7) return 0.35 * ((f - 0.55) / 0.15);
  if (f < 0.95) return 0.35;
  return 0.35 * (1 - (f - 0.95) / 0.05);
}

function drawWeatherOverlay() {
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  const t = performance.now() / 1000;
  if (S.weather.kind === 'rain') {
    ctx.fillStyle = 'rgba(70,100,150,.14)';
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    ctx.strokeStyle = 'rgba(170,205,255,.45)';
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const rx = ((i * 197.3) % VIEW.w + ((t * 60) % 40)) % VIEW.w;
      const ry = ((i * 131.7) % VIEW.h + t * 420 * (0.8 + (i % 5) * 0.1)) % VIEW.h;
      ctx.moveTo(rx, VIEW.y + ry);
      ctx.lineTo(rx - 4, VIEW.y + ry + 12);
    }
    ctx.stroke();
  }
  const na = nightAlpha();
  if (na > 0.01) {
    ctx.fillStyle = 'rgba(12,20,60,' + na.toFixed(3) + ')';
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    if (na > 0.2) {
      // fireflies
      for (let i = 0; i < 8; i++) {
        const fx = 20 + ((i * 173) % 840);
        const fy = VIEW.y + 160 + ((i * 97) % 320);
        const a = Math.max(0, 0.35 + 0.35 * Math.sin(t * 2.4 + i * 2.1));
        ctx.fillStyle = 'rgba(255,233,122,' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(fx + Math.sin(t * 0.7 + i) * 6, fy + Math.cos(t * 0.9 + i * 1.7) * 4, 2.2, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// The merchant's cart parades across the bottom of the farm view
function drawMerchantCart() {
  if (!S.merchant.active) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  const t = performance.now() / 1000;
  const span = VIEW.w + 140;
  const x = VIEW.x + VIEW.w + 70 - ((t * 45) % span);
  const y = VIEW.y + VIEW.h - 26 + Math.sin(t * 7) * 2;
  emoji('💨', x + 26, y + 8, 15);
  emoji('🛺', x, y, 30);
  ctx.restore();
}

// Stacked mode banners at the top of the farm view (water / fertilizer / decorate)
function drawModeBanners() {
  let by = VIEW.y;
  if (S.settings.classicWater) {
    const w = 340, h = 20;
    const x = VIEW.x + VIEW.w / 2 - w / 2;
    ctx.fillStyle = 'rgba(20,30,50,.75)';
    rr(x, by + 2, w, h, 5);
    ctx.fill();
    bar(x + 4, by + 7, w - 8, 10, S.water / GLOBAL_WATER_MAX,
        S.water > 0 ? '#4aa3ff' : '#ff5a4a');
    txt('💧 Farm water: ' + Math.ceil(S.water) + 's — click any crop to refill',
        VIEW.x + VIEW.w / 2, by + 12, 10, '#dce8ff', 'center', 'middle');
    by += 26;
  }
  if (S.fertMode) {
    ctx.fillStyle = 'rgba(120,200,120,.16)';
    ctx.fillRect(VIEW.x, by, VIEW.w, 22);
    txt('🧪 Fertilizer mode (×' + S.fert + ') — click a growing crop to apply · Tools tab to disarm',
        VIEW.x + VIEW.w / 2, by + 11, 11.5, '#aee8a0', 'center', 'middle');
    by += 24;
  }
  if (S.decorateMode) {
    ctx.fillStyle = 'rgba(255,215,94,.14)';
    ctx.fillRect(VIEW.x, by, VIEW.w, 22);
    txt('🎨 Decorate mode — click an empty plot to place, click a decoration to pick it up',
        VIEW.x + VIEW.w / 2, by + 11, 11.5, '#ffd75e', 'center', 'middle');
  }
}

// ------------------------- NEIGHBOR VISIT ------------------------------

function drawVisit() {
  ctx.fillStyle = 'rgba(10,8,5,.85)';
  ctx.fillRect(0, 0, W, H);
  hs(0, 0, W, H, () => {}, null); // full-screen blocker (lowest priority)
  const px = 140, py = 60, pw = 1000, ph = 680;
  ctx.fillStyle = '#2b241b';
  rr(px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = '#6a5a3a';
  ctx.lineWidth = 2;
  rr(px, py, pw, ph, 12);
  ctx.stroke();
  ctx.lineWidth = 1;

  txt('🏘️ Neighborhood', px + pw / 2, py + 28, 20, '#ffd75e', 'center', 'middle', 'bold');

  // Neighbor selector
  for (let i = 0; i < S.neighbors.length; i++) {
    const nb = S.neighbors[i];
    const bx = px + 36 + i * 235;
    const active = i === visitIdx;
    ctx.fillStyle = active ? '#4a5a2e' : '#3a3126';
    rr(bx, py + 48, 225, 40, 8);
    ctx.fill();
    if (active) { ctx.strokeStyle = '#c9d97a'; rr(bx, py + 48, 225, 40, 8); ctx.stroke(); }
    txt(nb.name + "'s Farm" + (nb.dog ? ' 🐕' : ''), bx + 112, py + 68, 13,
        active ? '#ffd75e' : '#e8dcc0', 'center', 'middle', active ? 'bold' : '');
    hs(bx, py + 48, 225, 40, () => { visitIdx = i; });
  }

  const nb = S.neighbors[visitIdx];
  if (!nb) return;
  if (nb.helpDay !== S.day) nb.helps = HELPS_PER_DAY;
  txt('Helps left today: ' + nb.helps + '/' + HELPS_PER_DAY +
      (nb.dog ? '   ·   🐕 This neighbor has a dog — stealing is risky!' : '   ·   No dog here — safe stealing 😉'),
      px + pw / 2, py + 108, 12, nb.dog ? '#e8b0a0' : '#b8a888', 'center', 'middle');

  // Farm grid: 4 cols × 3 rows
  const tileW = 210, tileH = 150, gapX = 12, gapY = 12;
  const gridW = 4 * tileW + 3 * gapX;
  const gx = px + (pw - gridW) / 2;
  const gy = py + 128;
  for (let i = 0; i < nb.plots.length; i++) {
    const p = nb.plots[i];
    const col = i % 4, row = Math.floor(i / 4);
    const x = gx + col * (tileW + gapX);
    const y = gy + row * (tileH + gapY);
    const c = CROPS_BY_ID[p.crop];
    const grown = p.gt >= c.grow;

    // plot background
    ctx.fillStyle = p.regrow > 0 ? '#5d4a33' : '#6f4a2c';
    rr(x, y, tileW, tileH, 8);
    ctx.fill();
    ctx.strokeStyle = grown && !p.weed ? 'rgba(142,224,142,.8)' : 'rgba(0,0,0,.3)';
    ctx.lineWidth = grown && !p.weed ? 2 : 1;
    rr(x, y, tileW, tileH, 8);
    ctx.stroke();
    ctx.lineWidth = 1;

    if (p.regrow > 0) {
      emoji('🕐', x + tileW / 2, y + tileH / 2 - 14, 30);
      txt('Resting… ' + Math.ceil(p.regrow) + 's', x + tileW / 2, y + tileH / 2 + 26, 12, '#c9b98f', 'center', 'middle');
    } else {
      // crop visual by stage
      const r = p.gt / c.grow;
      const stage = grown ? 3 : (r < 0.34 ? 0 : r < 0.67 ? 1 : 2);
      if (stage === 0) {
        ctx.fillStyle = '#3f2d1a';
        ctx.beginPath();
        ctx.arc(x + tileW / 2, y + tileH / 2 + 10, 6, 0, 7);
        ctx.fill();
      } else if (stage === 1) {
        emoji('🌱', x + tileW / 2, y + tileH / 2, 40);
      } else if (stage === 2) {
        ctx.globalAlpha = 0.9;
        emoji(c.icon, x + tileW / 2, y + tileH / 2, 48);
        ctx.globalAlpha = 1;
      } else {
        emoji(c.icon, x + tileW / 2, y + tileH / 2 - 8, 56);
        emoji('✨', x + tileW / 2 + 44, y + tileH / 2 - 40, 22);
      }
      // badges
      if (p.weed) emoji('🌿', x + 26, y + 26, 24);
      if (p.thirsty && !grown) emoji('💧', x + tileW - 26, y + 26, 22);
      // status line
      let status, sc;
      if (p.weed) { status = 'Weedy — help!'; sc = '#aee8a0'; }
      else if (p.thirsty && !grown) { status = 'Thirsty — help!'; sc = '#9cc8ff'; }
      else if (grown) { status = 'RIPE — click to steal!'; sc = '#ffd75e'; }
      else { status = c.name + ' growing… ' + Math.floor(r * 100) + '%'; sc = '#b8a888'; }
      txt(status, x + tileW / 2, y + tileH - 16, 11.5, sc, 'center', 'middle');
    }
    hs(x, y, tileW, tileH, () => neighborPlotClick(visitIdx, i),
       nb.name + "'s " + c.name + (p.regrow > 0 ? ' (resting)' : grown ? ' — ripe!' : ''));
  }

  // Legend + close
  txt('🌿 pull weeds · 💧 water · ✨ steal ripe crops (dog risk!) — helping earns ' +
      HELP_REWARD_GOLD + 'g + ' + HELP_REWARD_XP + ' XP',
      px + pw / 2, py + ph - 84, 11.5, '#8a7f6a', 'center', 'middle');
  button(px + pw / 2 - 90, py + ph - 56, 180, 36, 'Go Home (Esc)', {
    cb: () => { visitOpen = false; },
    size: 13,
  });
}

// ---------------------- OFFLINE SUMMARY MODAL --------------------------

function drawOfflineSummary() {
  const os = offlineSummary;
  ctx.fillStyle = 'rgba(10,8,5,.8)';
  ctx.fillRect(0, 0, W, H);
  hs(0, 0, W, H, () => {}, null); // full-screen blocker (lowest priority)
  const pw = 560, ph = 380;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = '#2b241b';
  rr(px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = '#6a5a3a';
  ctx.lineWidth = 2;
  rr(px, py, pw, ph, 12);
  ctx.stroke();
  ctx.lineWidth = 1;

  txt('🌙 While You Were Away', px + pw / 2, py + 40, 20, '#ffd75e', 'center', 'middle', 'bold');
  txt('The farm ran for ' + fmtDuration(os.elapsed), px + pw / 2, py + 70, 13, '#e8dcc0', 'center', 'middle');

  const lines = [];
  lines.push(['📅 Days passed', os.days]);
  lines.push(['⭐ Levels gained', os.levels]);
  lines.push(['🌧️ Rains', os.rains]);
  lines.push(['🥀 Crops withered', os.withered]);
  lines.push(['💰 Gold change', (os.gold >= 0 ? '+' : '') + fmt(os.gold) + 'g']);
  let ly = py + 110;
  for (const [label, val] of lines) {
    txt(label, px + 60, ly, 13, '#b8a888', 'left', 'middle');
    txt(String(val), px + pw - 60, ly, 13, '#f0e6d2', 'right', 'middle');
    ly += 28;
  }
  button(px + pw / 2 - 90, py + ph - 56, 180, 36, 'Continue', {
    cb: () => { offlineSummary = null; },
    accent: '#4a6a3a',
    size: 13,
  });
}

function drawMerchantCard() {
  const m = S.merchant;
  if (!m.active || !m.item) return;
  const x = 575, y = LOG_Y + 2, w = 295, h = 88;
  ctx.fillStyle = '#4a3a2e';
  rr(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8a6a4a';
  ctx.stroke();
  emoji('🛺', x + 24, y + 22, 22);
  txt('Traveling Merchant', x + 44, y + 15, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  const d = itemDef(m.item);
  const n = S.inv[m.item] || 0;
  txt('Wants ' + d.icon + ' ' + d.name + ' — you have ' + n + ' · ' + Math.ceil(m.t) + 's left',
      x + 44, y + 34, 10.5, '#e8dcc0', 'left', 'middle');
  const price = Math.floor(n * d.sell * 1.5);
  button(x + 12, y + 48, w - 24, 28,
    n > 0 ? 'Sell all for ' + fmt(price) + 'g (+50%)' : 'Nothing to sell right now…',
    {
      enabled: n > 0,
      cb: sellToMerchant,
      accent: '#4a6a3a',
      size: 11.5,
      tip: 'The merchant pays 150% for ' + d.name,
    });
}

// --------------------------- ANIMAL DRAWING ----------------------------

function drawAnimal(a, kind, x, y, w, h) {
  const d = ANIMAL_DEFS[kind];
  ctx.fillStyle = '#a5895c';
  rr(x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = '#7c6540';
  ctx.stroke();

  const stage = a.age < 20 ? 0 : a.age < 60 ? 1 : 2; // 3 growth stages
  const scale = [0.6, 0.8, 1][stage];
  emoji(d.icon, x + w / 2, y + h / 2 - 3, w * 0.52 * scale);

  if (a.st === 'ready') {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + w - 9, y + 9, 8, 0, 7);
    ctx.fill();
    emoji(itemDef(d.product).icon, x + w - 9, y + 9, 10);
  }
  if (a.st === 'grow') bar(x + 4, y + h - 5, w - 8, 3, a.t / d.produceEvery, '#c9d97a');
  if (a.st === 'feed') bar(x + 4, y + h - 5, w - 8, 3, a.t / d.feedTime, '#d9a64a');
}

function drawPen(kind, x, y, w, h) {
  const d = ANIMAL_DEFS[kind];
  ctx.fillStyle = '#5d4a33';
  rr(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#463625';
  ctx.stroke();
  txt(d.icon + ' ' + d.plural + '  (' + S.animals[kind].length + '/' + PEN_CAP + ')',
      x + 10, y + 11, 11.5, '#f0e6d2', 'left', 'middle');

  for (let i = 0; i < PEN_CAP; i++) {
    const a = S.animals[kind][i];
    const sx = x + 8 + i * 55, sy = y + 19, sw = 50, sh = 42;
    if (a) {
      drawAnimal(a, kind, sx, sy, sw, sh);
      const tip = a.st === 'ready'
        ? 'Click to collect ' + itemDef(d.product).name + '!'
        : (a.st === 'feed' ? 'Eating…' : 'Producing…');
      wHS(sx, sy, sw, sh, () => animalClick(kind, a), tip);
    } else {
      ctx.fillStyle = '#6b563c';
      rr(sx, sy, sw, sh, 5);
      ctx.fill();
      ctx.globalAlpha = 0.3;
      emoji(d.icon, sx + sw / 2, sy + sh / 2 - 4, 20);
      ctx.globalAlpha = 1;
      txt(fmt(d.cost) + 'g', sx + sw / 2, sy + sh - 8, 9, '#d8c9a3', 'center', 'middle');
      wHS(sx, sy, sw, sh, () => buyAnimal(kind), 'Buy ' + d.name + ' (' + fmt(d.cost) + 'g)');
    }
  }
}

function drawPens() {
  const spots = [
    ['chicken', 10, PEN_Y], ['cow', 300, PEN_Y], ['sheep', 590, PEN_Y],
    ['pig', 10, PEN_Y2], ['bee', 300, PEN_Y2],
  ];
  for (const [kind, x, y] of spots) drawPen(kind, x, y, 286, PEN_ROW_H);
  drawWeatherWidget(590, PEN_Y2, 286, PEN_ROW_H);
}

function drawWeatherWidget(x, y, w, h) {
  ctx.fillStyle = '#3d4a5a';
  rr(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#2c3644';
  ctx.stroke();
  const rain = S.weather.kind === 'rain';
  const season = SEASONS[seasonIdx()];
  emoji(rain ? '🌧️' : season.icon, x + 30, y + h / 2, 26);
  const phase = S.dayT / DAY_LEN;
  const phaseIcon = phase < 0.55 ? '☀️' : phase < 0.7 ? '🌇' : '🌙';
  txt('Day ' + S.day + ' · ' + season.name + ' ' + phaseIcon, x + 56, y + 16, 12, '#f0e6d2', 'left', 'middle');
  let line2 = rain
    ? 'Rain: crops watered (' + Math.ceil(S.weather.t) + 's)'
    : 'Clear — rain in ~' + Math.ceil(S.weather.t) + 's';
  if (S.helper > 0) line2 += ' · 🧑‍🌾 ' + Math.ceil(S.helper) + 's';
  txt(line2, x + 56, y + 36, 9.5, '#b8c8d8', 'left', 'middle');
  if (S.prestige > 0) {
    txt('🌟 Prestige ' + S.prestige + ' (+' + Math.round(S.prestige * PRESTIGE_BONUS * 100) + '% sales)',
        x + 56, y + 54, 9.5, '#ffd75e', 'left', 'middle');
  }
}

// -------------------------- BUILDING DRAWING ---------------------------

function drawFactSlot(def, x, y, w, h) {
  const f = S.factories[def.id];
  ctx.fillStyle = '#57493a';
  rr(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#3d332a';
  ctx.stroke();

  // Colored awning identifying this factory at a glance
  ctx.fillStyle = def.color || '#7a6a4a';
  rr(x + 1, y + 1, w - 2, 8, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(x + 1, y + 7, w - 2, 2);

  if (!f) {
    ctx.globalAlpha = 0.4;
    emoji(def.icon, x + w / 2, y + h / 2 - 7, 24);
    ctx.globalAlpha = 1;
    txt(fmt(def.cost) + 'g', x + w / 2, y + h - 11, 10, '#c9b98f', 'center', 'middle');
    wHS(x, y, w, h, () => buyFactory(def.id), def.name + ' — ' + recipeText(def));
    return;
  }

  emoji(def.icon, x + w / 2, y + h / 2 - 9, 26);
  // upgrade level stars
  if ((f.lvl || 1) > 1) {
    txt('★'.repeat(f.lvl), x + 6, y + 16, 9, '#ffd75e', 'left', 'middle');
  }
  const pt = procTime(def, f);
  if (f.st === 'run') {
    txt(Math.ceil(pt - f.t) + 's', x + w / 2, y + h - 22, 9.5, '#cfe6ff', 'center', 'middle');
    bar(x + 5, y + h - 12, w - 10, 5, f.t / pt, '#4aa3ff');
  } else if (f.st === 'done') {
    ctx.strokeStyle = '#8ee08e';
    ctx.lineWidth = 2;
    rr(x + 1, y + 1, w - 2, h - 2, 6);
    ctx.stroke();
    ctx.lineWidth = 1;
    emoji('✅', x + w - 12, y + 12, 13);
    txt('collect!', x + w / 2, y + h - 11, 9.5, '#8ee08e', 'center', 'middle');
  } else {
    // idle: show classic-loading progress, or a "start" hint
    const loaded = f.loaded ? Object.values(f.loaded).reduce((a, b) => a + b, 0) : 0;
    if (loaded > 0) {
      const sets = recipeSets(def);
      const target = sets.find(s => s.some(r => (f.loaded[r.item] || 0) > 0)) || sets[0];
      const need = target.reduce((a, r) => a + r.n, 0);
      txt(loaded + '/' + need, x + w / 2, y + h - 22, 9.5, '#ffd75e', 'center', 'middle');
      bar(x + 5, y + h - 12, w - 10, 5, loaded / need, '#ffd75e');
    } else if (canStart(def)) {
      txt('▶', x + w - 12, y + 12, 12, '#8ee08e', 'center', 'middle');
    }
  }
  wHS(x, y, w, h, () => factoryClick(def.id),
     def.name + ' Lv' + (f.lvl || 1) + ' — ' + recipeText(def) +
     (f.st === 'run' ? ' (running)' : f.st === 'done' ? ' (ready!)' : ''));
}

function drawSpecialSlot(x, y, w, h, owned, icon, price, label, cb, tip) {
  ctx.fillStyle = '#57493a';
  rr(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#3d332a';
  ctx.stroke();
  if (owned) {
    emoji(icon, x + w / 2, y + h / 2 - 8, 26);
    txt(label, x + w / 2, y + h - 11, 9.5, '#c9d97a', 'center', 'middle');
  } else {
    ctx.globalAlpha = 0.4;
    emoji(icon, x + w / 2, y + h / 2 - 8, 26);
    ctx.globalAlpha = 1;
    txt(fmt(price) + 'g', x + w / 2, y + h - 11, 10, '#c9b98f', 'center', 'middle');
  }
  wHS(x, y, w, h, cb, tip);
}

function drawHouseSlot(i, x, y, w, h) {
  if (i < S.houses.length) {
    const hse = S.houses[i];
    const pend = Math.floor(hse.t / HOUSE.cycle) * HOUSE.profit;
    ctx.fillStyle = '#57493a';
    rr(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = '#3d332a';
    ctx.stroke();
    emoji('🏠', x + w / 2, y + h / 2 - 10, 24);
    if (pend > 0) {
      emoji('🪙', x + w / 2 - 13, y + h - 11, 10);
      txt(String(pend), x + w / 2 - 3, y + h - 11, 10, '#ffd75e', 'left', 'middle');
    }
    wHS(x, y, w, h, () => collectHouse(hse),
       pend > 0 ? 'Collect ' + pend + 'g' : 'House — earning ' + HOUSE.profit + 'g per ' + HOUSE.cycle + 's');
  } else if (i === S.houses.length) {
    // "buy next house" slot
    drawSpecialSlot(x, y, w, h, false, '🏠', HOUSE.cost, '',
      buyHouse, 'Buy House — ' + fmt(HOUSE.cost) + 'g (' + S.houses.length + '/' + HOUSE.max + ')');
  }
}

// ------------------------------ PANEL ---------------------------------

const TABS = [
  ['crops', 'Crops'],
  ['animals', 'Anim.'],
  ['tools', 'Tools'],
  ['build', 'Build'],
  ['fact', 'Fact'],
  ['orders', 'Orders'],
  ['quest', 'Quest'],
  ['stats', 'Stats'],
  ['farm', 'Farm'],
  ['prestige', 'Prestige'],
];

function cropKeyLabel(i) { return i < 9 ? String(i + 1) : i === 9 ? '0' : '-'; }

function drawPanel() {
  // Tabs (9)
  for (let i = 0; i < TABS.length; i++) {
    const [id, label] = TABS[i];
    const x = PANEL_X + i * 42;
    const active = S.tab === id;
    ctx.fillStyle = active ? '#5a4a2e' : '#332c22';
    rr(x, TAB_Y, 41, TAB_H, 5);
    ctx.fill();
    txt(label, x + 20.5, TAB_Y + TAB_H / 2, 9, active ? '#ffd75e' : '#b8a888', 'center', 'middle');
    if (!active) hs(x, TAB_Y, 41, TAB_H, () => { S.tab = id; });
  }

  const x = PANEL_X, w = PANEL_W, y = CONTENT_Y;
  if (S.tab === 'crops') drawCropsTab(x, y, w);
  else if (S.tab === 'animals') drawAnimalsTab(x, y, w);
  else if (S.tab === 'tools') drawToolsTab(x, y, w);
  else if (S.tab === 'build') drawBuildTab(x, y, w);
  else if (S.tab === 'fact') drawFactTab(x, y, w);
  else if (S.tab === 'orders') drawOrdersTab(x, y, w);
  else if (S.tab === 'quest') drawQuestTab(x, y, w);
  else if (S.tab === 'stats') drawStatsTab(x, y, w);
  else if (S.tab === 'farm') drawFarmTab(x, y, w);
  else if (S.tab === 'prestige') drawPrestigeTab(x, y, w);

  drawInventory();
}

function drawCropsTab(x, y, w) {
  txt('Select a seed, then click a plowed plot to plant. Harvests earn mastery ★.',
      x, y + 2, 10, '#8a7f6a', 'left', 'middle');
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const ry = y + 14 + i * 40;
    const harvested = S.stats.byCrop[c.id] || 0;
    const mLvl = masteryLevel(harvested);
    const nextAt = mLvl < 3 ? MASTERY_AT[mLvl] : null;
    shopRow(x, ry, w, 38, {
      icon: c.icon,
      title: c.name + (S.selCrop === i ? '  ✔' : '') + (mLvl ? '  ' + '★'.repeat(mLvl) : ''),
      sub: 'Seed ' + c.seed + 'g · Sells ' + sellPrice(c.id) + 'g · Grows ' + c.grow + 's' +
           (nextAt ? ' · ★' + (mLvl + 1) + ' at ' + nextAt + ' (' + harvested + ')' : ' · MASTERED'),
      right: '[' + cropKeyLabel(i) + ']',
      selected: S.selCrop === i,
      cb: () => { S.selCrop = i; },
      tip: c.name + ': plant for ' + c.seed + 'g, sells for ' + sellPrice(c.id) + 'g' +
           (mLvl < 3 ? ' · mastery ★' + (mLvl + 1) + ' at ' + nextAt + ' harvests' : ' · mastered'),
    });
  }
}

function drawAnimalsTab(x, y, w) {
  txt('Animals live in the pens above the farm.', x, y + 2, 11, '#8a7f6a', 'left', 'middle');
  let ry = y + 16;
  for (const kind of PEN_ORDER) {
    const d = ANIMAL_DEFS[kind];
    shopRow(x, ry, w, 44, {
      icon: d.icon,
      title: 'Buy ' + d.name + ' — ' + fmt(d.cost) + 'g',
      sub: itemDef(d.product).name + ' every ' + d.produceEvery + 's · feed break ' + d.feedTime + 's',
      right: S.animals[kind].length + '/' + PEN_CAP,
      cb: () => buyAnimal(kind),
      tip: 'Buy a ' + d.name.toLowerCase(),
    });
    ry += 48;
  }
  txt('Click an animal when its bubble shows the product.', x, ry + 8, 11, '#8a7f6a', 'left', 'middle');
}

function drawToolsTab(x, y, w) {
  txt('Upgrades, consumables & services.', x, y + 2, 11, '#8a7f6a', 'left', 'middle');
  let ry = y + 16;
  for (const id of ['plow', 'harvester', 'irrigation']) {
    const d = TOOL_DEFS[id];
    shopRow(x, ry, w, 48, {
      icon: d.icon,
      title: d.name + (S.tools[id] ? '  ✔ Owned' : ' — ' + fmt(d.cost) + 'g'),
      sub: d.desc,
      right: S.tools[id] ? '✓' : fmt(d.cost) + 'g',
      dim: S.tools[id],
      cb: () => buyTool(id),
    });
    ry += 54;
  }
  // Fertilizer (consumable)
  shopRow(x, ry, w, 48, {
    icon: '🧪',
    title: 'Fertilizer ×' + S.fert + ' — ' + FERT_COST + 'g/bag',
    sub: 'Instantly advances a growing crop ' + Math.round(FERT_BOOST * 100) + '% (max ' + FERT_MAX_USES + '/crop)',
    right: S.fertMode ? 'USING…' : (S.fert > 0 ? 'USE' : 'BUY'),
    cb: () => { if (S.fert > 0) toggleFertMode(); else buyFert(); },
    tip: S.fert > 0 ? 'Toggle fertilizer mode, then click a growing crop' : 'Buy a fertilizer bag',
  });
  ry += 54;
  // Helper service
  shopRow(x, ry, w, 48, {
    icon: '🧑‍🌾',
    title: 'Hire Helper — ' + fmt(HELPER_COST) + 'g',
    sub: 'Auto-harvests & collects for one day (acts every 15s)',
    right: S.helper > 0 ? Math.ceil(S.helper) + 's' : fmt(HELPER_COST) + 'g',
    dim: S.helper > 0,
    cb: hireHelper,
  });
  ry += 54;
  txt('Fertilizer mode: click crops to apply a bag.', x, ry + 4, 10, '#8a7f6a', 'left', 'middle');
}

function drawBuildTab(x, y, w) {
  txt('Buildings and passive income.', x, y + 2, 11, '#8a7f6a', 'left', 'middle');
  let ry = y + 16;
  shopRow(x, ry, w, 52, {
    icon: '🏪',
    title: 'Market' + (S.market ? '  ✔ Built' : ' — ' + fmt(MARKET_COST) + 'g'),
    sub: 'Unlocks "Sell Ready": harvest & sell all ready crops in one click',
    right: S.market ? '✓' : fmt(MARKET_COST) + 'g',
    dim: S.market,
    cb: buyMarket,
  });
  ry += 60;
  shopRow(x, ry, w, 52, {
    icon: '🏚️',
    title: 'Barn' + (S.barn ? ' Lv' + S.barnLvl + (S.barnLvl < 3 ? ' — upgrade ' + fmt(BARN_UPGRADES[S.barnLvl - 1]) + 'g' : '  ✔ Max') : ' — ' + fmt(BARN_COST) + 'g'),
    sub: 'Raises storage to ' + (S.barn ? storageCap() : 250) + ' per item type (base ' + MAX_STACK + ')',
    right: S.barn ? (S.barnLvl < 3 ? '⬆' : '✓') : fmt(BARN_COST) + 'g',
    dim: S.barn && S.barnLvl >= 3,
    cb: buyBarn,
  });
  ry += 60;
  shopRow(x, ry, w, 52, {
    icon: '🏠',
    title: 'House (' + S.houses.length + '/' + HOUSE.max + ') — ' + fmt(HOUSE.cost) + 'g',
    sub: '+' + HOUSE.profit + 'g every ' + HOUSE.cycle + 's — click the house to collect',
    right: fmt(HOUSE.cost) + 'g',
    cb: buyHouse,
  });
  ry += 62;
  // Fishing/Water Bodies section
  button(x, ry, w, 30, '🎣 Fishing: ' + (S.fishingLoc ? 'ACTIVE' : 'STANDBY'), {
    cb: () => {
      if (S.fishingLoc) {
        stopFishing();
      } else {
        toast('Click a water body on the farm to start fishing!');
        sfx('error');
      }
    },
    size: 12,
    tip: 'Tap water bodies on the farm to fish',
  });
  ry += 40;
  txt('Water Bodies: click on farm water to fish!', x, ry, 10, '#8a7f6a', 'left', 'middle');
  ry += 12;
  // Show water body slots
  const waterCols = 3;
  for (let i = 0; i < WATER_BODY_DEFS.length; i++) {
    const col = i % waterCols, row = Math.floor(i / waterCols);
    const wb = WATER_BODY_DEFS[i];
    const unlocked = S.plotLevel >= wb.unlockLvl || wb.cost === 0;
    const canAfford = (S.gold || 0) >= wb.cost;
    drawDecorSlot(wb, x + col * 128, ry + row * 56, 124, 52, unlocked, canAfford);
  }
  ry += 80;
  // Fishing Equipment
  txt('Fishing Equipment:', x, ry, 10.5, '#8a7f6a', 'left', 'middle');
  ry += 12;
  for (const equip of ['rod', 'net', 'divingSuit', 'boat', 'trawler', 'submarine']) {
    const e = FISHING_EQUIP[equip];
    const owned = S.equipment && S.equipment[equip];
    const lvlOk = !e.unlockLvl || levelInfo().level >= e.unlockLvl;
    shopRow(x, ry, w, 48, {
      icon: equip === 'rod' ? '🎣' : equip === 'net' ? '🕸️' : equip === 'divingSuit' ? '🤿' : equip === 'boat' ? '🚣' : equip === 'trawler' ? '🚢' : '🚜',
      title: (e.name || equip) + (owned ? '  ✔' : lvlOk ? ' — ' + fmt(e.cost) + 'g' : '  🔒 Lv' + e.unlockLvl),
      sub: 'Catch ×' + e.catchMult + (e.rarityMult > 1 ? ', Rarity ×' + e.rarityMult : ''),
      right: owned ? '✓' : lvlOk ? fmt(e.cost) + 'g' : '🔒',
      dim: owned || !lvlOk,
      cb: owned || !lvlOk ? null : () => buyFishingEquipment(equip),
      tip: owned ? 'Owned' : !lvlOk ? 'Unlocks at level ' + e.unlockLvl : 'Buy for ' + e.cost + 'g',
    });
    ry += 52;
  }
  ry += 20;
  // Decoration section
  button(x, ry, w, 30, '🎨 Decorate Mode: ' + (S.decorateMode ? 'ON' : 'OFF'), {
    cb: toggleDecorate,
    accent: S.decorateMode ? '#4a6a3a' : undefined,
    size: 12,
    tip: 'Place decorations on empty plots',
  });
  ry += 40;
  txt('Decorations — click to select, [+] to buy more', x, ry, 10.5, '#8a7f6a', 'left', 'middle');
  ry += 12;
  for (let i = 0; i < DECOR_DEFS.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    drawDecorSlot(DECOR_DEFS[i], x + col * 128, ry + row * 56, 124, 52);
  }
}

function drawDecorSlot(def, x, y, w, h, unlocked, canAfford) {
  // Handle water bodies differently - they're buildings, not inventory items
  const isWaterBody = WATER_BODY_DEFS && WATER_BODY_DEFS.find(d => d.id === def.id);
  const hasStorage = S.decorInv && S.decorInv[def.id];
  const owned = isWaterBody ? !!S.waterOwned[def.id] : (hasStorage || 0);
  const lvlOk = !isWaterBody || !def.unlockLvl || levelInfo().level >= def.unlockLvl;
  const sel = S.decorSel === def.id;
  unlocked = unlocked !== undefined ? unlocked : true;
  canAfford = canAfford !== undefined ? canAfford : true;
  
  ctx.fillStyle = sel ? '#4a5a2a' : (owned ? '#3a3126' : '#3a2525');
  rr(x, y, w, h, 6);
  ctx.fill();
  if (sel) {
    ctx.strokeStyle = '#c9d97a';
    rr(x, y, w, h, 6);
    ctx.stroke();
  }
  emoji(def.icon, x + 20, y + h / 2, 20);
  
  const canBuy = canAfford && (!isWaterBody || (unlocked && lvlOk));
  const displayText = isWaterBody 
    ? (owned ? '✓ Fishing' : (!lvlOk ? '🔒 Lv' + def.unlockLvl : (canBuy ? fmt(def.cost) + 'g' : fmt(def.cost) + 'g')))
    : (owned ? '· have ' + (hasStorage || 0) : fmt(def.cost) + 'g');
  
  txt(def.name, x + 38, y + 16, 11.5, '#f0e6d2', 'left', 'middle');
  txt(displayText, x + 38, y + 34, 10, 
      isWaterBody ? (owned ? '#ffd75e' : canBuy ? '#b8a888' : '#8a7777') :
                  (hasStorage ? '#ffd75e' : canBuy ? '#b8a888' : '#8a7777'), 
      'left', 'middle');
  
  // Main area: select or buy
  const callback = () => {
    if (isWaterBody) {
      startFishing(def.id);
    } else if (owned) {
      selectDecor(def.id);
    } else if (canBuy) {
      buyDecor(def.id);
    }
  };
  hs(x, y, w - 20, h, callback, 
     isWaterBody ? (owned ? 'Fish at the ' + def.name : (!lvlOk ? 'Unlocks at level ' + def.unlockLvl : 'Buy ' + def.name + ' (' + fmt(def.cost) + 'g)'))
                 : (owned ? 'Select ' + def.name : 'Buy ' + def.name + ' (' + fmt(def.cost) + 'g)'));
  
  // [+] buy-more button
  if (!isWaterBody) {
    ctx.fillStyle = canAfford ? '#5a4a2e' : '#3a3125';
    rr(x + w - 20, y + 2, 18, 18, 4);
    ctx.fill();
    txt('+', x + w - 11, y + 11, 13, canAfford ? '#f0e6d2' : '#8a7777', 'center', 'middle');
    hs(x + w - 20, y + 2, 18, 18, () => buyDecor(def.id), 'Buy one more ' + def.name);
  }
}

function drawFactTab(x, y, w) {
  for (let i = 0; i < FACTORY_DEFS.length; i++) {
    const def = FACTORY_DEFS[i];
    const f = S.factories[def.id];
    const status = !f ? fmt(def.cost) + 'g'
      : f.st === 'run' ? Math.ceil(procTime(def, f) - f.t) + 's'
      : f.st === 'done' ? 'READY!' : 'Built' + (f.lvl > 1 ? ' ★' + f.lvl : '');
    shopRow(x, y + 2 + i * 32, w - (f && f.lvl < 3 ? 22 : 0), 31, {
      icon: def.icon,
      title: def.name + (f && f.lvl > 1 ? ' ★' + f.lvl : ''),
      sub: recipeText(def),
      right: status,
      dim: !!f && f.st === 'run',
      cb: () => {
        if (!f) buyFactory(def.id);
        else if (f.st === 'done') factoryClick(def.id);
        else toast(def.name + ': ' + recipeText(def) + (f.st === 'run' ? ' — running!' : ' — click it on the map to start.'));
      },
      tip: recipeText(def),
    });
    // Upgrade button for owned, upgradeable factories
    if (f && f.lvl < 3) {
      const bx = x + w - 20, by = y + 2 + i * 32;
      const cost = Math.floor(def.cost * FACTORY_UPGRADE_MULT[f.lvl - 1]);
      ctx.fillStyle = '#4a5a2e';
      rr(bx, by, 20, 31, 4);
      ctx.fill();
      txt('⬆', bx + 10, by + 15, 12, '#c9d97a', 'center', 'middle');
      hs(bx, by, 20, 31, () => upgradeFactory(def.id),
        'Upgrade to ★' + (f.lvl + 1) + ' — ' + fmt(cost) + 'g (process ' +
        Math.round(FACTORY_TIME * FACTORY_LEVELS[f.lvl]) + 's' + (f.lvl + 1 >= 3 ? ', 10% double output' : '') + ')');
    }
  }
}

function drawOrdersTab(x, y, w) {
  const lvl = levelInfo().level;
  if (lvl < ORDER_UNLOCK_LEVEL) {
    ctx.fillStyle = '#3a3126';
    rr(x, y + 16, w, 90, 8);
    ctx.fill();
    txt('🔒 Order Board', x + w / 2, y + 48, 16, '#ffd75e', 'center', 'middle', 'bold');
    txt('Unlocks at level ' + ORDER_UNLOCK_LEVEL + ' (you are level ' + lvl + ').',
        x + w / 2, y + 76, 11.5, '#b8a888', 'center', 'middle');
    return;
  }
  txt('Deliver goods for big gold + XP rewards. Orders expire!', x, y + 2, 10, '#8a7f6a', 'left', 'middle');
  const cardH = 138, gap = 8;
  for (let i = 0; i < ORDER_SLOTS; i++) {
    const o = S.orders[i];
    const cy = y + 14 + i * (cardH + gap);
    if (!o) continue;
    ctx.fillStyle = '#3a3126';
    rr(x, cy, w, cardH, 8);
    ctx.fill();
    ctx.strokeStyle = orderReady(o) ? '#8ee08e' : '#4a4438';
    rr(x, cy, w, cardH, 8);
    ctx.stroke();
    txt('📦 Order ' + (i + 1), x + 12, cy + 16, 12, '#ffd75e', 'left', 'middle', 'bold');
    // timer
    bar(x + 90, cy + 12, w - 200, 7, o.t / ORDER_TIME, o.t < 90 ? '#ff9c4a' : '#8ee08e');
    txt(Math.ceil(o.t) + 's', x + w - 100, cy + 16, 10, '#b8a888', 'left', 'middle');
    // items
    let iy = cy + 38;
    for (const r of o.items) {
      const d = itemDef(r.item);
      const have = S.inv[r.item] || 0;
      const ok = have >= r.n;
      emoji(d.icon, x + 24, iy, 16);
      txt(d.name + '  ' + have + '/' + r.n, x + 40, iy, 11.5, ok ? '#8ee08e' : '#e8dcc0', 'left', 'middle');
      iy += 22;
    }
    // reward
    txt('💰 ' + fmt(o.gold) + 'g   ⭐ ' + o.xp + ' XP', x + 12, cy + cardH - 34, 12, '#ffd75e', 'left', 'middle');
    // deliver / skip
    button(x + 12, cy + cardH - 26, 130, 22, 'Deliver', {
      enabled: orderReady(o),
      cb: () => deliverOrder(i),
      accent: '#4a6a3a',
      size: 11,
      tip: orderReady(o) ? 'Hand over the items and claim the reward' : 'Gather the items first',
    });
    button(x + 150, cy + cardH - 26, 60, 22, 'Skip ✕', {
      cb: () => skipOrder(i),
      size: 10.5,
      tip: 'Replace this order with a new one',
    });
  }
}

function drawQuestTab(x, y, w) {
  const done = S.questIdx;
  txt('Quests: ' + done + '/' + QUESTS.length + ' complete — rewards are paid automatically',
      x, y + 2, 10.5, '#8a7f6a', 'left', 'middle');
  if (done >= QUESTS.length) {
    ctx.fillStyle = '#3a3126';
    rr(x, y + 16, w, 84, 8);
    ctx.fill();
    txt('🎉 All quests complete!', x + w / 2, y + 48, 16, '#ffd75e', 'center', 'middle', 'bold');
    txt('You are a true İyi Çiftlik master.', x + w / 2, y + 74, 11.5, '#b8a888', 'center', 'middle');
    return;
  }
  const q = QUESTS[done];
  const cur = Math.min(q.cur(S), q.need);
  // Current quest card
  ctx.fillStyle = '#4a5a2a';
  rr(x, y + 16, w, 96, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9d97a';
  rr(x, y + 16, w, 96, 8);
  ctx.stroke();
  txt('📜 ' + q.title, x + 14, y + 38, 14, '#ffd75e', 'left', 'middle', 'bold');
  txt(q.desc, x + 14, y + 60, 12, '#f0e6d2', 'left', 'middle');
  bar(x + 14, y + 74, w - 130, 10, cur / q.need, '#8ee08e');
  txt(cur + '/' + q.need, x + w - 104, y + 79, 11, '#e8dcc0', 'left', 'middle');
  txt('Reward: ' + fmt(q.reward) + 'g', x + 14, y + 98, 11.5, '#c9d97a', 'left', 'middle');
  // Completed list
  let ry = y + 130;
  txt('Completed:', x, ry, 11.5, '#8a7f6a', 'left', 'middle');
  ry += 18;
  const shown = Math.min(done, 9);
  for (let i = done - shown; i < done; i++) {
    txt('✓ ' + QUESTS[i].title + '  (+' + fmt(QUESTS[i].reward) + 'g)',
        x + 6, ry, 11, '#9aa87a', 'left', 'middle');
    ry += 17;
  }
  if (done === 0) {
    txt('Complete the current quest to advance the chain.', x + 6, ry, 10.5, '#8a7f6a', 'left', 'middle');
  }
}

function drawStatsTab(x, y, w) {
  const li = levelInfo();
  const season = SEASONS[seasonIdx()];
  txt('📊 Farm Life', x, y + 4, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  txt('Level ' + li.level + ' · ' + li.cur + '/' + li.need + ' XP · Day ' + S.day + ' · ' + season.icon + ' ' + season.name,
      x, y + 24, 11.5, '#e8dcc0', 'left', 'middle');
  txt(fmt(S.stats.goldEarned) + 'g earned lifetime · ' + S.stats.withered + ' withered · ' +
      S.stats.rains + ' rains' + (S.prestige ? ' · 🌟 Prestige ' + S.prestige + ' (+' +
      Math.round(S.prestige * PRESTIGE_BONUS * 100) + '% sales)' : ''),
      x, y + 42, 11, '#b8a888', 'left', 'middle');

  txt('🌾 Harvests', x, y + 64, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  const crops = Object.entries(S.stats.byCrop).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const cropStr = crops.length
    ? crops.map(([id, n]) => itemDef(id).icon + '×' + n + (masteryLevel(n) ? '★' + masteryLevel(n) : '')).join('  ')
    : 'none yet';
  txt(S.stats.harvests + ' total — ' + cropStr, x, y + 84, 11.5, '#e8dcc0', 'left', 'middle');

  txt('🏭 Production', x, y + 106, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  txt(S.stats.products + ' factory products made', x, y + 126, 11.5, '#e8dcc0', 'left', 'middle');

  txt('🐾 Ranch', x, y + 148, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  txt(PEN_ORDER.map(k => ANIMAL_DEFS[k].icon + '×' + S.animals[k].length).join('  '),
      x, y + 168, 11.5, '#e8dcc0', 'left', 'middle');

  txt('🎯 Side Ventures', x, y + 190, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  txt('🧺 Bushels ' + S.stats.bushels + ' · 📦 Orders ' + S.stats.orders +
      ' · 🤫 Steals ' + S.stats.stolen + ' · 🤝 Helps ' + S.stats.helped,
      x, y + 210, 11, '#e8dcc0', 'left', 'middle');

  txt('🎣 Fishing', x, y + 232, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  const fishTotal = S.stats.fishCaught || 0;
  const fishByType = S.stats.fishByType || {};
  const topFish = Object.entries(fishByType).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const fishStr = topFish.length
    ? topFish.map(([id, n]) => (FISH_BY_ID[id]?.icon || '🐟') + '×' + n).join('  ')
    : 'none yet';
  txt(fishTotal + ' caught — ' + fishStr, x, y + 252, 11.5, '#e8dcc0', 'left', 'middle');

  txt('🏗️ Buildings & Tools', x, y + 274, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  txt('Factories ' + Object.keys(S.factories).length + '/' + FACTORY_DEFS.length +
      ' · Houses ' + S.houses.length + '/' + HOUSE.max +
      ' · Market ' + (S.market ? '✓' : '—') + ' · Barn ' + (S.barn ? 'Lv' + S.barnLvl : '—'),
      x, y + 294, 11, '#e8dcc0', 'left', 'middle');
  txt('Plow ' + (S.tools.plow ? '✓' : '—') + ' · Harvester ' + (S.tools.harvester ? '✓' : '—') +
      ' · Irrigation ' + (S.tools.irrigation ? '✓' : '—'),
      x, y + 312, 11, '#b8a888', 'left', 'middle');

  const achDone = ACHIEVEMENTS.filter(a => S.ach[a.id]).length;
  txt('🏆 Achievements (' + achDone + '/' + ACHIEVEMENTS.length + ')',
      x, y + 336, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  const colW = (w - 8) / 2;
  for (let i = 0; i < ACHIEVEMENTS.length; i++) {
    const a = ACHIEVEMENTS[i];
    const col = i % 2, row = Math.floor(i / 2);
    const ax = x + col * (colW + 8);
    const ay = y + 310 + row * 24;
    const got = !!S.ach[a.id];
    ctx.fillStyle = got ? '#3d4a2e' : '#332c22';
    rr(ax, ay, colW, 21, 4);
    ctx.fill();
    txt((got ? '🏆 ' : '· ') + a.icon + ' ' + a.name,
        ax + 8, ay + 11, 10.5, got ? '#ffd75e' : '#8a7f6a', 'left', 'middle');
  }
}

function drawPrestigeTab(x, y, w) {
  txt('🌟 Prestige Shop — Use prestige storage to buy powerful abilities', x, y + 2, 11.5, '#8a7f6a', 'left', 'middle');
  let ry = y + 20;
  
  // Current prestige info
  txt('Prestige: ' + '★'.repeat(Math.min(5, S.prestige || 0)) + (S.prestige || 0), x, ry, 14, '#ffd75e', 'left', 'middle', 'bold');
  ry += 30;
  
  // Prestige storage
  const ps = S.prestigeStorage || 0;
  txt('Storage: ' + fmt(ps) + ' / ' + PRESTIGE_STORAGE_CAP + ' max', x, ry, 12, ps > 50 ? '#8ee08e' : '#e8dcc0', 'left', 'middle');
  ry += 25;
  
  // How to earn storage
  button(x, ry, w, 34, '💰 Convert Gold to Storage', {
    cb: () => {
      if ((S.gold || 0) < 1000) { toast('Need 1000g to convert'); return; }
      S.gold -= 1000;
      S.prestigeStorage = Math.min(PRESTIGE_STORAGE_CAP, (S.prestigeStorage || 0) + Math.floor(1000 / 1000));
      toast('Converted 1000g → ' + (S.prestigeStorage || 0) + ' storage!');
    },
    size: 12.5,
    enabled: (S.gold || 0) >= 1000,
    tip: 'Convert gold (1000g → 1 storage unit, cap ' + PRESTIGE_STORAGE_CAP + ')',
  });
  ry += 45;
  
  // Prestige items
  txt('Prestige Items:', x, ry, 12.5, '#ffd75e', 'left', 'middle', 'bold');
  ry += 18;
  
  for (const item of PRESTIGE_SHOP || []) {
    const canAfford = (S.prestigeStorage || 0) >= item.cost;
    shopRow(x, ry, w, 48, {
      icon: '⏳',
      title: item.name,
      sub: item.desc,
      right: item.cost + ' storage',
      enabled: canAfford,
      cb: canAfford ? () => buyPrestigeItem(item.id) : null,
      tip: canAfford ? 'Buy for ' + item.cost + ' prestige storage' : 'Need ' + item.cost + ' storage',
    });
    ry += 52;
  }
  
  txt('Prestige storage is earned by reaching higher levels and can be converted from gold.', x, ry + 6, 10, '#8a7f6a', 'left', 'middle');
  txt('Storage converts gold to permanent currency for special abilities.', x, ry + 22, 10, '#8a7f6a', 'left', 'middle');
}

function drawFarmTab(x, y, w) {
  const ps = PLOT_SETS[S.plotLevel];
  txt('Current farm: ' + ps.plots + ' plots (' + ps.cols + '×' + ps.rows + ')', x, y + 4, 13, '#f0e6d2', 'left', 'middle');
  let ry = y + 20;
  for (let i = 1; i < PLOT_SETS.length; i++) {
    const p = PLOT_SETS[i];
    const lvl = levelInfo().level;
    const owned = S.plotLevel >= i;
    const isNext = S.plotLevel + 1 === i;
    shopRow(x, ry, w, 56, {
      icon: '🚜',
      title: p.plots + ' plots (' + p.cols + '×' + p.rows + ')' + (owned ? '  ✔' : ''),
      sub: 'Cost ' + fmt(p.cost) + 'g · Requires level ' + p.level,
      right: owned ? 'Owned' : (lvl < p.level ? 'Lv ' + p.level + ' 🔒' : fmt(p.cost) + 'g'),
      dim: owned || !isNext,
      cb: isNext ? expand : null,
      tip: isNext ? 'Expand your farm!' : (owned ? 'Already owned' : 'Expand in order'),
    });
    ry += 64;
  }
  // Visit neighbors button
  button(x, ry + 6, w, 34, '🏘️ Visit Neighbors', {
    cb: () => { visitOpen = true; visitIdx = 0; },
    accent: '#3d4a5a',
    size: 12.5,
    tip: 'Help your neighbors — or steal from them…',
  });
  ry += 48;
  // Prestige
  const canNow = canPrestige();
  button(x, ry, w, 34, '🌟 Prestige' + (S.prestige ? ' ' + '★'.repeat(Math.min(5, S.prestige)) : '') +
      (canNow ? ' — READY' : ' (locked)'), {
    cb: doPrestige,
    accent: canNow ? '#6a4a7a' : undefined,
    size: 12.5,
    enabled: true,
    tip: 'Reset the farm for a permanent +' + Math.round(PRESTIGE_BONUS * 100) + '% sell bonus. ' +
         'Requires level ' + PRESTIGE_MIN_LEVEL + ' & ' + fmt(PRESTIGE_MIN_EARNED) + 'g lifetime earnings.',
  });
  ry += 42;
  txt('Level up by harvesting (+1 XP) and making factory products (+2 XP).', x, ry + 6, 10.5, '#8a7f6a', 'left', 'middle');
  txt('Bigger farms need higher levels. Prestige resets progress but keeps achievements.',
      x, ry + 22, 10.5, '#8a7f6a', 'left', 'middle');
}

function drawInventory() {
  txt('Inventory — stacks up to ' + storageCap() + ' per type', PANEL_X, INV_Y + 14, 13, '#f0e6d2', 'left', 'middle');
  const items = Object.keys(S.inv).filter(k => S.inv[k] > 0).sort();
  for (let i = 0; i < 16; i++) {
    const sx = PANEL_X + (i % 8) * 48;
    const sy = INV_Y + 28 + Math.floor(i / 8) * 48;
    ctx.fillStyle = '#332c22';
    rr(sx, sy, 46, 46, 6);
    ctx.fill();
    if (items[i]) {
      const id = items[i];
      const d = itemDef(id);
      emoji(d.icon, sx + 23, sy + 19, 20);
      txt(String(S.inv[id]), sx + 42, sy + 38, 11, '#ffd75e', 'right', 'middle');
      if (selItem === id) {
        ctx.strokeStyle = '#ffd75e';
        rr(sx + 1, sy + 1, 44, 44, 6);
        ctx.stroke();
      }
      hs(sx, sy, 46, 46, () => {
        selItem = id;
        toast(d.icon + ' ' + d.name + ' ×' + S.inv[id] + ' — worth ' + fmt(S.inv[id] * sellPrice(id)) + 'g');
      }, d.name + ' · ' + sellPrice(id) + 'g each');
    }
  }
  let total = 0;
  for (const id in S.inv) total += S.inv[id] * sellPrice(id);
  txt('Total value: ' + fmt(total) + 'g', PANEL_X, INV_Y + 142, 13, '#ffd75e', 'left', 'middle');
  button(PANEL_X, INV_Y + 154, 190, 34, 'Sell All  (Enter / $)', {
    cb: sellAllInv,
    accent: '#4a6a3a',
    tip: 'Sell every item in your inventory',
  });
  txt('Harvests & collections stack here automatically.', PANEL_X, INV_Y + 208, 10.5, '#8a7f6a', 'left', 'middle');
  txt('Press Space for the guide.', PANEL_X, INV_Y + 224, 10.5, '#8a7f6a', 'left', 'middle');
}

// ------------------------------- HUD ----------------------------------

function drawHUD() {
  ctx.fillStyle = '#3a2d1e';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#241c12';
  ctx.fillRect(0, HUD_H - 3, W, 3);

  emoji('🪙', 28, 30, 22);
  txt(fmt(S.gold) + ' g', 48, 31, 19, '#ffd75e', 'left', 'middle', 'bold');

  const li = levelInfo();
  txt('Lv ' + li.level, 195, 31, 15, '#f0e6d2', 'left', 'middle', 'bold');
  bar(232, 24, 120, 13, li.cur / li.need, '#8ee08e');
  txt(li.cur + '/' + li.need, 360, 31, 11, '#b8a888', 'left', 'middle');

  const c = CROPS[S.selCrop];
  txt('Planting:', 430, 31, 12.5, '#b8a888', 'left', 'middle');
  emoji(c.icon, 502, 30, 20);
  txt(c.name + ' · ' + c.seed + 'g/seed', 518, 31, 13, '#f0e6d2', 'left', 'middle');
  txt('keys 1-9, 0, -', 518, 46, 9.5, '#8a7f6a', 'left', 'middle');

  button(700, 12, 48, 36, '⌂', {
    cb: resetCam,
    tip: 'Reset view (1x zoom, no pan)',
  });
  button(754, 12, 52, 36, soundOn ? '🔊' : '🔇', {
    cb: toggleSound,
    tip: soundOn ? 'Mute sound & music' : 'Unmute sound & music',
  });
  button(1156, 12, 104, 36, '? Guide', {
    cb: () => { guideOpen = !guideOpen; },
    tip: 'Toggle the guide (Space)',
  });
  if (S.market) {
    button(986, 12, 160, 36, '🏪 Sell Ready', {
      cb: sellAllReady,
      accent: '#4a6a3a',
      tip: 'Harvest & sell all ready crops at once',
    });
  }
  button(838, 12, 138, 36, 'Sell All ⏎', {
    cb: sellAllInv,
    accent: '#4a6a3a',
    tip: 'Sell the whole inventory (Enter or $)',
  });
}

// ---------------------------- MAIN RENDER ------------------------------

function render() {
  hotspots.length = 0;

  // Backgrounds
  ctx.fillStyle = '#221a12';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2b241b';
  ctx.fillRect(FARM_W + 4, HUD_H + 4, W - FARM_W - 4, H - HUD_H - 4);

  drawHUD();

  // ---- Farm world: drawn through the pan/zoom camera ----
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  ctx.translate(-cam.x * cam.z, VIEW.y - cam.y * cam.z);
  ctx.scale(cam.z, cam.z);
  drawPens();
  drawPlots();
  drawBuildings();
  ctx.restore();

  // Weather & night overlay (screen space, over the farm viewport)
  drawWeatherOverlay();
  drawMerchantCart();
  drawModeBanners();

  // Message log
  const now = performance.now();
  const visible = msgs.filter(m => now - m.t < 6500).slice(-5);
  for (let i = 0; i < visible.length; i++) {
    const m = visible[i];
    const age = now - m.t;
    ctx.globalAlpha = age > 5000 ? 1 - (age - 5000) / 1500 : 1;
    txt(m.text, 14, LOG_Y + 14 + i * 17, 12.5, '#e8dcc0', 'left', 'middle');
    ctx.globalAlpha = 1;
  }
  drawMerchantCard();

  // Right panel
  drawPanel();

  // Tooltip + cursor
  const hov = (() => {
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (mouse.x >= h.x && mouse.x <= h.x + h.w && mouse.y >= h.y && mouse.y <= h.y + h.h) return h;
    }
    return null;
  })();
  canvas.style.cursor = (drag.active && drag.moved) ? 'grabbing' : (hov ? 'pointer' : 'default');
  const overlayOpen = guideOpen || visitOpen || !!offlineSummary;
  if (hov && hov.title && !overlayOpen) drawTooltip(hov.title);

  if (offlineSummary) drawOfflineSummary();
  else if (guideOpen) drawGuide();
  else if (visitOpen) drawVisit();
  else if (isTouchDevice() && window.innerHeight > window.innerWidth && !rotateHintOff) {
    drawRotateHint();
  }
}

function drawTooltip(title) {
  const lines = title.split('\n');
  ctx.font = '12px system-ui, "Segoe UI", sans-serif';
  let wMax = 0;
  for (const l of lines) wMax = Math.max(wMax, ctx.measureText(l).width);
  const pad = 8;
  const bw = wMax + pad * 2;
  const bh = lines.length * 16 + pad * 2 - 4;
  let x = mouse.x + 16, y = mouse.y + 18;
  if (x + bw > W - 4) x = mouse.x - bw - 10;
  if (y + bh > H - 4) y = mouse.y - bh - 10;
  ctx.fillStyle = 'rgba(20,16,10,.95)';
  rr(x, y, bw, bh, 6);
  ctx.fill();
  ctx.strokeStyle = '#6a5a3a';
  ctx.stroke();
  for (let i = 0; i < lines.length; i++) {
    txt(lines[i], x + pad, y + pad + 8 + i * 16, 12, '#f0e6d2', 'left', 'middle');
  }
}

// ------------------------------ GUIDE ---------------------------------

const GUIDE_LEFT = [
  '# THE GOAL',
  'Plant, water, harvest, sell — and feed the factories.',
  'Quests, orders, mastery & prestige await!',
  '',
  '# CONTROLS',
  'Left click  —  plow → plant → water → harvest / collect',
  'Drag / wheel / pinch — pan & zoom (⌂ resets the view)',
  '1-9, 0, -   —  select crop seeds',
  'Enter or $  —  sell your entire inventory',
  'Space       —  guide on/off      Esc — close',
  '',
  '# FARMING & WEATHER',
  'Plow → plant → water → harvest. Crops grow only while',
  'watered; 30s dry = withered. Rain waters everything',
  'and washes away 🌿 weeds / 🐛 pests — ignore them 45s',
  'and the crop is ruined! Seasons: 🌸☀️ grow faster,',
  '❄️ slower. Fertilizer 🧪 (Tools tab) boosts growth.',
  '',
  '# ANIMALS & MASTERY',
  'Five species produce on timers; collect, then they eat.',
  'Harvest a crop 10 / 30 / 75 times for ★1/★2/★3 mastery:',
  'bonus XP and rare double yields. Mastered crops sparkle.',
];

const GUIDE_RIGHT = [
  '# FACTORIES & ORDERS',
  'Click a factory to load inputs & start; collect when',
  'done. Upgrade factories (Fact tab ⬆) for speed and',
  'double outputs. The Orders tab pays big for goods —',
  'deliver before they expire!',
  '',
  '# NEIGHBORS & PRESTIGE',
  '🏘️ Visit neighbors: help water/weed for gold + XP,',
  'or steal ripe crops — but beware their dogs 🐕!',
  '🌟 Prestige (Farm tab): reset the farm for a permanent',
  '+10% sell bonus per prestige. Achievements are kept!',
  '',
  '# CLASSIC MODE (toggles below)',
  'Recreate the 2011 original: authentic recipes,',
  'one-unit factory loading, shared water meter.',
  '',
  '# NOTES',
  'Progress autosaves — Export/Import below to move it.',
];

function drawGuide() {
  ctx.fillStyle = 'rgba(10,8,5,.82)';
  ctx.fillRect(0, 0, W, H);
  // Full-screen blocker FIRST so it has lowest priority (buttons below win)
  hs(0, 0, W, H, () => {}, null);
  const px = 150, py = 56, pw = 980, ph = 688;
  ctx.fillStyle = '#2b241b';
  rr(px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = '#6a5a3a';
  ctx.lineWidth = 2;
  rr(px, py, pw, ph, 12);
  ctx.stroke();
  ctx.lineWidth = 1;

  txt('🌾 İYİ ÇİFTLİK — Best Farm', px + pw / 2, py + 34, 22, '#ffd75e', 'center', 'middle', 'bold');
  txt('A FarmVille-style remake · press Space or Esc to close', px + pw / 2, py + 58, 12, '#8a7f6a', 'center', 'middle');

  const colW = pw / 2 - 40;
  drawGuideCol(GUIDE_LEFT, px + 36, py + 84, colW);
  drawGuideCol(GUIDE_RIGHT, px + pw / 2 + 4, py + 84, colW);

  // Classic-mode setting toggles
  txt('CLASSIC MODE', px + 36, py + ph - 100, 11, '#8a7f6a', 'left', 'middle', 'bold');
  const tog = (key, label, tx, tw) => button(tx, py + ph - 88, tw, 30,
    label + ': ' + (S.settings[key] ? 'ON' : 'OFF'), {
      cb: () => toggleSetting(key),
      accent: S.settings[key] ? '#4a6a3a' : undefined,
      size: 11,
      tip: 'Toggle this classic-mode rule (see guide text)',
    });
  tog('classicRecipes', '📜 2011 Recipes', px + 150, 230);
  tog('classicLoading', '🏭 1-Unit Loading', px + 390, 230);
  tog('classicWater', '💧 Shared Water', px + 630, 230);

  button(px + 36, py + ph - 52, 150, 34, 'Export Save', {
    cb: exportSave,
    tip: 'Get a portable save code for this farm',
  });
  button(px + 196, py + ph - 52, 150, 34, 'Import Save', {
    cb: importSave,
    tip: 'Load a portable save code',
  });
  button(px + pw / 2 - 90, py + ph - 52, 180, 34, 'Close (Space)', {
    cb: () => { guideOpen = false; },
  });
  button(px + pw - 166, py + ph - 52, 130, 34, 'Reset Save…', {
    accent: '#6a3a2e',
    tip: 'Delete your saved farm and start over',
    cb: () => {
      if (confirm('Delete your saved farm and start over?')) {
        resetGame();
        guideOpen = false;
      }
    },
  });
}

function drawGuideCol(lines, x, y, w) {
  let ly = y;
  for (const line of lines) {
    if (line.startsWith('# ')) {
      txt(line.slice(2), x, ly, 14.5, '#ffd75e', 'left', 'middle', 'bold');
      ly += 24;
    } else if (line === '') {
      ly += 10;
    } else {
      txt(line, x, ly, 12.5, '#e8dcc0', 'left', 'middle');
      ly += 19;
    }
  }
}

// ------------------------------ INPUT ---------------------------------

let mouse = { x: -100, y: -100 };

function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

function tapAt(p) {
  for (let i = hotspots.length - 1; i >= 0; i--) {
    const h = hotspots[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
      h.cb();
      return true;
    }
  }
  return false;
}

// Drag-pan state: a press that moves more than a few pixels pans the camera
// instead of counting as a click/tap.
const drag = { active: false, moved: false, sx: 0, sy: 0, lx: 0, ly: 0 };
let suppressClick = false;
let pinch = null;

function inFarmView(p) {
  return p.x >= VIEW.x && p.x <= VIEW.x + VIEW.w &&
         p.y >= VIEW.y && p.y <= VIEW.y + VIEW.h;
}

canvas.addEventListener('mousemove', e => {
  const p = toCanvas(e);
  mouse = p;
  if (drag.active) {
    if (Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) > 6) {
      drag.moved = true;
      suppressClick = true;
    }
    if (drag.moved) {
      cam.x -= (p.x - drag.lx) / cam.z;
      cam.y -= (p.y - drag.ly) / cam.z;
      clampCam();
    }
    drag.lx = p.x;
    drag.ly = p.y;
  }
});
canvas.addEventListener('mouseleave', () => { mouse = { x: -100, y: -100 }; });
canvas.addEventListener('mousedown', e => {
  suppressClick = false;
  const p = toCanvas(e);
  if (inFarmView(p)) {
    drag.active = true;
    drag.moved = false;
    drag.sx = drag.lx = p.x;
    drag.sy = drag.ly = p.y;
  }
});
window.addEventListener('mouseup', () => { drag.active = false; });
canvas.addEventListener('click', e => {
  audio(); // unlock audio on first user gesture
  if (suppressClick) { suppressClick = false; return; }
  tapAt(toCanvas(e));
});

// Touch: tap = click, one-finger drag = pan, two-finger pinch = zoom.
// preventDefault suppresses synthetic mouse events (no double-firing),
// scrolling and double-tap zoom.
function touchDist(ts) {
  return Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1;
}
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  audio();
  if (e.touches.length === 2) {
    const p1 = toCanvas(e.touches[0]), p2 = toCanvas(e.touches[1]);
    pinch = {
      d0: touchDist(e.touches),
      z0: cam.z,
      wx: cam.x + (p1.x + p2.x) / 2 / cam.z,
      wy: cam.y + ((p1.y + p2.y) / 2 - VIEW.y) / cam.z,
    };
    drag.active = false;
    return;
  }
  const p = toCanvas(e.touches[0]);
  mouse = p;
  suppressClick = false;
  if (inFarmView(p)) {
    drag.active = true;
    drag.moved = false;
    drag.sx = drag.lx = p.x;
    drag.sy = drag.ly = p.y;
  }
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (pinch && e.touches.length === 2) {
    const z1 = Math.max(1, Math.min(3, pinch.z0 * (touchDist(e.touches) / pinch.d0)));
    const p1 = toCanvas(e.touches[0]), p2 = toCanvas(e.touches[1]);
    const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
    cam.z = z1;
    cam.x = pinch.wx - mx / z1;
    cam.y = pinch.wy - (my - VIEW.y) / z1;
    clampCam();
    return;
  }
  if (drag.active && e.touches.length === 1) {
    const p = toCanvas(e.touches[0]);
    mouse = p;
    if (Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) > 8) drag.moved = true;
    if (drag.moved) {
      cam.x -= (p.x - drag.lx) / cam.z;
      cam.y -= (p.y - drag.ly) / cam.z;
      clampCam();
    }
    drag.lx = p.x;
    drag.ly = p.y;
  }
}, { passive: false });
canvas.addEventListener('touchend', e => {
  e.preventDefault();
  if (pinch) {
    if (e.touches.length < 2) pinch = null;
    return;
  }
  const t = e.changedTouches[0];
  if (!t) return;
  const p = toCanvas(t);
  mouse = p;
  if (!drag.moved) tapAt(p);
  drag.active = false;
}, { passive: false });
canvas.addEventListener('touchcancel', () => { pinch = null; drag.active = false; });
canvas.addEventListener('wheel', e => {
  const p = toCanvas(e);
  if (!inFarmView(p)) return;
  e.preventDefault();
  zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : 1 / 1.12);
}, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault()); // iOS pinch-zoom

function isTouchDevice() {
  return ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
}

// "Rotate to landscape" hint for touch devices held in portrait
let rotateHintOff = false;
try { rotateHintOff = localStorage.getItem('bfr-rotate-hint-off') === '1'; } catch (e) { /* ignore */ }

function drawRotateHint() {
  ctx.fillStyle = 'rgba(10,8,5,.82)';
  ctx.fillRect(0, 0, W, H);
  hs(0, 0, W, H, () => {}, null); // block taps behind the hint (added first = lowest priority)
  emoji('📱', W / 2, H / 2 - 96, 64);
  txt('Please rotate your device', W / 2, H / 2 - 14, 26, '#ffd75e', 'center', 'middle', 'bold');
  txt('İyi Çiftlik plays best in landscape mode.', W / 2, H / 2 + 24, 15, '#e8dcc0', 'center', 'middle');
  button(W / 2 - 110, H / 2 + 58, 220, 42, 'Play in portrait anyway', {
    cb: () => {
      rotateHintOff = true;
      try { localStorage.setItem('bfr-rotate-hint-off', '1'); } catch (e) { /* ignore */ }
    },
    size: 13.5,
  });
}

window.addEventListener('keydown', e => {
  if (e.key === ' ') {
    e.preventDefault();
    if (offlineSummary) { offlineSummary = null; return; }
    if (visitOpen) { visitOpen = false; return; }
    guideOpen = !guideOpen;
    return;
  }
  if (e.key === 'Escape') {
    if (offlineSummary) { offlineSummary = null; return; }
    if (visitOpen) { visitOpen = false; return; }
    guideOpen = false;
    return;
  }
  if (guideOpen || visitOpen || offlineSummary) return;
  if (e.key === 'Enter' || e.key === '$') {
    e.preventDefault();
    sellAllInv();
    return;
  }
  const map = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, '7': 6, '8': 7, '9': 8, '0': 9, '-': 10 };
  if (map[e.key] !== undefined) {
    S.selCrop = map[e.key];
  }
});

// Catch up when the tab becomes visible again
let lastWall = Date.now();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const elapsed = (Date.now() - lastWall) / 1000;
    if (elapsed > 2) catchUp(elapsed);
    lastWall = Date.now();
  }
});
window.addEventListener('beforeunload', saveGame);

// ----------------------------- MAIN LOOP ------------------------------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  lastWall = Date.now();
  update(dt);
  tickMusic();
  render();
  requestAnimationFrame(frame);
}

// ------------------------------- INIT ---------------------------------

fitCanvas();
newGame();
if (!loadGame()) {
  fillTiles();
  toast('🌱 Welcome to İyi Çiftlik! Plant wheat (key 1), water it, harvest, and grow your farm.');
  toast('Press Space at any time for the guide.');
}

// PWA: register the service worker when served over http(s) (not file://)
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator &&
    typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}



// --- Fishing/Diving Mechanics ---
function fishEquipMults() {
  // Best owned equipment wins for each multiplier (no double-dipping)
  let catchMult = 1, rarityMult = 1;
  for (const id in FISHING_EQUIP) {
    if (S.equipment && S.equipment[id]) {
      catchMult = Math.max(catchMult, FISHING_EQUIP[id].catchMult);
      rarityMult = Math.max(rarityMult, FISHING_EQUIP[id].rarityMult);
    }
  }
  return { catchMult, rarityMult };
}

function currentSeasonName() {
  const names = ['spring', 'summer', 'autumn', 'winter'];
  return names[seasonIdx()] || 'any';
}

function tryCatchFish() {
  if (!S.fishingLoc) return false;
  const loc = S.fishingLoc;
  const def = WATER_BODY_DEFS.find(d => d.id === loc.type);
  if (!def) return false;
  
  const { catchMult, rarityMult: equipRarity } = fishEquipMults();
  // Water bodies like the Hot Spring can boost rarity (def.rareBonus)
  const rarityMult = equipRarity * (def.rareBonus || 1);
  const roll = Math.random();
  const catchProb = Math.min(0.95, def.catchChance * catchMult);
  // Prestige "Free Fishing": guaranteed catches until the counter runs out
  const guaranteed = (S.freeFish || 0) > 0;
  if (guaranteed) S.freeFish--;
  
  if (guaranteed || roll < catchProb) {
    // Weighted pick — in-season fish are 3x more likely, off-season 0.5x
    const season = currentSeasonName();
    const weights = FISH_TYPES.map(f => {
      let w = f.rarity;
      if (f.season === season) w *= 3;
      else if (f.season !== 'any') w *= 0.5;
      return w * (f.rarity >= 0.2 ? 1 : rarityMult);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let pick = Math.random() * total;
    let fish = FISH_TYPES[0];
    for (let i = 0; i < FISH_TYPES.length; i++) {
      pick -= weights[i];
      if (pick <= 0) { fish = FISH_TYPES[i]; break; }
    }
    S.inv[fish.id] = (S.inv[fish.id] || 0) + 1;
    S.stats.fishCaught = (S.stats.fishCaught || 0) + 1;
    S.stats.fishByType = S.stats.fishByType || {};
    S.stats.fishByType[fish.id] = (S.stats.fishByType[fish.id] || 0) + 1;
    const rare = fish.rarity <= 0.05 ? ' ✨ RARE!' : '';
    toast('Caught a ' + fish.name + '!' + rare);
    sfx('collect');
    return true;
  }
  return false;
}

function startFishing(type, subType) {
  const def = WATER_BODY_DEFS.find(d => d.id === type);
  if (!def) { toast('No such water body!'); return; }
  // One-time purchase — once owned, fishing there is free forever.
  if (!S.waterOwned[type]) {
    const lvl = levelInfo().level;
    if (def.unlockLvl && lvl < def.unlockLvl) { toast('The ' + def.name + ' unlocks at level ' + def.unlockLvl + '!'); sfx('error'); return; }
    if (S.gold < def.cost) { toast('Need ' + fmt(def.cost) + 'g for the ' + def.name); sfx('error'); return; }
    S.gold -= def.cost;
    S.waterOwned[type] = true;
    toast('Bought the ' + def.name + '!');
  }
  S.fishingLoc = { type, subType, timer: 0, active: true };
  toast('Fishing at the ' + def.name + '! Tap to catch fish...');
}

function stopFishing() {
  if (S.fishingLoc) {
    S.fishingLoc.active = false;
    delete S.fishingLoc;
    toast('Fishing stopped.');
  }
}

function buyFishingEquipment(type) {
  const equip = FISHING_EQUIP[type];
  if (!equip) return;
  const name = equip.name || type;
  if (equip.unlockLvl && levelInfo().level < equip.unlockLvl) {
    toast(name + ' unlocks at level ' + equip.unlockLvl + '!'); sfx('error'); return;
  }
  if (S.gold < equip.cost) { toast('Need ' + fmt(equip.cost) + 'g for ' + name); sfx('error'); return; }
  if (S.equipment && S.equipment[type]) return toast(name + ' already purchased!');
  
  if (!S.equipment) S.equipment = {};
  S.gold -= equip.cost;
  S.equipment[type] = true;
  toast(name + ' purchased! Catch rate ×' + equip.catchMult + '.');
  sfx('buy');
}
requestAnimationFrame(frame);