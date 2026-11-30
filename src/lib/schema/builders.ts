// src/lib/schema/builders.ts — Builders fluides pour Schema.org

import type {
  BookSchema,
  ProductSchema,
  OfferSchema,
  PersonSchema,
  OrganizationSchema,
  ContactPointSchema,
  AggregateRatingSchema,
  WebSiteSchema,
  SearchActionSchema,
  EntryPointSchema,
  BreadcrumbListSchema,
  ListItemSchema,
  FAQPageSchema,
  QuestionSchema,
  AnswerSchema,
  WebPageSchema,
  ContactPageSchema,
  KikiLangCode,
  KikiBookNumber,
  KikiSeller,
  KikiFormat,
} from './types';
import { createContext, createContextString } from './context';

// ============================================================================
// BASE BUILDER — Pattern fluent immutable
// ============================================================================

abstract class BaseBuilder<T extends Record<string, unknown>> {
  protected data: T;
  protected context: ReturnType<typeof createContext>;

  protected constructor(initialData: T, lang: KikiLangCode = 'fr') {
    this.data = initialData;
    this.context = createContext(lang);
  }

  protected clone(updates: Partial<Record<string, unknown>>): this {
    const newData = { ...this.data, ...updates } as T;
    const newInstance = Object.create(Object.getPrototypeOf(this));
    newInstance.data = newData;
    newInstance.context = this.context;
    return newInstance;
  }

  /** Finalise et retourne l'objet JSON-LD prêt à sérialiser */
  build(): T {
    return {
      ...this.data,
      '@context': createContextString(this.context['@language']),
    } as T;
  }

  /** Sérialise en JSON string (pour injection dans <script>) */
  toJson(): string {
    return JSON.stringify(this.build(), null, 2);
  }

  withId(id: string): this {
    return this.clone({ '@id': id });
  }

  inLanguage(lang: KikiLangCode): this {
    const newContext = createContext(lang);
    return this.clone({
      inLanguage: lang,
      '@context': createContextString(lang),
    });
  }
}

// ============================================================================
// PERSON BUILDER
// ============================================================================

export class PersonBuilder extends BaseBuilder<PersonSchema> {
  constructor(name: string, lang: KikiLangCode = 'fr') {
    super({
      '@type': 'Person',
      '@id': `https://kikienchrist.vercel.app/#person-${name.toLowerCase().replace(/\s+/g, '-')}`,
      name,
    }, lang);
  }

  url(url: string): this {
    return this.clone({ url });
  }

  sameAs(...urls: string[]): this {
    return this.clone({ sameAs: urls });
  }
}

// ============================================================================
// ORGANIZATION BUILDER
// ============================================================================

export class OrganizationBuilder extends BaseBuilder<OrganizationSchema> {
  constructor(name: string, url: string, lang: KikiLangCode = 'fr') {
    super({
      '@type': 'Organization',
      '@id': `https://kikienchrist.vercel.app/#organization`,
      name,
      url,
    }, lang);
  }

  logo(logo: string): this {
    return this.clone({ logo });
  }

  sameAs(...urls: string[]): this {
    return this.clone({ sameAs: urls });
  }

  email(email: string): this {
    return this.clone({ email });
  }

  contactPoint(telephone: string, contactType: string, availableLanguage: KikiLangCode[]): this {
    return this.clone({
      contactPoint: {
        '@type': 'ContactPoint',
        telephone,
        contactType,
        availableLanguage,
      },
    });
  }

  founder(founder: string): this {
    return this.clone({ founder });
  }

  mission(mission: string): this {
    return this.clone({ mission });
  }
}

// ============================================================================
// OFFER BUILDER
// ============================================================================

export class OfferBuilder extends BaseBuilder<OfferSchema> {
  constructor(
    price: number,
    priceCurrency: string,
    availability: string,
    seller: OrganizationSchema,
    url: string,
    lang: KikiLangCode = 'fr'
  ) {
    super({
      '@type': 'Offer',
      '@id': `https://kikienchrist.vercel.app/#offer-${price}-${priceCurrency}-${Date.now()}`,
      price,
      priceCurrency,
      availability,
      seller,
      url,
    }, lang);
  }

