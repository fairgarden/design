import { createDemo } from '@/functions/createDemo';
import { MarkGrounds } from './MarkGrounds';

export const DemoMarkGrounds = createDemo(import.meta.url, MarkGrounds, {
  name: 'On grounds',
  slug: 'grounds',
});
