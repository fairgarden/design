import { FileUpload } from '@fairgarden/design/forms/file-upload'

export function FileUploadBasic() {
  return (
    <FileUpload
      label="Attach Receipts"
      description="PDF, JPEG or PNG"
      browseLabel="Choose Files"
    />
  )
}
