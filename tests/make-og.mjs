// Dev-only: node make-og.mjs — renders ../og.png (the link preview image) from the game's own title-screen world.
import { serve, launch, open } from './lib.mjs';
import fs from 'node:fs';
const font = fs.readFileSync(new URL('./node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2', import.meta.url)).toString('base64');
const { srv, url } = await serve(); const browser = await launch();
const S = await open(browser, url, { viewport: { width: 1200, height: 630 } }); await S.go('&seed=20261217');
await S.page.addStyleTag({ content: `@font-face{font-family:OGF;src:url(data:font/woff2;base64,${font})}
#start{display:none!important}
#og{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:0 0 54px 64px;background:linear-gradient(180deg,rgba(10,20,8,0) 35%,rgba(10,16,6,.82));font-family:OGF,sans-serif;color:#fbecc6}
#og b{font-size:132px;line-height:1;letter-spacing:2px;text-shadow:0 6px 0 #6b2d12,0 0 40px rgba(0,0,0,.6)}#og span{font-size:36px;margin-top:10px;text-shadow:0 2px 0 #3b2210}` });
await S.page.evaluate(() => { const d = document.createElement('div'); d.id = 'og'; d.innerHTML = '<b>Dead Acres</b><span>Scavenge by day. Hold the walls by night.</span>'; document.body.appendChild(d); });
await S.Q('SET.gfx="high";applyGfx(false);dayT=.5;camDist=30;fast(0)'); await S.page.waitForTimeout(2500);
await S.page.screenshot({ path: new URL('../og.png', import.meta.url).pathname });
await browser.close(); srv.close(); console.log('wrote og.png');
