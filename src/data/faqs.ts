import { business } from './site';

export const faqs = [
  {
    q: 'Which days can I book for delivery?',
    a: `Any day of the week — Monday to Sunday. You can set up a standing weekly subscription on one or more days, or book any future calendar date as a one-off drop from your account. ${business.deliveryNote}`,
  },
  {
    q: 'Is there a waitlist or customer limit?',
    a: 'No. We welcome unlimited customers and scale our bakes around the days you book.',
  },
  {
    q: 'How do the fresh sourdough pizza bases and reusable tubs work?',
    a: 'Our fresh sourdough pizza bases are £2.75 each and sold in packs of 2 (£5.50 per pack). Each dough ball arrives in its own clear, reusable round Tupperware-style tub with a snug lid. A refundable £2 deposit per tub (£4 per pack of 2) is added to your subscription when tubs are first issued. Leave your rinsed tubs on the doorstep on your next delivery morning and we swap them for freshly filled ones — no extra deposit needed.',
  },
  {
    q: 'Can I subscribe to sourdough pizza bases without ordering a loaf?',
    a: 'Yes. You can order any combination of loaves, pizza base packs, milk loaves, cinnamon rolls, Simple Dimples or cookies — standalone or together, weekly or one-off.',
  },
  {
    q: 'Can I skip or move a single delivery?',
    a: 'Yes. Log in to your account portal to see your next four weeks of drops. You can skip any individual date, move it to another day on the calendar, or book an extra one-off drop for a pizza night or weekend gathering.',
  },
  {
    q: 'What happens to my tub deposit if I cancel?',
    a: 'Your account keeps a clear ledger of how many reusable tubs you have at home and the £2/tub deposit held. Return your clean tubs on your final drop (or let us collect them) and your full tub deposit is refunded.',
  },
  {
    q: 'How do I pay?',
    a: 'When you place your first subscription or one-off booking, we confirm your first drop and send simple payment details. Your account always shows your exact weekly total and refundable tub deposit balance.',
  },
  {
    q: 'Is the bread suitable for freezing?',
    a: 'Yes. Slice the sourdough or milk loaf once fully cool, freeze, and toast from frozen. Cinnamon rolls reheat beautifully in a low oven, and pizza dough balls can also be frozen in their tubs if plans change.',
  },
  {
    q: 'Do you deliver everywhere?',
    a: `${business.areaServed}. If you are unsure whether your postcode is on the round, drop us a note on the contact page.`,
  },
] as const;
