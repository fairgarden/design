import { createEmailDemo } from '@/functions/createEmailDemo';
import { ImageFrames } from './ImageFrames';

export const DemoEmailImageFrames = createEmailDemo(import.meta.url, ImageFrames, {
  name: 'Frames and plates',
  slug: 'frames',
});
