import { createDemo } from '@/functions/createDemo';
import { SpecSheetBasic } from './SpecSheetBasic';

export const DemoSpecSheetBasic = createDemo(import.meta.url, SpecSheetBasic, {
  name: 'Spec Sheet',
  slug: 'basic',
});
