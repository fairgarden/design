import { createDemo } from '@/functions/createDemo';
import { MarkSearch } from './MarkSearch';

export const DemoMarkSearch = createDemo(import.meta.url, MarkSearch, {
  name: 'What a search found',
  slug: 'search',
});
