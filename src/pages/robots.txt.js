// robots.txt.js — Génération robots.txt dynamique
export async function GET() {
  const baseUrl = 'https://kikienchrist.vercel.app';

  const robots = `# Robots.txt pour Kiki en Christ
# Généré automatiquement - ${new Date().toISOString().split('T')[0]}

User-agent: *
Allow: /

# Sitemap
Sitemap: ${baseUrl}/sitemap.xml

# Host
Host: ${baseUrl}

# Crawl-delay (optionnel, pour serveurs lents)
# Crawl-delay: 10

# Pages à ne pas crawler (ex: admin, search, panier si e-commerce)
Disallow: /api/
Disallow: /search?q=
Disallow: /checkout/
Disallow: /account/
Disallow: /*.json$
Disallow: /*.xml$

# Directives spécifiques par bot
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Slurp
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: Baiduspider
Allow: /

User-agent: YandexBot
Allow: /

User-agent: facebookexternalhit
Allow: /

User-agent: Twitterbot
Allow: /

User-agent: LinkedInBot
Allow: /
`;

  return new Response(robots, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}