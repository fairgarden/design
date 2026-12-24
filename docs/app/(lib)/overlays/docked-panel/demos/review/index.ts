import { createDemo } from '@/functions/createDemo';
import { DockedPanelReview } from './DockedPanelReview';

export const DemoDockedPanelReview = createDemo(import.meta.url, DockedPanelReview, {
  name: 'Reviewing an amendment',
  slug: 'review',
});
