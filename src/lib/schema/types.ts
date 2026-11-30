// src/lib/schema/types.ts — Types Schema.org pour Kiki en Christ

export type KikiLangCode = 'fr' | 'en' | 'es' | 'pt' | 'de' | 'it' | 'nl' | 'pl' | 'ar' | 'ru' | 'zh' | 'hi';
export type KikiBookNumber = 1 | 2 | 3 | 4;
export type KikiSeller = 'Lulu' | 'Payhip' | 'Google Play';
export type KikiFormat = 'Paperback' | 'Ebook' | 'Audiobook';

// ============================================================================
// CONTEXT & BASE
// ============================================================================

export interface JsonLdContext {
  '@vocab': 'https://schema.org/';
  '@language': KikiLangCode;
  kikiSeries: 'https://schema.org/name';
  kikiBookNumber: 'https://schema.org/position';
  kikiHook: 'https://schema.org/description';
  kikiBenefits: 'https://schema.org/featureList';
  kikiFormat: 'https://schema.org/bookFormat';
  kikiSeller: 'https://schema.org/seller';
  kikiPrice: 'https://schema.org/price';
  kikiCurrency: 'https://schema.org/priceCurrency';
  kikiAvailability: 'https://schema.org/availability';
  kikiPages: 'https://schema.org/numberOfPages';
  kikiIsbn: 'https://schema.org/isbn';
  kikiAuthor: 'https://schema.org/author';
  kikiPublisher: 'https://schema.org/publisher';
  kikiDatePublished: 'https://schema.org/datePublished';
  kikiInLanguage: 'https://schema.org/inLanguage';
  kikiMainEntity: 'https://schema.org/mainEntity';
  kikiItemListElement: 'https://schema.org/itemListElement';
  kikiPosition: 'https://schema.org/position';
  kikiItem: 'https://schema.org/item';
  kikiName: 'https://schema.org/name';
  kikiDescription: 'https://schema.org/description';
  kikiUrl: 'https://schema.org/url';
  kikiImage: 'https://schema.org/image';
  kikiLogo: 'https://schema.org/logo';
  kikiSameAs: 'https://schema.org/sameAs';
  kikiEmail: 'https://schema.org/email';
  kikiContactPoint: 'https://schema.org/contactPoint';
  kikiTelephone: 'https://schema.org/telephone';
  kikiContactType: 'https://schema.org/contactType';
  kikiAvailableLanguage: 'https://schema.org/availableLanguage';
  kikiFounder: 'https://schema.org/founder';
  kikiMission: 'https://schema.org/mission';
  kikiNumberOfItems: 'https://schema.org/numberOfItems';
  kikiAvailableLanguage2: 'https://schema.org/availableLanguage';
  kikiReviewCount: 'https://schema.org/reviewCount';
  kikiRatingValue: 'https://schema.org/ratingValue';
  kikiArticleSection: 'https://schema.org/articleSection';
  kikiKeywords: 'https://schema.org/keywords';
  kikiTimeRequired: 'https://schema.org/timeRequired';
  kikiHasPart: 'https://schema.org/hasPart';
  kikiVerifiedPurchase: 'https://schema.org/verifiedPurchase';
}

export interface BaseSchema {
  '@context': JsonLdContext | string;
  '@type': string;
  '@id'?: string;
}

// ============================================================================
// BOOK & PRODUCT (pages livres)
// ============================================================================

export interface BookSchema extends BaseSchema {
  '@type': 'Book';
  '@id': string;
  name: string;
  description: string;
  inLanguage: KikiLangCode;
  isbn: string;
  numberOfPages: number;
  bookFormat: KikiFormat;
  author: PersonSchema;
  publisher: OrganizationSchema;
  datePublished: string;
  image: string;
  url: string;
  offers: OfferSchema[];
  aggregateRating?: AggregateRatingSchema;
  mainEntityOfPage?: string;
}

export interface ProductSchema extends BaseSchema {
  '@type': 'Product';
  '@id': string;
  name: string;
  description: string;
  image: string;
  url: string;
  brand: OrganizationSchema;
  offers: OfferSchema[];
  aggregateRating?: AggregateRatingSchema;
  sku?: string;
  gtin13?: string;
}

