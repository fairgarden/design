import { createDemo } from '@/functions/createDemo';
import { FileUploadAttachments } from './FileUploadAttachments';

export const DemoFileUploadAttachments = createDemo(import.meta.url, FileUploadAttachments, {
  name: 'Attachments',
  slug: 'attachments',
});
