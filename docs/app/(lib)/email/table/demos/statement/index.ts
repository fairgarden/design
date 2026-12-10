import { createEmailDemo } from '@/functions/createEmailDemo';
import { TableStatement } from './TableStatement';

export const DemoEmailTableStatement = createEmailDemo(import.meta.url, TableStatement, {
  name: 'Giving statement',
  slug: 'statement',
});
