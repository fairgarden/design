import { createDemo } from '@/functions/createDemo';
import { AccordionSingle } from './AccordionSingle';

export const DemoAccordionSingle = createDemo(import.meta.url, AccordionSingle, {
  name: 'One row at a time',
  slug: 'single',
});
