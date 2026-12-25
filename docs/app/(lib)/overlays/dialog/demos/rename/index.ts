import { createDemo } from '@/functions/createDemo';
import { DialogRename } from './DialogRename';

export const DemoDialogRename = createDemo(import.meta.url, DialogRename, {
  name: 'A focused task',
  slug: 'rename',
});
