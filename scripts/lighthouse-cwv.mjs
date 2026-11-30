#!/usr/bin/env node
/**
 * Core Web Vitals Audit — Lighthouse CI sur URLs représentatives
 * Mesure LCP, CLS, INP, TBT, FCP, SI
 */

import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PROJECT_ROOT = resolve(__dirname, '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'seo-audit-output');

// 10 URLs représentatives
const TEST_URLS = [
  // Home FR + EN
  'https://kikienchrist.vercel.app/fr/',
  'https://kikienchrist.vercel.app/en/',
  // Livre individuel FR + EN
  'https://kikienchrist.vercel.app/fr/livres/visage/',
  'https://kikienchrist.vercel.app/en/livres/visage/',
  // Listing livres FR + EN
  'https://kikienchrist.vercel.app/fr/livres/',
  'https://kikienchrist.vercel.app/en/livres/',
  // Légale FR + EN
  'https://kikienchrist.vercel.app/fr/mentions-legales/',
  'https://kikienchrist.vercel.app/en/legal/',
  // Contact FR
  'https://kikienchrist.vercel.app/fr/contact/',
];

const THRESHOLDS = {
  lcp: 2500,    // ms - Good < 2.5s
  cls: 0.1,     // Good < 0.1
  inp: 200,     // ms - Good < 200ms
  tbt: 200,     // ms - Good < 200ms
  fcp: 1800,    // ms - Good < 1.8s
  si: 3400,     // ms - Good < 3.4s
};

async function measureCWV(page, url) {
  console.log(`\n📊 ${url}`);

  // Naviguer et attendre load
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000); // Stabiliser

  // Mesurer via Performance API
  const metrics = await page.evaluate(() => {
    return new Promise((resolve) => {
      // Attendre que les métriques soient disponibles
      const checkMetrics = () => {
        const entries = performance.getEntriesByType('navigation');
        const paintEntries = performance.getEntriesByType('paint');
        const layoutShifts = performance.getEntriesByType('layout-shift');

        if (entries.length === 0) return null;

        const nav = entries[0];
        const fcpEntry = paintEntries.find(e => e.name === 'first-contentful-paint');
        const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
        const lcp = lcpEntries.length > 0 ? lcpEntries[lcpEntries.length - 1] : null;

        // CLS cumulatif
        let cls = 0;
        for (const shift of layoutShifts) {
          if (!shift.hadRecentInput) {
            cls += shift.value;
          }
        }

        // INP approximation (via event timing)
        let inp = 0;
        const eventEntries = performance.getEntriesByType('event');
        for (const evt of eventEntries) {
          if (evt.duration > inp) inp = evt.duration;
        }

        return {
          fcp: fcpEntry ? fcpEntry.startTime : nav.responseStart - nav.fetchStart,
          lcp: lcp ? lcp.startTime : null,
          cls: cls,
          inp: inp,
          domComplete: nav.domComplete - nav.fetchStart,
          loadEventEnd: nav.loadEventEnd - nav.fetchStart,
        };
      };

      const result = checkMetrics();
      if (result) {
        resolve(result);
      } else {
        // Attendre un peu et réessayer
        setTimeout(() => resolve(checkMetrics()), 1000);
      }
    });
  });

  // TBT approximation via long tasks
  const tbt = await page.evaluate(() => {
    const longTasks = performance.getEntriesByType('longtask');
    let totalTBT = 0;
    for (const task of longTasks) {
      const excess = task.duration - 50;
      if (excess > 0) totalTBT += excess;
    }
    return totalTBT;
  });

  // Speed Index approximation (via frame timing)
  const speedIndex = await page.evaluate(() => {
    // Approximation simple : temps jusqu'à visuallly complete ~ loadEventEnd * 0.8
    const nav = performance.getEntriesByType('navigation')[0];
    return (nav.loadEventEnd - nav.fetchStart) * 0.8;
  });

  return {
    url,
    fcp: Math.round(metrics.fcp),
    lcp: metrics.lcp ? Math.round(metrics.lcp) : null,
    cls: Number(metrics.cls.toFixed(4)),
    inp: Math.round(metrics.inp),
    tbt: Math.round(tbt),
    si: Math.round(speedIndex),
    domComplete: Math.round(metrics.domComplete),
    loadEventEnd: Math.round(metrics.loadEventEnd),
  };
}

function rateMetric(value, threshold, lowerIsBetter = true) {
  if (value === null) return '❓';
  if (lowerIsBetter) {
    if (value <= threshold) return '🟢 Good';
    if (value <= threshold * 2.5) return '🟡 Needs Improvement';
    return '🔴 Poor';
  }
  return '❓';
}

