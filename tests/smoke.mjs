// Dev-only smoke test: node smoke.mjs  (run `npm i` in this folder first)
import { serve, launch, open } from './lib.mjs';
const { srv, url } = await serve();
const browser = await launch();
const fails = [];
let passed = 0;
const ok = (cond, what) => { if (cond) passed++; else { fails.push(what); console.log('  FAIL', what); } };
const sec = async (name, fn) => { console.log('·', name); const t = Date.now(); try { await fn(); } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); console.log('  FAIL', e.message.split('\n').slice(0, 14).join(' // ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)}s`); };
const only = process.argv[2];
const want = n => !only || n.includes(only);
const startGame = async (S) => { await S.page.click('#bnew'); await S.page.waitForTimeout(300); if (await S.page.isVisible('#newgo')) await S.page.click('#newgo'); await S.page.waitForTimeout(300); if (await S.page.isVisible('#tipskip')) await S.page.click('#tipskip'); else if (await S.page.isVisible('#tipok')) await S.page.click('#tipok'); await S.page.waitForTimeout(200); };

if (want('main')) await sec('main game: play, panels, save round trip', async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go();
  await page.click('#start [data-ctrl="wasd"]');
  await startGame(S);
  ok(await Q('running&&!uiOpen'), 'game is running after New game');
  const p0 = await Q('[player.x,player.z]');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(900); await page.keyboard.up('KeyW');
  const p1 = await Q('[player.x,player.z]');
  ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1, 'W moves the player');
  // melee a walker spawned in front of the aim point
  await page.mouse.move(683, 300); await page.waitForTimeout(200);
  await Q('(()=>{const dx=aim.x-player.x,dz=aim.z-player.z,l=Math.hypot(dx,dz);spawnZombie(player.x+dx/l*1.6,player.z+dz/l*1.6,"walker")})()');
  const k0 = await Q('kills');
  for (let i = 0; i < 16 && (await Q('kills')) === k0; i++) { await page.mouse.down(); await page.waitForTimeout(100); await page.mouse.up(); await page.waitForTimeout(300); }
  ok((await Q('kills')) > k0, 'melee kills a walker');
  // gun + reload
  await page.keyboard.press('KeyQ'); await page.waitForTimeout(150);
  for (let i = 0; i < 3; i++) { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(350); }
  ok((await Q('state.eq.gun.mag')) < 12, 'gun fires');
  await page.keyboard.press('KeyR'); await page.waitForTimeout(2600);
  ok((await Q('state.eq.gun.mag')) === 12, 'reload refills the magazine');
  await page.keyboard.press('KeyQ');
  // chop the nearest tree
  await Q('(()=>{let b=null,bd=1e9;for(const n of nodes){if(n.t!=="tree"||n.amt<=0)continue;const d=Math.hypot(n.x-player.x,n.z-player.z);if(d<bd){bd=d;b=n}}player.x=b.x+1.6;player.z=b.z})()');
  await page.waitForTimeout(300); const w0 = await Q('res.wood');
  await page.keyboard.down('Space'); await page.waitForTimeout(3500); await page.keyboard.up('Space');
  ok((await Q('res.wood')) > w0, 'holding Space chops wood');
  // build a wall line
  await Q('res.wood=60,res.stone=40,res.scrap=40;(()=>{const c=campC();player.x=c.x+6;player.z=c.z+6})()');
  await page.waitForTimeout(600); await page.keyboard.press('KeyB'); await page.waitForTimeout(200); await page.keyboard.press('Digit1');
  const s0 = await Q('structs.length');
  await page.mouse.move(683, 330); await page.waitForTimeout(150); await page.mouse.down(); await page.mouse.move(760, 330, { steps: 8 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(300);
  ok((await Q('structs.length')) > s0, 'dragging in build mode places walls');
  await page.keyboard.press('KeyB');
  for (const [k, n] of [['Tab', 'inv'], ['KeyN', 'surv'], ['KeyC', 'craft'], ['KeyM', 'bigmap']]) {
    await page.keyboard.press(k); await page.waitForTimeout(250); ok((await Q('uiOpen')) === n, `${k} opens ${n}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(120); ok(!(await Q('uiOpen')), `Esc closes ${n}`);
  }
  // save, reload, continue
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.click('#bsave');
  const snap = 'JSON.stringify({day,structs:structs.length,wood:res.wood,kills})'; const before = await Q(snap);
  await S.go(); ok(await page.isVisible('#bcont'), 'Continue shows when a save exists');
  await page.click('#bcont'); await page.waitForTimeout(500);
  ok((await Q(snap)) === before, 'Continue restores the saved game');
  ok(S.errors.length === 0, 'no console errors (main): ' + S.errors.join(' | ')); await S.ctx.close();
});

if (want('night')) await sec('night horde, death and win', async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go();
  await startGame(S);
  await Q('zoneShown=2;tutNight=true;day=4;dayT=.7;spawnHorde("roll")'); await page.waitForTimeout(2500);
  ok((await Q('zombies.filter(z=>z.horde&&!z.dead).length')) > 5, 'a horde spawns at night');
  await Q('if(typeof RUN!=="undefined")RUN.cozy=false;player.hp=1;hurt(player,50)'); await page.waitForTimeout(1500);
  ok(await Q('gameOver'), 'the player can die');
  ok(await page.isVisible('#over'), 'the end screen shows after death');
  await page.click('#bagain'); await page.waitForTimeout(500);
  if (await page.isVisible('#tipok')) await page.click('#tipok');
  ok(await Q('running&&!gameOver&&day===1'), 'Try again starts a fresh run');
  await Q('rescueDay=2;dayT=.999'); await page.waitForTimeout(9000);
  ok(await Q('gameOver'), 'surviving to the rescue day wins');
  ok((await page.textContent('#overt')).includes('Rescued'), 'the end screen says Rescued');
  ok(S.errors.length === 0, 'no console errors (night): ' + S.errors.join(' | ')); await S.ctx.close();
});

if (want('arena')) for (const map of ['outskirts', 'clock', 'tundra']) await sec(`arena: ${map}`, async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.click('#barena'); await page.waitForTimeout(200);
  await page.click(`#as_m [data-m="${map}"]`); await page.click('#as_go'); await page.waitForTimeout(800);
  ok(await Q('!!arena&&running'), 'arena starts');
  await page.waitForTimeout(25000);
  ok(await Q('arena.t>8'), 'arena clock runs');
  ok((await Q('tribsLeft()')) <= 23, 'tributes are in play');
  await Q('player.hp=1;hurt(player,50)'); await page.waitForTimeout(1500);
  ok(await page.isVisible('#over'), 'arena end screen shows');
  await page.click('#bovtitle'); await page.waitForTimeout(300); ok(await page.isVisible('#start'), 'back to the title');
  ok(S.errors.length === 0, `no console errors (${map}): ` + S.errors.join(' | ')); await S.ctx.close();
});

// true when two visible elements' boxes intersect
const overlap = (page, a, b) => page.evaluate(([a, b]) => { const A = document.querySelector(a), B = document.querySelector(b); if (!A || !B) return false; const r = A.getBoundingClientRect(), q = B.getBoundingClientRect(); if (!r.width || !q.width) return false; return r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1; }, [a, b]);

if (want('safety')) await sec('save safety and load failures', async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go();
  await startGame(S);
  await Q('res.wood=77'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok((await page.textContent('#bquit')).includes('Save and quit'), 'pause offers Save and quit by day');
  await page.click('#bquit'); await page.waitForTimeout(300);
  ok((await page.textContent('#bcont')).includes('Day 1'), 'Continue names the saved day');
  ok(await page.evaluate(() => document.querySelector('#bcont').classList.contains('primary')), 'Continue is the primary button');
  await page.click('#bnew'); await page.waitForTimeout(200);
  ok(await page.isVisible('#newconf'), 'New game asks before erasing a save');
  ok(!(await Q('running')), 'New game did not start yet');
  await page.click('#newno'); await page.waitForTimeout(150);
  ok(!!(await page.evaluate(() => localStorage.getItem('deadacres_save_v3'))), 'Keep my save keeps the save');
  await page.click('#bcont'); await page.waitForTimeout(400);
  ok((await Q('res.wood')) === 77, 'quit saved the game');
  // a save made later keeps the earlier one as a backup; a damaged latest save falls back to it
  await Q('res.wood=88;saveGame("quiet")');
  ok(!!(await page.evaluate(() => localStorage.getItem('deadacres_save_v3_bak'))), 'the previous save is kept as a backup');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150); await Q('res.wood=77;toTitle()'); // leave the game so the reload below does not autosave over the damaged file
  await page.evaluate(() => localStorage.setItem('deadacres_save_v3', '{"v":1,"day":3,'));
  await S.go(); ok((await page.textContent('#loading')).includes('damaged'), 'a damaged save is reported');
  await page.click('#bcont'); await page.waitForTimeout(400);
  ok((await Q('running&&res.wood')) === 77, 'the backup save loads');
  await Q('toTitle()');
  await page.evaluate(() => { localStorage.setItem('deadacres_save_v3', 'garbage'); localStorage.setItem('deadacres_save_v3_bak', '{"v":99}'); });
  await S.go(); ok((await page.textContent('#loading')).includes("couldn't be read"), 'an unreadable save says so');
  ok(!(await page.isVisible('#bcont')), 'no Continue for an unreadable save');
  // dusk autosave
  await page.evaluate(() => localStorage.clear()); await S.go(); await startGame(S);
  await Q('dayT=.549'); await page.waitForTimeout(1500);
  ok(!!(await page.evaluate(() => localStorage.getItem('deadacres_save_v3'))), 'the game saves itself at dusk');
  ok(S.errors.length === 0, 'no console errors (safety): ' + S.errors.join(' | ')); await S.ctx.close();
  const N = await open(browser, url, { noThree: true }); await N.go(); await N.page.waitForTimeout(800);
  ok((await N.page.textContent('#loading')).includes('did not load'), 'a failed engine download explains itself');
  ok(await N.page.isVisible('#loading button'), 'and offers Try again'); await N.ctx.close();
});

if (want('layout')) for (const [w, h] of [[1024, 768], [1100, 700], [1366, 768], [1920, 1080]]) await sec(`layout ${w}x${h}`, async () => {
  const S = await open(browser, url, { viewport: { width: w, height: h } }); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go();
  for (const ctrl of ['wasd', 'click']) {
    await page.click(`#start [data-ctrl="${ctrl}"]`); await page.click('#howto summary'); await page.waitForTimeout(100);
    ok((await page.evaluate(() => [...document.querySelectorAll('#howto .keys')].filter(e => getComputedStyle(e).display !== 'none').length)) === 1, `title shows one control list (${ctrl})`);
    await page.click('#howto summary');
  }
  ok(await page.evaluate(() => { const c = document.querySelector('#start .card'); return c.scrollHeight <= c.clientHeight + 2; }), 'title card fits without scrolling');
  await S.shot(`title_${w}`);
  await startGame(S); await Q('res.wood=44;res.stone=40;res.scrap=37;updateHUD()'); await page.waitForTimeout(300);
  ok(!(await overlap(page, '#threat', '#res')), 'threat panel clear of resources');
  ok(!(await overlap(page, '#threat', '#wbox')), 'threat panel clear of weapon box');
  ok(!(await overlap(page, '#menubar', '#tl')) && !(await overlap(page, '#menubar', '#tr')), 'menu bar clear of the corners');
  await S.shot(`hud_${w}`);
  await page.keyboard.press('KeyB'); await page.waitForTimeout(400);
  for (const o of ['#threat', '#res', '#wbox', '#hotbar', '#logtab']) ok(!(await overlap(page, '#buildbar', o)), `build bar clear of ${o}`);
  await S.shot(`build_${w}`);
  ok(S.errors.length === 0, 'no console errors (layout): ' + S.errors.join(' | ')); await S.ctx.close();
});

if (want('feel')) await sec('speed and feel', async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go();
  await page.click('#start [data-ctrl="wasd"]'); await startGame(S);
  const hi = await Q('(()=>{renderer.info.autoReset=false;renderer.info.reset();__rr(scene,camera);const c=renderer.info.render.calls;renderer.info.autoReset=true;return c})()');
  await page.keyboard.press('Escape'); await page.click('#pause .bset'); await page.click('#gfxpick [data-g="low"]'); await page.waitForTimeout(200);
  ok(await Q('gfxLow&&!sun.castShadow&&renderer.getPixelRatio()===1'), 'Low graphics turns off sun shadows and extra pixels');
  await page.click('#setclose'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const lo = await Q('(()=>{renderer.info.autoReset=false;renderer.info.reset();__rr(scene,camera);const c=renderer.info.render.calls;renderer.info.autoReset=true;return c})()');
  console.log(`  draw calls reported: high ${hi}, low ${lo}`);
  ok(lo < hi, 'Low graphics draws less');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('deadacres_settings')).gfx === 'low'), 'graphics choice is remembered');
  await Q('shake=0;hurt(player,10)');
  ok(await Q('shake>0.1'), 'getting hit shakes the camera');
  await Q('player.hp=20;player.hitT=0'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('#vign').classList.contains('low')), 'low health pulses the red edge');
  await Q('player.hp=100'); await page.keyboard.press('KeyQ'); await page.mouse.move(600, 300);
  for (let i = 0; i < 2; i++) { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(350); }
  await page.keyboard.press('KeyR'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelector('#xhair').classList.contains('rl') && !document.querySelector('#rlbar').classList.contains('hide')), 'reloading shows a ring and a bar');
  await page.click('#menubar .bmute'); ok(await Q('SET.mute'), 'the Sound button mutes');
  ok((await page.textContent('#menubar .bmute')).includes('Sound off'), 'and says so');
  await page.click('#menubar .bmute');
  await page.keyboard.press('Tab'); await page.waitForTimeout(400); await S.shot('panel_inv');
  ok(S.errors.length === 0, 'no console errors (feel): ' + S.errors.join(' | ')); await S.ctx.close();
  const R2 = await open(browser, url, { reducedMotion: true }); await R2.go(); await R2.page.evaluate(() => localStorage.clear()); await R2.go(); await startGame(R2);
  ok(await R2.Q('RM.matches'), 'reduced motion is detected');
  await R2.Q('hurt(player,10)'); await R2.page.waitForTimeout(300);
  ok(await R2.Q('Math.abs(camera.position.x-(camTarget.x+Math.sin(camYaw)*Math.cos(camPitch)*camDist))<1e-6'), 'reduced motion: no camera shake');
  ok(R2.errors.length === 0, 'no console errors (reduced motion): ' + R2.errors.join(' | ')); await R2.ctx.close();
});

