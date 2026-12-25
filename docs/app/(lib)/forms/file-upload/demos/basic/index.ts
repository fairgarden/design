import { createDemo } from '@/functions/createDemo';
import { FileUploadBasic } from './FileUploadBasic';

export const DemoFileUploadBasic = createDemo(import.meta.url, FileUploadBasic, {
  name: 'File Upload',
  slug: 'basic',
});
