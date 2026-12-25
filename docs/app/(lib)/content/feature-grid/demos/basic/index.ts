import { createDemo } from '@/functions/createDemo';
import { FeatureGridBasic } from './FeatureGridBasic';

export const DemoFeatureGridBasic = createDemo(import.meta.url, FeatureGridBasic, {
  name: 'Feature Grid',
  slug: 'basic',
});