export interface OfferSchema extends BaseSchema {
  '@type': 'Offer';
  '@id': string;
  price: number;
  priceCurrency: string;
  availability: string;
  seller: OrganizationSchema;
  url: string;
  priceValidUntil?: string;
  itemCondition?: string;
}

export interface PersonSchema extends BaseSchema {
  '@type': 'Person';
  '@id': string;
  name: string;
  url?: string;
  sameAs?: string[];
}

export interface OrganizationSchema extends BaseSchema {
  '@type': 'Organization';
  '@id': string;
  name: string;
  url: string;
  logo?: string;
  sameAs?: string[];
  email?: string;
  contactPoint?: ContactPointSchema;
  founder?: string;
  mission?: string;
}

export interface ContactPointSchema extends BaseSchema {
  '@type': 'ContactPoint';
  telephone: string;
  contactType: string;
  availableLanguage: KikiLangCode[];
}

export interface AggregateRatingSchema extends BaseSchema {
  '@type': 'AggregateRating';
  reviewCount: number;
  ratingValue: number;
  bestRating?: number;
  worstRating?: number;
}

// ============================================================================
// WEBSITE & ORGANIZATION (toutes pages)
// ============================================================================

export interface WebSiteSchema extends BaseSchema {
  '@type': 'WebSite';
  '@id': string;
  name: string;
  url: string;
  inLanguage: KikiLangCode[];
  potentialAction?: SearchActionSchema;
}

export interface SearchActionSchema extends BaseSchema {
  '@type': 'SearchAction';
  target: EntryPointSchema;
  queryInput: string;
}

export interface EntryPointSchema extends BaseSchema {
  '@type': 'EntryPoint';
  urlTemplate: string;
}

// ============================================================================
// BREADCRUMB (toutes pages)
// ============================================================================

export interface BreadcrumbListSchema extends BaseSchema {
  '@type': 'BreadcrumbList';
  '@id': string;
  itemListElement: ListItemSchema[];
}

export interface ListItemSchema extends BaseSchema {
  '@type': 'ListItem';
  position: number;
  item: {
    '@id': string;
    name: string;
  };
}

// ============================================================================
// FAQ (pages avec FAQ)
// ============================================================================

export interface FAQPageSchema extends BaseSchema {
  '@type': 'FAQPage';
  '@id': string;
  mainEntity: QuestionSchema[];
}

export interface QuestionSchema extends BaseSchema {
  '@type': 'Question';
  name: string;
  acceptedAnswer: AnswerSchema;
}

export interface AnswerSchema extends BaseSchema {
  '@type': 'Answer';
  text: string;
}

// ============================================================================
// WEB PAGE (pages légales, contact, etc.)
// ============================================================================

export interface WebPageSchema extends BaseSchema {
  '@type': 'WebPage';
  '@id': string;
  name: string;
  description: string;
  url: string;
  inLanguage: KikiLangCode;
  isPartOf: WebSiteSchema;
  mainEntity?: BaseSchema;
  breadcrumb?: BreadcrumbListSchema;
  potentialAction?: SearchActionSchema;
}

export interface ContactPageSchema extends WebPageSchema {
  '@type': 'ContactPage';
  mainEntity: OrganizationSchema;
}

// ============================================================================
// UNION TYPES
// ============================================================================

export type SupportedSchemaType =
  | BookSchema
  | ProductSchema
  | OfferSchema
  | PersonSchema
  | OrganizationSchema
  | ContactPointSchema
  | AggregateRatingSchema
  | WebSiteSchema
  | SearchActionSchema
  | EntryPointSchema
  | BreadcrumbListSchema
  | ListItemSchema
  | FAQPageSchema
  | QuestionSchema
  | AnswerSchema
  | WebPageSchema
  | ContactPageSchema;

export type PageType = 'home' | 'book' | 'legal' | 'contact' | 'partners' | 'books' | 'search' | '404';