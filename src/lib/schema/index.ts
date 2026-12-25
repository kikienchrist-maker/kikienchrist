// src/lib/schema/index.ts — Exports publics Schema.org

export * from './types';
export * from './context';
export * from './builders';

// ============================================================================
// HELPERS — Données livres centralisées pour builders
// ============================================================================

import type { KikiLangCode, KikiBookNumber, KikiSeller } from './types';
import { BookBuilder, OrganizationBuilder, PersonBuilder, WebSiteBuilder, BreadcrumbListBuilder, FAQPageBuilder, WebPageBuilder, ContactPageBuilder } from './builders';

// Données livres par langue (pour BookBuilder.createKikiBook)
export const KIKI_BOOKS_DATA: Record<KikiLangCode, Record<KikiBookNumber, {
  name: string;
  description: string;
  hook: string;
  benefits: string[];
  pages: number;
  isbn: string;
  image: string;
  url: string;
  offers: Array<{ price: number; currency: string; url: string; seller: KikiSeller }>;
}>> = {
  fr: {
    1: {
      name: "Le visage de Dieu : à la recherche de la spiritualité et du transcendant",
      description: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      hook: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      benefits: ["Foi personnelle, sans intermédiaire", "Accessible à tous, où que vous soyez", "Garantie satisfait ou remboursé 14 jours"],
      pages: 331,
      isbn: "9791035977887",
      image: "https://kikienchrist.vercel.app/images/covers/1-fr.jpg",
      url: "https://kikienchrist.vercel.app/fr/livres/visage/",
      offers: [
        { price: 12.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/le-visage-de-dieu/paperback/product-xyz123.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz123", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_Le_visage_de_Dieu?id=xyz123", seller: "Google Play" }
      ]
    },
    2: {
      name: "Le secret de la Trinité enfin révélé : commentaire corrosif",
      description: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      hook: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      benefits: ["Foi personnelle, sans intermédiaire", "Accessible à tous, où que vous soyez", "Garantie satisfait ou remboursé 14 jours"],
      pages: 146,
      isbn: "9781447566359",
      image: "https://kikienchrist.vercel.app/images/covers/2-fr.png",
      url: "https://kikienchrist.vercel.app/fr/livres/trinite/",
      offers: [
        { price: 9.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/le-secret-de-la-trinite/paperback/product-xyz456.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz456", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_Le_secret_de_la_Trinite?id=xyz456", seller: "Google Play" }
      ]
    },
    3: {
      name: "Le mystère du salut",
      description: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      hook: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      benefits: ["Foi personnelle, sans intermédiaire", "Accessible à tous, où que vous soyez", "Garantie satisfait ou remboursé 14 jours"],
      pages: 214,
      isbn: "9781326838447",
      image: "https://kikienchrist.vercel.app/images/covers/3-fr.jpg",
      url: "https://kikienchrist.vercel.app/fr/livres/salut/",
      offers: [
        { price: 7.99, currency: "USD", url: "https://www.lulu.com/shop/kiki-en-christ/le-mystere-du-salut/paperback/product-xyz999.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz999", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_Le_mystere_du_salut?id=xyz999", seller: "Google Play" }
      ]
    },
    4: {
      name: "La dernière bataille : tenir bon dans la foi",
      description: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      hook: "Pour ceux qui cherchent Dieu au-delà des dogmes.",
      benefits: ["Foi personnelle, sans intermédiaire", "Accessible à tous, où que vous soyez", "Garantie satisfait ou remboursé 14 jours"],
      pages: 85,
      isbn: "9781445771212",
      image: "https://kikienchrist.vercel.app/images/covers/4-fr.jpg",
      url: "https://kikienchrist.vercel.app/fr/livres/combat/",
      offers: [
        { price: 9.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/la-derniere-bataille/paperback/product-xyz789.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz789", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_La_derniere_bataille?id=xyz789", seller: "Google Play" }
      ]
    }
  },
  en: {
    1: {
      name: "The Face of God: In Search of Spirituality and the Transcendent",
      description: "For those who seek God beyond dogma.",
      hook: "For those who seek God beyond dogma.",
      benefits: ["Personal faith, no intermediary", "Accessible to all, wherever you are", "14-day money-back guarantee"],
      pages: 331,
      isbn: "9791035977887",
      image: "https://kikienchrist.vercel.app/images/covers/1-en.jpg",
      url: "https://kikienchrist.vercel.app/en/livres/visage/",
      offers: [
        { price: 12.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/the-face-of-god/paperback/product-xyz123.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz123", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_The_Face_of_God?id=xyz123", seller: "Google Play" }
      ]
    },
    2: {
      name: "The Secret of the Trinity Finally Revealed: A Corrosive Commentary",
      description: "For those who seek God beyond dogma.",
      hook: "For those who seek God beyond dogma.",
      benefits: ["Personal faith, no intermediary", "Accessible to all, wherever you are", "14-day money-back guarantee"],
      pages: 146,
      isbn: "9781447566359",
      image: "https://kikienchrist.vercel.app/images/covers/2-en.jpg",
      url: "https://kikienchrist.vercel.app/en/livres/trinite/",
      offers: [
        { price: 9.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/the-secret-of-the-trinity/paperback/product-xyz456.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz456", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_The_Secret_of_the_Trinity?id=xyz456", seller: "Google Play" }
      ]
    },
    3: {
      name: "The Mystery of Salvation",
      description: "For those who seek God beyond dogma.",
      hook: "For those who seek God beyond dogma.",
      benefits: ["Personal faith, no intermediary", "Accessible to all, wherever you are", "14-day money-back guarantee"],
      pages: 214,
      isbn: "9781326838447",
      image: "https://kikienchrist.vercel.app/images/covers/3-en.jpg",
      url: "https://kikienchrist.vercel.app/en/livres/salut/",
      offers: [
        { price: 7.99, currency: "USD", url: "https://www.lulu.com/shop/kiki-en-christ/the-mystery-of-salvation/paperback/product-xyz999.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz999", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_The_Mystery_of_Salvation?id=xyz999", seller: "Google Play" }
      ]
    },
    4: {
      name: "The Last Battle: Holding Fast in Faith",
      description: "For those who seek God beyond dogma.",
      hook: "For those who seek God beyond dogma.",
      benefits: ["Personal faith, no intermediary", "Accessible to all, wherever you are", "14-day money-back guarantee"],
      pages: 85,
      isbn: "9781445771212",
      image: "https://kikienchrist.vercel.app/images/covers/4-en.jpg",
      url: "https://kikienchrist.vercel.app/en/livres/combat/",
      offers: [
        { price: 9.99, currency: "EUR", url: "https://www.lulu.com/shop/kiki-en-christ/the-last-battle/paperback/product-xyz789.html", seller: "Lulu" },
        { price: 3.99, currency: "USD", url: "https://payhip.com/b/xyz789", seller: "Payhip" },
        { price: 5.49, currency: "USD", url: "https://play.google.com/store/audiobooks/details/KIKI_EN_CHRIST_The_Last_Battle?id=xyz789", seller: "Google Play" }
      ]
    }
  },
  // Les autres langues (es, pt, de, it, nl, pl, ar, ru, zh, hi) peuvent être ajoutées ici
  // Pour l'instant, on utilise FR comme fallback
  es: {} as any,
  pt: {} as any,
  de: {} as any,
  it: {} as any,
  nl: {} as any,
  pl: {} as any,
  ar: {} as any,
  ru: {} as any,
  zh: {} as any,
  hi: {} as any,
};

// Liste des langues supportées
export const SUPPORTED_LANGUAGES: KikiLangCode[] = [
  'fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ar', 'ru', 'zh', 'hi'
];

// ============================================================================
// FACTORY FUNCTIONS — Création rapide des schémas courants
// ============================================================================

/** Crée l'organisation Kiki en Christ */
export function createOrganization(lang: KikiLangCode = 'fr') {
  return new OrganizationBuilder('Kiki en Christ', 'https://kikienchrist.vercel.app/', lang)
    .sameAs(
      'https://www.tiktok.com/@connaitredieu_',
      'https://www.instagram.com/kikienchrist74',
      'https://www.youtube.com/@kikienchrist',
      'https://x.com/ConnaitreDieu74',
      'https://www.threads.net/@kikienchrist74',
      'https://www.pinterest.com/enchrist0080/'
    )
    .email('kikienchrist@gmail.com')
    .founder('Kiki en Christ')
    .mission('Aider les chercheurs de Dieu à dépasser les dogmes')
    .build();
}

/** Crée le WebSite schema */
export function createWebSite(lang: KikiLangCode = 'fr') {
  return new WebSiteBuilder('Kiki en Christ', 'https://kikienchrist.vercel.app/', SUPPORTED_LANGUAGES, lang).build();
}

/** Crée le breadcrumb schema */
export function createBreadcrumb(items: Array<{ name: string; url: string }>, lang: KikiLangCode = 'fr') {
  return new BreadcrumbListBuilder(items, lang).build();
}

/** Crée le FAQ schema */
export function createFAQ(faqs: Array<{ question: string; answer: string }>, lang: KikiLangCode = 'fr') {
  return new FAQPageBuilder(faqs, lang).build();
}

/** Crée une page Web générique */
export function createWebPage(
  name: string,
  description: string,
  url: string,
  lang: KikiLangCode,
  breadcrumb?: ReturnType<typeof createBreadcrumb>
) {
  return new WebPageBuilder({
    name,
    description,
    url,
    lang,
    isPartOf: createWebSite(lang),
    breadcrumb,
  }).build();
}

/** Crée une page Contact */
export function createContactPage(
  name: string,
  description: string,
  url: string,
  lang: KikiLangCode,
  breadcrumb?: ReturnType<typeof createBreadcrumb>
) {
  return new ContactPageBuilder(
    name,
    description,
    url,
    lang,
    createOrganization(lang),
    createWebSite(lang),
    breadcrumb
  ).build();
}

/** Crée un livre Kiki (Book + Product) */
export function createKikiBook(
  bookNumber: KikiBookNumber,
  lang: KikiLangCode
) {
  // Fallback FR si langue non trouvée
  const bookData = KIKI_BOOKS_DATA[lang]?.[bookNumber] || KIKI_BOOKS_DATA.fr[bookNumber];
  if (!bookData) {
    throw new Error(`Book data not found for book ${bookNumber} in lang ${lang}`);
  }
  return BookBuilder.createKikiBook(bookNumber, lang, bookData).build();
}