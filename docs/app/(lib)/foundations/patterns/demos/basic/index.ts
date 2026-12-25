import { createDemo } from '@/functions/createDemo';
import { PatternBasic } from './PatternBasic';

export const DemoPatternBasic = createDemo(import.meta.url, PatternBasic, {
  name: 'Patterns',
  slug: 'basic',
});
