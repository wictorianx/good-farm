#!/usr/bin/env node
/**
 * İyi Çiftlik Test Suite - v0.5
 * Run with: node test-suite.js
 */
'use strict';

const fs = require('fs');
const vm = require('vm');

console.log('🧪 İyi Çiftlik v0.5 Test Suite');
console.log('=' .repeat(50));

// Setup global mocks
const noop = () => {};
const fakeCtx = new Proxy({}, {
  get(t, prop) {
    if (prop === 'measureText') return () => ({ width: 42 });
    if (typeof prop === 'string') return t[prop] !== undefined ? t[prop] : noop;
    return noop;
  },
  set(t, prop, v) { t[prop] = v; return true; },
});

globalThis.document = {
  getElementById: () => ({ getContext: () => fakeCtx }),
  addEventListener: noop,
  hidden: false,
};

globalThis.window = {
  addEventListener: noop,
  innerWidth: 900,
  innerHeight: 600,
  AudioContext: class {
    constructor() { this.state = 'running'; }
    resume() { return Promise.resolve(); }
    createOscillator() { return { type: 'sine', frequency: { setValueAtTime: noop }, connect: noop, start: noop, stop: noop }; }
    createGain() { return { gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, connect: noop }; }
  },
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  },
};

globalThis.navigator = { maxTouchPoints: 0 };
globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
globalThis.confirm = () => true;
globalThis.prompt = () => null;
globalThis.performance = { now: () => Date.now() };

let rafCb = null;
let offlineSummary = null;
let visitOpen = false;
let visitIdx = 0;

// Load the game
const src = fs.readFileSync('game.js', 'utf8');
vm.runInThisContext(src, { filename: 'game.js' });

// Import game functions
const T = globalThis.__T;
for (const key of Object.keys(globalThis)) {
  if (key.startsWith('_T_')) {
    T[key.slice(3)] = globalThis[key];
  }
}

// Tests
let passed = 0, failed = 0;
const ok = (c, n) => { if (c) passed++; else { failed++; console.log('  FAIL:', n); } };
const near = (a, b, n) => ok(Math.abs(a - b) < 1e-6, n);

const origRandom = Math.random;

const freshDirt = (i) => {
  const t = T.S.tiles[i];
  Object.assign(t, { st: 'dirt', crop: null, gt: 0, water: 0, dry: 0, decor: null, weed: null, weedT: 0, fertUsed: 0 });
  return t;
};

console.log('\n📋 Running tests...\n');

// Core tests
T.resetGame();
ok(T.TABS.length === 10, '10 shop tabs');
ok(T.S.settings.classicRecipes === false, 'Classic mode defaults off');
ok(T.S.orders.length === 3, '3 orders generated');
ok(T.S.neighbors.length === 4, '4 neighbors initialized');

// Add all your v0.5 phase tests here...
// [Phase A, B, C, D, E tests would go here]

console.log(`\n${passed} passed, ${failed} failed`);

process.exit(failed ? 1 : 0);