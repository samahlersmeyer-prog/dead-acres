// Dev-only smoke test: node smoke.mjs  (run `npm i` in this folder first)
import { serve, launch, open } from './lib.mjs';
const { srv, url } = await serve();
const browser = await launch();
const fails = [];
let passed = 0;
const ok = (cond, what) => { if (cond) passed++; else { fails.push(what); console.log('  FAIL', what); } };
const sec = async (name, fn) => { console.log('·', name); const t = Date.now(); try { await fn(); } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); console.log('  FAIL', e.message.split('\n')[0]); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)}s`); };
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
  await Q('day=4;dayT=.7;spawnHorde("roll")'); await page.waitForTimeout(2500);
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

await browser.close(); srv.close();
console.log(`\n${passed} checks passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.map(f => ' - ' + f).join('\n')); process.exit(1); }
