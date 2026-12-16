import { createDemo } from '@/functions/createDemo';
import { CurrencyFieldGift } from './CurrencyFieldGift';

export const DemoCurrencyFieldGift = createDemo(import.meta.url, CurrencyFieldGift, {
  name: 'A gift',
  slug: 'gift',
});
