// Dev-only: node seeds.mjs [count]  — checks that random worlds are winnable:
// each has a police station, hardware store and clinic whose doors can be walked to from camp.
import { serve, launch, open } from './lib.mjs';
const N = +process.argv[2] || 200;
const { srv, url } = await serve(); const browser = await launch();
const S = await open(browser, url); const { page, Q } = S;
const check = `(()=>{const cp=campC(),s=idx(cellOf(cp.x)+2,cellOf(cp.z)+2),seen=new Uint8Array(G*G),q=[s];seen[s]=1;
 for(let i=0;i<q.length;i++){const c=q[i],x=c%G,z=(c-x)/G;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(!inG(nx,nz))continue;const n=idx(nx,nz);if(seen[n]||(block[n]&&!sAt[n]))continue;seen[n]=1;q.push(n)}}
 const out={};for(const t of['police','hardware','clinic']){const bs=buildings.filter(b=>b.type===t);out[t]={n:bs.length,reach:bs.filter(b=>seen[idx(cellOf(b.door.x),cellOf(b.door.z))]).length,near:Math.round(Math.min(...bs.map(b=>Math.hypot(b.door.x-cp.x,b.door.z-cp.z))))}}
 out.houses=buildings.filter(b=>b.search&&Math.hypot(b.door.x-cp.x,b.door.z-cp.z)<ZONES[0]).length;out.trees=nodes.filter(n=>n.t==='tree'&&Math.hypot(n.x-cp.x,n.z-cp.z)<40).length;return JSON.stringify(out)})()`;
let bad = 0; const dist = [];
for (let i = 0; i < N; i++) {
  const day = new Date(Date.now() + (i >> 2) * 864e5), daily = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate();
  const seed = i === 0 ? 20261217 : i % 4 === 1 ? daily : 1000 + ((i * 7919) % 9000);
  await S.go('&seed=' + seed);
  const r = JSON.parse(await Q(check));
  const fail = ['police', 'hardware', 'clinic'].filter(t => !r[t].reach);
  if (fail.length || r.houses < 3 || r.trees < 4) { bad++; console.log('BAD seed', seed, JSON.stringify(r)); }
  dist.push(Math.max(r.police.near, r.hardware.near, r.clinic.near));
  if (i % 40 === 0) { await page.click('#bnew'); await page.click('#newgo'); await page.waitForTimeout(700); if (!(await Q('running'))) { bad++; console.log('BAD seed (no start)', seed); } }
}
dist.sort((a, b) => a - b);
console.log(`${N} worlds checked, ${bad} bad. Farthest radio-part building from camp: min ${dist[0]}, median ${dist[N >> 1]}, max ${dist[N - 1]}. Console errors: ${S.errors.length}`, S.errors.slice(0, 3));
await browser.close(); srv.close(); process.exit(bad || S.errors.length ? 1 : 0);
