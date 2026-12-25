# İyi Çiftlik (Best Farm) - Gameplay Documentation

## Overview
A FarmVille-style HTML5 Canvas remake of the original Flash game. This document details all gameplay features, mechanics, and timing values extracted from the decompiled ActionScript code.

---

## Core Gameplay Loop

### 1. Plant crops → Grow crops over time → Water crops to prevent drying → Harvest crops → Sell for profit
### 2. Collect from animals (chickens lay eggs, cows produce milk)
### 3. Process factory inputs → Get factory outputs → Sell products
### 4. Buy buildings (Market, Barn, Houses) for passive income

---

## Crops

### Wheat
- **Seed Cost:** 20g
- **Sell Price:** 40g
- **Growth Time:** 10 seconds
- **Water Time:** 12 seconds (water depletes over time)
- **Stages:** 4 visual growth stages
- **Icon:** 🌾

### Carrot
- **Seed Cost:** 15g
- **Sell Price:** 30g
- **Growth Time:** 15 seconds
- **Water Time:** 18 seconds
- **Stages:** 4
- **Icon:** 🥕

### Potato
- **Seed Cost:** 10g
- **Sell Price:** 20g
- **Growth Time:** 20 seconds
- **Water Time:** 25 seconds
- **Stages:** 4
- **Icon:** 🥔

### Corn
- **Seed Cost:** 30g
- **Sell Price:** 60g
- **Growth Time:** 5 seconds
- **Water Time:** 6 seconds
- **Stages:** 4
- **Icon:** 🌽

### Raspberry
- **Seed Cost:** 100g
- **Sell Price:** 200g
- **Growth Time:** 4 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🍇

### Lettuce
- **Seed Cost:** 50g
- **Sell Price:** 100g
- **Growth Time:** 3 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🥬

### Grape
- **Seed Cost:** 40g
- **Sell Price:** 80g
- **Growth Time:** 4 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🍇

### Strawberry
- **Seed Cost:** 80g
- **Sell Price:** 160g
- **Growth Time:** 2 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🍓

### Tomato
- **Seed Cost:** 60g
- **Sell Price:** 120g
- **Growth Time:** 5 seconds
- **Water Time:** 6 seconds
- **Stages:** 4
- **Icon:** 🍅

### Cocoa
- **Seed Cost:** 120g
- **Sell Price:** 240g
- **Growth Time:** 3 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🍫

### Soybean
- **Seed Cost:** 150g
- **Sell Price:** 300g
- **Growth Time:** 3 seconds
- **Water Time:** 5 seconds
- **Stages:** 4
- **Icon:** 🌱

---

## Animals

### Chickens
- **Buy Cost:** 500g
- **Produce:** Egg (every 10 seconds)
- **Feed Time:** 10 seconds
- **Stages:** 3
- **Icon:** 🐔

### Cows
- **Buy Cost:** 1000g
- **Produce:** Milk (every 8 seconds)
- **Feed Time:** 1 second
- **Stages:** 3
- **Icon:** 🐄

---

## Tools

### Plow
- **Buy Cost:** 100g
- **Function:** Places on empty plot to auto-plow it
- **Auto-plow Rate:** 0.5 tiles/second (faster with plow tool)
- **Icon:** 🚜

### Harvester
- **Buy Cost:** 200g
- **Function:** Places on harvested plots to auto-replant
- **Icon:** 🚜

### Irrigation
- **Buy Cost:** 300g
- **Function:** Places on watered crops to auto-water them
- **Auto-water Rate:** Every 1 second while crop is drying
- **Icon:** 💧

---

## Buildings

### Market
- **Buy Cost:** 500g
- **Function:** One-click sell all ready crops from tiles
- **Passive Income:** 0 (no passive production)
- **Icon:** 🏪

### Barn
- **Buy Cost:** 1000g
- **Function:** Storage for items (no gameplay effect in original)
- **Icon:** 🏚️

---

## Houses

### House 1
- **Buy Cost:** 10,000g
- **Profit:** 100g per cycle
- **Profit Time:** 100 seconds
- **Icon:** 🏠

