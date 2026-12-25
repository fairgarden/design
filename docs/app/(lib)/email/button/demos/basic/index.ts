import { createEmailDemo } from '@/functions/createEmailDemo';
import { ButtonBasic } from './ButtonBasic';

export const DemoEmailButtonBasic = createEmailDemo(import.meta.url, ButtonBasic, {
  name: 'Button',
  slug: 'basic',
});
