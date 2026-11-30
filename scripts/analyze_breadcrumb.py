import pandas as pd
df = pd.read_csv('seo-audit-output/onpage-audit.csv')

# Pages sans breadcrumb
no_bc = df[df['hasBreadcrumb'] == 'no']
print('Pages sans BreadcrumbList:')
for _, row in no_bc.head(20).iterrows():
    print(f'  {row["url"]} - jsonLdTypes: {row["jsonLdTypes"]}')
print(f'\nTotal: {len(no_bc)}')

# Vérifier si BreadcrumbList est dans @graph mais pas détecté
print('\n--- Vérification pages home ---')
home = df[df['url'].str.match(r'https://kikienchrist.vercel.app/[a-z]{2}/$')]
for _, row in home.iterrows():
    print(f'  {row["url"]} - hasBreadcrumb: {row["hasBreadcrumb"]} - types: {row["jsonLdTypes"]}')

print('\n--- Vérification pages livres ---')
books = df[df['url'].str.contains('/livres/(visage|trinite|combat|salut)/')]
for _, row in books.head(5).iterrows():
    print(f'  {row["url"]} - hasBreadcrumb: {row["hasBreadcrumb"]} - types: {row["jsonLdTypes"]}')