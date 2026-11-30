#!/usr/bin/env node
/**
 * SEO Audit Crawl — Kiki en Christ
 * Crawl complet des 157 pages (11 langues × 13 pages + 48 pages livres)
 * Génère : audit-report.json, audit-report.csv, audit-summary.md
 */

import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PROJECT_ROOT = resolve(__dirname, '..');
const DIST_DIR = join(PROJECT_ROOT, 'dist');
const OUTPUT_DIR = join(PROJECT_ROOT, 'seo-audit-output');

const SUPPORTED_LANGS = ['fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ar', 'ru', 'zh', 'hi'];
const BASE_URL = 'https://kikienchrist.vercel.app';

// Pages statiques par langue (13 pages × 12 langues = 156 + 1 home FR = 157)
const STATIC_ROUTES_PER_LANG = [
  '',           // home
  'livres',     // books listing
  'partenaires',
  'contact',
  'mentions-legales',
  'confidentialite',
  'cookies',
  'cgv',
  'accessibilite',
  'newsletter',
  'faq',
  'apropos',    // si existe
  'recherche',  // si existe
];

// Livre IDs (4 livres × 12 langues = 48 pages)
const BOOK_IDS = ['visage', 'trinite', 'combat', 'salut'];

function buildUrlList() {
  const urls = new Set();

  // Home FR (racine redirige vers /fr/ mais on teste les deux)
  urls.add(`${BASE_URL}/`);
  urls.add(`${BASE_URL}/fr/`);

  // Pages statiques par langue
  for (const lang of SUPPORTED_LANGS) {
    for (const route of STATIC_ROUTES_PER_LANG) {
      const path = route ? `${route}/` : '';
      urls.add(`${BASE_URL}/${lang}/${path}`);
    }
    // Pages livres
    for (const bookId of BOOK_IDS) {
      urls.add(`${BASE_URL}/${lang}/livres/${bookId}/`);
    }
  }

  return Array.from(urls).sort();
}

function extractSEOData(html, url) {
  const dom = new JSDOM(html, { url });
  const doc = dom.window.document;

  const getMeta = (name, attr = 'content') => {
    const el = doc.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return el ? el.getAttribute(attr) : null;
  };

  const getLink = (rel) => {
    const el = doc.querySelector(`link[rel="${rel}"]`);
    return el ? el.getAttribute('href') : null;
  };

  const hreflangs = {};
  doc.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => {
    const hreflang = el.getAttribute('hreflang');
    const href = el.getAttribute('href');
    if (hreflang && href) hreflangs[hreflang] = href;
  });

  // JSON-LD extraction
  const jsonLd = [];
  doc.querySelectorAll('script[type="application/ld+json"]').forEach(el => {
    try {
      jsonLd.push(JSON.parse(el.textContent));
    } catch (e) {
      jsonLd.push({ error: 'parse_failed', raw: el.textContent.slice(0, 200) });
    }
  });

  // Images
  const images = [];
  doc.querySelectorAll('img').forEach(img => {
    images.push({
      src: img.getAttribute('src'),
      alt: img.getAttribute('alt') || '',
      width: img.getAttribute('width'),
      height: img.getAttribute('height'),
      loading: img.getAttribute('loading'),
      srcset: img.getAttribute('srcset'),
    });
  });

  // Liens internes / externes
  const internalLinks = [];
  const externalLinks = [];
  doc.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    const text = a.textContent.trim().slice(0, 100);
    if (href.startsWith('/') || href.startsWith(BASE_URL)) {
      internalLinks.push({ href, text });
    } else if (href.startsWith('http')) {
      externalLinks.push({ href, text });
    }
  });

  // Word count (texte visible)
  const bodyText = doc.body?.textContent || '';
  const wordCount = bodyText.trim().split(/\s+/).filter(w => w.length > 0).length;

  return {
    url,
    title: doc.title || null,
    metaDescription: getMeta('description'),
    metaRobots: getMeta('robots'),
    h1: doc.querySelector('h1')?.textContent?.trim() || null,
    h2Count: doc.querySelectorAll('h2').length,
    h3Count: doc.querySelectorAll('h3').length,
    canonical: getLink('canonical'),
    hreflangs,
    xDefault: hreflangs['x-default'] || null,
    ogTitle: getMeta('og:title'),
    ogDescription: getMeta('og:description'),
    ogImage: getMeta('og:image'),
    ogType: getMeta('og:type'),
    twitterCard: getMeta('twitter:card'),
    twitterTitle: getMeta('twitter:title'),
    twitterDescription: getMeta('twitter:description'),
    twitterImage: getMeta('twitter:image'),
    jsonLdCount: jsonLd.length,
    jsonLdTypes: jsonLd.map(j => j['@type'] || (j['@graph']?.[0]?.['@type'])).filter(Boolean),
    images: images.length,
    imagesWithoutAlt: images.filter(i => !i.alt || i.alt.trim() === '').length,
    internalLinks: internalLinks.length,
    externalLinks: externalLinks.length,
    wordCount,
    lang: doc.documentElement.getAttribute('lang') || null,
    dir: doc.documentElement.getAttribute('dir') || 'ltr',
    hasViewport: !!doc.querySelector('meta[name="viewport"]'),
    hasCharset: !!doc.querySelector('meta[charset]'),
  };
}