  priceValidUntil(date: string): this {
    return this.clone({ priceValidUntil: date });
  }

  itemCondition(condition: string): this {
    return this.clone({ itemCondition: condition });
  }
}

// ============================================================================
// AGGREGATE RATING BUILDER
// ============================================================================

export class AggregateRatingBuilder extends BaseBuilder<AggregateRatingSchema> {
  constructor(reviewCount: number, ratingValue: number, lang: KikiLangCode = 'fr') {
    super({
      '@type': 'AggregateRating',
      '@id': `https://kikienchrist.vercel.app/#rating-${Date.now()}`,
      reviewCount,
      ratingValue,
      bestRating: 5,
      worstRating: 1,
    }, lang);
  }
}

// ============================================================================
// BOOK BUILDER (Kiki en Christ)
// ============================================================================

interface BookInput {
  name: string;
  description: string;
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
  lang: KikiLangCode;
  bookNumber: KikiBookNumber;
}

export class BookBuilder extends BaseBuilder<BookSchema> {
  constructor(input: BookInput) {
    const bookId = `https://kikienchrist.vercel.app/${input.lang}/livres/${input.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}/`;
    super({
      '@type': 'Book',
      '@id': bookId,
      name: input.name,
      description: input.description,
      inLanguage: input.lang,
      isbn: input.isbn,
      numberOfPages: input.numberOfPages,
      bookFormat: input.bookFormat,
      author: input.author,
      publisher: input.publisher,
      datePublished: input.datePublished,
      image: input.image,
      url: input.url,
      offers: input.offers,
      aggregateRating: input.aggregateRating,
      mainEntityOfPage: input.url,
    }, input.lang);
  }

  static createKikiBook(
    bookNumber: KikiBookNumber,
    lang: KikiLangCode,
    translations: {
      name: string;
      description: string;
      hook: string;
      benefits: string[];
      pages: number;
      isbn: string;
      image: string;
      url: string;
      offers: Array<{ price: number; currency: string; url: string; seller: KikiSeller }>;
    }
  ): BookBuilder {
    // Données communes
    const author = new PersonBuilder('Kiki en Christ', lang)
      .url('https://kikienchrist.vercel.app/')
      .sameAs(
        'https://www.instagram.com/kikienchrist/',
        'https://www.pinterest.fr/kikienchrist/'
      )
      .build();

    const publisher = new OrganizationBuilder('Kiki en Christ', 'https://kikienchrist.vercel.app/', lang)
      .logo('https://kikienchrist.vercel.app/images/logo.png')
      .sameAs(
        'https://www.instagram.com/kikienchrist/',
        'https://www.pinterest.fr/kikienchrist/'
      )
      .email('kikienchrist@gmail.com')
      .contactPoint('+33-0-00-00-00-00', 'customer service', [lang])
      .founder('Kiki en Christ')
      .mission('Aider les chercheurs de Dieu à dépasser les dogmes')
      .build();

    // Format selon le livre
    const formats: Record<KikiBookNumber, KikiFormat> = {
      1: 'Paperback',
      2: 'Paperback',
      3: 'Paperback',
      4: 'Paperback',
    };

    const offers = translations.offers.map(o =>
      new OfferBuilder(
        o.price,
        o.currency,
        'https://schema.org/InStock',
        publisher,
        o.url,
        lang
      ).build()
    );

    return new BookBuilder({
      name: translations.name,
      description: `${translations.hook} ${translations.benefits.join(' • ')}`,
      isbn: translations.isbn,
      numberOfPages: translations.pages,
      bookFormat: formats[bookNumber],
      author,
      publisher,
      datePublished: '2024-01-01',
      image: translations.image,
      url: translations.url,
      offers,
      lang,
      bookNumber,
    });
  }
}

// ============================================================================
// PRODUCT BUILDER (pour offres multiples)
// ============================================================================

interface ProductInput {
  name: string;
  description: string;
  image: string;
  url: string;
  brand: OrganizationSchema;
  offers: OfferSchema[];
  aggregateRating?: AggregateRatingSchema;
  sku?: string;
  gtin13?: string;
  lang: KikiLangCode;
}

