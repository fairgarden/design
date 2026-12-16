'use client'

import * as React from 'react'
import { Badge } from '@fairgarden/design/feedback/badge'
import { Tree, TreeItem } from '@fairgarden/design/navigation/tree'

/** An organization's documents: folders of bylaws, policies and minutes. */
export function TreeDocuments() {
  const [selected, setSelected] = React.useState('article-4')
  return (
    <Tree label="Documents" selectedId={selected} onSelect={setSelected}>
      <TreeItem id="governance" label="Governance">
        <TreeItem id="bylaws" label="Bylaws">
          <TreeItem id="article-1" label="Article I. Name and purpose" />
          <TreeItem id="article-4" label="Article IV. Meetings" end={<Badge status="warning">Amended</Badge>} />
        </TreeItem>
        <TreeItem id="policies" label="Policies">
          <TreeItem id="conduct" label="Code of conduct" />
        </TreeItem>
      </TreeItem>
      <TreeItem id="minutes" label="Minutes">
        <TreeItem id="march" label="March board meeting" />
      </TreeItem>
      <TreeItem id="handbook" label="Member handbook" />
    </Tree>
  )
}
