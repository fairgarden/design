import { createDemo } from '@/functions/createDemo';
import { PipelineRecruiting } from './PipelineRecruiting';

export const DemoPipelineRecruiting = createDemo(import.meta.url, PipelineRecruiting, {
  name: 'Recruiting',
  slug: 'recruiting',
});
