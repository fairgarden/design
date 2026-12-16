'use client'

import { Button } from '@fairgarden/design/actions/button'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'
import { Badge } from '@fairgarden/design/feedback/badge'
import { Breadcrumb } from '@fairgarden/design/navigation/breadcrumb'
import { Tabs, TabsList, TabsTab } from '@fairgarden/design/navigation/tabs'
import { RecordHeader, RecordHeaderFact } from '@fairgarden/design/page/record-header'

/** A member's page: where it sits, who, their status and facts, what to do, and its sections. */
export function RecordHeaderMember() {
  return (
    <RecordHeader
      breadcrumb={<Breadcrumb items={[{ label: 'Members', href: '#members' }]} current="Maya Ortiz" aria-label="Breadcrumb" overflowLabel="More levels" />}
      avatar={
        <Avatar size="lg">
          <AvatarFallback>MO</AvatarFallback>
        </Avatar>
      }
      eyebrow="Member"
      title="Maya Ortiz"
      status={<Badge status="success">Active</Badge>}
      facts={
        <>
          <RecordHeaderFact label="Member since">March 2019</RecordHeaderFact>
          <RecordHeaderFact label="Plot">Bed A</RecordHeaderFact>
          <RecordHeaderFact label="Dues">Paid through 2027</RecordHeaderFact>
        </>
      }
      actions={
        <>
          <Button variant="solid" size="sm">Edit Member</Button>
          <Button size="sm">Send Message</Button>
        </>
      }
      tabs={
        <Tabs defaultValue="overview">
          <TabsList overflowLabel="More sections">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
            <TabsTab value="documents">Documents</TabsTab>
          </TabsList>
        </Tabs>
      }
    />
  )
}
