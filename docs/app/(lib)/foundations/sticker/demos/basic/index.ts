import { createDemo } from '@/functions/createDemo';
import { StickerBasic } from './StickerBasic';

export const DemoStickerBasic = createDemo(import.meta.url, StickerBasic, {
  name: 'Sticker',
  slug: 'basic',
});
