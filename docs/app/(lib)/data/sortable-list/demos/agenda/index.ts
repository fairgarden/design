import { createDemo } from '@/functions/createDemo';
import { SortableListAgenda } from './SortableListAgenda';

export const DemoSortableListAgenda = createDemo(import.meta.url, SortableListAgenda, {
  name: 'An agenda',
  slug: 'agenda',
});
