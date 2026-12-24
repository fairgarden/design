import { createDemo } from '@/functions/createDemo';
import { FormEditor } from './FormEditor';

export const DemoFormEditor = createDemo(import.meta.url, FormEditor, {
  name: 'Reset by the app',
  slug: 'editor',
});
