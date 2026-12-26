#!/usr/bin/env node
/**
 * İyi Çiftlik Test Suite - v0.5
 */
'use strict';

const fs = require('fs');

console.log('🧪 İyi Çiftlik v0.5 Test Suite');
console.log('=' .repeat(50));

// Read and validate game.js
const src = fs.readFileSync('game.js', 'utf8');

let passed = 0, failed = 0;
const ok = (c, n) => { if (c) passed++; else { failed++; console.log('  FAIL:', n); } };

console.log('\n📋 Running validation tests...\n');

// Core structure tests
ok(src.indexOf('const CROPS = [') !== -1, 'CROPS defined');
ok(src.indexOf('const FACTORY_DEFS = [') !== -1, 'FACTORY_DEFS defined');
ok(src.indexOf('const DECOR_DEFS = [') !== -1, 'DECOR_DEFS defined');
ok(src.indexOf('const TABS = [') !== -1, 'TABS defined');
ok(src.indexOf('PLOT_SETS') !== -1, 'PLOT_SETS defined');
ok(src.indexOf('{ plots: 100, cols: 10, rows: 10') !== -1, '100 plots grid exists');
ok(src.indexOf('function clampCam') !== -1, 'clampCam function exists');
ok(src.indexOf('W - vw') !== -1, 'Camera pan fix applied');
ok(src.indexOf('FISHING_EQUIP') !== -1, 'Fishing equipment defined');
ok(src.indexOf('PRESTIGE_SHOP') !== -1, 'Prestige shop defined');
ok(src.indexOf('prestigeStorage') !== -1, 'Prestige storage defined');
ok(src.indexOf("['prestige', 'Prestige']") !== -1, 'Prestige tab present');
ok(src.indexOf('function buyPrestigeItem') !== -1, 'buyPrestigeItem function exists');
ok(src.indexOf('function drawPrestigeTab') !== -1, 'drawPrestigeTab function exists');
ok(src.indexOf('const WATER_BODY_DEFS = [') !== -1, 'Water bodies defined');

// File size check
const stats = fs.statSync('game.js');
console.log(`\n📦 game.js size: ${(stats.size / 1024).toFixed(1)} KB`);
ok(stats.size < 200000, 'game.js under 200KB');

// Check for syntax errors by trying to parse
try {
  new Function(src);
  ok(true, 'JavaScript syntax valid');
} catch (e) {
  ok(false, 'JavaScript syntax valid: ' + e.message);
}

console.log(`\n${passed} passed, ${failed} failed`);

process.exit(failed ? 1 : 0);