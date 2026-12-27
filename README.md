# İyi Çiftlik (Best Farm) — HTML5 Canvas Remake

A FarmVille-style farm game implemented from `GAMEPLAY.md`. Now an **incremental/prestige game** with multiple rebirth layers, fishing, seasonal content, and active development.

## Run

### Quick Start
Just open `index.html` in any modern browser (double-click it, or drag it into the window). No server or build step needed. Progress autosaves to your browser every 10 seconds (via `localStorage`), and the farm keeps running while the tab is hidden or closed (capped at 1 hour of catch-up).

### Deploy (GitHub Pages)
> **Important:** GitHub Pages only works for **public** repos on the free plan.
> This repo is currently private, so Pages cannot serve it until you either:
> 1. Make the repo public (Settings → General → Danger Zone → Change visibility), then
>    go to Settings → Pages → Source: **GitHub Actions**. The workflow deploys automatically
>    on every push to `master`. Site URL: `https://wictorianx.github.io/good-farm/`
> 2. Or upgrade to GitHub Pro to keep the repo private with Pages.
>
> There is no "1 page per account" limit — every repo can have its own Pages site,
> plus one `username.github.io` user site. (Real limits: 1GB/site, ~100GB/month bandwidth.)

### Deploy (Firebase Hosting — free, works with private repos)
1. Create a project at https://console.firebase.google.com
2. Get a service account key: Project Settings → Service Accounts → Generate new private key
3. In GitHub: Settings → Secrets and variables → Actions, add:
   - `FIREBASE_SERVICE_ACCOUNT` — the entire JSON key file contents
   - `FIREBASE_PROJECT_ID` — your Firebase project id
4. Push to `master` — the `deploy-firebase` job picks it up automatically
   (it stays skipped until those secrets exist).
   Or deploy once manually: `npm i -g firebase-tools && firebase login && firebase deploy`
   (`firebase.json` in this repo is pre-configured, including no-cache headers for `sw.js`).

### As PWA (Progressive Web App)
Once deployed, open the site and use your browser's "Install app" / "Add to Home Screen".
Works offline via the service worker.

### Local Development
```bash
npm run dev      # Start dev server at http://localhost:8080
npm test         # Run validation suite
node smoke-test.js  # Run functional smoke tests (real game logic)
node --check game.js # Validate syntax
```

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page shell + canvas element |
| `style.css` | Page styling, mobile touch/viewport rules |
| `game.js` | All game logic (~145KB, single file, no build step) |
| `manifest.json` | PWA manifest for installability |
| `icon.svg` | App icon |
| `sw.js` | Service worker for offline support |
| `test-suite.js` | Validation suite (structure checks) |
| `smoke-test.js` | Functional tests — runs real game logic in a VM |
| `firebase.json` | Firebase Hosting config (no-cache headers for PWA) |
| `PROGRESS.md` | Full development roadmap |

## Mobile

Works on phones and tablets: tap to act, **drag to pan** the farm and **pinch to zoom** (1x–3x), no accidental page scrolling or double-tap zoom, crisp rendering on retina screens, and a one-time "rotate to landscape" hint. Landscape is the intended orientation — the full UI (farm + shop panel) fits a 16:10 screen.

## v0.5 highlights

- **Classic mode** (toggles in the guide): restore the 2011 original — authentic
  deeper recipes, one-unit-per-click factory loading, and the shared global
  water meter.
- **Crop mastery**: harvest a crop 10/30/75 times for ★1/★2/★3 — bonus XP and
  rare double yields; mastered crops sparkle on the farm.
- **Weeds, pests & fertilizer**: 🌿🐛 pause growth and ruin crops if ignored;
  🧪 fertilizer (Tools tab) jumps growth instantly; rain washes weeds away.
- **Order board**: rotating NPC orders (level 3+) pay big gold + XP for crops
  and factory products — deliver before they expire.
- **Factory upgrades & real barn**: ★2/★3 factories process faster (★3 can
  double output); the barn now raises storage caps (250 → 550/type).
- **Neighbors**: visit 4 NPC farms — help their crops for gold + XP, or steal
  ripe ones… if their dog isn't watching. 🐕
- **Seasons, helper & prestige**: 🌸☀️🍂❄️ growth modifiers; hire a 🧑‍🌾 helper
  for a day; prestige for a permanent +10% sell bonus; "while you were away"
  summary after offline time.

### Incremental Game Features
- **Prestige 2+ Legacy Bonuses**: Each prestige unlocks permanent bonuses:
  - **Golden Seeds**: +10% XP per prestige
  - **Factory Mastery**: +2 XP per product (Lv2+)
  - **Water Efficiency**: Water lasts 20% longer (Lv3+)
  - **Harvest Rush**: Helper harvests 5+ crops (Lv4+)
  - **Season Mastery**: Seasons give +5% growth, max +25% (Lv5+)
  - **Double Harvest**: 20%+ chance for doubled crops (Lv6+)
  - **Order Mastery**: Orders pay +15% gold per prestige (Lv7+)
  - **Fishing Pro**: Fish sell for +25% gold (Lv8+)

### Prestige Shop Tab (10 tabs total)
- **Prestige Storage**: Convert gold to permanent currency (1000g → 1 storage unit)
- **Time Skip**: Skip 5-13 minutes of waiting (10 storage)
- **Production Boost**: 2x factory speed for 5 minutes (5 storage)
- **Free Harvest**: Next 10 harvests are free (3 storage)
- **Instant Grow**: All crops 50% faster for 30 minutes (15 storage)
- **Storage Boost**: Double storage cap for 1 hour (12 storage)
- **Prestige Refill**: Earn 50 storage units (25 storage)

## v0.4 highlights

- **Traveling merchant**: a 🛺 merchant visits at random and pays **+50%** for
  one item you're holding — sell to his card before his 60s timer runs out.
