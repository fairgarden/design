import { createDemo } from '@/functions/createDemo';
import { NotFoundPage } from './NotFoundPage';

export const DemoNotFoundPage = createDemo(import.meta.url, NotFoundPage, {
  name: 'Page not found',
  slug: 'not-found',
});
