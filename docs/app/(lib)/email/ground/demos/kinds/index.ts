import { createEmailDemo } from '@/functions/createEmailDemo';
import { GroundKinds } from './GroundKinds';

export const DemoEmailGroundKinds = createEmailDemo(import.meta.url, GroundKinds, {
  name: 'Bands and fields',
  slug: 'kinds',
});
