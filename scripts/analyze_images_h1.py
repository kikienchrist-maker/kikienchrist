import pandas as pd
df = pd.read_csv('seo-audit-output/onpage-audit.csv')

# Cast numeric columns
numeric_cols = ['titleLen', 'metaDescLen', 'h1Count', 'h2Count', 'h3Count', 'hreflangCount', 'wordCount', 'imagesTotal', 'imagesWithoutAlt', 'internalLinksCount', 'externalLinksCount']
for col in numeric_cols:
    df[col] = pd.to_numeric(df[col], errors='coerce')

# Images sans ALT
no_alt = df[df['imagesWithoutAlt'] > 0]
print('=== IMAGES SANS ALT ===')
print(f'Total pages concernées: {len(no_alt)}')
for _, row in no_alt.head(10).iterrows():
    print(f'  {row["url"]} - images: {row["imagesTotal"]}, sans alt: {row["imagesWithoutAlt"]}')

# Multiple H1
multi_h1 = df[df['h1Count'] > 1]
print('\n=== MULTIPLE H1 ===')
print(f'Total pages: {len(multi_h1)}')
for _, row in multi_h1.head(15).iterrows():
    print(f'  {row["url"]} - H1 count: {row["h1Count"]} - H1 text: {row["h1Text"]}')

# Title too short
short_title = df[(df['titleLen'] > 0) & (df['titleLen'] < 30)]
print('\n=== TITLE TOO SHORT (<30) ===')
print(f'Total pages: {len(short_title)}')
for _, row in short_title.head(15).iterrows():
    print(f'  {row["url"]} - title ({row["titleLen"]} car): {row["title"]}')

# Title too long
long_title = df[df['titleLen'] > 60]
print('\n=== TITLE TOO LONG (>60) ===')
print(f'Total pages: {len(long_title)}')
for _, row in long_title.head(15).iterrows():
    print(f'  {row["url"]} - title ({row["titleLen"]} car): {row["title"]}')

# Meta desc issues
long_desc = df[df['metaDescLen'] > 155]
print('\n=== META DESC TOO LONG (>155) ===')
print(f'Total pages: {len(long_desc)}')
for _, row in long_desc.head(10).iterrows():
    print(f'  {row["url"]} - desc ({row["metaDescLen"]} car): {row["metaDesc"][:80]}...')

short_desc = df[(df['metaDescLen'] > 0) & (df['metaDescLen'] < 70)]
print('\n=== META DESC TOO SHORT (<70) ===')
print(f'Total pages: {len(short_desc)}')
for _, row in short_desc.head(10).iterrows():
    print(f'  {row["url"]} - desc ({row["metaDescLen"]} car): {row["metaDesc"]}')

# noBookSchema sur pages livres
books = df[df['url'].str.contains(r'/livres/(visage|trinite|combat|salut)/', regex=True)]
no_book = books[books['hasBookSchema'] == 'no']
print('\n=== LIVRES SANS BOOK SCHEMA ===')
print(f'Total: {len(no_book)}')
for _, row in no_book.iterrows():
    print(f'  {row["url"]} - types: {row["jsonLdTypes"]}')

# Pages légales stats
legal = df[df['url'].str.contains(r'/(mentions-legales|confidentialite|cookies|cgv|accessibilite)/', regex=True)]
print('\n=== PAGES LEGALES STATS ===')
print(f'Total: {len(legal)}')
print(f'  Avg title: {legal["titleLen"].mean():.0f} car')
print(f'  Avg desc: {legal["metaDescLen"].mean():.0f} car')
print(f'  Avg words: {legal["wordCount"].mean():.0f}')
print(f'  Multi H1: {(legal["h1Count"] > 1).sum()}')