async function runLighthouse(url) {
  // Lighthouse programmatique (optionnel, plus lent)
  // Pour l'instant on skip pour vitesse, on fera un pass séparé
  return { skipped: true };
}

async function crawl() {
  console.log('🚀 SEO Audit Crawl — Kiki en Christ');
  console.log('=====================================\n');

  const urls = buildUrlList();
  console.log(`📋 ${urls.length} URLs à crawler\n`);

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (compatible; KikiEnChristSEOBot/1.0; +https://kikienchrist.vercel.app/)',
    viewport: { width: 1280, height: 720 },
  });

  const results = [];
  const errors = [];

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    const page = await context.newPage();

    try {
      console.log(`[${i + 1}/${urls.length}] ${url}`);
      const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

      const status = response?.status() || 0;
      const html = await page.content();
      const headers = response?.headers() || {};

      const seoData = extractSEOData(html, url);
      seoData.httpStatus = status;
      seoData.contentType = headers['content-type'] || null;
      seoData.cacheControl = headers['cache-control'] || null;
      seoData.contentLength = headers['content-length'] || null;

      // Lighthouse rapide (optionnel)
      // seoData.lighthouse = await runLighthouse(url);

      results.push(seoData);

      // Pause courte pour ne pas surcharger
      if (i % 10 === 9) await new Promise(r => setTimeout(r, 500));

    } catch (err) {
      console.error(`  ❌ ERREUR: ${err.message}`);
      errors.push({ url, error: err.message });
      results.push({ url, error: err.message, httpStatus: 0 });
    } finally {
      await page.close();
    }
  }

  await browser.close();

  // Sauvegarde JSON
  const jsonPath = join(OUTPUT_DIR, 'audit-report.json');
  writeFileSync(jsonPath, JSON.stringify({ crawledAt: new Date().toISOString(), baseUrl: BASE_URL, results, errors }, null, 2));
  console.log(`\n✅ JSON sauvegardé: ${jsonPath}`);

  // CSV
  const csvHeaders = [
    'url', 'httpStatus', 'title', 'metaDescription', 'h1', 'canonical',
    'lang', 'dir', 'wordCount', 'images', 'imagesWithoutAlt',
    'internalLinks', 'externalLinks', 'jsonLdCount', 'jsonLdTypes',
    'ogTitle', 'ogDescription', 'ogImage', 'twitterCard',
    'h2Count', 'h3Count', 'hasViewport', 'hasCharset',
    'hreflangCount', 'xDefault', 'error'
  ];

  const csvRows = results.map(r => [
    r.url,
    r.httpStatus,
    r.title?.replace(/"/g, '""') || '',
    r.metaDescription?.replace(/"/g, '""') || '',
    r.h1?.replace(/"/g, '""') || '',
    r.canonical || '',
    r.lang || '',
    r.dir || '',
    r.wordCount || 0,
    r.images || 0,
    r.imagesWithoutAlt || 0,
    r.internalLinks || 0,
    r.externalLinks || 0,
    r.jsonLdCount || 0,
    (r.jsonLdTypes || []).join('; '),
    r.ogTitle?.replace(/"/g, '""') || '',
    r.ogDescription?.replace(/"/g, '""') || '',
    r.ogImage || '',
    r.twitterCard || '',
    r.h2Count || 0,
    r.h3Count || 0,
    r.hasViewport ? 'yes' : 'no',
    r.hasCharset ? 'yes' : 'no',
    Object.keys(r.hreflangs || {}).length,
    r.xDefault || '',
    r.error?.replace(/"/g, '""') || ''
  ].map(v => `"${v}"`).join(','));

  const csvPath = join(OUTPUT_DIR, 'audit-report.csv');
  writeFileSync(csvPath, [csvHeaders.join(','), ...csvRows].join('\n'));
  console.log(`✅ CSV sauvegardé: ${csvPath}`);

  // Summary Markdown
  const total = results.length;
  const ok = results.filter(r => r.httpStatus === 200 && !r.error).length;
  const failed = results.filter(r => r.httpStatus !== 200 || r.error).length;
  const missingTitle = results.filter(r => !r.title).length;
  const missingDesc = results.filter(r => !r.metaDescription).length;
  const missingH1 = results.filter(r => !r.h1).length;
  const missingCanonical = results.filter(r => !r.canonical).length;
  const missingHreflang = results.filter(r => !r.hreflangs || Object.keys(r.hreflangs).length === 0).length;
  const noJsonLd = results.filter(r => !r.jsonLdCount || r.jsonLdCount === 0).length;
  const imagesNoAlt = results.filter(r => r.imagesWithoutAlt > 0).length;
  const lowWordCount = results.filter(r => r.wordCount < 300).length;

  const summary = `# SEO Audit Summary — Kiki en Christ
**Date:** ${new Date().toISOString()}
**Base URL:** ${BASE_URL}
**Total URLs:** ${total}
**OK (200):** ${ok}
**Erreurs:** ${failed}

## 🔴 Critiques (Bloquants)
- **Pages sans Title:** ${missingTitle}
- **Pages sans Meta Description:** ${missingDesc}
- **Pages sans H1:** ${missingH1}
- **Pages sans Canonical:** ${missingCanonical}
- **Pages sans Hreflang:** ${missingHreflang}
- **Pages sans JSON-LD:** ${noJsonLd}
- **Images sans ALT:** ${imagesNoAlt} pages concernées
- **Contenu mince (<300 mots):** ${lowWordCount} pages

## 📊 Détails par langue
${SUPPORTED_LANGS.map(lang => {
  const langResults = results.filter(r => r.url.includes(`/${lang}/`));
  const langOk = langResults.filter(r => r.httpStatus === 200).length;
  const langFail = langResults.length - langOk;
  const avgWords = langResults.reduce((a, b) => a + (b.wordCount || 0), 0) / langResults.length;
  return `- **${lang.toUpperCase()}**: ${langResults.length} pages, ${langOk} OK, ${langFail} erreurs, ~${Math.round(avgWords)} mots/page`;
}).join('\n')}

## ❌ Erreurs de crawl
${errors.length > 0 ? errors.map(e => `- ${e.url}: ${e.error}`).join('\n') : 'Aucune'}

---
*Généré par scripts/seo-audit-crawl.mjs*
`;

  const mdPath = join(OUTPUT_DIR, 'audit-summary.md');
  writeFileSync(mdPath, summary);
  console.log(`✅ Summary MD sauvegardé: ${mdPath}`);

  console.log('\n🎉 CRAWL TERMINÉ');
  console.log(`   Total: ${total} | OK: ${ok} | Erreurs: ${failed}`);
  console.log(`   Rapports dans: ${OUTPUT_DIR}`);
}

crawl().catch(console.error);