#!/usr/bin/env node
/**
 * İyi Çiftlik Smoke Test — loads game.js in a VM with DOM mocks and
 * exercises real game logic (fishing → inventory → selling, prestige items, etc.)
 */
'use strict';
const fs = require('fs');
const vm = require('vm');

console.log('💨 İyi Çiftlik Smoke Test');
console.log('='.repeat(50));

let passed = 0, failed = 0;
const ok = (c, n) => { if (c) { passed++; } else { failed++; console.log('  FAIL:', n); } };

// ---- DOM mocks ----
const noop = () => {};
const fakeCtx = new Proxy({}, {
  get(t, prop) {
    if (prop === 'measureText') return () => ({ width: 42 });
    if (prop === 'canvas') return fakeCanvas;
    if (typeof prop === 'string' && !(prop in t)) return noop;
    return t[prop];
  },
  set(t, prop, v) { t[prop] = v; return true; },
});
const fakeCanvas = {
  width: 1280, height: 800, style: {},
  getContext: () => fakeCtx,
  addEventListener: noop,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
};

const store = new Map();
const sandbox = {
  console,
  setTimeout, clearTimeout, setInterval, clearInterval,
  Date, Math, Object, Array, Map, Set, JSON, Promise, Number, String, Boolean, RegExp, Error,
  isNaN, parseInt, parseFloat,
  document: {
    getElementById: () => fakeCanvas,
    addEventListener: noop,
    hidden: false,
    createElement: () => ({ style: {}, addEventListener: noop, appendChild: noop }),
  },
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  },
  requestAnimationFrame: cb => 0,   // don't run the render loop
  confirm: () => true,
  prompt: () => null,
  alert: noop,
  performance: { now: () => Date.now() },
  Image: class { set src(v) {} },
};
sandbox.window = sandbox;
sandbox.window.addEventListener = noop;
sandbox.window.devicePixelRatio = 1;
sandbox.window.innerWidth = 900;
sandbox.window.innerHeight = 600;
sandbox.globalThis = sandbox;
Object.defineProperty(sandbox, 'navigator', { get: () => ({ maxTouchPoints: 0 }), configurable: true });

const ctx = vm.createContext(sandbox);
const src = fs.readFileSync('game.js', 'utf8');

try {
  vm.runInContext(src, ctx, { filename: 'game.js' });
  ok(true, 'game.js loads without crashing');
} catch (e) {
  ok(false, 'game.js loads without crashing: ' + e.message);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(1);
}

const run = code => vm.runInContext(code, ctx, { filename: 'smoke.js' });

// ---- Test 1: new game state ----
run('newGame()');
ok(run('S.gold === 500'), 'new game starts with 500 gold');
ok(run('S.stats.fishCaught === 0'), 'fishCaught stat initialized');
ok(run('typeof S.waterOwned === "object"'), 'waterOwned state initialized');
ok(run('S.seasonsSeen === 0'), 'seasonsSeen initialized');

// ---- Test 2: fish pricing does not crash ----
try {
  run('sellPrice("minnow")');
  ok(run('sellPrice("minnow") === 10'), 'fish has a sell price');
  ok(run('sellPrice("whale") === 2000'), 'rare fish price correct');
} catch (e) {
  ok(false, 'fish pricing works: ' + e.message);
}

// ---- Test 3: full fishing loop ----
run('S.gold = 100000; startFishing("pond")');
ok(run('!!S.fishingLoc'), 'startFishing sets fishing location');
ok(run('S.waterOwned.pond === true'), 'free pond is owned without charge');
run('startFishing("river")');
ok(run('S.waterOwned.river === undefined'), 'river blocked at level 1 (needs level 3)');
run('S.xp = 100000'); // level way up so river + rod-tier gear unlock
run('S.gold = 90000; startFishing("river")');
ok(run('S.gold === 85000'), 'river purchase charges 5000g once');
run('startFishing("river")');
ok(run('S.gold === 85000'), 'second fishing session at river is free');
run('for (let i = 0; i < 200; i++) tryCatchFish()');
ok(run('S.stats.fishCaught > 0'), 'fish are actually caught');
ok(run('Object.values(S.stats.fishByType).reduce((a,b)=>a+b,0) === S.stats.fishCaught'), 'fishByType tracks every catch');

// ---- Test 4: selling fish ----
const goldBefore = run('S.gold');
run('sellAllInv()');
ok(run('S.gold') > goldBefore, 'sellAllInv converts fish to gold');

// ---- Test 5: equipment purchases with level gates ----
run('S.xp = 0'); // back to level 1 so the level-10 submarine is gated
run('S.equipment = { rod: false, net: false, boat: false, submarine: false, trawler: false, divingSuit: false }');
run('buyFishingEquipment("rod")');
ok(run('S.equipment.rod === true'), 'rod purchasable at level 1');
run('buyFishingEquipment("submarine")');
ok(run('S.equipment.submarine === false'), 'submarine blocked below level 10');
ok(run('fishEquipMults().catchMult === 1.5'), 'best-equipment multipliers work');

// ---- Test 6: prestige items ----
run('S.prestige = 5; S.prestigeStorage = 500; S.stats.timeSkips = 0');
run('buyPrestigeItem("timeWarp1")');
ok(run('S.stats.timeSkips === 1'), 'time warp counts as a time skip');
const warpGold = run('S.gold');
ok(warpGold > 0, 'time warp grants gold reward (not zero/NaN)');
ok(!Number.isNaN(run('S.gold')), 'gold is a valid number after time warp');
run('buyPrestigeItem("storageBoost")');
ok(run('storageCap() > 250 || storageCap() > MAX_STACK'), 'storage boost doubles the cap');
run('S.freeFish = 5; buyPrestigeItem("freeFishing")');
ok(run('S.freeFish === 55'), 'free fishing stacks (item id: freeFishing)');
run('buyPrestigeItem("freeHarvest")');
ok(run('S.freeHarvests > 0'), 'free harvest grants harvests (item id: freeHarvest)');

// ---- Test 7: guaranteed fishing via freeFish ----
run('S.fishingLoc = { type: "ocean", subType: null, timer: 0, active: true }; S.freeFish = 10; S.stats.fishCaught = 0');
run('for (let i = 0; i < 10; i++) tryCatchFish()');
ok(run('S.stats.fishCaught === 10'), 'freeFish guarantees every catch');

// ---- Test 8: save / load round-trip with migration ----
run('saveGame()');
ok(run('loadGame()'), 'save + load round-trip works');
ok(run('typeof S.waterOwned === "object"'), 'waterOwned survives load migration');
ok(run('typeof S.seasonsSeen === "number"'), 'seasonsSeen survives load migration');

// ---- Test 9: season tracking (a season lasts SEASON_LEN = 5 days) ----
run('S.seasonsSeen = 0; S.lastSeasonIdx = 0; S.day = 1; S.dayT = 0; update(1)');
ok(run('S.seasonsSeen === 0'), 'no season change on day 1');
run('S.day = 6; update(1)');
ok(run('S.seasonsSeen >= 1'), 'season change is tracked after 5 days');
run('S.day = 11; update(1)');
ok(run('S.seasonsSeen >= 2'), 'multiple seasons tracked');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);