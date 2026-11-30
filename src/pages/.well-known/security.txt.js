// security.txt.js — Fichier security.txt (RFC 9116)
export async function GET() {
  const securityTxt = `# Security.txt pour Kiki en Christ
# Conforme RFC 9116

Contact: mailto:kikienchrist@gmail.com
Contact: https://kikienchrist.vercel.app/fr/contact/

Expires: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}T00:00:00.000Z

Encryption: https://kikienchrist.vercel.app/.well-known/pgp-key.txt

Acknowledgments: https://kikienchrist.vercel.app/fr/security-hall-of-fame/

Preferred-Languages: fr, en

Policy: https://kikienchrist.vercel.app/fr/security-policy/

Canonical: https://kikienchrist.vercel.app/.well-known/security.txt
`;

  return new Response(securityTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}