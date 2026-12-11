import { createEmailDemo } from '@/functions/createEmailDemo';
import { TextInks } from './TextInks';

export const DemoEmailTextInks = createEmailDemo(import.meta.url, TextInks, {
  name: 'Inks',
  slug: 'inks',
});
