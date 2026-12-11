export const SITE_URL = 'https://brawbread.co.uk';

export const TUB_DEPOSIT_GBP = 2;
export const TUB_DEPOSIT_PENCE = 200;
export const PIZZA_BASES_PER_PACK = 2;

export const business = {
  name: 'Braw Bread',
  tagline: 'Scottish Sourdough & Fika Bakehouse',
  legalName: 'Braw Bread',
  description:
    "Small-batch Scottish sourdough, fresh sourdough pizza bases in reusable round tubs, Catherine's milk loaf, Simple Dimples, cookies and cinnamon rolls. Unlimited customers, any day Mon–Sun bookable.",
  url: SITE_URL,
  email: 'hello@brawbread.co.uk',
  telephoneDisplay: '',
  telephone: '',
  addressLocality: 'Scotland',
  addressRegion: 'Scotland',
  addressCountry: 'GB',
  deliveryDay: 'any day you choose (Mon–Sun)',
  deliveryNote: 'Baked the morning of your delivery and brought to your doorstep the same day.',
  areaServed: 'Local deliveries, Monday to Sunday',
} as const;

export const products = {
  loaf: {
    id: 'loaf',
    code: 'BB-01',
    name: 'Sourdough loaf',
    shortName: 'Sourdough loaf',
    category: 'Bread',
    price: 3.5,
    unit: 'loaf',
    spec: '800g country boule · 24h cold ferment',
    detail: 'A naturally leavened sourdough country boule with a dark blistered crust and an open, tangy crumb.',
    image: '/images/sourdough-loaf.jpg',
    imageAlt: 'A Braw Bread sourdough loaf in a kraft paper bag with a clear window, on a wooden bakery table.',
  },
  pizzaBases: {
    id: 'pizzaBases',
    code: 'BB-02',
    name: 'Fresh sourdough pizza bases',
    shortName: 'Sourdough pizza bases',
    category: 'New · Reusable tubs',
    price: 5.5,
    unitPrice: 2.75,
    packSize: PIZZA_BASES_PER_PACK,
    tubsPerPack: PIZZA_BASES_PER_PACK,
    tubDepositEach: TUB_DEPOSIT_GBP,
    unit: 'pack of 2',
    spec: '£2.75 each · pack of 2 · 2 clear round reusable tubs (+£4 deposit)',
    detail:
      'Two fresh, slow-fermented sourdough pizza dough balls ready to stretch and bake at home. Delivered in reusable, refillable clear round tubs (£2 refundable deposit per tub added to your subscription).',
    image: '/images/sourdough-pizza-bases.jpg',
    imageAlt:
      'Two fresh Braw Bread sourdough pizza dough balls resting in clear round reusable tubs on pale birch wood and linen.',
  },
  milk: {
    id: 'milk',
    code: 'BB-03',
    name: "Catherine's Milk loaf",
    shortName: 'Milk loaf',
    category: 'Bread',
    price: 3.5,
    unit: 'loaf',
    spec: 'Soft enriched pull-apart tin loaf',
    detail:
      "A soft, milky loaf — a firm favourite in the Warner household. Millie can eat her body weight in milk bread.",
    image: '/images/catherines-milk-loaf.jpg',
    imageAlt:
      "Catherine's Milk loaf packed in a kraft Braw Bread bag with a clear window, showing golden pull-apart milk bread.",
  },
  rolls: {
    id: 'rolls',
    code: 'BB-04',
    name: 'Cinnamon rolls',
    shortName: 'Cinnamon rolls',
    category: 'Fika',
    price: 7,
    unit: 'tray of 6',
    spec: '6 slow-proved spiced rolls · vanilla glaze',
    detail:
      'A tray of six slow-proved, sticky cinnamon rolls baked for proper fika. Add them to any weekly drop or one-off date.',
    image: '/images/cinnamon-rolls.jpg',
    imageAlt: 'Iced cinnamon rolls packed in a kraft bakery box with a window, branded Braw Bread.',
  },
  dimples: {
    id: 'dimples',
    code: 'BB-05',
    name: 'Simple Dimples',
    shortName: 'Simple Dimples',
    category: 'Fika',
    price: 4.5,
    unit: 'dozen',
    spec: '12 thick cookies · chocolate button & sea salt',
    detail:
      "Millie's favourite to make and eat. Thick cookies with a dent in the middle, each holding a giant milk chocolate button and a pinch of sea salt.",
    image: '/images/simple-dimples.jpg',
    imageAlt:
      'A kraft Braw Bread box of Simple Dimples: thick cookies with milk chocolate buttons and sea salt, tied with twine.',
  },
  cookies: {
    id: 'cookies',
    code: 'BB-06',
    name: 'Dozen cookies',
    shortName: 'Sea salt cookies',
    category: 'Fika',
    price: 6,
    unit: 'dozen',
    spec: '12 chewy dark-choc & sea salt cookies',
    detail: 'A dozen thick, chewy sea salt chocolate chip cookies — ready for the biscuit tin or the school run.',
    image: '/images/chocolate-chip-cookies.jpg',
    imageAlt: 'A kraft box of sea salt chocolate chip cookies, tied with twine, printed with the Braw Bread mark.',
  },
} as const;

export const journal = {
  name: 'Tales from the tin',
  shortName: 'Tales',
  path: '/tales',
  rssPath: '/tales/rss.xml',
  description:
    "Notes from Catherine's home bakehouse: starters, crumbs, sourdough pizza nights, cinnamon rolls, and the weekly rhythm of Braw Bread.",
  author: 'Catherine',
} as const;

export const nav = [
  { href: '/bakes', label: 'The bakes' },
  { href: '/bakes#pizzaBases', label: 'Pizza bases' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
  { href: journal.path, label: journal.shortName },
  { href: '/faq', label: 'FAQ' },
] as const;

export const defaultTitle = 'Scottish Sourdough, Fika Bakes & Fresh Pizza Bases | Braw Bread';
export const defaultDescription =
  "Order weekly or one-off sourdough loaves, fresh sourdough pizza bases in reusable round tubs, Catherine's milk loaf, Simple Dimples, cookies and cinnamon rolls. Unlimited customers, any day Mon–Sun bookable.";

export function formatPrice(value: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value);
}

export function absoluteUrl(path = '/') {
  const normalised =
    path === '/' ? '/' : path.startsWith('/') ? path.replace(/\/$/, '') : `/${path.replace(/\/$/, '')}`;
  return new URL(normalised, SITE_URL).href;
}

export function canonicalPath(pathname: string) {
  const clean = pathname.replace(/\/$/, '') || '/';
  return absoluteUrl(clean);
}
