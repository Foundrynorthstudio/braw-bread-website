import { business } from './site';

export const faqs = [
  {
    q: 'What day does the bread arrive?',
    a: `You book a delivery day when you subscribe. Catherine bakes two loaves a day, seven days a week. ${business.deliveryNote} Once a day's places are taken, that day cannot be booked.`,
  },
  {
    q: 'Can I skip a week?',
    a: 'Yes. Log in to your account and skip the next week, or pause if you are away for longer.',
  },
  {
    q: 'Do I have to take cookies or cinnamon rolls every week?',
    a: 'No. The loaf is the standing order. Treats are extras - add them when you subscribe, or change them later in your account.',
  },
  {
    q: 'How do I change my order?',
    a: 'Log in to your account to update loaves, cookies and cinnamon rolls, skip a week, pause, or change your address and phone number.',
  },
  {
    q: 'How do I pay?',
    a: 'For now, requesting a subscription holds your place. We will confirm payment details when we write back about your first drop.',
  },
  {
    q: 'Is the bread suitable for freezing?',
    a: 'Yes. Slice the loaf once it is fully cool, freeze, and toast from frozen. Cinnamon rolls reheat well in a low oven.',
  },
  {
    q: 'Do you deliver everywhere?',
    a: `${business.areaServed}. If you are unsure whether your postcode is on the round, send a note on the contact page.`,
  },
] as const;