if (want('replay')) await sec('replay: modes, worlds, sleep, run card, records', async () => {
  const S = await open(browser, url); await S.go(); const { page, Q } = S;
  await page.evaluate(() => localStorage.clear()); await S.go('&seed=20261217');
  await page.click('#bnew'); await page.waitForTimeout(200);
  ok(await page.isVisible('#modepick') && await page.isVisible('#lenpick'), 'New game shows mode and length');
  await S.shot('setup');
  await page.click('#modepick [data-mode="cozy"]'); await page.click('#lenpick [data-len="quick"]');
  await page.click('#newworld'); await page.waitForFunction(() => window.__dead && /seed=\d{4}\b/.test(location.search), null, { timeout: 60000 }); await page.waitForTimeout(300);
  await Q('window.__rr=renderer.render.bind(renderer);window.fast=on=>{renderer.render=on?()=>{}:window.__rr};fast(1)');
  const seedA = await Q('SEED');
  ok(seedA !== 20261217 && (await page.textContent('#worldn')) === 'World ' + seedA, 'Roll a new world loads a different world and reopens setup');
  ok(await page.evaluate(() => document.querySelector('#modepick [data-mode="cozy"]').classList.contains('sel')), 'mode pick survives the reload');
  await page.click('#newgo'); await page.waitForTimeout(300); if (await page.isVisible('#tipskip')) await page.click('#tipskip');
  ok(await Q('RUN.mode==="cozy"&&RUN.len==="quick"&&ZONE_DAYS[0]===2&&ZONE_DAYS[1]===3&&SET.diff===0&&SET.horde===70'), 'Cozy + Quick apply their settings');
  ok(await Q('!isBossNight(7)&&isBossNight(14)'), 'Cozy delays the Tank to week 2');
  // cozy: dying wakes you at camp without your bag
  await Q('zoneShown=2;state.bag.push({id:"bat"});player.x+=30;player.hp=1;hurt(player,50)'); await page.waitForTimeout(600);
  ok(await Q('!gameOver&&running&&player.hp>30&&state.bag.length===0&&Math.hypot(player.x-campC().x,player.z-campC().z)<10'), 'Cozy: dying wakes you at camp with an empty bag');
  await Q('camp.hp=1;damageStruct(camp,50)'); await page.waitForTimeout(300);
  ok(await Q('!gameOver&&camp.hp>1'), 'Cozy: losing the camp does not end the run');
  // sleep
  ok(!(await page.isVisible('#sleepb')), 'no Sleep button by day');
  await Q('for(const z of zombies)if(!z.gone)removeZombie(z);tutNight=true;dayT=.7;hordeTonight=false;hordeAt=-1;sealed=true;window.__cs=canSleep();sleep()'); await page.waitForTimeout(1500);
  ok(await Q('window.__cs'), 'sleep is allowed on a quiet sealed night');
  ok(await Q('day===1&&(dayT>=.93||dayT<.2)') || await Q('day===2'), 'sleeping skips to dawn');
  await Q('dayT=.3;sealed=false'); ok(!(await Q('canSleep()')), 'no sleeping by day');
  await Q('day=13;updateHUD()'); ok((await page.textContent('#dayt')).includes('Tank tomorrow'), 'the HUD warns the day before the Tank');
  await Q('day=2;dayT=.3');
  // save carries world + mode; Continue from another world goes back to the saved one
  await page.keyboard.press('Escape'); await page.click('#bquit'); await page.waitForTimeout(200);
  await S.go('&seed=4242'); ok((await Q('SEED')) === 4242, 'a seed in the link picks the world');
  await page.click('#bcont'); await page.waitForFunction(s => window.__dead && window.__dead.ev('SEED') === s && window.__dead.ev('running'), seedA, { timeout: 60000 });
  ok(await Q('RUN.mode==="cozy"&&RUN.len==="quick"&&day===2'), 'Continue returns to the saved world, mode and day');
  await Q('window.__rr=renderer.render.bind(renderer);window.fast=on=>{renderer.render=on?()=>{}:window.__rr};fast(1)');
  // win: run card
  await Q('kills=12;killBy={walker:9,runner:3};searchedCount=4;rescueDay=3;dayT=.999'); await page.waitForTimeout(9000);
  ok(await page.isVisible('#over') && (await page.textContent('#overt')).includes('Rescued'), 'winning shows the run card');
  const tiles = await page.evaluate(() => [...document.querySelectorAll('#otiles div')].map(d => d.textContent));
  ok(tiles.length === 5 && tiles[1].startsWith('12') && /^\d+score$/.test(tiles[4]) && +tiles[4].replace('score', '') > 2000, 'run card tiles count up to the real numbers: ' + tiles.join(' | '));
  ok((await page.textContent('#obest')).includes('New best score') && (await page.textContent('#obest')).includes('Cozy · Quick') && (await page.textContent('#obest')).includes('9 walkers'), 'run card names the mode, world and kills');
  await S.shot('runcard');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('deadacres_records')).w.cozy === 1), 'the rescue is recorded');
  await page.click('#bnewworld'); await page.waitForFunction(s => window.__dead && window.__dead.ev('SEED') !== s && window.__dead.ev('running'), seedA, { timeout: 60000 });
  ok(await Q('day===1&&!gameOver'), 'New world starts a fresh run on another world');
  await page.waitForTimeout(300); if (await page.isVisible('#tipok')) await page.click('#tipok');
  await page.keyboard.press('Escape'); await page.click('#bquit'); await page.waitForTimeout(200);
  ok((await page.textContent('#recline')).includes('Rescued 1 time'), 'the title shows your record');
  // arena record
  await page.click('#barena'); await page.click('#as_d [data-d="4"]'); await page.click('#as_m [data-m="outskirts"]'); await page.click('#as_go'); await page.waitForTimeout(12500);
  await Q('player.hp=1;hurt(player,50)'); await page.waitForTimeout(1500);
  ok((await page.textContent('#otiles')).includes('#') && (await page.textContent('#obest')).includes('1 of 36'), 'arena run card shows the place and the arena card');
  await S.shot('runcard_arena');
  await page.click('#bovtitle'); await page.click('#barena'); await page.waitForTimeout(200);
  ok((await page.textContent('#as_d [data-d="4"]')).includes('best #'), 'arena setup shows your best for that district');
  ok(S.errors.length === 0, 'no console errors (replay): ' + S.errors.join(' | ')); await S.ctx.close();
});

await browser.close(); srv.close();
console.log(`\n${passed} checks passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.map(f => ' - ' + f).join('\n')); process.exit(1); }
