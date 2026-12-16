import { createDemo } from '@/functions/createDemo';
import { AddressFieldMailing } from './AddressFieldMailing';

export const DemoAddressFieldMailing = createDemo(import.meta.url, AddressFieldMailing, {
  name: 'A mailing address',
  slug: 'mailing',
});
