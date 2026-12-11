import { createEmailDemo } from '@/functions/createEmailDemo';
import { CardKinds } from './CardKinds';

export const DemoEmailCardKinds = createEmailDemo(import.meta.url, CardKinds, {
  name: 'Kinds',
  slug: 'kinds',
});
