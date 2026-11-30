// src/lib/schema/context.ts — @context multi-langues pour Schema.org

import type { JsonLdContext, KikiLangCode } from './types';

/**
 * Crée un @context Schema.org complet avec vocabulaire Kiki en Christ
 * @param lang Code langue (défaut: 'fr')
 */
export function createContext(lang: KikiLangCode = 'fr'): JsonLdContext {
  return {
    '@vocab': 'https://schema.org/',
    '@language': lang,
    kikiSeries: 'https://schema.org/name',
    kikiBookNumber: 'https://schema.org/position',
    kikiHook: 'https://schema.org/description',
    kikiBenefits: 'https://schema.org/featureList',
    kikiFormat: 'https://schema.org/bookFormat',
    kikiSeller: 'https://schema.org/seller',
    kikiPrice: 'https://schema.org/price',
    kikiCurrency: 'https://schema.org/priceCurrency',
    kikiAvailability: 'https://schema.org/availability',
    kikiPages: 'https://schema.org/numberOfPages',
    kikiIsbn: 'https://schema.org/isbn',
    kikiAuthor: 'https://schema.org/author',
    kikiPublisher: 'https://schema.org/publisher',
    kikiDatePublished: 'https://schema.org/datePublished',
    kikiInLanguage: 'https://schema.org/inLanguage',
    kikiMainEntity: 'https://schema.org/mainEntity',
    kikiItemListElement: 'https://schema.org/itemListElement',
    kikiPosition: 'https://schema.org/position',
    kikiItem: 'https://schema.org/item',
    kikiName: 'https://schema.org/name',
    kikiDescription: 'https://schema.org/description',
    kikiUrl: 'https://schema.org/url',
    kikiImage: 'https://schema.org/image',
    kikiLogo: 'https://schema.org/logo',
    kikiSameAs: 'https://schema.org/sameAs',
    kikiEmail: 'https://schema.org/email',
    kikiContactPoint: 'https://schema.org/contactPoint',
    kikiTelephone: 'https://schema.org/telephone',
    kikiContactType: 'https://schema.org/contactType',
    kikiAvailableLanguage: 'https://schema.org/availableLanguage',
    kikiFounder: 'https://schema.org/founder',
    kikiMission: 'https://schema.org/mission',
    kikiNumberOfItems: 'https://schema.org/numberOfItems',
    kikiAvailableLanguage2: 'https://schema.org/availableLanguage',
    kikiReviewCount: 'https://schema.org/reviewCount',
    kikiRatingValue: 'https://schema.org/ratingValue',
    kikiArticleSection: 'https://schema.org/articleSection',
    kikiKeywords: 'https://schema.org/keywords',
    kikiTimeRequired: 'https://schema.org/timeRequired',
    kikiHasPart: 'https://schema.org/hasPart',
    kikiVerifiedPurchase: 'https://schema.org/verifiedPurchase',
  };
}

/**
 * Version simplifiée pour injection rapide (string)
 */
export function createContextString(lang: KikiLangCode = 'fr'): string {
  const ctx = createContext(lang);
  // Convertir en format string compact pour @context
  return {
    '@vocab': ctx['@vocab'],
    '@language': ctx['@language'],
    kikiSeries: ctx.kikiSeries,
    kikiBookNumber: ctx.kikiBookNumber,
    kikiHook: ctx.kikiHook,
    kikiBenefits: ctx.kikiBenefits,
    kikiFormat: ctx.kikiFormat,
    kikiSeller: ctx.kikiSeller,
    kikiPrice: ctx.kikiPrice,
    kikiCurrency: ctx.kikiCurrency,
    kikiAvailability: ctx.kikiAvailability,
    kikiPages: ctx.kikiPages,
    kikiIsbn: ctx.kikiIsbn,
    kikiAuthor: ctx.kikiAuthor,
    kikiPublisher: ctx.kikiPublisher,
    kikiDatePublished: ctx.kikiDatePublished,
    kikiInLanguage: ctx.kikiInLanguage,
    kikiMainEntity: ctx.kikiMainEntity,
    kikiItemListElement: ctx.kikiItemListElement,
    kikiPosition: ctx.kikiPosition,
    kikiItem: ctx.kikiItem,
    kikiName: ctx.kikiName,
    kikiDescription: ctx.kikiDescription,
    kikiUrl: ctx.kikiUrl,
    kikiImage: ctx.kikiImage,
    kikiLogo: ctx.kikiLogo,
    kikiSameAs: ctx.kikiSameAs,
    kikiEmail: ctx.kikiEmail,
    kikiContactPoint: ctx.kikiContactPoint,
    kikiTelephone: ctx.kikiTelephone,
    kikiContactType: ctx.kikiContactType,
    kikiAvailableLanguage: ctx.kikiAvailableLanguage,
    kikiFounder: ctx.kikiFounder,
    kikiMission: ctx.kikiMission,
    kikiNumberOfItems: ctx.kikiNumberOfItems,
    kikiReviewCount: ctx.kikiReviewCount,
    kikiRatingValue: ctx.kikiRatingValue,
    kikiArticleSection: ctx.kikiArticleSection,
    kikiKeywords: ctx.kikiKeywords,
    kikiTimeRequired: ctx.kikiTimeRequired,
    kikiHasPart: ctx.kikiHasPart,
    kikiVerifiedPurchase: ctx.kikiVerifiedPurchase,
  };
}

/**
 * Merge plusieurs graphes JSON-LD en un seul @graph
 */
export function mergeJsonLdGraphs(
  graphs: (Record<string, unknown> | Record<string, unknown>[])[],
  baseContext?: JsonLdContext | string
): Record<string, unknown> {
  const allNodes: Record<string, unknown>[] = [];

  for (const graph of graphs) {
    if (Array.isArray(graph)) {
      allNodes.push(...graph);
    } else if (graph['@graph'] && Array.isArray(graph['@graph'])) {
      allNodes.push(...graph['@graph']);
    } else {
      allNodes.push(graph);
    }
  }

  // Déduplication par @id
  const seen = new Set<string>();
  const uniqueNodes = allNodes.filter(node => {
    const id = node['@id'] as string;
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  return {
    '@context': baseContext || createContextString(),
    '@graph': uniqueNodes,
  };
}

/**
 * Extrait le JSON-LD d'une string HTML
 */
export function extractJsonLdFromHtml(html: string): Record<string, unknown>[] {
  const results: Record<string, unknown>[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;

  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) {
        results.push(...parsed);
      } else {
        results.push(parsed);
      }
    } catch {
      // Ignore invalid JSON
    }
  }

  return results;
}