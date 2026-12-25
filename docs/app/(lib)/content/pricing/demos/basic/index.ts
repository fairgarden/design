import { createDemo } from '@/functions/createDemo';
import { PricingBasic } from './PricingBasic';

export const DemoPricingBasic = createDemo(import.meta.url, PricingBasic, {
  name: 'Pricing',
  slug: 'basic',
});
