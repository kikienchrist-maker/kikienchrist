#!/usr/bin/env node
/**
 * Google Search Console Audit — Vérification ressources techniques
 * Sitemap, robots.txt, security.txt, indexabilité
 */

import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PROJECT_ROOT = resolve(__dirname, '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'seo-audit-output');

const BASE_URL = 'https://kikienchrist.vercel.app';

const RESOURCES = [
  { name: 'Sitemap', url: `${BASE_URL}/sitemap.xml`, type: 'xml' },
  { name: 'Robots.txt', url: `${BASE_URL}/robots.txt`, type: 'txt' },
  { name: 'Security.txt', url: `${BASE_URL}/.well-known/security.txt`, type: 'txt' },
  { name: 'Manifest PWA', url: `${BASE_URL}/site.webmanifest`, type: 'json' },
  { name: 'OG Image Default', url: `${BASE_URL}/og/default.png`, type: 'image' },
  { name: 'Favicon', url: `${BASE_URL}/favicon.png`, type: 'image' },
];

async function checkResource(page, resource) {
  console.log(`\n🔍 ${resource.name}: ${resource.url}`);
  try {
    const response = await page.goto(resource.url, { waitUntil: 'load', timeout: 30000 });
    const status = response?.status();
    const headers = response?.headers() || {};
    const contentType = headers['content-type'] || 'unknown';
    const cacheControl = headers['cache-control'] || 'none';

    let content = '';
    if (resource.type === 'xml' || resource.type === 'txt' || resource.type === 'json') {
      content = await response?.text() || '';
    }

    console.log(`  Status: ${status} ${status === 200 ? '✅' : '❌'}`);
    console.log(`  Content-Type: ${contentType}`);
    console.log(`  Cache-Control: ${cacheControl}`);

    // Validations spécifiques
    let valid = status === 200;
    const issues = [];

    if (resource.name === 'Sitemap') {
      if (!content.includes('<urlset')) issues.push('Pas de <urlset> racine');
      if (!content.includes('xmlns="http://www.sitemaps.org')) issues.push('Namespace manquant');
      const urls = (content.match(/<url>/g) || []).length;
      console.log(`  URLs dans sitemap: ${urls}`);
      if (urls === 0) { issues.push('Aucune URL'); valid = false; }
      if (!content.includes('xhtml:link')) issues.push('Pas de hreflang (xhtml:link)');
      else console.log(`  Hreflang présent: ✅`);
    }

    if (resource.name === 'Robots.txt') {
      if (!content.includes('User-agent')) issues.push('Pas de User-agent');
      if (!content.includes('Disallow')) issues.push('Pas de Disallow');
      if (!content.includes('Sitemap:')) issues.push('Pas de référence Sitemap');
      else console.log(`  Référence Sitemap: ✅`);
    }

    if (resource.name === 'Security.txt') {
      if (!content.includes('Contact:')) issues.push('Pas de Contact');
      if (!content.includes('Expires:')) issues.push('Pas de Expires');
      if (!content.includes('Preferred-Languages:')) issues.push('Pas de Preferred-Languages');
    }

    if (resource.name === 'Manifest PWA') {
      try {
        const manifest = JSON.parse(content);
        if (!manifest.name) issues.push('Pas de name');
        if (!manifest.start_url) issues.push('Pas de start_url');
        if (!manifest.icons || manifest.icons.length === 0) issues.push('Pas d\'icônes');
        else console.log(`  Icônes: ${manifest.icons.length}`);
        if (!manifest.shortcuts) console.log(`  Raccourcis: non (optionnel)`);
        else console.log(`  Raccourcis: ${manifest.shortcuts.length} ✅`);
      } catch {
        issues.push('JSON invalide');
        valid = false;
      }
    }

    if (issues.length > 0) {
      for (const issue of issues) console.log(`  ⚠️ ${issue}`);
      valid = false;
    } else {
      console.log(`  ✅ Valide`);
    }

    return { ...resource, status, contentType, cacheControl, valid, issues, contentLength: content.length };

  } catch (err) {
    console.log(`  ❌ Erreur: ${err.message}`);
    return { ...resource, status: 0, error: err.message, valid: false };
  }
}

async function runGSCAudit() {
  console.log('📋 Google Search Console Technical Audit');
  console.log('=========================================\n');

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = [];

  for (const resource of RESOURCES) {
    const result = await checkResource(page, resource);
    results.push(result);
  }

  await browser.close();

  // Vérification indexabilité pages clés
  console.log('\n🔍 Indexabilité pages clés (noindex check)...');
  const KEY_PAGES = [
    `${BASE_URL}/fr/`,
    `${BASE_URL}/en/`,
    `${BASE_URL}/fr/livres/visage/`,
    `${BASE_URL}/en/livres/visage/`,
    `${BASE_URL}/fr/livres/`,
    `${BASE_URL}/fr/mentions-legales/`,
    `${BASE_URL}/fr/contact/`,
    `${BASE_URL}/fr/partenaires/`,
  ];

  const indexResults = [];
  for (const url of KEY_PAGES) {
    const pg = await context.newPage();
    try {
      await pg.goto(url, { waitUntil: 'load', timeout: 30000 });
      const robots = await pg.evaluate(() => {
        const meta = document.querySelector('meta[name="robots"]');
        return meta ? meta.getAttribute('content') : 'none';
      });
      const canonical = await pg.evaluate(() => {
        const link = document.querySelector('link[rel="canonical"]');
        return link ? link.getAttribute('href') : 'none';
      });
      const hasNoIndex = robots.includes('noindex');
      console.log(`  ${url} — robots: ${robots} ${hasNoIndex ? '❌ NOINDEX' : '✅'} — canonical: ${canonical}`);
      indexResults.push({ url, robots, canonical, indexable: !hasNoIndex });
    } catch (err) {
      console.log(`  ${url} — ❌ Erreur: ${err.message}`);
      indexResults.push({ url, error: err.message });
    } finally {
      await pg.close();
    }
  }

  // Rapport
  const allValid = results.every(r => r.valid);
  const allIndexable = indexResults.every(r => r.indexable);

  let md = `# Google Search Console Technical Audit — Kiki en Christ
**Date:** ${new Date().toISOString()}
**Base URL:** ${BASE_URL}

## Ressources techniques
| Ressource | Status | Valide | Problèmes |
|-----------|--------|--------|-----------|
`;

  for (const r of results) {
    md += `| ${r.name} | ${r.status} | ${r.valid ? '✅' : '❌'} | ${r.issues?.join(', ') || r.error || '—'} |\n`;
  }

  md += `\n## Indexabilité pages clés
| URL | Robots | Canonical | Indexable |
|-----|--------|-----------|-----------|
`;

  for (const r of indexResults) {
    md += `| ${r.url} | ${r.robots || r.error} | ${r.canonical || '—'} | ${r.indexable ? '✅' : '❌'} |\n`;
  }

  md += `\n## Verdict global
- **Ressources techniques**: ${allValid ? '✅ TOUTES VALIDES' : '❌ PROBLÈMES DÉTECTÉS'}
- **Indexabilité**: ${allIndexable ? '✅ TOUTES INDEXABLES' : '❌ PAGES AVEC NOINDEX'}

## Actions recommandées
`;

  if (!allValid) {
    md += '1. Corriger les ressources techniques invalides\n';
  }
  if (!allIndexable) {
    md += '2. Retirer noindex des pages concernées\n';
  }
  md += '3. Soumettre sitemap.xml dans GSC\n';
  md += '4. Vérifier couverture dans GSC > Index > Couverture\n';
  md += '5. Inspecter URLs clés dans GSC > Inspection d\'URL\n';
  md += '6. Configurer cible internationale (GSC > Paramètres > Cible internationale) pour chaque langue\n';

  writeFileSync(join(OUTPUT_DIR, 'gsc-audit-report.md'), md);
  writeFileSync(join(OUTPUT_DIR, 'gsc-audit-results.json'), JSON.stringify({ testedAt: new Date().toISOString(), resources: results, indexability: indexResults }, null, 2));

  console.log(`\n✅ Rapport sauvé: ${join(OUTPUT_DIR, 'gsc-audit-report.md')}`);
  console.log(`\n🎯 Verdict: Ressources ${allValid ? '✅' : '❌'} | Indexable ${allIndexable ? '✅' : '❌'}`);
}

runGSCAudit().catch(console.error);