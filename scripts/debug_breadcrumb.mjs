#!/usr/bin/env node
import { chromium } from 'playwright';

const url = 'https://kikienchrist.vercel.app/fr/livres/visage/';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.goto(url, { waitUntil: 'networkidle' });

const jsonLd = await page.evaluate(() => {
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  return Array.from(scripts).map(s => s.textContent);
});

for (const script of jsonLd) {
  try {
    const parsed = JSON.parse(script);
    if (parsed['@graph']) {
      for (const node of parsed['@graph']) {
        if (node['@type'] === 'BreadcrumbList' || (Array.isArray(node['@type']) && node['@type'].includes('BreadcrumbList'))) {
          console.log('=== BreadcrumbList trouvé ===');
          console.log(JSON.stringify(node, null, 2));
        }
      }
    } else if (parsed['@type'] === 'BreadcrumbList') {
      console.log('=== BreadcrumbList (root) ===');
      console.log(JSON.stringify(parsed, null, 2));
    }
  } catch {}
}

await browser.close();