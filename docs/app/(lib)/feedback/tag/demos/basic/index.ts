import { createDemo } from '@/functions/createDemo';
import { TagBasic } from './TagBasic';

export const DemoTagBasic = createDemo(import.meta.url, TagBasic, {
  name: 'Tag',
  slug: 'basic',
});
