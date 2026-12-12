import { createDemo } from '@/functions/createDemo';
import { GuidelinesApp } from './GuidelinesApp';

export const DemoGuidelinesApp = createDemo(import.meta.url, GuidelinesApp, {
  name: "An app's page",
  slug: 'work-days',
});
