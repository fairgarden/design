'use client'

import * as React from 'react'
import { FileList, FileListItem, FileUpload } from '@fairgarden/design/forms/file-upload'
import styles from './attachments.module.css'

interface Attached {
  name: string
  size: number
  progress?: number
  /** Just chosen: it can be removed once it is uploaded. */
  added?: boolean
  error?: string
}

/** Receipts attached to a reimbursement: one uploaded, one uploading, one refused. */
export function FileUploadAttachments() {
  const [files, setFiles] = React.useState<Attached[]>([
    { name: 'seed-order.pdf', size: 184_000 },
    { name: 'soil-delivery.jpg', size: 2_400_000, progress: 60 },
    { name: 'tools.heic', size: 3_100_000, error: 'This kind of file can’t be attached. Use PDF, JPEG or PNG.' },
  ])
  // Stands in for the upload.
  const add = (chosen: File[]) => {
    const names = chosen.map((file) => file.name)
    setFiles((was) => [...was, ...chosen.map((file) => ({ name: file.name, size: file.size, progress: 40, added: true }))])
    setTimeout(() => {
      setFiles((was) => was.map((file) => (names.includes(file.name) ? { name: file.name, size: file.size } : file)))
    }, 800)
  }
  return (
    <div className={styles.stack}>
      <FileUpload
        label="Attach receipts"
        description="PDF, JPEG or PNG, up to 10 MB each"
        browseLabel="Choose Files"
        dropLabel="or drop them here"
        accept=".pdf,image/jpeg,image/png"
        multiple
        onFiles={add}
      />
      <FileList aria-label="Receipts">
        {files.map((file) => (
          <FileListItem
            key={file.name}
            name={file.name}
            size={file.size}
            href={file.progress == null && file.error == null ? '#' + file.name : undefined}
            progress={file.progress}
            progressLabel="Uploading"
            error={file.error}
            errorLabel="Error"
            onRemove={file.added ? undefined : () => setFiles((was) => was.filter((other) => other.name !== file.name))}
            removeLabel={`Remove ${file.name}`}
          />
        ))}
      </FileList>
    </div>
  )
}