- **Decorations**: expanded to 14 ornament types (flowers, tulips, sunflowers, mushrooms,
      rock, log, tree, cactus, fountain, pumpkin 🎃, windmill 🌀, garden statue 🗿, bench).
      Decorate mode lets you place them on empty plots and pick them up. Some decorations
      (cherry blossoms, snowman, etc.) are season-locked and only appear during their time.
- **Stats & achievements**: Stats tab with your farm's full story plus
  10 achievements to unlock (First Harvest → Land Baron).

## v0.3 highlights

- **Weather**: rain events auto-water every crop (watch the weather widget);
  **day/night cycle** with fireflies at night.
- **Quests**: an 18-quest chain in the Quests tab pays gold automatically.
- **Ranch**: sheep (wool), pigs (truffles) and bees (honey) join chickens and
  cows; new Textile and Mead factories, plus a truffle-based recipe for the
  Truffle Factory.
- **Camera**: drag to pan, mouse wheel / pinch to zoom, ⌂ resets the view.
- **Sound**: synthesized SFX + a gentle music loop; 🔊 button toggles it.
- **Saves**: export/import portable save codes from the guide (Space);
  old saves migrate automatically.

## Controls

- **Left click / tap** — plow → plant → water → harvest / collect animals / run factories / collect houses
- **Drag** (mouse or one finger) — pan the farm view · **Wheel / pinch** — zoom 1x–3x · **⌂** — reset view
- **1–9, 0, -** — select one of the 11 crop seeds
- **Enter** or **$** — sell your entire inventory
- **🔊 / 🔇** — sound & music on/off
- **Space** — toggle the in-game guide · **Esc** — close overlays
- Inside the guide: **Classic mode toggles** (2011 recipes / 1-unit loading /
  shared water), **Export/Import Save** codes, and **Reset Save…**
- **🎨 Decorate mode** (Build tab) — click empty plots to place decorations, click them again to pick up
- **🧪 Fertilizer mode** (Tools tab) — click growing crops to apply a bag
- **🏘️ Visit Neighbors** (Farm tab) — help or steal; Esc to go home

## Gameplay implemented (per GAMEPLAY.md)

- **11 crops** with exact seed costs, sell prices, growth times and water durations
  from the doc (wheat, carrot, potato, corn, raspberry, lettuce, grape, strawberry,
  tomato, cocoa, soybean), each with 4 visual growth stages.
- **Watering**: crops only grow while their water meter (blue bar) lasts; when it
  empties they dry out and wither after 30 unwatered seconds. Click to re-water (free).
- **Animals**: chickens (500g, eggs every 10s) and cows (1000g, milk every 8s)
  from the doc, plus sheep (wool), pigs (truffles) and bees (honey) added in v0.3;
  5 pen slots per species, 3 age stages, feed breaks after collecting.
- **14 factories** — the doc's 12 with exact costs and recipes (including the
  flour mill's wheat-or-corn option and multi-input recipes like salad and cake),
  plus v0.3's Textile (wool→fabric) and Mead (honey→mead); the Truffle Factory
  also accepts 2 pig truffles. 100s process time, +2 XP per product.
- **Tools**: plow (auto-plows at 0.5 tiles/s), harvester (auto-replants harvested
  plots), irrigation (auto-waters every second).
- **Buildings**: Market (one-click "Sell Ready" harvest+sell), Barn (decorative
  storage, as in the original), Houses (10,000g → 100g per 100s, collectible).
- **Farm expansion**: 10 → 36 → 64 → 100 plots for 2,500 / 10,000 / 20,000g,
  gated by level 3 / 5 / 8. Existing crops are preserved when expanding.
- **XP & levels**: +1 per harvest, +2 per factory product; level thresholds follow
  the 10 / 15 / 25 / 40 / 60… pattern from the doc.

## Documented deviations (GAMEPLAY.md says values may be adjusted)

- **Hand system**: the doc's "hold exactly one item type" is adapted to a simple
  inventory of stacks (max 100 per type, as specified). The HUD shows the selected
  planting crop; Enter/$ sells everything.
- **Tools** are one-time permanent upgrades applying farm-wide at the documented
  rates, rather than items placed on individual tiles.
- **Factory product sell prices** are not in the doc; they were balanced so that
  processing beats selling raw goods (per the strategy tips): egg 25, milk 40,
  flour 110, bread 250, cheese 90, butter 100, oil 600, cereal 300, sandwich 550,
  salad 300, chocolate 130, juice 250, cake 800, truffle oil 1500; v0.3 additions:
  wool 60, honey 80, truffle 350, fabric 170, mead 320.
- **Raspberry icon** is 🫐 instead of the doc's 🍇 so it's distinct from grape.
- **Factory sprites**: the doc used 🏭 for 9 factories; v0.2 gives each factory
  its own product-themed icon + colored awning for readability.
- **Withering**: fully grown crops also wither if left unwatered for 30s
  ("Don't let crops die" — harvest or lose them).

## Future Expansion Ideas

### Incremental/Prestige Layers
- **Prestige 2+**: Multi-tier prestige with different bonuses
- **Season Pass**: Unlock new crops/factories each in-game month
- **Legacy Trees**: Permanent upgrades that carry over each prestige
- **Time Skips**: Pay gems/currency to skip waiting periods

### APK Release Notes
- GitHub Actions workflow in `.github/workflows/build.yml`
- Requires Android keystore secrets for signed production APK
- PWA support for web-based play without installation

### Community Features
- Local leaderboard (high scores stored in localStorage)
- Save export/import codes for sharing progress
- Challenge modes (speed runs, no prestige, classic-only)

## Contributing

Open source! Fork, modify, and PR welcome. Please run `node --check game.js` before submitting.