export class ProductBuilder extends BaseBuilder<ProductSchema> {
  constructor(input: ProductInput) {
    super({
      '@type': 'Product',
      '@id': `https://kikienchrist.vercel.app/${input.lang}/livres/${input.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}/#product`,
      name: input.name,
      description: input.description,
      image: input.image,
      url: input.url,
      brand: input.brand,
      offers: input.offers,
      aggregateRating: input.aggregateRating,
      sku: input.sku,
      gtin13: input.gtin13,
    }, input.lang);
  }
}

// ============================================================================
// WEBSITE BUILDER
// ============================================================================

export class WebSiteBuilder extends BaseBuilder<WebSiteSchema> {
  constructor(name: string, url: string, languages: KikiLangCode[], lang: KikiLangCode = 'fr') {
    super({
      '@type': 'WebSite',
      '@id': 'https://kikienchrist.vercel.app/#website',
      name,
      url,
      inLanguage: languages,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: 'https://kikienchrist.vercel.app/{lang}/recherche?q={search_term_string}',
        },
        queryInput: 'required name=search_term_string',
      },
    }, lang);
  }
}

// ============================================================================
// BREADCRUMB BUILDER
// ============================================================================

export class BreadcrumbListBuilder extends BaseBuilder<BreadcrumbListSchema> {
  constructor(items: Array<{ name: string; url: string }>, lang: KikiLangCode = 'fr') {
    super({
      '@type': 'BreadcrumbList',
      '@id': `https://kikienchrist.vercel.app/#breadcrumb-${Date.now()}`,
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@id': item.url,
          name: item.name,
        },
      })),
    }, lang);
  }
}

// ============================================================================
// FAQ BUILDER
// ============================================================================

export class FAQPageBuilder extends BaseBuilder<FAQPageSchema> {
  constructor(faqs: Array<{ question: string; answer: string }>, lang: KikiLangCode = 'fr') {
    super({
      '@type': 'FAQPage',
      '@id': `https://kikienchrist.vercel.app/#faq-${Date.now()}`,
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    }, lang);
  }
}

// ============================================================================
// WEB PAGE BUILDER
// ============================================================================

interface WebPageInput {
  name: string;
  description: string;
  url: string;
  lang: KikiLangCode;
  isPartOf: WebSiteSchema;
  breadcrumb?: BreadcrumbListSchema;
  mainEntity?: Record<string, unknown>;
}

export class WebPageBuilder extends BaseBuilder<WebPageSchema> {
  constructor(input: WebPageInput) {
    super({
      '@type': 'WebPage',
      '@id': input.url,
      name: input.name,
      description: input.description,
      url: input.url,
      inLanguage: input.lang,
      isPartOf: input.isPartOf,
      breadcrumb: input.breadcrumb,
      mainEntity: input.mainEntity,
    }, input.lang);
  }
}

// ============================================================================
// CONTACT PAGE BUILDER
// ============================================================================

export class ContactPageBuilder extends BaseBuilder<ContactPageSchema> {
  constructor(
    name: string,
    description: string,
    url: string,
    lang: KikiLangCode,
    organization: OrganizationSchema,
    isPartOf: WebSiteSchema,
    breadcrumb?: BreadcrumbListSchema
  ) {
    super({
      '@type': 'ContactPage',
      '@id': url,
      name,
      description,
      url,
      inLanguage: lang,
      isPartOf,
      breadcrumb,
      mainEntity: organization,
    }, lang);
  }
}

// ============================================================================
// EXPORTS GROUPÉS
// ============================================================================

export const builders = {
  Person: PersonBuilder,
  Organization: OrganizationBuilder,
  Offer: OfferBuilder,
  AggregateRating: AggregateRatingBuilder,
  Book: BookBuilder,
  Product: ProductBuilder,
  WebSite: WebSiteBuilder,
  BreadcrumbList: BreadcrumbListBuilder,
  FAQPage: FAQPageBuilder,
  WebPage: WebPageBuilder,
  ContactPage: ContactPageBuilder,
};