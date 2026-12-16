import { createMultipleTypes } from '@/functions/createTypes';
import { FileUpload, FileList, FileListItem } from '@fairgarden/design/forms/file-upload';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  FileUpload,
  FileList,
  FileListItem,
});

export const TypesFileUpload = types;
export const TypesFileUploadAdditional = AdditionalTypes;
