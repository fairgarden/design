import { createDemo } from '@/functions/createDemo';
import { ContextMenuRows } from './ContextMenuRows';

export const DemoContextMenuRows = createDemo(import.meta.url, ContextMenuRows, {
  name: 'Rows with a context menu',
  slug: 'rows',
});
