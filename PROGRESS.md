# İyi Çiftlik — Progress & Roadmap

Tracks what's done, what's planned, and the changelog. See `GAMEPLAY.md` for the
original design doc and `README.md` for how to run.

**Current version:** v0.5 (authenticity pack, crop depth, purpose loops, neighbors, polish)

---

## ✅ Implemented

### Core farming
- [x] 11 crops with exact costs/prices/timings from GAMEPLAY.md
- [x] 4-stage crop growth with visual stages (seed → sprout → young → ripe + sparkle)
- [x] Per-crop water meter; crops grow only while watered
- [x] Drying → withering (30s without water) → click to clear
- [x] Plow → plant → water → harvest click flow

### Weather, day/night & seasons (v0.3 + v0.5)
- [x] Random rain events — rain auto-waters every crop, washes away weeds/pests
- [x] Day/night cycle (240s days): dawn/dusk tint, fireflies at night
- [x] **Seasons (v0.5)**: 🌸 spring ×1.1 · ☀️ summer ×1.15 · 🍂 autumn ×1.0 · ❄️ winter ×0.85
      growth (5 days each); winters rain more often; shown in the weather widget

### Animals (5 species)
- [x] Chickens, cows, sheep (wool), pigs (truffles), bees (honey)
- [x] 5-slot pens per species, 3 age stages, feed breaks, ready bubbles

### Economy & production
- [x] 14 factories; Truffle Factory also accepts 2 pig truffles
- [x] **Factory upgrades (v0.5)**: ★2/★3 via Fact tab — faster processing
      (80s/65s), ★3 has 10% double output
- [x] Inventory stacks with **barn-scaled storage (v0.5)**: base 100/type →
      barn 250 → Lv2 400 → Lv3 550 (barn is now functional, not decorative)
- [x] Market "Sell Ready" · Barn (upgradable) · Houses (cap raised 4 → 8)
- [x] **Order board (v0.5, Hay Day-style)**: 3 rotating NPC orders (level 3+),
      crops early → factory products later, gold+XP rewards, expiry timers, skip

### Crop depth (v0.5, FarmVille/Happy Farm-inspired)
- [x] **Crop mastery**: harvest a crop 10/30/75× → ★1/★2/★3 —
      ★1: +1 XP/harvest · ★2: 15% double yield · ★3: +2 XP & 30% double yield,
      gold ★ badge on ripe mastered crops, announcements
- [x] **Fertilizer** 🧪 (75g bag): instant +35% growth, max 2/crop, "fert mode" UX
- [x] **Weeds & pests** 🌿🐛: spawn on growing crops, pause growth, ruin the crop
      if ignored 45s; click to clear; rain washes them away
- [x] **Bushels** 🧺: 5% chance of +1 bonus item on any harvest (stat-tracked)

### Tools
- [x] Plow (0.5 tiles/s auto-plow) · Harvester (auto-replant) · Irrigation (auto-water 1s)
- [x] **Helper (v0.5)**: hire 🧑‍🌾 for 2,000g/day — auto-harvests & collects every 15s

### Classic mode (v0.5 authenticity toggles, in the guide)
- [x] **2011 recipes**: the real original factory recipes (deeper chains:
      bread = flour+butter+potato, sandwich = 2 bread+2 egg+2 cheese, …)
