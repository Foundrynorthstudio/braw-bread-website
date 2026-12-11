import { faqs } from '../data/faqs';
import { SITE_URL, absoluteUrl, business, journal, products } from '../data/site';
import type { Tale } from './tales';
import { talePath } from './tales';

export type JsonLd = Record<string, unknown>;

export const defaultOgImage = absoluteUrl(products.loaf.image);
export const defaultOgImageAlt = products.loaf.imageAlt;

export const indexablePages = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/bakes', priority: '0.9', changefreq: 'weekly' },
  { path: '/subscribe', priority: '0.9', changefreq: 'weekly' },
  { path: '/how-it-works', priority: '0.8', changefreq: 'monthly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: journal.path, priority: '0.8', changefreq: 'weekly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
] as const;

export const howItWorksSteps = [
  {
    title: 'Pick your rhythm — any day Mon–Sun',
    body: 'Choose a standing weekly drop on whichever day(s) suit your kitchen, or book a one-off date on the calendar. No customer cap and no fixed bake-day lock-in.',
  },
  {
    title: 'Fill your basket with loaves, fika & pizza bases',
    body: "Combine country sourdough loaves, fresh sourdough pizza bases (packs of 2 at £5.50), Catherine's milk loaf, cinnamon rolls, Simple Dimples and sea salt cookies in any quantity.",
  },
  {
    title: 'Reusable clear round tubs for pizza dough',
    body: 'Each fresh pizza base arrives in its own clear round refillable tub (£2 refundable deposit per tub, £4 per pack of 2). Rinse and leave them out on your next drop for a seamless swap.',
  },
  {
    title: 'Baked that morning, delivered the same day',
    body: business.deliveryNote,
  },
  {
    title: 'Skip, move, or add extra dates anytime',
    body: 'Your customer portal shows the next four weeks of drops. Skip a week, move a drop to another date, book an extra Saturday pizza night, or track your tub deposit balance.',
  },
] as const;

export function bakeryId() {
  return `${SITE_URL}/#bakery`;
}

export function websiteId() {
  return `${SITE_URL}/#website`;
}

export function bakeryJsonLd(): JsonLd {
  return {
    '@type': 'Bakery',
    '@id': bakeryId(),
    name: business.name,
    alternateName: business.legalName,
    description: business.description,
    url: SITE_URL,
    email: business.email,
    image: defaultOgImage,
    logo: absoluteUrl('/brand/logo-vertical.svg'),
    priceRange: '£',
    currenciesAccepted: 'GBP',
    areaServed: {
      '@type': 'AdministrativeArea',
      name: business.addressLocality,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: business.addressLocality,
      addressRegion: business.addressRegion,
      addressCountry: business.addressCountry,
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Braw Bread bakes & fresh sourdough pizza bases',
      itemListElement: Object.values(products).map((product, index) => ({
        '@type': 'Offer',
        position: index + 1,
        url: `${absoluteUrl('/bakes')}#${product.id}`,
        price: product.price.toFixed(2),
        priceCurrency: 'GBP',
        availability: 'https://schema.org/InStock',
        itemOffered: {
          '@type': 'Product',
          name: product.name,
          description: product.detail,
          image: absoluteUrl(product.image),
        },
      })),
    },
  };
}

export function websiteJsonLd(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': websiteId(),
    url: SITE_URL,
    name: business.name,
    description: business.description,
    inLanguage: 'en-GB',
    publisher: { '@id': bakeryId() },
  };
}

export function webpageJsonLd(input: {
  title: string;
  description: string;
  path: string;
  type?: string;
}): JsonLd {
  return {
    '@type': input.type ?? 'WebPage',
    '@id': `${absoluteUrl(input.path)}#webpage`,
    url: absoluteUrl(input.path),
    name: input.title,
    description: input.description,
    inLanguage: 'en-GB',
    isPartOf: { '@id': websiteId() },
    about: { '@id': bakeryId() },
    primaryImageOfPage: defaultOgImage,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(): JsonLd {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function howToJsonLd(): JsonLd {
  return {
    '@type': 'HowTo',
    name: 'How Braw Bread sourdough delivery and reusable pizza tubs work',
    description:
      'Book weekly or one-off sourdough loaves, fika bakes, and fresh sourdough pizza bases in reusable round tubs on any day Mon–Sun.',
    supply: Object.values(products).map((product) => ({
      '@type': 'HowToSupply',
      name: product.name,
    })),
    step: howItWorksSteps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.title,
      text: step.body,
    })),
  };
}

export function productListJsonLd(): JsonLd {
  return {
    '@type': 'ItemList',
    name: 'Braw Bread bakes',
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: Object.keys(products).length,
    itemListElement: Object.values(products).map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${absoluteUrl('/bakes')}#${product.id}`,
      item: {
        '@type': 'Product',
        name: product.name,
        description: product.detail,
        image: absoluteUrl(product.image),
        brand: { '@type': 'Brand', name: business.name },
        offers: {
          '@type': 'Offer',
          url: `${absoluteUrl('/bakes')}#${product.id}`,
          price: product.price.toFixed(2),
          priceCurrency: 'GBP',
          availability: 'https://schema.org/InStock',
        },
      },
    })),
  };
}

export function personJsonLd(): JsonLd {
  return {
    '@type': 'Person',
    '@id': `${SITE_URL}/#catherine`,
    name: journal.author,
    jobTitle: 'Baker',
    worksFor: { '@id': bakeryId() },
    url: absoluteUrl('/about'),
  };
}

export function blogJsonLd(): JsonLd {
  return {
    '@type': 'Blog',
    '@id': `${absoluteUrl(journal.path)}#blog`,
    name: journal.name,
    description: journal.description,
    url: absoluteUrl(journal.path),
    inLanguage: 'en-GB',
    publisher: { '@id': bakeryId() },
    author: { '@id': `${SITE_URL}/#catherine` },
  };
}

export function articleJsonLd(post: Tale, wordCount: number): JsonLd {
  const url = absoluteUrl(talePath(post.id));
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.data.title,
    description: post.data.description,
    image: absoluteUrl(post.data.image),
    datePublished: post.data.pubDate.toISOString(),
    dateModified: (post.data.updatedDate ?? post.data.pubDate).toISOString(),
    inLanguage: 'en-GB',
    author: { '@id': `${SITE_URL}/#catherine` },
    publisher: { '@id': bakeryId() },
    mainEntityOfPage: url,
    wordCount,
    keywords: post.data.tags.join(', '),
    articleSection: post.data.tags[0] ?? journal.name,
    isPartOf: { '@id': `${absoluteUrl(journal.path)}#blog` },
  };
}

export function graphJsonLd(nodes: JsonLd[]) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': nodes,
  });
}
