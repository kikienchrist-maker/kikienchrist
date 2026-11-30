import urllib.request

urls = [
    'https://kikienchrist.vercel.app/og/default.jpg',
    'https://kikienchrist.vercel.app/sitemap.xml',
    'https://kikienchrist.vercel.app/robots.txt',
    'https://kikienchrist.vercel.app/.well-known/security.txt',
]

for url in urls:
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        resp = urllib.request.urlopen(req)
        print(f'{resp.status} {url}')
        print(f'  Content-Type: {resp.headers.get("content-type")}')
        print(f'  Content-Length: {resp.headers.get("content-length")}')
    except Exception as e:
        print(f'ERROR {url}: {e}')