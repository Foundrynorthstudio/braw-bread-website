export const SITE_URL = 'https://brawbread.co.uk';

export const business = {
  name: 'Braw Bread',
  tagline: 'Baked Goods',
  legalName: 'Braw Bread',
  description:
    'Weekly sourdough bread deliveries, plus Catherine\'s milk loaf, Simple Dimples, cookies and cinnamon rolls. Naturally leavened, baked the morning they leave the oven.',
  url: SITE_URL,
  email: 'hello@brawbread.co.uk',
  telephoneDisplay: '',
  telephone: '',
  addressLocality: 'Scotland',
  addressRegion: 'Scotland',
  addressCountry: 'GB',
  deliveryDay: 'your delivery day',
  deliveryNote: 'Baked that morning and delivered the same day.',
  areaServed: 'Local weekly deliveries',
} as const;

export const products = {
  loaf: {
    id: 'loaf',
    name: 'Sourdough loaf',
    shortName: 'Sourdough loaf',
    price: 3.5,
    unit: 'week',
    detail: 'A naturally leavened sourdough country boule with a blistered crust and an open, tangy crumb.',
    image: '/images/sourdough-loaf.jpg',
    imageAlt: 'A Braw Bread sourdough loaf in a kraft paper bag with a clear window, on a wooden bakery table.',
  },
  milk: {
    id: 'milk',
    name: "Catherine's Milk loaf",
    shortName: 'Milk loaf',
    price: 3.5,
    unit: 'loaf',
    detail: "A soft, milky loaf - a firm favourite in the Warner household. Millie can eat her body weight in milk bread.",
    image: '/images/catherines-milk-loaf.jpg',
    imageAlt: "Catherine's Milk loaf packed in a kraft Braw Bread bag with a clear window, showing golden pull-apart milk bread.",
  },
  dimples: {
    id: 'dimples',
    name: 'Simple Dimples',
    shortName: 'Simple Dimples',
    price: 4.5,
    unit: 'dozen',
    detail: "Millie's favourite to make and eat. Thick cookies with a dent in the middle, each one holding a giant milk chocolate button and a pinch of sea salt.",
    image: '/images/simple-dimples.jpg',
    imageAlt: 'A kraft Braw Bread box of Simple Dimples: thick cookies with milk chocolate buttons and sea salt, tied with twine.',
  },
  cookies: {
    id: 'cookies',
    name: 'Dozen cookies',
    shortName: 'Cookies',
    price: 6,
    unit: 'dozen',
    detail: 'A dozen thick, chewy cookies - an optional extra on any delivery week.',
    image: '/images/chocolate-chip-cookies.jpg',
    imageAlt: 'A kraft box of sea salt chocolate chip cookies, tied with twine, printed with the Braw Bread mark.',
  },
  rolls: {
    id: 'rolls',
    name: 'Cinnamon rolls',
    shortName: 'Cinnamon rolls',
    price: 7,
    unit: 'tray of 6',
    detail: 'A tray of six slow-proved, sticky cinnamon rolls. Add them to any delivery day when you want something sweet.',
    image: '/images/cinnamon-rolls.jpg',
    imageAlt: 'Iced cinnamon rolls packed in a kraft bakery box with a window, branded Braw Bread.',
  },
} as const;

export const journal = {
  name: 'Tales from the tin',
  shortName: 'Tales',
  path: '/tales',
  rssPath: '/tales/rss.xml',
  description:
    'Notes from Catherine\'s home bakehouse: starters, crumbs, cinnamon rolls, and the weekly rhythm of Braw Bread.',
  author: 'Catherine',
} as const;

export const nav = [
  { href: '/bakes', label: 'The bakes' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
  { href: journal.path, label: journal.shortName },
  { href: '/faq', label: 'FAQ' },
] as const;

export const defaultTitle = 'Weekly Sourdough Delivered in Scotland | Braw Bread';
export const defaultDescription =
  'Subscribe to weekly sourdough bread deliveries in Scotland, with Catherine\'s milk loaf, Simple Dimples, cookies and cinnamon rolls when you want them. Naturally leavened, baked the morning they arrive.';

export function formatPrice(value: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value);
}

export function absoluteUrl(path = '/') {
  const normalised = path === '/' ? '/' : path.startsWith('/') ? path.replace(/\/$/, '') : `/${path.replace(/\/$/, '')}`;
  return new URL(normalised, SITE_URL).href;
}

export function canonicalPath(pathname: string) {
  const clean = pathname.replace(/\/$/, '') || '/';
  return absoluteUrl(clean);
}
