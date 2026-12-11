import { createEmailDemo } from '@/functions/createEmailDemo';
import { StatImpact } from './StatImpact';

export const DemoEmailStatImpact = createEmailDemo(import.meta.url, StatImpact, {
  name: 'Impact numbers',
  slug: 'impact',
});
