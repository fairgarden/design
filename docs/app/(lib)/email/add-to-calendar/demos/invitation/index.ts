import { createEmailDemo } from '@/functions/createEmailDemo';
import { AddToCalendarInvitation } from './AddToCalendarInvitation';

export const DemoEmailAddToCalendarInvitation = createEmailDemo(import.meta.url, AddToCalendarInvitation, {
  name: 'An invitation',
  slug: 'invitation',
});
