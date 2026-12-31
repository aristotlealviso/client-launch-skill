// Capture stills and a vertical scroll video of a site for the launch kit.
// usage: node capture.mjs <url> <kit-dir> [--peak "<css selector>"] [--top-screens 2.2] [--still-in "<hero selector>" --still-at 0.75]
// Writes <kit-dir>/work/desk.png, phone.png and <kit-dir>/03-site-scroll-vertical.mp4
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync } from 'node:fs';
const [url, kit, ...rest] = process.argv.slice(2);
if (!url || !kit) { console.error('usage: capture.mjs <url> <kit-dir> [--peak sel] [--top-screens n]'); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const peak = opt('--peak', ''); const topScreens = parseFloat(opt('--top-screens', '2.2'));
const stillAt = parseFloat(opt('--still-at', '0')); const stillIn = opt('--still-in', 'main > section'); // shoot the stills partway through a pinned hero
const work = `${kit}/work`; mkdirSync(`${work}/fa`, { recursive: true }); mkdirSync(`${work}/fb`, { recursive: true });
const toStill = async p => {
  if (!stillAt) return;
  const y = await p.evaluate(([sel, f]) => { const e = document.querySelector(sel); return e ? (e.getBoundingClientRect().top + scrollY) + Math.max(0, e.offsetHeight - innerHeight) * f : 0; }, [stillIn, stillAt]);
  for (let i = 0; i <= 20; i++) { await p.evaluate(v => scrollTo(0, v), y * i / 20); await p.waitForTimeout(40); }
  await p.waitForTimeout(1200);
};
const b = await chromium.launch({ channel: 'chrome' });
const ready = async p => { await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => p.goto(url, { waitUntil: 'load' })); await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await p.waitForTimeout(3500); };
let p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ready(p); await toStill(p); await p.screenshot({ path: `${work}/desk.png` }); await p.close();
p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await ready(p); await toStill(p); await p.screenshot({ path: `${work}/phone.png` }); await p.close();
p = await b.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });
await ready(p);
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const shot = (dir, i) => p.screenshot({ path: `${work}/${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
async function seg(dir, from, to, n, hold = 12) {
  let i = 0;
  for (let h = 0; h < hold; h++) { await p.evaluate(y => scrollTo(0, y), from); await p.waitForTimeout(70); await shot(dir, i++); }
  for (let f = 0; f <= n; f++) { await p.evaluate(y => scrollTo(0, y), from + (to - from) * ease(f / n)); await p.waitForTimeout(55); await shot(dir, i++); }
  for (let h = 0; h < hold * 2; h++) { await p.waitForTimeout(60); await shot(dir, i++); }
  return i;
}
const m = await p.evaluate(sel => { const e = sel ? document.querySelector(sel) : null; return { vh: innerHeight, max: document.documentElement.scrollHeight - innerHeight, pt: e ? e.getBoundingClientRect().top + scrollY : null, ph: e ? e.offsetHeight : 0 }; }, peak);
if (peak && m.pt === null) console.error(`WARNING: --peak "${peak}" matched nothing; making a one-part video.`);
const aEnd = Math.min(m.max, m.vh * topScreens);
const na = await seg('fa', 0, aEnd, 200);
let two = false;
if (m.pt !== null) {
  const from = Math.max(0, m.pt - m.vh * 0.2); const to = Math.min(m.max, Math.max(from + m.vh * 0.8, m.pt + m.ph - m.vh));
  await seg('fb', from, to, 230); two = true;
}
await b.close();
const out = `${kit}/03-site-scroll-vertical.mp4`;
const enc = ['-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', out];
if (two) {
  const off = (na / 30 - 0.4).toFixed(2);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${work}/fa/%04d.jpg`, '-framerate', '30', '-i', `${work}/fb/%04d.jpg`, '-filter_complex', `[0:v]scale=1080:1920,setsar=1[a];[1:v]scale=1080:1920,setsar=1[b];[a][b]xfade=transition=fade:duration=0.4:offset=${off},format=yuv420p[v]`, '-map', '[v]', ...enc]);
} else {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${work}/fa/%04d.jpg`, '-vf', 'scale=1080:1920,setsar=1,format=yuv420p', ...enc]);
}
// three check frames so the agent can look at the video without playing it
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', "select='not(mod(n\\,150))',scale=360:-1,tile=4x1", '-frames:v', '1', `${work}/video-check.jpg`]);
rmSync(`${work}/fa`, { recursive: true, force: true }); rmSync(`${work}/fb`, { recursive: true, force: true });
console.log(JSON.stringify({ video: out, stills: [`${work}/desk.png`, `${work}/phone.png`], check: `${work}/video-check.jpg`, parts: two ? 2 : 1 }));
