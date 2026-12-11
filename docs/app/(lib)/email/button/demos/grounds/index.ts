import { createEmailDemo } from '@/functions/createEmailDemo';
import { ButtonGrounds } from './ButtonGrounds';

export const DemoEmailButtonGrounds = createEmailDemo(import.meta.url, ButtonGrounds, {
  name: 'On grounds',
  slug: 'grounds',
});
