import json
with open('src/data/translations.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

for lang in ['fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ar', 'ru', 'zh', 'hi']:
    t = data.get(lang, {})
    meta = t.get('meta', {})
    hero = t.get('hero', {})
    print(f'{lang}: meta.title="{meta.get("title", "")}" ({len(meta.get("title", ""))} car)')
    print(f'{lang}: hero.title="{hero.get("title", "")}" ({len(hero.get("title", ""))} car)')