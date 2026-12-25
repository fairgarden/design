import { createDemo } from '@/functions/createDemo';
import { EditableTableBasic } from './EditableTableBasic';

export const DemoEditableTableBasic = createDemo(import.meta.url, EditableTableBasic, {
  name: 'Editable Table',
  slug: 'basic',
});
