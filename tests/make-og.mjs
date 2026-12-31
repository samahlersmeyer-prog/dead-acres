// Dev-only: node make-og.mjs — builds ../og.png (the link preview) from ../title.jpg (key art made with Gemini) plus the title.
import { launch } from './lib.mjs';
import fs from 'node:fs';
const b64 = p => fs.readFileSync(new URL(p, import.meta.url)).toString('base64');
const browser = await launch(); const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>@font-face{font-family:OGF;src:url(data:font/woff2;base64,${b64('./node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2')})}
body{margin:0;width:1200px;height:630px;background:url(data:image/jpeg;base64,${b64('../title.jpg')}) 50% 40%/cover;font-family:OGF,sans-serif;color:#fbecc6}
div{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:0 0 46px 60px;background:linear-gradient(180deg,rgba(10,14,6,0) 40%,rgba(8,10,4,.86))}
b{font-size:128px;line-height:1;letter-spacing:2px;text-shadow:0 6px 0 #6b2d12,0 0 40px rgba(0,0,0,.7)}span{font-size:35px;margin-top:8px;text-shadow:0 2px 0 #3b2210}</style>
<div><b>Dead Acres</b><span>Scavenge by day. Hold the walls by night.</span></div>`);
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
await page.screenshot({ path: new URL('../og.png', import.meta.url).pathname }); await browser.close(); console.log('wrote og.png');
