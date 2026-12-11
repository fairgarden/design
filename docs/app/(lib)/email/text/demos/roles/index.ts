import { createEmailDemo } from '@/functions/createEmailDemo';
import { TextRoles } from './TextRoles';

export const DemoEmailTextRoles = createEmailDemo(import.meta.url, TextRoles, {
  name: 'Type roles',
  slug: 'roles',
});
