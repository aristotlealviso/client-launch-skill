// Render the two share graphics and the START-HERE PDF from kit.json.
// usage: node render.mjs <kit-dir>      (needs <kit-dir>/kit.json and <kit-dir>/work/desk.png + phone.png)
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const kit = resolve(process.argv[2] || '');
const here = dirname(fileURLToPath(import.meta.url));
if (!existsSync(`${kit}/kit.json`)) { console.error('No kit.json in ' + kit); process.exit(1); }
const k = JSON.parse(readFileSync(`${kit}/kit.json`, 'utf8'));
const bad = [];
for (const f of ['client_name', 'credit', 'captions', 'who_did_it']) if (!k[f]) bad.push(f);
const all = JSON.stringify(k);
if (/—/.test(all)) bad.push('em dash found (use a period or comma)');
if (/\$\s?\d/.test(all)) bad.push('a dollar amount found (no prices in a kit)');
if (bad.length) { console.error('kit.json problems: ' + bad.join('; ')); process.exit(1); }
for (const f of ['desk.png', 'phone.png']) if (!existsSync(`${kit}/work/${f}`)) { console.error(`Missing work/${f}. Run capture.mjs first.`); process.exit(1); }
const live = !!k.live;
const domain = k.domain || '[YOUR SITE]';
const fill = s => String(s).replaceAll('{domain}', domain).replaceAll('{client}', k.client_name);
const esc = s => fill(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const b = await chromium.launch({ channel: 'chrome' });
const card = 'file://' + resolve(here, '../templates/card.html') + '?k=' + encodeURIComponent(encodeURIComponent(JSON.stringify(k))) + '&w=' + encodeURIComponent('file://' + kit + '/work');
for (const [v, h, name] of [['square', 1080, '01-share-square-1080.png'], ['story', 1920, '02-share-story-1080x1920.png']]) {
  const p = await b.newPage({ viewport: { width: 1080, height: h } });
  await p.goto(card + '&v=' + v, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  await p.screenshot({ path: `${kit}/${name}` }); await p.close();
}
const tags = (k.credit.tags || []).map(t => `<li>Tag on ${esc(t.platform)}: <b>${esc(t.name)}</b> (${esc(t.url)})</li>`).join('');
const extras = (k.extra_files || []).map(f => `<li><b>${esc(f.name)}</b>: ${esc(f.what)}</li>`).join('');
const cap = (t, body) => body ? `<h3>${t}</h3><div class="cap">${esc(body)}</div>` : '';
const hold = live ? `<p><b>The site is live at ${esc(domain)}. Post whenever you're ready.</b></p>` : `<p><b>Please wait to post until ${esc(k.credit.first_name || 'your builder')} tells you the site is live${k.domain ? ' at ' + esc(domain) : ''}.</b></p>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{font:15px/1.5 -apple-system,Helvetica,Arial,sans-serif;color:#111;margin:0}
h1{font-size:26px;margin:0 0 4px}h2{font-size:17px;margin:24px 0 8px;border-top:2px solid #111;padding-top:12px}
h3{font-size:13px;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.06em;color:#333}
.cap{background:#f3f1ec;border-radius:10px;padding:12px 14px;white-space:pre-line}li{margin:4px 0}.s{color:#555}</style>
<h1>Your launch kit</h1><p class="s">${esc(k.client_name)}${k.domain ? ' · ' + esc(domain) : ''}</p>${hold}
<h2>What's in the folder</h2><ul>
<li><b>01 share square</b>: for a feed post (Instagram, Facebook, X, LinkedIn)</li>
<li><b>02 share story</b>: for a Story or a Reel cover</li>
<li><b>03 site scroll video</b>: a short vertical video of the site, no sound. Add your own track.</li>
<li><b>04 and 05</b>: ${esc(k.credit.first_name || 'your builder')}'s headshot and the ${esc(k.credit.line2)} logo, if you want to show who built it</li>${extras}</ul>
<h2>How to credit</h2><ul><li>Name: <b>${esc(k.credit.full)}</b></li><li>Link: <b>${esc(k.credit.url)}</b></li>${tags}</ul>
<p>If someone asks who did your site: "${esc(k.who_did_it)}"</p>
<h2>Captions you can copy</h2><p class="s">Use any of these as written, or say it your way.</p>
${cap('Short', k.captions.short)}${cap('Medium', k.captions.medium)}
${k.captions.own_words ? '<h3>In your own words</h3><ol>' + k.captions.own_words.map(x => `<li>${esc(x)}</li>`).join('') + '</ol>' : ''}
${cap('Story text (over the video)', k.captions.story)}`;
writeFileSync(`${kit}/work/start.html`, html);
const p = await b.newPage(); await p.goto('file://' + kit + '/work/start.html');
await p.pdf({ path: `${kit}/00-START-HERE.pdf`, format: 'Letter', margin: { top: '0.7in', bottom: '0.7in', left: '0.75in', right: '0.75in' } });
await b.close();
console.log('Wrote 00-START-HERE.pdf, 01-share-square-1080.png, 02-share-story-1080x1920.png in ' + kit + (live ? '' : '  (HOLD version: site not marked live)'));
