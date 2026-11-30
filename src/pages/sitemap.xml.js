// sitemap.xml.js — Génération sitemap dynamique pour toutes les pages
const SUPPORTED_LANGS = ['fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ar', 'ru', 'zh', 'hi'];
const DEFAULT_LANG = 'fr';

const BOOKS_DATA = {
  visage: { datePublished: "2023-05-18" },
  trinite: { datePublished: "2022-11-15" },
  combat: { datePublished: "2021-09-10" },
  salut: { datePublished: "2020-03-22" }
};

export async function GET() {
  const baseUrl = 'https://kikienchrist.vercel.app';
  const today = new Date().toISOString().split('T')[0];

  const staticPaths = [
    '', // homepage
    'livres/',
    'partenaires/',
    'contact/',
    'mentions-legales/',
    'confidentialite/',
    'cookies/',
    'cgv/',
    'accessibilite/',
  ];

  const legalPages = ['mentions-legales', 'confidentialite', 'cookies', 'cgv', 'accessibilite'];

  let urls = '';

  // Homepage + pages statiques pour chaque langue
  for (const lang of SUPPORTED_LANGS) {
    for (const path of staticPaths) {
      const url = `${baseUrl}/${lang}/${path}`;
      const changefreq = path === '' ? 'weekly' : 'monthly';
      const priority = path === '' ? '1.0' : path === 'livres/' ? '0.9' : '0.7';
      urls += `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n`;
      for (const altLang of SUPPORTED_LANGS) {
        urls += `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${baseUrl}/${altLang}/${path}" />\n`;
      }
      urls += `    <xhtml:link rel="alternate" hreflang="x-default" href="${baseUrl}/fr/${path}" />\n`;
      urls += `  </url>\n`;
    }
  }

  // Pages livres individuelles
  for (const lang of SUPPORTED_LANGS) {
    for (const bookId of Object.keys(BOOKS_DATA)) {
      const book = BOOKS_DATA[bookId];
      const url = `${baseUrl}/${lang}/livres/${bookId}/`;
      urls += `  <url>\n    <loc>${url}</loc>\n    <lastmod>${book.datePublished || today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n`;
      for (const altLang of SUPPORTED_LANGS) {
        urls += `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${baseUrl}/${altLang}/livres/${bookId}/" />\n`;
      }
      urls += `    <xhtml:link rel="alternate" hreflang="x-default" href="${baseUrl}/fr/livres/${bookId}/" />\n`;
      urls += `  </url>\n`;
    }
  }

  // Pages légales pour chaque langue
  for (const lang of SUPPORTED_LANGS) {
    for (const page of legalPages) {
      const url = `${baseUrl}/${lang}/${page}/`;
      urls += `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.5</priority>\n`;
      for (const altLang of SUPPORTED_LANGS) {
        urls += `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${baseUrl}/${altLang}/${page}/" />\n`;
      }
      urls += `    <xhtml:link rel="alternate" hreflang="x-default" href="${baseUrl}/fr/${page}/" />\n`;
      urls += `  </url>\n`;
    }
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}