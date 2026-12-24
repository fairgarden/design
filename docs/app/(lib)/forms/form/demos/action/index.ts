import { createDemo } from '@/functions/createDemo';
import { FormAction } from './FormAction';

export const DemoFormAction = createDemo(import.meta.url, FormAction, {
  name: 'Saved by an action',
  slug: 'action',
});
