#!/usr/bin/env python3
import urllib.request
import re
import json

urls = [
    'https://kikienchrist.vercel.app/fr/',
    'https://kikienchrist.vercel.app/en/',
    'https://kikienchrist.vercel.app/fr/livres/visage/',
    'https://kikienchrist.vercel.app/en/livres/visage/',
    'https://kikienchrist.vercel.app/fr/mentions-legales/',
    'https://kikienchrist.vercel.app/fr/contact/',
    'https://kikienchrist.vercel.app/fr/partenaires/',
]

for url in urls:
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        response = urllib.request.urlopen(req)
        html = response.read().decode('utf-8')

        # Extraire les scripts JSON-LD
        scripts = re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>', html)

        print(f'\n=== {url} ===')
        print(f'Scripts JSON-LD trouves: {len(scripts)}')

        for i, script in enumerate(scripts):
            try:
                data = json.loads(script.strip())
                if isinstance(data, dict) and '@graph' in data:
                    types = [node.get('@type') for node in data['@graph']]
                    print(f'  Script {i+1}: @graph avec {len(data["@graph"])} noeuds - Types: {types}')
                elif isinstance(data, dict):
                    print(f'  Script {i+1}: {data.get("@type", "unknown")}')
                elif isinstance(data, list):
                    types = [node.get('@type') for node in data]
                    print(f'  Script {i+1}: array avec {len(data)} items - Types: {types}')
            except Exception as e:
                print(f'  Script {i+1}: ERREUR parse - {e}')
    except Exception as e:
        print(f'\n=== {url} ===')
        print(f'ERREUR HTTP: {e}')