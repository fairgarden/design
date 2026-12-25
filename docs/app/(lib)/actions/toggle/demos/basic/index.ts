import { createDemo } from '@/functions/createDemo';
import { ToggleBasic } from './ToggleBasic';

export const DemoToggleBasic = createDemo(import.meta.url, ToggleBasic, {
  name: 'Toggle',
  slug: 'basic',
});
