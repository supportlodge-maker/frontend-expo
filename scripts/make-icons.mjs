/** Draws the app icons from the SRR emblem. Run it again after changing the emblem: node scripts/make-icons.mjs (needs Playwright). */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const APPS = { guest: ['#1B2A6B', false], partner: ['#1B2A6B', true], admin: ['#1A1D2E', true] };

const emblem = (ribbon) => `
<circle cx="54" cy="54" r="30" fill="none" stroke="#D4A72C" stroke-width="2.5"/><circle cx="54" cy="54" r="26.5" fill="none" stroke="#F57C00"/>
<g transform="translate(15.12 15.12) scale(.72)">
<path fill="#D4A72C" d="M52,40 L56,40 L56,86 L52,86 Z M54,20 L58.5,31 L56,33 L56,41 L52,41 L52,33 L49.5,31 Z M52,47 C43,47 38.5,40 38.5,31 L37,23 L43.5,30 C43.5,37 46.5,42 52,42 Z M56,47 C65,47 69.5,40 69.5,31 L71,23 L64.5,30 C64.5,37 61.5,42 56,42 Z"/>
<path fill="#F57C00" d="M46,56 L62,56 L55.5,62.5 L62,69 L46,69 L52.5,62.5 Z"/><path fill="#F6F7FB" d="M76,27 A11,11 0 0,1 76,49 A14,14 0 0,0 76,27 Z"/></g>
${ribbon ? '<path fill="#F57C00" d="M31,74 L77,74 L73,83 L35,83 Z"/>' : ''}`;

const browser = await chromium.launch();
for (const [app, [background, ribbon]] of Object.entries(APPS)) {
  mkdirSync(`assets/${app}`, { recursive: true });
  for (const [name, size, view, fill] of [['icon', 1024, '14 14 80 80', background], ['adaptive', 1024, '0 0 108 108', null], ['splash', 512, '20 20 68 68', null]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const disc = name === 'splash' ? `<circle cx="54" cy="54" r="33" fill="${background}"/>` : '';
    await page.setContent(`<body style="margin:0;${fill ? `background:${fill}` : ''}"><svg width="${size}" height="${size}" viewBox="${view}" style="display:block">${disc}${emblem(ribbon)}</svg>`);
    await page.screenshot({ path: `assets/${app}/${name}.png`, omitBackground: !fill });
    await page.close();
  }
}
await browser.close();