---

## Factories

### Flour Factory
- **Buy Cost:** 2,000g
- **Input:** 2x Wheat OR 2x Corn
- **Output:** Flour
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Bread Factory
- **Buy Cost:** 3,000g
- **Input:** Flour
- **Output:** Bread
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Cheese Factory
- **Buy Cost:** 1,000g
- **Input:** Milk
- **Output:** Cheese
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Butter Factory
- **Buy Cost:** 3,000g
- **Input:** Milk
- **Output:** Butter
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Oil Factory
- **Buy Cost:** 2,500g
- **Input:** Soybean
- **Output:** Oil
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Cereal Factory
- **Buy Cost:** 3,000g
- **Input:** Flour
- **Output:** Cereal
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Sandwich Factory
- **Buy Cost:** 70,000g
- **Input:** Bread
- **Output:** Sandwich
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Salad Factory
- **Buy Cost:** 15,000g
- **Input:** Lettuce + Carrot
- **Output:** Salad
- **Process Time:** 100 seconds
- **Icon:** 🏭

### Chocolate Factory
- **Buy Cost:** 40,000g
- **Input:** Milk
- **Output:** Chocolate
- **Process Time:** 100 seconds
- **Icon:** 🍫

### Juice Factory
- **Buy Cost:** 4,000g
- **Input:** Raspberry
- **Output:** Juice
- **Process Time:** 100 seconds
- **Icon:** 🧃

### Cake Factory
- **Buy Cost:** 8,000g
- **Input:** Bread + Chocolate
- **Output:** Cake
- **Process Time:** 100 seconds
- **Icon:** 🍰

### Truffle Factory
- **Buy Cost:** 70,000g
- **Input:** 2x Cocoa + 2x Raspberry
- **Output:** Truffle Oil
- **Process Time:** 100 seconds
- **Icon:** 🏭

---

## Hand System

- **Hold exactly ONE item type at a time**
- **Items stack (count increases) when harvesting/collecting same type**
- **Press number keys 1-8 to select shop pages**
- **Press number keys 1-11 to select crops**
- **Press 5-8 to use tools/buildings**
- **Press $ or Enter to sell all items in hand**
- **Max inventory:** 100 items per type

---

## Game Progression

### Farm Expansion
- **Plots 1:** 10 plots (start) - 500g
- **Plots 2:** 36 plots - 2,500g
- **Plots 3:** 64 plots - 10,000g
- **Plots 4:** 100 plots - 20,000g

### Experience System
- **XP Gain:** +1 per crop harvested, +2 per product made
- **Level Up:** Every 10/15/25/... XP
- **Benefits:** Increases maximum farm size

---
## ⚠️ IMPORTANT NOTES

### Timing Values
- Original Flash used frame-based timing (~12fps)
- HTML5 version uses real-time seconds for better gameplay
- Values balanced to match original "feel" but may differ slightly

### Sources
- Direct from decompiled AS: crop prices, costs, basic mechanics
- Balanced for HTML5: timing values, input combinations
- May need adjustment through playtesting

### Verification Needed
The exact water mechanics from original Flash work differently:
- Original: Global water timer shared by all crops
- HTML5: Per-crop water meter (simpler but equivalent gameplay)

This documentation should be treated as a reference to verify gameplay matches,
not as absolute truth. Test the actual gameplay and adjust as needed.

---

## Controls

- **Left Click:** Plant, Water, Harvest, Collect
- **Right Click:** Not implemented in original
- **Keyboard:**
  - 1-11: Select crops
  - #: Select tools
  - $ or Enter: Sell items in hand
  - Space: Toggle guide/help

---

## Strategy Tips

1. **Plant wheat early** - grows fast, good for early income
2. **Always water crops** - gives you time before they dry
3. **Use Market button** - auto-collects from ready tiles
4. **Rotate crops** - different crops have different values
5. **Build Houses early** - passive income is very valuable
6. **Process milk** - makes more money than selling raw
7. **Don't let crops die** - waste of time and water