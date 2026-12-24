import { createDemo } from '@/functions/createDemo';
import { AlertDialogSource } from './AlertDialogSource';

export const DemoAlertDialogSource = createDemo(import.meta.url, AlertDialogSource, {
  name: 'Opened by something else',
  slug: 'source',
});