- [x] **1-unit factory loading**: factories accept ONE ingredient per click
      (the original's most-complained-about mechanic), with auto-refund when stuck
- [x] **Shared water meter**: the original's global water timer — one meter for
      the whole farm, click any crop to refill, HUD strip shows the level

### Factory visual polish
- [x] **Distinct awning colors** — each factory has a unique color that stands out
      from other buildings, matching the original's aesthetic
- [x] **Product-themed icons** — emoji-based icons are intentional for the retro
      simplicity of the genre (like the original's flash game)
- [ ] **Pixel-art factory sprites** (backlog: real drawing assets)

### Traveling merchant (v0.4)
- [x] Random +50% buy offers for items you hold; 🛺 cart parade; sell card

### Decorations
- [x] 14 ornament types (up from 9): flowers 🌼, tulips 🌷, sunflowers 🌻, mushrooms 🍄,
      rock 🪨, log 🪵, tree 🌳, cactus 🌵, fountain ⛲, pumpkin 🎃, windmill 🌀,
      garden statue 🗿, bench 🪑, and more
- [x] Seasonal decoration hints: season-locked decorations show availability indicator
- [x] 🎨 decorate mode; place/pickup on empty plots

### Stats, quests & achievements
- [x] 18-quest chain with auto-paid rewards
- [x] Stats tab: farm life, harvest breakdown, side ventures (bushels/orders/
      steals/helps), buildings, prestige
- [x] 10 achievements with unlock toasts

### Neighbors (v0.5, single-player "social" twist)
- [x] 4 NPC farms (Hasan, Fatma, Bayram, Zeynep) with 12 living plots each
- [x] **Help** their weedy/thirsty crops → +10g +2 XP (5 helps/neighbor/day)
- [x] **Steal** ripe crops → they rest & replant; **guard dogs** 🐕 catch thieves
      (fine = 2× crop value) — FarmTown/Happy Farm-style risk & reward
- [x] Neighbor crops grow in real time; full visit overlay UI (Farm tab → 🏘️)

### Prestige & offline (v0.5)
- [x] **Prestige** 🌟: reset the farm (level 10 + 20k lifetime earned required)
      for a permanent +10% sell bonus per prestige; achievements & stats kept
- [x] **"While you were away" modal**: days/levels/rains/withered/gold summary
      after 60+s offline

### Sound, camera, mobile, saves, PWA
- [x] WebAudio SFX + generative music + mute toggle
- [x] Pan & zoom camera (drag/wheel/pinch, ⌂ reset)
- [x] Touch support, HiDPI rendering, landscape hint, safe areas
- [x] Autosave + offline catch-up (≤1h) + save export/import codes
- [x] **Old-save migration**: v0.1 → v0.5 saves all load without loss
- [x] PWA: manifest + service worker (cache v2)

---

## 📋 Backlog (proposed, not started)

1. **i18n (EN/TR)** — the original was Turkish; a language toggle would honor it.
   Needs a dedicated pass (every string wrapped in a `t()` layer).
2. **Real sprite art** — replace emoji with drawn/PNG sprites for factories,
   animals, decorations. This is optional; the current emoji style matches
   the retro charm of the original 2011 Flash game.
3. **Touch refinements** — long-press tooltips on mobile, larger HUD on phones.
4. **Greenhouse / growth auras** — building that boosts nearby plots.
5. **More endgame sinks** — factory automation MK2, neighbor trading post,
   leaderboard (local best net worth).
6. **Events** — harvest festivals, holiday decorations (the original used the
   real calendar).

---

## ⚠️ Known deviations from GAMEPLAY.md

- "Hand" system adapted to an inventory of stacks (max 100/type base, barn raises it).
- Tools are permanent farm-wide upgrades at the documented rates.
- Factory product prices balanced (doc doesn't specify); processing > raw sales.
- Raspberry icon 🫐 instead of 🍇 (grape keeps 🍇). Factory awnings use distinct colors
  for easy identification (updated in v0.5):
  - Flour: golden wheat 🌾
  - Bread: brown loaf 🍞
  - Cheese: yellow wedge 🧀
  - Butter: cream 🧈
  - Oil: barrel 🛢️
  - Cereal: bowl 🥣
  - Sandwich: sandwich 🥪
  - Salad: mixed veggies 🥗
  - Chocolate: bar 🍫
  - Juice: cup 🧃
  - Cake: tiered cake 🍰
  - Truffle: mushroom 🍄
  - Textile: thread spool 🧵
  - Mead: honey pot 🍯
- Fully grown crops also wither if left unwatered 30s.
- v0.3+ additions (weather, quests, ranch, camera, sound, merchant, decor,
  neighbors, prestige, seasons…) are original content in the spirit of the doc;
  the **Classic mode toggles** (v0.5) restore the documented/original mechanics
  on demand: shared water timer, 2011 recipes, 1-unit factory loading.

---

## Changelog

- **v0.5 expansion** — factory awning colors refined for visual distinctiveness;
  14 decoration types (added pumpkin 🎃, windmill 🌀, garden statue 🗿, bench);
  seasonal decoration hints (locked decorations show availability); 
  decor slot UI shows season icons for seasonal items.
- **v0.5** — classic-mode toggles (2011 recipes / 1-unit loading / shared water);
  crop mastery ★1-3; fertilizer; weeds & pests; bushels; order board; factory
  upgrades ★2-3; functional barn storage (250/400/550); houses 4→8; seasons;
  helper hireling; 4 NPC neighbor farms with help/steal/dog mechanics; prestige;
  "while you were away" modal; 9-tab panel; fixed guide-button click blocking.
- **v0.4** — traveling merchant; decorations; Stats tab + 10 achievements;
  old-save migration; PWA groundwork.
- **v0.3** — weather + day/night; 18-quest chain; sheep/pigs/bees + Textile/Mead
  factories; pan & zoom; WebAudio sound + music; save export/import.
- **v0.2** — distinct factory sprites; mobile/touch support; HiDPI; landscape hint.
- **v0.1** — initial implementation from GAMEPLAY.md.