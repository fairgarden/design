import { createDemo } from '@/functions/createDemo';
import { DonationPage } from './DonationPage';

export const DemoDonationPage = createDemo(import.meta.url, DonationPage, {
  name: 'A donation',
  slug: 'donation',
});
