// Shared helpers: serve ../index.html, route the three.js CDN to the local copy, collect console errors.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const three = fs.readFileSync(path.join(here, 'node_modules/three/build/three.min.js'));
export function serve() {
  const srv = http.createServer((q, s) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : 'text/plain' });
    s.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, () => r({ srv, url: `http://localhost:${srv.address().port}/` })));
}
export async function launch() {
  const exe = process.env.PW_CHROME || (fs.existsSync('/opt/pw-browsers/chromium-1243/chrome-linux64/chrome') ? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' : undefined);
  return chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
}
// opts: viewport, noThree (simulate the CDN failing), reducedMotion
export async function open(browser, base, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1366, height: 768 }, reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference' });
  await ctx.route(/^https?:\/\/(?!localhost)/, r => {
    const u = r.request().url();
    if (/three(\.min)?\.js/.test(u) && !opts.noThree) return r.fulfill({ body: three, contentType: 'application/javascript' });
    return r.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ReadPixels|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const Q = s => page.evaluate(s => window.__dead.ev(s), s);
  const go = async (query = '') => {
    await page.goto(base + '?debug' + query);
    if (opts.noThree) return;
    await page.waitForFunction(() => window.__dead, null, { timeout: 60000 });
    // software rendering is ~6 fps; stub the draw so game logic runs at full speed
    await Q('window.__rr=renderer.render.bind(renderer);window.fast=on=>{renderer.render=on?()=>{}:window.__rr};fast(1)');
  };
  const shot = async name => { await Q('window.fast||(window.__rr=renderer.render.bind(renderer),window.fast=on=>{renderer.render=on?()=>{}:window.__rr});fast(0)'); await page.waitForTimeout(900); fs.mkdirSync(path.join(here, 'shots'), { recursive: true }); await page.screenshot({ path: path.join(here, 'shots', name + '.png') }); await Q('fast(1)'); };
  return { ctx, page, errors, Q, go, shot };
}
