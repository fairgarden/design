import { createDemo } from '@/functions/createDemo';
import { EditableTableMembers } from './EditableTableMembers';

export const DemoEditableTableMembers = createDemo(import.meta.url, EditableTableMembers, {
  name: 'Members',
  slug: 'members',
});
