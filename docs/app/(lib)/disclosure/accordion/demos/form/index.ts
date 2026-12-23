import { createDemo } from '@/functions/createDemo';
import { AccordionForm } from './AccordionForm';

export const DemoAccordionForm = createDemo(import.meta.url, AccordionForm, {
  name: 'Rows that hold fields',
  slug: 'form',
});
