# Dead Acres (Sam's fork)

A cozy-looking 3D zombie survival and base-building game that runs in the browser. Forked from [StudiousLuke/dead-acres](https://github.com/StudiousLuke/dead-acres); every change here is in its own commit so any of it can be offered back.

**Play:** https://samahlersmeyer-prog.github.io/dead-acres/

## What this fork adds
- **A way to win:** find 3 radio parts (police station, hardware store, clinic), build the radio, survive the final night and the rescue chopper lands. End screen score with a best score kept in the browser.
- **Arena mode (the Dead Acres Games):** 24 tributes, 2 per district. Pick your district (Capitol betting odds, career perks) and an arena: the Outskirts, the Clock (12 wedges, a new horror every hour) or the Tundra (snow, wolves, freezing nights). The ring closes in stages, the Gamemakers release muts (wolf packs, tracker jackers, poison fog, monkeys), sponsors drop gifts, the fallen are shown at nightfall, and the end screen compares your finish with your odds.
- **Arena v3, fun pass:** muts you can actually beat (smaller packs, at most 2 bite at once, a red growl before every bite, melee hits stagger them), damage numbers and kill pops, guns no longer fire into trees, easier mut clicking (right-click near a mut attacks it, auto-retarget, fight back when bitten). Earn Hype for kills and bold plays and spend it on sponsor gifts by parachute (G). The Feast at 7:30 with a marked backpack for your district, a cannon and name in the sky for every death, and a cannon log on the end screen. Memory leaks from labels and arena props fixed.
- **District partner:** your district's other tribute is your ally. They follow you, fight what's attacking you, and toss you a bandage when you're hurt. But only one can win: they may turn on you in the final three, and they always do in the final two. The setup screen also lets you pick Easy, Normal or Hard.
- **Click to move (optional, Settings or title screen):** left click walks or uses (chop, search, recruit, workbench), right click fights, arrow keys / middle drag turn the camera.
- **Phones and tablets (landscape):** joystick, auto-aiming Attack, Use/Swap/Reload/Eat/Heal, tap to build with a Remove toggle, touch wording, pauses when upright or in the background.
- **Readable threat:** red edge arrows for zombies after you, hit-direction flash, camp health bar, "Camp under attack" alert and arrow, sealed/open ring status, Horde-left counter.
- **Balance:** turrets are quiet but use your ammo (suppressor halves it), brutes hit walls less hard, the base goal is a closed ring with a gate, Bloaters (day 3+) explode and set each other off, darker nights with a heartbeat.
- **Fixes:** clear HUD numbers, quick clicks register, the big map pauses, tutorial remembered after the first game.

- **Best-in-class pass (Dec 30):**
  - *No more lost progress:* New game asks before erasing a save, the pause menu has Save and quit, the game saves itself at dusk and when the tab is hidden, the previous save is kept as a backup, and a damaged save says so instead of silently starting over. If the 3D engine fails to download there is a message with Try again (and a second CDN is tried first).
  - *Screens that fit:* one control list on the title (under How to play), the threat panel no longer hides behind the resources panel on narrow windows, and the build bar sits at the bottom with the rest of the HUD lifted above it.
  - *Speed:* Graphics Auto / High / Low in Settings. Low turns off sun shadows and extra pixels (about a third of the draw calls) and Auto switches to it on slow machines. Audio stops when the tab is hidden.
  - *Feel:* pressed states on every button, panels dim what is behind them, the camera kicks when you are hit, the health bar eases, low health pulses, reloading has a sound and a ring at the crosshair, bullets tick when they land, a Sound on/off button. Shake and hit stop respect reduced motion.
  - *Replay:* Cozy / Classic / Nightmare and Quick / Standard when you start (the sliders are still there under Custom). Cozy has no permadeath: you wake at camp without your bag. Roll a new world or share one with `?seed=1234`; the save remembers its world. Sleep until dawn on a quiet sealed night (Z). An end-of-run card with count-up stats, Play again / New world, and a result line to copy. The Tank is announced two days ahead. Arena keeps your best finish per district and arena.
  - *Link preview:* favicon and a share image (`og.png`, rendered from the game by `tests/make-og.mjs`).
- **Round two (Dec 30):**
  - *Today's world:* the date is the seed, so everyone who plays today gets the same map with no server. Classic + Standard runs count for your best of the day, and the result line says which daily it was.
  - *Quick arena match:* one click from the title into a random district and arena.
  - *Your names:* Settings takes your name and a list of names (family, friends) that are used first for survivors and arena tributes.
  - *A choice every morning:* from day 2, pick one of two: supply drop, distress call, fog day, blood moon or a quiet morning.
  - *Two-sided hordes:* from day 5 the same number of zombies arrive from two directions.
  - *Title art:* `title.jpg` (made with Gemini) sits on the title card and behind the share image. The game still runs without it.

## Tests (dev only)
`tests/` is never loaded by players. `cd tests && npm i && npm test` plays both modes and all three arenas in headless Chromium and fails on any console error or overlapping HUD panel. `npm run seeds` checks that 200 random worlds each have a reachable police station, hardware store and clinic.

Add `?debug` to the URL for the `window.__dead` test hook. The hook also has `ev(code)` for the tests.

## Keeping up with Luke
This fork pulls in Luke's own updates (soundtrack, camp log, camp upgrades, wall and turret upgrades, iron and pickaxe, screamers, armored zombies and the weekly Tank boss, the apocalyptic look and his fonts) on top of the changes above. Where the two clashed, Luke's design wins in the main game (his turret levels and wall strength, his lighting), and the fork's additions stay on top.
