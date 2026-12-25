import { createDemo } from '@/functions/createDemo';
import { MenubarSurvey } from './MenubarSurvey';

export const DemoMenubarSurvey = createDemo(import.meta.url, MenubarSurvey, {
  name: 'An application menubar',
  slug: 'survey',
});
