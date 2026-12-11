import { createEmailDemo } from '@/functions/createEmailDemo';
import { SectionDensity } from './SectionDensity';

export const DemoEmailSectionDensity = createEmailDemo(import.meta.url, SectionDensity, {
  name: 'Density and gap',
  slug: 'density',
});
