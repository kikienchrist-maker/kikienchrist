#!/usr/bin/env node
/**
 * Google Rich Results Test — Validation Schema.org
 * Utilise l'API publique Google (sans clé pour test basique)
 * Ou parse localement les JSON-LD et valide vs règles Google
 */

import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PROJECT_ROOT = resolve(__dirname, '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'seo-audit-output');

// 5 URLs représentatives
const TEST_URLS = [
  'https://kikienchrist.vercel.app/fr/',                    // Home
  'https://kikienchrist.vercel.app/en/',                    // Home EN
  'https://kikienchrist.vercel.app/fr/livres/visage/',      // Livre FR (Book + Product + FAQ)
  'https://kikienchrist.vercel.app/en/livres/visage/',      // Livre EN
  'https://kikienchrist.vercel.app/fr/mentions-legales/',   // Légale (WebPage)
];

// Règles de validation Google Rich Results
const GOOGLE_RULES = {
  Book: {
    required: ['name', 'author', 'isbn', 'inLanguage', 'datePublished', 'publisher'],
    recommended: ['description', 'image', 'numberOfPages', 'bookFormat', 'genre', 'offers'],
  },
  Product: {
    required: ['name', 'offers'],
    recommended: ['description', 'image', 'sku', 'gtin13', 'brand', 'category'],
  },
  FAQPage: {
    required: ['mainEntity'],
    recommended: [],
  },
  BreadcrumbList: {
    required: ['itemListElement'],
    recommended: [],
  },
  WebSite: {
    required: ['name', 'url'],
    recommended: ['potentialAction'],
  },
  Organization: {
    required: ['name', 'url'],
    recommended: ['logo', 'sameAs', 'contactPoint'],
  },
  WebPage: {
    required: ['name', 'url'],
    recommended: ['description', 'breadcrumb', 'mainEntity', 'dateModified', 'publisher'],
  },
};

function validateSchema(schema, rules) {
  const errors = [];
  const warnings = [];

  for (const req of rules.required) {
    if (!schema[req]) {
      errors.push(`Missing required: ${req}`);
    }
  }
  for (const rec of rules.recommended) {
    if (!schema[rec]) {
      warnings.push(`Missing recommended: ${rec}`);
    }
  }

  // Validations spécifiques
  if (schema['@type'] === 'Book' || schema['@type'] === 'Product') {
    if (schema.offers) {
      const offers = Array.isArray(schema.offers) ? schema.offers : [schema.offers];
      for (const offer of offers) {
        if (!offer.price) errors.push('Offer missing price');
        if (!offer.priceCurrency) errors.push('Offer missing priceCurrency');
        if (!offer.availability) warnings.push('Offer missing availability');
        if (!offer.url) warnings.push('Offer missing url');
      }
    }
  }

  if (schema['@type'] === 'BreadcrumbList') {
    if (schema.itemListElement) {
      const items = Array.isArray(schema.itemListElement) ? schema.itemListElement : [schema.itemListElement];
      for (const item of items) {
        if (!item.item) errors.push('Breadcrumb item missing item');
        if (!item.position) errors.push('Breadcrumb item missing position');
        if (!item.name) errors.push('Breadcrumb item missing name');
      }
    }
  }

  if (schema['@type'] === 'FAQPage') {
    if (schema.mainEntity) {
      const faqs = Array.isArray(schema.mainEntity) ? schema.mainEntity : [schema.mainEntity];
      for (const faq of faqs) {
        if (!faq['@type'] || faq['@type'] !== 'Question') errors.push('FAQ item not Question type');
        if (!faq.name) errors.push('FAQ missing name (question)');
        if (!faq.acceptedAnswer) errors.push('FAQ missing acceptedAnswer');
        else if (!faq.acceptedAnswer.text) errors.push('FAQ answer missing text');
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

async function extractAndValidate(page, url) {
  console.log(`\n🔍 ${url}`);
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

  // Extraire tous les JSON-LD
  const jsonLdScripts = await page.evaluate(() => {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    return Array.from(scripts).map(s => s.textContent);
  });

  const results = {
    url,
    schemasFound: [],
    validation: [],
  };

  for (const scriptText of jsonLdScripts) {
    try {
      const parsed = JSON.parse(scriptText);
      const graphs = parsed['@graph'] || [parsed];

      for (const graph of graphs) {
        const type = graph['@type'];
        if (!type) continue;

        const types = Array.isArray(type) ? type : [type];

        for (const t of types) {
          if (GOOGLE_RULES[t]) {
            const validation = validateSchema(graph, GOOGLE_RULES[t]);
            results.schemasFound.push(t);
            results.validation.push({
              type: t,
              valid: validation.valid,
              errors: validation.errors,
              warnings: validation.warnings,
              hasId: !!graph['@id'],
              id: graph['@id'],
            });

            const status = validation.valid ? '✅' : '❌';
            const warnStr = validation.warnings.length > 0 ? ` (${validation.warnings.length} warnings)` : '';
            console.log(`  ${status} ${t}${warnStr}`);
            if (!validation.valid) {
              for (const err of validation.errors) console.log(`    ❌ ${err}`);
            }
            for (const warn of validation.warnings) console.log(`    ⚠️ ${warn}`);
          }
        }
      }
    } catch (e) {
      console.log(`  ⚠️ Parse error: ${e.message}`);
    }
  }

  return results;
}

async function runValidation() {
  console.log('🔬 Google Rich Results Validation — Schema.org');
  console.log('===============================================\n');

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });

  const allResults = [];

  for (const url of TEST_URLS) {
    const page = await context.newPage();
    try {
      const result = await extractAndValidate(page, url);
      allResults.push(result);
    } catch (err) {
      console.error(`  ❌ Erreur: ${err.message}`);
      allResults.push({ url, error: err.message });
    } finally {
      await page.close();
    }
  }

  await browser.close();

  // Sauvegarde
  writeFileSync(join(OUTPUT_DIR, 'rich-results-validation.json'), JSON.stringify({ testedAt: new Date().toISOString(), results: allResults }, null, 2));

  // Rapport Markdown
  let md = `# Google Rich Results Validation — Kiki en Christ
**Date:** ${new Date().toISOString()}
**URLs testées:** ${TEST_URLS.length}

## Résumé par type de schéma
`;

  // Agréger par type
  const typeStats = {};
  for (const r of allResults) {
    if (r.validation) {
      for (const v of r.validation) {
        if (!typeStats[v.type]) typeStats[v.type] = { valid: 0, invalid: 0, urls: [] };
        if (v.valid) typeStats[v.type].valid++;
        else typeStats[v.type].invalid++;
        typeStats[v.type].urls.push({ url: r.url, valid: v.valid });
      }
    }
  }

  for (const [type, stats] of Object.entries(typeStats)) {
    md += `- **${type}**: ${stats.valid} valide, ${stats.invalid} invalide\n`;
  }

  md += '\n## Détail par URL\n\n';

  for (const r of allResults) {
    md += `### ${r.url}\n`;
    if (r.error) {
      md += `❌ Erreur: ${r.error}\n\n`;
      continue;
    }
    if (r.schemasFound.length === 0) {
      md += `⚠️ Aucun schéma détecté\n\n`;
      continue;
    }
    for (const v of r.validation) {
      md += `- **${v.type}**: ${v.valid ? '✅ Valide' : '❌ Invalide'}`;
      if (v.errors.length > 0) md += ` — Erreurs: ${v.errors.join(', ')}`;
      if (v.warnings.length > 0) md += ` — Avertissements: ${v.warnings.join(', ')}`;
      md += '\n';
    }
    md += '\n';
  }

  md += '## Recommandations\n\n';
  const allInvalid = [];
  for (const r of allResults) {
    if (r.validation) {
      for (const v of r.validation) {
        if (!v.valid) allInvalid.push({ url: r.url, type: v.type, errors: v.errors });
      }
    }
  }
  if (allInvalid.length === 0) {
    md += '✅ **Tous les schémas passent la validation Google Rich Results !**\n';
  } else {
    for (const inv of allInvalid) {
      md += `### ${inv.url} — ${inv.type}\n`;
      for (const err of inv.errors) md += `- Corriger: ${err}\n`;
      md += '\n';
    }
  }

  writeFileSync(join(OUTPUT_DIR, 'rich-results-report.md'), md);
  console.log(`\n✅ Rapport sauvé: ${join(OUTPUT_DIR, 'rich-results-report.md')}`);
}

runValidation().catch(console.error);