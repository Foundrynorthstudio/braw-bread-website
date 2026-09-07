export const SITE_URL = 'https://brawbread.co.uk';

export const business = {
  name: 'Braw Bread',
  tagline: 'Baked Goods',
  legalName: 'Braw Bread',
  description:
    'Weekly sourdough bread deliveries, plus cookies and cinnamon rolls. Naturally leavened, baked the morning they leave the oven.',
  url: SITE_URL,
  email: 'hello@brawbread.co.uk',
  telephoneDisplay: '',
  telephone: '',
  addressLocality: 'Scotland',
  addressRegion: 'Scotland',
  addressCountry: 'GB',
  deliveryDay: 'Friday',
  deliveryNote: 'Baked that morning and delivered the same day.',
  areaServed: 'Local weekly deliveries',
} as const;

export const products = {
  loaf: {
    id: 'loaf',
    name: 'Sourdough loaf',
    shortName: 'The weekly loaf',
    price: 6.5,
    unit: 'week',
    detail: 'A naturally leavened country boule with a blistered crust and an open, tangy crumb.',
    image: '/images/sourdough-loaf.jpg',
    imageAlt: 'A Braw Bread sourdough loaf in a kraft paper bag with a clear window, on a wooden bakery table.',
  },
  cookies: {
    id: 'cookies',
    name: 'Cookie box',
    shortName: 'Cookies',
    price: 8,
    unit: 'box of 6',
    detail: 'Thick, chewy cookies - an optional extra on any delivery week.',
    image: '/images/chocolate-chip-cookies.jpg',
    imageAlt: 'A kraft box of sea salt chocolate chip cookies, tied with twine, printed with the Braw Bread mark.',
  },
  rolls: {
    id: 'rolls',
    name: 'Cinnamon rolls',
    shortName: 'Cinnamon rolls',
    price: 10,
    unit: 'box of 4',
    detail: 'Slow-proved, sticky cinnamon rolls. Add them to a Friday drop when you want something sweet.',
    image: '/images/cinnamon-rolls.jpg',
    imageAlt: 'Iced cinnamon rolls packed in a kraft bakery box with a window, branded Braw Bread.',
  },
} as const;

export const nav = [
  { href: '/bakes', label: 'The bakes' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
] as const;

export const defaultTitle = 'Braw Bread | Weekly sourdough delivered';
export const defaultDescription =
  'Subscribe to weekly sourdough bread deliveries, with cookies and cinnamon rolls when you want them. Naturally leavened, baked the morning they arrive.';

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
