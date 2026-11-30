#!/usr/bin/env node
/**
 * On-Page SEO Audit Crawl — Kiki en Christ
 * Analyse détaillée title, meta, H1, H2, word count, images, links, keywords
 * Génère : onpage-audit.json, onpage-audit.csv, onpage-summary.md
 */

import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PROJECT_ROOT = resolve(__dirname, '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'seo-audit-output');

const SUPPORTED_LANGS = ['fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ar', 'ru', 'zh', 'hi'];
const BASE_URL = 'https://kikienchrist.vercel.app';

// Pages réelles déployées (157 pages)
const REAL_ROUTES = [
  '',           // home
  'livres',     // books listing
  'livres/visage',
  'livres/trinite',
  'livres/combat',
  'livres/salut',
  'partenaires',
  'contact',
  'mentions-legales',
  'confidentialite',
  'cookies',
  'cgv',
  'accessibilite',
];

function buildUrlList() {
  const urls = new Set();
  urls.add(`${BASE_URL}/`);        // root redirect
  urls.add(`${BASE_URL}/fr/`);     // home FR explicite

  for (const lang of SUPPORTED_LANGS) {
    for (const route of REAL_ROUTES) {
      const path = route ? `${route}/` : '';
      urls.add(`${BASE_URL}/${lang}/${path}`);
    }
  }
  return Array.from(urls).sort();
}

// Mots-clés cibles par langue (pour analyse densité)
const TARGET_KEYWORDS = {
  fr: ['livre chrétien', 'prière', 'méditation', 'foi', 'Dieu', 'spiritualité', 'bible', 'évangile'],
  en: ['christian book', 'prayer', 'meditation', 'faith', 'God', 'spirituality', 'bible', 'gospel'],
  es: ['libro cristiano', 'oración', 'meditación', 'fe', 'Dios', 'espiritualidad', 'biblia', 'evangelio'],
  pt: ['livro cristão', 'oração', 'meditação', 'fé', 'Deus', 'espiritualidade', 'bíblia', 'evangelho'],
  de: ['christliches buch', 'gebet', 'meditation', 'glaube', 'gott', 'spiritualität', 'bibel', 'evangelium'],
  it: ['libro cristiano', 'preghiera', 'meditazione', 'fede', 'dio', 'spiritualità', 'bibbia', 'vangelo'],
  nl: ['christelijk boek', 'gebed', 'meditatie', 'geloof', 'god', 'spiritualiteit', 'bijbel', 'evangelie'],
  pl: ['książka chrześcijańska', 'modlitwa', 'medytacja', 'wiara', 'bóg', 'duchowość', 'biblija', 'ewangelia'],
  ar: ['كتاب مسيحي', 'صلاة', 'تأمل', 'إيمان', 'الله', 'روحانية', 'الكتاب المقدس', 'الإنجيل'],
  ru: ['христианская книга', 'молитва', 'медитация', 'вера', 'бог', 'духовность', 'библия', 'евангелие'],
  zh: ['基督教书籍', '祷告', '冥想', '信仰', '神', '灵性', '圣经', '福音'],
  hi: ['मसीही किताब', 'प्रार्थना', 'ध्यान', 'विश्वास', 'परमेश्वर', 'आध्यात्मिकता', 'बाइबल', 'सुसमाचार'],
};

function extractOnPageData(html, url) {
  const dom = new JSDOM(html, { url });
  const doc = dom.window.document;

  const getMeta = (name) => {
    const el = doc.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return el ? el.getAttribute('content') : null;
  };

  const getLink = (rel) => {
    const el = doc.querySelector(`link[rel="${rel}"]`);
    return el ? el.getAttribute('href') : null;
  };

  // Hreflang
  const hreflangs = {};
  doc.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => {
    const hl = el.getAttribute('hreflang');
    const href = el.getAttribute('href');
    if (hl && href) hreflangs[hl] = href;
  });

  // JSON-LD types
  const jsonLdTypes = [];
  doc.querySelectorAll('script[type="application/ld+json"]').forEach(el => {
    try {
      const data = JSON.parse(el.textContent);
      if (data['@graph']) {
        data['@graph'].forEach(node => node['@type'] && jsonLdTypes.push(node['@type']));
      } else if (data['@type']) {
        jsonLdTypes.push(data['@type']);
      }
    } catch {}
  });

  // Title
  const title = doc.title || '';
  const titleLen = title.length;

  // Meta description
  const metaDesc = getMeta('description') || '';
  const metaDescLen = metaDesc.length;

  // H1
  const h1Elements = Array.from(doc.querySelectorAll('h1'));
  const h1Count = h1Elements.length;
  const h1Text = h1Elements.map(h => h.textContent?.trim()).filter(Boolean).join(' | ');

  // H2/H3
  const h2Count = doc.querySelectorAll('h2').length;
  const h3Count = doc.querySelectorAll('h3').length;

  // Canonical
  const canonical = getLink('canonical');

  // Word count (visible text)
  const bodyText = doc.body?.textContent || '';
  const wordCount = bodyText.trim().split(/\s+/).filter(w => w.length > 0).length;

  // Images
  const images = [];
  doc.querySelectorAll('img').forEach(img => {
    images.push({
      src: img.getAttribute('src'),
      alt: img.getAttribute('alt') || '',
      hasAlt: (function() { const alt = img.getAttribute('alt'); return !!alt && alt.trim().length > 0; })(),
      width: img.getAttribute('width'),
      height: img.getAttribute('height'),
      loading: img.getAttribute('loading'),
    });
  });

  // Internal/External links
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

  // Lang detection
  const lang = doc.documentElement.getAttribute('lang') || '';
  const dir = doc.documentElement.getAttribute('dir') || 'ltr';

  // Viewport, charset
  const hasViewport = !!doc.querySelector('meta[name="viewport"]');
  const hasCharset = !!doc.querySelector('meta[charset]');

  // Open Graph
  const ogTitle = getMeta('og:title');
  const ogDesc = getMeta('og:description');
  const ogImage = getMeta('og:image');
  const ogType = getMeta('og:type');

  // Twitter
  const twitterCard = getMeta('twitter:card');
  const twitterTitle = getMeta('twitter:title');
  const twitterDesc = getMeta('twitter:description');

  // Keyword density (simple)
  const langCode = url.match(/\/([a-z]{2})\//)?.[1] || 'fr';
  const targetKw = TARGET_KEYWORDS[langCode] || TARGET_KEYWORDS.fr;
  const fullText = bodyText.toLowerCase();
  const keywordDensity = {};
  for (const kw of targetKw) {
    const count = (fullText.match(new RegExp(kw.toLowerCase(), 'g')) || []).length;
    keywordDensity[kw] = count;
  }

  // Structured data presence
  const hasSchemaOrg = jsonLdTypes.length > 0;
  const hasBookSchema = jsonLdTypes.some(t => t === 'Book' || t === 'Product');
  const hasBreadcrumb = jsonLdTypes.some(t => t === 'BreadcrumbList');
  const hasFAQ = jsonLdTypes.some(t => t === 'FAQPage');
  const hasWebSite = jsonLdTypes.some(t => t === 'WebSite');
  const hasOrganization = jsonLdTypes.some(t => t === 'Organization');

  return {
    url,
    httpStatus: 200, // sera mis à jour après fetch
    title,
    titleLen,
    metaDesc,
    metaDescLen,
    h1Count,
    h1Text,
    h2Count,
    h3Count,
    canonical,
    hreflangCount: Object.keys(hreflangs).length,
    xDefault: hreflangs['x-default'] || null,
    lang,
    dir,
    wordCount,
    imagesTotal: images.length,
    imagesWithoutAlt: images.filter(i => !i.hasAlt).length,
    internalLinksCount: internalLinks.length,
    externalLinksCount: externalLinks.length,
    ogTitle,
    ogDesc,
    ogImage,
    ogType,
    twitterCard,
    jsonLdTypes: jsonLdTypes.join('; '),
    hasSchemaOrg,
    hasBookSchema,
    hasBreadcrumb,
    hasFAQ,
    hasWebSite,
    hasOrganization,
    keywordDensity: JSON.stringify(keywordDensity),
    topKeywords: Object.entries(keywordDensity).filter(([,v]) => v > 0).map(([k]) => k).join(', '),
    hasViewport,
    hasCharset,
  };
}

async function crawl() {
  console.log('🔍 On-Page SEO Audit Crawl — Kiki en Christ');
  console.log('============================================\n');

  const urls = buildUrlList();
  console.log(`📋 ${urls.length} URLs à analyser\n`);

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

      const data = extractOnPageData(html, url);
      data.httpStatus = status;
      data.contentType = headers['content-type'] || null;

      results.push(data);

      if (i % 15 === 14) await new Promise(r => setTimeout(r, 500));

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
  const jsonPath = join(OUTPUT_DIR, 'onpage-audit.json');
  writeFileSync(jsonPath, JSON.stringify({ crawledAt: new Date().toISOString(), baseUrl: BASE_URL, results, errors }, null, 2));
  console.log(`\n✅ JSON sauvegardé: ${jsonPath}`);

  // CSV
  const csvHeaders = [
    'url', 'httpStatus', 'title', 'titleLen', 'metaDesc', 'metaDescLen',
    'h1Count', 'h1Text', 'h2Count', 'h3Count', 'canonical',
    'hreflangCount', 'xDefault', 'lang', 'dir', 'wordCount',
    'imagesTotal', 'imagesWithoutAlt', 'internalLinksCount', 'externalLinksCount',
    'ogTitle', 'ogDesc', 'ogImage', 'ogType', 'twitterCard',
    'jsonLdTypes', 'hasSchemaOrg', 'hasBookSchema', 'hasBreadcrumb', 'hasFAQ', 'hasWebSite', 'hasOrganization',
    'topKeywords', 'keywordDensity', 'hasViewport', 'hasCharset', 'error'
  ];

  const csvRows = results.map(r => [
    r.url,
    r.httpStatus,
    r.title?.replace(/"/g, '""') || '',
    r.titleLen || 0,
    r.metaDesc?.replace(/"/g, '""') || '',
    r.metaDescLen || 0,
    r.h1Count || 0,
    r.h1Text?.replace(/"/g, '""') || '',
    r.h2Count || 0,
    r.h3Count || 0,
    r.canonical || '',
    r.hreflangCount || 0,
    r.xDefault || '',
    r.lang || '',
    r.dir || '',
    r.wordCount || 0,
    r.imagesTotal || 0,
    r.imagesWithoutAlt || 0,
    r.internalLinksCount || 0,
    r.externalLinksCount || 0,
    r.ogTitle?.replace(/"/g, '""') || '',
    r.ogDesc?.replace(/"/g, '""') || '',
    r.ogImage || '',
    r.ogType || '',
    r.twitterCard || '',
    r.jsonLdTypes || '',
    r.hasSchemaOrg ? 'yes' : 'no',
    r.hasBookSchema ? 'yes' : 'no',
    r.hasBreadcrumb ? 'yes' : 'no',
    r.hasFAQ ? 'yes' : 'no',
    r.hasWebSite ? 'yes' : 'no',
    r.hasOrganization ? 'yes' : 'no',
    r.topKeywords || '',
    r.keywordDensity || '',
    r.hasViewport ? 'yes' : 'no',
    r.hasCharset ? 'yes' : 'no',
    r.error?.replace(/"/g, '""') || ''
  ].map(v => `"${v}"`).join(','));

  const csvPath = join(OUTPUT_DIR, 'onpage-audit.csv');
  writeFileSync(csvPath, [csvHeaders.join(','), ...csvRows].join('\n'));
  console.log(`✅ CSV sauvegardé: ${csvPath}`);

  // Summary Markdown
  const total = results.length;
  const ok = results.filter(r => r.httpStatus === 200 && !r.error).length;
  const failed = results.filter(r => r.httpStatus !== 200 || r.error).length;

  const issues = {
    missingTitle: results.filter(r => !r.title).length,
    titleTooLong: results.filter(r => r.titleLen > 60).length,
    titleTooShort: results.filter(r => r.titleLen > 0 && r.titleLen < 30).length,
    missingDesc: results.filter(r => !r.metaDesc).length,
    descTooLong: results.filter(r => r.metaDescLen > 155).length,
    descTooShort: results.filter(r => r.metaDescLen > 0 && r.metaDescLen < 70).length,
    missingH1: results.filter(r => r.h1Count === 0).length,
    multipleH1: results.filter(r => r.h1Count > 1).length,
    lowWordCount: results.filter(r => r.wordCount < 300).length,
    imagesNoAlt: results.filter(r => r.imagesWithoutAlt > 0).length,
    missingCanonical: results.filter(r => !r.canonical).length,
    missingHreflang: results.filter(r => r.hreflangCount === 0).length,
    noSchemaOrg: results.filter(r => !r.hasSchemaOrg).length,
    noBookSchema: results.filter(r => !r.hasBookSchema && r.url.includes('/livres/')).length,
    noBreadcrumb: results.filter(r => !r.hasBreadcrumb && r.url !== BASE_URL + '/').length,
  };

  const langStats = SUPPORTED_LANGS.map(lang => {
    const langResults = results.filter(r => r.url.includes(`/${lang}/`));
    const langOk = langResults.filter(r => r.httpStatus === 200).length;
    const avgWords = langResults.reduce((a, b) => a + (b.wordCount || 0), 0) / langResults.length;
    const avgTitleLen = langResults.reduce((a, b) => a + (b.titleLen || 0), 0) / langResults.length;
    const avgDescLen = langResults.reduce((a, b) => a + (b.metaDescLen || 0), 0) / langResults.length;
    return `- **${lang.toUpperCase()}**: ${langResults.length} pages, ${langOk} OK, ~${Math.round(avgWords)} mots, title ${Math.round(avgTitleLen)} car, desc ${Math.round(avgDescLen)} car`;
  }).join('\n');

  const topIssues = Object.entries(issues)
    .filter(([,v]) => v > 0)
    .sort(([,a], [,b]) => b - a)
    .map(([k,v]) => `- **${k}**: ${v} pages`)
    .join('\n');

  const summary = `# On-Page SEO Audit Summary — Kiki en Christ
**Date:** ${new Date().toISOString()}
**Base URL:** ${BASE_URL}
**Total URLs:** ${total}
**OK (200):** ${ok}
**Erreurs:** ${failed}

## 🔴 Problèmes détectés (par priorité)
${topIssues || 'Aucun problème majeur détecté ✅'}

## 📊 Stats par langue
${langStats}

## ❌ Erreurs de crawl
${errors.length > 0 ? errors.map(e => `- ${e.url}: ${e.error}`).join('\n') : 'Aucune'}

## 📋 Détail par type de page
- **Home (12)**: ${results.filter(r => r.url.match(/\/[a-z]{2}\/$/)).length} pages
- **Books listing (12)**: ${results.filter(r => r.url.includes('/livres/') && !r.url.match(/\/livres\/(visage|trinite|combat|salut)\//)).length} pages
- **Livres individuels (48)**: ${results.filter(r => r.url.match(/\/livres\/(visage|trinite|combat|salut)\//)).length} pages
- **Partenaires (12)**: ${results.filter(r => r.url.includes('/partenaires/')).length} pages
- **Contact (12)**: ${results.filter(r => r.url.includes('/contact/')).length} pages
- **Légales (60)**: ${results.filter(r => r.url.match(/\/(mentions-legales|confidentialite|cookies|cgv|accessibilite)\//)).length} pages

---
*Généré par scripts/onpage-audit-crawl.mjs*
`;

  const mdPath = join(OUTPUT_DIR, 'onpage-summary.md');
  writeFileSync(mdPath, summary);
  console.log(`✅ Summary MD sauvegardé: ${mdPath}`);

  console.log('\n🎉 ON-PAGE AUDIT TERMINÉ');
  console.log(`   Total: ${total} | OK: ${ok} | Erreurs: ${failed}`);
  console.log(`   Rapports dans: ${OUTPUT_DIR}`);
}

crawl().catch(console.error);