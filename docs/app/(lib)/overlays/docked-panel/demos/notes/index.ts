import { createDemo } from '@/functions/createDemo';
import { DockedPanelNotes } from './DockedPanelNotes';

export const DemoDockedPanelNotes = createDemo(import.meta.url, DockedPanelNotes, {
  name: 'Beside a list',
  slug: 'notes',
});
