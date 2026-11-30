import pandas as pd
df = pd.read_csv('seo-audit-output/onpage-audit.csv')

# Cast numeric
for col in ['titleLen', 'metaDescLen']:
    df[col] = pd.to_numeric(df[col], errors='coerce')

# Titles > 60
long_t = df[df['titleLen'] > 60]
print('=== TITLE > 60 ===')
print(f'Total: {len(long_t)}')
for _, row in long_t.iterrows():
    print(f'  [{row["titleLen"]}] {row["url"]}')
    print(f'       "{row["title"]}"')

# Descriptions > 155
long_d = df[df['metaDescLen'] > 155]
print('\n=== DESC > 155 ===')
print(f'Total: {len(long_d)}')
for _, row in long_d.head(10).iterrows():
    print(f'  [{row["metaDescLen"]}] {row["url"]}')
    print(f'       "{row["metaDesc"][:100]}..."')