async function runAudit() {
  console.log('🚀 Core Web Vitals Audit — Lighthouse Style');
  console.log('=============================================\n');

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'Mozilla/5.0 (compatible; KikiEnChristCWVBot/1.0)',
  });

  const results = [];

  for (const url of TEST_URLS) {
    const page = await context.newPage();

    // Injection Lighthouse-like metrics collector
    await page.addInitScript(() => {
      // Observer for LCP
      if ('PerformanceObserver' in window) {
        try {
          new PerformanceObserver((list) => {
            window.__lcpEntries = list.getEntries();
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            window.__layoutShifts = list.getEntries();
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            window.__longTasks = list.getEntries();
          }).observe({ type: 'longtask', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            window.__eventTiming = list.getEntries();
          }).observe({ type: 'event', buffered: true });
        } catch {}
      }
    });

    try {
      const metrics = await measureCWV(page, url);
      results.push(metrics);

      // Affichage temps réel
      console.log(`  FCP: ${metrics.fcp}ms ${rateMetric(metrics.fcp, THRESHOLDS.fcp)}`);
      console.log(`  LCP: ${metrics.lcp}ms ${rateMetric(metrics.lcp, THRESHOLDS.lcp)}`);
      console.log(`  CLS: ${metrics.cls} ${rateMetric(metrics.cls, THRESHOLDS.cls)}`);
      console.log(`  INP: ${metrics.inp}ms ${rateMetric(metrics.inp, THRESHOLDS.inp)}`);
      console.log(`  TBT: ${metrics.tbt}ms ${rateMetric(metrics.tbt, THRESHOLDS.tbt)}`);
      console.log(`  SI:  ${metrics.si}ms ${rateMetric(metrics.si, THRESHOLDS.si)}`);

    } catch (err) {
      console.error(`  ❌ Erreur: ${err.message}`);
      results.push({ url, error: err.message });
    } finally {
      await page.close();
    }
  }

  await browser.close();

  // Sauvegarde JSON
  writeFileSync(join(OUTPUT_DIR, 'cwv-results.json'), JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 2));

  // Rapport Markdown
  const passed = results.filter(r => !r.error && r.lcp && r.lcp <= THRESHOLDS.lcp && r.cls <= THRESHOLDS.cls && r.inp <= THRESHOLDS.inp && r.tbt <= THRESHOLDS.tbt).length;
  const total = results.filter(r => !r.error).length;

  let md = `# Core Web Vitals Audit — Kiki en Christ
**Date:** ${new Date().toISOString()}
**URLs testées:** ${total} / ${TEST_URLS.length}
**Toutes vertes:** ${passed}/${total}

## Résultats détaillés

| URL | FCP | LCP | CLS | INP | TBT | SI | Verdict |
|-----|-----|-----|-----|-----|-----|-----|---------|
`;

  for (const r of results) {
    if (r.error) {
      md += `| ${r.url} | ❌ Erreur: ${r.error} |\n`;
      continue;
    }
    const verdict = (r.lcp && r.lcp <= THRESHOLDS.lcp && r.cls <= THRESHOLDS.cls && r.inp <= THRESHOLDS.inp && r.tbt <= THRESHOLDS.tbt) ? '🟢 PASS' : '🔴 FAIL';
    md += `| ${r.url} | ${r.fcp}ms | ${r.lcp}ms | ${r.cls} | ${r.inp}ms | ${r.tbt}ms | ${r.si}ms | ${verdict} |\n`;
  }

  md += `\n## Seuils (Good)
- **FCP** < ${THRESHOLDS.fcp}ms
- **LCP** < ${THRESHOLDS.lcp}ms
- **CLS** < ${THRESHOLDS.cls}
- **INP** < ${THRESHOLDS.inp}ms
- **TBT** < ${THRESHOLDS.tbt}ms
- **SI**  < ${THRESHOLDS.si}ms

## Recommandations
`;

  const failedUrls = results.filter(r => !r.error && (r.lcp > THRESHOLDS.lcp || r.cls > THRESHOLDS.cls || r.inp > THRESHOLDS.inp || r.tbt > THRESHOLDS.tbt));
  if (failedUrls.length === 0) {
    md += '✅ **Toutes les URLs passent les Core Web Vitals !**\n';
  } else {
    for (const r of failedUrls) {
      md += `### ${r.url}\n`;
      if (r.lcp > THRESHOLDS.lcp) md += `- **LCP** ${r.lcp}ms > ${THRESHOLDS.lcp}ms → Optimiser images hero, preload, réduire CSS/JS bloquant\n`;
      if (r.cls > THRESHOLDS.cls) md += `- **CLS** ${r.cls} > ${THRESHOLDS.cls} → Réserver espace images, éviter injections DOM tardives\n`;
      if (r.inp > THRESHOLDS.inp) md += `- **INP** ${r.inp}ms > ${THRESHOLDS.inp}ms → Réduire JS main thread, code splitting\n`;
      if (r.tbt > THRESHOLDS.tbt) md += `- **TBT** ${r.tbt}ms > ${THRESHOLDS.tbt}ms → Différer JS non-critique, web workers\n`;
      md += '\n';
    }
  }

  writeFileSync(join(OUTPUT_DIR, 'cwv-report.md'), md);
  console.log(`\n✅ Rapport sauvé: ${join(OUTPUT_DIR, 'cwv-report.md')}`);
  console.log(`\n🎯 Résumé: ${passed}/${total} URLs passent tous les CWV`);
}

runAudit().catch(console.error);